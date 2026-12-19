export const GA_MEASUREMENT_ID = "G-ENH2EC4X2F";
export const GTM_CONTAINER_ID = "GTM-KKLGZMCV";

type EventParamValue = string | number | boolean | undefined;
export type AnalyticsParams = Record<string, EventParamValue>;

const OPT_OUT_KEY = "crackflow_analytics_opt_out";
const CLIENT_ID_KEY = "crackflow_web_client_id";
const SESSION_ID_KEY = "crackflow_web_session_id";
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "https://api.crackflow.com").replace(/\/$/, "");

let lastTrackedPagePath: string | null = null;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function isAnalyticsConsented(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(OPT_OUT_KEY) !== "1";
  } catch {
    return true;
  }
}

export function setAnalyticsConsent(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (enabled) {
      localStorage.removeItem(OPT_OUT_KEY);
    } else {
      localStorage.setItem(OPT_OUT_KEY, "1");
    }
  } catch {
    // ignore storage failures
  }
}

function getWebClientId(): string {
  try {
    let cid = localStorage.getItem(CLIENT_ID_KEY);
    if (!cid) {
      cid = typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `web_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(CLIENT_ID_KEY, cid);
    }
    return cid;
  } catch {
    return `web_${Date.now()}`;
  }
}

function getWebSessionId(): string {
  try {
    let sid = sessionStorage.getItem(SESSION_ID_KEY);
    if (!sid) {
      sid = String(Math.floor(Date.now() / 1000));
      sessionStorage.setItem(SESSION_ID_KEY, sid);
    }
    return sid;
  } catch {
    return String(Math.floor(Date.now() / 1000));
  }
}

function sanitizeParams(params: AnalyticsParams = {}): Record<string, string | number | boolean> {
  const clean: Record<string, string | number | boolean> = {
    platform: "website",
  };
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== "") {
      clean[key] = typeof val === "string" ? val.slice(0, 120) : val;
    }
  }
  clean.platform = "website";
  return clean;
}

const MIRROR_FUNNEL_EVENTS = new Set([
  "page_view",
  "video_start",
  "checkout_click",
  "download_click",
  "sign_up",
  "purchase",
]);

function mirrorFunnelEventToWorker(eventName: string, clean: Record<string, string | number | boolean>): void {
  if (!MIRROR_FUNNEL_EVENTS.has(eventName) || !API_BASE_URL) return;
  if (typeof navigator === "undefined" || typeof window === "undefined") return;
  // Avoid background requests during unit tests unless explicitly online
  if (window.location.hostname === "localhost" && import.meta.env.MODE === "test") return;

  try {
    const eventId =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID().replace(/-/g, "")
        : `ev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    const payload = JSON.stringify({
      events: [
        {
          event_id: eventId,
          name: eventName,
          client_id: getWebClientId(),
          session_id: getWebSessionId(),
          platform: "website",
          app_version: "web",
          consent: true,
          params: clean,
        },
      ],
    });

    if (typeof fetch === "function") {
      fetch(`${API_BASE_URL}/v1/analytics/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // ignore non-critical analytics mirror errors
  }
}

export function trackEvent(eventName: string, params: AnalyticsParams = {}): void {
  if (typeof window === "undefined" || !isAnalyticsConsented()) return;
  try {
    const clean = sanitizeParams(params);
    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, clean);
    } else if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push({ event: eventName, ...clean });
    }
    mirrorFunnelEventToWorker(eventName, clean);
  } catch {
    // Never break UI flows if analytics is blocked
  }
}

export function trackPageView(pagePath: string, pageTitle?: string): void {
  if (typeof window === "undefined" || !isAnalyticsConsented()) return;
  if (lastTrackedPagePath === pagePath) return;
  lastTrackedPagePath = pagePath;

  try {
    const title = pageTitle || document.title || "CrackFlow";
    const location = `${window.location.origin}${pagePath}`;
    const payload = {
      platform: "website" as const,
      page_path: pagePath,
      page_title: title,
      page_location: location,
    };
    if (typeof window.gtag === "function") {
      window.gtag("event", "page_view", payload);
    }
    if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push({
        event: "virtual_page_view",
        ...payload,
      });
    }
    mirrorFunnelEventToWorker("page_view", payload);
  } catch {
    // Ignore blocked analytics
  }
}

export function resetLastTrackedPagePath(): void {
  lastTrackedPagePath = null;
}

function getSectionContext(el: HTMLElement): string {
  const dialog = el.closest("[role='dialog']");
  if (dialog) return "modal_dialog";
  const nav = el.closest("nav");
  if (nav) return "navbar";
  const footer = el.closest("footer");
  if (footer) return "footer";
  const section = el.closest("section[id], main[id], aside");
  if (section?.id) return section.id;
  if (section?.tagName) return section.tagName.toLowerCase();
  return "page";
}

function getElementLabel(el: HTMLElement): string {
  const aria = el.getAttribute("aria-label") || el.getAttribute("title");
  if (aria && aria.trim()) return aria.trim().slice(0, 80);
  const text = (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
  if (text) return text.slice(0, 80);
  return el.id || el.tagName.toLowerCase();
}

/**
 * Installs a single delegated capture-phase click listener across buttons, links, tabs, and interactive controls
 * so every user click is captured in GA4 (`ui_click`) without needing per-button boilerplate or collecting PII.
 */
export function initGlobalClickTracking(): () => void {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return () => {};
  }

  const handleClick = (e: MouseEvent) => {
    if (!isAnalyticsConsented()) return;
    const rawTarget = e.target;
    if (!(rawTarget instanceof Element)) return;

    const target = rawTarget.closest("button, a, [role='button'], [role='tab']") as HTMLElement | null;
    if (!target) return;

    const tag = target.tagName.toLowerCase();
    const role = target.getAttribute("role");
    const elementType = role === "tab" ? "tab" : tag === "a" ? "link" : "button";
    const label = getElementLabel(target);
    const section = getSectionContext(target);

    let linkTarget: string | undefined;
    if (target instanceof HTMLAnchorElement && target.href) {
      try {
        const parsed = new URL(target.href, window.location.origin);
        linkTarget =
          parsed.origin === window.location.origin
            ? `${parsed.pathname}${parsed.hash}`
            : parsed.hostname;
      } catch {
        // ignore malformed href
      }
    }

    trackEvent("ui_click", {
      element_type: elementType,
      element_label: label,
      section_id: section,
      link_target: linkTarget,
      page_path: `${window.location.pathname}${window.location.search}`,
    });
  };

  document.addEventListener("click", handleClick, { capture: true, passive: true });
  return () => document.removeEventListener("click", handleClick, { capture: true });
}
