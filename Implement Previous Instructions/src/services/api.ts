import { auth } from "./firebase";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8787").replace(/\/$/, "");

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
}

export interface UserMeData {
  uid: string;
  email: string;
  displayName?: string;
  planTier: string;
  subscriptionStatus: "none" | "active" | "canceled" | "past_due" | "expired";
  hasActiveAccess: boolean;
  expiresAt?: string | null;
  accessType?: "pack" | "subscription" | "none";
  remainingSeconds?: number;
  displayPlan?: string;
  fairUse?: {
    totalSeconds: number;
    usedSeconds: number;
    remainingSeconds: number;
  };
  trialEligible?: boolean;
  trialNextEligibleAt?: string | null;
  trialClaimed?: boolean;
  trialCount?: number;
}


export interface StripeCheckoutResponse {
  checkoutUrl: string;
  sessionId?: string;
}

export interface RazorpayOrderResponse {
  provider: "razorpay";
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  planId: string;
  name: string;
  description: string;
  user: {
    name?: string;
    email?: string;
  };
}

export type CheckoutResponse = StripeCheckoutResponse | RazorpayOrderResponse;

export interface RazorpayVerifyData {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  planId: string;
}

export interface DownloadResponse {
  downloadUrl: string;
  version: string;
  fileName: string;
  expiresInSeconds?: number;
}

export interface VersionResponse {
  version: string;
  releaseDate: string;
  downloadUrl?: string;
  notes?: string;
}

/**
 * Retrieves the current user's Firebase ID Token for Bearer authentication.
 */
async function getAuthHeader(): Promise<Record<string, string>> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error("User is not authenticated");
  }
  const token = await currentUser.getIdToken(/* forceRefresh */ false);
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

/**
 * Generic fetch wrapper handling auth headers and JSON parsing.
 */
async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  if (!API_BASE_URL) {
    return {
      success: false,
      error: "Backend API base URL (VITE_API_BASE_URL) is not configured.",
    };
  }

  try {
    const headers = await getAuthHeader();
    const requestOptions = {
      ...options,
      headers: {
        ...headers,
        ...(options.headers || {}),
      },
    };

    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}${endpoint}`, requestOptions);
    } catch (primaryErr) {
      if (API_BASE_URL.includes("localhost")) {
        const fallbackUrl = API_BASE_URL.replace("localhost", "127.0.0.1");
        response = await fetch(`${fallbackUrl}${endpoint}`, requestOptions);
      } else if (API_BASE_URL.includes("127.0.0.1")) {
        const fallbackUrl = API_BASE_URL.replace("127.0.0.1", "localhost");
        response = await fetch(`${fallbackUrl}${endpoint}`, requestOptions);
      } else {
        throw primaryErr;
      }
    }

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      let errorMessage = `API Request failed with status ${response.status}`;
      try {
        const jsonErr = JSON.parse(errorText);
        if (jsonErr.error || jsonErr.message) {
          errorMessage = jsonErr.error || jsonErr.message;
        }
      } catch {
        if (errorText) errorMessage = errorText;
      }

      return {
        success: false,
        error: errorMessage,
        code: `HTTP_${response.status}`,
      };
    }

    const data = await response.json();
    return {
      success: true,
      data,
    };
  } catch (error: any) {
    console.warn(`[CrackFlow API] Error calling ${endpoint}:`, error?.message || error);
    return {
      success: false,
      error: error?.message || "Network request failed or backend service unreachable.",
    };
  }
}

/**
 * Heartbeat & Session Configuration Constants
 */
export const HEARTBEAT_INTERVAL_SECONDS = 180;
export const HEARTBEAT_INTERVAL_MS = 180_000;
export const STALE_SESSION_TIMEOUT_SECONDS = 900;
export const STALE_SESSION_TIMEOUT_MS = 900_000;

/**
 * GET /v1/me
 * Retrieves full user account and active entitlement details from Cloudflare backend.
 * Pass refresh = true to force an authoritative fresh read from Firestore.
 */
export async function getMe(refresh: boolean = false): Promise<ApiResponse<UserMeData>> {
  const query = refresh ? "?refresh=true" : "";
  return fetchApi<UserMeData>(`/v1/me${query}`, { method: "GET" });
}

/**
 * POST /v1/trial/claim
 * Claims the Free Trial pack (10 min live + 5 screen solves, 7-day recurring cooldown).
 */
export async function claimFreeTrial(deviceId?: string): Promise<ApiResponse<any>> {
  return fetchApi<any>("/v1/trial/claim", {
    method: "POST",
    body: JSON.stringify({ deviceId: deviceId || undefined }),
  });
}

/**
 * POST /v1/billing/checkout
 * Initiates checkout session for chosen plan (Starter, Pro, Lifetime).
 */
export async function createCheckout(planId: string): Promise<ApiResponse<CheckoutResponse>> {
  return fetchApi<CheckoutResponse>("/v1/billing/checkout", {
    method: "POST",
    body: JSON.stringify({ planId }),
  });
}

/**
 * POST /v1/billing/razorpay/verify
 * Verifies Razorpay payment signature with backend and activates user entitlement.
 */
export async function verifyRazorpayPayment(data: RazorpayVerifyData): Promise<ApiResponse<any>> {
  return fetchApi<any>("/v1/billing/razorpay/verify", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

/**
 * POST /v1/billing/portal
 * Opens Stripe Customer Portal for managing existing subscription.
 */
export async function openBillingPortal(): Promise<ApiResponse<{ portalUrl: string }>> {
  return fetchApi<{ portalUrl: string }>("/v1/billing/portal", {
    method: "POST",
  });
}

/**
 * GET /v1/billing/status
 * Fetches current subscription status and invoice history.
 */
export async function getBillingStatus(): Promise<ApiResponse<any>> {
  return fetchApi<any>("/v1/billing/status", { method: "GET" });
}

/**
 * GET /v1/download/installer
 * Fetches a time-limited signed URL for downloading the CrackFlow desktop app installer.
 */
export async function getInstallerDownload(): Promise<ApiResponse<DownloadResponse>> {
  return fetchApi<DownloadResponse>("/v1/download/installer", { method: "GET" });
}

/**
 * GET /v1/download/version
 * Fetches latest desktop version metadata.
 */
export async function getLatestVersion(): Promise<ApiResponse<VersionResponse>> {
  try {
    // Unauthenticated request possible for latest version check
    const response = await fetch(`${API_BASE_URL}/v1/download/version`);
    if (response.ok) {
      const data = await response.json();
      return { success: true, data };
    }
  } catch (err) {
    // Fallback info if backend unavailable
  }

  return {
    success: true,
    data: {
      version: "v2.4.2",
      releaseDate: "2026-11-08",
      notes: "CrackFlow Desktop Production Release",
    },
  };
}

export interface AuthExchangeResponse {
  success: boolean;
  code: string;
  expiresIn: number;
  uid: string;
}

/**
 * POST /v1/auth/exchange/create
 * Issues a 60s single-use auth code for the authenticated user to claim in the desktop app.
 */
export async function createAuthExchangeCode(session?: string): Promise<ApiResponse<AuthExchangeResponse>> {
  return fetchApi<AuthExchangeResponse>("/v1/auth/exchange/create", {
    method: "POST",
    body: JSON.stringify({ session }),
  });
}

