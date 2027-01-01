import {
  AdminAuditLogDoc,
  AdminSettingsDoc,
  Env,
  ErrorLogDoc,
  OrderDoc,
} from "../types";
import {
  commitFieldIncrements,
  createFirestoreDoc,
  getFirestoreDoc,
  listCollectionDocs,
  patchFirestoreDoc,
  runStructuredQuery,
} from "./firestore";
import { getPricingConfig } from "../config/pricing";
import { DEFAULT_TRIAL_CONFIG } from "../config/plans";

// Bounded 30s server cache for expensive admin overview aggregations
let overviewCache: { key: string; data: any; expiresAt: number } | null = null;

export function getCachedOverview(key: string): any | null {
  if (overviewCache && overviewCache.key === key && overviewCache.expiresAt > Date.now()) {
    return overviewCache.data;
  }
  return null;
}

export function setCachedOverview(key: string, data: any, ttlMs = 30_000): void {
  overviewCache = { key, data, expiresAt: Date.now() + ttlMs };
}

export function invalidateOverviewCache(): void {
  overviewCache = null;
}

export function getTodayUtcDate(): string {
  return new Date().toISOString().split("T")[0];
}

export function sanitizeModelKey(model: string): string {
  return model.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 60) || "unknown";
}

// ─── Orders Ledger (orders/{orderId}) ────────────────────────────────────────

export async function recordOrderInFirestore(order: OrderDoc, env: Env): Promise<void> {
  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) return;
  const created = await createFirestoreDoc("orders", order.orderId, order as any, env);
  if (!created) {
    // If order already exists (e.g. pending/failed -> paid), update safely without duplicating
    await patchFirestoreDoc(
      "orders",
      order.orderId,
      {
        paymentId: order.paymentId,
        status: order.status,
        amountInr: order.amountInr,
        planId: order.planId,
        eventId: order.eventId ?? null,
        refundedAt: order.refundedAt ?? null,
      },
      env
    );
  }
  invalidateOverviewCache();
}

export async function markOrderRefundedInFirestore(
  uid: string,
  paymentOrOrderId: string | null,
  refundedAt: string,
  env: Env
): Promise<void> {
  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) return;
  try {
    if (paymentOrOrderId) {
      const byId = await getFirestoreDoc<OrderDoc>("orders", paymentOrOrderId, env);
      if (byId) {
        await patchFirestoreDoc("orders", paymentOrOrderId, { status: "refunded", refundedAt }, env);
        invalidateOverviewCache();
        return;
      }
      const byPayment = await runStructuredQuery<OrderDoc & { _docId: string }>(
        {
          from: [{ collectionId: "orders" }],
          where: {
            fieldFilter: {
              field: { fieldPath: "paymentId" },
              op: "EQUAL",
              value: { stringValue: paymentOrOrderId },
            },
          },
          limit: 1,
        },
        env
      );
      if (byPayment[0]) {
        await patchFirestoreDoc("orders", byPayment[0]._docId || byPayment[0].orderId, { status: "refunded", refundedAt }, env);
        invalidateOverviewCache();
        return;
      }
    }

    // Fallback: latest paid order for this UID
    const recentPaid = await runStructuredQuery<OrderDoc & { _docId: string }>(
      {
        from: [{ collectionId: "orders" }],
        where: {
          compositeFilter: {
            op: "AND",
            filters: [
              { fieldFilter: { field: { fieldPath: "uid" }, op: "EQUAL", value: { stringValue: uid } } },
              { fieldFilter: { field: { fieldPath: "status" }, op: "EQUAL", value: { stringValue: "paid" } } },
            ],
          },
        },
        orderBy: [{ field: { fieldPath: "createdAt" }, direction: "DESCENDING" }],
        limit: 1,
      },
      env
    );
    if (recentPaid[0]) {
      await patchFirestoreDoc(
        "orders",
        recentPaid[0]._docId || recentPaid[0].orderId,
        { status: "refunded", refundedAt },
        env
      );
      invalidateOverviewCache();
    }
  } catch (err) {
    console.warn("[AdminStore] markOrderRefundedInFirestore failed:", err);
  }
}

// ─── Admin Audit Logs (append-only adminAuditLogs/{logId}) ───────────────────

export async function appendAdminAuditLog(entry: Omit<AdminAuditLogDoc, "logId" | "timestamp">, env: Env): Promise<string> {
  const logId = `audit_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;
  const doc: AdminAuditLogDoc = {
    ...entry,
    logId,
    timestamp: new Date().toISOString(),
  };
  await createFirestoreDoc("adminAuditLogs", logId, doc as any, env);
  invalidateOverviewCache();
  return logId;
}

// ─── Sanitized Error Logs (errorLogs/{errorId}) ──────────────────────────────

export async function recordErrorLog(
  entry: Omit<ErrorLogDoc, "errorId" | "timestamp">,
  env: Env
): Promise<void> {
  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) return;
  try {
    const errorId = `err_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;
    const dateStr = getTodayUtcDate();
    const doc: ErrorLogDoc = {
      errorId,
      errorCode: String(entry.errorCode || "UNKNOWN_ERROR").slice(0, 80),
      category: entry.category,
      endpoint: String(entry.endpoint || "").slice(0, 120),
      appVersion: entry.appVersion ? String(entry.appVersion).slice(0, 40) : null,
      platform: entry.platform,
      timestamp: new Date().toISOString(),
      uid: entry.uid || null,
      requestId: String(entry.requestId || errorId).slice(0, 64),
      httpStatus: Number(entry.httpStatus || 500),
      latencyMs: typeof entry.latencyMs === "number" ? Math.round(entry.latencyMs) : null,
      // Explicitly strip newlines and truncate to avoid storing sensitive payloads
      message: String(entry.message || "").replace(/\s+/g, " ").slice(0, 240),
    };
    await createFirestoreDoc("errorLogs", errorId, doc as any, env);
    await commitFieldIncrements(
      "analyticsDaily",
      dateStr,
      { totalErrors: 1 },
      { date: dateStr, updatedAt: new Date().toISOString() },
      env
    );
  } catch (err) {
    console.warn("[AdminStore] recordErrorLog failed:", err);
  }
}

// ─── Gemini & Deepgram Aggregate Accounting ───────────────────────────────────

export interface AiMetricInput {
  uid: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  failed: boolean;
  isScreenSolve: boolean;
  latencyMs: number;
  errorCode?: string | null;
  estimatedCostUsd: number;
}

export async function recordAiUsageMetrics(input: AiMetricInput, env: Env): Promise<void> {
  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) return;
  const dateStr = getTodayUtcDate();
  const nowIso = new Date().toISOString();
  const usageDocId = `${input.uid}_${dateStr}`;
  const modelField = sanitizeModelKey(input.model);

  const userIncrements: Record<string, number> = {
    geminiInputTokens: input.inputTokens,
    geminiOutputTokens: input.outputTokens,
    geminiTotalTokens: input.totalTokens,
    estimatedGeminiCost: input.estimatedCostUsd,
    [`modelUsage_${modelField}`]: 1,
  };
  if (input.failed) userIncrements.geminiFailedCalls = 1;
  if (input.isScreenSolve && !input.failed) userIncrements.screenSolveCalls = 1;

  const dailyIncrements: Record<string, number> = {
    aiRequests: 1,
    geminiInputTokens: input.inputTokens,
    geminiOutputTokens: input.outputTokens,
    geminiTotalTokens: input.totalTokens,
    estimatedGeminiCost: input.estimatedCostUsd,
    aiLatencySumMs: Math.round(input.latencyMs),
    aiLatencyCount: 1,
    [`model_${modelField}`]: 1,
  };
  if (input.failed) dailyIncrements.geminiFailedCalls = 1;
  if (input.isScreenSolve && !input.failed) dailyIncrements.screenSolves = 1;

  await Promise.all([
    commitFieldIncrements(
      "usage",
      usageDocId,
      userIncrements,
      {
        uid: input.uid,
        date: dateStr,
        ...(input.errorCode ? { lastErrorCode: input.errorCode } : {}),
        updatedAt: nowIso,
      },
      env
    ),
    commitFieldIncrements(
      "analyticsDaily",
      dateStr,
      dailyIncrements,
      { date: dateStr, updatedAt: nowIso },
      env
    ),
  ]);
  invalidateOverviewCache();
}

export async function recordSttUsageMetrics(
  uid: string,
  failed: boolean,
  errorCode: string | null,
  env: Env
): Promise<void> {
  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) return;
  const dateStr = getTodayUtcDate();
  const nowIso = new Date().toISOString();
  const usageDocId = `${uid}_${dateStr}`;
  const estCost = failed ? 0 : getPricingConfig(env).deepgramPerTokenGrantUsd;

  const userInc: Record<string, number> = failed
    ? { deepgramFailedCalls: 1 }
    : { deepgramTokenCalls: 1, estimatedDeepgramCost: estCost };

  const dailyInc: Record<string, number> = failed
    ? { deepgramFailedCalls: 1 }
    : { deepgramTokenCalls: 1, sttRequests: 1, estimatedDeepgramCost: estCost };

  await Promise.all([
    commitFieldIncrements(
      "usage",
      usageDocId,
      userInc,
      {
        uid,
        date: dateStr,
        ...(errorCode ? { lastErrorCode: errorCode } : {}),
        updatedAt: nowIso,
      },
      env
    ),
    commitFieldIncrements(
      "analyticsDaily",
      dateStr,
      dailyInc,
      { date: dateStr, updatedAt: nowIso },
      env
    ),
  ]);
  invalidateOverviewCache();
}

// ─── Settings & Paginated Collection Fetchers ────────────────────────────────

const DEFAULT_ADMIN_SETTINGS: AdminSettingsDoc = {
  reportingTimezone: "Asia/Kolkata",
  apiUsageAlertThreshold: 5000,
  dailyCostAlertUsd: 25,
  dataRetentionDays: 90,
  trialConfig: DEFAULT_TRIAL_CONFIG,
};

export async function getAdminSettings(env: Env): Promise<AdminSettingsDoc> {
  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) return DEFAULT_ADMIN_SETTINGS;
  const doc = await getFirestoreDoc<AdminSettingsDoc>("adminSettings", "config", env).catch(() => null);
  return {
    ...DEFAULT_ADMIN_SETTINGS,
    ...(doc || {}),
    trialConfig: {
      ...DEFAULT_TRIAL_CONFIG,
      ...(doc?.trialConfig || {}),
    },
  };
}

export async function saveAdminSettings(
  updates: Partial<AdminSettingsDoc>,
  adminUid: string,
  env: Env
): Promise<AdminSettingsDoc> {
  const current = await getAdminSettings(env);
  const currentTrial = current.trialConfig || DEFAULT_TRIAL_CONFIG;
  const incomingTrial = updates.trialConfig;
  const nextTrial = incomingTrial
    ? {
        enabled:
          typeof incomingTrial.enabled === "boolean"
            ? incomingTrial.enabled
            : currentTrial.enabled,
        durationSeconds:
          typeof incomingTrial.durationSeconds === "number"
            ? Math.max(60, Math.min(7200, Math.round(incomingTrial.durationSeconds)))
            : currentTrial.durationSeconds,
        screenSolvesQuota:
          typeof incomingTrial.screenSolvesQuota === "number"
            ? Math.max(0, Math.min(500, Math.round(incomingTrial.screenSolvesQuota)))
            : currentTrial.screenSolvesQuota,
        validityDays:
          typeof incomingTrial.validityDays === "number"
            ? Math.max(1, Math.min(90, Math.round(incomingTrial.validityDays)))
            : currentTrial.validityDays,
        cooldownDays:
          typeof incomingTrial.cooldownDays === "number"
            ? Math.max(1, Math.min(365, Math.round(incomingTrial.cooldownDays)))
            : currentTrial.cooldownDays,
        requireDeviceCheck:
          typeof incomingTrial.requireDeviceCheck === "boolean"
            ? incomingTrial.requireDeviceCheck
            : currentTrial.requireDeviceCheck,
      }
    : currentTrial;

  const next: AdminSettingsDoc = {
    reportingTimezone: updates.reportingTimezone || current.reportingTimezone,
    apiUsageAlertThreshold:
      typeof updates.apiUsageAlertThreshold === "number"
        ? Math.max(100, updates.apiUsageAlertThreshold)
        : current.apiUsageAlertThreshold,
    dailyCostAlertUsd:
      typeof updates.dailyCostAlertUsd === "number"
        ? Math.max(1, updates.dailyCostAlertUsd)
        : current.dailyCostAlertUsd,
    dataRetentionDays:
      typeof updates.dataRetentionDays === "number"
        ? Math.max(7, Math.min(365, updates.dataRetentionDays))
        : current.dataRetentionDays,
    trialConfig: nextTrial,
    updatedAt: new Date().toISOString(),
    updatedByUid: adminUid,
  };
  await patchFirestoreDoc("adminSettings", "config", next as any, env);
  return next;
}

export async function fetchAllFromCollection<T = Record<string, any>>(
  collection: string,
  env: Env,
  maxDocs = 1000
): Promise<T[]> {
  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) return [];
  const all: T[] = [];
  let pageToken: string | undefined;
  do {
    const res = await listCollectionDocs<T>(collection, env, Math.min(300, maxDocs - all.length), pageToken);
    all.push(...res.docs);
    pageToken = res.nextPageToken;
  } while (pageToken && all.length < maxDocs);
  return all;
}
