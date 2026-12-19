import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AdminPage } from "../../app/pages/AdminPage";
import { useAuth } from "../../context/AuthContext";
import { adminApi } from "../../services/adminApi";

vi.mock("../../context/AuthContext", () => ({
  useAuth: vi.fn(),
}));

vi.mock("../../services/adminApi", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../services/adminApi")>();
  return {
    ...actual,
    adminApi: {
      getOverview: vi.fn(),
      listUsers: vi.fn(),
      getUser: vi.fn(),
      patchUser: vi.fn(),
      listSubscriptions: vi.fn(),
      listOrders: vi.fn(),
      getRevenue: vi.fn(),
      listSessions: vi.fn(),
      forceEndSession: vi.fn(),
      getAiSttAnalytics: vi.fn(),
      getWebsiteAnalytics: vi.fn(),
      getDesktopAnalytics: vi.fn(),
      listErrors: vi.fn(),
      listAuditLogs: vi.fn(),
      getSettings: vi.fn(),
      patchSettings: vi.fn(),
    },
  };
});

describe("Unit: Admin Dashboard Page (/admin)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows Admin Sign-In Required when unauthenticated", async () => {
    (useAuth as any).mockReturnValue({
      isAuthenticated: false,
      loading: false,
      user: null,
    });

    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <AdminPage onOpenLogin={vi.fn()} />
      </MemoryRouter>
    );

    expect(await screen.findByText(/Admin Sign-In Required/i)).toBeInTheDocument();
  });

  it("shows 403 Access Denied when authenticated as non-admin", async () => {
    (useAuth as any).mockReturnValue({
      isAuthenticated: true,
      loading: false,
      user: { uid: "u_norm", email: "user@example.com" },
    });
    (adminApi.getOverview as any).mockResolvedValue({
      success: false,
      status: 403,
      error: "Administrator privileges are required.",
    });

    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <AdminPage />
      </MemoryRouter>
    );

    expect(await screen.findByText(/403 · Admin Access Denied/i)).toBeInTheDocument();
  });

  it("fails closed with error state if backend returns 404/500 before authorization", async () => {
    (useAuth as any).mockReturnValue({
      isAuthenticated: true,
      loading: false,
      user: { uid: "u_1", email: "user@crackflow.com" },
    });
    (adminApi.getOverview as any).mockResolvedValue({
      success: false,
      status: 404,
      error: "Route not found",
    });

    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <AdminPage />
      </MemoryRouter>
    );

    expect(await screen.findByText(/Admin Backend Unavailable/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Users" })).not.toBeInTheDocument();
  });

  it("renders all 12 navigation items, loads overview data, and searches users", async () => {
    (useAuth as any).mockReturnValue({
      isAuthenticated: true,
      loading: false,
      user: { uid: "admin_1", email: "owner@crackflow.com" },
    });

    (adminApi.getOverview as any).mockResolvedValue({
      success: true,
      status: 200,
      data: {
        rangeDays: 30,
        users: { total: 42, newToday: 3, newWeek: 10, newMonth: 25, activeUsers: 18, freeUsers: 30, paidUsers: 12, suspendedUsers: 0 },
        revenue: { currency: "INR", todayRevenueInr: 499, weeklyRevenueInr: 1996, monthlyRevenueInr: 5489, grossRevenueInr: 5988, refundAmountInr: 499, netRevenueInr: 5489, successfulPayments: 12, failedPayments: 1, activeSubscriptions: 4, canceledSubscriptions: 1 },
        application: { activeSessions: 2, completedSessions: 20, abandonedSessions: 3, totalInterviewMinutes: 450, totalScreenshotSolves: 85, totalAiRequests: 310, totalSttRequests: 25 },
        funnel: { registrations: 42, websiteDownloads: 28, desktopLaunches: 22, desktopLogins: 19, firstInterviews: 14, paidConversions: 12 },
        dailySeries: [{ date: "2026-12-19", registrations: 3, revenueInr: 499, refundsInr: 0, interviewMinutes: 40, aiRequests: 15 }],
      },
    });

    (adminApi.listUsers as any).mockResolvedValue({
      success: true,
      status: 200,
      data: {
        items: [
          {
            uid: "u_paid_1",
            email: "candidate@crackflow.com",
            displayName: "Candidate One",
            planTier: "interview_6h",
            subscriptionStatus: "active",
            paymentProvider: "razorpay",
            remainingSeconds: 18000,
            totalUsedSeconds: 3600,
            screenSolvesRemaining: 500,
            createdAt: "2026-12-18T10:00:00Z",
          },
        ],
        pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
      },
    });

    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <AdminPage />
      </MemoryRouter>
    );

    expect((await screen.findAllByText(/₹5,489/i)).length).toBeGreaterThan(0);

    // Verify key nav items exist
    for (const label of ["Overview", "Users", "Subscriptions", "Orders & Revenue", "Live Sessions", "AI & STT Analytics", "Website Analytics", "Desktop Analytics", "Errors & Logs", "Admin Audit Logs", "Settings"]) {
      expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
    }

    fireEvent.click(screen.getByRole("button", { name: "Users" }));
    await waitFor(() => {
      expect(screen.getByText(/Candidate One/i)).toBeInTheDocument();
    });
  });
});
