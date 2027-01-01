import React, { useState } from "react";
import { Download, RefreshCw, StopCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { exportRecordsToCsv } from "../../../services/adminApi";
import { MiniBarChart, RatioBarCard } from "./AdminCharts";

interface StyleProps {
  darkMode: boolean;
}

function getColors(darkMode: boolean) {
  return {
    surface: darkMode ? "#1B1F26" : "#FFFFFF",
    surfaceAlt: darkMode ? "#232830" : "#FAFAF8",
    border: darkMode ? "#2E333C" : "#E5E7EB",
    text: darkMode ? "#F4F4F5" : "#171A1F",
    sub: darkMode ? "#9CA3AF" : "#59616D",
    goldText: darkMode ? "#F5C518" : "#8A6500",
  };
}

export const StatGrid: React.FC<{
  cards: Array<{ label: string; value: string | number; hint?: string }>;
  darkMode: boolean;
}> = ({ cards, darkMode }) => {
  const c = getColors(darkMode);
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-2xl p-4"
          style={{ background: c.surface, border: `1px solid ${c.border}` }}
        >
          <div className="text-xs font-semibold" style={{ color: c.sub }}>
            {card.label}
          </div>
          <div className="text-2xl font-extrabold mt-1" style={{ color: c.text }}>
            {card.value}
          </div>
          {card.hint && (
            <div className="text-[11px] mt-1" style={{ color: c.sub }}>
              {card.hint}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export const SessionsPanel: React.FC<{
  data: any;
  statusFilter: string;
  onStatusFilter: (v: string) => void;
  onForceEnd: (sessionId: string, reason: string) => Promise<void>;
  darkMode: boolean;
}> = ({ data, statusFilter, onStatusFilter, onForceEnd, darkMode }) => {
  const c = getColors(darkMode);
  const [targetSession, setTargetSession] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const items = data?.items || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {["all", "active", "completed", "abandoned"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => onStatusFilter(st)}
              className="px-3.5 py-1.5 rounded-full text-xs font-bold capitalize border cursor-pointer"
              style={{
                background: statusFilter === st ? "#F5C518" : c.surface,
                color: statusFilter === st ? "#171A1F" : c.sub,
                borderColor: statusFilter === st ? "#F5C518" : c.border,
              }}
            >
              {st}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => exportRecordsToCsv("crackflow-sessions.csv", items)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer"
          style={{ background: c.surface, borderColor: c.border, color: c.text }}
        >
          <Download size={13} /> Export CSV
        </button>
      </div>

      {targetSession && (
        <div className="p-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 space-y-3">
          <div className="text-xs font-bold">
            Force-end session <code>{targetSession}</code> (requires reason &amp; logs audit entry):
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Reason for force-ending stuck session"
              className="flex-1 min-w-[240px] px-3 py-1.5 rounded-lg text-xs border"
              style={{ background: c.surface, borderColor: c.border, color: c.text }}
            />
            <button
              type="button"
              onClick={async () => {
                await onForceEnd(targetSession, reason);
                setTargetSession(null);
                setReason("");
              }}
              className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-red-600 text-white border-0 cursor-pointer"
            >
              Confirm Force End
            </button>
            <button
              type="button"
              onClick={() => {
                setTargetSession(null);
                setReason("");
              }}
              className="px-3 py-1.5 rounded-lg text-xs border cursor-pointer"
              style={{ background: c.surface, borderColor: c.border, color: c.text }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="rounded-2xl overflow-x-auto" style={{ background: c.surface, border: `1px solid ${c.border}` }}>
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr style={{ borderBottom: `1px solid ${c.border}`, color: c.sub }}>
              <th className="p-3.5">Session ID</th>
              <th className="p-3.5">User UID</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Access</th>
              <th className="p-3.5">Started</th>
              <th className="p-3.5">Heartbeat</th>
              <th className="p-3.5">Duration</th>
              <th className="p-3.5">Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((s: any) => (
              <tr key={s.sessionId} style={{ borderBottom: `1px solid ${c.border}` }}>
                <td className="p-3.5 font-mono">{s.sessionId}</td>
                <td className="p-3.5 font-mono">{s.uid}</td>
                <td className="p-3.5 font-bold capitalize">{s.status}</td>
                <td className="p-3.5">{s.accessType}</td>
                <td className="p-3.5">{s.startedAt ? new Date(s.startedAt).toLocaleString() : "-"}</td>
                <td className="p-3.5">{s.lastHeartbeatAt ? new Date(s.lastHeartbeatAt).toLocaleString() : "-"}</td>
                <td className="p-3.5">{Math.round((s.durationSeconds || 0) / 60)} min</td>
                <td className="p-3.5">
                  {s.status === "active" && (
                    <button
                      type="button"
                      onClick={() => setTargetSession(s.sessionId)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-red-500/15 text-red-500 border border-red-500/30 cursor-pointer"
                    >
                      <StopCircle size={12} /> Force End
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={8} className="p-8 text-center" style={{ color: c.sub }}>
                  No sessions matching filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AiSttPanel: React.FC<{ data: any; darkMode: boolean }> = ({ data, darkMode }) => {
  const c = getColors(darkMode);
  const t = data?.totals || {};
  const series = (data?.dailySeries || []).map((d: any) => ({
    label: d.date || d._docId,
    value: Number(d.aiRequests || 0),
  }));

  return (
    <div className="space-y-5">
      <div className="p-3.5 rounded-xl flex items-center gap-2 text-xs" style={{ background: c.surfaceAlt, border: `1px solid ${c.border}`, color: c.sub }}>
        <Info size={14} className="text-amber-500 shrink-0" />
        <span>{data?.costNotice || "Estimated costs use configured model rates; official invoices appear in Google Cloud & Deepgram."}</span>
      </div>

      <StatGrid
        darkMode={darkMode}
        cards={[
          { label: "AI Requests", value: (t.aiRequests || 0).toLocaleString() },
          { label: "Gemini Input Tokens", value: (t.geminiInputTokens || 0).toLocaleString() },
          { label: "Gemini Output Tokens", value: (t.geminiOutputTokens || 0).toLocaleString() },
          { label: "Est. Total Cost (USD)", value: `$${(t.estimatedTotalCostUsd || 0).toFixed(4)}`, hint: `Gemini $${(t.estimatedGeminiCostUsd || 0).toFixed(4)} · Deepgram $${(t.estimatedDeepgramCostUsd || 0).toFixed(4)}` },
          { label: "Gemini Failures", value: t.geminiFailedCalls || 0 },
          { label: "Avg AI Latency", value: `${t.avgAiLatencyMs || 0} ms` },
          { label: "Deepgram Token Grants", value: t.deepgramTokenCalls || 0 },
          { label: "Deepgram Failures", value: t.deepgramFailedCalls || 0 },
        ]}
      />

      <MiniBarChart
        title="Daily AI Completions"
        points={series}
        color="#F5C518"
        darkMode={darkMode}
      />
    </div>
  );
};

export const WebsiteAnalyticsPanel: React.FC<{ data: any; darkMode: boolean }> = ({ data, darkMode }) => {
  const c = getColors(darkMode);
  const fb = data?.serverFunnelFallback || {};
  const hist = data?.historical;

  return (
    <div className="space-y-5">
      {!data?.ga4DataApiConfigured ? (
        <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-xs space-y-1.5">
          <div className="font-bold flex items-center gap-1.5 text-amber-500">
            <AlertTriangle size={14} /> GA4 Data API Not Connected ({data?.measurementId || "G-ENH2EC4X2F"})
          </div>
          <p className="m-0" style={{ color: c.text }}>
            {data?.message}
          </p>
        </div>
      ) : (
        <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-xs flex items-center gap-2 text-emerald-500 font-semibold">
          <CheckCircle2 size={15} /> Live GA4 Data API connected · Realtime Active Users: {data?.realtime?.activeUsers ?? 0}
        </div>
      )}

      {hist && (
        <StatGrid
          darkMode={darkMode}
          cards={[
            { label: "GA4 Active Users", value: hist.activeUsers },
            { label: "GA4 New Users", value: hist.newUsers },
            { label: "GA4 Page Views", value: hist.pageViews },
            { label: "GA4 Sessions", value: hist.sessions },
          ]}
        />
      )}

      <StatGrid
        darkMode={darkMode}
        cards={[
          { label: "Server Funnel Page Views", value: fb.pageViews || 0 },
          { label: "Video Starts", value: fb.videoPlays || 0 },
          { label: "Checkout Clicks", value: fb.checkoutClicks || 0 },
          { label: "Installer Downloads", value: fb.downloadClicks || 0 },
        ]}
      />

      {hist?.trafficSources && hist.trafficSources.length > 0 && (
        <div className="rounded-2xl p-4" style={{ background: c.surface, border: `1px solid ${c.border}` }}>
          <h4 className="text-sm font-bold m-0 mb-3" style={{ color: c.text }}>Top Traffic Channels (GA4)</h4>
          <div className="space-y-2 text-xs">
            {hist.trafficSources.map((row: any) => (
              <div key={row.channel} className="flex justify-between pb-1.5 border-b" style={{ borderColor: c.border }}>
                <span>{row.channel}</span>
                <strong>{row.sessions} sessions · {row.users} users</strong>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const DesktopAnalyticsPanel: React.FC<{ data: any; darkMode: boolean }> = ({ data, darkMode }) => {
  const c = getColors(darkMode);
  const t = data?.totals || {};
  const versions = Object.entries(data?.versionDistribution || {}).map(([label, val], i) => ({
    label,
    value: Number(val || 0),
    color: ["#F5C518", "#3B82F6", "#10B981", "#6366F1"][i % 4],
  }));

  return (
    <div className="space-y-5">
      <div className="p-3.5 rounded-xl text-xs space-y-1" style={{ background: c.surfaceAlt, border: `1px solid ${c.border}`, color: c.sub }}>
        <div><strong>Metric Definitions:</strong> {data?.metricDefinitions?.distinctInstallIds}</div>
      </div>

      <StatGrid
        darkMode={darkMode}
        cards={[
          { label: "Total App Launches", value: t.totalLaunches || 0 },
          { label: "Active Auth Desktop Users", value: t.activeAuthenticatedDesktopUsers || 0 },
          { label: "Distinct Install IDs", value: t.distinctDesktopClients || 0 },
          { label: "Avg Session Duration", value: `${Math.round((t.avgSessionDurationSeconds || 0) / 60)} min` },
          { label: "Toolbar Opens", value: t.toolbarOpens || 0 },
          { label: "Audio Starts", value: t.audioStarts || 0 },
          { label: "Screenshot Solves", value: t.screenshotSolves || 0 },
          { label: "AI Answers Generated", value: t.aiAnswersGenerated || 0 },
        ]}
      />

      {versions.length > 0 && (
        <RatioBarCard title="App Version Launch Distribution" items={versions} darkMode={darkMode} />
      )}
    </div>
  );
};

export const SettingsPanel: React.FC<{
  data: any;
  onSave: (updates: Record<string, unknown>) => Promise<void>;
  darkMode: boolean;
}> = ({ data, onSave, darkMode }) => {
  const c = getColors(darkMode);
  const s = data?.settings || {};
  const tc = s.trialConfig || {};
  const sec = data?.securityStatus || {};
  const [timezone, setTimezone] = useState(s.reportingTimezone || "Asia/Kolkata");
  const [threshold, setThreshold] = useState(String(s.apiUsageAlertThreshold || 5000));
  const [costAlert, setCostAlert] = useState(String(s.dailyCostAlertUsd || 25));
  const [retention, setRetention] = useState(String(s.dataRetentionDays || 90));
  const [trialEnabled, setTrialEnabled] = useState<boolean>(tc.enabled !== false);
  const [trialMinutes, setTrialMinutes] = useState(String(Math.round((tc.durationSeconds || 600) / 60)));
  const [trialSolves, setTrialSolves] = useState(String(tc.screenSolvesQuota ?? 5));
  const [trialValidityDays, setTrialValidityDays] = useState(String(tc.validityDays || 7));
  const [trialCooldownDays, setTrialCooldownDays] = useState(String(tc.cooldownDays || 7));
  const [trialDeviceCheck, setTrialDeviceCheck] = useState<boolean>(tc.requireDeviceCheck !== false);

  return (
    <div className="space-y-5">
      <StatGrid
        darkMode={darkMode}
        cards={[
          { label: "Admin UIDs Configured", value: sec.adminUidCount || 0 },
          { label: "Admin Email Allowlist", value: sec.adminEmailCount || 0, hint: (sec.adminEmailPreview || []).join(", ") },
          { label: "GA4 Measurement Protocol", value: sec.ga4MeasurementProtocolSecretConfigured ? "Active" : "Missing Secret" },
          { label: "GA4 Data API", value: sec.ga4DataApiPropertyConfigured ? "Connected" : "Needs GA4_PROPERTY_ID" },
        ]}
      />

      <div className="rounded-2xl p-5 space-y-4" style={{ background: c.surface, border: `1px solid ${c.border}` }}>
        <h4 className="text-sm font-bold m-0" style={{ color: c.text }}>Reporting &amp; Threshold Configuration</h4>
        <div className="grid sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold mb-1" style={{ color: c.sub }}>Reporting Timezone</label>
            <input
              type="text"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border"
              style={{ background: c.surfaceAlt, borderColor: c.border, color: c.text }}
            />
          </div>
          <div>
            <label className="block font-semibold mb-1" style={{ color: c.sub }}>Daily API Usage Alert Threshold</label>
            <input
              type="number"
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border"
              style={{ background: c.surfaceAlt, borderColor: c.border, color: c.text }}
            />
          </div>
          <div>
            <label className="block font-semibold mb-1" style={{ color: c.sub }}>Daily Cost Alert (USD)</label>
            <input
              type="number"
              value={costAlert}
              onChange={(e) => setCostAlert(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border"
              style={{ background: c.surfaceAlt, borderColor: c.border, color: c.text }}
            />
          </div>
          <div>
            <label className="block font-semibold mb-1" style={{ color: c.sub }}>Log Retention (Days)</label>
            <input
              type="number"
              value={retention}
              onChange={(e) => setRetention(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border"
              style={{ background: c.surfaceAlt, borderColor: c.border, color: c.text }}
            />
          </div>
        </div>

        <hr style={{ borderColor: c.border }} />
        <h4 className="text-sm font-bold m-0" style={{ color: c.text }}>Free Trial Controls (7-Day Return)</h4>
        <div className="grid sm:grid-cols-2 gap-4 text-xs">
          <label className="flex items-center gap-2 font-semibold cursor-pointer" style={{ color: c.text }}>
            <input
              type="checkbox"
              checked={trialEnabled}
              onChange={(e) => setTrialEnabled(e.target.checked)}
            />
            Enable Free Trial for Users
          </label>
          <label className="flex items-center gap-2 font-semibold cursor-pointer" style={{ color: c.text }}>
            <input
              type="checkbox"
              checked={trialDeviceCheck}
              onChange={(e) => setTrialDeviceCheck(e.target.checked)}
            />
            Enforce 7-Day Device Cooldown
          </label>
          <div>
            <label className="block font-semibold mb-1" style={{ color: c.sub }}>Trial Duration (Minutes)</label>
            <input
              type="number"
              min={1}
              max={120}
              value={trialMinutes}
              onChange={(e) => setTrialMinutes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border"
              style={{ background: c.surfaceAlt, borderColor: c.border, color: c.text }}
            />
          </div>
          <div>
            <label className="block font-semibold mb-1" style={{ color: c.sub }}>AI Screen Solves Quota</label>
            <input
              type="number"
              min={0}
              max={500}
              value={trialSolves}
              onChange={(e) => setTrialSolves(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border"
              style={{ background: c.surfaceAlt, borderColor: c.border, color: c.text }}
            />
          </div>
          <div>
            <label className="block font-semibold mb-1" style={{ color: c.sub }}>Trial Validity (Days)</label>
            <input
              type="number"
              min={1}
              max={90}
              value={trialValidityDays}
              onChange={(e) => setTrialValidityDays(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border"
              style={{ background: c.surfaceAlt, borderColor: c.border, color: c.text }}
            />
          </div>
          <div>
            <label className="block font-semibold mb-1" style={{ color: c.sub }}>Return Cooldown (Days)</label>
            <input
              type="number"
              min={1}
              max={365}
              value={trialCooldownDays}
              onChange={(e) => setTrialCooldownDays(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border"
              style={{ background: c.surfaceAlt, borderColor: c.border, color: c.text }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            onSave({
              reportingTimezone: timezone,
              apiUsageAlertThreshold: Number(threshold) || 5000,
              dailyCostAlertUsd: Number(costAlert) || 25,
              dataRetentionDays: Number(retention) || 90,
              trialConfig: {
                enabled: trialEnabled,
                durationSeconds: Math.max(1, Number(trialMinutes) || 10) * 60,
                screenSolvesQuota: Math.max(0, Number(trialSolves) || 5),
                validityDays: Math.max(1, Number(trialValidityDays) || 7),
                cooldownDays: Math.max(1, Number(trialCooldownDays) || 7),
                requireDeviceCheck: trialDeviceCheck,
              },
              reason: "Admin settings update",
            })
          }
          className="px-5 py-2.5 rounded-xl font-bold text-xs bg-[#F5C518] text-[#171A1F] border-0 cursor-pointer"
        >
          Save Configuration
        </button>
      </div>
    </div>
  );
};
