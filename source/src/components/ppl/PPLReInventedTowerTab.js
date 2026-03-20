import React, { useState } from "react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Plug,
  Activity,
  Wrench,
  XCircle,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  productHealth,
  ctSLOs,
  keyMetrics,
  anomalies,
  ctRuns,
  connectorEvents,
  connectorDenials,
  toolEvents,
  exportDenied,
  exportDeniedTrend,
  memoryLatency,
  memoryDenials,
  memoryDenyTrend,
  getRunTimeline,
} from "@/data/controlTowerMockData";

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

const towerStatusStyle = (light) => ({
  healthy: {
    color: light ? "hsl(152 69% 30%)" : "hsl(152 69% 40%)",
    bg: light ? "hsl(152 69% 40% / 0.08)" : "hsl(152 69% 40% / 0.12)",
  },
  degraded: {
    color: light ? "hsl(38 80% 40%)" : "hsl(38 92% 50%)",
    bg: light ? "hsl(38 92% 50% / 0.08)" : "hsl(38 92% 50% / 0.12)",
  },
  incident: {
    color: light ? "hsl(0 72% 46%)" : "hsl(0 72% 51%)",
    bg: light ? "hsl(0 72% 51% / 0.08)" : "hsl(0 72% 51% / 0.12)",
  },
});

const sevColorMap = { critical: "#ef4444", high: "#f59e0b", warning: "#f59e0b", info: "#3b82f6" };

/* ── Sparkline helper ── */
/**
 * @param {object} props
 * @param {number[]} props.data
 * @param {string} [props.color]
 */
function Spark({ data, color = "hsl(198,100%,44%)" }) {
  const max = Math.max(...data, 1);
  const h = 20, w = 70;
  const pts = data.map((val, i) => `${(i / (data.length - 1)) * w},${h - (val / max) * h}`).join(" ");
  return <svg width={w} height={h}><polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" /></svg>;
}

/* ── Tower Tab ── */
/**
 * @typedef {(
 *   | { type: 'connector', id: string }
 *   | { type: 'tool', id: string }
 *   | { type: 'anomaly', id: string }
 *   | { type: 'run', id: string }
 *   | null
 * )} TowerDrilldown
 */

/**
 * @param {object} props
 * @param {boolean} props.light
 */
export default function TowerTab({ light }) {
  const v = (n) => `hsl(var(${n}))`;
  const { t: tr } = useTranslation();
  const ss = towerStatusStyle(light);
  const gridStroke = light ? "hsl(200 14% 88%)" : "hsl(218,18%,17%)";
  const tickFill = light ? "hsl(200,10%,52%)" : "hsl(215,12%,42%)";
  const tooltipBg = light ? "#fff" : "hsl(220,20%,10%)";
  const tooltipBorder = light ? "hsl(200,14%,88%)" : "hsl(218,18%,17%)";
  const tooltipColor = light ? "hsl(210,30%,12%)" : "hsl(210,25%,92%)";
  const failedRuns = ctRuns.filter(r => r.status === "failed");
  const topFailing = [...toolEvents].sort((a, b) => b.error_rate - a.error_rate).slice(0, 5);
  const [drilldown, setDrilldown] = useState(null);

  if (drilldown) {
    return (
      <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.2 }}>
        <button onClick={() => setDrilldown(null)} className="inline-flex items-center gap-1.5 text-sm mb-6 transition-colors hover:opacity-80" style={{ color: v("--tw-text-muted") }}>
          <ArrowLeft className="h-4 w-4" /> {tr("common.backToOverview", { defaultValue: "Back to overview" })}
        </button>
        {drilldown.type === "connector" && <TowerConnectorDetail connectorId={drilldown.id} />}
        {drilldown.type === "tool" && <TowerToolDetail toolId={drilldown.id} />}
        {drilldown.type === "anomaly" && <TowerAnomalyDetail anomalyId={drilldown.id} />}
        {drilldown.type === "run" && <TowerRunDetail runId={drilldown.id} />}
      </motion.div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold" style={{ color: v("--tw-text") }}>
        {tr("ppl.tower.overviewTitle", { defaultValue: "Control Tower — Platform Overview" })}
      </h2>

      {/* Product health */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {productHealth.map(p => {
          const st = ss[p.status];
          const statusLabel = tr(`ppl.tower.health.${p.status}`, { defaultValue: p.status }).toUpperCase();
          return (
            <div key={p.product} className="rounded-lg p-4" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
              <div className="flex items-center gap-2 mb-2">
                <Activity className="h-4 w-4" style={{ color: st.color }} />
                <span className="text-xs font-medium" style={{ color: v("--tw-text") }}>{p.product}</span>
              </div>
              <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold" style={{ color: st.color, backgroundColor: st.bg }}>{statusLabel}</span>
              <div className="text-[9px] mt-2" style={{ color: v("--tw-text-muted") }}>{p.detail}</div>
              <div className="text-[8px] mt-1" style={{ color: v("--tw-text-muted") }}>
                {tr("common.updated", { defaultValue: "Updated" })} {new Date(p.last_updated).toLocaleTimeString()}
              </div>
            </div>
          );
        })}
      </div>

      {/* SLOs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {ctSLOs.map(s => {
          const cv = s.status === "ok" ? "--tw-success" : s.status === "warn" ? "--tw-warning" : "--tw-error";
          return (
            <div key={s.name} className="rounded-lg p-4" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid hsl(var(${cv}-muted))` }}>
              <div className="text-[10px] mb-0.5" style={{ color: v("--tw-text-muted") }}>{s.product}</div>
              <div className="text-xs font-medium mb-1" style={{ color: v("--tw-text-secondary") }}>{s.name}</div>
              <div className="text-xl font-bold font-mono" style={{ color: v(cv) }}>{s.current}{s.unit}</div>
              <div className="text-[10px] mt-1" style={{ color: v("--tw-text-muted") }}>
                {tr("common.target", { defaultValue: "Target" })}: {s.target}
              </div>
            </div>
          );
        })}
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: tr("common.totalRuns", { defaultValue: "Total Runs" }), value: keyMetrics.total_runs.toLocaleString(), cv: "--tw-text" },
          { label: tr("ppl.tower.connectorCalls", { defaultValue: "Connector Calls" }), value: keyMetrics.total_connector_calls.toLocaleString(), cv: "--tw-text" },
          { label: tr("ppl.tower.toolInvocations", { defaultValue: "Tool Invocations" }), value: keyMetrics.total_tool_invocations.toLocaleString(), cv: "--tw-text" },
          { label: tr("ppl.tower.policyDenials", { defaultValue: "Policy Denials" }), value: keyMetrics.policy_denials, cv: "--tw-warning" },
          { label: tr("ppl.tower.residencyDenials", { defaultValue: "Residency Denials" }), value: keyMetrics.residency_denials, cv: keyMetrics.residency_denials > 0 ? "--tw-error" : "--tw-success" },
        ].map(m => (
          <div key={m.label} className="rounded-lg p-4" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
            <div className="text-[10px] mb-1" style={{ color: v("--tw-text-muted") }}>{m.label}</div>
            <div className="text-xl font-bold font-mono" style={{ color: v(m.cv) }}>{m.value}</div>
          </div>
        ))}
      </div>

      {/* Anomalies */}
      <div className="rounded-lg overflow-hidden" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
        <div className="px-5 py-3" style={{ borderBottom: `1px solid ${v("--tw-border")}` }}>
          <h3 className="text-sm font-medium" style={{ color: v("--tw-text-secondary") }}>
            {tr("ppl.tower.activeAnomalies", { defaultValue: "Active Anomalies" })}
          </h3>
        </div>
        <div>
          {anomalies.slice(0, 10).map(a => (
            <div key={a.id} onClick={() => setDrilldown({ type: "anomaly", id: a.id })}
              className="px-5 py-3 flex items-start gap-3 cursor-pointer transition-colors"
              style={{ borderBottom: `1px solid ${v("--tw-border-subtle")}` }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = light ? "hsl(200 14% 96%)" : "hsl(220 20% 12%)")}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = "transparent")}>
              {a.severity === "critical" ? <XCircle className="h-4 w-4 mt-0.5 shrink-0" style={{ color: sevColorMap[a.severity] }} /> :
               a.severity === "high" ? <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" style={{ color: sevColorMap[a.severity] }} /> :
               <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" style={{ color: sevColorMap[a.severity] }} />}
              <div className="flex-1 min-w-0">
                <div className="text-xs" style={{ color: v("--tw-text") }}>{a.summary}</div>
                <div className="flex gap-3 mt-1 text-[10px]" style={{ color: v("--tw-text-muted") }}>
                  <span className="px-1.5 py-0.5 rounded font-medium"
                    style={{ backgroundColor: sevColorMap[a.severity] + "20", color: sevColorMap[a.severity] }}>{a.severity}</span>
                  <span>{new Date(a.detected_at).toLocaleTimeString()}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Connector Posture ── */}
      <h3 className="text-base font-semibold pt-2" style={{ color: v("--tw-text") }}>
        {tr("ppl.tower.connectorPosture", { defaultValue: "Connector Posture" })}
      </h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {connectorEvents.slice(0, 4).map(c => {
          const hc = c.health === "healthy" ? "--tw-success" : c.health === "degraded" ? "--tw-warning" : "--tw-error";
          const healthLabel = tr(`ppl.tower.health.${c.health}`, { defaultValue: c.health }).toUpperCase();
          return (
            <div key={c.connector_id} onClick={() => setDrilldown({ type: "connector", id: c.connector_id })}
              className="rounded-lg p-4 cursor-pointer transition-all hover:scale-[1.02]"
              style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono font-medium" style={{ color: v("--tw-text") }}>{c.connector_id}</span>
                <span className="text-[9px] px-1.5 py-0.5 rounded font-semibold" style={{ color: v(hc), backgroundColor: `hsl(var(${hc}-muted))` }}>{healthLabel}</span>
              </div>
              <Spark data={c.sparkline} />
              <div className="text-[9px] mt-1" style={{ color: v("--tw-text-muted") }}>
                {c.invocations.toLocaleString()} {tr("common.calls", { defaultValue: "calls" })} · {c.failure_rate}%{" "}
                {tr("common.fail", { defaultValue: "fail" })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-lg overflow-hidden" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
        <div className="px-5 py-3" style={{ borderBottom: `1px solid ${v("--tw-border")}` }}>
          <h3 className="text-sm font-medium" style={{ color: v("--tw-text-secondary") }}>
            {tr("ppl.tower.connectorFailureRates", { defaultValue: "Connector Failure Rates" })}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr style={{ borderBottom: `1px solid ${v("--tw-border")}`, color: v("--tw-text-muted") }}>
                {[
                  { key: "common.connector", dv: "Connector" },
                  { key: "common.version", dv: "Version" },
                  { key: "common.invocations", dv: "Invocations" },
                  { key: "common.failures", dv: "Failures" },
                  { key: "common.ratePct", dv: "Rate %" },
                  { key: "common.http429s", dv: "429s" },
                  { key: "common.lastError", dv: "Last Error" },
                ].map(h => <th key={h.key} className="text-left px-4 py-2.5 font-medium">{tr(h.key, { defaultValue: h.dv })}</th>)}
              </tr>
            </thead>
            <tbody>
              {connectorEvents.map(c => (
                <tr key={c.connector_id} className="cursor-pointer transition-colors"
                  onClick={() => setDrilldown({ type: "connector", id: c.connector_id })}
                  style={{ borderBottom: `1px solid ${v("--tw-border-subtle")}` }}
                  onMouseEnter={e => (e.currentTarget.style.backgroundColor = light ? "hsl(200 14% 96%)" : "hsl(220 20% 12%)")}
                  onMouseLeave={e => (e.currentTarget.style.backgroundColor = "transparent")}>
                  <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-text") }}>{c.connector_id}</td>
                  <td className="px-4 py-2.5" style={{ color: v("--tw-text-secondary") }}>{c.version}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-text") }}>{c.invocations.toLocaleString()}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-error") }}>{c.failures}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: c.failure_rate > 1 ? v("--tw-error") : v("--tw-success") }}>{c.failure_rate}%</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-text-secondary") }}>{c.throttle_429}</td>
                  <td className="px-4 py-2.5 text-[10px]" style={{ color: c.last_error ? v("--tw-error") : v("--tw-text-muted") }}>
                    {c.last_error || tr("common.none", { defaultValue: "None" })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-lg overflow-hidden" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
        <div className="px-5 py-3" style={{ borderBottom: `1px solid ${v("--tw-border")}` }}>
          <h3 className="text-sm font-medium" style={{ color: v("--tw-text-secondary") }}>
            {tr("ppl.tower.recentConnectorDenials", { defaultValue: "Recent Connector Denials" })}
          </h3>
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr style={{ borderBottom: `1px solid ${v("--tw-border")}`, color: v("--tw-text-muted") }}>
              {[
                { key: "common.timestamp", dv: "Timestamp" },
                { key: "common.tenant", dv: "Tenant" },
                { key: "common.connector", dv: "Connector" },
                { key: "common.operation", dv: "Operation" },
                { key: "common.reason", dv: "Reason" },
              ].map(h => <th key={h.key} className="text-left px-4 py-2.5 font-medium">{tr(h.key, { defaultValue: h.dv })}</th>)}
            </tr>
          </thead>
          <tbody>
            {connectorDenials.map((d, i) => (
              <tr key={i} style={{ borderBottom: `1px solid ${v("--tw-border-subtle")}` }}>
                <td className="px-4 py-2.5" style={{ color: v("--tw-text-secondary") }}>{new Date(d.timestamp).toLocaleString()}</td>
                <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-text") }}>{d.tenant_id}</td>
                <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-text") }}>{d.connector_id}</td>
                <td className="px-4 py-2.5" style={{ color: v("--tw-text-secondary") }}>{d.operation}</td>
                <td className="px-4 py-2.5">
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-medium" style={{
                    color: d.reason === "residency_denied" ? v("--tw-error") : d.reason === "policy_denied" ? v("--tw-warning") : v("--tw-neutral"),
                    backgroundColor: d.reason === "residency_denied" ? `hsl(var(--tw-error-muted))` : d.reason === "policy_denied" ? `hsl(var(--tw-warning-muted))` : `hsl(var(--tw-neutral-muted))`,
                  }}>{tr(`ppl.tower.denialReason.${d.reason}`, { defaultValue: d.reason.replaceAll("_", " ") })}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Tool Posture ── */}
      <h3 className="text-base font-semibold pt-2" style={{ color: v("--tw-text") }}>
        {tr("ppl.tower.toolPosture", { defaultValue: "Tool Posture" })}
      </h3>
      <div className="rounded-lg overflow-hidden" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
        <div className="px-5 py-3" style={{ borderBottom: `1px solid ${v("--tw-border")}` }}>
          <h3 className="text-sm font-medium" style={{ color: v("--tw-text-secondary") }}>
            {tr("ppl.tower.toolErrorRates", { defaultValue: "Tool Error Rates" })}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr style={{ borderBottom: `1px solid ${v("--tw-border")}`, color: v("--tw-text-muted") }}>
                {[
                  { key: "common.tool", dv: "Tool", alignRight: false },
                  { key: "common.version", dv: "Version", alignRight: false },
                  { key: "common.invocations", dv: "Invocations", alignRight: true },
                  { key: "common.errors", dv: "Errors", alignRight: true },
                  { key: "common.errorRatePct", dv: "Error Rate %", alignRight: true },
                ].map((h) => (
                  <th key={h.key} className={`${h.alignRight ? "text-right" : "text-left"} px-4 py-2.5 font-medium`}>{tr(h.key, { defaultValue: h.dv })}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {toolEvents.map(t => (
                <tr key={t.tool_id} className="cursor-pointer transition-colors"
                  onClick={() => setDrilldown({ type: "tool", id: t.tool_id })}
                  style={{ borderBottom: `1px solid ${v("--tw-border-subtle")}` }}
                  onMouseEnter={e => (e.currentTarget.style.backgroundColor = light ? "hsl(200 14% 96%)" : "hsl(220 20% 12%)")}
                  onMouseLeave={e => (e.currentTarget.style.backgroundColor = "transparent")}>
                  <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-text") }}>{t.tool_id}</td>
                  <td className="px-4 py-2.5" style={{ color: v("--tw-text-secondary") }}>{t.version}</td>
                  <td className="px-4 py-2.5 text-right font-mono" style={{ color: v("--tw-text") }}>{t.invocations.toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right font-mono" style={{ color: v("--tw-error") }}>{t.errors}</td>
                  <td className="px-4 py-2.5 text-right font-mono" style={{ color: t.error_rate > 2 ? v("--tw-error") : t.error_rate > 1 ? v("--tw-warning") : v("--tw-success") }}>{t.error_rate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="rounded-lg p-5" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
          <h3 className="text-sm font-medium mb-4" style={{ color: v("--tw-text-secondary") }}>
            {tr("ppl.tower.exportDeniedTrend7d", { defaultValue: "Export-Denied Trend (7d)" })}
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={exportDeniedTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
              <XAxis dataKey="day" tick={{ fill: tickFill, fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: tickFill, fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ backgroundColor: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: 8, fontSize: 12, color: tooltipColor }} />
              <Line type="monotone" dataKey="count" stroke="#ef4444" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-lg overflow-hidden" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
          <div className="px-5 py-3" style={{ borderBottom: `1px solid ${v("--tw-border")}` }}>
            <h3 className="text-sm font-medium" style={{ color: v("--tw-text-secondary") }}>
              {tr("ppl.tower.topFailingTools", { defaultValue: "Top Failing Tools" })}
            </h3>
          </div>
          <div className="p-4 space-y-3">
            {topFailing.map(t => (
              <div key={t.tool_id} className="flex items-center gap-3 cursor-pointer hover:opacity-80" onClick={() => setDrilldown({ type: "tool", id: t.tool_id })}>
                <span className="text-xs font-mono flex-1" style={{ color: v("--tw-text") }}>{t.tool_id}</span>
                <div className="w-24 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: v("--tw-bg-elevated") }}>
                  <div className="h-full rounded-full" style={{ width: `${Math.min(t.error_rate * 20, 100)}%`, backgroundColor: t.error_rate > 2 ? v("--tw-error") : v("--tw-warning") }} />
                </div>
                <span className="text-xs font-mono w-12 text-right" style={{ color: t.error_rate > 2 ? v("--tw-error") : v("--tw-warning") }}>{t.error_rate}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Memory Posture ── */}
      <h3 className="text-base font-semibold pt-2" style={{ color: v("--tw-text") }}>
        {tr("ppl.tower.memoryPosture", { defaultValue: "Memory Posture" })}
      </h3>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {memoryLatency.map(m => (
          <div key={m.region} className="rounded-lg p-4" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
            <div className="text-xs font-medium mb-2" style={{ color: v("--tw-text") }}>{m.region}</div>
            <Spark data={m.sparkline} color={m.p99 > 250 ? "hsl(0,72%,51%)" : "hsl(198,100%,44%)"} />
            <div className="flex gap-3 mt-2 text-[10px]" style={{ color: v("--tw-text-muted") }}>
              <span>p50: <span className="font-mono" style={{ color: v("--tw-text") }}>{m.p50}ms</span></span>
              <span>p95: <span className="font-mono" style={{ color: v("--tw-text") }}>{m.p95}ms</span></span>
              <span>p99: <span className="font-mono" style={{ color: m.p99 > 250 ? v("--tw-error") : v("--tw-success") }}>{m.p99}ms</span></span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="rounded-lg p-5" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
          <h3 className="text-sm font-medium mb-4" style={{ color: v("--tw-text-secondary") }}>
            {tr("ppl.tower.memoryDenyRate7d", { defaultValue: "Memory Deny Rate (7d)" })}
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={memoryDenyTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
              <XAxis dataKey="day" tick={{ fill: tickFill, fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: tickFill, fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ backgroundColor: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: 8, fontSize: 12, color: tooltipColor }} />
              <Line type="monotone" dataKey="denials" stroke="#f59e0b" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-lg overflow-hidden" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
          <div className="px-5 py-3" style={{ borderBottom: `1px solid ${v("--tw-border")}` }}>
            <h3 className="text-sm font-medium" style={{ color: v("--tw-text-secondary") }}>
              {tr("ppl.tower.recentMemoryDenials", { defaultValue: "Recent Memory Denials" })}
            </h3>
          </div>
          <table className="w-full text-xs">
            <thead>
              <tr style={{ borderBottom: `1px solid ${v("--tw-border")}`, color: v("--tw-text-muted") }}>
                {[
                  { key: "common.timestamp", dv: "Timestamp" },
                  { key: "common.tenant", dv: "Tenant" },
                  { key: "common.operation", dv: "Operation" },
                  { key: "common.reason", dv: "Reason" },
                ].map(h => <th key={h.key} className="text-left px-4 py-2.5 font-medium">{tr(h.key, { defaultValue: h.dv })}</th>)}
              </tr>
            </thead>
            <tbody>
              {memoryDenials.map((d, i) => (
                <tr key={i} style={{ borderBottom: `1px solid ${v("--tw-border-subtle")}` }}>
                  <td className="px-4 py-2.5" style={{ color: v("--tw-text-secondary") }}>{new Date(d.timestamp).toLocaleTimeString()}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-text") }}>{d.tenant_id}</td>
                  <td className="px-4 py-2.5" style={{ color: v("--tw-text-secondary") }}>{d.operation}</td>
                  <td className="px-4 py-2.5" style={{ color: v("--tw-warning") }}>
                    {tr(`ppl.tower.denialReason.${d.reason}`, { defaultValue: d.reason.replaceAll("_", " ") })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Recent Failed Runs ── */}
      <h3 className="text-base font-semibold pt-2" style={{ color: v("--tw-text") }}>
        {tr("ppl.tower.recentFailedRuns", { defaultValue: "Recent Failed Runs" })}
      </h3>
      <div className="rounded-lg overflow-hidden" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr style={{ borderBottom: `1px solid ${v("--tw-border")}`, color: v("--tw-text-muted") }}>
                {[
                  { key: "common.runId", dv: "Run ID" },
                  { key: "common.workflow", dv: "Workflow" },
                  { key: "common.tenant", dv: "Tenant" },
                  { key: "common.region", dv: "Region" },
                  { key: "common.failedAt", dv: "Failed At" },
                  { key: "common.trace", dv: "Trace" },
                ].map(h => <th key={h.key} className="text-left px-4 py-2.5 font-medium">{tr(h.key, { defaultValue: h.dv })}</th>)}
              </tr>
            </thead>
            <tbody>
              {failedRuns.slice(0, 10).map(r => (
                <tr key={r.run_id} className="cursor-pointer transition-colors"
                  onClick={() => setDrilldown({ type: "run", id: r.run_id })}
                  style={{ borderBottom: `1px solid ${v("--tw-border-subtle")}` }}
                  onMouseEnter={e => (e.currentTarget.style.backgroundColor = light ? "hsl(200 14% 96%)" : "hsl(220 20% 12%)")}
                  onMouseLeave={e => (e.currentTarget.style.backgroundColor = "transparent")}>
                  <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-accent-text") }}>{r.run_id.slice(0, 14)}…</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-text") }}>{r.workflow_id}</td>
                  <td className="px-4 py-2.5" style={{ color: v("--tw-text-secondary") }}>{r.tenant_id}</td>
                  <td className="px-4 py-2.5" style={{ color: v("--tw-text-secondary") }}>{r.region}</td>
                  <td className="px-4 py-2.5" style={{ color: v("--tw-text-muted") }}>{r.failed_at ? new Date(r.failed_at).toLocaleString() : "–"}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-text-muted") }}>{r.trace_id.slice(0, 16)}…</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ── Tower Connector Detail ── */
/**
 * @param {object} props
 * @param {string} props.connectorId
 * @param {boolean} props.light
 */
function TowerConnectorDetail({ connectorId }) {
  const v = (n) => `hsl(var(${n}))`;
  const { t: tr } = useTranslation();
  const connector = connectorEvents.find(c => c.connector_id === connectorId);
  const denials = connectorDenials.filter(d => d.connector_id === connectorId);
  const relatedAnomalies = anomalies.filter(a => a.link_section === "connectors" && a.summary.toLowerCase().includes(connectorId.toLowerCase()));

  if (!connector) return <div style={{ color: v("--tw-text-muted") }}>{tr("ppl.tower.connectorNotFound", { defaultValue: "Connector not found" })}</div>;

  const hc = connector.health === "healthy" ? "--tw-success" : connector.health === "degraded" ? "--tw-warning" : "--tw-error";

  return (
    <div className="space-y-6">
      <div className="rounded-lg p-5" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Plug className="h-5 w-5" style={{ color: v(hc) }} />
            <h2 className="text-lg font-mono font-semibold" style={{ color: v("--tw-text") }}>{connector.connector_id}</h2>
            <span className="text-[10px] px-2 py-0.5 rounded font-semibold" style={{ color: v(hc), backgroundColor: `hsl(var(${hc}-muted))` }}>{connector.health.toUpperCase()}</span>
          </div>
          <span className="text-xs" style={{ color: v("--tw-text-muted") }}>v{connector.version.replace("v", "")}</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { label: tr("common.invocations", { defaultValue: "Invocations" }), value: connector.invocations.toLocaleString(), cv: "--tw-text" },
            { label: tr("common.failures", { defaultValue: "Failures" }), value: connector.failures, cv: "--tw-error" },
            { label: tr("common.failureRate", { defaultValue: "Failure Rate" }), value: `${connector.failure_rate}%`, cv: connector.failure_rate > 1 ? "--tw-error" : "--tw-success" },
            { label: tr("common.throttles429", { defaultValue: "429 Throttles" }), value: connector.throttle_429, cv: "--tw-warning" },
            { label: tr("common.lastError", { defaultValue: "Last Error" }), value: connector.last_error || tr("common.none", { defaultValue: "None" }), cv: connector.last_error ? "--tw-error" : "--tw-success" },
          ].map(m => (
            <div key={m.label}>
              <div className="text-[10px] mb-0.5" style={{ color: v("--tw-text-muted") }}>{m.label}</div>
              <div className="text-sm font-bold font-mono" style={{ color: v(m.cv) }}>{m.value}</div>
            </div>
          ))}
        </div>
        <div className="mt-4"><Spark data={connector.sparkline} /></div>
      </div>

      {denials.length > 0 && (
        <div className="rounded-lg overflow-hidden" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
          <div className="px-5 py-3" style={{ borderBottom: `1px solid ${v("--tw-border")}` }}>
            <h3 className="text-sm font-medium" style={{ color: v("--tw-text-secondary") }}>
              {tr("ppl.tower.recentDenials", { defaultValue: "Recent Denials" })} ({denials.length})
            </h3>
          </div>
          <table className="w-full text-xs">
            <thead>
              <tr style={{ borderBottom: `1px solid ${v("--tw-border")}`, color: v("--tw-text-muted") }}>
                {[
                  { key: "common.timestamp", dv: "Timestamp" },
                  { key: "common.tenant", dv: "Tenant" },
                  { key: "common.operation", dv: "Operation" },
                  { key: "common.reason", dv: "Reason" },
                ].map(h => <th key={h.key} className="text-left px-4 py-2.5 font-medium">{tr(h.key, { defaultValue: h.dv })}</th>)}
              </tr>
            </thead>
            <tbody>
              {denials.map((d, i) => (
                <tr key={i} style={{ borderBottom: `1px solid ${v("--tw-border-subtle")}` }}>
                  <td className="px-4 py-2.5" style={{ color: v("--tw-text-secondary") }}>{new Date(d.timestamp).toLocaleString()}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-text") }}>{d.tenant_id}</td>
                  <td className="px-4 py-2.5" style={{ color: v("--tw-text-secondary") }}>{d.operation}</td>
                  <td className="px-4 py-2.5">
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-medium" style={{
                      color: d.reason === "residency_denied" ? v("--tw-error") : v("--tw-warning"),
                      backgroundColor: d.reason === "residency_denied" ? `hsl(var(--tw-error-muted))` : `hsl(var(--tw-warning-muted))`,
                    }}>{tr(`ppl.tower.denialReason.${d.reason}`, { defaultValue: d.reason.replaceAll("_", " ") })}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {relatedAnomalies.length > 0 && (
        <div className="rounded-lg overflow-hidden" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
          <div className="px-5 py-3" style={{ borderBottom: `1px solid ${v("--tw-border")}` }}>
            <h3 className="text-sm font-medium" style={{ color: v("--tw-text-secondary") }}>
              {tr("ppl.tower.relatedAnomalies", { defaultValue: "Related Anomalies" })}
            </h3>
          </div>
          {relatedAnomalies.map(a => (
            <div key={a.id} className="px-5 py-3" style={{ borderBottom: `1px solid ${v("--tw-border-subtle")}` }}>
              <div className="text-xs" style={{ color: v("--tw-text") }}>{a.summary}</div>
              <div className="flex gap-2 mt-1">
                <span className="px-1.5 py-0.5 rounded text-[10px] font-medium" style={{ backgroundColor: sevColorMap[a.severity] + "20", color: sevColorMap[a.severity] }}>{a.severity}</span>
                <span className="text-[10px]" style={{ color: v("--tw-text-muted") }}>{new Date(a.detected_at).toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Tower Tool Detail ── */
/**
 * @param {object} props
 * @param {string} props.toolId
 * @param {boolean} props.light
 */
function TowerToolDetail({ toolId }) {
  const v = (n) => `hsl(var(${n}))`;
  const { t: tr } = useTranslation();
  const tool = toolEvents.find(t => t.tool_id === toolId);
  const deniedExports = exportDenied.filter(e => e.tool_id === toolId);
  const relatedAnomalies = anomalies.filter(a => a.link_section === "tools" && a.summary.toLowerCase().includes(toolId.toLowerCase()));

  if (!tool) return <div style={{ color: v("--tw-text-muted") }}>{tr("ppl.tower.toolNotFound", { defaultValue: "Tool not found" })}</div>;

  const rateColor = tool.error_rate > 2 ? "--tw-error" : tool.error_rate > 1 ? "--tw-warning" : "--tw-success";

  return (
    <div className="space-y-6">
      <div className="rounded-lg p-5" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
        <div className="flex items-center gap-3 mb-4">
          <Wrench className="h-5 w-5" style={{ color: v(rateColor) }} />
          <h2 className="text-lg font-mono font-semibold" style={{ color: v("--tw-text") }}>{tool.tool_id}</h2>
          <span className="text-xs" style={{ color: v("--tw-text-muted") }}>{tool.version}</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: tr("common.invocations", { defaultValue: "Invocations" }), value: tool.invocations.toLocaleString(), cv: "--tw-text" },
            { label: tr("common.errors", { defaultValue: "Errors" }), value: tool.errors, cv: "--tw-error" },
            { label: tr("common.errorRate", { defaultValue: "Error Rate" }), value: `${tool.error_rate}%`, cv: rateColor },
            { label: tr("common.exportDenials", { defaultValue: "Export Denials" }), value: deniedExports.length, cv: deniedExports.length > 0 ? "--tw-warning" : "--tw-success" },
          ].map(m => (
            <div key={m.label}>
              <div className="text-[10px] mb-0.5" style={{ color: v("--tw-text-muted") }}>{m.label}</div>
              <div className="text-xl font-bold font-mono" style={{ color: v(m.cv) }}>{m.value}</div>
            </div>
          ))}
        </div>
      </div>

      {deniedExports.length > 0 && (
        <div className="rounded-lg overflow-hidden" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
          <div className="px-5 py-3" style={{ borderBottom: `1px solid ${v("--tw-border")}` }}>
            <h3 className="text-sm font-medium" style={{ color: v("--tw-text-secondary") }}>
              {tr("common.exportDenials", { defaultValue: "Export Denials" })}
            </h3>
          </div>
          <table className="w-full text-xs">
            <thead>
              <tr style={{ borderBottom: `1px solid ${v("--tw-border")}`, color: v("--tw-text-muted") }}>
                {[
                  { key: "common.timestamp", dv: "Timestamp" },
                  { key: "common.tenant", dv: "Tenant" },
                  { key: "common.artifact", dv: "Artifact" },
                  { key: "common.reason", dv: "Reason" },
                ].map(h => <th key={h.key} className="text-left px-4 py-2.5 font-medium">{tr(h.key, { defaultValue: h.dv })}</th>)}
              </tr>
            </thead>
            <tbody>
              {deniedExports.map((e, i) => (
                <tr key={i} style={{ borderBottom: `1px solid ${v("--tw-border-subtle")}` }}>
                  <td className="px-4 py-2.5" style={{ color: v("--tw-text-secondary") }}>{new Date(e.timestamp).toLocaleString()}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-text") }}>{e.tenant_id}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-text-secondary") }}>{e.artifact_ref}</td>
                  <td className="px-4 py-2.5" style={{ color: v("--tw-warning") }}>{e.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {relatedAnomalies.length > 0 && (
        <div className="rounded-lg overflow-hidden" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
          <div className="px-5 py-3" style={{ borderBottom: `1px solid ${v("--tw-border")}` }}>
            <h3 className="text-sm font-medium" style={{ color: v("--tw-text-secondary") }}>
              {tr("ppl.tower.relatedAnomalies", { defaultValue: "Related Anomalies" })}
            </h3>
          </div>
          {relatedAnomalies.map(a => (
            <div key={a.id} className="px-5 py-3" style={{ borderBottom: `1px solid ${v("--tw-border-subtle")}` }}>
              <div className="text-xs" style={{ color: v("--tw-text") }}>{a.summary}</div>
              <div className="flex gap-2 mt-1">
                <span className="px-1.5 py-0.5 rounded text-[10px] font-medium" style={{ backgroundColor: sevColorMap[a.severity] + "20", color: sevColorMap[a.severity] }}>{a.severity}</span>
                <span className="text-[10px]" style={{ color: v("--tw-text-muted") }}>{new Date(a.detected_at).toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Tower Anomaly Detail ── */
/**
 * @param {object} props
 * @param {string} props.anomalyId
 * @param {boolean} props.light
 */
function TowerAnomalyDetail({ anomalyId }) {
  const v = (n) => `hsl(var(${n}))`;
  const { t: tr } = useTranslation();
  const anomaly = anomalies.find(a => a.id === anomalyId);

  if (!anomaly) return <div style={{ color: v("--tw-text-muted") }}>{tr("ppl.tower.anomalyNotFound", { defaultValue: "Anomaly not found" })}</div>;

  // Find related data based on anomaly type
  const relatedConnectors = anomaly.link_section === "connectors" ? connectorEvents.filter(c => anomaly.summary.toLowerCase().includes(c.connector_id.toLowerCase())) : [];
  const relatedTools = anomaly.link_section === "tools" ? toolEvents.filter(t => anomaly.summary.toLowerCase().includes(t.tool_id.toLowerCase())) : [];

  return (
    <div className="space-y-6">
      <div className="rounded-lg p-5" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
        <div className="flex items-start gap-3 mb-4">
          {anomaly.severity === "critical" ? <XCircle className="h-5 w-5 shrink-0" style={{ color: sevColorMap[anomaly.severity] }} /> :
           anomaly.severity === "high" ? <AlertTriangle className="h-5 w-5 shrink-0" style={{ color: sevColorMap[anomaly.severity] }} /> :
           <AlertOctagon className="h-5 w-5 shrink-0" style={{ color: sevColorMap[anomaly.severity] }} />}
          <div className="flex-1">
            <h2 className="text-base font-semibold mb-1" style={{ color: v("--tw-text") }}>{anomaly.summary}</h2>
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold" style={{ backgroundColor: sevColorMap[anomaly.severity] + "20", color: sevColorMap[anomaly.severity] }}>{anomaly.severity.toUpperCase()}</span>
              <span className="text-[10px] px-2 py-0.5 rounded" style={{ backgroundColor: v("--tw-bg-elevated"), color: v("--tw-text-secondary") }}>{anomaly.type}</span>
              <span className="text-[10px] px-2 py-0.5 rounded" style={{ backgroundColor: v("--tw-bg-elevated"), color: v("--tw-text-secondary") }}>{anomaly.link_section}</span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div>
            <span style={{ color: v("--tw-text-muted") }}>{tr("common.rule", { defaultValue: "Rule" })}:</span>{" "}
            <span className="font-mono ml-1" style={{ color: v("--tw-text") }}>{anomaly.rule}</span>
          </div>
          <div>
            <span style={{ color: v("--tw-text-muted") }}>{tr("common.detected", { defaultValue: "Detected" })}:</span>{" "}
            <span className="ml-1" style={{ color: v("--tw-text") }}>{new Date(anomaly.detected_at).toLocaleString()}</span>
          </div>
          <div>
            <span style={{ color: v("--tw-text-muted") }}>{tr("common.section", { defaultValue: "Section" })}:</span>{" "}
            <span className="ml-1" style={{ color: v("--tw-text") }}>{anomaly.link_section}</span>
          </div>
          <div>
            <span style={{ color: v("--tw-text-muted") }}>{tr("common.id", { defaultValue: "ID" })}:</span>{" "}
            <span className="font-mono ml-1" style={{ color: v("--tw-text-muted") }}>{anomaly.id}</span>
          </div>
        </div>
      </div>

      {relatedConnectors.length > 0 && (
        <div className="rounded-lg overflow-hidden" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
          <div className="px-5 py-3" style={{ borderBottom: `1px solid ${v("--tw-border")}` }}>
            <h3 className="text-sm font-medium" style={{ color: v("--tw-text-secondary") }}>
              {tr("ppl.tower.relatedConnector", { defaultValue: "Related Connector" })}
            </h3>
          </div>
          {relatedConnectors.map(c => {
            const hc = c.health === "healthy" ? "--tw-success" : c.health === "degraded" ? "--tw-warning" : "--tw-error";
            return (
              <div key={c.connector_id} className="p-4">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-sm font-mono font-medium" style={{ color: v("--tw-text") }}>{c.connector_id}</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded font-semibold" style={{ color: v(hc), backgroundColor: `hsl(var(${hc}-muted))` }}>{c.health.toUpperCase()}</span>
                </div>
                <div className="grid grid-cols-4 gap-3 text-xs">
                  <div><span style={{ color: v("--tw-text-muted") }}>{tr("common.invocations", { defaultValue: "Invocations" })}</span><div className="font-mono font-bold" style={{ color: v("--tw-text") }}>{c.invocations.toLocaleString()}</div></div>
                  <div><span style={{ color: v("--tw-text-muted") }}>{tr("common.failures", { defaultValue: "Failures" })}</span><div className="font-mono font-bold" style={{ color: v("--tw-error") }}>{c.failures}</div></div>
                  <div><span style={{ color: v("--tw-text-muted") }}>{tr("common.rate", { defaultValue: "Rate" })}</span><div className="font-mono font-bold" style={{ color: v(c.failure_rate > 1 ? "--tw-error" : "--tw-success") }}>{c.failure_rate}%</div></div>
                  <div><span style={{ color: v("--tw-text-muted") }}>{tr("common.http429s", { defaultValue: "429s" })}</span><div className="font-mono font-bold" style={{ color: v("--tw-warning") }}>{c.throttle_429}</div></div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {relatedTools.length > 0 && (
        <div className="rounded-lg overflow-hidden" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
          <div className="px-5 py-3" style={{ borderBottom: `1px solid ${v("--tw-border")}` }}>
            <h3 className="text-sm font-medium" style={{ color: v("--tw-text-secondary") }}>
              {tr("ppl.tower.relatedTool", { defaultValue: "Related Tool" })}
            </h3>
          </div>
          {relatedTools.map(t => (
            <div key={t.tool_id} className="p-4">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-sm font-mono font-medium" style={{ color: v("--tw-text") }}>{t.tool_id}</span>
                <span className="text-xs" style={{ color: v("--tw-text-muted") }}>{t.version}</span>
              </div>
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div><span style={{ color: v("--tw-text-muted") }}>{tr("common.invocations", { defaultValue: "Invocations" })}</span><div className="font-mono font-bold" style={{ color: v("--tw-text") }}>{t.invocations.toLocaleString()}</div></div>
                <div><span style={{ color: v("--tw-text-muted") }}>{tr("common.errors", { defaultValue: "Errors" })}</span><div className="font-mono font-bold" style={{ color: v("--tw-error") }}>{t.errors}</div></div>
                <div><span style={{ color: v("--tw-text-muted") }}>{tr("common.errorRate", { defaultValue: "Error Rate" })}</span><div className="font-mono font-bold" style={{ color: v(t.error_rate > 2 ? "--tw-error" : t.error_rate > 1 ? "--tw-warning" : "--tw-success") }}>{t.error_rate}%</div></div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Tower Run Detail ── */
/**
 * @param {object} props
 * @param {string} props.runId
 * @param {boolean} props.light
 */
function TowerRunDetail({ runId }) {
  const v = (n) => `hsl(var(${n}))`;
  const { t: tr } = useTranslation();
  const run = ctRuns.find(r => r.run_id === runId);
  const timeline = getRunTimeline(runId);

  if (!run) return <div style={{ color: v("--tw-text-muted") }}>{tr("ppl.tower.runNotFound", { defaultValue: "Run not found" })}</div>;

  const statusColor = run.status === "failed" ? "#ef4444" : run.status === "succeeded" ? "#22a55e" : run.status === "running" ? "#3b82f6" : "#6b7a90";
  const sourceColors = { Hub: "#3b82f6", Tools: "#f59e0b", Connectors: "#8b5cf6", Memory: "#22a55e" };

  return (
    <div className="space-y-6">
      <div className="rounded-lg p-5" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
        <div className="flex items-center gap-3 mb-3">
          <h2 className="text-lg font-mono" style={{ color: v("--tw-text") }}>{run.run_id}</h2>
          <span className="px-2 py-0.5 rounded text-xs font-medium" style={{ color: statusColor, backgroundColor: statusColor + "18" }}>
            {tr(`ppl.hub.status.${run.status}`, { defaultValue: String(run.status).replaceAll("_", " ") })}
          </span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-2 text-xs">
          {[
            { key: "common.workflow", dv: "Workflow", value: run.workflow_id, mono: true },
            { key: "common.tenant", dv: "Tenant", value: run.tenant_id },
            { key: "common.region", dv: "Region", value: run.region },
            { key: "common.duration", dv: "Duration", value: run.duration_ms ? `${(run.duration_ms / 1000).toFixed(1)}s` : "–", mono: true },
            { key: "common.started", dv: "Started", value: new Date(run.started_at).toLocaleString() },
            { key: "common.failedAt", dv: "Failed At", value: run.failed_at ? new Date(run.failed_at).toLocaleString() : "–" },
            { key: "common.traceId", dv: "Trace ID", value: run.trace_id, mono: true },
          ].map(({ key, dv, value, mono }) => (
            <div key={key}>
              <span style={{ color: v("--tw-text-muted") }}>{tr(key, { defaultValue: dv })}:</span>{" "}
              <span className={mono ? "font-mono" : ""} style={{ color: v("--tw-text"), marginLeft: 4 }}>{String(value)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Cross-product timeline */}
      <div className="rounded-lg overflow-hidden" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
        <div className="px-5 py-3" style={{ borderBottom: `1px solid ${v("--tw-border")}` }}>
          <h3 className="text-sm font-medium" style={{ color: v("--tw-text-secondary") }}>
            {tr("ppl.tower.crossProductTimeline", { defaultValue: "Cross-Product Event Timeline" })}
          </h3>
        </div>
        <div className="divide-y" style={{ borderColor: v("--tw-border-subtle") }}>
          {timeline.map((ev, i) => (
            <div key={i} className="px-5 py-3 flex items-start gap-3">
              <div className="mt-0.5 h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: sourceColors[ev.source] || "#6b7a90" }} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: (sourceColors[ev.source] || "#6b7a90") + "20", color: sourceColors[ev.source] || "#6b7a90" }}>{ev.source}</span>
                  <span className="text-xs font-mono" style={{ color: v("--tw-text") }}>{ev.event_type}</span>
                  {ev.step_id && <span className="text-[10px]" style={{ color: v("--tw-text-muted") }}>{tr("common.step", { defaultValue: "step" })}: {ev.step_id}</span>}
                </div>
                <div className="text-xs mt-0.5" style={{ color: v("--tw-text-secondary") }}>{ev.summary}</div>
                <div className="text-[10px] mt-0.5" style={{ color: v("--tw-text-muted") }}>{new Date(ev.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

