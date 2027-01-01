import { Env } from "../types";

export interface BrevoEmailPayload {
  toEmail: string;
  toName?: string | null;
  subject: string;
  htmlContent: string;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrapEmailLayout(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:0;background:#F7F7F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#171A1F;">
  <div style="max-width:580px;margin:28px auto;background:#FFFFFF;border:1px solid #E5E7EB;border-radius:16px;overflow:hidden;">
    <div style="background:#171A1F;padding:20px 28px;border-bottom:3px solid #F5C518;">
      <span style="font-size:18px;font-weight:800;color:#F5C518;letter-spacing:0.3px;">CrackFlow</span>
      <span style="font-size:12px;color:#A1AAB8;margin-left:8px;">Real-Time AI Interview Copilot</span>
    </div>
    <div style="padding:28px;font-size:14px;line-height:1.65;color:#272A30;">
      ${bodyHtml}
    </div>
    <div style="padding:16px 28px;background:#FAFAF8;border-top:1px solid #E5E7EB;font-size:12px;color:#6B7280;">
      Need help? Reply to <a href="mailto:support@crackflow.com" style="color:#171A1F;font-weight:600;">support@crackflow.com</a> · <a href="https://crackflow.com" style="color:#171A1F;">crackflow.com</a>
    </div>
  </div>
</body>
</html>`;
}

export async function sendBrevoEmail(
  payload: BrevoEmailPayload,
  env: Env
): Promise<boolean> {
  if (!env.BREVO_API_KEY || !payload.toEmail) {
    return false;
  }

  const senderEmail = env.BREVO_SENDER_EMAIL || "support@crackflow.com";
  const senderName = env.BREVO_SENDER_NAME || "CrackFlow";

  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": env.BREVO_API_KEY,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [
          {
            email: payload.toEmail,
            ...(payload.toName ? { name: payload.toName } : {}),
          },
        ],
        subject: payload.subject,
        htmlContent: payload.htmlContent,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error(`[Brevo] Failed (${res.status}) sending to ${payload.toEmail}:`, errText.slice(0, 300));
      return false;
    }
    return true;
  } catch (err: any) {
    console.warn(`[Brevo] Network error sending to ${payload.toEmail}:`, err?.message || err);
    return false;
  }
}

export async function sendWelcomeEmail(
  toEmail: string,
  toName: string | null | undefined,
  env: Env
): Promise<boolean> {
  const safeName = escapeHtml(toName || "there");
  const htmlContent = wrapEmailLayout(
    "Welcome to CrackFlow",
    `<h2 style="margin-top:0;color:#171A1F;">Welcome to CrackFlow, ${safeName}!</h2>
    <p>You're all set to test CrackFlow — your private, real-time Windows AI interview copilot.</p>
    <p><strong>How to get started in 2 minutes:</strong></p>
    <ol style="padding-left:20px;">
      <li><strong>Claim your Free Trial (₹0):</strong> Open your <a href="https://crackflow.com/?view=dashboard" style="color:#171A1F;font-weight:600;">Dashboard → Plans</a> to activate 10 minutes of live assist + 5 AI screen solves (re-claimable every 7 days).</li>
      <li><strong>Download the Windows App:</strong> Install the lightweight Windows 10/11 client from <a href="https://crackflow.com/download" style="color:#171A1F;font-weight:600;">crackflow.com/download</a>.</li>
      <li><strong>Upload Your Resume:</strong> Add your PDF/DOCX resume in the Dashboard so answers match your real projects.</li>
    </ol>
    <p><strong>Essential Keyboard Shortcuts:</strong><br/>
      • <code>Ctrl + Enter</code> — Trigger instant AI answer<br/>
      • <code>Ctrl + H</code> — Capture coding problem / screen context<br/>
      • <code>Ctrl + B</code> — Hide or show the private overlay
    </p>`
  );

  return sendBrevoEmail(
    {
      toEmail,
      toName,
      subject: "Welcome to CrackFlow — Quick-Start Guide & Free Trial",
      htmlContent,
    },
    env
  );
}

export async function sendFreeTrialEmail(
  toEmail: string,
  toName: string | null | undefined,
  details: {
    durationMinutes: number;
    screenSolves: number;
    expiresAt: string;
    nextEligibleAt: string;
  },
  env: Env
): Promise<boolean> {
  const safeName = escapeHtml(toName || "there");
  const expiryDate = new Date(details.expiresAt).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const htmlContent = wrapEmailLayout(
    "Your CrackFlow Free Trial is Active",
    `<h2 style="margin-top:0;color:#171A1F;">Your Free Trial is Active, ${safeName}!</h2>
    <p>We've activated your CrackFlow Free Trial with <strong>no credit card required</strong>:</p>
    <div style="background:#FAFAF8;border:1px solid #E5E7EB;border-radius:10px;padding:14px 18px;margin:16px 0;">
      <strong>Included in Your Trial:</strong><br/>
      • <strong>${details.durationMinutes} Minutes</strong> of live voice interview assist<br/>
      • <strong>${details.screenSolves} AI Screen Solves</strong> (coding &amp; DSA capture)<br/>
      • <strong>Valid until:</strong> ${escapeHtml(expiryDate)} (re-claimable every 7 days)
    </div>
    <p><strong>Quick Tip Before Your Interview:</strong> Open the Windows desktop app, test audio capture with a sample question, and press <code>Ctrl + H</code> on any LeetCode problem to see how fast the overlay responds.</p>`
  );

  return sendBrevoEmail(
    {
      toEmail,
      toName,
      subject: `Your CrackFlow Free Trial is Active (${details.durationMinutes} Min + ${details.screenSolves} Screen Solves)`,
      htmlContent,
    },
    env
  );
}

export async function sendPaidPlanEmail(
  toEmail: string,
  toName: string | null | undefined,
  details: {
    planName: string;
    amountInr: number;
    expiresAt: string | null;
  },
  env: Env
): Promise<boolean> {
  const safeName = escapeHtml(toName || "there");
  const expiryText = details.expiresAt
    ? new Date(details.expiresAt).toLocaleDateString("en-IN", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "Active";

  const htmlContent = wrapEmailLayout(
    "CrackFlow Plan Activated",
    `<h2 style="margin-top:0;color:#171A1F;">Thank you for upgrading, ${safeName}!</h2>
    <p>Your CrackFlow plan is now active and ready for your upcoming interviews.</p>
    <div style="background:#FAFAF8;border:1px solid #E5E7EB;border-radius:10px;padding:14px 18px;margin:16px 0;">
      <strong>Order Summary:</strong><br/>
      • <strong>Plan:</strong> ${escapeHtml(details.planName)}<br/>
      • <strong>Amount Paid:</strong> ₹${details.amountInr}<br/>
      • <strong>Valid Until:</strong> ${escapeHtml(expiryText)}
    </div>
    <p>Open the CrackFlow Windows desktop app or visit your <a href="https://crackflow.com/?view=dashboard" style="color:#171A1F;font-weight:600;">Dashboard</a> to view your remaining hours and screen solves.</p>`
  );

  return sendBrevoEmail(
    {
      toEmail,
      toName,
      subject: `CrackFlow Plan Activated — ${details.planName}`,
      htmlContent,
    },
    env
  );
}
