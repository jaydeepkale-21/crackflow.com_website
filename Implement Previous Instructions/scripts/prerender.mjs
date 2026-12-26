import fs from "node:fs";
import path from "node:path";

const distDir = path.resolve(process.cwd(), "dist");
const templatePath = path.join(distDir, "index.html");

if (!fs.existsSync(templatePath)) {
  console.error("dist/index.html not found. Run vite build first.");
  process.exit(1);
}

const baseHtml = fs.readFileSync(templatePath, "utf8");
const SITE_URL = "https://crackflow.com";

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function headerNavHtml() {
  return `
    <div style="background:#FAFAF8;min-height:100vh;font-family:'Manrope',system-ui,-apple-system,sans-serif;color:#171A1F;">
    <header style="padding:16px 20px;">
      <div style="max-width:1120px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:16px;background:rgba(255,255,255,0.92);border:1px solid #E5E7EB;border-radius:999px;padding:10px 22px;box-shadow:0 4px 20px rgba(0,0,0,0.04);">
        <a href="/" style="font-weight:800;font-size:18px;letter-spacing:-0.02em;color:#171A1F;text-decoration:none;display:inline-flex;align-items:center;gap:8px;">
          <span style="display:inline-block;width:10px;height:10px;border-radius:999px;background:#F5C518;"></span>
          <span>CRACKFLOW</span>
        </a>
        <nav aria-label="Main navigation" style="display:flex;gap:18px;flex-wrap:wrap;font-size:13px;font-weight:600;">
          <a href="/features" style="color:#59616D;text-decoration:none;">Features</a>
          <a href="/download" style="color:#59616D;text-decoration:none;">Download</a>
          <a href="/pricing" style="color:#59616D;text-decoration:none;">Pricing</a>
          <a href="/guides" style="color:#59616D;text-decoration:none;">Guides</a>
          <a href="/about" style="color:#59616D;text-decoration:none;">About</a>
        </nav>
        <a href="/pricing" style="background:#F5C518;color:#171A1F;font-size:12px;font-weight:700;padding:8px 16px;border-radius:999px;text-decoration:none;">Get Started</a>
      </div>
    </header>`;
}

function footerHtml() {
  return `
    <footer style="border-top:1px solid #E5E7EB;background:#FFFFFF;padding:32px 24px;margin-top:64px;font-size:13px;color:#59616D;">
      <div style="max-width:1120px;margin:0 auto;display:flex;flex-wrap:wrap;gap:24px;justify-content:space-between;">
        <div>
          <strong style="color:#171A1F;">CrackFlow</strong> — Native Windows Desktop AI Copilot for Real-Time Interviews.<br/>
          Operator: crackflow.com · Support: <a href="mailto:support@crackflow.com" style="color:#171A1F;">support@crackflow.com</a>
        </div>
        <nav aria-label="Footer navigation" style="display:flex;gap:16px;flex-wrap:wrap;">
          <a href="/features" style="color:#59616D;text-decoration:none;">Features</a>
          <a href="/download" style="color:#59616D;text-decoration:none;">Download</a>
          <a href="/pricing" style="color:#59616D;text-decoration:none;">Pricing</a>
          <a href="/ai-coding-interview-assistant" style="color:#59616D;text-decoration:none;">Coding Assistant</a>
          <a href="/real-time-interview-copilot" style="color:#59616D;text-decoration:none;">Real-Time Copilot</a>
          <a href="/compare/crackflow-vs-parakeet-ai" style="color:#59616D;text-decoration:none;">vs Parakeet AI</a>
          <a href="/compare/crackflow-vs-final-round-ai" style="color:#59616D;text-decoration:none;">vs Final Round AI</a>
          <a href="/guides" style="color:#59616D;text-decoration:none;">Guides</a>
          <a href="/about" style="color:#59616D;text-decoration:none;">About Us</a>
          <a href="/contact" style="color:#59616D;text-decoration:none;">Contact Us</a>
          <a href="/privacy-policy" style="color:#59616D;text-decoration:none;">Privacy Policy</a>
          <a href="/terms-and-conditions" style="color:#59616D;text-decoration:none;">Terms &amp; Conditions</a>
          <a href="/refund-policy" style="color:#59616D;text-decoration:none;">Refund Policy</a>
          <a href="/shipping-policy" style="color:#59616D;text-decoration:none;">Digital Delivery</a>
        </nav>
      </div>
    </footer>
    </div>`;
}

const ROUTES = [
  {
    file: "index.html",
    path: "/",
    isHome: true,
    breadcrumbName: "Home",
    title:
      "CrackFlow — AI Copilot for Real-Time Interviews | Live Technical & Behavioral Interview Assistant",
    description:
      "CrackFlow is a native Windows desktop AI interview assistant for real-time technical, coding, and behavioral interviews. Get live speech transcription, structured answers, and resume-grounded guidance in a private overlay.",
    robots: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    ogTitle: "CrackFlow — AI Copilot for Real-Time Interviews",
    ogDescription:
      "Native Windows desktop AI interview copilot. Real-time speech recognition, live coding & system design help, and resume grounding in a private overlay.",
    body: `
      ${headerNavHtml()}
      <main id="main-content" style="max-width:1120px;margin:0 auto;padding:56px 24px 40px;line-height:1.6;">
        <section style="text-align:center;padding:36px 0 64px;">
          <div style="display:inline-flex;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;background:#FFF8D6;border:1px solid #F5E189;color:#735500;font-size:12px;font-weight:700;margin-bottom:20px;">
            Native Windows Desktop AI Copilot
          </div>
          <h1 style="font-size:clamp(2.75rem,6vw,4rem);line-height:1.1;letter-spacing:-0.025em;font-weight:800;margin:0 auto 18px;max-width:820px;color:#171A1F;">
            Your AI Copilot for <span style="color:#8A6500;">Real-Time</span> Interviews
          </h1>
          <p style="font-size:16px;color:#59616D;max-width:660px;margin:0 auto 28px;">
            CrackFlow captures live interview audio when activated, transcribes questions in real time, and presents concise, resume-grounded answers in a private desktop overlay separate from Zoom, Google Meet, Microsoft Teams, and Webex.
          </p>
          <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
            <a href="/download" style="background:#F5C518;color:#171A1F;font-weight:700;font-size:14px;padding:12px 24px;border-radius:999px;text-decoration:none;">Download for Windows</a>
            <a href="/pricing" style="background:#FFFFFF;color:#171A1F;border:1px solid #E5E7EB;font-weight:600;font-size:14px;padding:12px 24px;border-radius:999px;text-decoration:none;">View Pricing &amp; Plans</a>
          </div>
        </section>
        <section id="features" style="background:#FFFFFF;border:1px solid #E5E7EB;border-radius:24px;padding:32px;margin-top:24px;">
          <h2 style="font-size:24px;font-weight:800;margin:0 0 16px;color:#171A1F;">Powerful Features Built for Technical and Behavioral Interviews</h2>
          <ul style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;list-style:none;padding:0;margin:0;color:#59616D;font-size:14px;">
            <li style="background:#FAFAF8;border:1px solid #E5E7EB;border-radius:14px;padding:14px;"><strong style="color:#171A1F;display:block;margin-bottom:4px;">CrackFlow Live</strong> Real-time speech-to-text transcription and structured answers during live conversations.</li>
            <li style="background:#FAFAF8;border:1px solid #E5E7EB;border-radius:14px;padding:14px;"><strong style="color:#171A1F;display:block;margin-bottom:4px;">CrackFlow Code</strong> DSA, debugging, Big-O complexity analysis, and system design guidance for LeetCode, HackerRank, CodeSignal, and CoderPad.</li>
            <li style="background:#FAFAF8;border:1px solid #E5E7EB;border-radius:14px;padding:14px;"><strong style="color:#171A1F;display:block;margin-bottom:4px;">CrackFlow Context</strong> Upload your PDF or DOCX resume and reference job descriptions for personalized answers.</li>
            <li style="background:#FAFAF8;border:1px solid #E5E7EB;border-radius:14px;padding:14px;"><strong style="color:#171A1F;display:block;margin-bottom:4px;">CrackFlow Mock</strong> Structured AI-driven mock interviews for practice.</li>
            <li style="background:#FAFAF8;border:1px solid #E5E7EB;border-radius:14px;padding:14px;"><strong style="color:#171A1F;display:block;margin-bottom:4px;">CrackFlow Control</strong> Keyboard-first shortcuts (Ctrl+Enter to trigger, Ctrl+B to toggle visibility).</li>
          </ul>
        </section>
        <section id="pricing" style="background:#FFFFFF;border:1px solid #E5E7EB;border-radius:24px;padding:32px;margin-top:24px;">
          <h2 style="font-size:24px;font-weight:800;margin:0 0 14px;color:#171A1F;">Transparent INR Pricing Plans</h2>
          <ul style="list-style:none;padding:0;margin:0;display:grid;gap:10px;color:#59616D;font-size:14px;">
            <li><strong style="color:#171A1F;">1 Hour Pack:</strong> ₹199 one-time (valid 30 days) — 1 hour live interview time, 234 AI screen solves.</li>
            <li><strong style="color:#171A1F;">6 Hours Pack (Most Popular):</strong> ₹499 one-time (valid 90 days) — 360 minutes live interview time, 587 AI screen solves.</li>
            <li><strong style="color:#171A1F;">24 Hours / Whole Day Pack:</strong> ₹999 one-time (valid 180 days) — 24 hours live interview time, 1,175 AI screen solves.</li>
            <li><strong style="color:#171A1F;">Monthly Subscription:</strong> ₹999/month — Unlimited interview usage and AI screen solves (fair use applies).</li>
            <li><strong style="color:#171A1F;">Yearly Pass:</strong> ₹4,999/year — Unlimited interview usage for 1 year (fair use applies).</li>
          </ul>
        </section>
        <section id="faq" style="background:#FFFFFF;border:1px solid #E5E7EB;border-radius:24px;padding:32px;margin-top:24px;">
          <h2 style="font-size:24px;font-weight:800;margin:0 0 14px;color:#171A1F;">Frequently Asked Questions</h2>
          <h3 style="font-size:15px;font-weight:700;margin:14px 0 4px;color:#171A1F;">What is CrackFlow?</h3>
          <p style="margin:0;color:#59616D;font-size:14px;">CrackFlow is a native Windows desktop AI copilot that listens to your interview conversation in real time and provides concise, context-aware answers in a private overlay.</p>
          <h3 style="font-size:15px;font-weight:700;margin:14px 0 4px;color:#171A1F;">How does real-time speech recognition work in CrackFlow?</h3>
          <p style="margin:0;color:#59616D;font-size:14px;">When you start an active interview session, CrackFlow captures system and microphone audio over encrypted TLS connections, transcribes speech in real time, and processes the question without permanently archiving raw audio.</p>
          <h3 style="font-size:15px;font-weight:700;margin:14px 0 4px;color:#171A1F;">Does CrackFlow support coding interviews?</h3>
          <p style="margin:0;color:#59616D;font-size:14px;">Yes. CrackFlow Code assists with DSA, debugging, complexity analysis, and system design across LeetCode, HackerRank, CodeSignal, and CoderPad.</p>
          <h3 style="font-size:15px;font-weight:700;margin:14px 0 4px;color:#171A1F;">Is CrackFlow available for Windows?</h3>
          <p style="margin:0;color:#59616D;font-size:14px;">Yes. CrackFlow currently supports Windows 10 and Windows 11 (64-bit). macOS support is in active development.</p>
          <h3 style="font-size:15px;font-weight:700;margin:14px 0 4px;color:#171A1F;">How does CrackFlow protect user privacy?</h3>
          <p style="margin:0;color:#59616D;font-size:14px;">Audio is captured only during sessions you explicitly start, raw audio is not permanently stored after transcription, and the native Windows overlay uses display exclusion flags separate from screen-sharing buffers.</p>
        </section>
      </main>
      ${footerHtml()}`,
  },
  {
    file: "pricing.html",
    path: "/pricing",
    breadcrumbName: "Pricing",
    title: "Pricing & Plans (INR) | CrackFlow AI Interview Assistant",
    description:
      "Explore CrackFlow pricing in INR: flexible 1 Hour (₹199), 6 Hours (₹499), and 24 Hours (₹999) interview packs plus Unlimited Monthly (₹999/mo) and Yearly Pass (₹4,999/yr) plans.",
    robots: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    ogTitle: "CrackFlow Pricing — Flexible Interview Hour Packs & Unlimited Plans",
    ogDescription:
      "Transparent INR pricing for CrackFlow Windows desktop AI interview copilot. Start with 1 Hour (₹199) or go Unlimited.",
    body: `
      ${headerNavHtml()}
      <main id="main-content" style="max-width:1100px;margin:0 auto;padding:40px 24px;line-height:1.6;">
        <h1>Pricing &amp; Subscription Plans</h1>
        <p>Transparent, upfront pricing in Indian Rupees (INR) for the CrackFlow Windows desktop AI interview assistant.</p>
        <h2>Available Interview Hour Packs &amp; Unlimited Subscriptions</h2>
        <ul>
          <li><strong>1 Hour:</strong> ₹199 one-time (valid 30 days) — 1 hour live interview time, 234 AI screen solves, Windows desktop app.</li>
          <li><strong>6 Hours (Most Popular):</strong> ₹499 one-time (valid 90 days) — 360 minutes live interview time, 587 AI screen solves, Coding &amp; System Design modes.</li>
          <li><strong>24 Hours / Whole Day:</strong> ₹999 one-time (valid 180 days) — 24 hours live interview time, 1,175 AI screen solves, all interview modes.</li>
          <li><strong>Monthly:</strong> ₹999 / month — Unlimited interview usage and AI screen solves (fair use applies), priority support.</li>
          <li><strong>Yearly Pass:</strong> ₹4,999 / year — Unlimited interview usage for 1 year (fair use applies), priority 24/7 support.</li>
        </ul>
        <p>Payments are processed securely via Razorpay with instant digital activation. Review our <a href="/refund-policy">Refund Policy</a> and <a href="/terms-and-conditions">Terms &amp; Conditions</a>.</p>
      </main>
      ${footerHtml()}`,
  },
  {
    file: "about.html",
    path: "/about",
    breadcrumbName: "About Us",
    title: "About CrackFlow | Native Desktop AI Interview Copilot Architecture",
    description:
      "Learn how CrackFlow works, its native Windows desktop overlay architecture, real-time speech transcription, resume context grounding, ethical use standards, and verified operator details.",
    robots: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    ogTitle: "About CrackFlow — Architecture, Mission & Operator Transparency",
    ogDescription:
      "Discover how CrackFlow combines real-time speech-to-text, resume context grounding, and a private Windows overlay.",
    body: `
      ${headerNavHtml()}
      <main id="main-content" style="max-width:1100px;margin:0 auto;padding:40px 24px;line-height:1.6;">
        <h1>About CrackFlow</h1>
        <p>CrackFlow (https://crackflow.com) is an independent digital software service providing real-time, context-aware AI assistance during technical and behavioral interviews via a native Windows desktop application.</p>
        <h2>Core Architecture &amp; Ethical Use</h2>
        <p>CrackFlow combines a web dashboard for account management and resume context upload with a native Windows 10/11 desktop client featuring live speech-to-text transcription and a private overlay. Users are responsible for complying with applicable recording laws and interviewer policies.</p>
        <h2>Operator Information</h2>
        <p>Operator: crackflow.com · Address: Khadki, Pune, Maharashtra, India - 413130 · Support: support@crackflow.com</p>
      </main>
      ${footerHtml()}`,
  },
  {
    file: "contact.html",
    path: "/contact",
    breadcrumbName: "Contact Us",
    title: "Contact CrackFlow Support | Help, Billing & Merchant Details",
    description:
      "Contact CrackFlow customer support at support@crackflow.com or +91 9699614146 for technical assistance, subscription inquiries, and billing support.",
    robots: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    ogTitle: "Contact CrackFlow Support",
    ogDescription:
      "Direct support email (support@crackflow.com), helpline, and registered operator details for CrackFlow.",
    body: `
      ${headerNavHtml()}
      <main id="main-content" style="max-width:1100px;margin:0 auto;padding:40px 24px;line-height:1.6;">
        <h1>Contact Us</h1>
        <p>Reach CrackFlow support at <a href="mailto:support@crackflow.com">support@crackflow.com</a> or by phone at +91 9699614146.</p>
        <h2>Business Operator &amp; Registered Details</h2>
        <p>Operator: crackflow.com · Registered Address: Khadki, Pune, Maharashtra, India - 413130 · Turnaround: Within 24 to 48 business hours.</p>
      </main>
      ${footerHtml()}`,
  },
  {
    file: "privacy-policy.html",
    path: "/privacy-policy",
    breadcrumbName: "Privacy Policy",
    title: "Privacy Policy | CrackFlow",
    description:
      "Read CrackFlow's Privacy Policy covering transient audio and speech-to-text processing, resume context handling, TLS encryption, and account deletion rights.",
    robots: "index, follow",
    ogTitle: "CrackFlow Privacy Policy",
    ogDescription:
      "How CrackFlow handles account data, transient live audio transcription, and AI context files.",
    body: `
      ${headerNavHtml()}
      <main id="main-content" style="max-width:1100px;margin:0 auto;padding:40px 24px;line-height:1.6;">
        <h1>Privacy Policy</h1>
        <p>CrackFlow collects only the minimum data needed to authenticate your account, provision subscriptions, transcribe active user-initiated sessions over TLS 1.3, and synthesize AI responses. Raw audio is not permanently archived after transcription.</p>
        <p>For account deletion or privacy inquiries, email <a href="mailto:support@crackflow.com">support@crackflow.com</a>.</p>
      </main>
      ${footerHtml()}`,
  },
  {
    file: "terms-and-conditions.html",
    path: "/terms-and-conditions",
    breadcrumbName: "Terms & Conditions",
    title: "Terms & Conditions | CrackFlow",
    description:
      "Review CrackFlow's Terms & Conditions governing software licensing, acceptable and ethical usage, INR billing, cancellations, and user responsibilities.",
    robots: "index, follow",
    ogTitle: "CrackFlow Terms & Conditions",
    ogDescription:
      "Standard terms governing access, licensing, and ethical usage of CrackFlow.",
    body: `
      ${headerNavHtml()}
      <main id="main-content" style="max-width:1100px;margin:0 auto;padding:40px 24px;line-height:1.6;">
        <h1>Terms &amp; Conditions</h1>
        <p>These Terms govern access to crackflow.com, the CrackFlow web dashboard, and the Windows 10/11 (64-bit) desktop client. Users must be 18+ and are responsible for complying with applicable recording consent laws and third-party platform rules.</p>
      </main>
      ${footerHtml()}`,
  },
  {
    file: "refund-policy.html",
    path: "/refund-policy",
    breadcrumbName: "Refund Policy",
    title: "Cancellation & Refund Policy | CrackFlow",
    description:
      "Understand CrackFlow's 7-day refund eligibility rules, subscription cancellation terms, duplicate payment resolution, and Razorpay settlement timelines.",
    robots: "index, follow",
    ogTitle: "CrackFlow Cancellation & Refund Policy",
    ogDescription:
      "Clear refund eligibility conditions and anytime subscription cancellation terms for CrackFlow.",
    body: `
      ${headerNavHtml()}
      <main id="main-content" style="max-width:1100px;margin:0 auto;padding:40px 24px;line-height:1.6;">
        <h1>Cancellation &amp; Refund Policy</h1>
        <p>Recurring Monthly and Yearly Pass subscriptions may be canceled anytime via the web dashboard or by emailing support@crackflow.com. Unused purchases, duplicate payments, and unresolved activation failures may request a refund within 7 days of purchase.</p>
      </main>
      ${footerHtml()}`,
  },
  {
    file: "shipping-policy.html",
    path: "/shipping-policy",
    breadcrumbName: "Digital Delivery Policy",
    title: "Digital Delivery Policy | CrackFlow",
    description:
      "Learn how CrackFlow electronically provisions subscription entitlements and delivers the Windows desktop installer immediately after payment confirmation.",
    robots: "index, follow",
    ogTitle: "CrackFlow Digital Delivery Policy",
    ogDescription:
      "Instant digital entitlement provisioning and desktop software download details.",
    body: `
      ${headerNavHtml()}
      <main id="main-content" style="max-width:1100px;margin:0 auto;padding:40px 24px;line-height:1.6;">
        <h1>Digital Delivery Policy</h1>
        <p>CrackFlow is a purely digital SaaS and downloadable Windows desktop software product. No physical shipments are sent; entitlements activate electronically within seconds of payment confirmation via Razorpay.</p>
      </main>
      ${footerHtml()}`,
  },
  {
    file: "features.html",
    path: "/features",
    breadcrumbName: "Features",
    title: "CrackFlow Features | Real-Time AI Interview Assistant for Windows",
    description:
      "Explore CrackFlow features: real-time speech transcription, AI that listens to interview questions and answers live, DSA coding capture (Ctrl+H), resume context grounding, and a private Windows overlay for Zoom, Google Meet, and Microsoft Teams.",
    robots: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    ogTitle: "CrackFlow Features — Real-Time AI Interview Assistant",
    ogDescription:
      "Live speech-to-text transcription, coding & system design help, resume grounding, and keyboard-first overlay controls for Windows 10 & 11.",
    body: `
      ${headerNavHtml()}
      <main id="main-content" style="max-width:1100px;margin:0 auto;padding:40px 24px;line-height:1.6;">
        <h1>CrackFlow Features: Live Voice, Coding &amp; Private Overlay</h1>
        <p>CrackFlow is a native Windows desktop AI interview assistant that listens to interview questions and answers live inside a private overlay alongside Zoom, Google Meet, Microsoft Teams, and Webex.</p>
        <h2>Real-Time Speech Transcription &amp; Vertical Scroll Feed</h2>
        <p>Continuous ChatGPT-style vertical Q&amp;A feed with a compact 'No question' noise status chip so brief filler never hides your previous answer.</p>
        <h2>Screen Capture Coding &amp; System Design Assist</h2>
        <p>Capture problem statements with Ctrl+H and press Ctrl+Enter for structured approaches, syntax-highlighted code, and Big-O complexity analysis.</p>
        <p><a href="/pricing">View INR Pricing</a> · <a href="/download">Download for Windows</a> · <a href="/ai-coding-interview-assistant">Coding Assistant</a></p>
      </main>
      ${footerHtml()}`,
  },
  {
    file: "download.html",
    path: "/download",
    breadcrumbName: "Download",
    title: "Download CrackFlow — Windows AI Interview Assistant (v2.4.4)",
    description:
      "Download the native CrackFlow Windows 10/11 (64-bit) desktop AI interview assistant. Get instant real-time speech transcription, coding screenshot assist, resume context grounding, and signed auto-updates.",
    robots: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    ogTitle: "Download CrackFlow Desktop App for Windows 10/11",
    ogDescription:
      "Native Windows 10 & 11 real-time AI interview copilot with live voice capture, Ctrl+H screen solve, and automatic updates.",
    body: `
      ${headerNavHtml()}
      <main id="main-content" style="max-width:1100px;margin:0 auto;padding:40px 24px;line-height:1.6;">
        <h1>Download CrackFlow for Windows 10 &amp; 11</h1>
        <p>Install the signed CrackFlow Desktop v2.4.4 release for Windows 10 and Windows 11 (64-bit) with vertical Q&amp;A scroll feed, 'No question' noise chip, clean screenshot capture prompts, and verified automatic updates.</p>
        <p><a href="/">Open Dashboard &amp; Download</a> · <a href="/pricing">See Pricing Plans</a> · <a href="/features">Explore Features</a></p>
      </main>
      ${footerHtml()}`,
  },
  {
    file: "ai-coding-interview-assistant.html",
    path: "/ai-coding-interview-assistant",
    breadcrumbName: "AI Coding Interview Assistant",
    title: "AI Coding Interview Assistant | DSA, LeetCode & Technical Round Helper",
    description:
      "Prepare and structure answers during technical coding interviews with CrackFlow. Capture questions with Ctrl+H, press Ctrl+Enter for clean code, approach explanations, and Big-O time/space complexity.",
    robots: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    ogTitle: "AI Coding Interview Assistant — CrackFlow Code Mode",
    ogDescription:
      "Fast approach outlines, syntax-highlighted code, and complexity analysis for technical interviews on Windows.",
    body: `
      ${headerNavHtml()}
      <main id="main-content" style="max-width:1100px;margin:0 auto;padding:40px 24px;line-height:1.6;">
        <h1>AI Coding Interview Assistant for DSA &amp; Live Platforms</h1>
        <p>CrackFlow helps structure solutions during coding interviews on LeetCode, HackerRank, CodeSignal, and CoderPad with Ctrl+H screen capture, Ctrl+Enter solve, clean code blocks, and Big-O complexity analysis.</p>
        <p><a href="/pricing">See Coding-Ready Plans</a> · <a href="/real-time-interview-copilot">Real-Time Copilot</a></p>
      </main>
      ${footerHtml()}`,
  },
  {
    file: "real-time-interview-copilot.html",
    path: "/real-time-interview-copilot",
    breadcrumbName: "Real-Time Interview Copilot",
    title: "Real-Time AI Interview Copilot | Live Speech-to-Text Interview Helper",
    description:
      "Looking for an AI program that can listen and give responses in real time for interviews? CrackFlow captures live meeting audio on Windows and delivers concise, resume-grounded talking points in seconds.",
    robots: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    ogTitle: "Real-Time AI Interview Copilot — CrackFlow Live",
    ogDescription:
      "Low-latency speech recognition + resume-aware AI responses inside a private Windows desktop overlay.",
    body: `
      ${headerNavHtml()}
      <main id="main-content" style="max-width:1100px;margin:0 auto;padding:40px 24px;line-height:1.6;">
        <h1>Real-Time AI Interview Copilot That Listens Live</h1>
        <p>Yes — CrackFlow listens to live interview audio on Windows when you start a session, transcribes questions in real time, and delivers concise, resume-grounded answers inside a private overlay.</p>
        <p><a href="/download">Download for Windows</a> · <a href="/guides/how-to-use-ai-in-real-time-interview">Setup Guide</a></p>
      </main>
      ${footerHtml()}`,
  },
  {
    file: "compare/crackflow-vs-parakeet-ai.html",
    path: "/compare/crackflow-vs-parakeet-ai",
    breadcrumbName: "CrackFlow vs Parakeet AI",
    title: "CrackFlow vs Parakeet AI | Pricing, Windows Overlay & Feature Comparison",
    description:
      "Compare CrackFlow vs Parakeet AI side by side: native Windows desktop overlay, real-time voice transcription, coding screenshot assist, transparent INR hour packs starting at ₹199, and privacy architecture.",
    robots: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    ogTitle: "CrackFlow vs Parakeet AI — Honest Feature & Pricing Comparison",
    ogDescription:
      "See how CrackFlow's pay-as-you-go INR interview packs and native Windows desktop copilot compare with Parakeet AI.",
    body: `
      ${headerNavHtml()}
      <main id="main-content" style="max-width:1100px;margin:0 auto;padding:40px 24px;line-height:1.6;">
        <h1>CrackFlow vs Parakeet AI (2026 Comparison)</h1>
        <p>Side-by-side comparison of CrackFlow (native Windows 10/11 desktop app with transparent INR hour packs starting at ₹199) and Parakeet AI.</p>
        <p><a href="/pricing">View CrackFlow INR Pricing</a> · <a href="/compare/crackflow-vs-final-round-ai">CrackFlow vs Final Round AI</a></p>
      </main>
      ${footerHtml()}`,
  },
  {
    file: "compare/crackflow-vs-final-round-ai.html",
    path: "/compare/crackflow-vs-final-round-ai",
    breadcrumbName: "CrackFlow vs Final Round AI",
    title: "CrackFlow vs Final Round AI | Best Real-Time Interview Copilot Comparison",
    description:
      "Compare CrackFlow vs Final Round AI: affordable INR interview hour packs (from ₹199) vs monthly subscriptions, lightweight Windows desktop overlay, live speech recognition, and coding screenshot solves.",
    robots: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    ogTitle: "CrackFlow vs Final Round AI — Features, Pricing & Workflow",
    ogDescription:
      "Side-by-side comparison of CrackFlow and Final Round AI for real-time technical and behavioral interviews.",
    body: `
      ${headerNavHtml()}
      <main id="main-content" style="max-width:1100px;margin:0 auto;padding:40px 24px;line-height:1.6;">
        <h1>CrackFlow vs Final Round AI (2026 Comparison)</h1>
        <p>Compare flexible one-time INR interview packs (1 Hour ₹199, 6 Hours ₹499, 24 Hours ₹999) and a lightweight Windows desktop overlay against subscription-heavy platforms.</p>
        <p><a href="/pricing">See CrackFlow Pricing</a> · <a href="/compare/crackflow-vs-parakeet-ai">CrackFlow vs Parakeet AI</a></p>
      </main>
      ${footerHtml()}`,
  },
  {
    file: "guides.html",
    path: "/guides",
    breadcrumbName: "Guides",
    title: "CrackFlow Guides | Technical & Real-Time AI Interview Resources",
    description:
      "Practical guides on preparing for technical interviews, setting up real-time AI interview assistants on Windows, coding interview workflows, and choosing the right interview copilot.",
    robots: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    ogTitle: "CrackFlow Guides — Real-Time & Technical Interview Prep",
    ogDescription:
      "Step-by-step guides to help you get the most out of technical and behavioral interviews.",
    body: `
      ${headerNavHtml()}
      <main id="main-content" style="max-width:1100px;margin:0 auto;padding:40px 24px;line-height:1.6;">
        <h1>Interview Guides &amp; Real-Time AI Resources</h1>
        <ul>
          <li><a href="/guides/how-to-use-ai-in-real-time-interview">How to Use an AI Assistant in a Real-Time Interview</a></li>
          <li><a href="/ai-coding-interview-assistant">AI Coding Interview Assistant Guide</a></li>
          <li><a href="/compare/crackflow-vs-parakeet-ai">CrackFlow vs Parakeet AI</a></li>
          <li><a href="/compare/crackflow-vs-final-round-ai">CrackFlow vs Final Round AI</a></li>
        </ul>
      </main>
      ${footerHtml()}`,
  },
  {
    file: "guides/how-to-use-ai-in-real-time-interview.html",
    path: "/guides/how-to-use-ai-in-real-time-interview",
    breadcrumbName: "How to Use AI in Real-Time Interview",
    title: "How to Use AI in a Real-Time Interview | Windows Setup & Best Practices",
    description:
      "Learn how to set up and use a real-time AI interview assistant responsibly on Windows: clean audio routing, resume grounding, keyboard shortcuts (Ctrl+H, Ctrl+Enter, Ctrl+B), and natural answer pacing.",
    robots: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    ogTitle: "How to Use AI in a Real-Time Interview (Step-by-Step Guide)",
    ogDescription:
      "Practical checklist for setting up live speech transcription, resume context, and shortcuts on Windows 10/11.",
    body: `
      ${headerNavHtml()}
      <main id="main-content" style="max-width:1100px;margin:0 auto;padding:40px 24px;line-height:1.6;">
        <h1>How to Use an AI Assistant in a Real-Time Interview</h1>
        <p>Step-by-step Windows setup checklist: upload your resume, run a 60-second audio check, learn Ctrl+H / Ctrl+Enter / Ctrl+B shortcuts, and use concise talking points naturally.</p>
        <p><a href="/download">Download CrackFlow</a> · <a href="/real-time-interview-copilot">Real-Time Copilot</a></p>
      </main>
      ${footerHtml()}`,
  },
  {
    file: "404.html",
    path: "/404",
    is404: true,
    breadcrumbName: "Not Found",
    title: "Page Not Found (404) | CrackFlow",
    description: "The requested CrackFlow page could not be found.",
    robots: "noindex, nofollow",
    ogTitle: "Page Not Found | CrackFlow",
    ogDescription: "The requested CrackFlow page could not be found.",
    body: `
      ${headerNavHtml()}
      <main id="main-content" style="max-width:720px;margin:0 auto;padding:64px 24px;text-align:center;">
        <h1>404 — Page Not Found</h1>
        <p>The page you requested does not exist on CrackFlow.</p>
        <p><a href="/">Return to CrackFlow Homepage</a> · <a href="/pricing">View Pricing</a></p>
      </main>
      ${footerHtml()}`,
  },
];

for (const route of ROUTES) {
  const canonicalUrl = route.is404 ? `${SITE_URL}/` : `${SITE_URL}${route.path}`;
  let html = baseHtml;

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(route.title)}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${escapeHtml(route.description)}" />`
  );
  html = html.replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/,
    `<meta name="robots" content="${escapeHtml(route.robots)}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:title" content="${escapeHtml(route.ogTitle)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:description" content="${escapeHtml(route.ogDescription)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:url"\s+content="[^"]*"\s*\/?>/,
    `<meta name="twitter:url" content="${escapeHtml(canonicalUrl)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
    `<meta name="twitter:title" content="${escapeHtml(route.ogTitle)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
    `<meta name="twitter:description" content="${escapeHtml(route.ogDescription)}" />`
  );

  if (!route.isHome) {
    html = html.replace(
      /\s*<!-- Schema\.org JSON-LD: FAQPage[\s\S]*?<\/script>/,
      ""
    );
    html = html.replace(
      /\s*<!-- Schema\.org JSON-LD: VideoObject[\s\S]*?<\/script>/,
      ""
    );
  }

  if (!route.is404) {
    const schemas = [];
    schemas.push({
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: route.title,
      description: route.description,
      isPartOf: { "@id": `${SITE_URL}/#website` },
    });
    if (!route.isHome) {
      schemas.push({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: route.breadcrumbName, item: canonicalUrl },
        ],
      });
    }
    const schemaTags = schemas
      .map((s, i) => `    <script type="application/ld+json" data-seo-schema="${i === 0 ? "webpage" : "breadcrumb"}">${JSON.stringify(s)}</script>`)
      .join("\n");
    html = html.replace("</head>", `${schemaTags}\n  </head>`);
  }

  html = html.replace(`<div id="root"></div>`, `<div id="root">${route.body}\n    </div>`);

  const outPath = path.join(distDir, route.file);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html, "utf8");
}

console.log(`Prerendered ${ROUTES.length} static SEO routes into ${distDir}`);
