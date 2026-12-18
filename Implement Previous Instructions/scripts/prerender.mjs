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
    <header style="border-bottom:1px solid #E5E7EB;background:#FFFFFF;padding:16px 24px;">
      <div style="max-width:1200px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;">
        <a href="/" style="font-weight:800;font-size:20px;color:#171A1F;text-decoration:none;">CrackFlow</a>
        <nav aria-label="Main navigation" style="display:flex;gap:16px;flex-wrap:wrap;font-size:14px;">
          <a href="/" style="color:#171A1F;text-decoration:none;">Home</a>
          <a href="/pricing" style="color:#171A1F;text-decoration:none;">Pricing</a>
          <a href="/about" style="color:#171A1F;text-decoration:none;">About</a>
          <a href="/contact" style="color:#171A1F;text-decoration:none;">Contact</a>
        </nav>
      </div>
    </header>`;
}

function footerHtml() {
  return `
    <footer style="border-top:1px solid #E5E7EB;background:#FFFFFF;padding:32px 24px;margin-top:48px;font-size:13px;color:#59616D;">
      <div style="max-width:1200px;margin:0 auto;display:flex;flex-wrap:wrap;gap:24px;justify-content:space-between;">
        <div>
          <strong style="color:#171A1F;">CrackFlow</strong> — Native Windows Desktop AI Copilot for Real-Time Interviews.<br/>
          Operator: crackflow.com · Support: <a href="mailto:support@crackflow.com">support@crackflow.com</a>
        </div>
        <nav aria-label="Footer navigation" style="display:flex;gap:16px;flex-wrap:wrap;">
          <a href="/pricing">Pricing</a>
          <a href="/about">About Us</a>
          <a href="/contact">Contact Us</a>
          <a href="/privacy-policy">Privacy Policy</a>
          <a href="/terms-and-conditions">Terms &amp; Conditions</a>
          <a href="/refund-policy">Refund Policy</a>
          <a href="/shipping-policy">Digital Delivery</a>
        </nav>
      </div>
    </footer>`;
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
      <main id="main-content" style="max-width:1100px;margin:0 auto;padding:40px 24px;line-height:1.6;">
        <section>
          <h1>Your AI Copilot for Real-Time Interviews</h1>
          <p>CrackFlow is a native Windows desktop AI interview assistant that captures live interview audio when activated, transcribes questions in real time, and presents concise, resume-grounded answers in a private desktop overlay separate from Zoom, Google Meet, Microsoft Teams, and Webex.</p>
          <p><a href="/pricing">View Pricing &amp; Plans</a> · <a href="/about">Learn How CrackFlow Works</a></p>
        </section>
        <section id="features">
          <h2>Powerful Features Built for Technical and Behavioral Interviews</h2>
          <ul>
            <li><strong>CrackFlow Live:</strong> Real-time speech-to-text transcription and structured answers during live conversations.</li>
            <li><strong>CrackFlow Code:</strong> DSA, debugging, Big-O time and space complexity analysis, and system design guidance for LeetCode, HackerRank, CodeSignal, and CoderPad.</li>
            <li><strong>CrackFlow Context:</strong> Upload your PDF or DOCX resume and reference job descriptions for personalized answers.</li>
            <li><strong>CrackFlow Mock:</strong> Structured AI-driven mock interviews for practice.</li>
            <li><strong>CrackFlow Control:</strong> Keyboard-first shortcuts (Ctrl+Enter to trigger, Ctrl+B to toggle visibility).</li>
          </ul>
        </section>
        <section id="pricing">
          <h2>Transparent INR Pricing Plans</h2>
          <ul>
            <li><strong>1 Hour Pack:</strong> ₹199 one-time (valid 30 days) — 1 hour live interview time, 234 AI screen solves.</li>
            <li><strong>6 Hours Pack (Most Popular):</strong> ₹499 one-time (valid 90 days) — 360 minutes live interview time, 587 AI screen solves.</li>
            <li><strong>24 Hours / Whole Day Pack:</strong> ₹999 one-time (valid 180 days) — 24 hours live interview time, 1,175 AI screen solves.</li>
            <li><strong>Monthly Subscription:</strong> ₹999/month — Unlimited interview usage and AI screen solves (fair use applies).</li>
            <li><strong>Yearly Pass:</strong> ₹4,999/year — Unlimited interview usage for 1 year (fair use applies).</li>
          </ul>
        </section>
        <section id="faq">
          <h2>Frequently Asked Questions</h2>
          <h3>What is CrackFlow?</h3>
          <p>CrackFlow is a native Windows desktop AI copilot that listens to your interview conversation in real time and provides concise, context-aware answers in a private overlay.</p>
          <h3>How does real-time speech recognition work in CrackFlow?</h3>
          <p>When you start an active interview session, CrackFlow captures system and microphone audio over encrypted TLS connections, transcribes speech in real time, and processes the question without permanently archiving raw audio.</p>
          <h3>Does CrackFlow support coding interviews?</h3>
          <p>Yes. CrackFlow Code assists with DSA, debugging, complexity analysis, and system design across LeetCode, HackerRank, CodeSignal, and CoderPad.</p>
          <h3>Is CrackFlow available for Windows?</h3>
          <p>Yes. CrackFlow currently supports Windows 10 and Windows 11 (64-bit). macOS support is in active development.</p>
          <h3>How does CrackFlow protect user privacy?</h3>
          <p>Audio is captured only during sessions you explicitly start, raw audio is not permanently stored after transcription, and the native Windows overlay uses display exclusion flags separate from screen-sharing buffers.</p>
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

  fs.writeFileSync(path.join(distDir, route.file), html, "utf8");
}

console.log(`Prerendered ${ROUTES.length} static SEO routes into ${distDir}`);
