import { useState, useEffect, lazy, Suspense } from "react";
import { Routes, Route, Link, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext";
import { createAuthExchangeCode } from "../services/api";
import { initGlobalClickTracking, trackEvent, trackPageView } from "../services/analytics";
import { CheckoutSuccess } from "./components/CheckoutSuccess";
import { CheckoutCancel } from "./components/CheckoutCancel";
import { Footer } from "./components/Footer";
import { BrandLogo, BrandMark } from "./components/BrandLogo";
import { DemoWalkthroughModal, getDemoDetail, DemoItemDetail } from "./components/DemoWalkthroughModal";
import { PlatformLogo } from "./components/PlatformLogos";
import { PricingWidget } from "./components/PricingWidget";
import { PlanId } from "../config/plans";
import { useDocumentMeta } from "./seo/useDocumentMeta";

const AuthModal = lazy(() => import("./components/AuthModal").then((m) => ({ default: m.AuthModal })));
const PrivacySliderSection = lazy(() =>
  import("./components/PrivacySliderSection").then((m) => ({ default: m.PrivacySliderSection }))
);
const Dashboard = lazy(() => import("./components/Dashboard"));
const AboutPage = lazy(() => import("./pages/AboutPage").then((m) => ({ default: m.AboutPage })));
const PricingPage = lazy(() => import("./pages/PricingPage").then((m) => ({ default: m.PricingPage })));
const ContactPage = lazy(() => import("./pages/ContactPage").then((m) => ({ default: m.ContactPage })));
const DigitalDeliveryPage = lazy(() => import("./pages/DigitalDeliveryPage").then((m) => ({ default: m.DigitalDeliveryPage })));
const TermsPage = lazy(() => import("./pages/TermsPage").then((m) => ({ default: m.TermsPage })));
const PrivacyPolicyPage = lazy(() => import("./pages/PrivacyPolicyPage").then((m) => ({ default: m.PrivacyPolicyPage })));
const RefundPolicyPage = lazy(() => import("./pages/RefundPolicyPage").then((m) => ({ default: m.RefundPolicyPage })));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage").then((m) => ({ default: m.NotFoundPage })));
const AdminPage = lazy(() => import("./pages/AdminPage").then((m) => ({ default: m.AdminPage })));
const SeoLandingPage = lazy(() => import("./pages/SeoLandingPage").then((m) => ({ default: m.SeoLandingPage })));
import {
  Zap,
  Download,
  Play,
  ChevronDown,
  Check,
  Shield,
  Keyboard,
  Clock,
  Mic,
  Brain,
  Code2,
  Users,
  Star,
  ArrowRight,
  Monitor,
  Moon,
  Sun,
  Menu,
  X,
  Lock,
  Eye,
  Cpu,
  FileText,
  Headphones,
  MessageSquare,
  LayoutDashboard,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  Copy,
} from "lucide-react";

// ─── Brand tokens ──────────────────────────────────────────────────────────
const GOLD = "#F5C518";
const GOLD_TEXT = "#8A6500";
const DARK = "#20252B";
const TEXT = "#171A1F";
const TEXT_SEC = "#59616D";
const BG = "#FAFAF8";
const BORDER = "#E5E7EB";

interface ThemePalette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textSec: string;
  border: string;
  goldAccent: string;
  badgeText: string;
}

function getPalette(darkMode: boolean): ThemePalette {
  if (darkMode) {
    return {
      bg: "#12151A",
      surface: "#1B1F26",
      surfaceAlt: "#232830",
      text: "#F4F4F5",
      textSec: "#A1AAB8",
      border: "#2E333C",
      goldAccent: GOLD,
      badgeText: GOLD,
    };
  }
  return {
    bg: BG,
    surface: "#FFFFFF",
    surfaceAlt: "#F4F4F0",
    text: TEXT,
    textSec: TEXT_SEC,
    border: BORDER,
    goldAccent: GOLD_TEXT,
    badgeText: "#735500",
  };
}

// ─── Nav links ─────────────────────────────────────────────────────────────
const NAV_LINKS = [
  { label: "Home", href: "#hero" },
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Demos", href: "#demos" },
  { label: "Pricing", href: "#pricing" },
  { label: "Compare", href: "#compare" },
];

// ─── FAQ data ───────────────────────────────────────────────────────────────
const FAQS = [
  {
    q: "What is CrackFlow?",
    a: "CrackFlow is a native desktop AI copilot that listens to your interview conversation in real time and provides concise, context-aware answers — without your interviewer ever knowing it's there.",
  },
  {
    q: "How does CrackFlow work?",
    a: "CrackFlow captures audio from your system, transcribes the conversation, understands the question using AI, and delivers a structured response in your private overlay — all in seconds.",
  },
  {
    q: "Does CrackFlow support coding interviews?",
    a: "Yes. CrackFlow Code mode handles DSA problems, debugging, time/space complexity analysis, and system design questions on platforms like LeetCode, HackerRank, and CodeSignal.",
  },
  {
    q: "Can CrackFlow understand my resume and job description?",
    a: "Yes. CrackFlow Context lets you load your resume, project descriptions, and the job description so responses are grounded in your personal experience.",
  },
  {
    q: "Does CrackFlow work with Zoom and Google Meet?",
    a: "CrackFlow works alongside any video meeting platform that runs on your desktop, including Zoom, Google Meet, Microsoft Teams, and Webex.",
  },
  {
    q: "Does CrackFlow support HackerRank and LeetCode?",
    a: "Yes. CrackFlow can assist during coding assessments on HackerRank, LeetCode, CodeSignal, and CoderPad.",
  },
  {
    q: "How fast does CrackFlow respond?",
    a: "CrackFlow is designed for low-latency assistance during live interviews. Response times depend on your network and question complexity.",
  },
  {
    q: "How does CrackFlow handle interview context?",
    a: "You can preload context documents before your interview. CrackFlow uses this context alongside real-time transcription to generate relevant answers.",
  },
  {
    q: "Is CrackFlow a browser extension?",
    a: "No. CrackFlow is a native desktop application, which allows it to capture system audio and maintain a private overlay separate from your browser or meeting app.",
  },
  {
    q: "Does CrackFlow support different response styles?",
    a: "Yes. You can switch between concise bullet-point responses, detailed explanations, and code-first responses depending on what the question requires.",
  },
  {
    q: "Can I use CrackFlow with a second device?",
    a: "Yes. You can run CrackFlow on a secondary device while your primary device runs the interview — a common setup for added discretion.",
  },
  {
    q: "Does CrackFlow offer mock interviews?",
    a: "Yes. CrackFlow Mock lets you practice with structured AI-driven mock sessions and receive feedback on your answers.",
  },
  {
    q: "How does real-time speech recognition work in CrackFlow?",
    a: "When you start an active interview session, CrackFlow captures system audio (the interviewer's voice) and your microphone over encrypted TLS connections, transcribes speech in real time, and feeds the question into the AI engine without permanently archiving raw audio.",
  },
  {
    q: "Is CrackFlow available for Windows?",
    a: "Yes. CrackFlow currently supports Windows 10 and Windows 11 (64-bit). macOS support is in active development.",
  },
  {
    q: "How much does CrackFlow cost?",
    a: "CrackFlow includes a Free Trial (₹0 for 10 minutes of live assist + 5 AI screen solves, re-claimable every 7 days with no card required), plus one-time INR Interview Hour Packs: ₹499 for 6 hours (90-day validity) and ₹999 for 24 hours (180-day validity), as well as Unlimited Monthly (₹999/month) and Yearly Pass (₹4,999/year) subscriptions.",
  },
  {
    q: "How does CrackFlow protect user privacy?",
    a: "Audio is captured only during sessions you explicitly start, raw audio is not permanently stored after transcription, and the native Windows overlay uses display exclusion flags so it stays separate from screen-sharing tools.",
  },
  {
    q: "How is CrackFlow different from other AI interview assistants?",
    a: "CrackFlow is built as a native desktop app with keyboard-first controls, resume context loading, and a private overlay — designed for the actual interview experience, not just practice.",
  },
  {
    q: "Do CrackFlow interview hours expire?",
    a: "One-time Interview Hour Packs remain valid for 30, 90, or 180 calendar days depending on the pack you choose. Full details are listed on the Pricing page.",
  },
  {
    q: "Does CrackFlow require a credit card to get started?",
    a: "Creating a CrackFlow account and downloading the Windows desktop client does not require a credit card. Payment is only required when you purchase a pack or subscription.",
  },
  {
    q: "Can I cancel my subscription?",
    a: "Yes. You can cancel your recurring Monthly or Yearly subscription at any time from your account dashboard. See our Terms for details.",
  },
  {
    q: "Where can I get support?",
    a: "You can reach the CrackFlow support team via the Contact page or by emailing support@crackflow.com.",
  },
];

// ─── Floating Navbar ────────────────────────────────────────────────────────
interface NavbarProps {
  darkMode: boolean;
  setDarkMode: (v: boolean) => void;
  onOpenAuth: (tab: "login" | "signup") => void;
  onOpenDashboard: () => void;
  onGoHome: () => void;
  view: "landing" | "dashboard";
}

function Navbar({
  darkMode,
  setDarkMode,
  onOpenAuth,
  onOpenDashboard,
  onGoHome,
  view,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [active, setActive] = useState("#hero");
  const { isAuthenticated, user, logout } = useAuth();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (view !== "landing") return;
    const sectionIds = NAV_LINKS.map((l) => l.href);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActive(`#${entry.target.id}`);
          }
        }
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );
    sectionIds.forEach((href) => {
      const el = document.querySelector(href);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [view]);

  const scrollTo = (href: string) => {
    if (view === "dashboard") {
      onGoHome();
      setTimeout(() => {
        const el = document.querySelector(href);
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } else {
      setActive(href);
      setMobileOpen(false);
      const el = document.querySelector(href);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const p = getPalette(darkMode);

  return (
    <nav
      className="fixed top-4 left-1/2 z-50 w-[calc(100%-2rem)] max-w-[1380px]"
      style={{ transform: "translateX(-50%)" }}
      aria-label="Main navigation"
    >
      <div
        className="flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 h-[72px] transition-all duration-300"
        style={{
          background: darkMode ? "rgba(27,31,38,0.96)" : "rgba(255,255,255,0.97)",
          border: `1px solid ${p.border}`,
          borderRadius: 36,
          boxShadow: scrolled
            ? "0 8px 40px rgba(0,0,0,0.18)"
            : "0 2px 16px rgba(0,0,0,0.06)",
          fontFamily: "Manrope, sans-serif",
        }}
      >
        {/* Logo */}
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center shrink-0 bg-transparent border-0 cursor-pointer p-0"
          aria-label="CrackFlow home"
        >
          <BrandLogo
            height={34}
            priority
            className={darkMode ? "bg-white/95 px-2.5 py-1 rounded-xl" : ""}
          />
        </button>

        {/* Desktop nav */}
        <div className="hidden lg:flex items-center gap-0.5 xl:gap-1 min-w-0">
          {NAV_LINKS.map((l) => (
            <button
              type="button"
              key={l.href}
              onClick={() => scrollTo(l.href)}
              className="relative px-2.5 xl:px-3 py-1.5 text-[14px] font-medium transition-colors rounded-full whitespace-nowrap shrink-0 cursor-pointer border-0"
              style={{
                color: active === l.href && view === "landing" ? p.text : p.textSec,
                background: active === l.href && view === "landing" ? `${GOLD}22` : "transparent",
              }}
            >
              {l.label}
              {active === l.href && view === "landing" && (
                <span
                  className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full"
                  style={{ background: GOLD }}
                />
              )}
            </button>
          ))}
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDarkMode(!darkMode)}
            className="hidden lg:flex w-9 h-9 items-center justify-center rounded-full transition-colors cursor-pointer border-0"
            style={{ background: p.surfaceAlt }}
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            aria-pressed={darkMode}
          >
            {darkMode ? <Sun size={15} color={GOLD} /> : <Moon size={15} color={p.textSec} />}
          </button>

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenDashboard}
                className="flex items-center gap-2 px-4 py-2 rounded-full font-semibold text-xs border transition-all duration-200 whitespace-nowrap cursor-pointer"
                style={{
                  background: view === "dashboard" ? `${GOLD}22` : p.surface,
                  borderColor: view === "dashboard" ? GOLD : p.border,
                  color: p.text,
                }}
              >
                <LayoutDashboard size={14} color={p.goldAccent} />
                Dashboard
              </button>
              <button
                type="button"
                onClick={logout}
                className="hidden lg:flex items-center gap-1.5 px-3.5 py-2 rounded-full font-semibold text-xs text-red-700 bg-red-50 hover:bg-red-100 transition-colors whitespace-nowrap cursor-pointer border-0"
              >
                <LogOut size={13} />
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenAuth("login")}
                className="px-3.5 lg:px-4 py-2 text-xs font-semibold rounded-full transition-colors whitespace-nowrap cursor-pointer border-0 bg-transparent"
                style={{ color: p.text }}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth("signup")}
                className="hidden sm:flex items-center gap-2 px-4 lg:px-5 py-2.5 rounded-full font-semibold text-sm transition-all duration-200 hover:brightness-105 active:scale-95 whitespace-nowrap cursor-pointer border-0"
                style={{ background: GOLD, color: TEXT }}
              >
                Get Started
              </button>
            </div>
          )}

          {/* Mobile menu toggle */}
          <button
            type="button"
            className="lg:hidden w-9 h-9 flex items-center justify-center rounded-full cursor-pointer border-0"
            style={{ background: p.surfaceAlt }}
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={17} color={p.text} /> : <Menu size={17} color={p.text} />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          className="lg:hidden mt-2 rounded-3xl p-5 flex flex-col gap-2"
          style={{ background: p.surface, border: `1px solid ${p.border}`, boxShadow: "0 8px 40px rgba(0,0,0,0.18)", fontFamily: "Manrope, sans-serif" }}
        >
          {NAV_LINKS.map((l) => (
            <button
              type="button"
              key={l.href}
              onClick={() => scrollTo(l.href)}
              className="text-left px-4 py-2.5 rounded-xl text-sm font-medium transition-colors border-0 cursor-pointer"
              style={{ color: active === l.href ? p.text : p.textSec, background: active === l.href ? `${GOLD}22` : "transparent" }}
            >
              {l.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setDarkMode(!darkMode)}
            className="text-left px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 border-0 cursor-pointer"
            style={{ color: p.textSec, background: p.surfaceAlt }}
          >
            {darkMode ? <Sun size={15} color={GOLD} /> : <Moon size={15} color={p.textSec} />}
            <span>{darkMode ? "Light Mode" : "Dark Mode"}</span>
          </button>
          <div className="border-t mt-1 pt-3 space-y-2" style={{ borderColor: BORDER }}>
            {isAuthenticated ? (
              <>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenDashboard();
                  }}
                  className="flex items-center justify-center gap-2 w-full py-3 rounded-full font-semibold text-sm border"
                  style={{ borderColor: BORDER, color: TEXT, background: "#fff" }}
                >
                  <LayoutDashboard size={16} color={GOLD} />
                  Go to Dashboard
                </button>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    logout();
                  }}
                  className="flex items-center justify-center gap-2 w-full py-2.5 rounded-full font-semibold text-xs text-red-600 bg-red-50"
                >
                  <LogOut size={14} />
                  Sign Out ({user?.email?.split("@")[0]})
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth("login");
                  }}
                  className="w-full py-2.5 rounded-full font-semibold text-sm border text-center"
                  style={{ borderColor: BORDER, color: TEXT }}
                >
                  Log In
                </button>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth("signup");
                  }}
                  className="flex items-center justify-center gap-2 w-full py-3 rounded-full font-semibold text-sm"
                  style={{ background: GOLD, color: TEXT }}
                >
                  Get Started
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}

// ─── Hero ───────────────────────────────────────────────────────────────────
interface HeroProps {
  onGetStartedClick: () => void;
  darkMode: boolean;
}

function Hero({ onGetStartedClick, darkMode }: HeroProps) {
  const p = getPalette(darkMode);
  return (
    <section
      id="hero"
      className="pt-36 pb-20 px-5 md:px-10 max-w-[1380px] mx-auto overflow-x-clip"
      style={{ fontFamily: "Manrope, sans-serif" }}
    >
      <div className="grid md:grid-cols-2 gap-12 items-center">
        {/* Left */}
        <div className="flex flex-col gap-7">
          <span
            className="inline-flex items-center gap-2 w-fit px-4 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase"
            style={{ background: `${GOLD}22`, color: p.badgeText, border: `1px solid ${GOLD}66` }}
          >
            <Zap size={11} />
            AI Interview Copilot
          </span>

          <h1
            className="text-[2.75rem] sm:text-[3.25rem] md:text-[4rem] font-extrabold leading-[1.1] tracking-tight"
            style={{ color: p.text }}
          >
            Your AI Copilot for{" "}
            <span style={{ color: p.goldAccent }}>Real-Time</span>{" "}
            Interviews
          </h1>

          <p className="text-lg leading-relaxed" style={{ color: p.textSec, maxWidth: 480 }}>
            Listen. Understand. Assist. Get concise, context-aware answers on Windows while you stay focused on the conversation.
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onGetStartedClick}
              className="flex items-center gap-2 px-7 py-3.5 rounded-full font-bold text-sm transition-all duration-200 hover:brightness-105 active:scale-95 shadow-sm border-0 cursor-pointer"
              style={{ background: GOLD, color: TEXT }}
            >
              Get Started Now
            </button>
            <a
              href="#demos"
              className="flex items-center gap-2 px-7 py-3.5 rounded-full font-semibold text-sm border transition-all duration-200 no-underline"
              style={{ color: p.text, borderColor: p.border, background: p.surface }}
              onClick={(e) => {
                e.preventDefault();
                document.querySelector("#demos")?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              <Play size={14} />
              Watch Demo
            </a>
          </div>

          {/* Trust bullets */}
          <div className="flex flex-wrap gap-5">
            {[
              { icon: <Shield size={14} />, label: "Secure & Private" },
              { icon: <Mic size={14} />, label: "Real-Time Assist" },
              { icon: <Keyboard size={14} />, label: "Keyboard Shortcuts" },
            ].map(({ icon, label }) => (
              <span
                key={label}
                className="flex items-center gap-1.5 text-sm font-medium"
                style={{ color: p.textSec }}
              >
                <span style={{ color: p.goldAccent }}>{icon}</span>
                {label}
              </span>
            ))}
          </div>
        </div>

        {/* Right — looping product preview video */}
        <div className="relative flex items-center justify-center">
          {/* Progressive ambient warm halo intensifying toward the video frame border */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-5 sm:-inset-8 rounded-[2.25rem] blur-3xl opacity-85"
            style={{
              background:
                "radial-gradient(ellipse at 50% 50%, rgba(245, 197, 24, 0.34) 0%, rgba(255, 216, 74, 0.2) 52%, rgba(250, 250, 248, 0) 100%)",
            }}
          />

          <div
            className="relative w-full max-w-[620px] rounded-2xl p-2"
            style={{
              background: darkMode ? p.surface : "linear-gradient(180deg, #FFFDF6 0%, #FFF9E6 100%)",
              border: `1.5px solid ${darkMode ? "rgba(245, 197, 24, 0.45)" : "rgba(245, 197, 24, 0.6)"}`,
              boxShadow:
                "0 0 24px 2px rgba(245, 197, 24, 0.28), 0 0 60px 10px rgba(255, 216, 74, 0.18), 0 18px 42px rgba(138, 101, 0, 0.12)",
            }}
          >
            <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-[#121418] group">
              <video
                src="/videos/hero-preview.mp4"
                poster="/videos/hero-preview-poster.webp"
                aria-label="CrackFlow real-time AI interview assistant capturing audio and generating answers live"
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                width={1280}
                height={720}
                className="w-full h-full object-cover block"
              >
                <track
                  kind="captions"
                  src="/videos/hero-preview.vtt"
                  srcLang="en"
                  label="English description"
                />
              </video>

              {/* Clickable full-frame tap target + subtle Watch on YouTube pill (opens YouTube without loading heavy iframe) */}
              <a
                href="https://www.youtube.com/watch?v=Ww79XDNy5AE"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Watch CrackFlow full demo on YouTube (opens in new tab)"
                onClick={() =>
                  trackEvent("ui_click", {
                    element: "hero_video_youtube",
                    video_id: "Ww79XDNy5AE",
                  })
                }
                className="absolute inset-0 z-10 flex items-end justify-end p-2.5 no-underline cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold bg-[#171A1F]/80 hover:bg-[#171A1F] text-white border border-white/15 backdrop-blur-sm shadow-lg transition-all duration-200 group-hover:scale-105">
                  <Play size={11} className="fill-[#F5C518] text-[#F5C518]" />
                  <span>Watch on YouTube</span>
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Platform logos ─────────────────────────────────────────────────────────
function Platforms({ darkMode }: { darkMode: boolean }) {
  const th = getPalette(darkMode);
  const platforms = [
    "Zoom",
    "Google Meet",
    "Microsoft Teams",
    "HackerRank",
    "LeetCode",
    "CodeSignal",
  ];

  return (
    <section
      className="py-10 px-5 md:px-10 max-w-[1380px] mx-auto"
      style={{ fontFamily: "Manrope, sans-serif" }}
    >
      <div
        className="flex flex-col md:flex-row items-center gap-6 px-8 py-6 rounded-2xl"
        style={{ background: th.surface, border: `1px solid ${th.border}` }}
      >
        <p className="text-sm font-semibold shrink-0" style={{ color: th.textSec }}>
          Works seamlessly with
        </p>
        <div className="flex flex-wrap justify-center md:justify-start items-center gap-3.5">
          {platforms.map((name) => (
            <span
              key={name}
              className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-semibold"
              style={{ border: `1px solid ${th.border}`, background: th.bg }}
            >
              <PlatformLogo name={name} size={20} />
              <span style={{ color: th.text }}>{name}</span>
            </span>
          ))}
          <span className="text-sm font-medium" style={{ color: th.textSec }}>+ more</span>
        </div>
      </div>
    </section>
  );
}

// ─── Problem → Solution ─────────────────────────────────────────────────────
function ProblemSolution({ darkMode }: { darkMode: boolean }) {
  const th = getPalette(darkMode);
  const cards = [
    {
      icon: <Headphones size={20} />,
      problem: "Missed the question?",
      solution: "CrackFlow listens to the conversation in real time.",
    },
    {
      icon: <Brain size={20} />,
      problem: "Need context?",
      solution: "CrackFlow understands the question before generating an answer.",
    },
    {
      icon: <Clock size={20} />,
      problem: "Need an answer quickly?",
      solution: "Get concise, structured responses without breaking your flow.",
    },
  ];

  return (
    <section
      className="py-20 px-5 md:px-10 max-w-[1380px] mx-auto"
      style={{ fontFamily: "Manrope, sans-serif" }}
    >
      <div className="text-center mb-12">
        <h2
          className="text-[2.2rem] md:text-[2.75rem] font-extrabold leading-tight"
          style={{ color: th.text }}
        >
          Interviews move fast.{" "}
          <span className="block">Your preparation shouldn&apos;t slow you down.</span>
        </h2>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        {cards.map(({ icon, problem, solution }) => (
          <div
            key={problem}
            className="flex flex-col gap-4 p-7 rounded-2xl transition-transform duration-200 hover:-translate-y-1"
            style={{ background: th.surface, border: `1px solid ${th.border}`, boxShadow: "0 2px 12px rgba(0,0,0,0.04)" }}
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: `${GOLD}22`, color: th.goldAccent }}
            >
              {icon}
            </div>
            <div>
              <h3 className="font-bold text-base mb-1" style={{ color: th.text }}>
                {problem}
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: th.textSec }}>
                {solution}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── How It Works ───────────────────────────────────────────────────────────
function HowItWorks({ darkMode }: { darkMode: boolean }) {
  const th = getPalette(darkMode);
  const steps = [
    { n: "01", title: "Listen", desc: "Captures the interview conversation in real time using system audio." },
    { n: "02", title: "Understand", desc: "Processes the question and identifies intent before generating a response." },
    { n: "03", title: "Assist", desc: "Generates a concise, structured answer tailored to the question type." },
    { n: "04", title: "You Stay in Control", desc: "Trigger assistance on demand with keyboard shortcuts — no mouse required." },
    { n: "05", title: "Private Overlay", desc: "The assistant panel is fully separate from the meeting interface." },
  ];

  return (
    <section
      id="how-it-works"
      className="py-20 px-5 md:px-10 max-w-[1380px] mx-auto"
      style={{ fontFamily: "Manrope, sans-serif" }}
    >
      <div className="text-center mb-14">
        <h2 className="text-[2.2rem] md:text-[2.75rem] font-extrabold mb-3" style={{ color: th.text }}>
          How CrackFlow Works
        </h2>
        <p className="text-base" style={{ color: th.textSec }}>
          Private Windows desktop AI assistance for real-time technical and behavioral interviews.
        </p>
      </div>

      {/* Steps */}
      <div className="grid sm:grid-cols-2 md:grid-cols-5 gap-4">
        {steps.map((s) => (
          <div
            key={s.n}
            className="flex flex-col gap-3 p-5 rounded-2xl transition-transform duration-200 hover:-translate-y-1"
            style={{ background: th.surface, border: `1px solid ${th.border}` }}
          >
            <span className="text-2xl font-extrabold" style={{ color: th.goldAccent }}>
              {s.n}
            </span>
            <h3 className="font-bold text-base" style={{ color: th.text }}>
              {s.title}
            </h3>
            <p className="text-sm leading-relaxed" style={{ color: th.textSec }}>
              {s.desc}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── Core Features ──────────────────────────────────────────────────────────
function Features({
  darkMode,
  onOpenWalkthrough,
}: {
  darkMode: boolean;
  onOpenWalkthrough: (detail: DemoItemDetail) => void;
}) {
  const th = getPalette(darkMode);
  const features = [
    {
      icon: <Mic size={18} />,
      name: "CrackFlow Live",
      desc: "Real-time AI assistance during interviews. Captures live speech and delivers structured answers on demand.",
      poster: "/videos/live-voice-assist-poster.webp",
      duration: "0:37",
      previewAlt: "CrackFlow Live voice transcription and instant answer overlay during a Google Meet call",
    },
    {
      icon: <Code2 size={18} />,
      name: "CrackFlow Code",
      desc: "On-screen capture, coding, debugging, and complexity analysis for technical and DSA interview rounds.",
      poster: "/videos/screen-capture-solve-poster.webp",
      duration: "1:31",
      previewAlt: "CrackFlow Code screenshot capture solving a LeetCode problem with code and Big-O complexity",
    },
    {
      icon: <Keyboard size={18} />,
      name: "CrackFlow Control",
      desc: "Configure role, resume, model, and stealth preferences, and drive everything via global keyboard shortcuts.",
      poster: "/videos/desktop-settings-controls-poster.webp",
      duration: "2:32",
      previewAlt: "CrackFlow Desktop Settings modal and floating shortcut toolbar configuration",
    },
  ];

  return (
    <section
      id="features"
      className="py-20 px-5 md:px-10 max-w-[1380px] mx-auto"
      style={{ fontFamily: "Manrope, sans-serif" }}
    >
      <div className="text-center mb-14">
        <h2
          className="text-[2.2rem] md:text-[2.75rem] font-extrabold mb-3"
          style={{ color: th.text }}
        >
          Powerful Features.{" "}
          <span style={{ color: th.goldAccent }}>Built for Interviews.</span>
        </h2>
        <p className="text-base max-w-xl mx-auto" style={{ color: th.textSec }}>
          Everything you need to stay focused during technical and behavioral interviews.
        </p>
      </div>

      {/* 3-card core feature grid */}
      <div className="grid md:grid-cols-3 gap-5">
        {features.map((f) => (
          <FeatureCard
            key={f.name}
            {...f}
            darkMode={darkMode}
            onOpen={() => onOpenWalkthrough(getDemoDetail(f.name))}
          />
        ))}
      </div>
    </section>
  );
}

function FeatureCard({
  icon,
  name,
  desc,
  darkMode,
  poster,
  duration,
  previewAlt,
  onOpen,
}: {
  icon: React.ReactNode;
  name: string;
  desc: string;
  poster?: string;
  duration?: string;
  previewAlt?: string;
  darkMode: boolean;
  onOpen: () => void;
}) {
  const th = getPalette(darkMode);
  return (
    <div
      className="group flex flex-col gap-5 p-7 rounded-2xl transition-all duration-200 hover:-translate-y-1"
      style={{ background: th.surface, border: `1px solid ${th.border}`, boxShadow: "0 2px 12px rgba(0,0,0,0.04)" }}
    >
      <div className="flex items-start justify-between">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ background: `${GOLD}22`, color: th.goldAccent }}
        >
          {icon}
        </div>
        <button
          type="button"
          onClick={onOpen}
          className="w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer border-0"
          style={{ background: `${GOLD}22`, color: th.goldAccent }}
          aria-label={duration ? `Play ${name} feature video (${duration})` : `Open ${name} walkthrough`}
        >
          <Play size={12} fill="currentColor" />
        </button>
      </div>

      {/* Feature video poster thumbnail or dark brand tile */}
      <button
        type="button"
        onClick={onOpen}
        className={`relative overflow-hidden rounded-xl w-full flex items-center justify-center border-0 cursor-pointer transition-opacity hover:opacity-95 ${
          poster ? "aspect-video" : "h-28"
        }`}
        style={{ background: DARK }}
        aria-label={duration ? `Watch ${name} video (${duration})` : `Preview ${name}`}
      >
        {poster ? (
          <>
            <img
              src={poster}
              alt={previewAlt || `${name} video preview`}
              width={640}
              height={360}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
            <div
              className="absolute inset-0 flex items-center justify-center transition-colors"
              style={{ background: "rgba(15,17,21,0.16)" }}
            >
              <span
                className="w-11 h-11 rounded-full flex items-center justify-center shadow-lg transition-transform duration-200 group-hover:scale-110"
                style={{ background: GOLD, color: "#171A1F" }}
              >
                <Play size={16} fill="#171A1F" className="ml-0.5" />
              </span>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <BrandMark size={24} variant="gold" />
            <span className="text-xs font-bold tracking-wide" style={{ color: GOLD }}>CrackFlow</span>
          </div>
        )}
      </button>

      <div>
        <h3 className="font-bold text-base mb-1" style={{ color: th.text }}>
          {name}
        </h3>
        <p className="text-sm leading-relaxed mb-3" style={{ color: th.textSec }}>
          {desc}
        </p>
        <button
          type="button"
          onClick={onOpen}
          className="text-sm font-semibold flex items-center gap-1 transition-all hover:gap-2 bg-transparent border-0 p-0 cursor-pointer"
          style={{ color: th.goldAccent }}
        >
          See how it works <ArrowRight size={13} />
        </button>
      </div>
    </div>
  );
}

// ─── WOW moment (dark section) ──────────────────────────────────────────────
function WowMoment() {
  return (
    <section
      className="py-24 px-5 md:px-10 relative overflow-hidden"
      style={{ background: DARK, fontFamily: "Manrope, sans-serif" }}
    >
      {/* Glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(ellipse 60% 40% at 50% 100%, ${GOLD}22 0%, transparent 70%)`,
        }}
      />

      <div className="relative max-w-[1380px] mx-auto">
        <div className="text-center mb-14">
          <h2
            className="text-[2.5rem] md:text-[3.5rem] font-extrabold leading-tight mb-4"
            style={{ color: "#FAFAF8" }}
          >
            From question to answer.
            <br />
            <span style={{ color: GOLD }}>In seconds.</span>
          </h2>
        </div>

        {/* Interaction demo */}
        <div className="max-w-2xl mx-auto">
          {/* Interviewer bubble */}
          <div className="flex items-start gap-3 mb-6">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
              style={{ background: "#3A4050", color: "#C8CEDD" }}
            >
              IV
            </div>
            <div
              className="px-5 py-3 rounded-2xl rounded-tl-sm text-sm leading-relaxed"
              style={{ background: "#2A2F3A", color: "#D1D5DB", maxWidth: "80%" }}
            >
              "How does HashMap work internally in Java?"
            </div>
          </div>

          {/* Processing indicator */}
          <div className="flex items-center gap-3 mb-5 ml-12">
            <div className="flex items-center gap-1">
              {[0, 1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="w-1 rounded-full animate-pulse"
                  style={{
                    background: GOLD,
                    height: `${8 + Math.sin(i) * 6}px`,
                    animationDelay: `${i * 100}ms`,
                  }}
                />
              ))}
            </div>
            <span className="text-xs font-medium" style={{ color: `${GOLD}99` }}>
              CrackFlow processing…
            </span>
          </div>

          {/* CrackFlow response */}
          <div
            className="ml-4 rounded-2xl border overflow-hidden"
            style={{ borderColor: `${GOLD}44`, background: "#0F1115" }}
          >
            <div
              className="flex items-center gap-2 px-5 py-3 border-b"
              style={{ borderColor: `${GOLD}22` }}
            >
              <BrandMark size={20} variant="gold" />
              <span className="text-xs font-bold" style={{ color: GOLD }}>CrackFlow AI Response</span>
            </div>
            <div className="px-5 py-4 space-y-2">
              {[
                "Stores key-value pairs in an array of buckets (Node<K,V>[])",
                "hashCode() determines the bucket index via (n-1) & hash",
                "Collisions resolved with linked list; becomes tree at 8+ entries (Java 8+)",
                "Average get() / put() complexity: O(1) · Worst case: O(log n)",
              ].map((line, i) => (
                <div key={i} className="flex items-start gap-2.5">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0" style={{ background: GOLD }} />
                  <p className="text-sm leading-relaxed" style={{ color: "#C8CEDD" }}>{line}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Platform Demos ─────────────────────────────────────────────────────────
function Demos({
  darkMode,
  onOpenWalkthrough,
}: {
  darkMode: boolean;
  onOpenWalkthrough: (detail: DemoItemDetail) => void;
}) {
  const th = getPalette(darkMode);
  const [tab, setTab] = useState(0);
  const [videoTab, setVideoTab] = useState(0);
  const [playingFeatureVideo, setPlayingFeatureVideo] = useState(false);

  const featureVideos = [
    {
      id: "voice",
      badge: "Voice & Live Answers · 0:37",
      tabLabel: "1. Voice & Live Answers",
      title: "Real-Time Voice Capture & Instant Interview Answers",
      desc: "Watch CrackFlow capture interviewer speech during a live call and surface clear, structured bullet points and code snippets inside your private overlay.",
      src: "/videos/live-voice-assist.mp4",
      poster: "/videos/live-voice-assist-poster.webp",
      captionsSrc: "/videos/live-voice-assist.vtt",
      alt: "CrackFlow capturing live interviewer audio on Google Meet and showing structured answer guidance",
    },
    {
      id: "screen",
      badge: "Screen Capture & Coding · 1:31",
      tabLabel: "2. Screen Capture & Coding",
      title: "One-Shortcut Screen Capture for Coding & DSA Rounds",
      desc: "See how CrackFlow captures visible coding challenges on LeetCode or HackerRank and generates clean algorithms with time and space complexity.",
      src: "/videos/screen-capture-solve.mp4",
      poster: "/videos/screen-capture-solve-poster.webp",
      captionsSrc: "/videos/screen-capture-solve.vtt",
      alt: "CrackFlow screenshot capture solving a LeetCode coding challenge with structured code and complexity",
    },
    {
      id: "settings",
      badge: "Settings & Shortcuts · 2:32",
      tabLabel: "3. Settings & Shortcuts",
      title: "Desktop Controls, Interview Setup Settings & Hotkeys",
      desc: "Explore the floating toolbar hotkeys alongside interview configuration for target company, role, programming language, resume context, and stealth controls.",
      src: "/videos/desktop-settings-controls.mp4",
      poster: "/videos/desktop-settings-controls-poster.webp",
      captionsSrc: "/videos/desktop-settings-controls.vtt",
      alt: "CrackFlow Desktop Settings modal and floating shortcut toolbar walkthrough",
    },
  ];
  const activeVideo = featureVideos[videoTab];

  const tabs = [
    {
      label: "Video Interviews",
      items: ["Zoom", "Google Meet", "Microsoft Teams", "Webex"],
    },
    {
      label: "Coding Platforms",
      items: ["HackerRank", "LeetCode", "CodeSignal", "CoderPad"],
    },
    {
      label: "Real-Time Assistance",
      items: ["Behavioral Q&A", "System Design", "DSA Problems", "HR Rounds"],
    },
  ];

  return (
    <section
      id="demos"
      className="py-20 px-5 md:px-10 max-w-[1380px] mx-auto"
      style={{ fontFamily: "Manrope, sans-serif" }}
    >
      <div className="text-center mb-10">
        <h2 className="text-[2.2rem] md:text-[2.75rem] font-extrabold mb-3" style={{ color: th.text }}>
          See CrackFlow in Action
        </h2>
        <p className="text-sm md:text-base max-w-2xl mx-auto" style={{ color: th.textSec }}>
          Watch how CrackFlow works across live voice capture, one-shortcut screen solving, and desktop settings — then select any platform below.
        </p>
      </div>

      {/* 3-Feature Video Switcher (0 bytes video loaded until user clicks Play) */}
      <div className="relative max-w-5xl mx-auto mb-12">
        {/* Progressive ambient warm halo intensifying from outer page edge toward video frame */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-6 sm:-inset-12 rounded-[2.75rem] blur-3xl transition-opacity duration-500 ${
            playingFeatureVideo ? "opacity-100" : "opacity-55"
          }`}
          style={{
            background:
              "radial-gradient(ellipse 64% 62% at 50% 54%, rgba(245, 197, 24, 0.36) 0%, rgba(255, 216, 74, 0.22) 48%, rgba(255, 244, 204, 0.08) 76%, rgba(250, 250, 248, 0) 100%)",
          }}
        />
        <div
          className="relative rounded-3xl p-3 sm:p-4 transition-all duration-500"
          style={{
            background: darkMode ? th.surface : "linear-gradient(180deg, #FFFDF7 0%, #FFF9E6 100%)",
            border: `1.5px solid ${
              darkMode
                ? playingFeatureVideo
                  ? "rgba(245, 197, 24, 0.55)"
                  : th.border
                : playingFeatureVideo
                  ? "rgba(245, 197, 24, 0.72)"
                  : "rgba(245, 197, 24, 0.38)"
            }`,
            boxShadow: playingFeatureVideo
              ? "0 0 28px 2px rgba(245, 197, 24, 0.34), 0 0 76px 14px rgba(255, 216, 74, 0.22), 0 18px 46px rgba(138, 101, 0, 0.14)"
              : "0 0 24px rgba(245, 197, 24, 0.16), 0 12px 34px rgba(138, 101, 0, 0.07)",
          }}
        >
          <div
            className="pb-3 flex flex-wrap items-center justify-center gap-2"
            role="tablist"
            aria-label="Product feature videos"
          >
            {featureVideos.map((fv, idx) => {
              const active = videoTab === idx;
              return (
                <button
                  key={fv.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setVideoTab(idx);
                    setPlayingFeatureVideo(false);
                    trackEvent("demo_video_tab", { tab_id: fv.id, tab_label: fv.tabLabel });
                  }}
                  className="px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer border-0"
                  style={{
                    background: active ? DARK : (darkMode ? th.surfaceAlt : "#F3EFE2"),
                    color: active ? GOLD : th.textSec,
                  }}
                >
                  {fv.tabLabel}
                </button>
              );
            })}
          </div>

          <div
            className="relative aspect-video rounded-2xl overflow-hidden bg-[#121418]"
            style={{
              boxShadow: playingFeatureVideo
                ? "0 0 0 1px rgba(245, 197, 24, 0.38), 0 8px 28px rgba(138, 101, 0, 0.16)"
                : "none",
            }}
          >
            {playingFeatureVideo ? (
              <video
                key={activeVideo.src}
                controls
                autoPlay
                playsInline
                preload="auto"
                poster={activeVideo.poster}
                onEnded={() => trackEvent("video_complete", { video_id: activeVideo.id, section: "demos" })}
                className="w-full h-full object-contain"
              >
                <source src={activeVideo.src} type="video/mp4" />
                <track
                  kind="captions"
                  src={activeVideo.captionsSrc}
                  srcLang="en"
                  label="English captions"
                />
              </video>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPlayingFeatureVideo(true);
                  trackEvent("video_start", { video_id: activeVideo.id, section: "demos" });
                }}
                aria-label={`Play ${activeVideo.title} video`}
                className="group relative w-full h-full border-0 p-0 bg-transparent cursor-pointer block"
              >
                <img
                  src={activeVideo.poster}
                  alt={activeVideo.alt}
                  width={1280}
                  height={720}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
                <div
                  className="absolute inset-0 transition-opacity group-hover:opacity-80"
                  style={{ background: "rgba(15,17,21,0.14)" }}
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div
                    className="w-16 h-16 md:w-20 md:h-20 rounded-full flex items-center justify-center shadow-2xl transition-transform duration-200 group-hover:scale-110"
                    style={{ background: GOLD, color: TEXT }}
                  >
                    <Play size={26} fill={TEXT} className="ml-1" />
                  </div>
                </div>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex justify-center mb-8">
        <div
          className="flex flex-wrap justify-center gap-1 p-1 rounded-full"
          role="tablist"
          aria-label="Demo categories"
          style={{ background: th.surfaceAlt, border: `1px solid ${th.border}` }}
        >
          {tabs.map((t, i) => (
            <button
              type="button"
              role="tab"
              aria-selected={tab === i}
              key={t.label}
              onClick={() => setTab(i)}
              className="px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 border-0 cursor-pointer"
              style={{
                background: tab === i ? GOLD : "transparent",
                color: tab === i ? TEXT : th.textSec,
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Demo cards */}
      <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4">
        {tabs[tab].items.map((item) => (
          <button
            type="button"
            key={item}
            onClick={() => onOpenWalkthrough(getDemoDetail(item, tabs[tab].label))}
            aria-label={`Preview ${item} walkthrough`}
            className="group relative rounded-2xl overflow-hidden cursor-pointer transition-transform duration-200 hover:-translate-y-1 text-left w-full"
            style={{ background: DARK, border: `1px solid #2E333C`, aspectRatio: "16/9" }}
          >
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center transition-transform group-hover:scale-110 duration-200"
                style={{ background: "rgba(255,255,255,0.12)", border: "2px solid rgba(255,255,255,0.24)" }}
              >
                <Play size={18} color="#fff" fill="#fff" />
              </div>
              <div className="flex items-center gap-2">
                <PlatformLogo name={item} size={20} />
                <span className="text-sm font-semibold" style={{ color: "#E5E7EB" }}>
                  {item}
                </span>
              </div>
            </div>
            <div
              className="absolute bottom-3 right-3 px-2 py-1 rounded-md text-[10px] font-bold"
              style={{ background: `${GOLD}28`, color: GOLD }}
            >
              Interactive Preview
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

// ─── Privacy / Security ─────────────────────────────────────────────────────
function Privacy({ darkMode }: { darkMode: boolean }) {
  const th = getPalette(darkMode);
  const features = [
    { icon: <Eye size={16} />, label: "Screen-share privacy", desc: "The overlay uses Windows display exclusion so it stays separate from screen sharing." },
    { icon: <Monitor size={16} />, label: "Click-through interaction", desc: "Stays out of your way between uses." },
    { icon: <Keyboard size={16} />, label: "Keyboard-first controls", desc: "No visible mouse interaction with the assistant." },
    { icon: <Cpu size={16} />, label: "Native Windows architecture", desc: "Runs outside the browser for reliable system audio capture." },
    { icon: <Lock size={16} />, label: "Transient audio & private context", desc: "Audio is captured only during active sessions and is not permanently archived after transcription." },
  ];

  const platforms = ["Zoom", "Google Meet", "Microsoft Teams", "Webex", "HackerRank", "CodeSignal", "CoderPad"];

  return (
    <section
      className="py-20 px-5 md:px-10 max-w-[1380px] mx-auto"
      style={{ fontFamily: "Manrope, sans-serif" }}
    >
      <div
        className="grid md:grid-cols-2 gap-0 rounded-2xl overflow-hidden"
        style={{ border: `1px solid ${th.border}`, boxShadow: "0 2px 16px rgba(0,0,0,0.04)" }}
      >
        {/* Left */}
        <div className="p-8 md:p-12" style={{ background: th.surface }}>
          <h2 className="text-[1.75rem] md:text-[2.25rem] font-extrabold mb-4 leading-tight" style={{ color: th.text }}>
            Built for Privacy.{" "}
            <span className="block" style={{ color: th.goldAccent }}>Designed to stay out of your way.</span>
          </h2>
          <p className="text-base leading-relaxed mb-8" style={{ color: th.textSec }}>
            CrackFlow runs as a native Windows desktop application and maintains a private overlay separate from your
            meeting interface. Your interviewer sees only the meeting — nothing else.
          </p>

          <div className="space-y-4">
            {features.map((f) => (
              <div key={f.label} className="flex items-start gap-3">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                  style={{ background: `${GOLD}22`, color: th.goldAccent }}
                >
                  {f.icon}
                </div>
                <div>
                  <p className="text-sm font-semibold" style={{ color: th.text }}>{f.label}</p>
                  <p className="text-xs" style={{ color: th.textSec }}>{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right — verification */}
        <div
          className="p-8 md:p-12"
          style={{ background: th.bg, borderLeft: `1px solid ${th.border}` }}
        >
          <p className="text-xs font-bold uppercase tracking-widest mb-6" style={{ color: th.textSec }}>
            Platform Verification
          </p>
          <div className="space-y-3">
            {platforms.map((p) => (
              <div
                key={p}
                className="flex items-center justify-between px-4 py-3 rounded-xl"
                style={{ background: th.surface, border: `1px solid ${th.border}` }}
              >
                <span className="text-sm font-medium" style={{ color: th.text }}>{p}</span>
                <div className="flex items-center gap-2">
                  <span
                    className="text-xs font-semibold px-2.5 py-1 rounded-full"
                    style={{ background: "#D1FAE5", color: "#065F46" }}
                  >
                    Verified
                  </span>
                  <span className="text-[11px]" style={{ color: th.textSec }}>Jul 2026</span>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs mt-4" style={{ color: th.textSec }}>
            Last checked: July 15, 2026. Verification status reflects manual testing at that date.
          </p>
        </div>
      </div>
    </section>
  );
}

// ─── Social Proof ───────────────────────────────────────────────────────────
function Testimonials({ darkMode }: { darkMode: boolean }) {
  const th = getPalette(darkMode);
  const testimonials = [
    {
      initials: "AM",
      name: "Arjun M.",
      role: "Software Engineer — placed at a product startup",
      text: "CrackFlow helped me stay calm during a live coding round. I knew the answer but was blanking under pressure — having a structured hint visible made all the difference.",
    },
    {
      initials: "PS",
      name: "Priya S.",
      role: "Backend Developer — cleared 3 rounds in one week",
      text: "The keyboard shortcut workflow is exactly what I needed. I could trigger the assistant without any visible gesture. It felt like having a very smart friend in my ear.",
    },
    {
      initials: "RK",
      name: "Rohan K.",
      role: "Full-stack developer — active job seeker",
      text: "The context loading feature is underrated. I loaded my resume and the JD and every behavioral answer it gave me was actually grounded in my real experience.",
    },
  ];

  return (
    <section
      className="py-20 px-5 md:px-10 max-w-[1380px] mx-auto"
      style={{ fontFamily: "Manrope, sans-serif" }}
    >
      <div className="text-center mb-12">
        <h2 className="text-[2.2rem] md:text-[2.75rem] font-extrabold mb-3" style={{ color: th.text }}>
          Built for candidates who take{" "}
          <br />
          <span style={{ color: th.goldAccent }}>interviews seriously.</span>
        </h2>
        <p className="text-sm" style={{ color: th.textSec }}>
          * Reviews shared by beta users. Individual results may vary.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        {testimonials.map((t) => (
          <div
            key={t.initials}
            className="flex flex-col gap-4 p-7 rounded-2xl"
            style={{ background: th.surface, border: `1px solid ${th.border}`, boxShadow: "0 2px 12px rgba(0,0,0,0.04)" }}
          >
            <div className="flex gap-0.5" role="img" aria-label="5 out of 5 stars">
              {[...Array(5)].map((_, i) => (
                <Star key={i} size={13} fill={GOLD} color={GOLD} />
              ))}
            </div>
            <p className="text-sm leading-relaxed" style={{ color: th.textSec }}>
              &ldquo;{t.text}&rdquo;
            </p>
            <div className="flex items-center gap-3 mt-auto">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold"
                style={{ background: `${GOLD}22`, color: th.badgeText }}
              >
                {t.initials}
              </div>
              <div>
                <p className="text-sm font-semibold" style={{ color: th.text }}>{t.name}</p>
                <p className="text-xs" style={{ color: th.textSec }}>{t.role}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── Pricing Teaser ─────────────────────────────────────────────────────────
interface PricingTeaserProps {
  onSelectPlan: (planId: PlanId) => void;
  loadingPlanId: string | null;
  demoNotice: string | null;
  darkMode: boolean;
}

function PricingTeaser({ onSelectPlan, loadingPlanId, demoNotice, darkMode }: PricingTeaserProps) {
  const th = getPalette(darkMode);

  return (
    <section
      id="pricing"
      className="py-20 px-5 md:px-10 max-w-[1380px] mx-auto"
      style={{ fontFamily: "Manrope, sans-serif" }}
    >
      <div className="text-center mb-10">
        <h2 className="text-[2.2rem] md:text-[2.75rem] font-extrabold mb-3" style={{ color: th.text }}>
          Simple pricing.{" "}
          <span style={{ color: th.goldAccent }}>No surprises.</span>
        </h2>
        <div className="flex flex-wrap justify-center gap-6 mt-4">
          {["No hidden fees", "Clear usage limits", "Transparent INR billing"].map((t) => (
            <span key={t} className="flex items-center gap-1.5 text-sm" style={{ color: th.textSec }}>
              <Check size={13} color={th.goldAccent} strokeWidth={2.5} />
              {t}
            </span>
          ))}
        </div>
      </div>

      {demoNotice && (
        <div className="max-w-2xl mx-auto mb-8 p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-emerald-700 text-xs flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
          <span className="font-bold">{demoNotice}</span>
        </div>
      )}

      <PricingWidget
        onSelectPlan={onSelectPlan}
        loadingPlanId={loadingPlanId}
        darkMode={darkMode}
      />

      {/* Pre-Payment Legal Agreement & Policy Disclosure */}
      <div className="mt-10 pt-6 border-t text-center text-xs max-w-3xl mx-auto space-y-2.5" style={{ borderColor: th.border, color: th.textSec }}>
        <p className="leading-relaxed">
          By completing your purchase, you agree to our{" "}
          <Link to="/terms-and-conditions" className="font-semibold underline" style={{ color: th.text }}>
            Terms &amp; Conditions
          </Link>{" "}
          and acknowledge our{" "}
          <Link to="/privacy-policy" className="font-semibold underline" style={{ color: th.text }}>
            Privacy Policy
          </Link>
          ,{" "}
          <Link to="/refund-policy" className="font-semibold underline" style={{ color: th.text }}>
            Refund &amp; Cancellation Policy
          </Link>
          , and{" "}
          <Link to="/shipping-policy" className="font-semibold underline" style={{ color: th.text }}>
            Digital Delivery Policy
          </Link>
          .
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 text-[11px]" style={{ color: th.textSec }}>
          <Link to="/about" className="hover:underline" style={{ color: th.textSec }}>About CrackFlow</Link>
          <span>•</span>
          <Link to="/pricing" className="hover:underline" style={{ color: th.textSec }}>Full Plan Matrix</Link>
          <span>•</span>
          <Link to="/contact" className="hover:underline" style={{ color: th.textSec }}>Contact Support</Link>
        </div>
      </div>
    </section>
  );
}


// ─── Compare ────────────────────────────────────────────────────────────────
function Compare({ darkMode }: { darkMode: boolean }) {
  const th = getPalette(darkMode);
  const competitors = [
    { name: "Parakeet AI", live: "Yes", code: "Limited", context: "No", mock: "No", price: "USD" },
    { name: "Interview Sidekick", live: "Yes", code: "Yes", context: "Limited", mock: "Yes", price: "USD" },
    { name: "LockedIn AI", live: "Yes", code: "No", context: "No", mock: "No", price: "USD" },
    { name: "Chiku AI", live: "Yes", code: "Limited", context: "No", mock: "No", price: "USD" },
  ];

  const crackflow = { live: "Yes", code: "Yes", context: "Yes", mock: "Yes", price: "INR" };

  return (
    <section
      id="compare"
      className="py-20 px-5 md:px-10 max-w-[1380px] mx-auto"
      style={{ fontFamily: "Manrope, sans-serif" }}
    >
      <div className="text-center mb-12">
        <h2 className="text-[2.2rem] md:text-[2.75rem] font-extrabold mb-3" style={{ color: th.text }}>
          See how CrackFlow compares.
        </h2>
        <p className="text-base" style={{ color: th.textSec }}>
          Compare features, context support, platform coverage, and pricing.
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl" style={{ border: `1px solid ${th.border}` }}>
        <table className="w-full min-w-[640px] text-sm" style={{ borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: th.surfaceAlt, borderBottom: `1px solid ${th.border}` }}>
              <th className="text-left px-5 py-3.5 font-semibold" style={{ color: th.textSec }}>Feature</th>
              <th className="px-5 py-3.5 text-center font-bold" style={{ color: th.text, background: `${GOLD}18` }}>
                <div className="flex items-center justify-center gap-1.5">
                  <BrandMark size={18} variant="app" className="rounded" />
                  CrackFlow
                </div>
              </th>
              {competitors.map((c) => (
                <th key={c.name} className="px-5 py-3.5 text-center font-medium" style={{ color: th.textSec }}>{c.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[
              { key: "live", label: "Real-Time Live Assist" },
              { key: "code", label: "Coding Mode" },
              { key: "context", label: "Context Loading" },
              { key: "mock", label: "Mock Interviews" },
              { key: "price", label: "Pricing Currency" },
            ].map(({ key, label }, ri) => (
              <tr
                key={key}
                style={{
                  borderBottom: `1px solid ${th.border}`,
                  background: ri % 2 === 0 ? th.surface : th.bg,
                }}
              >
                <td className="px-5 py-3.5 font-medium" style={{ color: th.text }}>{label}</td>
                <td className="px-5 py-3.5 text-center font-semibold" style={{ background: `${GOLD}0C`, color: th.text }}>
                  {(crackflow as Record<string, string>)[key]}
                </td>
                {competitors.map((c) => (
                  <td key={c.name} className="px-5 py-3.5 text-center" style={{ color: th.textSec }}>
                    {(c as Record<string, string>)[key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-center mt-4" style={{ color: th.textSec }}>
        Competitor information based on publicly available feature lists. Subject to change. CrackFlow does not make claims about competitor quality.
      </p>

      <div className="text-center mt-8">
        <a
          href="#pricing"
          className="inline-flex items-center gap-2 px-7 py-3 rounded-full font-semibold text-sm border transition-colors no-underline"
          style={{ color: th.text, borderColor: th.border, background: th.surface }}
        >
          Compare all plans <ArrowRight size={14} />
        </a>
      </div>
    </section>
  );
}

// ─── FAQ ────────────────────────────────────────────────────────────────────
function FAQ({ darkMode }: { darkMode: boolean }) {
  const th = getPalette(darkMode);
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section
      id="faq"
      className="py-20 px-5 md:px-10 max-w-[860px] mx-auto"
      style={{ fontFamily: "Manrope, sans-serif" }}
    >
      <div className="text-center mb-12">
        <h2 className="text-[2.2rem] md:text-[2.75rem] font-extrabold" style={{ color: th.text }}>
          Frequently Asked Questions
        </h2>
      </div>

      <div className="space-y-2">
        {FAQS.map((faq, i) => (
          <div
            key={i}
            className="rounded-2xl overflow-hidden"
            style={{ border: `1px solid ${open === i ? GOLD + "66" : th.border}`, background: th.surface }}
          >
            <button
              type="button"
              className="w-full text-left flex items-center justify-between px-6 py-4 gap-4 bg-transparent border-0 cursor-pointer"
              onClick={() => setOpen(open === i ? null : i)}
              aria-expanded={open === i}
            >
              <span className="text-sm font-semibold" style={{ color: th.text }}>
                {faq.q}
              </span>
              <ChevronDown
                size={16}
                color={th.textSec}
                className="shrink-0 transition-transform duration-300"
                style={{ transform: open === i ? "rotate(180deg)" : "rotate(0deg)" }}
              />
            </button>
            {open === i && (
              <div className="px-6 pb-5">
                <p className="text-sm leading-relaxed" style={{ color: th.textSec }}>
                  {faq.a}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── Final CTA ──────────────────────────────────────────────────────────────
interface FinalCTAProps {
  onGetStartedClick: () => void;
}

function FinalCTA({ onGetStartedClick }: FinalCTAProps) {
  return (
    <section
      className="py-28 px-5 md:px-10 relative overflow-hidden"
      style={{ background: DARK, fontFamily: "Manrope, sans-serif" }}
    >
      {/* Corner glows */}
      <div
        className="absolute bottom-0 left-0 w-72 h-72 rounded-full blur-[80px] pointer-events-none"
        style={{ background: `${GOLD}1A`, transform: "translate(-50%, 50%)" }}
      />
      <div
        className="absolute bottom-0 right-0 w-72 h-72 rounded-full blur-[80px] pointer-events-none"
        style={{ background: `${GOLD}1A`, transform: "translate(50%, 50%)" }}
      />

      <div className="relative max-w-[800px] mx-auto text-center">
        <h2
          className="text-[2.5rem] md:text-[3.5rem] font-extrabold leading-tight mb-5"
          style={{ color: "#FAFAF8" }}
        >
          Your Interview.
          <br />
          Your Focus.
          <br />
          <span style={{ color: GOLD }}>Your AI Copilot.</span>
        </h2>
        <p className="text-base mb-10" style={{ color: "#C8CEDD" }}>
          Get real-time assistance without breaking your interview flow.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={onGetStartedClick}
            className="flex items-center gap-2 px-8 py-4 rounded-full font-bold text-sm transition-all duration-200 hover:brightness-105 active:scale-95 cursor-pointer border-0"
            style={{ background: GOLD, color: TEXT }}
          >
            Get Started Now
          </button>
        </div>

        <p className="mt-6 text-xs" style={{ color: "#A1AAB8" }}>
          No credit card required to create an account.
        </p>
      </div>
    </section>
  );
}

interface LandingPageContentProps {
  darkMode: boolean;
  setDarkMode: (v: boolean) => void;
  handleOpenAuth: (tab?: "login" | "signup" | "forgot") => void;
  clearCheckoutParams: () => void;
  setView: (v: "landing" | "dashboard") => void;
  view: "landing" | "dashboard";
  checkoutStatus: "success" | "cancel" | null;
  isAuthenticated: boolean;
  loading: boolean;
  handleSelectPlan: (planId: PlanId) => Promise<void>;
  loadingPlanId: string | null;
  demoNotice: string | null;
}

function LandingPageContent({
  darkMode,
  setDarkMode,
  handleOpenAuth,
  clearCheckoutParams,
  setView,
  view,
  checkoutStatus,
  isAuthenticated,
  loading,
  handleSelectPlan,
  loadingPlanId,
  demoNotice,
}: LandingPageContentProps) {
  useDocumentMeta("/");
  const [activeWalkthrough, setActiveWalkthrough] = useState<DemoItemDetail | null>(null);
  const th = getPalette(darkMode);

  return (
    <div
      className="overflow-x-clip transition-colors duration-200"
      style={{
        fontFamily: "Manrope, sans-serif",
        background: th.bg,
        color: th.text,
        minHeight: "100vh",
        scrollBehavior: "smooth",
      }}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#F5C518] focus:text-[#171A1F] focus:font-bold"
      >
        Skip to main content
      </a>

      {view !== "dashboard" && (
        <Navbar
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          onOpenAuth={handleOpenAuth}
          onOpenDashboard={() => {
            clearCheckoutParams();
            setView("dashboard");
          }}
          onGoHome={() => {
            clearCheckoutParams();
            setView("landing");
          }}
          view={view}
        />
      )}

      {checkoutStatus === "success" ? (
        <CheckoutSuccess
          onGoToDashboard={() => {
            clearCheckoutParams();
            setView("dashboard");
          }}
          onDownloadApp={() => {
            clearCheckoutParams();
            setView("dashboard");
          }}
        />
      ) : checkoutStatus === "cancel" ? (
        <CheckoutCancel
          onBackToPricing={() => {
            clearCheckoutParams();
            setView("landing");
            setTimeout(() => {
              document.querySelector("#pricing")?.scrollIntoView({ behavior: "smooth" });
            }, 100);
          }}
          onGoToDashboard={() => {
            clearCheckoutParams();
            setView("dashboard");
          }}
        />
      ) : view === "dashboard" ? (
        loading ? (
          <div className="min-h-screen bg-[#FAFAF8] flex flex-col items-center justify-center text-neutral-800 gap-3 pt-24 font-['DM_Sans',sans-serif]">
            <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
            <p className="text-sm text-neutral-500 font-medium">Loading your dashboard...</p>
          </div>
        ) : isAuthenticated ? (
          <Suspense
            fallback={
              <div className="min-h-screen bg-[#FAFAF8] flex flex-col items-center justify-center text-neutral-800 gap-3 pt-24 font-['DM_Sans',sans-serif]">
                <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
                <p className="text-sm text-neutral-500 font-medium">Loading your dashboard...</p>
              </div>
            }
          >
            <Dashboard
              onReturnToHome={() => setView("landing")}
              onOpenPricing={() => {
                setView("landing");
                setTimeout(() => {
                  document.querySelector("#pricing")?.scrollIntoView({ behavior: "smooth" });
                }, 100);
              }}
            />
          </Suspense>
        ) : (
          <div className="min-h-screen bg-[#FAFAF8] flex flex-col items-center justify-center text-neutral-800 gap-4 pt-24 px-4 text-center font-['DM_Sans',sans-serif]">
            <div className="mb-2">
              <BrandMark size={56} variant="app" className="rounded-2xl shadow-md" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight">Please log in to view your dashboard</h2>
            <p className="text-sm text-neutral-500 max-w-md">
              Sign in with your CrackFlow account to access your interview workspace, resume context, and desktop application.
            </p>
            <button
              type="button"
              onClick={() => handleOpenAuth("login")}
              className="px-6 py-2.5 rounded-xl font-bold text-sm bg-amber-500 hover:bg-amber-400 text-black cursor-pointer transition-all shadow-lg shadow-amber-500/20"
            >
              Log In to Dashboard
            </button>
          </div>
        )
      ) : (
        <main id="main-content">
          <Hero darkMode={darkMode} onGetStartedClick={() => (isAuthenticated ? setView("dashboard") : handleOpenAuth("signup"))} />
          <Suspense
            fallback={
              <div className="py-20 px-5 md:px-10 max-w-[1024px] mx-auto">
                <div className="w-full rounded-3xl bg-[#20252B]/10" style={{ aspectRatio: "1024 / 582" }} />
              </div>
            }
          >
            <PrivacySliderSection darkMode={darkMode} />
          </Suspense>
          <Platforms darkMode={darkMode} />
          <ProblemSolution darkMode={darkMode} />
          <HowItWorks darkMode={darkMode} />
          <Features darkMode={darkMode} onOpenWalkthrough={setActiveWalkthrough} />
          <WowMoment />
          <Demos darkMode={darkMode} onOpenWalkthrough={setActiveWalkthrough} />
          <Privacy darkMode={darkMode} />
          <Testimonials darkMode={darkMode} />
          <PricingTeaser
            darkMode={darkMode}
            onSelectPlan={handleSelectPlan}
            loadingPlanId={loadingPlanId}
            demoNotice={demoNotice}
          />
          <Compare darkMode={darkMode} />
          <FAQ darkMode={darkMode} />
          <FinalCTA onGetStartedClick={() => (isAuthenticated ? setView("dashboard") : handleOpenAuth("signup"))} />
        </main>
      )}

      {view !== "dashboard" && <Footer darkMode={darkMode} />}

      <DemoWalkthroughModal
        detail={activeWalkthrough}
        onClose={() => setActiveWalkthrough(null)}
        onGetStarted={() => (isAuthenticated ? setView("dashboard") : handleOpenAuth("signup"))}
      />
    </div>
  );
}


// ─── Root Application ────────────────────────────────────────────────────────
export default function App() {
  const location = useLocation();
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return localStorage.getItem("crackflow_theme") === "dark";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    return initGlobalClickTracking();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("crackflow_theme", darkMode ? "dark" : "light");
    } catch {}
  }, [darkMode]);
  const [view, setViewState] = useState<"landing" | "dashboard">(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search);
      if (p.get("view") === "dashboard" || p.get("dashboard") === "1" || window.location.hash.includes("dashboard")) {
        return "dashboard";
      }
    }
    return "landing";
  });

  const setView = (newView: "landing" | "dashboard", replace = false) => {
    setViewState(newView);
    if (typeof window !== "undefined" && window.history) {
      const url = new URL(window.location.href);
      if (newView === "dashboard") {
        url.searchParams.set("view", "dashboard");
      } else {
        url.searchParams.delete("view");
        url.searchParams.delete("dashboard");
      }
      const searchStr = url.searchParams.toString();
      const newUrl = url.pathname + (searchStr ? `?${searchStr}` : "") + url.hash;
      if (replace) {
        window.history.replaceState({ view: newView }, "", newUrl);
      } else {
        window.history.pushState({ view: newView }, "", newUrl);
      }
    }
  };

  // Synchronize view state with browser back/forward buttons (popstate)
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handlePopState = () => {
      const p = new URLSearchParams(window.location.search);
      const isDashboard =
        p.get("view") === "dashboard" ||
        p.get("dashboard") === "1" ||
        window.location.hash.includes("dashboard");
      setViewState(isDashboard ? "dashboard" : "landing");
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<"login" | "signup" | "forgot">("login");
  const [pendingPlanId, setPendingPlanId] = useState<PlanId | null>(null);
  const [loadingPlanId, setLoadingPlanId] = useState<string | null>(null);
  const [demoNotice, setDemoNotice] = useState<string | null>(null);

  const { isAuthenticated, loading, user, selectPlan } = useAuth();

  // Auto-route to Dashboard when ?view=dashboard or ?pricing=1 is present
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleHashAndParams = () => {
      const p = new URLSearchParams(window.location.search);
      const requestedView = p.get("view");
      const hasDashboardParam = requestedView === "dashboard" || p.get("dashboard") === "1";
      const isPricingTarget = window.location.hash === "#pricing" || p.get("pricing") === "1";

      if (hasDashboardParam) {
        setViewState("dashboard");
      }

      if (isPricingTarget) {
        if (isAuthenticated) {
          setViewState("dashboard");
        }
        setTimeout(() => {
          const pricingEl = document.querySelector("#pricing");
          if (pricingEl) {
            pricingEl.scrollIntoView({ behavior: "smooth" });
          }
        }, 250);
      }
    };

    handleHashAndParams();
    window.addEventListener("hashchange", handleHashAndParams);
    return () => window.removeEventListener("hashchange", handleHashAndParams);
  }, [isAuthenticated]);

  // Desktop App Authentication Flow (?desktop_auth=1)
  const [isDesktopAuthFlow, setIsDesktopAuthFlow] = useState(() => {
    if (typeof window === "undefined") return false;
    const params = new URLSearchParams(window.location.search);
    const hasParam = params.get("desktop_auth") === "1";
    if (hasParam) {
      try {
        sessionStorage.setItem("crackflow_desktop_auth", "1");
        const s = params.get("session");
        if (s) sessionStorage.setItem("crackflow_desktop_session", s);
      } catch {}
      return true;
    }
    try {
      return sessionStorage.getItem("crackflow_desktop_auth") === "1";
    } catch {
      return false;
    }
  });

  const closeDesktopAuthModal = () => {
    setIsDesktopAuthFlow(false);
    try {
      sessionStorage.removeItem("crackflow_desktop_auth");
      sessionStorage.removeItem("crackflow_desktop_session");
    } catch {}
    if (typeof window !== "undefined" && window.history.replaceState) {
      const url = new URL(window.location.href);
      url.searchParams.delete("desktop_auth");
      url.searchParams.delete("session");
      const remainingSearch = url.searchParams.toString();
      const newUrl = url.pathname + (remainingSearch ? `?${remainingSearch}` : "");
      window.history.replaceState({}, document.title, newUrl);
    }
    if (isAuthenticated) {
      setView("dashboard");
    }
  };

  const [desktopSessionId] = useState(() => {
    if (typeof window === "undefined") return undefined;
    const urlSession = new URLSearchParams(window.location.search).get("session");
    if (urlSession) return urlSession;
    try {
      return sessionStorage.getItem("crackflow_desktop_session") || undefined;
    } catch {
      return undefined;
    }
  });
  const [desktopExchangeCode, setDesktopExchangeCode] = useState<string | null>(null);
  const [desktopAuthError, setDesktopAuthError] = useState<string | null>(null);
  const [desktopCodeGenerating, setDesktopCodeGenerating] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);

  const generateDesktopCode = async () => {
    setDesktopCodeGenerating(true);
    setDesktopAuthError(null);
    try {
      const res = await createAuthExchangeCode(desktopSessionId);
      if (res.success && res.data?.code) {
        setDesktopExchangeCode(res.data.code);
      } else {
        setDesktopAuthError(res.error || "Failed to generate authorization code.");
      }
    } catch (err: any) {
      setDesktopAuthError(err?.message || "Failed to communicate with authorization server.");
    } finally {
      setDesktopCodeGenerating(false);
    }
  };

  useEffect(() => {
    if (!isDesktopAuthFlow) return;

    if (!isAuthenticated) {
      const modeParam = new URLSearchParams(window.location.search).get("mode");
      setAuthModalTab(modeParam === "signup" ? "signup" : "login");
      setAuthModalOpen(true);
      return;
    }

    generateDesktopCode();
  }, [isDesktopAuthFlow, isAuthenticated, desktopSessionId]);

  const [checkoutStatus, setCheckoutStatus] = useState<"success" | "cancel" | null>(() => {
    if (typeof window === "undefined") return null;
    const params = new URLSearchParams(window.location.search);
    const checkout = params.get("checkout");
    if (checkout === "success") return "success";
    if (checkout === "cancel") return "cancel";
    return null;
  });

  const clearCheckoutParams = () => {
    setCheckoutStatus(null);
    if (typeof window !== "undefined" && window.history.replaceState) {
      const url = new URL(window.location.href);
      url.searchParams.delete("checkout");
      url.searchParams.delete("session_id");
      window.history.replaceState({}, document.title, url.pathname + (url.search ? url.search : ""));
    }
  };

  useEffect(() => {
    const pagePath =
      view === "dashboard" && location.pathname === "/"
        ? "/?view=dashboard"
        : `${location.pathname}${location.search}`;
    trackPageView(pagePath);
  }, [location.pathname, location.search, view]);

  const handleOpenAuth = (tab: "login" | "signup" | "forgot" = "login") => {
    trackEvent("auth_modal_open", { mode: tab });
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  };

  const handleSelectPlan = async (planId: PlanId) => {
    trackEvent("checkout_click", { plan_id: planId, authenticated: isAuthenticated });
    if (!isAuthenticated) {
      setPendingPlanId(planId);
      handleOpenAuth("signup");
    } else {
      setLoadingPlanId(planId);
      setDemoNotice(null);
      try {
        const res = await selectPlan(planId);
        if (!res.success) {
          setDemoNotice(res.error || "Failed to start checkout session.");
        }
      } catch (err: any) {
        setDemoNotice(`Failed to start checkout: ${err?.message || "Unknown error"}`);
      } finally {
        setLoadingPlanId(null);
      }
    }
  };

  const handleAuthSuccess = () => {
    trackEvent(authModalTab === "signup" ? "sign_up" : "login_success", {
      has_pending_plan: Boolean(pendingPlanId),
      method: "web_auth",
    });
    if (pendingPlanId) {
      const planToSelect = pendingPlanId;
      setPendingPlanId(null);
      handleSelectPlan(planToSelect);
    } else {
      setView("dashboard");
    }
  };

  return (
    <>
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#FAFAF8] flex flex-col items-center justify-center text-neutral-800 gap-3 font-['Manrope',sans-serif]">
            <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
            <p className="text-sm text-neutral-500 font-medium">Loading CrackFlow...</p>
          </div>
        }
      >
        <Routes>
          <Route
            path="/"
            element={
              <LandingPageContent
                darkMode={darkMode}
                setDarkMode={setDarkMode}
                handleOpenAuth={handleOpenAuth}
                clearCheckoutParams={clearCheckoutParams}
                setView={setView}
                view={view}
                checkoutStatus={checkoutStatus}
                isAuthenticated={isAuthenticated}
                loading={loading}
                handleSelectPlan={handleSelectPlan}
                loadingPlanId={loadingPlanId}
                demoNotice={demoNotice}
              />
            }
          />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/features" element={<SeoLandingPage path="/features" />} />
          <Route path="/download" element={<SeoLandingPage path="/download" />} />
          <Route path="/ai-coding-interview-assistant" element={<SeoLandingPage path="/ai-coding-interview-assistant" />} />
          <Route path="/real-time-interview-copilot" element={<SeoLandingPage path="/real-time-interview-copilot" />} />
          <Route path="/compare/crackflow-vs-parakeet-ai" element={<SeoLandingPage path="/compare/crackflow-vs-parakeet-ai" />} />
          <Route path="/compare/crackflow-vs-final-round-ai" element={<SeoLandingPage path="/compare/crackflow-vs-final-round-ai" />} />
          <Route path="/guides" element={<SeoLandingPage path="/guides" />} />
          <Route path="/guides/how-to-use-ai-in-real-time-interview" element={<SeoLandingPage path="/guides/how-to-use-ai-in-real-time-interview" />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/shipping-policy" element={<DigitalDeliveryPage />} />
          <Route path="/terms-and-conditions" element={<TermsPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/refund-policy" element={<RefundPolicyPage />} />
          <Route path="/admin" element={<AdminPage onOpenLogin={() => handleOpenAuth("login")} />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>

      {/* Auth Modal Overlay */}
      {authModalOpen && (
        <Suspense fallback={null}>
          <AuthModal
            isOpen={authModalOpen}
            onClose={() => {
              setAuthModalOpen(false);
              setPendingPlanId(null);
              if (isDesktopAuthFlow && !isAuthenticated) {
                closeDesktopAuthModal();
              }
            }}
            initialTab={authModalTab}
            pendingPlanId={pendingPlanId}
            onSuccess={handleAuthSuccess}
          />
        </Suspense>
      )}

      {/* Desktop App Authentication Bridge Dialog */}
      {isDesktopAuthFlow && isAuthenticated && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closeDesktopAuthModal}
        >
          <div
            className="max-w-md w-full bg-[#18181B] border border-amber-500/30 rounded-3xl p-8 text-center text-white shadow-2xl relative overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top-right close button */}
            <button
              onClick={closeDesktopAuthModal}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-400 hover:text-white border-none cursor-pointer transition-colors"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex justify-center mx-auto mb-4">
              <BrandMark size={56} variant="app" className="rounded-2xl shadow-lg" />
            </div>
            <h3 className="text-2xl font-bold mb-2">Connected to CrackFlow</h3>
            <p className="text-sm text-gray-300 mb-4">
              Logged in as <span className="text-amber-400 font-semibold">{user?.email}</span>.
            </p>

            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3.5 text-xs text-emerald-300 text-left mb-5">
              <div className="flex items-center gap-1.5 font-bold text-emerald-400 mb-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Account Linked Successfully</span>
              </div>
              Your desktop session is synchronized. Switch back to your CrackFlow desktop app window on your screen and click <strong>Next</strong>.
            </div>

            {desktopExchangeCode ? (
              <div className="space-y-3">
                <a
                  href={`crackflow://auth?code=${desktopExchangeCode}`}
                  onClick={() => {
                    setTimeout(closeDesktopAuthModal, 500);
                  }}
                  className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 cursor-pointer no-underline transition-all"
                >
                  <span>↗ Bring CrackFlow Desktop to Front</span> <ArrowRight className="w-4 h-4" />
                </a>

                <div className="bg-white/5 border border-white/10 rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
                  <div className="text-left overflow-hidden">
                    <div className="text-[11px] text-gray-400">Single-Use Code:</div>
                    <span className="font-mono text-amber-300 font-bold select-all tracking-wider text-xs">
                      {desktopExchangeCode}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(desktopExchangeCode);
                      setCodeCopied(true);
                      setTimeout(() => setCodeCopied(false), 2000);
                    }}
                    className="px-2.5 py-1.5 bg-white/10 hover:bg-white/15 text-gray-200 rounded-lg text-[11px] font-semibold border-none cursor-pointer flex items-center gap-1 transition-all"
                  >
                    {codeCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={closeDesktopAuthModal}
                  className="text-xs text-gray-400 hover:text-white underline cursor-pointer bg-transparent border-none mt-2"
                >
                  Continue to Web Dashboard
                </button>
              </div>
            ) : desktopAuthError ? (
              <div className="space-y-4">
                <p className="text-sm text-red-400 font-medium">{desktopAuthError}</p>
                <button
                  type="button"
                  onClick={generateDesktopCode}
                  disabled={desktopCodeGenerating}
                  className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black font-bold rounded-xl text-xs cursor-pointer shadow-md transition-all inline-flex items-center gap-1.5 border-none"
                >
                  {desktopCodeGenerating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  <span>{desktopCodeGenerating ? "Connecting..." : "Retry Connection"}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-3 text-sm text-amber-400 py-6">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Authorizing desktop session...</span>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

