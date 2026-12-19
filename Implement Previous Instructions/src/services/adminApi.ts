import { auth } from "./firebase";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8787").replace(/\/$/, "");

export interface AdminApiResult<T = any> {
  success: boolean;
  status: number;
  data?: T;
  error?: string;
  code?: string;
}

async function callAdminApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<AdminApiResult<T>> {
  const user = auth.currentUser;
  if (!user) {
    return {
      success: false,
      status: 401,
      code: "UNAUTHENTICATED",
      error: "Please sign in with an authorized admin account.",
    };
  }

  try {
    const token = await user.getIdToken(false);
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });

    const text = await res.text().catch(() => "");
    let json: any = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }

    if (!res.ok) {
      return {
        success: false,
        status: res.status,
        code: json?.error || `HTTP_${res.status}`,
        error: json?.message || json?.error || `Request failed (${res.status})`,
      };
    }

    return {
      success: true,
      status: res.status,
      data: json as T,
    };
  } catch (err: any) {
    return {
      success: false,
      status: 0,
      code: "NETWORK_ERROR",
      error: err?.message || "Unable to reach admin backend.",
    };
  }
}

export const adminApi = {
  getOverview: (range: "7d" | "30d" | "90d" = "30d") =>
    callAdminApi<any>(`/v1/admin/overview?range=${range}`),

  listUsers: (params: { q?: string; page?: number; limit?: number; plan?: string; status?: string }) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set("q", params.q);
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    if (params.plan && params.plan !== "all") qs.set("plan", params.plan);
    if (params.status && params.status !== "all") qs.set("status", params.status);
    return callAdminApi<any>(`/v1/admin/users?${qs.toString()}`);
  },

  getUser: (uid: string) => callAdminApi<any>(`/v1/admin/users/${encodeURIComponent(uid)}`),

  patchUser: (uid: string, body: Record<string, unknown>) =>
    callAdminApi<any>(`/v1/admin/users/${encodeURIComponent(uid)}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  listSubscriptions: (params: { status?: string; page?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params.status) qs.set("status", params.status);
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    return callAdminApi<any>(`/v1/admin/subscriptions?${qs.toString()}`);
  },

  listOrders: (params: { status?: string; provider?: string; page?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params.status) qs.set("status", params.status);
    if (params.provider) qs.set("provider", params.provider);
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    return callAdminApi<any>(`/v1/admin/orders?${qs.toString()}`);
  },

  getRevenue: (range: "7d" | "30d" | "90d" = "30d") =>
    callAdminApi<any>(`/v1/admin/revenue?range=${range}`),

  listSessions: (params: { status?: string; page?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params.status) qs.set("status", params.status);
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    return callAdminApi<any>(`/v1/admin/sessions?${qs.toString()}`);
  },

  forceEndSession: (sessionId: string, reason: string) =>
    callAdminApi<any>(`/v1/admin/sessions/${encodeURIComponent(sessionId)}/end`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),

  getAiSttAnalytics: (range: "7d" | "30d" | "90d" = "30d") =>
    callAdminApi<any>(`/v1/admin/analytics/ai-stt?range=${range}`),

  getWebsiteAnalytics: (range: "7d" | "30d" | "90d" = "30d") =>
    callAdminApi<any>(`/v1/admin/analytics/website?range=${range}`),

  getDesktopAnalytics: (params: { range?: "7d" | "30d" | "90d"; version?: string; event?: string }) => {
    const qs = new URLSearchParams();
    if (params.range) qs.set("range", params.range);
    if (params.version && params.version !== "all") qs.set("version", params.version);
    if (params.event && params.event !== "all") qs.set("event", params.event);
    return callAdminApi<any>(`/v1/admin/analytics/desktop?${qs.toString()}`);
  },

  listErrors: (params: { category?: string; page?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params.category) qs.set("category", params.category);
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    return callAdminApi<any>(`/v1/admin/errors?${qs.toString()}`);
  },

  listAuditLogs: (params: { page?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    return callAdminApi<any>(`/v1/admin/audit-logs?${qs.toString()}`);
  },

  getSettings: () => callAdminApi<any>(`/v1/admin/settings`),

  patchSettings: (body: Record<string, unknown>) =>
    callAdminApi<any>(`/v1/admin/settings`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
};

/**
 * Exports an array of flat objects to CSV with RFC-4180 escaping & spreadsheet formula neutralization.
 */
export function exportRecordsToCsv(filename: string, rows: Record<string, unknown>[]): void {
  if (!rows || rows.length === 0 || typeof document === "undefined") return;
  const headers = Array.from(
    rows.reduce((set, row) => {
      Object.keys(row).forEach((k) => set.add(k));
      return set;
    }, new Set<string>())
  );

  const escapeCell = (val: unknown): string => {
    let s = val === null || val === undefined ? "" : typeof val === "object" ? JSON.stringify(val) : String(val);
    // Neutralize leading spreadsheet formula characters
    if (/^[=+\-@]/.test(s)) {
      s = `'${s}`;
    }
    return `"${s.replace(/"/g, '""')}"`;
  };

  const lines = [
    headers.map(escapeCell).join(","),
    ...rows.map((row) => headers.map((h) => escapeCell(row[h])).join(",")),
  ];

  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
