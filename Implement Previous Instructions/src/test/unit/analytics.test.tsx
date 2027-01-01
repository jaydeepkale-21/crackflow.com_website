import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  trackEvent,
  trackPageView,
  initGlobalClickTracking,
  resetLastTrackedPagePath,
  setAnalyticsConsent,
} from "../../services/analytics";

describe("Unit: Analytics & Global Click Tracking", () => {
  const originalGtag = window.gtag;
  const originalDataLayer = window.dataLayer;

  beforeEach(() => {
    window.gtag = vi.fn();
    window.dataLayer = [];
    document.body.innerHTML = "";
    resetLastTrackedPagePath();
    setAnalyticsConsent(true);
  });

  afterEach(() => {
    window.gtag = originalGtag;
    window.dataLayer = originalDataLayer;
    document.body.innerHTML = "";
  });

  it("sends sanitized custom events via gtag", () => {
    trackEvent("video_play", {
      video_id: "live-voice-assist",
      section: "demos",
      unused: undefined,
    });

    expect(window.gtag).toHaveBeenCalledWith("event", "video_play", {
      platform: "website",
      video_id: "live-voice-assist",
      section: "demos",
    });
  });

  it("tracks virtual SPA page views once per unique path and respects opt-out", () => {
    trackPageView("/pricing", "Pricing | CrackFlow");
    trackPageView("/pricing", "Pricing | CrackFlow");

    expect(window.gtag).toHaveBeenCalledTimes(1);
    expect(window.gtag).toHaveBeenCalledWith("event", "page_view", {
      platform: "website",
      page_path: "/pricing",
      page_title: "Pricing | CrackFlow",
      page_location: `${window.location.origin}/pricing`,
    });

    setAnalyticsConsent(false);
    trackEvent("ui_click", { element_label: "Blocked" });
    expect(window.gtag).toHaveBeenCalledTimes(1);
  });

  it("sends exactly one page_view per route on initial load and SPA navigation without virtual_page_view", () => {
    trackPageView("/", "CrackFlow");
    trackPageView("/", "CrackFlow");
    trackPageView("/pricing", "Pricing | CrackFlow");
    trackPageView("/pricing", "Pricing | CrackFlow");

    expect(window.gtag).toHaveBeenCalledTimes(2);
    expect(window.gtag).toHaveBeenNthCalledWith(1, "event", "page_view", {
      platform: "website",
      page_path: "/",
      page_title: "CrackFlow",
      page_location: `${window.location.origin}/`,
    });
    expect(window.gtag).toHaveBeenNthCalledWith(2, "event", "page_view", {
      platform: "website",
      page_path: "/pricing",
      page_title: "Pricing | CrackFlow",
      page_location: `${window.location.origin}/pricing`,
    });
    expect(window.dataLayer).toEqual([]);
  });

  it("captures button clicks with section context via delegated listener", () => {
    const cleanup = initGlobalClickTracking();
    document.body.innerHTML = `
      <section id="features">
        <button type="button" aria-label="Watch CrackFlow Live">Play</button>
      </section>
    `;

    const btn = document.querySelector("button")!;
    btn.click();

    expect(window.gtag).toHaveBeenCalledWith(
      "event",
      "ui_click",
      expect.objectContaining({
        element_type: "button",
        element_label: "Watch CrackFlow Live",
        section_id: "features",
      })
    );
    cleanup();
  });
});
