import React, { useEffect } from "react";
import { X, Keyboard, Mic, Code2, FileText, Shield, ArrowRight, CheckCircle2 } from "lucide-react";
import { trackEvent } from "../../services/analytics";

export interface DemoItemDetail {
  id: string;
  title: string;
  category: string;
  summary: string;
  sampleQuestion: string;
  sampleAnswer: string[];
  shortcutHint: string;
  steps: string[];
  videoSrc?: string;
  poster?: string;
  captionsSrc?: string;
  duration?: string;
}

export const DEMO_ITEMS: Record<string, DemoItemDetail> = {
  "CrackFlow Live": {
    id: "CrackFlow Live",
    title: "CrackFlow Live — Real-Time Voice & Answer Assist",
    category: "Core Feature Video · 0:37",
    summary:
      "Captures system and microphone audio when activated, transcribes questions in real time, and presents concise talking points in your private overlay.",
    sampleQuestion: "Tell me about a time you resolved a production latency bottleneck.",
    sampleAnswer: [
      "Situation: API p99 latency spiked to 1.8s during peak traffic.",
      "Task & Action: Profiled N+1 DB queries, added composite index & Redis read-through cache.",
      "Result: Cut p99 latency by 72% (under 500ms) with zero downtime.",
    ],
    shortcutHint: "Press Ctrl+Enter to trigger an instant structured response · Ctrl+B to toggle overlay",
    steps: [
      "Launch CrackFlow on Windows and select your active audio output/mic device.",
      "Click Start Session before joining Zoom, Google Meet, or Microsoft Teams.",
      "Press Ctrl+Enter whenever you want concise bullet points grounded in the live transcript.",
    ],
    videoSrc: "/videos/live-voice-assist.mp4",
    poster: "/videos/live-voice-assist-poster.webp",
    captionsSrc: "/videos/live-voice-assist.vtt",
    duration: "0:37",
  },
  "CrackFlow Code": {
    id: "CrackFlow Code",
    title: "CrackFlow Code — Screen Capture, DSA & Coding Assist",
    category: "Technical Feature Video · 1:31",
    summary:
      "Captures visible coding prompts and problem statements on demand, then structures optimal approaches, clean code, and complexity analysis.",
    sampleQuestion: "Given an array of intervals, merge all overlapping intervals in O(n log n).",
    sampleAnswer: [
      "Sort intervals by start time ascending: intervals.sort((a, b) => a[0] - b[0]).",
      "Iterate and compare current[0] <= lastMerged[1] to merge overlapping end bounds.",
      "Complexity: Time O(n log n) for sorting, Space O(n) for the merged result.",
    ],
    shortcutHint: "Press Ctrl+H to capture screen context · Ctrl+Enter to solve · Ctrl+B to hide/show",
    steps: [
      "Open your coding assessment on LeetCode, HackerRank, CodeSignal, or CoderPad.",
      "Trigger Screenshot Capture to analyze the visible problem statement and constraints.",
      "Review the optimal intuition, code walkthrough, and Big-O breakdown cleanly on your overlay.",
    ],
    videoSrc: "/videos/screen-capture-solve.mp4",
    poster: "/videos/screen-capture-solve-poster.webp",
    captionsSrc: "/videos/screen-capture-solve.vtt",
    duration: "1:31",
  },
  "CrackFlow Context": {
    id: "CrackFlow Context",
    title: "CrackFlow Context — Resume & JD Grounding",
    category: "Personalization",
    summary:
      "Uploads your PDF or DOCX resume and target job description so every response reflects your real projects, tools, and career milestones.",
    sampleQuestion: "How have you used TypeScript and distributed caches in your previous role?",
    sampleAnswer: [
      "Draws directly from your uploaded resume projects and tech stack.",
      "Highlights measurable outcomes you actually shipped rather than generic examples.",
      "Aligns terminology with the target Job Description requirements.",
    ],
    shortcutHint: "Upload Resume (.pdf / .docx) once in the Web Dashboard — synced automatically to Desktop",
    steps: [
      "Sign in to the CrackFlow Web Dashboard and open the Resume section.",
      "Upload your latest PDF or DOCX resume and verify the preview.",
      "Launch the Windows desktop app — your context is automatically applied to responses.",
    ],
  },
  "CrackFlow Mock": {
    id: "CrackFlow Mock",
    title: "CrackFlow Mock — Structured Practice Sessions",
    category: "Interview Preparation",
    summary:
      "Practice answering behavioral, DSA, and system design questions in a simulated flow before high-stakes interviews.",
    sampleQuestion: "Design a rate limiter for a multi-region API gateway.",
    sampleAnswer: [
      "Clarify scale: requests/sec, per-user vs per-IP keys, and strict vs sliding window tolerance.",
      "Compare Token Bucket vs Sliding Window Log backed by atomic Redis Lua scripts.",
      "Discuss failure modes: fail-open vs fail-closed and multi-region synchronization trade-offs.",
    ],
    shortcutHint: "Switch response styles between concise bullets, deep dives, or code-first",
    steps: [
      "Choose your target role or technical focus area before starting.",
      "Speak your answer aloud and compare against structured rubric points.",
      "Refine delivery pacing and technical clarity ahead of the real call.",
    ],
  },
  "CrackFlow Control": {
    id: "CrackFlow Control",
    title: "CrackFlow Control — Desktop Settings, Toolbar & Shortcuts",
    category: "Settings & Hotkeys Video · 2:32",
    summary:
      "Configure target company, role, programming language, job description, resume, model, and stealth mode, then control the floating toolbar with global hotkeys.",
    sampleQuestion: "How do I show, hide, or trigger CrackFlow without moving my mouse?",
    sampleAnswer: [
      "Ctrl+Enter triggers an immediate AI answer from the latest conversation context.",
      "Ctrl+B toggles overlay visibility instantaneously.",
      "Configure Audio, Auto Answer, Screenshot Analysis, and Stealth Mode in Interview Setup.",
    ],
    shortcutHint: "Ctrl+Enter (Trigger) · Ctrl+B (Show/Hide) · Ctrl+H (Screenshot) · Gear Icon (Settings)",
    steps: [
      "Open Interview Setup to set Company, Role, Language, Job Description, and Resume context.",
      "Position the compact floating toolbar anywhere on your Windows display.",
      "Control response triggers, screenshot solves, and visibility strictly via keyboard shortcuts.",
    ],
    videoSrc: "/videos/desktop-settings-controls.mp4",
    poster: "/videos/desktop-settings-controls-poster.webp",
    captionsSrc: "/videos/desktop-settings-controls.vtt",
    duration: "2:32",
  },
};

function buildGenericPlatformDetail(name: string, tabLabel: string): DemoItemDetail {
  return {
    id: name,
    title: `${name} — ${tabLabel} Walkthrough`,
    category: tabLabel,
    summary: `How CrackFlow works alongside ${name} on Windows 10/11 while keeping your overlay separate and excluded from screen-share capture.`,
    sampleQuestion:
      tabLabel === "Coding Platforms"
        ? `Solving a live problem on ${name} with complexity and edge-case guidance`
        : `Listening and structuring concise talking points during a ${name} session`,
    sampleAnswer: [
      `Runs natively outside ${name}'s browser tab or meeting window.`,
      "Captures system audio only during active sessions you initiate.",
      "Delivers concise, readable hints via Ctrl+Enter and hides instantly via Ctrl+B.",
    ],
    shortcutHint: "Ctrl+Enter to generate response · Ctrl+B to toggle overlay",
    steps: [
      `Open ${name} normally on your Windows PC.`,
      "Start your CrackFlow session from the native Windows desktop app.",
      "Use keyboard shortcuts for low-latency hints without switching away from your meeting or editor.",
    ],
  };
}

export function getDemoDetail(key: string, tabLabel = "Feature Walkthrough"): DemoItemDetail {
  return DEMO_ITEMS[key] || buildGenericPlatformDetail(key, tabLabel);
}

interface DemoWalkthroughModalProps {
  detail: DemoItemDetail | null;
  onClose: () => void;
  onGetStarted: () => void;
}

export const DemoWalkthroughModal: React.FC<DemoWalkthroughModalProps> = ({
  detail,
  onClose,
  onGetStarted,
}) => {
  useEffect(() => {
    if (!detail) return;
    trackEvent(detail.videoSrc ? "video_start" : "walkthrough_open", {
      video_id: detail.id,
      section: "walkthrough_modal",
    });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [detail, onClose]);

  if (!detail) return null;

  if (detail.videoSrc) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-hidden"
        style={{
          background:
            "radial-gradient(ellipse 72% 68% at 50% 50%, rgba(255, 221, 102, 0.42) 0%, rgba(254, 236, 173, 0.72) 34%, rgba(252, 247, 232, 0.94) 64%, rgba(250, 250, 248, 0.98) 100%)",
          backdropFilter: "blur(20px)",
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-modal-title"
        onClick={onClose}
      >
        <div
          className="relative max-w-5xl w-full"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Ambient warm glow intensifying toward the video frame border */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-6 sm:-inset-10 rounded-[2.5rem] blur-2xl"
            style={{
              background:
                "radial-gradient(ellipse at 50% 50%, rgba(245, 197, 24, 0.42) 35%, rgba(255, 216, 74, 0.24) 68%, rgba(255, 243, 196, 0) 100%)",
            }}
          />

          <div
            className="relative w-full rounded-3xl p-2.5 sm:p-3.5"
            style={{
              background: "linear-gradient(180deg, #FFFDF6 0%, #FFF9E6 100%)",
              border: "1.5px solid rgba(245, 197, 24, 0.65)",
              boxShadow:
                "0 0 28px 2px rgba(245, 197, 24, 0.34), 0 0 72px 14px rgba(255, 216, 74, 0.24), 0 18px 48px rgba(138, 101, 0, 0.14)",
            }}
          >
            <div className="flex items-center justify-between gap-3 px-2 pb-2.5">
              <h3 id="demo-modal-title" className="text-sm sm:text-base font-bold text-[#171A1F] m-0">
                {detail.title}
              </h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close walkthrough preview"
                className="w-8 h-8 rounded-full bg-[#F5C518]/20 hover:bg-[#F5C518] flex items-center justify-center text-[#171A1F] border-0 cursor-pointer transition-colors shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            <div
              className="rounded-2xl overflow-hidden bg-[#121418] aspect-video w-full"
              style={{
                boxShadow: "0 0 0 1px rgba(245, 197, 24, 0.35), 0 8px 28px rgba(138, 101, 0, 0.16)",
              }}
            >
              <video
                key={detail.videoSrc}
                controls
                autoPlay
                playsInline
                preload="auto"
                poster={detail.poster}
                onEnded={() =>
                  trackEvent("video_complete", {
                    video_id: detail.id,
                    section: "walkthrough_modal",
                  })
                }
                className="w-full h-full object-contain"
              >
                <source src={detail.videoSrc} type="video/mp4" />
                {detail.captionsSrc && (
                  <track
                    kind="captions"
                    src={detail.captionsSrc}
                    srcLang="en"
                    label="English captions"
                  />
                )}
              </video>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-modal-title"
      onClick={onClose}
    >
      <div
        className="max-w-2xl w-full bg-[#171A1F] border border-[#2E333C] rounded-3xl p-6 md:p-8 text-[#FAFAF8] shadow-2xl relative max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close walkthrough preview"
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#E5E7EB] border-0 cursor-pointer transition-colors"
        >
          <X size={16} />
        </button>

        <div className="space-y-5">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#F5C518]/15 text-[#F5C518] border border-[#F5C518]/30">
              {detail.category}
            </span>
            <h3 id="demo-modal-title" className="text-xl md:text-2xl font-extrabold mt-3 text-white">
              {detail.title}
            </h3>
            <p className="text-sm text-[#C8CEDD] mt-2 leading-relaxed">{detail.summary}</p>
          </div>

          {detail.videoSrc ? (
            <div className="rounded-2xl overflow-hidden bg-[#0F1115] border border-[#2E333C] space-y-0">
              <div className="aspect-video w-full bg-black">
                <video
                  key={detail.videoSrc}
                  controls
                  autoPlay
                  playsInline
                  preload="auto"
                  poster={detail.poster}
                  className="w-full h-full object-contain"
                >
                  <source src={detail.videoSrc} type="video/mp4" />
                  {detail.captionsSrc && (
                    <track
                      kind="captions"
                      src={detail.captionsSrc}
                      srcLang="en"
                      label="English captions"
                      default
                    />
                  )}
                </video>
              </div>
              <div className="px-4 py-2.5 border-t border-[#2E333C] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9CA3AF]">
                <span className="inline-flex items-center gap-2">
                  <Keyboard size={13} className="text-[#F5C518] shrink-0" />
                  <span>{detail.shortcutHint}</span>
                </span>
                {detail.duration && (
                  <span className="font-mono font-semibold text-[#E5E7EB]">{detail.duration}</span>
                )}
              </div>
            </div>
          ) : (
            /* Interactive Transcript / Preview */
            <div className="rounded-2xl bg-[#0F1115] border border-[#2E333C] p-4 md:p-5 space-y-3">
              <div className="flex items-center justify-between text-xs text-[#9CA3AF] border-b border-[#2E333C] pb-2.5">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#F5C518]">
                  <Mic size={13} /> Sample Transcript &amp; Overlay Preview
                </span>
                <span className="inline-flex items-center gap-1 text-[11px]">
                  <Shield size={12} className="text-emerald-400" /> Screen-share excluded
                </span>
              </div>

              <div className="rounded-xl bg-[#1F242D] px-3.5 py-2.5 text-xs md:text-sm text-[#E5E7EB]">
                <strong className="text-[#F5C518] mr-1.5">Prompt:</strong>
                &ldquo;{detail.sampleQuestion}&rdquo;
              </div>

              <div className="space-y-2 pt-1">
                {detail.sampleAnswer.map((line, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs md:text-sm text-[#D1D5DB]">
                    <CheckCircle2 size={14} className="text-[#F5C518] mt-0.5 shrink-0" />
                    <span>{line}</span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-[#2E333C] flex items-center gap-2 text-[11px] text-[#9CA3AF]">
                <Keyboard size={13} className="text-[#F5C518] shrink-0" />
                <span>{detail.shortcutHint}</span>
              </div>
            </div>
          )}

          {/* Step-by-step Workflow */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-[#9CA3AF] flex items-center gap-1.5">
              <Code2 size={13} className="text-[#F5C518]" />
              <span>How to Use in 3 Steps</span>
            </div>
            <ol className="space-y-2 list-decimal pl-5 text-xs md:text-sm text-[#D1D5DB]">
              {detail.steps.map((step, idx) => (
                <li key={idx} className="leading-relaxed">
                  {step}
                </li>
              ))}
            </ol>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#2E333C]">
            <span className="inline-flex items-center gap-1.5 text-xs text-[#9CA3AF]">
              <FileText size={13} /> Windows 10 &amp; 11 (64-bit) Desktop Client
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onGetStarted();
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-bold text-xs md:text-sm bg-[#F5C518] hover:bg-[#FFD84A] text-[#171A1F] border-0 cursor-pointer transition-colors"
            >
              <span>Get Started Now</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
