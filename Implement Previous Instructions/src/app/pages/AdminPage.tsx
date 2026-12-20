import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router";
import {
  LayoutDashboard,
  Users,
  CreditCard,
  IndianRupee,
  Radio,
  Clock,
  Cpu,
  Globe,
  Monitor,
  AlertOctagon,
  ClipboardList,
  Settings,
  Search,
  Download,
  RefreshCw,
  Sun,
  Moon,
  Menu,
  X,
  ShieldAlert,
  Lock,
  Loader2,
  ArrowLeft,
  Pencil,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { adminApi, exportRecordsToCsv } from "../../services/adminApi";
import { useDocumentMeta } from "../seo/useDocumentMeta";
import { BrandLogo } from "../components/BrandLogo";
import { MiniBarChart, RatioBarCard } from "../components/admin/AdminCharts";
import { AdminUserModal } from "../components/admin/AdminUserModal";
import {
  StatGrid,
  SessionsPanel,
  AiSttPanel,
  WebsiteAnalyticsPanel,
  DesktopAnalyticsPanel,
  SettingsPanel,
} from "../components/admin/AdminSections";

type AdminTab =
  | "overview"
  | "users"
  | "subscriptions"
  | "orders"
  | "sessions"
  | "usage"
  | "ai-stt"
  | "website"
  | "desktop"
  | "errors"
  | "audit-logs"
  | "settings";

const NAV_ITEMS: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
  { id: "overview", label: "Overview", icon: <LayoutDashboard size={16} /> },
  { id: "users", label: "Users", icon: <Users size={16} /> },
  { id: "subscriptions", label: "Subscriptions", icon: <CreditCard size={16} /> },
  { id: "orders", label: "Orders & Revenue", icon: <IndianRupee size={16} /> },
  { id: "sessions", label: "Live Sessions", icon: <Radio size={16} /> },
  { id: "usage", label: "Interview Usage", icon: <Clock size={16} /> },
  { id: "ai-stt", label: "AI & STT Analytics", icon: <Cpu size={16} /> },
  { id: "website", label: "Website Analytics", icon: <Globe size={16} /> },
  { id: "desktop", label: "Desktop Analytics", icon: <Monitor size={16} /> },
  { id: "errors", label: "Errors & Logs", icon: <AlertOctagon size={16} /> },
  { id: "audit-logs", label: "Admin Audit Logs", icon: <ClipboardList size={16} /> },
  { id: "settings", label: "Settings", icon: <Settings size={16} /> },
];

export const AdminPage: React.FC<{ onOpenLogin?: () => void }> = ({ onOpenLogin }) => {
  useDocumentMeta("/admin");
  const { isAuthenticated, loading: authLoading, user } = useAuth();

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem("crackflow_theme") === "dark";
    } catch {
      return false;
    }
  });
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [range, setRange] = useState<"7d" | "30d" | "90d">("30d");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [tabLoading, setTabLoading] = useState(false);
  const [accessState, setAccessState] = useState<"checking" | "authorized" | "unauthenticated" | "forbidden" | "error">("checking");
  const [accessError, setAccessError] = useState<string>("");
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Tab datasets
  const [overviewData, setOverviewData] = useState<any>(null);
  const [usersData, setUsersData] = useState<any>(null);
  const [subsData, setSubsData] = useState<any>(null);
  const [ordersData, setOrdersData] = useState<any>(null);
  const [revenueData, setRevenueData] = useState<any>(null);
  const [sessionsData, setSessionsData] = useState<any>(null);
  const [aiSttData, setAiSttData] = useState<any>(null);
  const [websiteData, setWebsiteData] = useState<any>(null);
  const [desktopData, setDesktopData] = useState<any>(null);
  const [errorsData, setErrorsData] = useState<any>(null);
  const [auditData, setAuditData] = useState<any>(null);
  const [settingsData, setSettingsData] = useState<any>(null);

  // Filters & Pagination
  const [userSearch, setUserSearch] = useState("");
  const [userPlanFilter, setUserPlanFilter] = useState("all");
  const [userStatusFilter, setUserStatusFilter] = useState("all");
  const [userPage, setUserPage] = useState(1);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [sessionStatusFilter, setSessionStatusFilter] = useState("all");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [errorCategoryFilter, setErrorCategoryFilter] = useState("all");

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const loadActiveTab = useCallback(async () => {
    if (authLoading) return;
    if (!isAuthenticated) {
      setAccessState("unauthenticated");
      return;
    }

    setTabLoading(true);
    let res: any = null;

    if (activeTab === "overview" || activeTab === "usage") {
      res = await adminApi.getOverview(range);
      if (res.success) setOverviewData(res.data);
    } else if (activeTab === "users") {
      res = await adminApi.listUsers({
        q: userSearch,
        plan: userPlanFilter,
        status: userStatusFilter,
        page: userPage,
        limit: 20,
      });
      if (res.success) setUsersData(res.data);
    } else if (activeTab === "subscriptions") {
      res = await adminApi.listSubscriptions({ status: "all", page: 1, limit: 50 });
      if (res.success) setSubsData(res.data);
    } else if (activeTab === "orders") {
      const [oRes, rRes] = await Promise.all([
        adminApi.listOrders({ status: orderStatusFilter, page: 1, limit: 50 }),
        adminApi.getRevenue(range),
      ]);
      res = oRes;
      if (oRes.success) setOrdersData(oRes.data);
      if (rRes.success) setRevenueData(rRes.data);
    } else if (activeTab === "sessions") {
      res = await adminApi.listSessions({ status: sessionStatusFilter, page: 1, limit: 50 });
      if (res.success) setSessionsData(res.data);
    } else if (activeTab === "ai-stt") {
      res = await adminApi.getAiSttAnalytics(range);
      if (res.success) setAiSttData(res.data);
    } else if (activeTab === "website") {
      res = await adminApi.getWebsiteAnalytics(range);
      if (res.success) setWebsiteData(res.data);
    } else if (activeTab === "desktop") {
      res = await adminApi.getDesktopAnalytics({ range });
      if (res.success) setDesktopData(res.data);
    } else if (activeTab === "errors") {
      res = await adminApi.listErrors({ category: errorCategoryFilter, page: 1, limit: 50 });
      if (res.success) setErrorsData(res.data);
    } else if (activeTab === "audit-logs") {
      res = await adminApi.listAuditLogs({ page: 1, limit: 50 });
      if (res.success) setAuditData(res.data);
    } else if (activeTab === "settings") {
      res = await adminApi.getSettings();
      if (res.success) setSettingsData(res.data);
    }

    setTabLoading(false);

    if (res && !res.success) {
      if (res.status === 401) {
        setAccessState("unauthenticated");
        setAccessError(res.error || "Authentication required.");
      } else if (res.status === 403) {
        setAccessState("forbidden");
        setAccessError(res.error || "Administrator privileges are required.");
      } else if (accessState !== "authorized") {
        setAccessState("error");
        setAccessError(res.error || `Failed to verify admin backend (HTTP ${res.status || "error"}).`);
      } else {
        showToast("error", res.error || "Failed to load admin data.");
      }
      return;
    }

    setAccessState("authorized");
    setAccessError("");
  }, [
    authLoading,
    isAuthenticated,
    accessState,
    activeTab,
    range,
    userSearch,
    userPlanFilter,
    userStatusFilter,
    userPage,
    sessionStatusFilter,
    orderStatusFilter,
    errorCategoryFilter,
    showToast,
  ]);

  useEffect(() => {
    loadActiveTab();
  }, [loadActiveTab]);

  const bg = darkMode ? "#12151B" : "#FAFAF8";
  const surface = darkMode ? "#1B1F26" : "#FFFFFF";
  const border = darkMode ? "#2E333C" : "#E5E7EB";
  const text = darkMode ? "#F4F4F5" : "#171A1F";
  const sub = darkMode ? "#9CA3AF" : "#59616D";

  if (authLoading || accessState === "checking") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3" style={{ background: bg, color: text, fontFamily: "Manrope, sans-serif" }}>
        <Loader2 className="w-8 h-8 animate-spin text-[#F5C518]" />
        <p className="text-sm" style={{ color: sub }}>Verifying administrative access...</p>
      </div>
    );
  }

  if (accessState === "error") {
    return (
      <div className="min-h-screen flex items-center justify-center p-6" style={{ background: bg, color: text, fontFamily: "Manrope, sans-serif" }}>
        <div className="max-w-md w-full rounded-3xl p-8 text-center space-y-4" style={{ background: surface, border: `1px solid ${border}` }}>
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center mx-auto">
            <ShieldAlert size={22} />
          </div>
          <h1 className="text-xl font-extrabold m-0">Admin Backend Unavailable</h1>
          <p className="text-sm m-0" style={{ color: sub }}>
            {accessError || "Unable to verify administrator privileges with the backend API."}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setAccessState("checking");
                loadActiveTab();
              }}
              className="px-5 py-2.5 rounded-full font-bold text-xs bg-[#F5C518] text-[#171A1F] border-0 cursor-pointer"
            >
              Retry
            </button>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full font-semibold text-xs border no-underline"
              style={{ borderColor: border, color: text }}
            >
              <ArrowLeft size={13} /> Back to CrackFlow
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (accessState === "unauthenticated") {
    return (
      <div className="min-h-screen flex items-center justify-center p-6" style={{ background: bg, color: text, fontFamily: "Manrope, sans-serif" }}>
        <div className="max-w-md w-full rounded-3xl p-8 text-center space-y-4" style={{ background: surface, border: `1px solid ${border}` }}>
          <div className="w-12 h-12 rounded-2xl bg-[#F5C518]/15 text-[#F5C518] flex items-center justify-center mx-auto">
            <Lock size={22} />
          </div>
          <h1 className="text-xl font-extrabold m-0">Admin Sign-In Required</h1>
          <p className="text-sm m-0" style={{ color: sub }}>
            Sign in with an authorized CrackFlow administrator account to continue.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {onOpenLogin && (
              <button
                type="button"
                onClick={onOpenLogin}
                className="px-5 py-2.5 rounded-full font-bold text-xs bg-[#F5C518] text-[#171A1F] border-0 cursor-pointer"
              >
                Sign In as Admin
              </button>
            )}
            <Link
              to="/"
              className="px-5 py-2.5 rounded-full font-semibold text-xs border no-underline"
              style={{ borderColor: border, color: text }}
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (accessState === "forbidden") {
    return (
      <div className="min-h-screen flex items-center justify-center p-6" style={{ background: bg, color: text, fontFamily: "Manrope, sans-serif" }}>
        <div className="max-w-md w-full rounded-3xl p-8 text-center space-y-4" style={{ background: surface, border: `1px solid ${border}` }}>
          <div className="w-12 h-12 rounded-2xl bg-red-500/15 text-red-500 flex items-center justify-center mx-auto">
            <ShieldAlert size={22} />
          </div>
          <h1 className="text-xl font-extrabold m-0">403 · Admin Access Denied</h1>
          <p className="text-sm m-0" style={{ color: sub }}>
            {accessError || `Signed-in account (${user?.email || "user"}) does not have administrator privileges.`}
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full font-bold text-xs bg-[#F5C518] text-[#171A1F] no-underline"
          >
            <ArrowLeft size={13} /> Back to CrackFlow
          </Link>
        </div>
      </div>
    );
  }

  const dailySeries = overviewData?.dailySeries || [];

  return (
    <div className="min-h-screen flex" style={{ background: bg, color: text, fontFamily: "Manrope, sans-serif" }}>
      {/* Desktop Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 flex flex-col justify-between p-4 transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileNavOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{ background: surface, borderRight: `1px solid ${border}` }}
      >
        <div>
          <div className="flex items-center justify-between px-2 pb-4 mb-3 border-b" style={{ borderColor: border }}>
            <Link to="/" className="no-underline">
              <BrandLogo size="sm" darkMode={darkMode} />
            </Link>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="lg:hidden p-1.5 rounded-lg border-0 bg-transparent cursor-pointer"
              style={{ color: text }}
              aria-label="Close sidebar"
            >
              <X size={16} />
            </button>
          </div>

          <div className="text-[10px] font-bold uppercase tracking-wider px-2 mb-2" style={{ color: sub }}>
            Admin Console
          </div>
          <nav className="space-y-1" aria-label="Admin sections">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileNavOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold border-0 cursor-pointer text-left transition-colors"
                  style={{
                    background: active ? "rgba(245, 197, 24, 0.16)" : "transparent",
                    color: active ? (darkMode ? "#F5C518" : "#8A6500") : sub,
                  }}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t text-[11px] space-y-2" style={{ borderColor: border, color: sub }}>
          <div className="truncate font-mono">{user?.email || user?.uid}</div>
          <Link to="/" className="inline-flex items-center gap-1 font-semibold no-underline" style={{ color: text }}>
            <ArrowLeft size={12} /> Return to Website
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar */}
        <header
          className="px-5 py-3.5 flex items-center justify-between gap-3 flex-wrap sticky top-0 z-30"
          style={{ background: surface, borderBottom: `1px solid ${border}` }}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-xl border cursor-pointer"
              style={{ borderColor: border, background: bg, color: text }}
              aria-label="Open admin menu"
            >
              <Menu size={16} />
            </button>
            <h1 className="text-base sm:text-lg font-extrabold m-0">
              {NAV_ITEMS.find((i) => i.id === activeTab)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={range}
              onChange={(e) => setRange(e.target.value as any)}
              aria-label="Date range"
              className="px-3 py-1.5 rounded-xl text-xs font-semibold border"
              style={{ background: bg, borderColor: border, color: text }}
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </select>

            <button
              type="button"
              onClick={loadActiveTab}
              aria-label="Refresh data"
              className="p-2 rounded-xl border cursor-pointer"
              style={{ background: bg, borderColor: border, color: text }}
            >
              <RefreshCw size={14} className={tabLoading ? "animate-spin" : ""} />
            </button>

            <button
              type="button"
              onClick={() => {
                const next = !darkMode;
                setDarkMode(next);
                try {
                  localStorage.setItem("crackflow_theme", next ? "dark" : "light");
                } catch {}
              }}
              aria-label="Toggle dark mode"
              className="p-2 rounded-xl border cursor-pointer"
              style={{ background: bg, borderColor: border, color: text }}
            >
              {darkMode ? <Sun size={14} /> : <Moon size={14} />}
            </button>
          </div>
        </header>

        {/* Toast */}
        {toast && (
          <div
            role="status"
            className={`mx-5 mt-4 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between ${
              toast.type === "error" ? "bg-red-500/15 text-red-500 border border-red-500/30" : "bg-emerald-500/15 text-emerald-500 border border-emerald-500/30"
            }`}
          >
            <span>{toast.text}</span>
            <button type="button" onClick={() => setToast(null)} className="bg-transparent border-0 text-current cursor-pointer">
              <X size={14} />
            </button>
          </div>
        )}

        <main className="p-5 space-y-6 flex-1">
          {activeTab === "overview" && overviewData && (
            <>
              <StatGrid
                darkMode={darkMode}
                cards={[
                  { label: "Total Users", value: overviewData.users.total, hint: `+${overviewData.users.newToday} today · +${overviewData.users.newWeek} 7d` },
                  { label: "Paid vs Free Users", value: `${overviewData.users.paidUsers} / ${overviewData.users.freeUsers}`, hint: `${overviewData.users.suspendedUsers} suspended` },
                  { label: "Net Revenue (INR)", value: `₹${(overviewData.revenue.netRevenueInr || 0).toLocaleString("en-IN")}`, hint: `Gross ₹${overviewData.revenue.grossRevenueInr} · Refunds ₹${overviewData.revenue.refundAmountInr}` },
                  { label: "Active Sessions", value: overviewData.application.activeSessions, hint: `${overviewData.application.completedSessions} completed · ${overviewData.application.abandonedSessions} abandoned` },
                  { label: "Monthly Revenue", value: `₹${(overviewData.revenue.monthlyRevenueInr || 0).toLocaleString("en-IN")}`, hint: `${overviewData.revenue.successfulPayments} paid · ${overviewData.revenue.failedPayments} failed` },
                  { label: "Interview Minutes", value: overviewData.application.totalInterviewMinutes, hint: `${overviewData.application.totalScreenshotSolves} screen solves` },
                  { label: "Total AI Requests", value: overviewData.application.totalAiRequests, hint: `${overviewData.application.totalSttRequests} STT grants` },
                  { label: "Active Subscriptions", value: overviewData.revenue.activeSubscriptions, hint: `${overviewData.revenue.canceledSubscriptions} canceled` },
                ]}
              />

              <div className="grid md:grid-cols-2 gap-4">
                <MiniBarChart
                  title="Daily Revenue (INR)"
                  points={dailySeries.map((d: any) => ({ label: d.date, value: d.revenueInr || 0 }))}
                  valuePrefix="₹"
                  darkMode={darkMode}
                />
                <MiniBarChart
                  title="Daily Registrations"
                  points={dailySeries.map((d: any) => ({ label: d.date, value: d.registrations || 0 }))}
                  color="#3B82F6"
                  darkMode={darkMode}
                />
                <MiniBarChart
                  title="Daily Interview Usage (Minutes)"
                  points={dailySeries.map((d: any) => ({ label: d.date, value: d.interviewMinutes || 0 }))}
                  valueSuffix=" min"
                  color="#10B981"
                  darkMode={darkMode}
                />
                <MiniBarChart
                  title="AI Requests Over Time"
                  points={dailySeries.map((d: any) => ({ label: d.date, value: d.aiRequests || 0 }))}
                  color="#8B5CF6"
                  darkMode={darkMode}
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <RatioBarCard
                  title="Free vs Paid Users"
                  darkMode={darkMode}
                  items={[
                    { label: "Paid Users", value: overviewData.users.paidUsers, color: "#F5C518" },
                    { label: "Free Users", value: overviewData.users.freeUsers, color: "#64748B" },
                    { label: "Suspended", value: overviewData.users.suspendedUsers, color: "#EF4444" },
                  ]}
                />
                <RatioBarCard
                  title="Website-to-Desktop Conversion Funnel"
                  darkMode={darkMode}
                  items={[
                    { label: "Downloads", value: overviewData.funnel.websiteDownloads, color: "#3B82F6" },
                    { label: "Launches", value: overviewData.funnel.desktopLaunches, color: "#F5C518" },
                    { label: "Sessions", value: overviewData.funnel.firstInterviews, color: "#10B981" },
                    { label: "Paid", value: overviewData.funnel.paidConversions, color: "#8B5CF6" },
                  ]}
                />
              </div>
            </>
          )}

          {activeTab === "users" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-2.5" style={{ color: sub }} />
                    <input
                      type="text"
                      placeholder="Search email, name, or UID..."
                      value={userSearch}
                      onChange={(e) => {
                        setUserSearch(e.target.value);
                        setUserPage(1);
                      }}
                      className="pl-8 pr-3 py-2 rounded-xl text-xs border w-64"
                      style={{ background: surface, borderColor: border, color: text }}
                    />
                  </div>
                  <select
                    value={userPlanFilter}
                    onChange={(e) => {
                      setUserPlanFilter(e.target.value);
                      setUserPage(1);
                    }}
                    className="px-3 py-2 rounded-xl text-xs border"
                    style={{ background: surface, borderColor: border, color: text }}
                  >
                    <option value="all">All Plans</option>
                    <option value="none">Free</option>
                    <option value="interview_1h">1 Hour</option>
                    <option value="interview_6h">6 Hours</option>
                    <option value="interview_24h">24 Hours</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                  <select
                    value={userStatusFilter}
                    onChange={(e) => {
                      setUserStatusFilter(e.target.value);
                      setUserPage(1);
                    }}
                    className="px-3 py-2 rounded-xl text-xs border"
                    style={{ background: surface, borderColor: border, color: text }}
                  >
                    <option value="all">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="canceled">Canceled</option>
                    <option value="expired">Expired</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => exportRecordsToCsv("crackflow-users.csv", usersData?.items || [])}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer"
                  style={{ background: surface, borderColor: border, color: text }}
                >
                  <Download size={13} /> Export CSV
                </button>
              </div>

              <div className="rounded-2xl overflow-x-auto" style={{ background: surface, border: `1px solid ${border}` }}>
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${border}`, color: sub }}>
                      <th className="p-3.5">User</th>
                      <th className="p-3.5">Plan</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5">Provider</th>
                      <th className="p-3.5">Time Left</th>
                      <th className="p-3.5">Time Used</th>
                      <th className="p-3.5">Solves Left</th>
                      <th className="p-3.5">Registered</th>
                      <th className="p-3.5">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(usersData?.items || []).map((u: any) => (
                      <tr key={u.uid} style={{ borderBottom: `1px solid ${border}` }}>
                        <td className="p-3.5">
                          <div className="font-bold">{u.displayName || u.email || "Unnamed"}</div>
                          <div className="font-mono text-[11px]" style={{ color: sub }}>{u.uid}</div>
                        </td>
                        <td className="p-3.5 font-semibold">{u.planTier}</td>
                        <td className="p-3.5">{u.suspended ? "suspended" : u.subscriptionStatus}</td>
                        <td className="p-3.5">{u.paymentProvider}</td>
                        <td className="p-3.5">{Math.round((u.remainingSeconds || 0) / 60)}m</td>
                        <td className="p-3.5">{Math.round((u.totalUsedSeconds || 0) / 60)}m</td>
                        <td className="p-3.5">{u.screenSolvesRemaining}</td>
                        <td className="p-3.5">{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "-"}</td>
                        <td className="p-3.5">
                          <button
                            type="button"
                            onClick={() => setSelectedUid(u.uid)}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold bg-[#F5C518] text-[#171A1F] border-0 cursor-pointer hover:brightness-105"
                          >
                            <Pencil size={12} />
                            <span>Edit</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                    {(usersData?.items || []).length === 0 && (
                      <tr>
                        <td colSpan={9} className="p-8 text-center" style={{ color: sub }}>
                          No matching users found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {usersData?.pagination && (
                <div className="flex items-center justify-between text-xs" style={{ color: sub }}>
                  <span>
                    Page {usersData.pagination.page} of {usersData.pagination.totalPages} ({usersData.pagination.total} users)
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={userPage <= 1}
                      onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                      className="px-3 py-1.5 rounded-lg border disabled:opacity-40 cursor-pointer"
                      style={{ background: surface, borderColor: border, color: text }}
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={userPage >= usersData.pagination.totalPages}
                      onClick={() => setUserPage((p) => p + 1)}
                      className="px-3 py-1.5 rounded-lg border disabled:opacity-40 cursor-pointer"
                      style={{ background: surface, borderColor: border, color: text }}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "subscriptions" && subsData && (
            <div className="space-y-5">
              <StatGrid
                darkMode={darkMode}
                cards={[
                  { label: "Active Paid Plans", value: subsData.summary.activePaid },
                  { label: "Expired Plans", value: subsData.summary.expired },
                  { label: "Canceled Plans", value: subsData.summary.canceled },
                  { label: "Free Accounts", value: subsData.summary.free },
                ]}
              />
              <div className="rounded-2xl overflow-x-auto" style={{ background: surface, border: `1px solid ${border}` }}>
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${border}`, color: sub }}>
                      <th className="p-3.5">Email / UID</th>
                      <th className="p-3.5">Plan</th>
                      <th className="p-3.5">Access Type</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5">Credits Left</th>
                      <th className="p-3.5">Expires</th>
                      <th className="p-3.5">Inspect</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(subsData.items || []).map((u: any) => (
                      <tr key={u.uid} style={{ borderBottom: `1px solid ${border}` }}>
                        <td className="p-3.5">{u.email || u.uid}</td>
                        <td className="p-3.5 font-semibold">{u.planTier}</td>
                        <td className="p-3.5">{u.accessType}</td>
                        <td className="p-3.5">{u.subscriptionStatus}</td>
                        <td className="p-3.5">{Math.round((u.remainingSeconds || 0) / 60)}m / {u.screenSolvesRemaining} solves</td>
                        <td className="p-3.5">{u.expiresAt ? new Date(u.expiresAt).toLocaleDateString() : "-"}</td>
                        <td className="p-3.5">
                          <button
                            type="button"
                            onClick={() => setSelectedUid(u.uid)}
                            className="px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer"
                            style={{ background: bg, borderColor: border, color: text }}
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "orders" && (
            <div className="space-y-5">
              {revenueData && (
                <StatGrid
                  darkMode={darkMode}
                  cards={[
                    { label: "Gross Revenue (INR)", value: `₹${(revenueData.grossRevenueInr || 0).toLocaleString("en-IN")}` },
                    { label: "Refunds (INR)", value: `₹${(revenueData.refundAmountInr || 0).toLocaleString("en-IN")}` },
                    { label: "Net Revenue (INR)", value: `₹${(revenueData.netRevenueInr || 0).toLocaleString("en-IN")}` },
                    { label: "Paid / Failed", value: `${revenueData.paidCount} / ${revenueData.failedCount}` },
                  ]}
                />
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-2">
                  {["all", "paid", "failed", "refunded"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderStatusFilter(st)}
                      className="px-3.5 py-1.5 rounded-full text-xs font-bold capitalize border cursor-pointer"
                      style={{
                        background: orderStatusFilter === st ? "#F5C518" : surface,
                        color: orderStatusFilter === st ? "#171A1F" : sub,
                        borderColor: orderStatusFilter === st ? "#F5C518" : border,
                      }}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => exportRecordsToCsv("crackflow-orders.csv", ordersData?.items || [])}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer"
                  style={{ background: surface, borderColor: border, color: text }}
                >
                  <Download size={13} /> Export CSV
                </button>
              </div>

              <div className="rounded-2xl overflow-x-auto" style={{ background: surface, border: `1px solid ${border}` }}>
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${border}`, color: sub }}>
                      <th className="p-3.5">Order ID</th>
                      <th className="p-3.5">Customer</th>
                      <th className="p-3.5">Plan</th>
                      <th className="p-3.5">Amount</th>
                      <th className="p-3.5">Provider</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(ordersData?.items || []).map((o: any) => (
                      <tr key={o.orderId} style={{ borderBottom: `1px solid ${border}` }}>
                        <td className="p-3.5 font-mono">{o.orderId}</td>
                        <td className="p-3.5">{o.email || o.uid}</td>
                        <td className="p-3.5 font-semibold">{o.planId}</td>
                        <td className="p-3.5 font-bold">₹{o.amountInr} {o.currency}</td>
                        <td className="p-3.5">{o.provider}</td>
                        <td className="p-3.5 capitalize font-bold">{o.status}</td>
                        <td className="p-3.5">{o.createdAt ? new Date(o.createdAt).toLocaleString() : "-"}</td>
                      </tr>
                    ))}
                    {(ordersData?.items || []).length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-8 text-center" style={{ color: sub }}>
                          No verified orders found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "sessions" && (
            <SessionsPanel
              data={sessionsData}
              statusFilter={sessionStatusFilter}
              onStatusFilter={setSessionStatusFilter}
              darkMode={darkMode}
              onForceEnd={async (sessionId, reason) => {
                const res = await adminApi.forceEndSession(sessionId, reason);
                if (res.success) {
                  showToast("success", `Force-ended session ${sessionId}`);
                  loadActiveTab();
                } else {
                  showToast("error", res.error || "Failed to force-end session.");
                }
              }}
            />
          )}

          {activeTab === "usage" && overviewData && (
            <div className="space-y-5">
              <StatGrid
                darkMode={darkMode}
                cards={[
                  { label: "Total Interview Minutes", value: overviewData.application.totalInterviewMinutes },
                  { label: "Completed Sessions", value: overviewData.application.completedSessions },
                  { label: "Abandoned Sessions", value: overviewData.application.abandonedSessions },
                  { label: "Screenshot Solves", value: overviewData.application.totalScreenshotSolves },
                ]}
              />
              <MiniBarChart
                title="Daily Interview Consumption (Minutes)"
                points={dailySeries.map((d: any) => ({ label: d.date, value: d.interviewMinutes || 0 }))}
                valueSuffix=" min"
                color="#10B981"
                darkMode={darkMode}
              />
            </div>
          )}

          {activeTab === "ai-stt" && <AiSttPanel data={aiSttData} darkMode={darkMode} />}
          {activeTab === "website" && <WebsiteAnalyticsPanel data={websiteData} darkMode={darkMode} />}
          {activeTab === "desktop" && <DesktopAnalyticsPanel data={desktopData} darkMode={darkMode} />}

          {activeTab === "errors" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {["all", "ai", "stt", "auth", "desktop", "billing"].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setErrorCategoryFilter(cat)}
                      className="px-3.5 py-1.5 rounded-full text-xs font-bold capitalize border cursor-pointer"
                      style={{
                        background: errorCategoryFilter === cat ? "#F5C518" : surface,
                        color: errorCategoryFilter === cat ? "#171A1F" : sub,
                        borderColor: errorCategoryFilter === cat ? "#F5C518" : border,
                      }}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => exportRecordsToCsv("crackflow-errors.csv", errorsData?.items || [])}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer"
                  style={{ background: surface, borderColor: border, color: text }}
                >
                  <Download size={13} /> Export CSV
                </button>
              </div>

              <div className="rounded-2xl overflow-x-auto" style={{ background: surface, border: `1px solid ${border}` }}>
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${border}`, color: sub }}>
                      <th className="p-3.5">Time</th>
                      <th className="p-3.5">Code</th>
                      <th className="p-3.5">Category</th>
                      <th className="p-3.5">Platform</th>
                      <th className="p-3.5">Endpoint</th>
                      <th className="p-3.5">Message</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(errorsData?.items || []).map((e: any) => (
                      <tr key={e.errorId} style={{ borderBottom: `1px solid ${border}` }}>
                        <td className="p-3.5">{e.timestamp ? new Date(e.timestamp).toLocaleString() : "-"}</td>
                        <td className="p-3.5 font-mono font-bold text-red-500">{e.errorCode}</td>
                        <td className="p-3.5">{e.category}</td>
                        <td className="p-3.5">{e.platform}</td>
                        <td className="p-3.5 font-mono">{e.endpoint}</td>
                        <td className="p-3.5">{e.message}</td>
                      </tr>
                    ))}
                    {(errorsData?.items || []).length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-8 text-center" style={{ color: sub }}>
                          No errors recorded.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "audit-logs" && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => exportRecordsToCsv("crackflow-audit-logs.csv", auditData?.items || [])}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer"
                  style={{ background: surface, borderColor: border, color: text }}
                >
                  <Download size={13} /> Export CSV
                </button>
              </div>
              <div className="rounded-2xl overflow-x-auto" style={{ background: surface, border: `1px solid ${border}` }}>
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${border}`, color: sub }}>
                      <th className="p-3.5">Timestamp</th>
                      <th className="p-3.5">Admin</th>
                      <th className="p-3.5">Action</th>
                      <th className="p-3.5">Target UID</th>
                      <th className="p-3.5">Reason</th>
                      <th className="p-3.5">Request ID</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(auditData?.items || []).map((log: any) => (
                      <tr key={log.logId} style={{ borderBottom: `1px solid ${border}` }}>
                        <td className="p-3.5">{log.timestamp ? new Date(log.timestamp).toLocaleString() : "-"}</td>
                        <td className="p-3.5">{log.adminEmail || log.adminUid}</td>
                        <td className="p-3.5 font-mono font-bold">{log.action}</td>
                        <td className="p-3.5 font-mono">{log.targetUid || "-"}</td>
                        <td className="p-3.5">{log.reason}</td>
                        <td className="p-3.5 font-mono">{log.requestId}</td>
                      </tr>
                    ))}
                    {(auditData?.items || []).length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-8 text-center" style={{ color: sub }}>
                          No audit entries yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "settings" && settingsData && (
            <SettingsPanel
              data={settingsData}
              darkMode={darkMode}
              onSave={async (updates) => {
                const res = await adminApi.patchSettings(updates);
                if (res.success) {
                  showToast("success", "Admin settings saved.");
                  loadActiveTab();
                } else {
                  showToast("error", res.error || "Failed to save settings.");
                }
              }}
            />
          )}
        </main>
      </div>

      <AdminUserModal
        uid={selectedUid}
        darkMode={darkMode}
        onClose={() => setSelectedUid(null)}
        onUpdated={(msg) => {
          showToast("success", msg);
          loadActiveTab();
        }}
        onError={(msg) => showToast("error", msg)}
      />
    </div>
  );
};
