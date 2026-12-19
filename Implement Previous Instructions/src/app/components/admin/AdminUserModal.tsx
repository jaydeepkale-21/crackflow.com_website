import React, { useEffect, useState } from "react";
import { X, RefreshCw, ShieldAlert, CheckCircle2, Clock, Camera, Loader2 } from "lucide-react";
import { adminApi } from "../../../services/adminApi";

interface AdminUserModalProps {
  uid: string | null;
  darkMode: boolean;
  onClose: () => void;
  onUpdated: (msg: string) => void;
  onError: (msg: string) => void;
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
    } else {
      onError(res.error || "Failed to load user details.");
    }
  };

  useEffect(() => {
    if (uid) {
      setReason("");
      setConfirmOpen(false);
      loadDetail();
    } else {
      setDetail(null);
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

  const user = detail?.user;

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
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-500">User Management</span>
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

            {/* Admin Actions */}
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
                    style={{ background: surface, borderColor: border, color: text }}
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
                      style={{ background: surface, borderColor: border, color: text }}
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
                      style={{ background: surface, borderColor: border, color: text }}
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
                      style={{ background: surface, borderColor: border, color: text }}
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
                  style={{ background: surface, borderColor: border, color: text }}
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
                      style={{ background: surface, borderColor: border, color: text }}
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
