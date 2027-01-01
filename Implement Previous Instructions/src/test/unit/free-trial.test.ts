import { describe, it, expect, vi, beforeEach } from "vitest";
import { computeTrialEligibility, handleClaimTrial } from "../../../crackflow-worker/src/handlers/trial";
import { DEFAULT_TRIAL_CONFIG } from "../../../crackflow-worker/src/config/plans";
import { requireActiveEntitlement } from "../../../crackflow-worker/src/middleware/auth";
import { handleMe } from "../../../crackflow-worker/src/handlers/me";
import * as firestoreLib from "../../../crackflow-worker/src/lib/firestore";
import * as adminStoreLib from "../../../crackflow-worker/src/lib/adminStore";

describe("Unit, Integration & Regression: 7-Day Free Trial System", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // ── 1. UNIT TESTS: Eligibility & 7-Day Cooldown Logic ──────────────────────

  it("Unit 1: Fresh user with no plan is eligible for free trial", () => {
    const res = computeTrialEligibility(null, DEFAULT_TRIAL_CONFIG, Date.now());
    expect(res.eligible).toBe(true);
    expect(res.nextEligibleAt).toBeNull();
  });

  it("Unit 2: User within 7-day cooldown after expired trial is NOT eligible", () => {
    const now = Date.now();
    const threeDaysAgo = new Date(now - 3 * 86400_000).toISOString();
    const profile: any = {
      uid: "u1",
      planTier: "free_trial",
      accessType: "pack",
      packTotalSeconds: 600,
      packUsedSeconds: 600,
      packExpiresAt: new Date(now + 4 * 86400_000).toISOString(),
      trialClaimed: true,
      trialClaimedAt: threeDaysAgo,
    };
    const res = computeTrialEligibility(profile, DEFAULT_TRIAL_CONFIG, now);
    expect(res.eligible).toBe(false);
    expect(res.reason).toBe("TRIAL_COOLDOWN_ACTIVE");
    expect(res.nextEligibleAt).toBeTruthy();
  });

  it("Unit 3: Returning user AFTER 7 days is eligible again for free trial", () => {
    const now = Date.now();
    const eightDaysAgo = new Date(now - 8 * 86400_000).toISOString();
    const sevenDaysAgoExpired = new Date(now - 1 * 86400_000).toISOString();
    const profile: any = {
      uid: "u1",
      planTier: "free_trial",
      accessType: "pack",
      packTotalSeconds: 600,
      packUsedSeconds: 600,
      packExpiresAt: sevenDaysAgoExpired,
      trialClaimed: true,
      trialClaimedAt: eightDaysAgo,
      trialCount: 1,
    };
    const res = computeTrialEligibility(profile, DEFAULT_TRIAL_CONFIG, now);
    expect(res.eligible).toBe(true);
    expect(res.nextEligibleAt).toBeNull();
  });

  it("Unit 4: Active paid user cannot overwrite paid plan with free trial", () => {
    const now = Date.now();
    const profile: any = {
      uid: "u_paid",
      planTier: "interview_6h",
      accessType: "pack",
      packTotalSeconds: 21600,
      packUsedSeconds: 100,
      packExpiresAt: new Date(now + 30 * 86400_000).toISOString(),
    };
    const res = computeTrialEligibility(profile, DEFAULT_TRIAL_CONFIG, now);
    expect(res.eligible).toBe(false);
    expect(res.reason).toBe("PAID_PLAN_ACTIVE");
  });

  it("Unit 5: Admin disabling free trial blocks eligibility immediately", () => {
    const res = computeTrialEligibility(
      null,
      { ...DEFAULT_TRIAL_CONFIG, enabled: false },
      Date.now()
    );
    expect(res.eligible).toBe(false);
    expect(res.reason).toBe("TRIAL_DISABLED");
  });

  // ── 2. INTEGRATION TESTS: Claim Endpoint, Device Lock, Entitlement & /v1/me ─

  it("Integration 1: POST /v1/trial/claim grants 10m + 5 solves and passes requireActiveEntitlement", async () => {
    const store: Record<string, any> = {};
    vi.spyOn(adminStoreLib, "getAdminSettings").mockResolvedValue({
      reportingTimezone: "Asia/Kolkata",
      apiUsageAlertThreshold: 5000,
      dailyCostAlertUsd: 25,
      dataRetentionDays: 90,
      trialConfig: DEFAULT_TRIAL_CONFIG,
    });
    vi.spyOn(firestoreLib, "fetchUserFromFirestore").mockImplementation(async (uid) => store[uid] || null);
    vi.spyOn(firestoreLib, "getFirestoreDoc").mockResolvedValue(null);
    vi.spyOn(firestoreLib, "updateUserInFirestore").mockImplementation(async (uid, updates) => {
      store[uid] = { uid, ...(store[uid] || {}), ...updates };
    });
    vi.spyOn(firestoreLib, "patchFirestoreDoc").mockResolvedValue(undefined as any);

    const req = new Request("https://worker.test/v1/trial/claim", {
      method: "POST",
      body: JSON.stringify({ deviceId: "win-device-123" }),
    });
    const user: any = { uid: "u_trial_1", email: "test@example.com", rawToken: "tok", decoded: { uid: "u_trial_1" } };
    const env: any = { FIREBASE_PROJECT_ID: "test-proj" };

    const res = await handleClaimTrial(req, user, env);
    expect(res.status).toBe(200);
    const data: any = await res.json();
    expect(data.success).toBe(true);
    expect(data.planTier).toBe("free_trial");
    expect(data.remainingSeconds).toBe(600);
    expect(data.screenSolvesRemaining).toBe(5);

    // Verify requireActiveEntitlement allows live interview start
    const entitled = await requireActiveEntitlement(user, env, undefined, true);
    expect(entitled.hasActiveAccess).toBe(true);
    expect(entitled.planTier).toBe("free_trial");
    expect(entitled.remainingSeconds).toBe(600);

    // Verify /v1/me reports Free Trial + not currently eligible while active
    const meRes = await handleMe(user.decoded, user.rawToken, env, true);
    const meData: any = await meRes.json();
    expect(meData.displayPlan).toBe("Free Trial");
    expect(meData.trialEligible).toBe(false);
    expect(meData.trialClaimed).toBe(true);
  });

  it("Integration 2: Different account on same device within 7 days is blocked by DEVICE_TRIAL_COOLDOWN", async () => {
    vi.spyOn(adminStoreLib, "getAdminSettings").mockResolvedValue({
      reportingTimezone: "Asia/Kolkata",
      apiUsageAlertThreshold: 5000,
      dailyCostAlertUsd: 25,
      dataRetentionDays: 90,
      trialConfig: DEFAULT_TRIAL_CONFIG,
    });
    vi.spyOn(firestoreLib, "fetchUserFromFirestore").mockResolvedValue(null);
    vi.spyOn(firestoreLib, "getFirestoreDoc").mockResolvedValue({
      uid: "other_user",
      claimedAt: new Date(Date.now() - 2 * 86400_000).toISOString(),
    } as any);

    const req = new Request("https://worker.test/v1/trial/claim", {
      method: "POST",
      body: JSON.stringify({ deviceId: "shared-pc-001" }),
    });
    const user: any = { uid: "u_alt_gmail", rawToken: "tok", decoded: { uid: "u_alt_gmail" } };
    const env: any = { FIREBASE_PROJECT_ID: "test-proj" };

    await expect(handleClaimTrial(req, user, env)).rejects.toMatchObject({
      status: 409,
      code: "DEVICE_TRIAL_COOLDOWN",
    });
  });

  // ── 3. REGRESSION TEST: Existing Paid Packs & Subscriptions Still Work ─────

  it("Regression: Paid 6H pack entitlement remains unaffected", async () => {
    const now = Date.now();
    vi.spyOn(firestoreLib, "fetchUserFromFirestore").mockResolvedValue({
      uid: "u_6h",
      planTier: "interview_6h",
      accessType: "pack",
      subscriptionStatus: "active",
      packTotalSeconds: 21600,
      packUsedSeconds: 3600,
      packExpiresAt: new Date(now + 60 * 86400_000).toISOString(),
      screenSolvesTotal: 587,
      screenSolvesRemaining: 580,
    } as any);

    const user: any = { uid: "u_6h", rawToken: "tok", decoded: { uid: "u_6h" } };
    const env: any = { FIREBASE_PROJECT_ID: "test-proj" };
    const entitled = await requireActiveEntitlement(user, env, undefined, true);
    expect(entitled.hasActiveAccess).toBe(true);
    expect(entitled.remainingSeconds).toBe(18000);
    expect(entitled.planTier).toBe("interview_6h");
  });
});
