import React, { useEffect, useState } from "react";
import { X, ShieldAlert, CheckCircle2, Clock, Camera, Loader2, Pencil, Sliders } from "lucide-react";
import { adminApi } from "../../../services/adminApi";

interface AdminUserModalProps {
  uid: string | null;
  darkMode: boolean;
  onClose: () => void;
  onUpdated: (msg: string) => void;
  onError: (msg: string) => void;
}

interface DirectEditForm {
  displayName: string;
  email: string;
  planTier: string;
  subscriptionStatus: string;
  paymentProvider: string;
  accessType: string;
  packProductId: string;
  customerId: string;
  subscriptionId: string;
  lifetime: boolean;
  packTotalSeconds: string;
  packUsedSeconds: string;
  packExpiresAt: string;
  packPurchasedAt: string;
  subscriptionFairUseSeconds: string;
  subscriptionUsedSeconds: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  screenSolvesTotal: string;
  screenSolvesUsed: string;
  screenSolvesRemaining: string;
  isUnlimitedSolves: boolean;
  suspended: boolean;
  suspendedReason: string;
}

function buildDirectForm(raw: any): DirectEditForm {
  const numStr = (v: unknown) => (v === null || v === undefined ? "" : String(v));
  return {
    displayName: raw?.displayName ?? "",
    email: raw?.email ?? "",
    planTier: raw?.planTier ?? "none",
    subscriptionStatus: raw?.subscriptionStatus ?? "none",
    paymentProvider: raw?.paymentProvider ?? "none",
    accessType: raw?.accessType ?? "none",
    packProductId: raw?.packProductId ?? "",
    customerId: raw?.customerId ?? "",
    subscriptionId: raw?.subscriptionId ?? "",
    lifetime: Boolean(raw?.lifetime),
    packTotalSeconds: numStr(raw?.packTotalSeconds),
    packUsedSeconds: numStr(raw?.packUsedSeconds),
    packExpiresAt: raw?.packExpiresAt ?? "",
    packPurchasedAt: raw?.packPurchasedAt ?? "",
    subscriptionFairUseSeconds: numStr(raw?.subscriptionFairUseSeconds),
    subscriptionUsedSeconds: numStr(raw?.subscriptionUsedSeconds),
    currentPeriodStart: raw?.currentPeriodStart ?? "",
    currentPeriodEnd: raw?.currentPeriodEnd ?? "",
    screenSolvesTotal: numStr(raw?.screenSolvesTotal),
    screenSolvesUsed: numStr(raw?.screenSolvesUsed),
    screenSolvesRemaining: numStr(raw?.screenSolvesRemaining),
    isUnlimitedSolves: Boolean(raw?.isUnlimitedSolves),
    suspended: Boolean(raw?.suspended),
    suspendedReason: raw?.suspendedReason ?? "",
  };
}

export const AdminUserModal: React.FC<AdminUserModalProps> = ({
  uid,
  darkMode,
  onClose,
  onUpdated,
  onError,
}) => {
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<any>(null);
  const [modalMode, setModalMode] = useState<"edit" | "quick">("edit");
  const [directForm, setDirectForm] = useState<DirectEditForm | null>(null);

  const [actionType, setActionType] = useState<
    | "grant_time"
    | "deduct_time"
    | "add_screen_solves"
    | "set_screen_quota"
    | "change_plan"
    | "suspend"
    | "restore"
    | "refresh_entitlement"
  >("grant_time");
  const [minutesInput, setMinutesInput] = useState("60");
  const [solvesInput, setSolvesInput] = useState("100");
  const [planInput, setPlanInput] = useState("INTERVIEW_6H");
  const [overrideProvider, setOverrideProvider] = useState(false);
  const [reason, setReason] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadDetail = async () => {
    if (!uid) return;
    setLoading(true);
    const res = await adminApi.getUser(uid);
    setLoading(false);
    if (res.success) {
      setDetail(res.data);
      setDirectForm(buildDirectForm(res.data?.rawProfile || res.data?.user));
    } else {
      onError(res.error || "Failed to load user details.");
    }
  };

  useEffect(() => {
    if (uid) {
      setReason("");
      setConfirmOpen(false);
      setOverrideProvider(false);
      loadDetail();
    } else {
      setDetail(null);
      setDirectForm(null);
    }
  }, [uid]);

  if (!uid) return null;

  const surface = darkMode ? "#171A1F" : "#FFFFFF";
  const surfaceAlt = darkMode ? "#20252B" : "#FAFAF8";
  const border = darkMode ? "#2E333C" : "#E5E7EB";
  const text = darkMode ? "#F4F4F5" : "#171A1F";
  const sub = darkMode ? "#9CA3AF" : "#59616D";

  const handleApplyAction = async () => {
    if (reason.trim().length < 3) {
      onError("Please provide a clear reason (at least 3 characters).");
      return;
    }

    const payload: Record<string, unknown> = {
      action: actionType,
      reason: reason.trim(),
    };

    if (actionType === "grant_time" || actionType === "deduct_time") {
      const mins = Math.max(1, parseInt(minutesInput, 10) || 0);
      payload.seconds = mins * 60;
    } else if (actionType === "add_screen_solves" || actionType === "set_screen_quota") {
      payload.solves = Math.max(0, parseInt(solvesInput, 10) || 0);
    } else if (actionType === "change_plan") {
      payload.planId = planInput;
      payload.overrideProvider = overrideProvider;
    }

    setSubmitting(true);
    const res = await adminApi.patchUser(uid, payload);
    setSubmitting(false);

    if (res.success) {
      setConfirmOpen(false);
      setReason("");
      await loadDetail();
      onUpdated(`Applied ${actionType} for ${detail?.user?.email || uid}`);
    } else {
      onError(res.error || "Failed to update user.");
    }
  };

  const handleSaveDirectEdit = async () => {
    if (!directForm) return;
    if (reason.trim().length < 3) {
      onError("Please provide a clear reason (at least 3 characters).");
      return;
    }

    const parseOptInt = (v: string) => (v.trim() === "" ? null : Math.max(0, Math.round(Number(v))));

    const fields: Record<string, unknown> = {
      displayName: directForm.displayName.trim() || null,
      email: directForm.email.trim() || null,
      planTier: directForm.planTier,
      subscriptionStatus: directForm.subscriptionStatus,
      paymentProvider: directForm.paymentProvider,
      accessType: directForm.accessType,
      packProductId: directForm.packProductId.trim() || null,
      customerId: directForm.customerId.trim() || null,
      subscriptionId: directForm.subscriptionId.trim() || null,
      lifetime: directForm.lifetime,
      packTotalSeconds: parseOptInt(directForm.packTotalSeconds),
      packUsedSeconds: parseOptInt(directForm.packUsedSeconds),
      packExpiresAt: directForm.packExpiresAt.trim() || null,
      packPurchasedAt: directForm.packPurchasedAt.trim() || null,
      subscriptionFairUseSeconds: parseOptInt(directForm.subscriptionFairUseSeconds),
      subscriptionUsedSeconds: parseOptInt(directForm.subscriptionUsedSeconds),
      currentPeriodStart: directForm.currentPeriodStart.trim() || null,
      currentPeriodEnd: directForm.currentPeriodEnd.trim() || null,
      screenSolvesTotal: parseOptInt(directForm.screenSolvesTotal),
      screenSolvesUsed: parseOptInt(directForm.screenSolvesUsed),
      screenSolvesRemaining: parseOptInt(directForm.screenSolvesRemaining),
      isUnlimitedSolves: directForm.isUnlimitedSolves,
      suspended: directForm.suspended,
      suspendedReason: directForm.suspendedReason.trim() || null,
    };

    setSubmitting(true);
    const res = await adminApi.patchUser(uid, {
      action: "direct_edit",
      reason: reason.trim(),
      overrideProvider,
      fields,
    });
    setSubmitting(false);

    if (res.success) {
      setConfirmOpen(false);
      setReason("");
      await loadDetail();
      onUpdated(`Saved Firestore fields for ${detail?.user?.email || uid}`);
    } else {
      onError(res.error || "Failed to save Firestore fields.");
    }
  };

  const user = detail?.user;

  const inputStyle = { background: surface, borderColor: border, color: text };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Admin user details"
      onClick={onClose}
    >
      <div
        className="max-w-4xl w-full rounded-3xl p-6 max-h-[90vh] overflow-y-auto shadow-2xl"
        style={{ background: surface, border: `1px solid ${border}`, color: text }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b" style={{ borderColor: border }}>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-500">User Management &amp; Firestore Editor</span>
            <h3 className="text-xl font-extrabold m-0 mt-1">
              {user?.displayName || user?.email || uid}
            </h3>
            <p className="text-xs font-mono m-0 mt-0.5" style={{ color: sub }}>
              UID: {uid} {user?.email ? `· ${user.email}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close user modal"
            className="w-9 h-9 rounded-full flex items-center justify-center border-0 cursor-pointer"
            style={{ background: surfaceAlt, color: text }}
          >
            <X size={16} />
          </button>
        </div>

        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm" style={{ color: sub }}>
            <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
            <span>Loading user record...</span>
          </div>
        ) : user ? (
          <div className="space-y-6 pt-5">
            {/* Key State Summary */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: "Plan", value: `${user.planTier} (${user.subscriptionStatus})` },
                { label: "Provider", value: user.paymentProvider || "none" },
                {
                  label: "Interview Time Left",
                  value: `${Math.round((user.remainingSeconds || 0) / 60)} min`,
                },
                {
                  label: "Screen Solves Left",
                  value: String(user.screenSolvesRemaining ?? 0),
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="p-3.5 rounded-xl"
                  style={{ background: surfaceAlt, border: `1px solid ${border}` }}
                >
                  <div className="text-[11px] font-semibold" style={{ color: sub }}>
                    {stat.label}
                  </div>
                  <div className="text-sm font-bold mt-1">{stat.value}</div>
                </div>
              ))}
            </div>

            {user.suspended && (
              <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400 flex items-center gap-2">
                <ShieldAlert size={16} className="shrink-0" />
                <span>
                  <strong>Account Suspended:</strong> {user.suspendedReason || "Suspended by administrator"}
                </span>
              </div>
            )}

            {/* Mode Switcher */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setModalMode("edit");
                  setConfirmOpen(false);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer"
                style={{
                  background: modalMode === "edit" ? "#F5C518" : surfaceAlt,
                  color: modalMode === "edit" ? "#171A1F" : sub,
                  borderColor: modalMode === "edit" ? "#F5C518" : border,
                }}
              >
                <Pencil size={13} />
                <span>Edit Firebase Fields</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setModalMode("quick");
                  setConfirmOpen(false);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer"
                style={{
                  background: modalMode === "quick" ? "#F5C518" : surfaceAlt,
                  color: modalMode === "quick" ? "#171A1F" : sub,
                  borderColor: modalMode === "quick" ? "#F5C518" : border,
                }}
              >
                <Sliders size={13} />
                <span>Quick Actions</span>
              </button>
            </div>

            {/* Direct Firebase Fields Editor */}
            {modalMode === "edit" && directForm && (
              <div className="p-4 rounded-2xl space-y-5" style={{ background: surfaceAlt, border: `1px solid ${border}` }}>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h4 className="text-sm font-bold m-0">Direct Firestore Document Editor (users/{uid})</h4>
                  <span className="text-[11px]" style={{ color: sub }}>
                    Server-validated · logged to Admin Audit Logs
                  </span>
                </div>

                {/* Profile */}
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: sub }}>displayName</label>
                    <input
                      type="text"
                      value={directForm.displayName}
                      onChange={(e) => setDirectForm({ ...directForm, displayName: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg text-xs border"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: sub }}>email</label>
                    <input
                      type="text"
                      value={directForm.email}
                      onChange={(e) => setDirectForm({ ...directForm, email: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg text-xs border"
                      style={inputStyle}
                    />
                  </div>
                </div>

                {/* Billing & Plan */}
                <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t" style={{ borderColor: border }}>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: sub }}>planTier</label>
                    <select
                      value={directForm.planTier}
                      onChange={(e) => setDirectForm({ ...directForm, planTier: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border"
                      style={inputStyle}
                    >
                      {["none", "interview_1h", "interview_6h", "interview_24h", "monthly", "yearly", "starter", "pro", "lifetime"].map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: sub }}>subscriptionStatus</label>
                    <select
                      value={directForm.subscriptionStatus}
                      onChange={(e) => setDirectForm({ ...directForm, subscriptionStatus: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border"
                      style={inputStyle}
                    >
                      {["none", "active", "canceled", "past_due", "expired"].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: sub }}>paymentProvider</label>
                    <select
                      value={directForm.paymentProvider}
                      onChange={(e) => setDirectForm({ ...directForm, paymentProvider: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border"
                      style={inputStyle}
                    >
                      {["none", "razorpay", "stripe", "dummy"].map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: sub }}>accessType</label>
                    <select
                      value={directForm.accessType}
                      onChange={(e) => setDirectForm({ ...directForm, accessType: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border"
                      style={inputStyle}
                    >
                      {["none", "pack", "subscription"].map((a) => (
                        <option key={a} value={a}>{a}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: sub }}>packProductId</label>
                    <input
                      type="text"
                      value={directForm.packProductId}
                      onChange={(e) => setDirectForm({ ...directForm, packProductId: e.target.value })}
                      placeholder="INTERVIEW_6H"
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: sub }}>customerId</label>
                    <input
                      type="text"
                      value={directForm.customerId}
                      onChange={(e) => setDirectForm({ ...directForm, customerId: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border font-mono"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: sub }}>subscriptionId</label>
                    <input
                      type="text"
                      value={directForm.subscriptionId}
                      onChange={(e) => setDirectForm({ ...directForm, subscriptionId: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border font-mono"
                      style={inputStyle}
                    />
                  </div>
                  <div className="flex items-end pb-1">
                    <label className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={directForm.lifetime}
                        onChange={(e) => setDirectForm({ ...directForm, lifetime: e.target.checked })}
                      />
                      <span>lifetime</span>
                    </label>
                  </div>
                </div>

                {/* Interview Time Seconds */}
                <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t" style={{ borderColor: border }}>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: sub }}>packTotalSeconds</label>
                    <input
                      type="number"
                      min={0}
                      value={directForm.packTotalSeconds}
                      onChange={(e) => setDirectForm({ ...directForm, packTotalSeconds: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: sub }}>packUsedSeconds</label>
                    <input
                      type="number"
                      min={0}
                      value={directForm.packUsedSeconds}
                      onChange={(e) => setDirectForm({ ...directForm, packUsedSeconds: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: sub }}>packPurchasedAt (ISO)</label>
                    <input
                      type="text"
                      value={directForm.packPurchasedAt}
                      onChange={(e) => setDirectForm({ ...directForm, packPurchasedAt: e.target.value })}
                      placeholder="2026-12-20T00:00:00Z"
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border font-mono"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: sub }}>packExpiresAt (ISO)</label>
                    <input
                      type="text"
                      value={directForm.packExpiresAt}
                      onChange={(e) => setDirectForm({ ...directForm, packExpiresAt: e.target.value })}
                      placeholder="2027-03-20T00:00:00Z"
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border font-mono"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: sub }}>subscriptionFairUseSeconds</label>
                    <input
                      type="number"
                      min={0}
                      value={directForm.subscriptionFairUseSeconds}
                      onChange={(e) => setDirectForm({ ...directForm, subscriptionFairUseSeconds: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: sub }}>subscriptionUsedSeconds</label>
                    <input
                      type="number"
                      min={0}
                      value={directForm.subscriptionUsedSeconds}
                      onChange={(e) => setDirectForm({ ...directForm, subscriptionUsedSeconds: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: sub }}>currentPeriodStart (ISO)</label>
                    <input
                      type="text"
                      value={directForm.currentPeriodStart}
                      onChange={(e) => setDirectForm({ ...directForm, currentPeriodStart: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border font-mono"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: sub }}>currentPeriodEnd (ISO)</label>
                    <input
                      type="text"
                      value={directForm.currentPeriodEnd}
                      onChange={(e) => setDirectForm({ ...directForm, currentPeriodEnd: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border font-mono"
                      style={inputStyle}
                    />
                  </div>
                </div>

                {/* Screenshot Quota & Access */}
                <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t" style={{ borderColor: border }}>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: sub }}>screenSolvesTotal</label>
                    <input
                      type="number"
                      min={0}
                      value={directForm.screenSolvesTotal}
                      onChange={(e) => setDirectForm({ ...directForm, screenSolvesTotal: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: sub }}>screenSolvesUsed</label>
                    <input
                      type="number"
                      min={0}
                      value={directForm.screenSolvesUsed}
                      onChange={(e) => setDirectForm({ ...directForm, screenSolvesUsed: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1" style={{ color: sub }}>screenSolvesRemaining</label>
                    <input
                      type="number"
                      min={0}
                      value={directForm.screenSolvesRemaining}
                      onChange={(e) => setDirectForm({ ...directForm, screenSolvesRemaining: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border"
                      style={inputStyle}
                    />
                  </div>
                  <div className="flex flex-col justify-end gap-1 pb-1">
                    <label className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={directForm.isUnlimitedSolves}
                        onChange={(e) => setDirectForm({ ...directForm, isUnlimitedSolves: e.target.checked })}
                      />
                      <span>isUnlimitedSolves</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs cursor-pointer text-red-500 font-semibold">
                      <input
                        type="checkbox"
                        checked={directForm.suspended}
                        onChange={(e) => setDirectForm({ ...directForm, suspended: e.target.checked })}
                      />
                      <span>suspended</span>
                    </label>
                  </div>
                  {directForm.suspended && (
                    <div className="sm:col-span-2 md:col-span-4">
                      <label className="block text-[11px] font-semibold mb-1" style={{ color: sub }}>suspendedReason</label>
                      <input
                        type="text"
                        value={directForm.suspendedReason}
                        onChange={(e) => setDirectForm({ ...directForm, suspendedReason: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg text-xs border"
                        style={inputStyle}
                      />
                    </div>
                  )}
                </div>

                <label className="flex items-center gap-2 text-xs cursor-pointer pt-1" style={{ color: sub }}>
                  <input
                    type="checkbox"
                    checked={overrideProvider}
                    onChange={(e) => setOverrideProvider(e.target.checked)}
                  />
                  <span>Explicitly override active Stripe/Razorpay provider subscription if changing billing fields</span>
                </label>

                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: sub }}>
                    Audit Reason (required)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Adjusted pack expiry & solves per ticket #108"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl text-sm border"
                    style={inputStyle}
                  />
                </div>

                {!confirmOpen ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (reason.trim().length < 3) {
                        onError("Enter a valid reason (min 3 characters) before saving.");
                        return;
                      }
                      setConfirmOpen(true);
                    }}
                    className="px-4 py-2 rounded-xl font-bold text-xs bg-[#F5C518] text-[#171A1F] border-0 cursor-pointer hover:brightness-105"
                  >
                    Review &amp; Save Firebase Fields
                  </button>
                ) : (
                  <div className="p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-semibold">
                      Confirm saving edited Firestore fields on {user.email || uid}?
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmOpen(false)}
                        className="px-3 py-1.5 rounded-lg text-xs border cursor-pointer"
                        style={inputStyle}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleSaveDirectEdit}
                        className="px-4 py-1.5 rounded-lg text-xs font-bold bg-[#F5C518] text-[#171A1F] border-0 cursor-pointer inline-flex items-center gap-1.5"
                      >
                        {submitting ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
                        <span>{submitting ? "Saving..." : "Confirm & Save"}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Quick Actions */}
            {modalMode === "quick" && (
              <div className="p-4 rounded-2xl space-y-4" style={{ background: surfaceAlt, border: `1px solid ${border}` }}>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h4 className="text-sm font-bold m-0">Administrative Adjustment</h4>
                  <span className="text-[11px]" style={{ color: sub }}>
                    Every mutation is recorded in Admin Audit Logs
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1" style={{ color: sub }}>
                      Action
                    </label>
                    <select
                      value={actionType}
                      onChange={(e) => setActionType(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl text-sm border"
                      style={inputStyle}
                    >
                      <option value="grant_time">Grant Interview Minutes</option>
                      <option value="deduct_time">Deduct Interview Minutes</option>
                      <option value="add_screen_solves">Add Screenshot Solves</option>
                      <option value="set_screen_quota">Set Screenshot Quota</option>
                      <option value="change_plan">Change Plan / Tier</option>
                      <option value="suspend">Suspend User Access</option>
                      <option value="restore">Restore User Access</option>
                      <option value="refresh_entitlement">Refresh Cached Entitlement</option>
                    </select>
                  </div>

                  {(actionType === "grant_time" || actionType === "deduct_time") && (
                    <div>
                      <label className="block text-xs font-semibold mb-1" style={{ color: sub }}>
                        Minutes
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={minutesInput}
                        onChange={(e) => setMinutesInput(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl text-sm border"
                        style={inputStyle}
                      />
                    </div>
                  )}

                  {(actionType === "add_screen_solves" || actionType === "set_screen_quota") && (
                    <div>
                      <label className="block text-xs font-semibold mb-1" style={{ color: sub }}>
                        Screenshot Solves
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={solvesInput}
                        onChange={(e) => setSolvesInput(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl text-sm border"
                        style={inputStyle}
                      />
                    </div>
                  )}

                  {actionType === "change_plan" && (
                    <div>
                      <label className="block text-xs font-semibold mb-1" style={{ color: sub }}>
                        Target Plan
                      </label>
                      <select
                        value={planInput}
                        onChange={(e) => setPlanInput(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl text-sm border"
                        style={inputStyle}
                      >
                        <option value="INTERVIEW_1H">1 Hour Pack (INTERVIEW_1H)</option>
                        <option value="INTERVIEW_6H">6 Hours Pack (INTERVIEW_6H)</option>
                        <option value="INTERVIEW_24H">24 Hours Pack (INTERVIEW_24H)</option>
                        <option value="MONTHLY">Unlimited Monthly (MONTHLY)</option>
                        <option value="YEARLY">Yearly Pass (YEARLY)</option>
                        <option value="none">Free / Revoke Plan (none)</option>
                      </select>
                    </div>
                  )}
                </div>

                {actionType === "change_plan" && (
                  <label className="flex items-center gap-2 text-xs cursor-pointer" style={{ color: sub }}>
                    <input
                      type="checkbox"
                      checked={overrideProvider}
                      onChange={(e) => setOverrideProvider(e.target.checked)}
                    />
                    <span>Explicitly override active Stripe/Razorpay provider subscription if present</span>
                  </label>
                )}

                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: sub }}>
                    Reason (required)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Support goodwill credit for ticket #104"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl text-sm border"
                    style={inputStyle}
                  />
                </div>

                {!confirmOpen ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (reason.trim().length < 3) {
                        onError("Enter a valid reason (min 3 characters) before applying.");
                        return;
                      }
                      setConfirmOpen(true);
                    }}
                    className="px-4 py-2 rounded-xl font-bold text-xs bg-[#F5C518] text-[#171A1F] border-0 cursor-pointer hover:brightness-105"
                  >
                    Review &amp; Confirm Action
                  </button>
                ) : (
                  <div className="p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-semibold">
                      Confirm <code>{actionType}</code> on {user.email || uid}?
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmOpen(false)}
                        className="px-3 py-1.5 rounded-lg text-xs border cursor-pointer"
                        style={inputStyle}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleApplyAction}
                        className="px-4 py-1.5 rounded-lg text-xs font-bold bg-[#F5C518] text-[#171A1F] border-0 cursor-pointer inline-flex items-center gap-1.5"
                      >
                        {submitting ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
                        <span>{submitting ? "Applying..." : "Confirm Change"}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* History Tabs Summary */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl" style={{ background: surfaceAlt, border: `1px solid ${border}` }}>
                <h4 className="text-xs font-bold uppercase tracking-wider m-0 mb-3 flex items-center gap-1.5" style={{ color: sub }}>
                  <Clock size={13} /> Recent Sessions ({detail?.sessions?.length || 0})
                </h4>
                <div className="space-y-2 max-h-48 overflow-y-auto text-xs">
                  {(detail?.sessions || []).slice(0, 10).map((s: any) => (
                    <div key={s.sessionId} className="flex justify-between gap-2 pb-1.5 border-b" style={{ borderColor: border }}>
                      <span className="font-mono">{s.sessionId}</span>
                      <span>
                        {s.status} · {Math.round((s.durationSeconds || 0) / 60)}m
                      </span>
                    </div>
                  ))}
                  {(detail?.sessions || []).length === 0 && <p style={{ color: sub }}>No sessions yet.</p>}
                </div>
              </div>

              <div className="p-4 rounded-2xl" style={{ background: surfaceAlt, border: `1px solid ${border}` }}>
                <h4 className="text-xs font-bold uppercase tracking-wider m-0 mb-3 flex items-center gap-1.5" style={{ color: sub }}>
                  <Camera size={13} /> Orders ({detail?.orders?.length || 0})
                </h4>
                <div className="space-y-2 max-h-48 overflow-y-auto text-xs">
                  {(detail?.orders || []).slice(0, 10).map((o: any) => (
                    <div key={o.orderId} className="flex justify-between gap-2 pb-1.5 border-b" style={{ borderColor: border }}>
                      <span className="font-mono">{o.planId} ({o.provider})</span>
                      <span>
                        ₹{o.amountInr} · <strong>{o.status}</strong>
                      </span>
                    </div>
                  ))}
                  {(detail?.orders || []).length === 0 && <p style={{ color: sub }}>No verified orders.</p>}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
