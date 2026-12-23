export interface SeoSection {
  heading: string;
  paragraphs?: string[];
  bullets?: Array<{ title: string; body: string }>;
}

export interface SeoComparisonRow {
  feature: string;
  crackflow: string;
  competitor: string;
}

export interface SeoFaq {
  q: string;
  a: string;
}

export interface SeoRelatedLink {
  label: string;
  href: string;
  description: string;
}

export interface SeoPageConfig {
  path: string;
  file: string;
  breadcrumbName: string;
  badge: string;
  title: string;
  seoTitle: string;
  description: string;
  ogTitle: string;
  ogDescription: string;
  primaryKeyword: string;
  targetKeywords: string[];
  subtitle: string;
  lastUpdated: string;
  priority: string;
  changefreq: "weekly" | "monthly";
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  sections: SeoSection[];
  comparison?: {
    competitorName: string;
    rows: SeoComparisonRow[];
    summaryNote: string;
  };
  faqs: SeoFaq[];
  relatedLinks: SeoRelatedLink[];
}

export const SEO_PAGES: SeoPageConfig[] = [
  {
    path: "/features",
    file: "features.html",
    breadcrumbName: "Features",
    badge: "Product Features",
    title: "CrackFlow Features: Live Voice, Coding & Private Overlay",
    seoTitle: "CrackFlow Features | Real-Time AI Interview Assistant for Windows",
    description:
      "Explore CrackFlow features: real-time speech transcription, AI that listens to interview questions and answers live, DSA coding capture (Ctrl+H), resume context grounding, and a private Windows overlay for Zoom, Google Meet, and Microsoft Teams.",
    ogTitle: "CrackFlow Features — Real-Time AI Interview Assistant",
    ogDescription:
      "Live speech-to-text transcription, coding & system design help, resume grounding, and keyboard-first overlay controls for Windows 10 & 11.",
    primaryKeyword: "ai interview assistant",
    targetKeywords: [
      "ai interview assistant",
      "ai that listens to interview questions and answers",
      "real time ai interview assistant",
      "ai interview assistant for microsoft teams",
    ],
    subtitle:
      "Everything built into the native Windows desktop AI interview assistant — designed for low-latency technical, coding, and behavioral conversations.",
    lastUpdated: "December 2026",
    priority: "0.9",
    changefreq: "weekly",
    primaryCtaLabel: "View INR Pricing",
    primaryCtaHref: "/pricing",
    secondaryCtaLabel: "Download for Windows",
    secondaryCtaHref: "/download",
    sections: [
      {
        heading: "1. Real-Time Speech Transcription & Live Answers",
        paragraphs: [
          "CrackFlow is an AI that listens to interview questions and answers inside a private desktop overlay. When you start a session, CrackFlow captures system and microphone audio, transcribes questions in real time via encrypted WebSocket connections, and streams structured talking points into a vertical scroll feed.",
          "Unlike slide-based overlays that jump pages whenever background noise occurs, CrackFlow v2.4.4 keeps your previous answer visible on screen and shows a compact 'No question' status chip when brief filler or ambient noise is detected.",
        ],
        bullets: [
          {
            title: "Continuous vertical Q&A feed",
            body: "Read earlier answers above newer ones smoothly, like a chat log — with smart auto-scroll that respects your reading position.",
          },
          {
            title: "Works with any desktop meeting app",
            body: "Runs alongside Zoom, Google Meet, Microsoft Teams, and Webex without installing browser extensions.",
          },
          {
            title: "One-click regenerate in the header",
            body: "Generate an alternate framing or more concise version of the latest answer behind your authenticated account.",
          },
        ],
      },
      {
        heading: "2. Screen Capture Coding & System Design Assist (Ctrl+H / Ctrl+Enter)",
        paragraphs: [
          "For algorithmic rounds and live code reviews, CrackFlow lets you capture the active problem statement with Ctrl+H and trigger a structured solution with Ctrl+Enter — including approach, clean code blocks, and time/space complexity.",
        ],
        bullets: [
          {
            title: "Clean capture confirmation",
            body: "Shows a clear 'Screenshot captured — Press Ctrl + Enter for answer' prompt instead of cluttered raw OCR text.",
          },
          {
            title: "Copy & quick type utilities",
            body: "Code blocks fit cleanly inside the panel width with accessible Copy and Type controls.",
          },
        ],
      },
      {
        heading: "3. Resume Grounding & Private Windows Overlay",
        paragraphs: [
          "Upload your PDF or DOCX resume and target job description in the web dashboard so AI answers reference your actual projects, stack, and experience.",
        ],
        bullets: [
          {
            title: "Instant visibility control (Ctrl+B)",
            body: "Show or hide the CrackFlow toolbar and response panel immediately with one global shortcut.",
          },
          {
            title: "Adjustable panel opacity",
            body: "Tune overlay transparency from 30% to 100% so your interview window and notes stay easy to read.",
          },
          {
            title: "Signed automatic desktop updates",
            body: "Built-in verified Tauri updater keeps Windows clients up to date without manual re-downloads.",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "Does CrackFlow work as an AI interview assistant for Microsoft Teams, Zoom, and Google Meet?",
        a: "Yes. Because CrackFlow runs as a native Windows desktop application rather than a browser plugin, it works alongside Microsoft Teams, Zoom, Google Meet, and Webex.",
      },
      {
        q: "What happens when there is background noise during an interview?",
        a: "CrackFlow checks whether detected speech is an actual question before creating a response card. Short noise or non-questions display a brief 'No question' status chip without replacing your last answer.",
      },
    ],
    relatedLinks: [
      {
        label: "AI Coding Interview Assistant",
        href: "/ai-coding-interview-assistant",
        description: "See how CrackFlow handles DSA, LeetCode, HackerRank, and complexity analysis.",
      },
      {
        label: "Real-Time Interview Copilot",
        href: "/real-time-interview-copilot",
        description: "How live speech-to-text and low-latency AI responses work together.",
      },
      {
        label: "Download for Windows",
        href: "/download",
        description: "System requirements, installation, and keyboard shortcuts.",
      },
    ],
  },
  {
    path: "/download",
    file: "download.html",
    breadcrumbName: "Download",
    badge: "Windows Desktop App",
    title: "Download CrackFlow for Windows 10 & 11",
    seoTitle: "Download CrackFlow — Windows AI Interview Assistant (v2.4.4)",
    description:
      "Download the native CrackFlow Windows 10/11 (64-bit) desktop AI interview assistant. Get instant real-time speech transcription, coding screenshot assist, resume context grounding, and signed auto-updates.",
    ogTitle: "Download CrackFlow Desktop App for Windows 10/11",
    ogDescription:
      "Native Windows 10 & 11 real-time AI interview copilot with live voice capture, Ctrl+H screen solve, and automatic updates.",
    primaryKeyword: "real time ai interview app",
    targetKeywords: [
      "real time ai interview app",
      "windows ai interview assistant",
      "ai interview assistant download",
      "crackflow setup exe",
    ],
    subtitle:
      "Install the latest signed CrackFlow Desktop release (v2.4.4) for Windows 10 and Windows 11 (64-bit).",
    lastUpdated: "December 2026",
    priority: "0.9",
    changefreq: "weekly",
    primaryCtaLabel: "Open Dashboard & Download",
    primaryCtaHref: "/",
    secondaryCtaLabel: "See Pricing Plans",
    secondaryCtaHref: "/pricing",
    sections: [
      {
        heading: "1. System Requirements",
        bullets: [
          {
            title: "Operating System",
            body: "Windows 10 or Windows 11 (64-bit). macOS support is currently in development.",
          },
          {
            title: "Internet Connection",
            body: "Active broadband or mobile hotspot connection for encrypted real-time speech transcription and AI responses.",
          },
          {
            title: "Account Required",
            body: "Sign in with Google or email on crackflow.com, then link the desktop app via your one-time sign-in bridge.",
          },
        ],
      },
      {
        heading: "2. What's New in CrackFlow Desktop v2.4.4",
        bullets: [
          {
            title: "Vertical Q&A scroll feed",
            body: "Continuous ChatGPT-style vertical scroll layout — no more losing previous answers when a new question arrives.",
          },
          {
            title: "Compact 'No question' noise indicator",
            body: "Background noise no longer triggers empty response slides.",
          },
          {
            title: "Cleaner screenshot capture flow",
            body: "Press Ctrl+H to see a clean 'Screenshot captured — Press Ctrl + Enter for answer' prompt instead of raw OCR text.",
          },
          {
            title: "Tighter code formatting & auto-updates",
            body: "Improved markdown spacing, fixed Copy/Type button alignment, and signed automatic updates for future releases.",
          },
        ],
      },
      {
        heading: "3. Quick Setup Steps",
        bullets: [
          { title: "Step 1 — Sign in on crackflow.com", body: "Create an account and optionally upload your resume in the Dashboard." },
          { title: "Step 2 — Download CrackFlow Setup (.exe)", body: "Use your Dashboard's Getting Started tab to grab the latest installer." },
          { title: "Step 3 — Link & Test Shortcuts", body: "Confirm Ctrl+H (capture), Ctrl+Enter (solve), and Ctrl+B (show/hide) before your session." },
        ],
      },
    ],
    faqs: [
      {
        q: "Do I need to re-download when CrackFlow releases an update?",
        a: "No. Users on v2.4.3 and newer receive verified in-app auto-update prompts automatically. Only older v2.4.2 installs need one manual download to move to the new signing key.",
      },
      {
        q: "Is CrackFlow available on macOS?",
        a: "Currently CrackFlow Desktop is built exclusively for Windows 10 and Windows 11 (64-bit). macOS support is on the roadmap.",
      },
    ],
    relatedLinks: [
      {
        label: "Explore All Features",
        href: "/features",
        description: "Live voice assist, coding mode, resume context, and keyboard controls.",
      },
      {
        label: "How to Use AI in a Real-Time Interview",
        href: "/guides/how-to-use-ai-in-real-time-interview",
        description: "Practical setup tips for clean audio, fast responses, and confident delivery.",
      },
    ],
  },
  {
    path: "/ai-coding-interview-assistant",
    file: "ai-coding-interview-assistant.html",
    breadcrumbName: "AI Coding Interview Assistant",
    badge: "Use Case · Technical Rounds",
    title: "AI Coding Interview Assistant for DSA & Live Platforms",
    seoTitle: "AI Coding Interview Assistant | DSA, LeetCode & Technical Round Helper",
    description:
      "Prepare and structure answers during technical coding interviews with CrackFlow. Capture questions with Ctrl+H, press Ctrl+Enter for clean code, approach explanations, and Big-O time/space complexity.",
    ogTitle: "AI Coding Interview Assistant — CrackFlow Code Mode",
    ogDescription:
      "Fast approach outlines, syntax-highlighted code, and complexity analysis for technical interviews on Windows.",
    primaryKeyword: "ai coding interview assistant",
    targetKeywords: [
      "ai coding interview assistant",
      "ai coding interview tool",
      "technical interview ai assistant",
      "interview coder ai assistant for technical interviews",
    ],
    subtitle:
      "Structured approaches, readable syntax-highlighted code, and Big-O complexity analysis for software engineering and DSA rounds.",
    lastUpdated: "December 2026",
    priority: "0.9",
    changefreq: "monthly",
    primaryCtaLabel: "See Coding-Ready Plans",
    primaryCtaHref: "/pricing",
    secondaryCtaLabel: "Explore Features",
    secondaryCtaHref: "/features",
    sections: [
      {
        heading: "1. Built for Real Technical Interview Pressure",
        paragraphs: [
          "During coding rounds, candidates often know the core pattern but struggle to structure edge cases, complexity trade-offs, and clean syntax under a ticking clock. CrackFlow acts as a technical interview AI assistant that turns live problem statements into concise, easy-to-scan steps.",
        ],
        bullets: [
          {
            title: "Screen capture to structured solution",
            body: "Capture one or multiple problem segments with Ctrl+H, then press Ctrl+Enter for a clear approach, code snippet, and complexity breakdown.",
          },
          {
            title: "Works across common coding platforms",
            body: "Compatible with desktop workflows using LeetCode, HackerRank, CodeSignal, CoderPad, and IDE screen shares.",
          },
          {
            title: "Time & space complexity included",
            body: "Every coding response clearly highlights Big-O runtime and memory usage so you can explain trade-offs confidently.",
          },
        ],
      },
      {
        heading: "2. Combine Live Voice + Coding Context",
        paragraphs: [
          "Most technical rounds mix verbal follow-ups ('How would you scale this?' or 'What if memory is constrained?') with live coding. CrackFlow handles both voice follow-ups and screen-captured code problems inside the same continuous vertical scroll feed.",
        ],
      },
    ],
    faqs: [
      {
        q: "Does CrackFlow support Java, Python, C++, and JavaScript?",
        a: "Yes. You can specify your preferred language in settings or custom instructions, and code blocks include clean syntax highlighting.",
      },
      {
        q: "How do screenshot solves count against my plan?",
        a: "Each INR pack includes dedicated AI screen solves (234 solves in the 1 Hour pack, 587 in 6 Hours, 1,175 in 24 Hours), while Monthly and Yearly plans offer unlimited fair-use solves.",
      },
    ],
    relatedLinks: [
      {
        label: "Real-Time Interview Copilot",
        href: "/real-time-interview-copilot",
        description: "See how live speech transcription powers verbal follow-up rounds.",
      },
      {
        label: "CrackFlow vs Parakeet AI",
        href: "/compare/crackflow-vs-parakeet-ai",
        description: "Side-by-side comparison of desktop architecture, pricing, and features.",
      },
      {
        label: "Pricing & Packs (INR)",
        href: "/pricing",
        description: "Compare flexible interview hour packs and unlimited subscriptions.",
      },
    ],
  },
  {
    path: "/real-time-interview-copilot",
    file: "real-time-interview-copilot.html",
    breadcrumbName: "Real-Time Interview Copilot",
    badge: "Live Voice AI",
    title: "Real-Time AI Interview Copilot That Listens Live",
    seoTitle: "Real-Time AI Interview Copilot | Live Speech-to-Text Interview Helper",
    description:
      "Looking for an AI program that can listen and give responses in real time for interviews? CrackFlow captures live meeting audio on Windows and delivers concise, resume-grounded talking points in seconds.",
    ogTitle: "Real-Time AI Interview Copilot — CrackFlow Live",
    ogDescription:
      "Low-latency speech recognition + resume-aware AI responses inside a private Windows desktop overlay.",
    primaryKeyword: "real time ai interview copilot",
    targetKeywords: [
      "real time ai interview copilot",
      "best real time ai interview assistant",
      "is there an ai program that can listen and give responses to in real time for interviews",
      "live interview helper",
    ],
    subtitle:
      "How CrackFlow listens to live interview questions, filters out ambient noise, and responds with structured talking points grounded in your resume.",
    lastUpdated: "December 2026",
    priority: "0.9",
    changefreq: "monthly",
    primaryCtaLabel: "Try CrackFlow",
    primaryCtaHref: "/download",
    secondaryCtaLabel: "Compare Plans",
    secondaryCtaHref: "/pricing",
    sections: [
      {
        heading: "1. Is There an AI Program That Listens and Responds Live?",
        paragraphs: [
          "Yes — CrackFlow is a native Windows desktop application specifically built to listen to live interview audio (when you explicitly start a session), transcribe the interviewer's question in real time, and stream structured guidance into a private overlay.",
          "Your voice and screen capture requests travel over encrypted TLS connections. Raw audio is processed transiently for transcription rather than archived long-term.",
        ],
      },
      {
        heading: "2. Why a Native Windows App Beats Browser Extensions",
        bullets: [
          {
            title: "No tab dependency",
            body: "Works whether the interview runs in Zoom Desktop, Microsoft Teams, Google Meet in Chrome, or Webex.",
          },
          {
            title: "Global keyboard shortcuts",
            body: "Control capture (Ctrl+H), solving (Ctrl+Enter), and visibility (Ctrl+B) even when your IDE or meeting window has focus.",
          },
          {
            title: "Noise-resistant vertical feed",
            body: "Keeps your last real Q&A on screen during filler speech and shows a compact 'No question' chip for background noise.",
          },
        ],
      },
    ],
    faqs: [
      {
        q: "Does CrackFlow store my live interview audio?",
        a: "No. Raw audio is streamed transiently for real-time speech-to-text transcription and is not permanently archived.",
      },
      {
        q: "Can I personalize answers with my own resume?",
        a: "Yes. Upload your resume and target job description in your CrackFlow dashboard so responses stay grounded in your real experience.",
      },
    ],
    relatedLinks: [
      {
        label: "How to Use AI in a Real-Time Interview",
        href: "/guides/how-to-use-ai-in-real-time-interview",
        description: "Step-by-step setup guide for audio, shortcuts, and natural delivery.",
      },
      {
        label: "CrackFlow vs Final Round AI",
        href: "/compare/crackflow-vs-final-round-ai",
        description: "Compare pricing model, desktop workflow, and feature focus.",
      },
    ],
  },
  {
    path: "/compare/crackflow-vs-parakeet-ai",
    file: "compare/crackflow-vs-parakeet-ai.html",
    breadcrumbName: "CrackFlow vs Parakeet AI",
    badge: "Comparison",
    title: "CrackFlow vs Parakeet AI (2026 Comparison)",
    seoTitle: "CrackFlow vs Parakeet AI | Pricing, Windows Overlay & Feature Comparison",
    description:
      "Compare CrackFlow vs Parakeet AI side by side: native Windows desktop overlay, real-time voice transcription, coding screenshot assist, transparent INR hour packs starting at ₹199, and privacy architecture.",
    ogTitle: "CrackFlow vs Parakeet AI — Honest Feature & Pricing Comparison",
    ogDescription:
      "See how CrackFlow's pay-as-you-go INR interview packs and native Windows desktop copilot compare with Parakeet AI.",
    primaryKeyword: "parakeet ai alternative",
    targetKeywords: [
      "parakeet ai alternative",
      "which ai interview assistant is best",
      "will parakeet ai be seen during interviewer take screenshot",
      "crackflow vs parakeet ai",
    ],
    subtitle:
      "A transparent, factual comparison for candidates evaluating a real-time Windows AI interview assistant.",
    lastUpdated: "December 2026",
    priority: "0.85",
    changefreq: "monthly",
    primaryCtaLabel: "View CrackFlow INR Pricing",
    primaryCtaHref: "/pricing",
    secondaryCtaLabel: "Explore Features",
    secondaryCtaHref: "/features",
    sections: [
      {
        heading: "1. What Candidates Usually Compare First",
        paragraphs: [
          "Candidates searching for 'which AI interview assistant is best' or checking whether an overlay appears during screen sharing typically care about four things: pricing flexibility (no unwanted recurring charge for one interview), desktop reliability, fast coding help, and clear privacy controls.",
          "CrackFlow offers one-time INR interview hour packs starting at ₹199 alongside Monthly/Yearly unlimited plans, built specifically as a native Windows 10/11 desktop app.",
        ],
      },
      {
        heading: "2. About Screen-Share & Screenshot Visibility",
        paragraphs: [
          "Both Windows desktop copilots use OS-level windowing techniques to keep their overlays separate from standard meeting screen-share buffers. No software tool can promise absolute invisibility across every operating system, proctoring agent, or camera setup — candidates should always verify compatibility with their own setup and comply with interview rules.",
        ],
      },
    ],
    comparison: {
      competitorName: "Parakeet AI",
      rows: [
        { feature: "Pricing Entry Point", crackflow: "Starts at ₹199 (1 Hour pack, 30 days validity)", competitor: "Credit/subscription pricing (USD-based)" },
        { feature: "Local Currency Billing (India)", crackflow: "Transparent INR via Razorpay + UPI/Cards", competitor: "International currency billing" },
        { feature: "Desktop Architecture", crackflow: "Native Windows 10/11 (Tauri v2, lightweight)", competitor: "Web / desktop interview assistant" },
        { feature: "Q&A Feed Layout", crackflow: "Continuous vertical scroll + 'No question' noise chip", competitor: "Live answer interface" },
        { feature: "Coding Screenshot Assist", crackflow: "Ctrl+H capture + Ctrl+Enter solve with complexity", competitor: "Supported" },
        { feature: "Resume Context Grounding", crackflow: "PDF/DOCX upload in web dashboard", competitor: "Supported" },
        { feature: "Signed Auto-Updates", crackflow: "Built-in verified Tauri updater (v2.4.3+)", competitor: "Managed via app/web" },
      ],
      summaryNote:
        "Competitor features and pricing can change over time; verify current details on parakeet-ai.com. CrackFlow details reflect our live v2.4.4 release.",
    },
    faqs: [
      {
        q: "Why do candidates in India often prefer CrackFlow over USD-priced tools?",
        a: "CrackFlow prices plans transparently in INR starting from ₹199 for a 1-hour pack (no mandatory recurring monthly fee if you only have one or two upcoming interviews).",
      },
      {
        q: "Does CrackFlow replace a normal mock interview?",
        a: "No — practicing fundamentals and using CrackFlow responsibly for thought organization and preparation yields the strongest interview outcomes.",
      },
    ],
    relatedLinks: [
      {
        label: "CrackFlow vs Final Round AI",
        href: "/compare/crackflow-vs-final-round-ai",
        description: "Compare CrackFlow against Final Round AI on pricing and workflow.",
      },
      {
        label: "Download CrackFlow for Windows",
        href: "/download",
        description: "Get the lightweight Windows 10/11 desktop app.",
      },
    ],
  },
  {
    path: "/compare/crackflow-vs-final-round-ai",
    file: "compare/crackflow-vs-final-round-ai.html",
    breadcrumbName: "CrackFlow vs Final Round AI",
    badge: "Comparison",
    title: "CrackFlow vs Final Round AI (2026 Comparison)",
    seoTitle: "CrackFlow vs Final Round AI | Best Real-Time Interview Copilot Comparison",
    description:
      "Compare CrackFlow vs Final Round AI: affordable INR interview hour packs (from ₹199) vs monthly subscriptions, lightweight Windows desktop overlay, live speech recognition, and coding screenshot solves.",
    ogTitle: "CrackFlow vs Final Round AI — Features, Pricing & Workflow",
    ogDescription:
      "Side-by-side comparison of CrackFlow and Final Round AI for real-time technical and behavioral interviews.",
    primaryKeyword: "final round ai alternative",
    targetKeywords: [
      "final round ai alternative",
      "which ai interview tool is best",
      "crackflow vs final round ai",
      "best real time ai interview assistant",
    ],
    subtitle:
      "Comparing flexible INR pay-per-hour packs and a lightweight Windows copilot against higher-cost subscription platforms.",
    lastUpdated: "December 2026",
    priority: "0.85",
    changefreq: "monthly",
    primaryCtaLabel: "See CrackFlow Pricing",
    primaryCtaHref: "/pricing",
    secondaryCtaLabel: "Explore Features",
    secondaryCtaHref: "/features",
    sections: [
      {
        heading: "1. Flexible Packs vs Heavy Monthly Subscriptions",
        paragraphs: [
          "Many job seekers only have 2 to 6 hours of live interviews spread over a few weeks. Paying a steep recurring monthly fee can feel wasteful when you only need focused coverage.",
          "CrackFlow offers one-time packs (1 Hour ₹199, 6 Hours ₹499, 24 Hours ₹999) valid for 30 to 180 days, plus optional Unlimited Monthly (₹999/mo) and Yearly (₹4,999/yr) plans for active job hunts.",
        ],
      },
    ],
    comparison: {
      competitorName: "Final Round AI",
      rows: [
        { feature: "Pay-As-You-Go Hour Packs", crackflow: "Yes — ₹199 (1h), ₹499 (6h), ₹999 (24h)", competitor: "Primarily subscription plans (USD)" },
        { feature: "Unlimited Monthly Option", crackflow: "₹999/month (fair use applies)", competitor: "Higher-tier USD monthly pricing" },
        { feature: "Desktop Overlay", crackflow: "Lightweight native Windows 10/11 app", competitor: "Web / desktop suite" },
        { feature: "Live Noise Handling", crackflow: "Compact 'No question' chip + vertical scroll", competitor: "Standard live transcript view" },
        { feature: "Coding Screenshot Capture", crackflow: "Ctrl+H capture + Ctrl+Enter solution", competitor: "Supported" },
      ],
      summaryNote:
        "Competitor details may change over time; verify current pricing directly on finalroundai.com. CrackFlow details reflect our live v2.4.4 release.",
    },
    faqs: [
      {
        q: "Can I start with a 1-hour pack before choosing a monthly plan?",
        a: "Yes. CrackFlow's 1 Hour pack (₹199, valid 30 days) lets you test the full live voice and coding workflow without committing to a monthly subscription.",
      },
    ],
    relatedLinks: [
      {
        label: "CrackFlow vs Parakeet AI",
        href: "/compare/crackflow-vs-parakeet-ai",
        description: "See how CrackFlow compares with Parakeet AI.",
      },
      {
        label: "AI Coding Interview Assistant",
        href: "/ai-coding-interview-assistant",
        description: "Explore DSA, debugging, and complexity guidance.",
      },
    ],
  },
  {
    path: "/guides",
    file: "guides.html",
    breadcrumbName: "Guides",
    badge: "Guides & Resources",
    title: "Interview Guides & Real-Time AI Resources",
    seoTitle: "CrackFlow Guides | Technical & Real-Time AI Interview Resources",
    description:
      "Practical guides on preparing for technical interviews, setting up real-time AI interview assistants on Windows, coding interview workflows, and choosing the right interview copilot.",
    ogTitle: "CrackFlow Guides — Real-Time & Technical Interview Prep",
    ogDescription:
      "Step-by-step guides to help you get the most out of technical and behavioral interviews.",
    primaryKeyword: "how to prepare for ai interview",
    targetKeywords: [
      "how to prepare for ai interview",
      "how to use ai in real time interview",
      "ai interview guides",
    ],
    subtitle:
      "Clear, honest guides built around real interview workflows — no fluff, no fabricated claims.",
    lastUpdated: "December 2026",
    priority: "0.8",
    changefreq: "weekly",
    primaryCtaLabel: "Explore Features",
    primaryCtaHref: "/features",
    secondaryCtaLabel: "View Pricing",
    secondaryCtaHref: "/pricing",
    sections: [
      {
        heading: "Featured Guides",
        bullets: [
          {
            title: "How to Use an AI Assistant in Real-Time Interviews",
            body: "Audio setup, keyboard shortcuts, natural pacing, and privacy best practices on Windows.",
          },
          {
            title: "AI Coding Interview Workflow (DSA & System Design)",
            body: "How to combine verbal follow-ups with Ctrl+H screenshot capture and complexity explanations.",
          },
          {
            title: "CrackFlow vs Alternatives",
            body: "Honest comparisons covering Parakeet AI and Final Round AI pricing, architecture, and INR packs.",
          },
        ],
      },
    ],
    faqs: [],
    relatedLinks: [
      {
        label: "How to Use AI in a Real-Time Interview",
        href: "/guides/how-to-use-ai-in-real-time-interview",
        description: "Complete setup & usage checklist for Windows 10/11.",
      },
      {
        label: "AI Coding Interview Assistant",
        href: "/ai-coding-interview-assistant",
        description: "DSA, HackerRank, LeetCode & Big-O complexity guide.",
      },
      {
        label: "CrackFlow vs Parakeet AI",
        href: "/compare/crackflow-vs-parakeet-ai",
        description: "Compare features, overlay architecture, and INR pricing.",
      },
      {
        label: "CrackFlow vs Final Round AI",
        href: "/compare/crackflow-vs-final-round-ai",
        description: "Pay-per-hour packs vs monthly subscriptions.",
      },
    ],
  },
  {
    path: "/guides/how-to-use-ai-in-real-time-interview",
    file: "guides/how-to-use-ai-in-real-time-interview.html",
    breadcrumbName: "How to Use AI in Real-Time Interview",
    badge: "Guide",
    title: "How to Use an AI Assistant in a Real-Time Interview",
    seoTitle: "How to Use AI in a Real-Time Interview | Windows Setup & Best Practices",
    description:
      "Learn how to set up and use a real-time AI interview assistant responsibly on Windows: clean audio routing, resume grounding, keyboard shortcuts (Ctrl+H, Ctrl+Enter, Ctrl+B), and natural answer pacing.",
    ogTitle: "How to Use AI in a Real-Time Interview (Step-by-Step Guide)",
    ogDescription:
      "Practical checklist for setting up live speech transcription, resume context, and shortcuts on Windows 10/11.",
    primaryKeyword: "how to use ai in real time interview",
    targetKeywords: [
      "how to use ai in real time interview",
      "how to use ai assistant during interview",
      "how to prepare for ai interview",
      "ai interview tips",
    ],
    subtitle:
      "A practical setup checklist so your audio, shortcuts, and responses stay smooth during live technical and behavioral rounds.",
    lastUpdated: "December 2026",
    priority: "0.85",
    changefreq: "monthly",
    primaryCtaLabel: "Download CrackFlow (Windows)",
    primaryCtaHref: "/download",
    secondaryCtaLabel: "View Pricing Plans",
    secondaryCtaHref: "/pricing",
    sections: [
      {
        heading: "1. Prepare Before the Call Starts",
        bullets: [
          {
            title: "Upload your resume & job description",
            body: "Add your latest PDF or DOCX resume inside the CrackFlow dashboard so suggested talking points match your real projects.",
          },
          {
            title: "Do a 60-second audio check",
            body: "Play a quick sample question to confirm your microphone and system output levels are clean with minimal room echo.",
          },
          {
            title: "Memorize 3 keyboard shortcuts",
            body: "Ctrl+H (capture screen problem), Ctrl+Enter (solve), and Ctrl+B (toggle overlay visibility).",
          },
        ],
      },
      {
        heading: "2. Speak Naturally — Never Read Word-for-Word",
        paragraphs: [
          "The biggest mistake candidates make with any AI assistant is reading full paragraphs aloud. Use CrackFlow's vertical Q&A feed as concise cue cards: scan the bold approach line, structure your answer in your own words, and reference your real project examples.",
          "With CrackFlow v2.4.4, background chatter or brief acknowledgements ('okay', 'got it') show a subtle 'No question' status chip instead of erasing the answer you are actively referencing.",
        ],
      },
      {
        heading: "3. Respect Platform & Employer Guidelines",
        paragraphs: [
          "Always review the assessment rules and employer policies before any interview. Use CrackFlow ethically for preparation, mock interviews, thought organization, and permitted technical assistance.",
        ],
      },
    ],
    faqs: [
      {
        q: "What should I do if an answer feels too long?",
        a: "Click the Regenerate icon in the CrackFlow response header to generate a fresh, concise version of the answer, or adjust your custom prompt to prefer brief bullet points.",
      },
      {
        q: "What if I want to re-read an earlier question?",
        a: "Simply scroll up inside the continuous vertical Q&A feed (or press Ctrl+Shift+Up). A '↓ Latest' button returns you to the newest question anytime.",
      },
    ],
    relatedLinks: [
      {
        label: "Real-Time Interview Copilot",
        href: "/real-time-interview-copilot",
        description: "Understand how live transcription and AI response streaming work.",
      },
      {
        label: "All CrackFlow Features",
        href: "/features",
        description: "Full tour of voice, coding, context, and overlay controls.",
      },
      {
        label: "Pricing & Plans (INR)",
        href: "/pricing",
        description: "Start with a 1 Hour pack (₹199) or choose an Unlimited plan.",
      },
    ],
  },
];

export const SEO_PAGES_BY_PATH: Record<string, SeoPageConfig> = Object.fromEntries(
  SEO_PAGES.map((p) => [p.path, p])
);
