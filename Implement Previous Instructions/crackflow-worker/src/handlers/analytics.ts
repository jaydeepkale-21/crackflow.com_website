import { Env } from "../types";
import { HttpError, requireAuthenticatedUser } from "../middleware/auth";
import { checkRateLimit } from "../middleware/rateLimit";
import {
  commitFieldIncrements,
  createFirestoreDoc,
} from "../lib/firestore";
import { getTodayUtcDate, invalidateOverviewCache, recordErrorLog } from "../lib/adminStore";

const ALLOWED_DESKTOP_EVENTS = new Set([
  "app_launch",
  "app_close",
  "app_login",
  "app_logout",
  "interview_start",
  "interview_end",
  "toolbar_open",
  "toolbar_hide",
  "audio_start",
  "audio_stop",
  "screenshot_analyze",
  "ai_answer_generated",
  "feature_used",
  "app_error",
  "app_update",
]);

const ALLOWED_WEBSITE_EVENTS = new Set([
  "page_view",
  "ui_click",
  "video_start",
  "video_complete",
  "pricing_select",
  "checkout_click",
  "download_click",
  "sign_up",
  "purchase",
]);

const ALLOWED_EVENT_PARAMS = new Set([
  "platform",
  "app_version",
  "session_id",
  "engagement_time_msec",
  "feature_name",
  "error_code",
  "model",
  "screen_name",
  "method",
  "duration_seconds",
  "plan_id",
  "tab_id",
  "video_id",
  "update_version",
]);

// Bounded in-memory deduplication cache across warm isolate hits (supplemented by Firestore analyticsEvents/{eventId})
const recentEventIds = new Map<string, number>();

function isEventSeenInMemory(eventId: string): boolean {
  const now = Date.now();
  if (recentEventIds.size > 2000) {
    for (const [k, exp] of recentEventIds.entries()) {
      if (exp < now) recentEventIds.delete(k);
    }
  }
  const exp = recentEventIds.get(eventId);
  return Boolean(exp && exp > now);
}

function markEventSeenInMemory(eventId: string): void {
  recentEventIds.set(eventId, Date.now() + 60 * 60 * 1000);
}

function sanitizeEventParams(rawParams: unknown, platform: string, appVersion?: string): Record<string, string | number | boolean> {
  const clean: Record<string, string | number | boolean> = {
    platform,
    engagement_time_msec: 100,
  };
  if (appVersion) {
    clean.app_version = String(appVersion).slice(0, 40);
  }
  if (!rawParams || typeof rawParams !== "object" || Array.isArray(rawParams)) {
    return clean;
  }
  for (const [k, v] of Object.entries(rawParams as Record<string, unknown>)) {
    if (!ALLOWED_EVENT_PARAMS.has(k)) continue;
    if (typeof v === "string") {
      clean[k] = v.slice(0, 120);
    } else if (typeof v === "number" && Number.isFinite(v)) {
      clean[k] = v;
    } else if (typeof v === "boolean") {
      clean[k] = v;
    }
  }
  clean.platform = platform;
  return clean;
}

export interface SingleAnalyticsEventInput {
  event_id: string;
  name: string;
  client_id: string;
  session_id: string | number;
  platform: "windows_desktop" | "website";
  app_version?: string;
  timestamp_micros?: number;
  consent?: boolean;
  params?: Record<string, unknown>;
}

/**
 * POST /v1/analytics/events
 * Validates, deduplicates, aggregates in Firestore, and forwards sanitized events
 * to GA4 Measurement Protocol using Worker-held GA4_API_SECRET.
 *
 * Accepts single event object OR { events: [...] } batch (max 25).
 */
export async function handleIngestAnalyticsEvents(
  request: Request,
  env: Env,
  ctx?: ExecutionContext
): Promise<Response> {
  const rawText = await request.text();
  if (rawText.length > 32 * 1024) {
    throw new HttpError(413, "PAYLOAD_TOO_LARGE", "Analytics payload exceeds 32KB limit.");
  }

  let parsed: any;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new HttpError(400, "BAD_REQUEST", "Invalid JSON analytics payload.");
  }

  // Optional authentication: attach verified Firebase UID when Bearer token is present
  let authenticatedUid: string | null = null;
  const authHeader = request.headers.get("Authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const authUser = await requireAuthenticatedUser(request, env);
    authenticatedUid = authUser.uid;
  }

  const clientIp = request.headers.get("CF-Connecting-IP") || "anon";
  const rateKey = authenticatedUid ? `analytics_${authenticatedUid}` : `analytics_ip_${clientIp}`;
  const limit = checkRateLimit(rateKey, "/v1/analytics/events", 60);
  if (!limit.allowed && limit.response) {
    return limit.response;
  }

  // Top-level consent check
  if (parsed?.consent === false) {
    return new Response(
      JSON.stringify({ success: true, ingested: 0, deduplicated: 0, skippedConsent: true }),
      { status: 202, headers: { "Content-Type": "application/json" } }
    );
  }

  const rawEvents: SingleAnalyticsEventInput[] = Array.isArray(parsed?.events)
    ? parsed.events
    : [parsed];

  if (rawEvents.length === 0 || rawEvents.length > 25) {
    throw new HttpError(400, "INVALID_BATCH_SIZE", "Provide between 1 and 25 analytics events per request.");
  }

  const validated: Array<{
    eventId: string;
    name: string;
    clientId: string;
    sessionId: string;
    platform: "windows_desktop" | "website";
    appVersion: string;
    timestampMicros?: number;
    params: Record<string, string | number | boolean>;
  }> = [];

  for (const item of rawEvents) {
    if (!item || typeof item !== "object") {
      throw new HttpError(400, "INVALID_ANALYTICS_EVENT", "Malformed analytics event item.");
    }
    if (item.consent === false) continue;

    const eventName = typeof item.name === "string" ? item.name.trim() : "";
    const platform = item.platform === "website" ? "website" : item.platform === "windows_desktop" ? "windows_desktop" : null;
    if (!platform) {
      throw new HttpError(400, "INVALID_PLATFORM", "platform must be 'windows_desktop' or 'website'.");
    }

    const allowedSet = platform === "website" ? ALLOWED_WEBSITE_EVENTS : ALLOWED_DESKTOP_EVENTS;
    if (!allowedSet.has(eventName)) {
      throw new HttpError(400, "INVALID_ANALYTICS_EVENT", `Unsupported analytics event: ${eventName}`);
    }

    const clientId = typeof item.client_id === "string" ? item.client_id.trim() : "";
    if (!clientId || clientId.length > 100) {
      throw new HttpError(400, "MISSING_CLIENT_ID", "Valid client_id is required.");
    }

    const sessionId = item.session_id !== undefined && item.session_id !== null ? String(item.session_id).trim() : "";
    if (!sessionId || sessionId.length > 64) {
      throw new HttpError(400, "MISSING_SESSION_ID", "Valid session_id is required.");
    }

    const eventId = typeof item.event_id === "string" ? item.event_id.trim().replace(/[^a-zA-Z0-9_-]/g, "") : "";
    if (!eventId || eventId.length < 6 || eventId.length > 80) {
      throw new HttpError(400, "MISSING_EVENT_ID", "Valid event_id (6-80 alphanumeric chars) is required.");
    }

    const appVersion = typeof item.app_version === "string" && item.app_version.trim()
      ? item.app_version.trim().slice(0, 40)
      : "unknown";

    const cleanParams = sanitizeEventParams(item.params, platform, appVersion);
    cleanParams.session_id = sessionId;

    validated.push({
      eventId,
      name: eventName,
      clientId,
      sessionId,
      platform,
      appVersion,
      timestampMicros:
        typeof item.timestamp_micros === "number" && Number.isFinite(item.timestamp_micros)
          ? Math.round(item.timestamp_micros)
          : undefined,
      params: cleanParams,
    });
  }

  // Deduplicate by eventId
  const freshEvents: typeof validated = [];
  let deduplicated = 0;

  for (const ev of validated) {
    if (isEventSeenInMemory(ev.eventId)) {
      deduplicated++;
      continue;
    }
    if (env.FIREBASE_SERVICE_ACCOUNT_JSON) {
      const inserted = await createFirestoreDoc(
        "analyticsEvents",
        ev.eventId,
        {
          eventId: ev.eventId,
          name: ev.name,
          platform: ev.platform,
          appVersion: ev.appVersion,
          uid: authenticatedUid,
          clientIdHash: ev.clientId.slice(0, 16),
          sessionId: ev.sessionId,
          errorCode: typeof ev.params.error_code === "string" ? ev.params.error_code : null,
          featureName: typeof ev.params.feature_name === "string" ? ev.params.feature_name : null,
          createdAt: new Date().toISOString(),
        },
        env
      ).catch(() => true); // Do not drop valid GA4 delivery if audit storage transiently hiccups

      if (!inserted) {
        markEventSeenInMemory(ev.eventId);
        deduplicated++;
        continue;
      }
    }
    markEventSeenInMemory(ev.eventId);
    freshEvents.push(ev);
  }

  if (freshEvents.length === 0) {
    return new Response(
      JSON.stringify({ success: true, ingested: 0, deduplicated, mpForwarded: false }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }

  // Aggregate daily counters in Firestore asynchronously
  const aggregatePromise = (async () => {
    const dateStr = getTodayUtcDate();
    const increments: Record<string, number> = {};
    for (const ev of freshEvents) {
      if (ev.platform === "windows_desktop") {
        increments.desktopEvents = (increments.desktopEvents || 0) + 1;
        increments[`desktop_${ev.name}`] = (increments[`desktop_${ev.name}`] || 0) + 1;
        const verKey = ev.appVersion.replace(/[^a-zA-Z0-9_]/g, "_");
        if (ev.name === "app_launch") {
          increments[`desktopVersion_${verKey}`] = (increments[`desktopVersion_${verKey}`] || 0) + 1;
        }
        if (ev.name === "app_error") {
          await recordErrorLog(
            {
              errorCode: String(ev.params.error_code || "DESKTOP_APP_ERROR"),
              category: "desktop",
              endpoint: "desktop_client",
              appVersion: ev.appVersion,
              platform: "windows_desktop",
              uid: authenticatedUid,
              requestId: ev.eventId,
              httpStatus: 0,
              message: String(ev.params.feature_name || "Desktop client reported error"),
            },
            env
          );
        }
      } else {
        increments.websiteEvents = (increments.websiteEvents || 0) + 1;
        increments[`web_${ev.name}`] = (increments[`web_${ev.name}`] || 0) + 1;
      }
    }
    if (Object.keys(increments).length > 0) {
      await commitFieldIncrements(
        "analyticsDaily",
        dateStr,
        increments,
        { date: dateStr, updatedAt: new Date().toISOString() },
        env
      );
      invalidateOverviewCache();
    }
  })();

  if (ctx && typeof ctx.waitUntil === "function") {
    ctx.waitUntil(aggregatePromise);
  } else {
    await aggregatePromise;
  }

  // Forward ONLY windows_desktop events to GA4 Measurement Protocol
  // (website events are already tracked directly by browser gtag.js on G-ENH2EC4X2F;
  // forwarding them here would double-count page_view/purchase/funnel events in GA4.)
  const desktopMpEvents = freshEvents.filter((ev) => ev.platform === "windows_desktop");
  const measurementId = env.GA4_MEASUREMENT_ID || "G-ENH2EC4X2F";
  let mpForwarded = false;
  let mpError: string | undefined;

  if (env.GA4_API_SECRET && desktopMpEvents.length > 0) {
    // Group by clientId so each MP POST uses a valid client_id
    const grouped = new Map<string, typeof desktopMpEvents>();
    for (const ev of desktopMpEvents) {
      const arr = grouped.get(ev.clientId) || [];
      arr.push(ev);
      grouped.set(ev.clientId, arr);
    }

    const mpUrl = `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(
      measurementId
    )}&api_secret=${encodeURIComponent(env.GA4_API_SECRET)}`;

    try {
      for (const [cid, list] of grouped.entries()) {
        const mpPayload: Record<string, unknown> = {
          client_id: cid,
          ...(authenticatedUid ? { user_id: authenticatedUid } : {}),
          ...(list[0]?.timestampMicros ? { timestamp_micros: list[0].timestampMicros } : {}),
          events: list.map((e) => ({
            name: e.name,
            params: e.params,
          })),
        };
        const mpRes = await fetch(mpUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(mpPayload),
        });
        if (!mpRes.ok) {
          mpError = `GA4 MP HTTP ${mpRes.status}`;
        } else {
          mpForwarded = true;
        }
      }
    } catch (err: any) {
      mpError = err?.message || "GA4 MP request failed";
    }
  }

  return new Response(
    JSON.stringify({
      success: true,
      ingested: freshEvents.length,
      deduplicated,
      mpForwarded,
      ...(mpError ? { mpError } : {}),
    }),
    { status: 200, headers: { "Content-Type": "application/json" } }
  );
}
