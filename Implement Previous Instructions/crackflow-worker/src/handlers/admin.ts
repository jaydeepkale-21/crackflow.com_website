import {
  AdminIdentity,
  Env,
  FirestoreUserProfile,
  InterviewSessionDoc,
  OrderDoc,
} from "../types";
import { HttpError, invalidateEntitlementCache, parseAdminAllowlists } from "../middleware/auth";
import {
  atomicIncrementUsage,
  fetchUserFromFirestore,
  getFirestoreDoc,
  getServiceAccountAccessToken,
  patchFirestoreDoc,
  runStructuredQuery,
  updateSessionInFirestore,
  updateUserInFirestore,
} from "../lib/firestore";
import {
  appendAdminAuditLog,
  fetchAllFromCollection,
  getAdminSettings,
  getCachedOverview,
  invalidateOverviewCache,
  saveAdminSettings,
  setCachedOverview,
} from "../lib/adminStore";
import { getPricingConfig } from "../config/pricing";
import {
  DEFAULT_LIFETIME_FAIR_USE_SECONDS,
  DEFAULT_MONTHLY_FAIR_USE_SECONDS,
  DEFAULT_YEARLY_FAIR_USE_SECONDS,
  PACK_CONFIGS,
  SUBSCRIPTION_CONFIGS,
} from "../config/plans";

function parsePagination(url: URL, defaultLimit = 25) {
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || String(defaultLimit), 10) || defaultLimit));
  return { page, limit };
}

function paginate<T>(items: T[], page: number, limit: number) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  return {
    items: items.slice(start, start + limit),
    pagination: { page: safePage, limit, total, totalPages },
  };
}

function parseRangeDays(rangeParam: string | null): number {
  if (rangeParam === "7d") return 7;
  if (rangeParam === "90d") return 90;
  return 30;
}

function jsonRes(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function computeUserMetrics(u: FirestoreUserProfile & { _docId?: string }) {
  const uid = u.uid || u._docId || "";
  const planTier = u.planTier || "none";
  const now = Date.now();
  const isPack =
    u.accessType === "pack" || ["free_trial", "interview_1h", "interview_6h", "interview_24h"].includes(planTier);
  const isSub =
    u.accessType === "subscription" || ["monthly", "yearly", "starter", "pro", "lifetime"].includes(planTier);

  let remainingSeconds = 0;
  let totalUsedSeconds = 0;
  let hasActiveAccess = false;

  if (u.suspended) {
    hasActiveAccess = false;
  } else if (isPack) {
    const total = u.packTotalSeconds || 0;
    const used = u.packUsedSeconds || 0;
    totalUsedSeconds = used;
    remainingSeconds = Math.max(0, total - used);
    const expired = u.packExpiresAt ? new Date(u.packExpiresAt).getTime() < now : false;
    hasActiveAccess = remainingSeconds > 0 && !expired;
  } else if (isSub) {
    const isLifetime = u.lifetime === true || planTier === "lifetime";
    const defaultTotal = isLifetime
      ? DEFAULT_LIFETIME_FAIR_USE_SECONDS
      : planTier === "yearly"
      ? DEFAULT_YEARLY_FAIR_USE_SECONDS
      : DEFAULT_MONTHLY_FAIR_USE_SECONDS;
    const total = u.subscriptionFairUseSeconds || defaultTotal;
    const used = u.subscriptionUsedSeconds || 0;
    totalUsedSeconds = used;
    remainingSeconds = Math.max(0, total - used);
    const expired = !isLifetime && u.currentPeriodEnd ? new Date(u.currentPeriodEnd).getTime() < now : false;
    hasActiveAccess = (u.subscriptionStatus === "active" || isLifetime) && !expired && remainingSeconds > 0;
  }

  return {
    uid,
    email: u.email || null,
    displayName: u.displayName || null,
    photoURL: u.photoURL || null,
    planTier,
    subscriptionStatus: u.subscriptionStatus || "none",
    paymentProvider: u.paymentProvider || "none",
    accessType: u.accessType || (isPack ? "pack" : isSub ? "subscription" : "none"),
    lifetime: Boolean(u.lifetime),
    suspended: Boolean(u.suspended),
    suspendedReason: u.suspendedReason || null,
    hasActiveAccess,
    remainingSeconds,
    totalUsedSeconds,
    screenSolvesRemaining: u.screenSolvesRemaining ?? 0,
    screenSolvesUsed: u.screenSolvesUsed ?? 0,
    screenSolvesTotal: u.screenSolvesTotal ?? 0,
    expiresAt: u.currentPeriodEnd || u.packExpiresAt || null,
    createdAt: u.createdAt || null,
    updatedAt: u.updatedAt || null,
    lastActivityAt: u.lastActivityAt || u.updatedAt || null,
  };
}

// ─── 1. GET /v1/admin/overview ───────────────────────────────────────────────

export async function handleAdminOverview(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const days = parseRangeDays(url.searchParams.get("range"));
  const cacheKey = `overview_${days}d`;
  const cached = getCachedOverview(cacheKey);
  if (cached) {
    return jsonRes({ ...cached, cached: true });
  }

  const [users, sessions, orders, dailyDocs] = await Promise.all([
    fetchAllFromCollection<FirestoreUserProfile & { _docId?: string }>("users", env, 1000),
    fetchAllFromCollection<InterviewSessionDoc>("sessions", env, 1000),
    fetchAllFromCollection<OrderDoc>("orders", env, 1000),
    fetchAllFromCollection<Record<string, any>>("analyticsDaily", env, 120),
  ]);

  const now = Date.now();
  const todayStr = new Date().toISOString().split("T")[0];
  const weekAgoMs = now - 7 * 86400_000;
  const monthAgoMs = now - 30 * 86400_000;
  const rangeStartStr = new Date(now - (days - 1) * 86400_000).toISOString().split("T")[0];

  let newToday = 0;
  let newWeek = 0;
  let newMonth = 0;
  let paidUsers = 0;
  let freeUsers = 0;
  let suspendedUsers = 0;
  let activeUsers = 0;
  let activeSubscriptions = 0;
  let canceledSubscriptions = 0;
  let totalScreenSolves = 0;

  const dayMap = new Map<string, {
    date: string;
    registrations: number;
    revenueInr: number;
    refundsInr: number;
    interviewMinutes: number;
    aiRequests: number;
    sttRequests: number;
    desktopLaunches: number;
  }>();

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now - i * 86400_000).toISOString().split("T")[0];
    dayMap.set(d, {
      date: d,
      registrations: 0,
      revenueInr: 0,
      refundsInr: 0,
      interviewMinutes: 0,
      aiRequests: 0,
      sttRequests: 0,
      desktopLaunches: 0,
    });
  }

  for (const raw of users) {
    const m = computeUserMetrics(raw);
    if (m.suspended) suspendedUsers++;
    if (m.planTier !== "none" && (m.hasActiveAccess || m.subscriptionStatus === "active")) {
      paidUsers++;
    } else {
      freeUsers++;
    }
    if (m.accessType === "subscription" && m.subscriptionStatus === "active") activeSubscriptions++;
    if (m.subscriptionStatus === "canceled") canceledSubscriptions++;
    totalScreenSolves += m.screenSolvesUsed;

    const createdMs = m.createdAt ? new Date(m.createdAt).getTime() : 0;
    if (m.createdAt && m.createdAt.startsWith(todayStr)) newToday++;
    if (createdMs >= weekAgoMs) newWeek++;
    if (createdMs >= monthAgoMs) newMonth++;

    const actMs = m.lastActivityAt ? new Date(m.lastActivityAt).getTime() : 0;
    if (actMs >= monthAgoMs) activeUsers++;

    if (m.createdAt) {
      const d = m.createdAt.split("T")[0];
      const slot = dayMap.get(d);
      if (slot) slot.registrations++;
    }
  }

  let todayRevenueInr = 0;
  let weeklyRevenueInr = 0;
  let monthlyRevenueInr = 0;
  let grossRevenueInr = 0;
  let refundAmountInr = 0;
  let successfulPayments = 0;
  let failedPayments = 0;

  for (const o of orders) {
    const amt = Number(o.amountInr || 0);
    const createdMs = o.createdAt ? new Date(o.createdAt).getTime() : 0;
    if (o.status === "paid" || o.status === "refunded") {
      grossRevenueInr += amt;
      successfulPayments++;
      if (o.createdAt?.startsWith(todayStr)) todayRevenueInr += amt;
      if (createdMs >= weekAgoMs) weeklyRevenueInr += amt;
      if (createdMs >= monthAgoMs) monthlyRevenueInr += amt;
      const d = o.createdAt?.split("T")[0];
      const slot = d ? dayMap.get(d) : undefined;
      if (slot) slot.revenueInr += amt;
    }
    if (o.status === "refunded") {
      refundAmountInr += amt;
      const rd = (o.refundedAt || o.createdAt)?.split("T")[0];
      const slot = rd ? dayMap.get(rd) : undefined;
      if (slot) slot.refundsInr += amt;
    } else if (o.status === "failed") {
      failedPayments++;
    }
  }

  let activeSessions = 0;
  let completedSessions = 0;
  let abandonedSessions = 0;
  let totalInterviewSeconds = 0;

  for (const s of sessions) {
    if (s.status === "active") activeSessions++;
    else if (s.status === "completed") completedSessions++;
    else if (s.status === "abandoned" || s.status === "expired") abandonedSessions++;
    const dur = Number(s.durationSeconds || 0);
    totalInterviewSeconds += dur;
    const sd = s.startedAt?.split("T")[0];
    const slot = sd ? dayMap.get(sd) : undefined;
    if (slot) slot.interviewMinutes += Math.round(dur / 60);
  }

  let totalAiRequests = 0;
  let totalSttRequests = 0;
  let desktopLaunches = 0;
  let desktopLogins = 0;
  let websiteDownloads = 0;

  for (const dDoc of dailyDocs) {
    const d = dDoc.date || dDoc._docId;
    const ai = Number(dDoc.aiRequests || 0);
    const stt = Number(dDoc.sttRequests || dDoc.deepgramTokenCalls || 0);
    const solves = Number(dDoc.screenSolves || 0);
    totalAiRequests += ai;
    totalSttRequests += stt;
    if (solves > 0 && totalScreenSolves === 0) totalScreenSolves += solves;

    if (!d || d < rangeStartStr) continue;
    desktopLaunches += Number(dDoc.desktop_app_launch || 0);
    desktopLogins += Number(dDoc.desktop_app_login || 0);
    websiteDownloads += Number(dDoc.web_download_click || 0);

    const slot = dayMap.get(d);
    if (slot) {
      slot.aiRequests += ai;
      slot.sttRequests += stt;
      slot.desktopLaunches += Number(dDoc.desktop_app_launch || 0);
    }
  }

  const result = {
    rangeDays: days,
    cached: false,
    users: {
      total: users.length,
      newToday,
      newWeek,
      newMonth,
      activeUsers,
      freeUsers,
      paidUsers,
      suspendedUsers,
    },
    revenue: {
      currency: "INR",
      todayRevenueInr,
      weeklyRevenueInr,
      monthlyRevenueInr,
      grossRevenueInr,
      refundAmountInr,
      netRevenueInr: Math.max(0, grossRevenueInr - refundAmountInr),
      successfulPayments,
      failedPayments,
      activeSubscriptions,
      canceledSubscriptions,
    },
    application: {
      activeSessions,
      completedSessions,
      abandonedSessions,
      totalInterviewMinutes: Math.round(totalInterviewSeconds / 60),
      totalScreenshotSolves: totalScreenSolves,
      totalAiRequests,
      totalSttRequests,
    },
    funnel: {
      registrations: users.length,
      websiteDownloads,
      desktopLaunches,
      desktopLogins,
      firstInterviews: sessions.length,
      paidConversions: successfulPayments,
    },
    dailySeries: Array.from(dayMap.values()),
  };

  setCachedOverview(cacheKey, result, 30_000);
  return jsonRes(result);
}

// ─── 2. Users Management ─────────────────────────────────────────────────────

export async function handleAdminListUsers(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const { page, limit } = parsePagination(url);
  const q = (url.searchParams.get("q") || "").trim().toLowerCase();
  const planFilter = (url.searchParams.get("plan") || "").trim().toLowerCase();
  const statusFilter = (url.searchParams.get("status") || "").trim().toLowerCase();

  const rawUsers = await fetchAllFromCollection<FirestoreUserProfile & { _docId?: string }>("users", env, 1000);
  let mapped = rawUsers.map(computeUserMetrics);

  if (q) {
    mapped = mapped.filter(
      (u) =>
        u.uid.toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.displayName || "").toLowerCase().includes(q)
    );
  }
  if (planFilter && planFilter !== "all") {
    mapped = mapped.filter((u) => u.planTier.toLowerCase() === planFilter);
  }
  if (statusFilter && statusFilter !== "all") {
    if (statusFilter === "suspended") {
      mapped = mapped.filter((u) => u.suspended);
    } else {
      mapped = mapped.filter((u) => u.subscriptionStatus.toLowerCase() === statusFilter);
    }
  }

  mapped.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  return jsonRes(paginate(mapped, page, limit));
}

export async function handleAdminGetUser(uid: string, env: Env): Promise<Response> {
  const raw = await getFirestoreDoc<FirestoreUserProfile & { _docId?: string }>("users", uid, env);
  if (!raw) {
    throw new HttpError(404, "USER_NOT_FOUND", "User profile not found.");
  }

  const [sessions, orders, usageRows, auditLogs] = await Promise.all([
    runStructuredQuery<InterviewSessionDoc>(
      {
        from: [{ collectionId: "sessions" }],
        where: { fieldFilter: { field: { fieldPath: "uid" }, op: "EQUAL", value: { stringValue: uid } } },
        limit: 50,
      },
      env
    ).catch(() => []),
    runStructuredQuery<OrderDoc>(
      {
        from: [{ collectionId: "orders" }],
        where: { fieldFilter: { field: { fieldPath: "uid" }, op: "EQUAL", value: { stringValue: uid } } },
        limit: 50,
      },
      env
    ).catch(() => []),
    runStructuredQuery<Record<string, any>>(
      {
        from: [{ collectionId: "usage" }],
        where: { fieldFilter: { field: { fieldPath: "uid" }, op: "EQUAL", value: { stringValue: uid } } },
        limit: 60,
      },
      env
    ).catch(() => []),
    runStructuredQuery<Record<string, any>>(
      {
        from: [{ collectionId: "adminAuditLogs" }],
        where: { fieldFilter: { field: { fieldPath: "targetUid" }, op: "EQUAL", value: { stringValue: uid } } },
        limit: 50,
      },
      env
    ).catch(() => []),
  ]);

  sessions.sort((a, b) => (b.startedAt || "").localeCompare(a.startedAt || ""));
  orders.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  usageRows.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  auditLogs.sort((a, b) => String(b.timestamp || "").localeCompare(String(a.timestamp || "")));

  return jsonRes({
    user: computeUserMetrics(raw),
    rawProfile: raw,
    sessions,
    orders,
    usageHistory: usageRows,
    auditLogs,
  });
}

export async function handleAdminPatchUser(
  request: Request,
  uid: string,
  admin: AdminIdentity,
  env: Env
): Promise<Response> {
  let body: any;
  try {
    body = await request.json();
  } catch {
    throw new HttpError(400, "BAD_REQUEST", "Invalid JSON body.");
  }

  const action = String(body?.action || "").trim();
  const reason = String(body?.reason || "").trim();
  if (!reason || reason.length < 3) {
    throw new HttpError(400, "REASON_REQUIRED", "An explicit administrative reason (min 3 chars) is required.");
  }

  const profile = await fetchUserFromFirestore(uid, "", env);
  if (!profile) {
    throw new HttpError(404, "USER_NOT_FOUND", "Target user document does not exist.");
  }

  const nowIso = new Date().toISOString();
  const previousValue: Record<string, unknown> = {
    planTier: profile.planTier,
    subscriptionStatus: profile.subscriptionStatus,
    paymentProvider: profile.paymentProvider,
    packTotalSeconds: profile.packTotalSeconds ?? null,
    packUsedSeconds: profile.packUsedSeconds ?? null,
    subscriptionFairUseSeconds: profile.subscriptionFairUseSeconds ?? null,
    subscriptionUsedSeconds: profile.subscriptionUsedSeconds ?? null,
    screenSolvesTotal: profile.screenSolvesTotal ?? null,
    screenSolvesRemaining: profile.screenSolvesRemaining ?? null,
    suspended: Boolean(profile.suspended),
  };

  let updates: Partial<FirestoreUserProfile> = { updatedAt: nowIso };
  const requestId = `req_${crypto.randomUUID().slice(0, 12)}`;

  if (action === "grant_time" || action === "deduct_time") {
    const seconds = Math.round(Number(body?.seconds || 0));
    if (!Number.isFinite(seconds) || seconds <= 0) {
      throw new HttpError(400, "INVALID_SECONDS", "seconds must be a positive integer.");
    }

    const isSub = profile.accessType === "subscription" || ["monthly", "yearly", "starter", "pro", "lifetime"].includes(profile.planTier);
    if (isSub) {
      const currentTotal = profile.subscriptionFairUseSeconds || DEFAULT_MONTHLY_FAIR_USE_SECONDS;
      const currentUsed = profile.subscriptionUsedSeconds || 0;
      const newTotal = action === "grant_time" ? currentTotal + seconds : Math.max(currentUsed, currentTotal - seconds);
      updates.subscriptionFairUseSeconds = newTotal;
    } else {
      const currentTotal = profile.packTotalSeconds || 0;
      const currentUsed = profile.packUsedSeconds || 0;
      const newTotal = action === "grant_time" ? currentTotal + seconds : Math.max(currentUsed, currentTotal - seconds);
      updates.accessType = "pack";
      updates.packTotalSeconds = newTotal;
      if (profile.planTier === "none") {
        updates.planTier = "interview_1h";
        updates.subscriptionStatus = "active";
      }
      if (!profile.packExpiresAt) {
        updates.packExpiresAt = new Date(Date.now() + 30 * 86400_000).toISOString();
      }
    }
  } else if (action === "add_screen_solves" || action === "set_screen_quota") {
    const solves = Math.round(Number(body?.solves ?? 0));
    if (!Number.isFinite(solves) || solves < 0) {
      throw new HttpError(400, "INVALID_SOLVES", "solves must be a non-negative integer.");
    }
    if (action === "add_screen_solves") {
      updates.screenSolvesTotal = (profile.screenSolvesTotal || 0) + solves;
      updates.screenSolvesRemaining = (profile.screenSolvesRemaining || 0) + solves;
    } else {
      const used = profile.screenSolvesUsed || 0;
      updates.screenSolvesTotal = Math.max(used, solves);
      updates.screenSolvesRemaining = Math.max(0, solves - used);
    }
  } else if (action === "change_plan") {
    const newPlan = String(body?.planId || body?.planTier || "").trim();
    const overrideProvider = Boolean(body?.overrideProvider);
    const hasProviderSub =
      (profile.paymentProvider === "stripe" || profile.paymentProvider === "razorpay") &&
      Boolean(profile.subscriptionId) &&
      profile.subscriptionStatus === "active";

    if (hasProviderSub && !overrideProvider) {
      throw new HttpError(
        409,
        "ACTIVE_PROVIDER_SUBSCRIPTION",
        "User has an active provider-managed subscription. Pass overrideProvider: true to modify manually."
      );
    }

    const upper = newPlan.toUpperCase();
    if (upper in PACK_CONFIGS) {
      const cfg = PACK_CONFIGS[upper as keyof typeof PACK_CONFIGS];
      updates = {
        ...updates,
        planTier: upper.toLowerCase() as any,
        accessType: "pack",
        packProductId: cfg.productId,
        subscriptionStatus: "active",
        packTotalSeconds: cfg.totalSeconds,
        packUsedSeconds: 0,
        packPurchasedAt: nowIso,
        packExpiresAt: new Date(Date.now() + cfg.validityDays * 86400_000).toISOString(),
        screenSolvesTotal: cfg.screenSolvesQuota,
        screenSolvesRemaining: cfg.screenSolvesQuota,
        screenSolvesUsed: 0,
        isUnlimitedSolves: false,
      };
    } else if (upper in SUBSCRIPTION_CONFIGS) {
      const cfg = SUBSCRIPTION_CONFIGS[upper as keyof typeof SUBSCRIPTION_CONFIGS];
      updates = {
        ...updates,
        planTier: upper.toLowerCase() as any,
        accessType: "subscription",
        subscriptionStatus: "active",
        subscriptionFairUseSeconds: cfg.defaultFairUseSeconds,
        subscriptionUsedSeconds: 0,
        currentPeriodStart: nowIso,
        currentPeriodEnd: new Date(Date.now() + cfg.billingPeriodDays * 86400_000).toISOString(),
        screenSolvesTotal: cfg.screenSolvesQuota,
        screenSolvesRemaining: cfg.screenSolvesQuota,
        screenSolvesUsed: 0,
        isUnlimitedSolves: true,
      };
    } else if (newPlan === "none") {
      updates = {
        ...updates,
        planTier: "none",
        accessType: "none",
        subscriptionStatus: "canceled",
      };
    } else {
      throw new HttpError(400, "INVALID_PLAN", `Unsupported plan: ${newPlan}`);
    }
  } else if (action === "suspend") {
    updates.suspended = true;
    updates.suspendedAt = nowIso;
    updates.suspendedReason = reason;
  } else if (action === "restore") {
    updates.suspended = false;
    updates.suspendedAt = null;
    updates.suspendedReason = null;
  } else if (action === "refresh_entitlement") {
    invalidateEntitlementCache(uid);
  } else if (action === "direct_edit") {
    const rawFields = body?.fields;
    if (!rawFields || typeof rawFields !== "object" || Array.isArray(rawFields)) {
      throw new HttpError(400, "INVALID_FIELDS", "fields object is required for direct_edit.");
    }

    const ALLOWED_PLAN_TIERS = new Set(["none", "free_trial", "starter", "pro", "lifetime", "interview_1h", "interview_6h", "interview_24h", "monthly", "yearly"]);
    const ALLOWED_SUB_STATUSES = new Set(["none", "active", "canceled", "past_due", "expired"]);
    const ALLOWED_PROVIDERS = new Set(["dummy", "stripe", "razorpay", "none"]);
    const ALLOWED_ACCESS_TYPES = new Set(["pack", "subscription", "none"]);

    const overrideProvider = Boolean(body?.overrideProvider);
    const hasProviderSub =
      (profile.paymentProvider === "stripe" || profile.paymentProvider === "razorpay") &&
      Boolean(profile.subscriptionId) &&
      profile.subscriptionStatus === "active";

    const touchesBilling =
      ("planTier" in rawFields && rawFields.planTier !== profile.planTier) ||
      ("subscriptionStatus" in rawFields && rawFields.subscriptionStatus !== profile.subscriptionStatus) ||
      ("paymentProvider" in rawFields && rawFields.paymentProvider !== profile.paymentProvider);

    if (hasProviderSub && touchesBilling && !overrideProvider) {
      throw new HttpError(
        409,
        "ACTIVE_PROVIDER_SUBSCRIPTION",
        "User has an active provider-managed subscription. Check overrideProvider to edit billing fields directly."
      );
    }

    const setString = (key: keyof FirestoreUserProfile) => {
      if (!(key in rawFields)) return;
      const val = rawFields[key];
      if (val === null || val === "") {
        (updates as any)[key] = null;
      } else if (typeof val === "string") {
        (updates as any)[key] = val.trim();
      }
    };

    const setNonNegInt = (key: keyof FirestoreUserProfile) => {
      if (!(key in rawFields)) return;
      const val = rawFields[key];
      if (val === null || val === "") {
        (updates as any)[key] = null;
        return;
      }
      const num = Math.round(Number(val));
      if (!Number.isFinite(num) || num < 0) {
        throw new HttpError(400, "INVALID_NUMBER", `${String(key)} must be a non-negative integer.`);
      }
      (updates as any)[key] = num;
    };

    const setBool = (key: keyof FirestoreUserProfile) => {
      if (!(key in rawFields)) return;
      (updates as any)[key] = Boolean(rawFields[key]);
    };

    setString("displayName");
    setString("email");
    setString("packProductId");
    setString("packExpiresAt");
    setString("packPurchasedAt");
    setString("currentPeriodStart");
    setString("currentPeriodEnd");
    setString("customerId");
    setString("subscriptionId");
    setString("suspendedReason");

    if ("planTier" in rawFields) {
      const pt = String(rawFields.planTier || "").trim();
      if (!ALLOWED_PLAN_TIERS.has(pt)) throw new HttpError(400, "INVALID_PLAN", `Invalid planTier: ${pt}`);
      updates.planTier = pt as any;
    }
    if ("subscriptionStatus" in rawFields) {
      const st = String(rawFields.subscriptionStatus || "").trim();
      if (!ALLOWED_SUB_STATUSES.has(st)) throw new HttpError(400, "INVALID_STATUS", `Invalid subscriptionStatus: ${st}`);
      updates.subscriptionStatus = st as any;
    }
    if ("paymentProvider" in rawFields) {
      const pp = String(rawFields.paymentProvider || "").trim();
      if (!ALLOWED_PROVIDERS.has(pp)) throw new HttpError(400, "INVALID_PROVIDER", `Invalid paymentProvider: ${pp}`);
      updates.paymentProvider = pp as any;
    }
    if ("accessType" in rawFields) {
      const at = String(rawFields.accessType || "").trim();
      if (!ALLOWED_ACCESS_TYPES.has(at)) throw new HttpError(400, "INVALID_ACCESS_TYPE", `Invalid accessType: ${at}`);
      updates.accessType = at as any;
    }

    setNonNegInt("packTotalSeconds");
    setNonNegInt("packUsedSeconds");
    setNonNegInt("subscriptionFairUseSeconds");
    setNonNegInt("subscriptionUsedSeconds");
    setNonNegInt("screenSolvesTotal");
    setNonNegInt("screenSolvesUsed");
    setNonNegInt("screenSolvesRemaining");

    setBool("lifetime");
    setBool("isUnlimitedSolves");
    if ("suspended" in rawFields) {
      const susp = Boolean(rawFields.suspended);
      updates.suspended = susp;
      updates.suspendedAt = susp ? (profile.suspendedAt || nowIso) : null;
      if (!susp) updates.suspendedReason = null;
    }
  } else {
    throw new HttpError(400, "INVALID_ACTION", `Unsupported admin action: ${action}`);
  }

  if (action !== "refresh_entitlement") {
    await updateUserInFirestore(uid, updates, env);
  }
  invalidateEntitlementCache(uid);
  invalidateOverviewCache();

  const updated = await fetchUserFromFirestore(uid, "", env);
  await appendAdminAuditLog(
    {
      adminUid: admin.uid,
      adminEmail: admin.email || null,
      action,
      targetUid: uid,
      entityType: "user",
      entityId: uid,
      previousValue,
      newValue: updates as Record<string, unknown>,
      reason,
      requestId,
    },
    env
  );

  return jsonRes({
    success: true,
    user: updated ? computeUserMetrics(updated) : null,
  });
}

// ─── 3. Subscriptions ────────────────────────────────────────────────────────

export async function handleAdminSubscriptions(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const { page, limit } = parsePagination(url);
  const filter = (url.searchParams.get("status") || "all").toLowerCase();

  const rawUsers = await fetchAllFromCollection<FirestoreUserProfile & { _docId?: string }>("users", env, 1000);
  const mapped = rawUsers.map(computeUserMetrics);

  const summary = {
    activePaid: mapped.filter((u) => u.planTier !== "none" && u.hasActiveAccess).length,
    expired: mapped.filter((u) => u.planTier !== "none" && !u.hasActiveAccess && u.subscriptionStatus !== "canceled").length,
    canceled: mapped.filter((u) => u.subscriptionStatus === "canceled").length,
    free: mapped.filter((u) => u.planTier === "none").length,
    paid: mapped.filter((u) => u.planTier !== "none").length,
  };

  let filtered = mapped;
  if (filter === "active") filtered = mapped.filter((u) => u.planTier !== "none" && u.hasActiveAccess);
  else if (filter === "expired") filtered = mapped.filter((u) => u.planTier !== "none" && !u.hasActiveAccess && u.subscriptionStatus !== "canceled");
  else if (filter === "canceled") filtered = mapped.filter((u) => u.subscriptionStatus === "canceled");
  else if (filter === "free") filtered = mapped.filter((u) => u.planTier === "none");
  else if (filter === "paid") filtered = mapped.filter((u) => u.planTier !== "none");

  filtered.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  return jsonRes({ summary, ...paginate(filtered, page, limit) });
}

// ─── 4. Orders & Revenue ─────────────────────────────────────────────────────

export async function handleAdminOrders(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const { page, limit } = parsePagination(url);
  const statusFilter = (url.searchParams.get("status") || "all").toLowerCase();
  const providerFilter = (url.searchParams.get("provider") || "all").toLowerCase();

  let orders = await fetchAllFromCollection<OrderDoc>("orders", env, 1000);
  if (statusFilter !== "all") orders = orders.filter((o) => o.status === statusFilter);
  if (providerFilter !== "all") orders = orders.filter((o) => o.provider === providerFilter);

  orders.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  return jsonRes(paginate(orders, page, limit));
}

export async function handleAdminGetOrder(orderId: string, env: Env): Promise<Response> {
  const order = await getFirestoreDoc<OrderDoc>("orders", orderId, env);
  if (!order) {
    throw new HttpError(404, "ORDER_NOT_FOUND", "Order record not found.");
  }
  return jsonRes({ order });
}

export async function handleAdminRevenue(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const days = parseRangeDays(url.searchParams.get("range"));
  const orders = await fetchAllFromCollection<OrderDoc>("orders", env, 1000);

  const now = Date.now();
  const startMs = now - days * 86400_000;
  let grossRevenueInr = 0;
  let refundAmountInr = 0;
  let paidCount = 0;
  let refundedCount = 0;
  let failedCount = 0;
  const byProvider: Record<string, { grossInr: number; refundsInr: number; count: number }> = {};

  for (const o of orders) {
    const ms = o.createdAt ? new Date(o.createdAt).getTime() : 0;
    if (ms && ms < startMs) continue;
    const amt = Number(o.amountInr || 0);
    const prov = o.provider || "unknown";
    if (!byProvider[prov]) byProvider[prov] = { grossInr: 0, refundsInr: 0, count: 0 };

    if (o.status === "paid" || o.status === "refunded") {
      grossRevenueInr += amt;
      paidCount++;
      byProvider[prov].grossInr += amt;
      byProvider[prov].count++;
    }
    if (o.status === "refunded") {
      refundAmountInr += amt;
      refundedCount++;
      byProvider[prov].refundsInr += amt;
    } else if (o.status === "failed") {
      failedCount++;
    }
  }

  return jsonRes({
    rangeDays: days,
    currency: "INR",
    grossRevenueInr,
    refundAmountInr,
    netRevenueInr: Math.max(0, grossRevenueInr - refundAmountInr),
    paidCount,
    refundedCount,
    failedCount,
    byProvider,
  });
}

// ─── 5. Live Sessions & Force End ────────────────────────────────────────────

export async function handleAdminSessions(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const { page, limit } = parsePagination(url);
  const statusFilter = (url.searchParams.get("status") || "all").toLowerCase();

  let sessions = await fetchAllFromCollection<InterviewSessionDoc>("sessions", env, 1000);
  if (statusFilter !== "all") {
    sessions = sessions.filter((s) => s.status === statusFilter);
  }
  sessions.sort((a, b) => (b.startedAt || "").localeCompare(a.startedAt || ""));
  return jsonRes(paginate(sessions, page, limit));
}

export async function handleAdminGetSession(sessionId: string, env: Env): Promise<Response> {
  const session = await getFirestoreDoc<InterviewSessionDoc>("sessions", sessionId, env);
  if (!session) throw new HttpError(404, "SESSION_NOT_FOUND", "Session not found.");
  return jsonRes({ session });
}

export async function handleAdminForceEndSession(
  request: Request,
  sessionId: string,
  admin: AdminIdentity,
  env: Env
): Promise<Response> {
  let body: any = {};
  try {
    body = await request.json();
  } catch {}
  const reason = String(body?.reason || "").trim();
  if (!reason || reason.length < 3) {
    throw new HttpError(400, "REASON_REQUIRED", "A non-empty reason is required to force-end a session.");
  }

  const session = await getFirestoreDoc<InterviewSessionDoc>("sessions", sessionId, env);
  if (!session) {
    throw new HttpError(404, "SESSION_NOT_FOUND", "Interview session not found.");
  }
  if (session.status !== "active") {
    throw new HttpError(409, "SESSION_ALREADY_ENDED", `Session is already ${session.status}.`);
  }

  const nowIso = new Date().toISOString();
  const startMs = new Date(session.startedAt).getTime();
  const durationSeconds = Math.min(86400, Math.max(0, Math.round((Date.now() - startMs) / 1000)));

  await atomicIncrementUsage(session.uid, session.accessType, durationSeconds, env);
  await updateSessionInFirestore(
    sessionId,
    {
      status: "completed",
      endedAt: nowIso,
      durationSeconds,
      forceEndedByAdmin: true,
      endedByAdminUid: admin.uid,
      adminEndReason: reason,
      updatedAt: nowIso,
    } as any,
    env
  );
  invalidateEntitlementCache(session.uid);
  invalidateOverviewCache();

  await appendAdminAuditLog(
    {
      adminUid: admin.uid,
      adminEmail: admin.email || null,
      action: "force_end_session",
      targetUid: session.uid,
      entityType: "session",
      entityId: sessionId,
      previousValue: { status: session.status, durationSeconds: session.durationSeconds || 0 },
      newValue: { status: "completed", durationSeconds, forceEndedByAdmin: true },
      reason,
      requestId: `req_${crypto.randomUUID().slice(0, 12)}`,
    },
    env
  );

  return jsonRes({
    success: true,
    sessionId,
    status: "completed",
    durationSeconds,
  });
}

// ─── 6. AI, STT, Website & Desktop Analytics ─────────────────────────────────

export async function handleAdminAiSttAnalytics(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const days = parseRangeDays(url.searchParams.get("range"));
  const cutoff = new Date(Date.now() - (days - 1) * 86400_000).toISOString().split("T")[0];

  const [dailyDocs, usageDocs] = await Promise.all([
    fetchAllFromCollection<Record<string, any>>("analyticsDaily", env, 120),
    fetchAllFromCollection<Record<string, any>>("usage", env, 500),
  ]);

  const filteredDaily = dailyDocs
    .filter((d) => String(d.date || d._docId) >= cutoff)
    .sort((a, b) => String(a.date || a._docId).localeCompare(String(b.date || b._docId)));

  let geminiInputTokens = 0;
  let geminiOutputTokens = 0;
  let geminiTotalTokens = 0;
  let geminiFailedCalls = 0;
  let aiRequests = 0;
  let screenSolves = 0;
  let deepgramTokenCalls = 0;
  let deepgramFailedCalls = 0;
  let estimatedGeminiCostUsd = 0;
  let estimatedDeepgramCostUsd = 0;
  let latencySum = 0;
  let latencyCount = 0;
  const models: Record<string, number> = {};

  for (const d of filteredDaily) {
    geminiInputTokens += Number(d.geminiInputTokens || 0);
    geminiOutputTokens += Number(d.geminiOutputTokens || 0);
    geminiTotalTokens += Number(d.geminiTotalTokens || 0);
    geminiFailedCalls += Number(d.geminiFailedCalls || 0);
    aiRequests += Number(d.aiRequests || 0);
    screenSolves += Number(d.screenSolves || 0);
    deepgramTokenCalls += Number(d.deepgramTokenCalls || 0);
    deepgramFailedCalls += Number(d.deepgramFailedCalls || 0);
    estimatedGeminiCostUsd += Number(d.estimatedGeminiCost || 0);
    estimatedDeepgramCostUsd += Number(d.estimatedDeepgramCost || 0);
    latencySum += Number(d.aiLatencySumMs || 0);
    latencyCount += Number(d.aiLatencyCount || 0);

    for (const [k, v] of Object.entries(d)) {
      if (k.startsWith("model_")) {
        const mName = k.slice(6);
        models[mName] = (models[mName] || 0) + Number(v || 0);
      }
    }
  }

  return jsonRes({
    rangeDays: days,
    costNotice: "Estimated costs use configured per-model pricing and are not official provider invoices.",
    pricingConfig: getPricingConfig(env),
    totals: {
      aiRequests,
      geminiInputTokens,
      geminiOutputTokens,
      geminiTotalTokens,
      geminiFailedCalls,
      avgAiLatencyMs: latencyCount > 0 ? Math.round(latencySum / latencyCount) : 0,
      screenSolves,
      deepgramTokenCalls,
      deepgramFailedCalls,
      estimatedGeminiCostUsd: Number(estimatedGeminiCostUsd.toFixed(4)),
      estimatedDeepgramCostUsd: Number(estimatedDeepgramCostUsd.toFixed(4)),
      estimatedTotalCostUsd: Number((estimatedGeminiCostUsd + estimatedDeepgramCostUsd).toFixed(4)),
    },
    modelBreakdown: models,
    dailySeries: filteredDaily,
    topUsersUsage: usageDocs.filter((u) => String(u.date || "") >= cutoff).slice(0, 50),
  });
}

export async function handleAdminWebsiteAnalytics(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const days = parseRangeDays(url.searchParams.get("range"));
  const cutoff = new Date(Date.now() - (days - 1) * 86400_000).toISOString().split("T")[0];
  const dailyDocs = await fetchAllFromCollection<Record<string, any>>("analyticsDaily", env, 120);
  const recentWeb = dailyDocs.filter((d) => String(d.date || d._docId) >= cutoff);

  const serverWebTotals = {
    pageViews: recentWeb.reduce((s, d) => s + Number(d.web_page_view || 0), 0),
    ctaClicks: recentWeb.reduce((s, d) => s + Number(d.web_ui_click || 0), 0),
    videoPlays: recentWeb.reduce((s, d) => s + Number(d.web_video_start || 0), 0),
    checkoutClicks: recentWeb.reduce((s, d) => s + Number(d.web_checkout_click || 0), 0),
    downloadClicks: recentWeb.reduce((s, d) => s + Number(d.web_download_click || 0), 0),
    signUps: recentWeb.reduce((s, d) => s + Number(d.web_sign_up || 0), 0),
    purchases: recentWeb.reduce((s, d) => s + Number(d.web_purchase || 0), 0),
  };

  if (!env.GA4_PROPERTY_ID || !env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return jsonRes({
      ga4DataApiConfigured: false,
      measurementId: env.GA4_MEASUREMENT_ID || "G-ENH2EC4X2F",
      message: "Set Worker secret GA4_PROPERTY_ID (numerical GA4 property ID) and grant Service Account Analytics Viewer access to enable live Google Analytics Data API reporting.",
      rangeDays: days,
      serverFunnelFallback: serverWebTotals,
      realtime: null,
      historical: null,
    });
  }

  try {
    const token = await getServiceAccountAccessToken(
      env.FIREBASE_SERVICE_ACCOUNT_JSON,
      "https://www.googleapis.com/auth/analytics.readonly"
    );
    const propUrl = `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(env.GA4_PROPERTY_ID)}`;

    const [histRes, rtRes, sourcesRes, pagesRes] = await Promise.all([
      fetch(`${propUrl}:runReport`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          dateRanges: [{ startDate: `${days}daysAgo`, endDate: "today" }],
          metrics: [
            { name: "activeUsers" },
            { name: "newUsers" },
            { name: "screenPageViews" },
            { name: "sessions" },
          ],
        }),
      }),
      fetch(`${propUrl}:runRealtimeReport`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ metrics: [{ name: "activeUsers" }] }),
      }),
      fetch(`${propUrl}:runReport`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          dateRanges: [{ startDate: `${days}daysAgo`, endDate: "today" }],
          dimensions: [{ name: "sessionDefaultChannelGroup" }],
          metrics: [{ name: "sessions" }, { name: "activeUsers" }],
          limit: 10,
        }),
      }),
      fetch(`${propUrl}:runReport`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          dateRanges: [{ startDate: `${days}daysAgo`, endDate: "today" }],
          dimensions: [{ name: "pagePath" }],
          metrics: [{ name: "screenPageViews" }, { name: "activeUsers" }],
          limit: 10,
        }),
      }),
    ]);

    if (!histRes.ok) {
      const errTxt = await histRes.text().catch(() => "");
      return jsonRes({
        ga4DataApiConfigured: false,
        measurementId: env.GA4_MEASUREMENT_ID || "G-ENH2EC4X2F",
        message: `GA4 Data API returned HTTP ${histRes.status}: ${errTxt.slice(0, 200)}`,
        rangeDays: days,
        serverFunnelFallback: serverWebTotals,
      });
    }

    const histJson = (await histRes.json()) as any;
    const rtJson = rtRes.ok ? ((await rtRes.json()) as any) : null;
    const sourcesJson = sourcesRes.ok ? ((await sourcesRes.json()) as any) : null;
    const pagesJson = pagesRes.ok ? ((await pagesRes.json()) as any) : null;

    const mVals = histJson?.rows?.[0]?.metricValues || [];
    return jsonRes({
      ga4DataApiConfigured: true,
      measurementId: env.GA4_MEASUREMENT_ID || "G-ENH2EC4X2F",
      rangeDays: days,
      realtime: {
        activeUsers: Number(rtJson?.rows?.[0]?.metricValues?.[0]?.value || 0),
      },
      historical: {
        activeUsers: Number(mVals[0]?.value || 0),
        newUsers: Number(mVals[1]?.value || 0),
        pageViews: Number(mVals[2]?.value || 0),
        sessions: Number(mVals[3]?.value || 0),
        trafficSources: (sourcesJson?.rows || []).map((r: any) => ({
          channel: r.dimensionValues?.[0]?.value || "Unknown",
          sessions: Number(r.metricValues?.[0]?.value || 0),
          users: Number(r.metricValues?.[1]?.value || 0),
        })),
        topPages: (pagesJson?.rows || []).map((r: any) => ({
          path: r.dimensionValues?.[0]?.value || "/",
          views: Number(r.metricValues?.[0]?.value || 0),
          users: Number(r.metricValues?.[1]?.value || 0),
        })),
      },
      serverFunnelFallback: serverWebTotals,
    });
  } catch (err: any) {
    return jsonRes({
      ga4DataApiConfigured: false,
      measurementId: env.GA4_MEASUREMENT_ID || "G-ENH2EC4X2F",
      message: err?.message || "Failed querying GA4 Data API.",
      rangeDays: days,
      serverFunnelFallback: serverWebTotals,
    });
  }
}

export async function handleAdminDesktopAnalytics(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const days = parseRangeDays(url.searchParams.get("range"));
  const versionFilter = (url.searchParams.get("version") || "all").trim();
  const eventFilter = (url.searchParams.get("event") || "all").trim();
  const cutoff = new Date(Date.now() - (days - 1) * 86400_000).toISOString().split("T")[0];

  const [dailyDocs, eventsDocs, sessions] = await Promise.all([
    fetchAllFromCollection<Record<string, any>>("analyticsDaily", env, 120),
    fetchAllFromCollection<Record<string, any>>("analyticsEvents", env, 500),
    fetchAllFromCollection<InterviewSessionDoc>("sessions", env, 500),
  ]);

  const filteredDaily = dailyDocs
    .filter((d) => String(d.date || d._docId) >= cutoff)
    .sort((a, b) => String(a.date || a._docId).localeCompare(String(b.date || b._docId)));

  const desktopEvents = eventsDocs.filter((e) => {
    if (e.platform !== "windows_desktop") return false;
    if (String(e.createdAt || "") < cutoff) return false;
    if (versionFilter !== "all" && e.appVersion !== versionFilter) return false;
    if (eventFilter !== "all" && e.name !== eventFilter) return false;
    return true;
  });

  const activeUidSet = new Set<string>();
  const distinctClientSet = new Set<string>();
  const versionCounts: Record<string, number> = {};
  const eventCounts: Record<string, number> = {};

  for (const ev of desktopEvents) {
    if (ev.uid) activeUidSet.add(ev.uid);
    if (ev.clientIdHash) distinctClientSet.add(ev.clientIdHash);
    const ver = ev.appVersion || "unknown";
    if (ev.name === "app_launch") {
      versionCounts[ver] = (versionCounts[ver] || 0) + 1;
    }
    eventCounts[ev.name] = (eventCounts[ev.name] || 0) + 1;
  }

  const recentSessions = sessions.filter((s) => (s.startedAt || "") >= cutoff);
  const avgDurationSec =
    recentSessions.length > 0
      ? Math.round(recentSessions.reduce((sum, s) => sum + Number(s.durationSeconds || 0), 0) / recentSessions.length)
      : 0;

  return jsonRes({
    rangeDays: days,
    metricDefinitions: {
      appLaunches: "Total verified app_launch events emitted by Windows Desktop v2+ clients.",
      activeDesktopUsers: "Distinct authenticated Firebase UIDs observed across desktop analytics events.",
      distinctInstallIds: "Distinct pseudonymous client_id hashes observed (an installation does not guarantee a unique individual if reinstalled).",
    },
    totals: {
      totalLaunches: filteredDaily.reduce((s, d) => s + Number(d.desktop_app_launch || 0), 0),
      activeAuthenticatedDesktopUsers: activeUidSet.size,
      distinctDesktopClients: distinctClientSet.size,
      interviewSessions: recentSessions.length,
      avgSessionDurationSeconds: avgDurationSec,
      toolbarOpens: filteredDaily.reduce((s, d) => s + Number(d.desktop_toolbar_open || 0), 0),
      screenshotSolves: filteredDaily.reduce((s, d) => s + Number(d.desktop_screenshot_analyze || 0), 0),
      audioStarts: filteredDaily.reduce((s, d) => s + Number(d.desktop_audio_start || 0), 0),
      aiAnswersGenerated: filteredDaily.reduce((s, d) => s + Number(d.desktop_ai_answer_generated || 0), 0),
      appErrors: filteredDaily.reduce((s, d) => s + Number(d.desktop_app_error || 0), 0),
    },
    versionDistribution: versionCounts,
    eventBreakdown: eventCounts,
    dailySeries: filteredDaily,
    recentEvents: desktopEvents.slice(0, 50),
  });
}

// ─── 7. Errors, Audit Logs & Settings ────────────────────────────────────────

export async function handleAdminErrors(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const { page, limit } = parsePagination(url);
  const category = (url.searchParams.get("category") || "all").toLowerCase();

  let errors = await fetchAllFromCollection<Record<string, any>>("errorLogs", env, 500);
  if (category !== "all") {
    errors = errors.filter((e) => String(e.category || "").toLowerCase() === category);
  }
  errors.sort((a, b) => String(b.timestamp || "").localeCompare(String(a.timestamp || "")));

  const codeCounts: Record<string, number> = {};
  for (const e of errors) {
    const code = e.errorCode || "UNKNOWN";
    codeCounts[code] = (codeCounts[code] || 0) + 1;
  }

  return jsonRes({
    summary: {
      total: errors.length,
      topErrorCodes: Object.entries(codeCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([code, count]) => ({ code, count })),
    },
    ...paginate(errors, page, limit),
  });
}

export async function handleAdminAuditLogs(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const { page, limit } = parsePagination(url);
  const logs = await fetchAllFromCollection<Record<string, any>>("adminAuditLogs", env, 500);
  logs.sort((a, b) => String(b.timestamp || "").localeCompare(String(a.timestamp || "")));
  return jsonRes(paginate(logs, page, limit));
}

export async function handleAdminGetSettings(env: Env): Promise<Response> {
  const [settings, allowlists] = await Promise.all([
    getAdminSettings(env),
    Promise.resolve(parseAdminAllowlists(env)),
  ]);

  return jsonRes({
    settings,
    securityStatus: {
      adminUidCount: allowlists.uids.length,
      adminEmailCount: allowlists.emails.length,
      adminEmailPreview: allowlists.emails.map((e) => {
        const [local, dom] = e.split("@");
        return local && dom ? `${local.slice(0, 2)}***@${dom}` : "***";
      }),
      firebaseServiceAccountConfigured: Boolean(env.FIREBASE_SERVICE_ACCOUNT_JSON),
      ga4MeasurementId: env.GA4_MEASUREMENT_ID || "G-ENH2EC4X2F",
      ga4MeasurementProtocolSecretConfigured: Boolean(env.GA4_API_SECRET),
      ga4DataApiPropertyConfigured: Boolean(env.GA4_PROPERTY_ID),
      geminiConfigured: Boolean(env.GEMINI_API_KEY),
      deepgramKeysCount: [env.DEEPGRAM_API_KEY, env.DEEPGRAM_API_KEY_2, env.DEEPGRAM_API_KEY_3].filter(Boolean).length,
    },
    pricingConfig: getPricingConfig(env),
  });
}

export async function handleAdminPatchSettings(
  request: Request,
  admin: AdminIdentity,
  env: Env
): Promise<Response> {
  let body: any;
  try {
    body = await request.json();
  } catch {
    throw new HttpError(400, "BAD_REQUEST", "Invalid JSON body.");
  }

  const prev = await getAdminSettings(env);
  const updated = await saveAdminSettings(body || {}, admin.uid, env);

  await appendAdminAuditLog(
    {
      adminUid: admin.uid,
      adminEmail: admin.email || null,
      action: "update_admin_settings",
      targetUid: null,
      entityType: "settings",
      entityId: "config",
      previousValue: prev as any,
      newValue: updated as any,
      reason: String(body?.reason || "Updated admin configuration settings"),
      requestId: `req_${crypto.randomUUID().slice(0, 12)}`,
    },
    env
  );

  return jsonRes({ success: true, settings: updated });
}
