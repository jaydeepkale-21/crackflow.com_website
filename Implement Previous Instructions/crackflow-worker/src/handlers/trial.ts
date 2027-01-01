import { AuthenticatedUser, Env, FirestoreUserProfile, TrialConfig } from "../types";
import { HttpError, invalidateEntitlementCache } from "../middleware/auth";
import { DEFAULT_TRIAL_CONFIG } from "../config/plans";
import { getAdminSettings } from "../lib/adminStore";
import { sendFreeTrialEmail } from "../lib/email";
import {
  fetchUserFromFirestore,
  getFirestoreDoc,
  patchFirestoreDoc,
  updateUserInFirestore,
} from "../lib/firestore";

export interface TrialEligibility {
  eligible: boolean;
  reason?:
    | "TRIAL_DISABLED"
    | "ACCOUNT_SUSPENDED"
    | "PAID_PLAN_ACTIVE"
    | "TRIAL_ALREADY_ACTIVE"
    | "TRIAL_COOLDOWN_ACTIVE";
  nextEligibleAt: string | null;
}

export function computeTrialEligibility(
  profile: FirestoreUserProfile | null,
  trialConfig: TrialConfig = DEFAULT_TRIAL_CONFIG,
  nowMs: number = Date.now()
): TrialEligibility {
  if (!trialConfig.enabled) {
    return { eligible: false, reason: "TRIAL_DISABLED", nextEligibleAt: null };
  }

  if (profile?.suspended) {
    return { eligible: false, reason: "ACCOUNT_SUSPENDED", nextEligibleAt: null };
  }

  const planTier = profile?.planTier || "none";
  const isLifetime = profile?.lifetime === true || planTier === "lifetime";
  const isPaidPack =
    planTier !== "free_trial" &&
    (profile?.accessType === "pack" ||
      ["interview_1h", "interview_6h", "interview_24h"].includes(planTier));
  const isSub =
    profile?.accessType === "subscription" ||
    ["monthly", "yearly", "starter", "pro", "lifetime"].includes(planTier);

  if (isSub) {
    const isActive = profile?.subscriptionStatus === "active" || isLifetime;
    const isExpired =
      !isLifetime && profile?.currentPeriodEnd
        ? new Date(profile.currentPeriodEnd).getTime() < nowMs
        : false;
    if (isActive && !isExpired) {
      return { eligible: false, reason: "PAID_PLAN_ACTIVE", nextEligibleAt: null };
    }
  }

  if (isPaidPack) {
    const totalSec = profile?.packTotalSeconds || 0;
    const usedSec = profile?.packUsedSeconds || 0;
    const remainingSec = Math.max(0, totalSec - usedSec);
    const isExpired = profile?.packExpiresAt
      ? new Date(profile.packExpiresAt).getTime() < nowMs
      : false;
    if (remainingSec > 0 && !isExpired) {
      return { eligible: false, reason: "PAID_PLAN_ACTIVE", nextEligibleAt: null };
    }
  }

  if (planTier === "free_trial") {
    const totalSec = profile?.packTotalSeconds || 0;
    const usedSec = profile?.packUsedSeconds || 0;
    const remainingSec = Math.max(0, totalSec - usedSec);
    const isExpired = profile?.packExpiresAt
      ? new Date(profile.packExpiresAt).getTime() < nowMs
      : false;
    if (remainingSec > 0 && !isExpired) {
      const cooldownMs = Math.max(1, trialConfig.cooldownDays) * 86400_000;
      const claimedAtMs = profile?.trialClaimedAt
        ? new Date(profile.trialClaimedAt).getTime()
        : nowMs;
      return {
        eligible: false,
        reason: "TRIAL_ALREADY_ACTIVE",
        nextEligibleAt: new Date(claimedAtMs + cooldownMs).toISOString(),
      };
    }
  }

  if (profile?.trialClaimedAt) {
    const claimedAtMs = new Date(profile.trialClaimedAt).getTime();
    if (Number.isFinite(claimedAtMs)) {
      const cooldownMs = Math.max(1, trialConfig.cooldownDays) * 86400_000;
      const nextEligibleMs = claimedAtMs + cooldownMs;
      if (nowMs < nextEligibleMs) {
        return {
          eligible: false,
          reason: "TRIAL_COOLDOWN_ACTIVE",
          nextEligibleAt: new Date(nextEligibleMs).toISOString(),
        };
      }
    }
  }

  return { eligible: true, nextEligibleAt: null };
}

async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * POST /v1/trial/claim
 * Grants a server-authoritative Free Trial pack if eligible.
 * Enforces admin toggle, active paid plan check, 7-day account cooldown, and 7-day device cooldown.
 */
export async function handleClaimTrial(
  request: Request,
  user: AuthenticatedUser,
  env: Env,
  ctx?: ExecutionContext
): Promise<Response> {
  let body: any = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const deviceId = typeof body?.deviceId === "string" ? body.deviceId.trim() : "";
  const settings = await getAdminSettings(env);
  const trialConfig = settings.trialConfig || DEFAULT_TRIAL_CONFIG;

  const profile = await fetchUserFromFirestore(user.uid, user.rawToken, env);
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  const eligibility = computeTrialEligibility(profile, trialConfig, nowMs);
  if (!eligibility.eligible) {
    if (eligibility.reason === "TRIAL_DISABLED") {
      throw new HttpError(403, "TRIAL_DISABLED", "Free trials are currently paused by the administrator.");
    }
    if (eligibility.reason === "ACCOUNT_SUSPENDED") {
      throw new HttpError(403, "ACCOUNT_SUSPENDED", "Your account has been suspended.");
    }
    if (eligibility.reason === "PAID_PLAN_ACTIVE") {
      throw new HttpError(409, "PAID_PLAN_ACTIVE", "You already have an active paid plan.");
    }
    if (eligibility.reason === "TRIAL_ALREADY_ACTIVE") {
      throw new HttpError(
        409,
        "TRIAL_ALREADY_ACTIVE",
        "Your free trial is already active.",
        { nextEligibleAt: eligibility.nextEligibleAt }
      );
    }
    throw new HttpError(
      409,
      "TRIAL_COOLDOWN_ACTIVE",
      `You can claim your next free trial on ${eligibility.nextEligibleAt}.`,
      { nextEligibleAt: eligibility.nextEligibleAt }
    );
  }

  // Device-level 7-day cooldown check
  let deviceHash: string | null = null;
  if (trialConfig.requireDeviceCheck && deviceId) {
    deviceHash = await sha256Hex(deviceId);
    const deviceDoc = await getFirestoreDoc<{ uid: string; claimedAt: string }>(
      "trialDevices",
      deviceHash,
      env
    ).catch(() => null);

    if (deviceDoc?.claimedAt) {
      const lastDeviceClaimMs = new Date(deviceDoc.claimedAt).getTime();
      const cooldownMs = Math.max(1, trialConfig.cooldownDays) * 86400_000;
      if (Number.isFinite(lastDeviceClaimMs) && nowMs < lastDeviceClaimMs + cooldownMs) {
        const nextEligibleAt = new Date(lastDeviceClaimMs + cooldownMs).toISOString();
        throw new HttpError(
          409,
          "DEVICE_TRIAL_COOLDOWN",
          "A free trial was recently claimed on this device. Please wait 7 days or upgrade to a paid plan.",
          { nextEligibleAt }
        );
      }
    }
  }

  const expiresAtIso = new Date(
    nowMs + Math.max(1, trialConfig.validityDays) * 86400_000
  ).toISOString();

  await updateUserInFirestore(
    user.uid,
    {
      planTier: "free_trial",
      accessType: "pack",
      packProductId: null,
      subscriptionStatus: "active",
      packTotalSeconds: trialConfig.durationSeconds,
      packUsedSeconds: 0,
      packPurchasedAt: nowIso,
      packExpiresAt: expiresAtIso,
      screenSolvesTotal: trialConfig.screenSolvesQuota,
      screenSolvesRemaining: trialConfig.screenSolvesQuota,
      screenSolvesUsed: 0,
      isUnlimitedSolves: false,
      trialClaimed: true,
      trialClaimedAt: nowIso,
      trialCount: (profile?.trialCount || 0) + 1,
      trialDeviceId: deviceHash,
      updatedAt: nowIso,
    },
    env
  );

  if (deviceHash) {
    await patchFirestoreDoc(
      "trialDevices",
      deviceHash,
      { uid: user.uid, claimedAt: nowIso, updatedAt: nowIso },
      env
    ).catch(() => {});
  }

  invalidateEntitlementCache(user.uid);

  const nextEligibleAt = new Date(
    nowMs + Math.max(1, trialConfig.cooldownDays) * 86400_000
  ).toISOString();

  const recipientEmail = user.email || profile?.email || "";
  if (env.BREVO_API_KEY && recipientEmail) {
    const emailTask = sendFreeTrialEmail(
      recipientEmail,
      profile?.displayName || user.decoded?.name,
      {
        durationMinutes: Math.max(1, Math.round(trialConfig.durationSeconds / 60)),
        screenSolves: trialConfig.screenSolvesQuota,
        expiresAt: expiresAtIso,
        nextEligibleAt,
      },
      env
    ).catch(() => {});
    if (ctx && typeof ctx.waitUntil === "function") {
      ctx.waitUntil(emailTask);
    }
  }

  return new Response(
    JSON.stringify({
      success: true,
      planTier: "free_trial",
      displayPlan: "Free Trial",
      remainingSeconds: trialConfig.durationSeconds,
      screenSolvesRemaining: trialConfig.screenSolvesQuota,
      expiresAt: expiresAtIso,
      nextEligibleAt,
    }),
    {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }
  );
}
