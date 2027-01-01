import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  sendBrevoEmail,
  sendWelcomeEmail,
  sendFreeTrialEmail,
  sendPaidPlanEmail,
} from "../../../crackflow-worker/src/lib/email";

describe("Unit & Integration: Brevo Transactional Email Service", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("skips silently and returns false if BREVO_API_KEY is not configured", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const ok = await sendBrevoEmail(
      { toEmail: "user@example.com", subject: "Hi", htmlContent: "<p>Test</p>" },
      { FIREBASE_PROJECT_ID: "crackflow" } as any
    );
    expect(ok).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("sends Welcome Email with quick-start guide and shortcuts via Brevo v3 API", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ messageId: "<msg-1>" }), { status: 201 })
    );

    const ok = await sendWelcomeEmail("alice@example.com", "Alice", {
      FIREBASE_PROJECT_ID: "crackflow",
      BREVO_API_KEY: "xkeysib-test-123",
      BREVO_SENDER_EMAIL: "support@crackflow.com",
      BREVO_SENDER_NAME: "CrackFlow",
    } as any);

    expect(ok).toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
    const body = JSON.parse(String(init?.body));
    expect(body.sender).toEqual({ name: "CrackFlow", email: "support@crackflow.com" });
    expect(body.to).toEqual([{ email: "alice@example.com", name: "Alice" }]);
    expect(body.subject).toContain("Welcome to CrackFlow");
    expect(body.htmlContent).toContain("Ctrl + H");
  });

  it("sends Free Trial Email with 10 min, 5 screen solves, and 7-day return details", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ messageId: "<msg-2>" }), { status: 201 })
    );

    const ok = await sendFreeTrialEmail(
      "bob@example.com",
      "Bob",
      {
        durationMinutes: 10,
        screenSolves: 5,
        expiresAt: "2027-01-08T00:00:00.000Z",
        nextEligibleAt: "2027-01-08T00:00:00.000Z",
      },
      { FIREBASE_PROJECT_ID: "crackflow", BREVO_API_KEY: "xkeysib-test-123" } as any
    );

    expect(ok).toBe(true);
    const body = JSON.parse(String(fetchSpy.mock.calls[0][1]?.body));
    expect(body.subject).toContain("10 Min + 5 Screen Solves");
    expect(body.htmlContent).toContain("re-claimable every 7 days");
  });

  it("sends Paid Plan Email and handles Brevo 500 errors gracefully without throwing", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("Internal Error", { status: 500 })
    );

    const ok = await sendPaidPlanEmail(
      "pro@example.com",
      "Pro",
      { planName: "CrackFlow 6 Hours Interview Pack", amountInr: 499, expiresAt: "2027-04-01T00:00:00.000Z" },
      { FIREBASE_PROJECT_ID: "crackflow", BREVO_API_KEY: "xkeysib-test-123" } as any
    );

    expect(ok).toBe(false);
  });
});
