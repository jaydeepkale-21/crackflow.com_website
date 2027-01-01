import { AuthenticatedUser, Env } from "../types";
import {
  HttpError,
  requireActiveEntitlement,
  getCachedProfile,
  updateCachedEntitlement,
  updateCachedEntitlementScreenSolves,
} from "../middleware/auth";
import {
  getActiveSessionFromFirestore,
  getSessionByIdFromFirestore,
  fetchUserFromFirestore,
  atomicReserveScreenQuota,
  refundScreenQuota,
} from "../lib/firestore";
import { estimateGeminiCostUsd } from "../config/pricing";
import { recordAiUsageMetrics, recordErrorLog } from "../lib/adminStore";

function scheduleBackground(promise: Promise<unknown>, ctx?: ExecutionContext): void {
  if (ctx && typeof ctx.waitUntil === "function") {
    ctx.waitUntil(promise);
  } else {
    promise.catch(() => {});
  }
}

/**
 * POST /v1/ai/complete
 * Proxies AI completion requests to Google Gemini API using server-side GEMINI_API_KEY.
 *
 * Supports two distinct execution modes:
 * 1. Screenshot AI Solves (source === "screen_capture"):
 *    - Independent of live interview sessions (does NOT require "Start Interview").
 *    - Enforces dedicated screenshot quota with zero-floor optimistic concurrency control.
 *    - Atomically refunds quota if Gemini fails pre-stream.
 *    - Returns X-Screen-Solves-Remaining and X-Is-Unlimited response headers.
 *
 * 2. Voice/Audio Interview AI (standard completion):
 *    - Strictly requires active interview session and unexhausted interview seconds.
 *    - Enforces session ownership and time balance.
 */
export async function handleAiComplete(
  request: Request,
  user: AuthenticatedUser,
  env: Env,
  ctx?: ExecutionContext
): Promise<Response> {
  const startedAtMs = Date.now();
  const requestId = `req_${crypto.randomUUID().slice(0, 12)}`;
  let body: any;
  try {
    body = await request.json();
  } catch {
    throw new HttpError(400, "BAD_REQUEST", "Invalid JSON request body.");
  }

  const isScreenSolve = body?.source === "screen_capture";
  let screenReservation: { remainingSolves: number; isUnlimited: boolean; alreadyReserved?: boolean } | null = null;
  let idempotencyKey: string = "";

  if (isScreenSolve) {
    // ---------------------------------------------------------
    // SCREENSHOT AI SOLVE BRANCH
    // ---------------------------------------------------------
    // 1. Authoritative entitlement check (cached with 60s bounded TTL or fresh)
    let profile = getCachedProfile(user.uid);
    if (!profile) {
      profile = await fetchUserFromFirestore(user.uid, user.rawToken, env);
      if (profile) {
        updateCachedEntitlement(user.uid, profile);
      }
    }

    const planTier = profile?.planTier || "none";
    const subscriptionStatus = profile?.subscriptionStatus || "none";
    const isLifetime = profile?.lifetime === true || planTier === "lifetime";
    const isPack =
      profile?.accessType === "pack" ||
      ["free_trial", "interview_1h", "interview_6h", "interview_24h"].includes(planTier);
    const isSub =
      profile?.accessType === "subscription" ||
      ["monthly", "yearly", "starter", "pro", "lifetime"].includes(planTier);

    if (!isPack && !isSub) {
      throw new HttpError(
        403,
        "SCREEN_ACCESS_REQUIRED",
        "A paid CrackFlow plan is required to use Screenshot AI."
      );
    }

    const now = Date.now();
    if (isPack && profile?.packExpiresAt) {
      if (new Date(profile.packExpiresAt).getTime() < now) {
        throw new HttpError(
          403,
          "SCREEN_ACCESS_EXPIRED",
          "Your CrackFlow interview pack has expired. Please purchase a new pack to continue."
        );
      }
    }

    if (isSub && !isLifetime) {
      if (subscriptionStatus !== "active") {
        throw new HttpError(
          403,
          "SCREEN_ACCESS_EXPIRED",
          "Your CrackFlow subscription is not active."
        );
      }
      if (profile?.currentPeriodEnd && new Date(profile.currentPeriodEnd).getTime() < now) {
        throw new HttpError(
          403,
          "SCREEN_ACCESS_EXPIRED",
          "Your CrackFlow subscription period has ended. Please renew to continue."
        );
      }
    }

    // 2. Concurrency-Safe Durable Atomic Quota Reservation
    const rawKey =
      (typeof body?.idempotencyKey === "string" && body.idempotencyKey.trim()) ||
      request.headers.get("X-Idempotency-Key") ||
      "";
    idempotencyKey = rawKey.trim() || crypto.randomUUID();

    const reservation = await atomicReserveScreenQuota(user.uid, idempotencyKey, env);
    if (!reservation.success) {
      if (reservation.error === "SCREEN_QUOTA_EXHAUSTED") {
        throw new HttpError(
          403,
          "SCREEN_QUOTA_EXHAUSTED",
          "Your Screenshot AI quota has been exhausted. Please upgrade your plan or purchase additional solves."
        );
      }
      if (reservation.error === "SCREEN_ACCESS_EXPIRED") {
        throw new HttpError(
          403,
          "SCREEN_ACCESS_EXPIRED",
          "Your CrackFlow access has expired. Please renew your plan."
        );
      }
      throw new HttpError(
        500,
        "SCREEN_QUOTA_RESERVATION_FAILED",
        "Failed to reserve screenshot quota. Please try again."
      );
    }

    screenReservation = reservation;
    updateCachedEntitlementScreenSolves(user.uid, reservation.remainingSolves);
  } else {
    // ---------------------------------------------------------
    // STANDARD AUDIO INTERVIEW AI COMPLETION BRANCH
    // ---------------------------------------------------------
    const entitledUser = await requireActiveEntitlement(
      user,
      env,
      "An active paid plan is required to use CrackFlow AI."
    );

    // 1. Enforce remaining interview balance
    if (entitledUser.remainingSeconds <= 0) {
      throw new HttpError(
        403,
        "USAGE_EXHAUSTED",
        "Your interview time has been exhausted. Please purchase additional hours to continue."
      );
    }

    // 2. Enforce active interview session to prevent direct API bypass
    const activeSession = await getActiveSessionFromFirestore(entitledUser.uid, env);
    if (!activeSession) {
      throw new HttpError(
        403,
        "SESSION_REQUIRED",
        "An active interview session is required to use CrackFlow AI. Please start an interview session first."
      );
    }

    // 2b. Server-side session deadline & paid credit enforcement
    const nowMs = Date.now();
    const sessionStartMs = new Date(activeSession.startedAt).getTime();
    const elapsedSeconds = Math.max(0, Math.floor((nowMs - sessionStartMs) / 1000));
    if (elapsedSeconds >= entitledUser.remainingSeconds) {
      throw new HttpError(
        403,
        "USAGE_EXHAUSTED",
        "Your interview session has reached the allocated credit limit. Please end the session or purchase additional hours."
      );
    }

    // 3. If a specific sessionId is provided, strictly enforce ownership
    const reqSessionId = body?.sessionId || body?.payload?.sessionId;
    if (reqSessionId) {
      if (activeSession.sessionId !== reqSessionId) {
        const otherSession = await getSessionByIdFromFirestore(reqSessionId, env);
        if (otherSession && otherSession.uid !== entitledUser.uid) {
          throw new HttpError(403, "FORBIDDEN", "You do not own this interview session.");
        }
        throw new HttpError(403, "FORBIDDEN", "Invalid or inactive session ID.");
      }
    }
  }

  // ---------------------------------------------------------
  // GEMINI API CALL (Shared Provider Dispatch)
  // ---------------------------------------------------------
  const geminiKey = env.GEMINI_API_KEY;

  if (!geminiKey) {
    console.warn("[Worker AI] GEMINI_API_KEY not configured in worker secrets. Returning dev simulation response.");
    const simHeaders: Record<string, string> = { "Content-Type": "application/json" };
    if (screenReservation) {
      simHeaders["X-Screen-Solves-Remaining"] = screenReservation.remainingSolves.toString();
      simHeaders["X-Is-Unlimited"] = screenReservation.isUnlimited ? "true" : "false";
    }
    return new Response(
      JSON.stringify({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: "### Solution (Development Mode)\nGEMINI_API_KEY is not configured in worker secrets. Set GEMINI_API_KEY in .dev.vars to enable live AI responses.",
                },
              ],
            },
          },
        ],
      }),
      {
        status: 200,
        headers: simHeaders,
      }
    );
  }

  // Use requested model or default to ultra-low latency gemini-3.1-flash-lite
  const requestedModel = typeof body.model === "string" && body.model.trim() ? body.model.trim() : "gemini-3.1-flash-lite";
  const modelCandidates = [
    requestedModel,
    "gemini-3.5-flash-lite",
    "gemini-flash-latest",
    "gemini-3.8-flash",
  ].filter((m, idx, arr) => arr.indexOf(m) === idx);

  const stream = body.stream === true;
  const geminiPayload = body.payload || {
    contents: body.contents,
    generationConfig: body.generationConfig,
    systemInstruction: body.systemInstruction,
    safetySettings: body.safetySettings,
  };

  // Inject low-latency thinking budget control
  geminiPayload.generationConfig = {
    ...(geminiPayload.generationConfig || {}),
    thinkingConfig: {
      thinkingBudget: 0,
    },
  };

  let geminiRes: Response | null = null;
  let winningModel: string = requestedModel;
  let lastErrorText: string = "";
  let lastStatus: number = 500;

  for (const candidateModel of modelCandidates) {
    const endpoint = stream
      ? `https://generativelanguage.googleapis.com/v1beta/models/${candidateModel}:streamGenerateContent?alt=sse&key=${geminiKey}`
      : `https://generativelanguage.googleapis.com/v1beta/models/${candidateModel}:generateContent?key=${geminiKey}`;

    // Up to 2 attempts per candidate model (in case of momentary connection / location hiccup)
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(geminiPayload),
        });

        if (res.ok) {
          geminiRes = res;
          winningModel = candidateModel;
          break;
        }

        lastStatus = res.status;
        lastErrorText = await res.text().catch(() => "");
        console.warn(`[Worker AI] Model ${candidateModel} (attempt ${attempt}) returned ${res.status}: ${lastErrorText}`);

        // If it's an unrecoverable auth error with the key itself, abort immediately
        if (res.status === 401 || (res.status === 403 && lastErrorText.includes("API_KEY_INVALID"))) {
          break;
        }

        // Wait brief delay before retry
        await new Promise((r) => setTimeout(r, 200 * attempt));
      } catch (err: any) {
        console.warn(`[Worker AI] Network error fetching ${candidateModel} (attempt ${attempt}):`, err);
        await new Promise((r) => setTimeout(r, 200 * attempt));
      }
    }

    if (geminiRes && geminiRes.ok) {
      break;
    }

    // Stop trying models if key itself is invalid
    if (lastStatus === 401 || (lastStatus === 403 && lastErrorText.includes("API_KEY_INVALID"))) {
      break;
    }
  }

  if (!geminiRes || !geminiRes.ok) {
    console.error("[Worker AI] All candidate models failed:", lastStatus, lastErrorText);
    const latencyMs = Date.now() - startedAtMs;
    const errorCode = `GEMINI_HTTP_${lastStatus}`;
    scheduleBackground(
      Promise.all([
        recordAiUsageMetrics(
          {
            uid: user.uid,
            model: requestedModel,
            inputTokens: 0,
            outputTokens: 0,
            totalTokens: 0,
            failed: true,
            isScreenSolve,
            latencyMs,
            errorCode,
            estimatedCostUsd: 0,
          },
          env
        ),
        recordErrorLog(
          {
            errorCode,
            category: "ai",
            endpoint: "/v1/ai/complete",
            platform: "worker",
            uid: user.uid,
            requestId,
            httpStatus: lastStatus,
            latencyMs,
            message: `Gemini model ${requestedModel} failed with HTTP ${lastStatus}`,
          },
          env
        ),
      ]),
      ctx
    );

    if (screenReservation && idempotencyKey && !screenReservation.alreadyReserved) {
      await refundScreenQuota(user.uid, idempotencyKey, `gemini_error_${lastStatus}`, env);
      updateCachedEntitlementScreenSolves(user.uid, screenReservation.remainingSolves + 1);
    }
    return new Response(lastErrorText || JSON.stringify({ error: { message: "AI provider service temporarily unavailable." } }), {
      status: lastStatus,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (stream && geminiRes.body) {
    // Pass-through Server-Sent Events stream while passively extracting usageMetadata
    const headers = new Headers({
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });
    if (screenReservation) {
      headers.set("X-Screen-Solves-Remaining", screenReservation.remainingSolves.toString());
      headers.set("X-Is-Unlimited", screenReservation.isUnlimited ? "true" : "false");
    }

    let inputTokens = 0;
    let outputTokens = 0;
    let totalTokens = 0;
    let textBuffer = "";
    const decoder = new TextDecoder();

    const inspectUsageFromChunk = (text: string) => {
      textBuffer += text;
      const lines = textBuffer.split("\n");
      textBuffer = lines.pop() || "";
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const raw = line.slice(5).trim();
        if (!raw || raw === "[DONE]") continue;
        try {
          const parsedChunk = JSON.parse(raw);
          const usage = parsedChunk?.usageMetadata;
          if (usage) {
            if (typeof usage.promptTokenCount === "number") inputTokens = usage.promptTokenCount;
            if (typeof usage.candidatesTokenCount === "number") outputTokens = usage.candidatesTokenCount;
            if (typeof usage.totalTokenCount === "number") totalTokens = usage.totalTokenCount;
          }
        } catch {
          // ignore partial or non-JSON SSE lines
        }
      }
    };

    const ts = new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        controller.enqueue(chunk);
        inspectUsageFromChunk(decoder.decode(chunk, { stream: true }));
      },
      flush() {
        if (textBuffer) inspectUsageFromChunk("\n");
        const resolvedTotal = totalTokens || inputTokens + outputTokens;
        const estimatedCostUsd = estimateGeminiCostUsd(winningModel, inputTokens, outputTokens, env);
        scheduleBackground(
          recordAiUsageMetrics(
            {
              uid: user.uid,
              model: winningModel,
              inputTokens,
              outputTokens,
              totalTokens: resolvedTotal,
              failed: false,
              isScreenSolve,
              latencyMs: Date.now() - startedAtMs,
              estimatedCostUsd,
            },
            env
          ),
          ctx
        );
      },
    });

    return new Response(geminiRes.body.pipeThrough(ts), {
      status: 200,
      headers,
    });
  }

  const data = (await geminiRes.json()) as any;
  const usage = data?.usageMetadata || {};
  const inputTokens = Number(usage.promptTokenCount || 0);
  const outputTokens = Number(usage.candidatesTokenCount || 0);
  const totalTokens = Number(usage.totalTokenCount || inputTokens + outputTokens);
  const estimatedCostUsd = estimateGeminiCostUsd(winningModel, inputTokens, outputTokens, env);

  scheduleBackground(
    recordAiUsageMetrics(
      {
        uid: user.uid,
        model: winningModel,
        inputTokens,
        outputTokens,
        totalTokens,
        failed: false,
        isScreenSolve,
        latencyMs: Date.now() - startedAtMs,
        estimatedCostUsd,
      },
      env
    ),
    ctx
  );

  const headers = new Headers({ "Content-Type": "application/json" });
  if (screenReservation) {
    headers.set("X-Screen-Solves-Remaining", screenReservation.remainingSolves.toString());
    headers.set("X-Is-Unlimited", screenReservation.isUnlimited ? "true" : "false");
  }
  return new Response(JSON.stringify(data), {
    status: 200,
    headers,
  });
}
