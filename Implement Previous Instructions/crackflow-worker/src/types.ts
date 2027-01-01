export interface Env {
  FIREBASE_PROJECT_ID: string;
  ALLOWED_ORIGIN?: string;
  FIREBASE_SERVICE_ACCOUNT_JSON?: string;
  DEEPGRAM_API_KEY?: string;
  DEEPGRAM_API_KEY_2?: string;
  DEEPGRAM_API_KEY_3?: string;
  GEMINI_API_KEY?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  STRIPE_STARTER_PRICE_ID?: string;
  STRIPE_PRO_PRICE_ID?: string;
  STRIPE_LIFETIME_PRICE_ID?: string;
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
  // Admin & Analytics Secrets / Config
  ADMIN_UIDS?: string;
  ADMIN_EMAILS?: string;
  GA4_MEASUREMENT_ID?: string;
  GA4_API_SECRET?: string;
  GA4_PROPERTY_ID?: string;
  GEMINI_MODEL_PRICING_JSON?: string;
  BREVO_API_KEY?: string;
  BREVO_SENDER_EMAIL?: string;
  BREVO_SENDER_NAME?: string;
}

export interface DecodedFirebaseToken {
  uid: string;
  email?: string;
  name?: string;
  picture?: string;
  iss: string;
  aud: string;
  auth_time: number;
  sub: string;
  iat: number;
  exp: number;
  [key: string]: any;
}

export type PackProductId = "INTERVIEW_6H" | "INTERVIEW_24H";
export type SubscriptionProductId = "MONTHLY" | "YEARLY";
export type PlanTierType =
  | "none"
  | "free_trial"
  | "starter"
  | "pro"
  | "lifetime"
  | "interview_1h"
  | "interview_6h"
  | "interview_24h"
  | "monthly"
  | "yearly";

export interface FirestoreUserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  planTier: PlanTierType;
  subscriptionStatus: "none" | "active" | "canceled" | "past_due" | "expired";
  paymentProvider: "dummy" | "stripe" | "razorpay" | "none";
  customerId: string | null;
  subscriptionId: string | null;
  lifetime: boolean;
  currentPeriodStart?: string | null;
  currentPeriodEnd?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;

  // Time & Credit Access fields
  accessType?: "pack" | "subscription" | "none";
  packProductId?: PackProductId | null;
  packTotalSeconds?: number;
  packUsedSeconds?: number;
  packExpiresAt?: string | null;
  packPurchasedAt?: string | null;

  // Subscription Fair-Use tracking
  subscriptionFairUseSeconds?: number;
  subscriptionUsedSeconds?: number;
  lastFairUseResetPeriod?: string | null;

  // Screenshot AI Quota tracking
  screenSolvesTotal?: number;
  screenSolvesUsed?: number;
  screenSolvesRemaining?: number;
  isUnlimitedSolves?: boolean;
  screenQuotaPeriodStart?: string | null;
  screenQuotaPeriodEnd?: string | null;
  lastScreenshotReservation?: {
    idempotencyKey: string;
    reservedAt: string;
    status: "reserved" | "refunded" | "finalized";
  } | null;

  // Suspension & lifecycle tracking
  suspended?: boolean;
  suspendedAt?: string | null;
  suspendedReason?: string | null;
  lastActivityAt?: string | null;

  // Free Trial tracking (7-day recurring cooldown)
  trialClaimed?: boolean;
  trialClaimedAt?: string | null;
  trialCount?: number;
  trialDeviceId?: string | null;

  // Onboarding email tracking
  welcomeEmailSent?: boolean;
  welcomeEmailSentAt?: string | null;
}

export interface UserMeResponse {
  uid: string;
  email: string;
  displayName?: string;
  planTier: PlanTierType;
  subscriptionStatus: "none" | "active" | "canceled" | "past_due" | "expired";
  hasActiveAccess: boolean;
  expiresAt?: string | null;
  // Extended fields for time-based access
  accessType?: "pack" | "subscription" | "none";
  remainingSeconds?: number;
  displayPlan?: string;
  fairUse?: {
    totalSeconds: number;
    usedSeconds: number;
    remainingSeconds: number;
  };
  // Screenshot AI Quota fields
  screenSolvesTotal?: number;
  screenSolvesUsed?: number;
  screenSolvesRemaining?: number;
  isUnlimitedSolves: boolean;
  screenshotAccessAllowed: boolean;
  screenshotQuotaResetsAt?: string | null;
  // Free Trial eligibility
  trialEligible?: boolean;
  trialNextEligibleAt?: string | null;
  trialClaimed?: boolean;
  trialCount?: number;
}

export interface InterviewStartResponse {
  allowed: boolean;
  hasActiveAccess: boolean;
  planTier: string;
  sessionId: string;
  remainingSeconds: number;
  accessType: "pack" | "subscription";
}

export interface SessionEndResponse {
  success: boolean;
  sessionId: string;
  usedSeconds: number;
  remainingSeconds: number;
  status: "completed" | "expired" | "already_ended";
}

export interface SttTokenResponse {
  token: string;
  expiresInSeconds: number;
}

export interface AuthenticatedUser {
  uid: string;
  email?: string;
  decoded: DecodedFirebaseToken;
  rawToken: string;
}

export interface EntitledUser extends AuthenticatedUser {
  profile: FirestoreUserProfile | null;
  hasActiveAccess: boolean;
  planTier: string;
  accessType: "pack" | "subscription";
  remainingSeconds: number;
  cacheStatus?: string;
  screenSolvesRemaining: number;
  isUnlimitedSolves: boolean;
  screenshotAccessAllowed: boolean;
}

export interface InterviewSessionDoc {
  sessionId: string;
  uid: string;
  accessType: "pack" | "subscription";
  startedAt: string;
  lastHeartbeatAt: string;
  endedAt?: string | null;
  status: "active" | "completed" | "expired" | "abandoned";
  durationSeconds?: number;
  deviceId?: string | null;
  packId?: string | null;
  forceEndedByAdmin?: boolean;
  endedByAdminUid?: string | null;
  adminEndReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DailyApiUsageDoc {
  uid: string;
  date: string;
  totalApiCalls: number;
  aiCompleteCalls: number;
  sttTokenCalls: number;
  interviewStartCalls: number;
  sessionEndCalls: number;
  meCalls: number;
  rejectedCalls: number;
  rateLimitedCalls: number;
  // Expanded Gemini & Deepgram accounting
  geminiInputTokens?: number;
  geminiOutputTokens?: number;
  geminiTotalTokens?: number;
  geminiFailedCalls?: number;
  deepgramTokenCalls?: number;
  deepgramFailedCalls?: number;
  screenSolveCalls?: number;
  estimatedGeminiCost?: number;
  estimatedDeepgramCost?: number;
  lastErrorCode?: string | null;
  modelUsage?: Record<string, number>;
  updatedAt: string;
}

export interface OrderDoc {
  orderId: string;
  paymentId: string;
  uid: string;
  email: string | null;
  planId: string;
  amountInr: number;
  currency: string;
  provider: "razorpay" | "stripe" | "manual";
  status: "paid" | "failed" | "refunded";
  createdAt: string;
  refundedAt?: string | null;
  eventId?: string | null;
}

export interface AdminAuditLogDoc {
  logId: string;
  adminUid: string;
  adminEmail: string | null;
  action: string;
  targetUid: string | null;
  entityType: "user" | "session" | "order" | "settings";
  entityId: string;
  previousValue?: Record<string, unknown> | null;
  newValue?: Record<string, unknown> | null;
  reason: string;
  timestamp: string;
  requestId: string;
}

export interface ErrorLogDoc {
  errorId: string;
  errorCode: string;
  category: "ai" | "stt" | "auth" | "rate_limit" | "billing" | "desktop" | "server";
  endpoint: string;
  appVersion?: string | null;
  platform: "website" | "windows_desktop" | "worker";
  timestamp: string;
  uid?: string | null;
  requestId: string;
  httpStatus: number;
  latencyMs?: number | null;
  message: string;
}

export interface TrialConfig {
  enabled: boolean;
  durationSeconds: number;
  screenSolvesQuota: number;
  validityDays: number;
  cooldownDays: number;
  requireDeviceCheck: boolean;
}

export interface AdminSettingsDoc {
  reportingTimezone: string;
  apiUsageAlertThreshold: number;
  dailyCostAlertUsd: number;
  dataRetentionDays: number;
  trialConfig?: TrialConfig;
  updatedAt?: string;
  updatedByUid?: string;
}

export interface AdminIdentity extends AuthenticatedUser {
  isAdmin: true;
  matchedBy: "uid" | "email";
}

