import React, { useState, useRef, useCallback } from "react";
import { ChevronLeft, ChevronRight, Eye, EyeOff } from "lucide-react";
import { trackEvent } from "../../services/analytics";

interface PrivacySliderSectionProps {
  darkMode?: boolean;
}

const DEFAULT_SLIDER_POS = 18; // 18% from left => CrackFlow toolbar & response ~82% visible initially

export function PrivacySliderSection({ darkMode = false }: PrivacySliderSectionProps) {
  // sliderPos represents the left boundary (0% = CrackFlow fully visible, 100% = CrackFlow fully hidden)
  const [sliderPos, setSliderPos] = useState<number>(DEFAULT_SLIDER_POS);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const clampPercent = (value: number) => Math.min(100, Math.max(0, value));

  const updateFromClientX = useCallback((clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const rawPct = ((clientX - rect.left) / rect.width) * 100;
    setSliderPos(clampPercent(rawPct));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.preventDefault();
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    e.preventDefault();
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
    trackEvent("privacy_slider_interact", {
      interaction: "drag",
      visibility_pct: Math.round(100 - sliderPos),
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 5;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setSliderPos((prev) => clampPercent(prev + step));
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setSliderPos((prev) => clampPercent(prev - step));
    } else if (e.key === "Home") {
      e.preventDefault();
      setSliderPos(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setSliderPos(100);
    }
  };

  const visiblePercent = Math.round(100 - sliderPos);
  const isMostlyHidden = sliderPos >= 85;
  const isMostlyVisible = sliderPos <= 25;

  const textPrimary = darkMode ? "#F4F4F5" : "#171A1F";
  const textSec = darkMode ? "#A1AAB8" : "#59616D";
  const surface = darkMode ? "#1B1F26" : "#FFFFFF";
  const surfaceAlt = darkMode ? "#232830" : "#F4F4F0";
  const border = darkMode ? "#2E333C" : "#E5E7EB";
  const goldAccent = darkMode ? "#F5C518" : "#8A6500";

  return (
    <section
      id="privacy-control"
      className="py-20 px-5 md:px-10 max-w-[1380px] mx-auto"
      style={{ fontFamily: "Manrope, sans-serif" }}
    >
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto mb-10">
        <h2
          className="text-[2.2rem] md:text-[2.75rem] font-extrabold leading-tight mb-3"
          style={{ color: textPrimary }}
        >
          Your Privacy.{" "}
          <span style={{ color: goldAccent }}>Your Control.</span>
        </h2>
        <p className="text-base leading-relaxed" style={{ color: textSec }}>
          Move the slider to see how CrackFlow disappears from your interview workspace whenever you need privacy.
        </p>
      </div>

      {/* Interactive Single Interview Visual */}
      <div className="max-w-[1024px] mx-auto">
        {/* Labels outside the interview frame */}
        <div className="flex items-center justify-between gap-3 mb-3 px-1">
          <button
            type="button"
            onClick={() => {
              setSliderPos(100);
              trackEvent("privacy_slider_interact", { interaction: "button_hide", visibility_pct: 0 });
            }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer"
            style={{
              background: isMostlyHidden ? "#20252B" : surface,
              color: isMostlyHidden ? "#F5C518" : textSec,
              border: `1px solid ${isMostlyHidden ? "#20252B" : border}`,
            }}
          >
            <EyeOff size={13} />
            <span>CrackFlow Hidden</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSliderPos(0);
              trackEvent("privacy_slider_interact", { interaction: "button_show", visibility_pct: 100 });
            }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer"
            style={{
              background: isMostlyVisible ? "#F5C518" : surface,
              color: isMostlyVisible ? "#171A1F" : textSec,
              border: `1px solid ${isMostlyVisible ? "#F5C518" : border}`,
            }}
          >
            <Eye size={13} />
            <span>CrackFlow Visible</span>
          </button>
        </div>

        {/* Single Overlaid Comparison Viewport */}
        <div
          ref={containerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative w-full select-none touch-none cursor-ew-resize"
          style={{ aspectRatio: "1024 / 582" }}
        >
          {/* Clipped Visual Frame */}
          <div
            className="relative w-full h-full rounded-2xl md:rounded-3xl overflow-hidden"
            style={{
              background: "#20252B",
              border: `1px solid ${darkMode ? "#2E333C" : "#D1D5DB"}`,
              boxShadow: "0 24px 64px rgba(15, 17, 21, 0.16)",
            }}
          >
            {/* Base layer: Clean Google Meet (CrackFlow Hidden) */}
            <img
              src="/assets/images/privacy-slider-hidden.webp"
              srcSet="/assets/images/privacy-slider-hidden-648.webp 648w, /assets/images/privacy-slider-hidden.webp 1024w"
              sizes="(max-width: 768px) calc(100vw - 40px), 1024px"
              alt="Google Meet interview workspace with CrackFlow hidden"
              width={1024}
              height={582}
              loading="lazy"
              decoding="async"
              draggable={false}
              className="block w-full h-full object-cover pointer-events-none select-none"
            />

            {/* Top clipped layer: CrackFlow Visible (AI response panel + toolbar) */}
            <div
              aria-hidden="true"
              className={`absolute inset-0 pointer-events-none ${
                isDragging ? "" : "transition-[clip-path] duration-300 ease-out motion-reduce:transition-none"
              }`}
              style={{
                clipPath: `inset(0 0 0 ${sliderPos}%)`,
              }}
            >
              <img
                src="/assets/images/privacy-slider-visible.webp"
                srcSet="/assets/images/privacy-slider-visible-648.webp 648w, /assets/images/privacy-slider-visible.webp 1024w"
                sizes="(max-width: 768px) calc(100vw - 40px), 1024px"
                alt=""
                width={1024}
                height={582}
                loading="lazy"
                decoding="async"
                draggable={false}
                className="block w-full h-full object-cover pointer-events-none select-none"
              />
            </div>

            {/* Vertical Comparison Divider */}
            <div
              className={`absolute top-0 bottom-0 w-0.5 pointer-events-none ${
                isDragging ? "" : "transition-[left] duration-300 ease-out motion-reduce:transition-none"
              }`}
              style={{
                left: `${sliderPos}%`,
                background: "#F5C518",
                boxShadow: "0 0 14px rgba(0,0,0,0.65)",
              }}
            />
          </div>

          {/* Circular Draggable Handle (outside overflow-hidden so never sliced at 0%/100%) */}
          <div
            role="slider"
            tabIndex={0}
            aria-label="Comparison slider to hide or reveal CrackFlow overlay"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={visiblePercent}
            aria-valuetext={`${visiblePercent}% CrackFlow visible`}
            onKeyDown={handleKeyDown}
            onPointerDown={(e) => {
              e.currentTarget.focus();
            }}
            className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-11 h-11 md:w-12 md:h-12 rounded-full flex items-center justify-center shadow-xl cursor-ew-resize outline-none focus-visible:ring-4 focus-visible:ring-[#F5C518]/70 hover:scale-105 ${
              isDragging
                ? "scale-105"
                : "transition-[left,transform] duration-300 ease-out motion-reduce:transition-none"
            }`}
            style={{
              left: `${sliderPos}%`,
              background: "#20252B",
              border: "2.5px solid #F5C518",
              color: "#F5C518",
              boxShadow: "0 6px 24px rgba(0,0,0,0.45)",
            }}
          >
            <div className="flex items-center justify-center -space-x-1 pointer-events-none">
              <ChevronLeft size={16} strokeWidth={2.75} />
              <ChevronRight size={16} strokeWidth={2.75} />
            </div>
          </div>
        </div>

        {/* Instruction below visual */}
        <div className="mt-4 flex flex-col sm:flex-row items-center justify-center gap-2 text-center">
          <span
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold tracking-wide"
            style={{ background: surfaceAlt, color: textPrimary, border: `1px solid ${border}` }}
          >
            Drag to Reveal / Hide
          </span>
          <span className="text-xs" style={{ color: textSec }}>
            Use arrow keys when focused · Currently {visiblePercent}% CrackFlow visible
          </span>
        </div>
      </div>
    </section>
  );
}
