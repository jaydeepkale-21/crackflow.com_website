// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { requireAdmin } from "../../../crackflow-worker/src/middleware/auth";
import { estimateGeminiCostUsd } from "../../../crackflow-worker/src/config/pricing";
import { handleIngestAnalyticsEvents } from "../../../crackflow-worker/src/handlers/analytics";
import { handleSessionHeartbeat } from "../../../crackflow-worker/src/handlers/sessionEnd";
import {
  handleAdminOverview,
  handleAdminListUsers,
  handleAdminPatchUser,
  handleAdminRevenue,
  handleAdminForceEndSession,
} from "../../../crackflow-worker/src/handlers/admin";
import type { Env } from "../../../crackflow-worker/src/types";

function toB64Url(obj: object): string {
  return btoa(JSON.stringify(obj)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function makeFakeJwt(payload: Record<string, unknown>, kid = "test-kid"): string {
  const header = toB64Url({ alg: "RS256", typ: "JWT", kid });
  const body = toB64Url(payload);
  return `${header}.${body}.ZmFrZV9zaWc`;
}

async function generateFakeServiceAccountJson(): Promise<string> {
  const kp = (await crypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true,
    ["sign", "verify"]
  )) as CryptoKeyPair;
  const pkcs8 = await crypto.subtle.exportKey("pkcs8", kp.privateKey);
  const b64 = btoa(String.fromCharCode(...new Uint8Array(pkcs8)));
  const pem = `-----BEGIN PRIVATE KEY-----\n${b64}\n-----END PRIVATE KEY-----`;
  return JSON.stringify({
    client_email: "sa-test@crackflow.iam.gserviceaccount.com",
    private_key: pem,
    project_id: "crackflow",
  });
}

describe("Worker Admin, Analytics & Billing Logic", () => {
  const originalFetch = globalThis.fetch;
  let fakeSaJson = "";

  beforeEach(async () => {
    fakeSaJson = await generateFakeServiceAccountJson();
    vi.spyOn(crypto.subtle, "verify").mockResolvedValue(true);
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  const makeEnv = (overrides: Partial<Env> = {}): Env => ({
    FIREBASE_PROJECT_ID: "crackflow",
    FIREBASE_SERVICE_ACCOUNT_JSON: fakeSaJson,
    ADMIN_UIDS: "admin_uid_1",
    ADMIN_EMAILS: "owner@crackflow.com",
    GA4_MEASUREMENT_ID: "G-ENH2EC4X2F",
    GA4_API_SECRET: "test_mp_secret_only_on_server",
    ...overrides,
  });

  function mockJwksFetch(extraHandler?: (url: string, init?: RequestInit) => Promise<Response> | Response | null) {
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("service_accounts/v1/jwk")) {
        return new Response(
          JSON.stringify({
            keys: [{ kty: "RSA", alg: "RS256", use: "sig", kid: "test-kid", n: "AQAB", e: "AQAB" }],
          }),
          { status: 200 }
        );
      }
      if (url === "https://oauth2.googleapis.com/token") {
        return new Response(JSON.stringify({ access_token: "sa_tok_123", expires_in: 3600 }), { status: 200 });
      }
      if (extraHandler) {
        const res = await extraHandler(url, init);
        if (res) return res;
      }
      return new Response(JSON.stringify({}), { status: 404 });
    }) as any;
  }

  it("1. Enforces requireAdmin: 401 unauthenticated, 403 non-admin, 403 unverified email, 200 admin", async () => {
    mockJwksFetch();
    const env = makeEnv();

    // Unauthenticated
    await expect(
      requireAdmin(new Request("https://api.crackflow.com/v1/admin/overview"), env)
    ).rejects.toMatchObject({ status: 401 });

    const nowSec = Math.floor(Date.now() / 1000);
    // Normal authenticated user
    const normalToken = makeFakeJwt({
      uid: "normal_user",
      sub: "normal_user",
      email: "user@example.com",
      email_verified: true,
      iss: "https://securetoken.google.com/crackflow",
      aud: "crackflow",
      exp: nowSec + 3600,
    });
    await expect(
      requireAdmin(
        new Request("https://api.crackflow.com/v1/admin/overview", {
          headers: { Authorization: `Bearer ${normalToken}` },
        }),
        env
      )
    ).rejects.toMatchObject({ status: 403 });

    // Unverified email matching ADMIN_EMAILS must fail closed
    const unverifiedAdminEmailToken = makeFakeJwt({
      uid: "other_uid",
      sub: "other_uid",
      email: "owner@crackflow.com",
      email_verified: false,
      iss: "https://securetoken.google.com/crackflow",
      aud: "crackflow",
      exp: nowSec + 3600,
    });
    await expect(
      requireAdmin(
        new Request("https://api.crackflow.com/v1/admin/overview", {
          headers: { Authorization: `Bearer ${unverifiedAdminEmailToken}` },
        }),
        env
      )
    ).rejects.toMatchObject({ status: 403 });

    // Fail closed when ADMIN_UIDS and ADMIN_EMAILS are empty
    const adminToken = makeFakeJwt({
      uid: "admin_uid_1",
      sub: "admin_uid_1",
      email: "owner@crackflow.com",
      email_verified: true,
      iss: "https://securetoken.google.com/crackflow",
      aud: "crackflow",
      exp: nowSec + 3600,
    });
    await expect(
      requireAdmin(
        new Request("https://api.crackflow.com/v1/admin/overview", {
          headers: { Authorization: `Bearer ${adminToken}` },
        }),
        makeEnv({ ADMIN_UIDS: "", ADMIN_EMAILS: "" })
      )
    ).rejects.toMatchObject({ status: 403 });

    // Authorized admin
    const admin = await requireAdmin(
      new Request("https://api.crackflow.com/v1/admin/overview", {
        headers: { Authorization: `Bearer ${adminToken}` },
      }),
      env
    );
    expect(admin.uid).toBe("admin_uid_1");
    expect(admin.isAdmin).toBe(true);
  });

  it("2. Validates GA4 Measurement Protocol ingestion: allowlist, deduplication, consent opt-out, privacy strip", async () => {
    const mpPayloads: any[] = [];
    const createdDocIds = new Set<string>();

    mockJwksFetch(async (url, init) => {
      if (url.includes("/documents/analyticsEvents?documentId=")) {
        const docId = new URL(url).searchParams.get("documentId") || "";
        if (createdDocIds.has(docId)) {
          return new Response("Already exists", { status: 409 });
        }
        createdDocIds.add(docId);
        return new Response(JSON.stringify({ name: docId }), { status: 201 });
      }
      if (url.includes(":commit")) {
        return new Response(JSON.stringify({ writeResults: [] }), { status: 200 });
      }
      if (url.startsWith("https://www.google-analytics.com/mp/collect")) {
        mpPayloads.push(JSON.parse(String(init?.body || "{}")));
        return new Response(null, { status: 204 });
      }
      return null;
    });

    const env = makeEnv();
    const nowSec = Math.floor(Date.now() / 1000);
    const userToken = makeFakeJwt({
      uid: "desktop_user_99",
      sub: "desktop_user_99",
      email: "cand@example.com",
      email_verified: true,
      iss: "https://securetoken.google.com/crackflow",
      aud: "crackflow",
      exp: nowSec + 3600,
    });

    // Rejects invalid event name
    await expect(
      handleIngestAnalyticsEvents(
        new Request("https://api.crackflow.com/v1/analytics/events", {
          method: "POST",
          body: JSON.stringify({
            event_id: "evt_invalid_1234",
            name: "arbitrary_injected_event",
            client_id: "cid_1",
            session_id: "12345",
            platform: "windows_desktop",
          }),
        }),
        env
      )
    ).rejects.toMatchObject({ status: 400, code: "INVALID_ANALYTICS_EVENT" });

    // Respects consent: false
    const optOutRes = await handleIngestAnalyticsEvents(
      new Request("https://api.crackflow.com/v1/analytics/events", {
        method: "POST",
        body: JSON.stringify({
          consent: false,
          events: [
            {
              event_id: "evt_optout_1",
              name: "app_launch",
              client_id: "cid_1",
              session_id: "12345",
              platform: "windows_desktop",
            },
          ],
        }),
      }),
      env
    );
    expect(optOutRes.status).toBe(202);
    expect(mpPayloads.length).toBe(0);

    // Valid desktop batch + strips private prompt/transcript params + links Firebase UID
    const okReq = new Request("https://api.crackflow.com/v1/analytics/events", {
      method: "POST",
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({
        events: [
          {
            event_id: "evt_dedup_abc123",
            name: "app_launch",
            client_id: "win_cid_1",
            session_id: "998877",
            platform: "windows_desktop",
            app_version: "2.4.2",
            params: {
              transcript: "SECRET INTERVIEW TEXT",
              prompt: "SECRET PROMPT",
              feature_name: "startup",
            },
          },
        ],
      }),
    });
    const okRes = await handleIngestAnalyticsEvents(okReq, env);
    const okJson = (await okRes.json()) as any;
    expect(okRes.status).toBe(200);
    expect(okJson.ingested).toBe(1);
    expect(okJson.mpForwarded).toBe(true);
    expect(mpPayloads[0].user_id).toBe("desktop_user_99");
    expect(mpPayloads[0].events[0].params.platform).toBe("windows_desktop");
    expect(mpPayloads[0].events[0].params.transcript).toBeUndefined();
    expect(mpPayloads[0].events[0].params.prompt).toBeUndefined();

    // Retry with same event_id must deduplicate and NOT send to GA4 again
    const dupRes = await handleIngestAnalyticsEvents(
      new Request("https://api.crackflow.com/v1/analytics/events", {
        method: "POST",
        headers: { Authorization: `Bearer ${userToken}` },
        body: JSON.stringify({
          event_id: "evt_dedup_abc123",
          name: "app_launch",
          client_id: "win_cid_1",
          session_id: "998877",
          platform: "windows_desktop",
        }),
      }),
      env
    );
    const dupJson = (await dupRes.json()) as any;
    expect(dupJson.ingested).toBe(0);
    expect(dupJson.deduplicated).toBe(1);
    expect(mpPayloads.length).toBe(1);

    // Website events must be stored in Firestore analyticsDaily but NOT forwarded to GA4 MP
    const webRes = await handleIngestAnalyticsEvents(
      new Request("https://api.crackflow.com/v1/analytics/events", {
        method: "POST",
        body: JSON.stringify({
          event_id: "evt_web_no_mp_1",
          name: "purchase",
          client_id: "web_cid_1",
          session_id: "554433",
          platform: "website",
          app_version: "web",
          params: { plan_id: "INTERVIEW_6H", currency: "INR" },
        }),
      }),
      env
    );
    const webJson = (await webRes.json()) as any;
    expect(webRes.status).toBe(200);
    expect(webJson.ingested).toBe(1);
    expect(webJson.mpForwarded).toBe(false);
    expect(mpPayloads.length).toBe(1); // Still only the desktop event was sent to GA4 MP

    // Mixed batch: only windows_desktop event forwards to GA4 MP
    const mixedRes = await handleIngestAnalyticsEvents(
      new Request("https://api.crackflow.com/v1/analytics/events", {
        method: "POST",
        headers: { Authorization: `Bearer ${userToken}` },
        body: JSON.stringify({
          events: [
            {
              event_id: "evt_mixed_web_1",
              name: "page_view",
              client_id: "mixed_cid_1",
              session_id: "778899",
              platform: "website",
              app_version: "web",
            },
            {
              event_id: "evt_mixed_desk_1",
              name: "interview_start",
              client_id: "mixed_cid_1",
              session_id: "778899",
              platform: "windows_desktop",
              app_version: "2.4.4",
            },
          ],
        }),
      }),
      env
    );
    const mixedJson = (await mixedRes.json()) as any;
    expect(mixedRes.status).toBe(200);
    expect(mixedJson.ingested).toBe(2);
    expect(mixedJson.mpForwarded).toBe(true);
    expect(mpPayloads.length).toBe(2);
    expect(mpPayloads[1].events.length).toBe(1);
    expect(mpPayloads[1].events[0].name).toBe("interview_start");
    expect(mpPayloads[1].events[0].params.platform).toBe("windows_desktop");
  });

  it("3. Calculates gross revenue, refunds, net revenue excluding failed orders", async () => {
    const today = new Date().toISOString();
    mockJwksFetch(async (url) => {
      if (url.includes("/documents/orders")) {
        return new Response(
          JSON.stringify({
            documents: [
              {
                name: "projects/crackflow/databases/(default)/documents/orders/ord_1",
                fields: {
                  orderId: { stringValue: "ord_1" },
                  uid: { stringValue: "u1" },
                  planId: { stringValue: "INTERVIEW_6H" },
                  amountInr: { integerValue: "499" },
                  provider: { stringValue: "razorpay" },
                  status: { stringValue: "paid" },
                  createdAt: { stringValue: today },
                },
              },
              {
                name: "projects/crackflow/databases/(default)/documents/orders/ord_2",
                fields: {
                  orderId: { stringValue: "ord_2" },
                  uid: { stringValue: "u2" },
                  planId: { stringValue: "MONTHLY" },
                  amountInr: { integerValue: "999" },
                  provider: { stringValue: "stripe" },
                  status: { stringValue: "refunded" },
                  createdAt: { stringValue: today },
                  refundedAt: { stringValue: today },
                },
              },
              {
                name: "projects/crackflow/databases/(default)/documents/orders/ord_3",
                fields: {
                  orderId: { stringValue: "ord_3" },
                  uid: { stringValue: "u3" },
                  planId: { stringValue: "YEARLY" },
                  amountInr: { integerValue: "4999" },
                  provider: { stringValue: "razorpay" },
                  status: { stringValue: "failed" },
                  createdAt: { stringValue: today },
                },
              },
            ],
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ documents: [] }), { status: 200 });
    });

    const env = makeEnv();
    const revRes = await handleAdminRevenue(new Request("https://api.crackflow.com/v1/admin/revenue?range=30d"), env);
    const rev = (await revRes.json()) as any;
    expect(rev.grossRevenueInr).toBe(1498); // 499 + 999 (4999 failed excluded)
    expect(rev.refundAmountInr).toBe(999);
    expect(rev.netRevenueInr).toBe(499);
    expect(rev.failedCount).toBe(1);

    const ovRes = await handleAdminOverview(new Request("https://api.crackflow.com/v1/admin/overview?range=30d"), env);
    const ov = (await ovRes.json()) as any;
    expect(ov.revenue.netRevenueInr).toBe(499);
  });

  it("4. Supports user search/pagination, protects provider subs, requires reason & writes audit log", async () => {
    const patches: any[] = [];
    const audits: any[] = [];

    mockJwksFetch(async (url, init) => {
      if (url.includes("/documents/users?")) {
        return new Response(
          JSON.stringify({
            documents: [
              {
                name: "projects/crackflow/databases/(default)/documents/users/u_alpha",
                fields: {
                  uid: { stringValue: "u_alpha" },
                  email: { stringValue: "alpha@test.com" },
                  displayName: { stringValue: "Alpha User" },
                  planTier: { stringValue: "interview_6h" },
                  subscriptionStatus: { stringValue: "active" },
                  paymentProvider: { stringValue: "razorpay" },
                  packTotalSeconds: { integerValue: "21600" },
                  packUsedSeconds: { integerValue: "3600" },
                },
              },
              {
                name: "projects/crackflow/databases/(default)/documents/users/u_beta",
                fields: {
                  uid: { stringValue: "u_beta" },
                  email: { stringValue: "beta@test.com" },
                  displayName: { stringValue: "Beta User" },
                  planTier: { stringValue: "none" },
                  subscriptionStatus: { stringValue: "none" },
                },
              },
            ],
          }),
          { status: 200 }
        );
      }
      if (url.endsWith("/documents/users/u_alpha") && (!init?.method || init.method === "GET")) {
        return new Response(
          JSON.stringify({
            fields: {
              uid: { stringValue: "u_alpha" },
              email: { stringValue: "alpha@test.com" },
              planTier: { stringValue: "monthly" },
              subscriptionStatus: { stringValue: "active" },
              paymentProvider: { stringValue: "stripe" },
              subscriptionId: { stringValue: "sub_123" },
              subscriptionFairUseSeconds: { integerValue: "180000" },
            },
          }),
          { status: 200 }
        );
      }
      if (url.includes("/documents/users/u_alpha") && init?.method === "PATCH") {
        patches.push(JSON.parse(String(init.body || "{}")));
        return new Response(JSON.stringify({ fields: {} }), { status: 200 });
      }
      if (url.includes("/documents/adminAuditLogs?documentId=")) {
        audits.push(JSON.parse(String(init?.body || "{}")));
        return new Response(JSON.stringify({ name: "audit" }), { status: 201 });
      }
      return null;
    });

    const env = makeEnv();
    const adminIdentity = {
      uid: "admin_uid_1",
      email: "owner@crackflow.com",
      decoded: {} as any,
      rawToken: "tok",
      isAdmin: true as const,
      matchedBy: "uid" as const,
    };

    // Search by email
    const searchRes = await handleAdminListUsers(
      new Request("https://api.crackflow.com/v1/admin/users?q=alpha&page=1&limit=10"),
      env
    );
    const searchJson = (await searchRes.json()) as any;
    expect(searchJson.items.length).toBe(1);
    expect(searchJson.items[0].uid).toBe("u_alpha");

    // Missing reason fails
    await expect(
      handleAdminPatchUser(
        new Request("https://api.crackflow.com/v1/admin/users/u_alpha", {
          method: "PATCH",
          body: JSON.stringify({ action: "grant_time", seconds: 1800 }),
        }),
        "u_alpha",
        adminIdentity,
        env
      )
    ).rejects.toMatchObject({ status: 400, code: "REASON_REQUIRED" });

    // Refuses silently overwriting active Stripe subscription without overrideProvider
    await expect(
      handleAdminPatchUser(
        new Request("https://api.crackflow.com/v1/admin/users/u_alpha", {
          method: "PATCH",
          body: JSON.stringify({ action: "change_plan", planId: "INTERVIEW_1H", reason: "Test override" }),
        }),
        "u_alpha",
        adminIdentity,
        env
      )
    ).rejects.toMatchObject({ status: 409, code: "ACTIVE_PROVIDER_SUBSCRIPTION" });

    // Grants interview time + writes audit log
    const grantRes = await handleAdminPatchUser(
      new Request("https://api.crackflow.com/v1/admin/users/u_alpha", {
        method: "PATCH",
        body: JSON.stringify({ action: "grant_time", seconds: 3600, reason: "Support credit #42" }),
      }),
      "u_alpha",
      adminIdentity,
      env
    );
    expect(grantRes.status).toBe(200);
    expect(patches.length).toBe(1);
    expect(audits.length).toBe(1);
    expect(audits[0].fields.reason.stringValue).toBe("Support credit #42");
  });

  it("5. Force-ends active session once and ensures heartbeats report inactive afterwards", async () => {
    let sessionStatus = "active";
    let forceEnded = false;

    mockJwksFetch(async (url, init) => {
      if (url.includes("/documents/sessions/sess_1")) {
        if (!init?.method || init.method === "GET") {
          return new Response(
            JSON.stringify({
              fields: {
                sessionId: { stringValue: "sess_1" },
                uid: { stringValue: "u_alpha" },
                accessType: { stringValue: "pack" },
                startedAt: { stringValue: new Date(Date.now() - 120_000).toISOString() },
                lastHeartbeatAt: { stringValue: new Date().toISOString() },
                status: { stringValue: sessionStatus },
                forceEndedByAdmin: { booleanValue: forceEnded },
              },
            }),
            { status: 200 }
          );
        }
        if (init.method === "PATCH") {
          sessionStatus = "completed";
          forceEnded = true;
          return new Response(JSON.stringify({ fields: {} }), { status: 200 });
        }
      }
      if (url.includes(":commit") || url.includes("/documents/adminAuditLogs")) {
        return new Response(JSON.stringify({ writeResults: [] }), { status: 201 });
      }
      return null;
    });

    const env = makeEnv();
    const adminIdentity = {
      uid: "admin_uid_1",
      email: "owner@crackflow.com",
      decoded: {} as any,
      rawToken: "tok",
      isAdmin: true as const,
      matchedBy: "uid" as const,
    };

    const endRes = await handleAdminForceEndSession(
      new Request("https://api.crackflow.com/v1/admin/sessions/sess_1/end", {
        method: "POST",
        body: JSON.stringify({ reason: "Stuck session cleanup" }),
      }),
      "sess_1",
      adminIdentity,
      env
    );
    expect(endRes.status).toBe(200);

    // Duplicate force-end rejected with 409
    await expect(
      handleAdminForceEndSession(
        new Request("https://api.crackflow.com/v1/admin/sessions/sess_1/end", {
          method: "POST",
          body: JSON.stringify({ reason: "Duplicate attempt" }),
        }),
        "sess_1",
        adminIdentity,
        env
      )
    ).rejects.toMatchObject({ status: 409 });

    // Heartbeat returns active: false
    const hbRes = await handleSessionHeartbeat(
      new Request("https://api.crackflow.com/v1/session/heartbeat", {
        method: "POST",
        body: JSON.stringify({ sessionId: "sess_1" }),
      }),
      { uid: "u_alpha", email: "alpha@test.com", decoded: {} as any, rawToken: "t" },
      env
    );
    const hbJson = (await hbRes.json()) as any;
    expect(hbJson.active).toBe(false);
  });

  it("6. Computes configured Gemini cost accurately", () => {
    const cost = estimateGeminiCostUsd("gemini-3.1-flash-lite", 1_000_000, 1_000_000);
    expect(cost).toBe(0.375);
  });
});
