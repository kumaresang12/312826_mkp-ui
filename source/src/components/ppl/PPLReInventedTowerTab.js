import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  DollarSign,
  Download,
  FileDown,
  Plug,
  ShieldCheck,
  Activity,
  Users,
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
  ctTenants,
  tenantPostures,
  evidenceExports,
  exportBundleTypes,
  governanceCoverage,
  versionsInstalled,
  costUsage,
} from "@/data/controlTowerMockData";

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

const towerStatusStyle = (light) => ({
  healthy: {
    color: "hsl(var(--success))",
    bg: `hsl(var(--success) / ${light ? "0.08" : "0.12"})`,
  },
  degraded: {
    color: "hsl(var(--warning))",
    bg: `hsl(var(--warning) / ${light ? "0.08" : "0.12"})`,
  },
  incident: {
    color: "hsl(var(--destructive))",
    bg: `hsl(var(--destructive) / ${light ? "0.08" : "0.12"})`,
  },
});

const sevColorMap = {
  critical: { color: "hsl(var(--destructive))", bg: "hsl(var(--destructive) / 0.12)" },
  high: { color: "hsl(var(--warning))", bg: "hsl(var(--warning) / 0.12)" },
  warning: { color: "hsl(var(--warning))", bg: "hsl(var(--warning) / 0.12)" },
  info: { color: "hsl(var(--info))", bg: "hsl(var(--info) / 0.12)" },
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const minutesAgoIso = (minutesAgo) => new Date(Date.now() - minutesAgo * 60000).toISOString();

function shiftSparkline(sparkline, nextValue) {
  return [...sparkline.slice(1), nextValue];
}

function evolveTowerProductHealth(previousProducts, tick) {
  return previousProducts.map((product, index) => {
    let status = product.status;
    let detail = product.detail;

    if (product.product === "Connectors") {
      status = tick % 6 === 0 ? "incident" : tick % 2 === 0 ? "degraded" : "healthy";
      detail = status === "incident" ? "Connector incidents detected in multiple regions" : status === "degraded" ? "Salesforce throttling detected" : "Connector posture nominal";
    } else if (product.product === "Integration Hub") {
      status = tick % 5 === 0 ? "degraded" : "healthy";
      detail = status === "degraded" ? "Run queue pressure rising" : "All runs nominal";
    } else if (product.product === "Enterprise Memory") {
      status = tick % 7 === 0 ? "degraded" : "healthy";
      detail = status === "degraded" ? "Latency elevated in eu-west-1" : "P99 < 200ms";
    }

    return {
      ...product,
      status,
      detail,
      last_updated: new Date(Date.now() - index * 15000).toISOString(),
    };
  });
}

function evolveTowerSlos(previousSlos, tick) {
  return previousSlos.map((slo, index) => {
    const delta = ((tick + index) % 2 === 0 ? 0.18 : -0.12) * (index === 1 ? 0.5 : 1);
    const current = Number((index === 3
      ? clamp(slo.current + delta * 10, 150, 340)
      : clamp(slo.current + delta, 0, 100)).toFixed(index === 3 ? 0 : 1));

    let status = "ok";
    if (slo.name === "Run Success Rate") {
      status = current >= 99 ? "ok" : current >= 97 ? "warn" : "error";
    } else if (slo.name === "Connector Availability") {
      status = current >= 99.5 ? "ok" : current >= 99 ? "warn" : "error";
    } else if (slo.name === "Tool Error Rate") {
      status = current < 2 ? "ok" : current < 3 ? "warn" : "error";
    } else {
      status = current < 250 ? "ok" : current < 300 ? "warn" : "error";
    }

    return {
      ...slo,
      current,
      status,
    };
  });
}

function evolveTowerKeyMetrics(previousMetrics, tick) {
  return {
    ...previousMetrics,
    total_runs: previousMetrics.total_runs + 5 + (tick % 4),
    total_connector_calls: previousMetrics.total_connector_calls + 24 + (tick % 7),
    total_tool_invocations: previousMetrics.total_tool_invocations + 18 + (tick % 5),
    policy_denials: clamp(previousMetrics.policy_denials + (tick % 3 === 0 ? 1 : 0), 0, 999),
    residency_denials: clamp(previousMetrics.residency_denials + (tick % 8 === 0 ? 1 : 0), 0, 99),
  };
}

function evolveTowerAnomalies(previousAnomalies, tick) {
  return previousAnomalies
    .map((anomaly, index) => index < 5 ? { ...anomaly, detected_at: minutesAgoIso((index + 1) * ((tick % 3) + 1)) } : anomaly)
    .sort((left, right) => new Date(right.detected_at).getTime() - new Date(left.detected_at).getTime());
}

function evolveTowerConnectorEvents(previousEvents, tick) {
  return previousEvents.map((event, index) => {
    const invocations = event.invocations + 18 + index * 2;
    const failures = clamp(event.failures + ((tick + index) % 4 === 0 ? 2 : 0) - ((tick + index) % 7 === 0 ? 1 : 0), 0, invocations);
    const failureRate = Number(((failures / Math.max(invocations, 1)) * 100).toFixed(2));
    const health = failureRate > 2.4 ? "degraded" : "healthy";
    const sparklineLast = clamp(event.sparkline[event.sparkline.length - 1] + ((tick + index) % 2 === 0 ? 1 : -2), 84, 100);

    return {
      ...event,
      invocations,
      failures,
      failure_rate: failureRate,
      health,
      sparkline: shiftSparkline(event.sparkline, sparklineLast),
      throttle_429: clamp(event.throttle_429 + ((tick + index) % 5 === 0 ? 1 : 0), 0, 500),
    };
  });
}

function evolveTowerToolEvents(previousEvents, tick) {
  return previousEvents.map((event, index) => {
    const invocations = event.invocations + 16 + index * 3;
    const errors = clamp(event.errors + ((tick + index) % 4 === 0 ? 3 : 1) - ((tick + index) % 6 === 0 ? 1 : 0), 0, invocations);
    return {
      ...event,
      invocations,
      errors,
      error_rate: Number(((errors / Math.max(invocations, 1)) * 100).toFixed(2)),
    };
  });
}

function evolveTowerMemoryLatency(previousLatency, tick) {
  return previousLatency.map((entry, index) => {
    const p50 = clamp(entry.p50 + ((tick + index) % 2 === 0 ? 3 : -2), 35, 90);
    const p95 = clamp(entry.p95 + ((tick + index) % 3 === 0 ? 8 : -5), 100, 240);
    const p99 = clamp(entry.p99 + ((tick + index) % 4 === 0 ? 12 : -8), 160, 340);
    return {
      ...entry,
      p50,
      p95,
      p99,
      sparkline: shiftSparkline(entry.sparkline, p50),
    };
  });
}

function evolveTowerTrend(previousTrend, tick, valueKey, minValue, maxValue) {
  return previousTrend.map((entry, index) => ({
    ...entry,
    [valueKey]: clamp(entry[valueKey] + ((tick + index) % 3 === 0 ? 1 : -1), minValue, maxValue),
  }));
}

function evolveTowerCostUsage(previousCostUsage, tick) {
  return previousCostUsage.map((usage, index) => ({
    ...usage,
    run_count: usage.run_count + 3 + index,
    connector_calls: usage.connector_calls + 18 + index * 2,
    tool_calls: usage.tool_calls + 12 + index * 2,
    budget_used: clamp(usage.budget_used + 24 + index * 5, 0, usage.budget_limit),
  }));
}

function evolveTowerTenantPostures(previousPostures, tick) {
  return previousPostures.map((posture, index) => ({
    ...posture,
    hub_settings: {
      ...posture.hub_settings,
      concurrency_used: clamp(posture.hub_settings.concurrency_used + ((tick + index) % 2 === 0 ? 1 : -1), 1, posture.hub_settings.concurrency_limit),
      budget_used: clamp(posture.hub_settings.budget_used + 12 + index * 4, 0, posture.hub_settings.budget_limit),
    },
  }));
}

function evolveTowerRuns(previousRuns, tick) {
  return previousRuns.map((run, index) => {
    if (index >= 24) return run;

    const phase = (tick + index) % 10;
    const status = phase <= 1 ? "running" : phase === 2 ? "cancelled" : phase <= 4 ? "failed" : "succeeded";

    return {
      ...run,
      status,
      started_at: minutesAgoIso(index * 3 + 3),
      failed_at: status === "failed" ? minutesAgoIso((index % 5) + 1) : null,
      duration_ms: status === "running" ? null : (index % 6 + 2) * 1000,
    };
  });
}

/* ── Sparkline helper ── */
/**
 * @param {object} props
 * @param {number[]} props.data
 * @param {string} [props.color]
 */
function Spark({ data, color = "hsl(var(--info))" }) {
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
  const gridStroke = "hsl(var(--border))";
  const tickFill = "hsl(var(--muted-foreground))";
  const tooltipBg = "hsl(var(--card))";
  const tooltipBorder = "hsl(var(--border))";
  const tooltipColor = "hsl(var(--card-foreground))";
  const liveBadgeBg = "hsl(var(--success) / 0.12)";
  const rowHover = v("--tw-bg-elevated");
  const [drilldown, setDrilldown] = useState(null);
  const [liveProductHealth, setLiveProductHealth] = useState(() => productHealth.map((item) => ({ ...item })));
  const [liveCtSlos, setLiveCtSlos] = useState(() => ctSLOs.map((item) => ({ ...item })));
  const [liveKeyMetrics, setLiveKeyMetrics] = useState(() => ({ ...keyMetrics }));
  const [liveAnomalies, setLiveAnomalies] = useState(() => anomalies.map((item) => ({ ...item })));
  const [liveConnectorEvents, setLiveConnectorEvents] = useState(() => connectorEvents.map((item) => ({ ...item, sparkline: [...item.sparkline] })));
  const [liveToolEvents, setLiveToolEvents] = useState(() => toolEvents.map((item) => ({ ...item })));
  const [liveMemoryLatency, setLiveMemoryLatency] = useState(() => memoryLatency.map((item) => ({ ...item, sparkline: [...item.sparkline] })));
  const [liveExportDeniedTrend, setLiveExportDeniedTrend] = useState(() => exportDeniedTrend.map((item) => ({ ...item })));
  const [liveMemoryDenyTrend, setLiveMemoryDenyTrend] = useState(() => memoryDenyTrend.map((item) => ({ ...item })));
  const [liveCostUsage, setLiveCostUsage] = useState(() => costUsage.map((item) => ({ ...item })));
  const [liveTenantPostures, setLiveTenantPostures] = useState(() => tenantPostures.map((item) => ({ ...item, enabled_connectors: [...item.enabled_connectors], installed_assets: [...item.installed_assets], active_tools: [...item.active_tools], hub_settings: { ...item.hub_settings }, memory_settings: { ...item.memory_settings } })));
  const [liveCtRuns, setLiveCtRuns] = useState(() => ctRuns.map((item) => ({ ...item })));
  const [lastUpdated, setLastUpdated] = useState(() => new Date());
  const [selectedTenant, setSelectedTenant] = useState(ctTenants[0]);
  const [selectedExportFormats, setSelectedExportFormats] = useState({});
  const [lastRequestedExport, setLastRequestedExport] = useState(null);
  const tickRef = useRef(0);
  const failedRuns = liveCtRuns.filter((run) => run.status === "failed");
  const topFailing = [...liveToolEvents].sort((a, b) => b.error_rate - a.error_rate).slice(0, 5);
  const selectedPosture = liveTenantPostures.find((tenant) => tenant.tenant_id === selectedTenant) || liveTenantPostures[0];
  const driftCount = 0;

  const requestExport = (type) => {
    setLastRequestedExport({
      type,
      format: selectedExportFormats[type] || "JSON",
      requestedAt: new Date().toLocaleTimeString(),
    });
  };

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      tickRef.current += 1;
      const tick = tickRef.current;
      setLiveProductHealth((previous) => evolveTowerProductHealth(previous, tick));
      setLiveCtSlos((previous) => evolveTowerSlos(previous, tick));
      setLiveKeyMetrics((previous) => evolveTowerKeyMetrics(previous, tick));
      setLiveAnomalies((previous) => evolveTowerAnomalies(previous, tick));
      setLiveConnectorEvents((previous) => evolveTowerConnectorEvents(previous, tick));
      setLiveToolEvents((previous) => evolveTowerToolEvents(previous, tick));
      setLiveMemoryLatency((previous) => evolveTowerMemoryLatency(previous, tick));
      setLiveExportDeniedTrend((previous) => evolveTowerTrend(previous, tick, "count", 1, 10));
      setLiveMemoryDenyTrend((previous) => evolveTowerTrend(previous, tick, "denials", 1, 8));
      setLiveCostUsage((previous) => evolveTowerCostUsage(previous, tick));
      setLiveTenantPostures((previous) => evolveTowerTenantPostures(previous, tick));
      setLiveCtRuns((previous) => evolveTowerRuns(previous, tick));
      setLastUpdated(new Date());
    }, 5000);

    return () => window.clearInterval(intervalId);
  }, []);

  if (drilldown) {
    return (
      <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.2 }}>
        <button onClick={() => setDrilldown(null)} className="inline-flex items-center gap-1.5 text-sm mb-6 transition-colors hover:opacity-80" style={{ color: v("--tw-text-muted") }}>
          <ArrowLeft className="h-4 w-4" /> {tr("common.backToOverview", { defaultValue: "Back to overview" })}
        </button>
        {drilldown.type === "connector" && <TowerConnectorDetail connectorId={drilldown.id} />}
        {drilldown.type === "tool" && <TowerToolDetail toolId={drilldown.id} />}
        {drilldown.type === "anomaly" && <TowerAnomalyDetail anomalyId={drilldown.id} />}
        {drilldown.type === "run" && <TowerRunDetail runId={drilldown.id} runsData={liveCtRuns} />}
      </motion.div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold" style={{ color: v("--tw-text") }}>
          {tr("ppl.tower.overviewTitle", { defaultValue: "Control Tower — Platform Overview" })}
        </h2>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-[10px] font-medium px-2.5 py-1 rounded-full" style={{ backgroundColor: liveBadgeBg, color: v("--tw-success") }}>
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" /> {tr("common.liveUpdates", { defaultValue: "Live updates" })}
          </span>
          <span className="text-[11px]" style={{ color: v("--tw-text-muted") }}>
            {tr("common.lastUpdated", { defaultValue: "Last updated" })}: {lastUpdated.toLocaleTimeString()}
          </span>
        </div>
      </div>

      {/* Product health */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {liveProductHealth.map(p => {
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
        {liveCtSlos.map(s => {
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
          { label: tr("common.totalRuns", { defaultValue: "Total Runs" }), value: liveKeyMetrics.total_runs.toLocaleString(), cv: "--tw-text" },
          { label: tr("ppl.tower.connectorCalls", { defaultValue: "Connector Calls" }), value: liveKeyMetrics.total_connector_calls.toLocaleString(), cv: "--tw-text" },
          { label: tr("ppl.tower.toolInvocations", { defaultValue: "Tool Invocations" }), value: liveKeyMetrics.total_tool_invocations.toLocaleString(), cv: "--tw-text" },
          { label: tr("ppl.tower.policyDenials", { defaultValue: "Policy Denials" }), value: liveKeyMetrics.policy_denials, cv: "--tw-warning" },
          { label: tr("ppl.tower.residencyDenials", { defaultValue: "Residency Denials" }), value: liveKeyMetrics.residency_denials, cv: liveKeyMetrics.residency_denials > 0 ? "--tw-error" : "--tw-success" },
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
          {liveAnomalies.slice(0, 10).map(a => (
            <div key={a.id} onClick={() => setDrilldown({ type: "anomaly", id: a.id })}
              className="px-5 py-3 flex items-start gap-3 cursor-pointer transition-colors"
              style={{ borderBottom: `1px solid ${v("--tw-border-subtle")}` }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = rowHover)}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = "transparent")}>
              {a.severity === "critical" ? <XCircle className="h-4 w-4 mt-0.5 shrink-0" style={{ color: sevColorMap[a.severity]?.color }} /> :
               a.severity === "high" ? <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" style={{ color: sevColorMap[a.severity]?.color }} /> :
               <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" style={{ color: sevColorMap[a.severity]?.color }} />}
              <div className="flex-1 min-w-0">
                <div className="text-xs" style={{ color: v("--tw-text") }}>{a.summary}</div>
                <div className="flex gap-3 mt-1 text-[10px]" style={{ color: v("--tw-text-muted") }}>
                  <span className="px-1.5 py-0.5 rounded font-medium"
                    style={{ backgroundColor: sevColorMap[a.severity]?.bg, color: sevColorMap[a.severity]?.color }}>{a.severity}</span>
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
        {liveConnectorEvents.slice(0, 4).map(c => {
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
              {liveConnectorEvents.map(c => (
                <tr key={c.connector_id} className="cursor-pointer transition-colors"
                  onClick={() => setDrilldown({ type: "connector", id: c.connector_id })}
                  style={{ borderBottom: `1px solid ${v("--tw-border-subtle")}` }}
                  onMouseEnter={e => (e.currentTarget.style.backgroundColor = rowHover)}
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
                  onMouseEnter={e => (e.currentTarget.style.backgroundColor = rowHover)}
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
            <LineChart data={liveExportDeniedTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
              <XAxis dataKey="day" tick={{ fill: tickFill, fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: tickFill, fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ backgroundColor: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: 8, fontSize: 12, color: tooltipColor }} />
              <Line type="monotone" dataKey="count" stroke="hsl(var(--destructive))" strokeWidth={2} dot={false} />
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
        {liveMemoryLatency.map(m => (
          <div key={m.region} className="rounded-lg p-4" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
            <div className="text-xs font-medium mb-2" style={{ color: v("--tw-text") }}>{m.region}</div>
            <Spark data={m.sparkline} color={m.p99 > 250 ? "hsl(var(--destructive))" : "hsl(var(--info))"} />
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
            <LineChart data={liveMemoryDenyTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
              <XAxis dataKey="day" tick={{ fill: tickFill, fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: tickFill, fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ backgroundColor: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: 8, fontSize: 12, color: tooltipColor }} />
              <Line type="monotone" dataKey="denials" stroke="hsl(var(--warning))" strokeWidth={2} dot={false} />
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

      {/* ── Tenant Posture ── */}
      <div className="flex items-center justify-between pt-2">
        <h3 className="text-base font-semibold" style={{ color: v("--tw-text") }}>
          {tr("ppl.tower.tenantPosture", { defaultValue: "Tenant Posture" })}
        </h3>
        <div className="flex flex-wrap gap-1">
          {ctTenants.map((tenant) => (
            <button
              key={tenant}
              type="button"
              onClick={() => setSelectedTenant(tenant)}
              className="px-2.5 py-1 text-[11px] rounded font-medium transition-colors"
              style={{
                backgroundColor: selectedTenant === tenant ? v("--tw-accent-muted") : "transparent",
                color: selectedTenant === tenant ? v("--tw-accent-text") : v("--tw-text-muted"),
              }}
            >
              {tenant}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="rounded-lg p-5" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
          <div className="flex items-center gap-2 mb-4">
            <Users className="h-4 w-4" style={{ color: v("--tw-accent-text") }} />
            <h3 className="text-sm font-medium" style={{ color: v("--tw-text-secondary") }}>
              {tr("ppl.tower.hubSettings", { defaultValue: "Hub Settings" })}
            </h3>
          </div>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-[10px] mb-1" style={{ color: v("--tw-text-muted") }}>
                <span>{tr("common.concurrency", { defaultValue: "Concurrency" })}</span>
                <span className="font-mono">{selectedPosture.hub_settings.concurrency_used}/{selectedPosture.hub_settings.concurrency_limit}</span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: v("--tw-bg-elevated") }}>
                <div className="h-full rounded-full" style={{ width: `${(selectedPosture.hub_settings.concurrency_used / selectedPosture.hub_settings.concurrency_limit) * 100}%`, backgroundColor: v("--tw-accent") }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[10px] mb-1" style={{ color: v("--tw-text-muted") }}>
                <span>{tr("common.budget", { defaultValue: "Budget" })}</span>
                <span className="font-mono">${selectedPosture.hub_settings.budget_used}/${selectedPosture.hub_settings.budget_limit}</span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: v("--tw-bg-elevated") }}>
                <div className="h-full rounded-full" style={{ width: `${(selectedPosture.hub_settings.budget_used / selectedPosture.hub_settings.budget_limit) * 100}%`, backgroundColor: v("--tw-warning") }} />
              </div>
            </div>
            <div className="flex items-center justify-between text-xs pt-1">
              <span style={{ color: v("--tw-text-muted") }}>{tr("ppl.tower.scheduledWorkflows", { defaultValue: "Scheduled workflows" })}</span>
              <span className="font-mono" style={{ color: selectedPosture.scheduled_workflows_paused ? v("--tw-warning") : v("--tw-success") }}>
                {selectedPosture.scheduled_workflows_paused ? tr("common.paused", { defaultValue: "PAUSED" }) : tr("common.active", { defaultValue: "ACTIVE" })}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-lg p-5" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
          <h3 className="text-sm font-medium mb-4" style={{ color: v("--tw-text-secondary") }}>
            {tr("ppl.tower.memoryAndModel", { defaultValue: "Memory & Model" })}
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between"><span style={{ color: v("--tw-text-muted") }}>{tr("ppl.tower.embeddingModel", { defaultValue: "Embedding Model" })}</span><span className="font-mono" style={{ color: v("--tw-text") }}>{selectedPosture.memory_settings.model}</span></div>
            <div className="flex justify-between"><span style={{ color: v("--tw-text-muted") }}>{tr("ppl.tower.indexVersion", { defaultValue: "Index Version" })}</span><span className="font-mono" style={{ color: v("--tw-text") }}>{selectedPosture.memory_settings.index_version}</span></div>
            <div className="flex justify-between"><span style={{ color: v("--tw-text-muted") }}>{tr("common.region", { defaultValue: "Region" })}</span><span style={{ color: v("--tw-text") }}>{selectedPosture.region}</span></div>
          </div>
          <div className="mt-4">
            <div className="text-xs mb-2" style={{ color: v("--tw-text-muted") }}>{tr("ppl.tower.enabledConnectors", { defaultValue: "Enabled Connectors" })}</div>
            <div className="flex flex-wrap gap-2">
              {selectedPosture.enabled_connectors.map((connector) => (
                <span key={connector} className="px-3 py-1.5 rounded-md text-xs font-mono" style={{ backgroundColor: v("--tw-bg-elevated"), color: v("--tw-text") }}>
                  {connector}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-lg overflow-hidden" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
        <div className="px-5 py-3" style={{ borderBottom: `1px solid ${v("--tw-border")}` }}>
          <h3 className="text-sm font-medium" style={{ color: v("--tw-text-secondary") }}>
            {tr("ppl.tower.installedAssets", { defaultValue: "What is Installed & Active" })}
          </h3>
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr style={{ borderBottom: `1px solid ${v("--tw-border")}`, color: v("--tw-text-muted") }}>
              {[tr("common.asset", { defaultValue: "Asset" }), tr("common.version", { defaultValue: "Version" }), tr("common.status", { defaultValue: "Status" })].map((header) => <th key={header} className="text-left px-4 py-2.5 font-medium">{header}</th>)}
            </tr>
          </thead>
          <tbody>
            {selectedPosture.installed_assets.map((asset, index) => (
              <tr key={`asset-${index}`} style={{ borderBottom: `1px solid ${v("--tw-border-subtle")}` }}>
                <td className="px-4 py-2.5" style={{ color: v("--tw-text") }}>{asset.name}</td>
                <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-text-secondary") }}>{asset.version}</td>
                <td className="px-4 py-2.5">
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-medium" style={{
                    color: asset.status === "active" ? v("--tw-success") : asset.status === "deprecated" ? v("--tw-error") : v("--tw-neutral"),
                    backgroundColor: asset.status === "active" ? v("--tw-success-muted") : asset.status === "deprecated" ? v("--tw-error-muted") : v("--tw-neutral-muted"),
                  }}>{asset.status}</span>
                </td>
              </tr>
            ))}
            {selectedPosture.active_tools.map((tool, index) => (
              <tr key={`tool-${index}`} style={{ borderBottom: `1px solid ${v("--tw-border-subtle")}` }}>
                <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-text") }}>{tool.tool_id}</td>
                <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-text-secondary") }}>{tool.version}</td>
                <td className="px-4 py-2.5"><span className="px-1.5 py-0.5 rounded text-[10px] font-medium" style={{ color: v("--tw-success"), backgroundColor: v("--tw-success-muted") }}>active</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Evidence Exports ── */}
      <h3 className="text-base font-semibold pt-2" style={{ color: v("--tw-text") }}>
        {tr("ppl.tower.evidenceExports", { defaultValue: "Evidence Exports" })}
      </h3>
      <div className="grid md:grid-cols-2 gap-4">
        {exportBundleTypes.map((bundle) => (
          <div key={bundle.type} className="rounded-lg p-5" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
            <div className="flex items-start gap-3">
              <FileDown className="h-5 w-5 mt-0.5 shrink-0" style={{ color: v("--tw-accent-text") }} />
              <div className="flex-1">
                <div className="text-sm font-medium mb-1" style={{ color: v("--tw-text") }}>{bundle.type}</div>
                <div className="text-[11px] mb-3" style={{ color: v("--tw-text-muted") }}>{bundle.description}</div>
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex gap-1">
                    {["JSON", "CSV", "PDF"].map((format) => (
                      <button
                        key={format}
                        type="button"
                        disabled={format === "PDF"}
                        onClick={() => format !== "PDF" && setSelectedExportFormats((previous) => ({ ...previous, [bundle.type]: format }))}
                        className="px-2 py-1 text-[10px] rounded font-medium transition-colors disabled:opacity-30"
                        style={{
                          backgroundColor: (selectedExportFormats[bundle.type] || "JSON") === format ? v("--tw-accent-muted") : undefined,
                          color: (selectedExportFormats[bundle.type] || "JSON") === format ? v("--tw-accent-text") : v("--tw-text-muted"),
                        }}
                      >
                        {format}{format === "PDF" ? " (GA)" : ""}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => requestExport(bundle.type)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-[11px] font-medium ml-auto"
                    style={{ backgroundColor: v("--tw-accent"), color: "white" }}
                  >
                    <Download className="h-3 w-3" /> {tr("common.export", { defaultValue: "Export" })}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {lastRequestedExport && (
        <div className="rounded-lg p-4 text-xs" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-accent-muted")}`, color: v("--tw-text") }}>
          {tr("ppl.tower.exportRequested", { defaultValue: "Export requested" })}: {lastRequestedExport.type} ({lastRequestedExport.format}) · {lastRequestedExport.requestedAt}
        </div>
      )}

      <div className="rounded-lg overflow-hidden" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
        <div className="px-5 py-3" style={{ borderBottom: `1px solid ${v("--tw-border")}` }}>
          <h3 className="text-sm font-medium" style={{ color: v("--tw-text-secondary") }}>
            {tr("ppl.tower.recentExports", { defaultValue: "Recent Exports" })}
          </h3>
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr style={{ borderBottom: `1px solid ${v("--tw-border")}`, color: v("--tw-text-muted") }}>
              {[tr("common.exportId", { defaultValue: "Export ID" }), tr("common.type", { defaultValue: "Type" }), tr("common.format", { defaultValue: "Format" }), tr("common.requested", { defaultValue: "Requested" }), tr("common.status", { defaultValue: "Status" }), tr("common.download", { defaultValue: "Download" })].map((header) => <th key={header} className="text-left px-4 py-2.5 font-medium">{header}</th>)}
            </tr>
          </thead>
          <tbody>
            {evidenceExports.map((exportItem) => (
              <tr key={exportItem.export_id} style={{ borderBottom: `1px solid ${v("--tw-border-subtle")}` }}>
                <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-text") }}>{exportItem.export_id}</td>
                <td className="px-4 py-2.5" style={{ color: v("--tw-text-secondary") }}>{exportItem.type}</td>
                <td className="px-4 py-2.5" style={{ color: v("--tw-text-muted") }}>{exportItem.format}</td>
                <td className="px-4 py-2.5" style={{ color: v("--tw-text-secondary") }}>{new Date(exportItem.requested_at).toLocaleString()}</td>
                <td className="px-4 py-2.5">
                  <span className="inline-flex items-center gap-1" style={{ color: exportItem.status === "completed" ? v("--tw-success") : v("--tw-error") }}>
                    {exportItem.status === "completed" ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />} {exportItem.status}
                  </span>
                </td>
                <td className="px-4 py-2.5">{exportItem.download_url ? <a href={exportItem.download_url} style={{ color: v("--tw-accent-text") }}>{tr("common.download", { defaultValue: "Download" })} →</a> : <span style={{ color: v("--tw-text-muted") }}>–</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Governance ── */}
      <h3 className="text-base font-semibold pt-2" style={{ color: v("--tw-text") }}>
        {tr("ppl.tower.governance", { defaultValue: "Governance" })}
      </h3>
      <div className="rounded-lg p-5" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck className="h-4 w-4" style={{ color: v("--tw-accent-text") }} />
          <h3 className="text-sm font-medium" style={{ color: v("--tw-text-secondary") }}>
            {tr("ppl.tower.controlsCoverage", { defaultValue: "Controls Coverage by Tenant" })}
          </h3>
        </div>
        <div className="space-y-3">
          {governanceCoverage.map((control) => {
            const pct = Math.round((control.tenants_compliant / control.tenants_total) * 100);
            return (
              <div key={control.control} className="flex items-center gap-4">
                <span className="text-xs flex-1" style={{ color: v("--tw-text") }}>{control.control}</span>
                <div className="w-32 h-2 rounded-full overflow-hidden" style={{ backgroundColor: v("--tw-bg-elevated") }}>
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: pct === 100 ? v("--tw-success") : v("--tw-warning") }} />
                </div>
                <span className="text-xs font-mono w-20 text-right" style={{ color: pct === 100 ? v("--tw-success") : v("--tw-warning") }}>{control.tenants_compliant}/{control.tenants_total} ({pct}%)</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-lg p-5 flex items-center gap-4" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${driftCount > 0 ? v("--tw-error-muted") : v("--tw-success-muted")}` }}>
        {driftCount > 0 ? <AlertOctagon className="h-5 w-5" style={{ color: v("--tw-error") }} /> : <CheckCircle2 className="h-5 w-5" style={{ color: v("--tw-success") }} />}
        <div>
          <div className="text-sm font-medium" style={{ color: v("--tw-text") }}>{tr("ppl.tower.policyDriftIndicator", { defaultValue: "Policy Drift Indicator" })}</div>
          <div className="text-xs mt-0.5" style={{ color: driftCount > 0 ? v("--tw-error") : v("--tw-success") }}>
            {driftCount > 0 ? `${driftCount} ${tr("ppl.tower.tenantsWithDrift", { defaultValue: "tenants with policy drift" })}` : tr("ppl.tower.noDrift", { defaultValue: "No drift detected" })}
          </div>
        </div>
      </div>

      <div className="rounded-lg overflow-hidden" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
        <div className="px-5 py-3" style={{ borderBottom: `1px solid ${v("--tw-border")}` }}>
          <h3 className="text-sm font-medium" style={{ color: v("--tw-text-secondary") }}>
            {tr("ppl.tower.versionsInstalledVsSupported", { defaultValue: "Versions Installed vs Supported" })}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr style={{ borderBottom: `1px solid ${v("--tw-border")}`, color: v("--tw-text-muted") }}>
                {[tr("common.assetComponent", { defaultValue: "Asset / Component" }), tr("common.type", { defaultValue: "Type" }), tr("common.version", { defaultValue: "Version" }), tr("ppl.tower.tenantsUsing", { defaultValue: "Tenants Using" }), tr("common.supported", { defaultValue: "Supported" }), tr("common.deprecation", { defaultValue: "Deprecation" })].map((header) => <th key={header} className="text-left px-4 py-2.5 font-medium">{header}</th>)}
              </tr>
            </thead>
            <tbody>
              {versionsInstalled.map((item, index) => (
                <tr key={index} style={{ borderBottom: `1px solid ${v("--tw-border-subtle")}` }}>
                  <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-text") }}>{item.asset}</td>
                  <td className="px-4 py-2.5"><span className="px-1.5 py-0.5 rounded text-[10px] font-medium" style={{ color: v("--tw-info"), backgroundColor: v("--tw-info-muted") }}>{item.type}</span></td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-text-secondary") }}>{item.version}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-text") }}>{item.tenants_using}</td>
                  <td className="px-4 py-2.5" style={{ color: item.supported ? v("--tw-success") : v("--tw-error") }}>{item.supported ? tr("common.yes", { defaultValue: "Yes" }) : tr("common.no", { defaultValue: "No" })}</td>
                  <td className="px-4 py-2.5" style={{ color: item.deprecation_date ? v("--tw-error") : v("--tw-text-muted") }}>{item.deprecation_date || "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Cost / Usage ── */}
      <div className="flex items-center justify-between pt-2">
        <h3 className="text-base font-semibold" style={{ color: v("--tw-text") }}>
          {tr("ppl.tower.costUsage", { defaultValue: "Cost / Usage" })}
        </h3>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px]" style={{ border: `1px solid ${v("--tw-border")}`, color: v("--tw-text-muted") }}>
          <DollarSign className="h-3.5 w-3.5" /> {tr("ppl.tower.costReportSoon", { defaultValue: "Cost Report Coming Soon" })}
        </div>
      </div>

      <div className="rounded-lg overflow-hidden" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
        <div className="px-5 py-3" style={{ borderBottom: `1px solid ${v("--tw-border")}` }}>
          <h3 className="text-sm font-medium" style={{ color: v("--tw-text-secondary") }}>
            {tr("ppl.tower.perTenantUsageSummary", { defaultValue: "Per-Tenant Usage Summary" })}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr style={{ borderBottom: `1px solid ${v("--tw-border")}`, color: v("--tw-text-muted") }}>
                {[tr("common.tenant", { defaultValue: "Tenant" }), tr("common.region", { defaultValue: "Region" }), tr("common.runs", { defaultValue: "Runs" }), tr("ppl.tower.connectorCalls", { defaultValue: "Connector Calls" }), tr("ppl.tower.toolCalls", { defaultValue: "Tool Calls" }), tr("common.budget", { defaultValue: "Budget" })].map((header) => <th key={header} className="text-left px-4 py-2.5 font-medium">{header}</th>)}
              </tr>
            </thead>
            <tbody>
              {liveCostUsage.map((usage) => (
                <tr key={usage.tenant_id} style={{ borderBottom: `1px solid ${v("--tw-border-subtle")}` }}>
                  <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-text") }}>{usage.tenant_id}</td>
                  <td className="px-4 py-2.5" style={{ color: v("--tw-text-secondary") }}>{usage.region}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-text") }}>{usage.run_count.toLocaleString()}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-text") }}>{usage.connector_calls.toLocaleString()}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: v("--tw-text") }}>{usage.tool_calls.toLocaleString()}</td>
                  <td className="px-4 py-2.5 w-44">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 rounded-full overflow-hidden flex-1" style={{ backgroundColor: v("--tw-bg-elevated") }}>
                        <div className="h-full rounded-full" style={{ width: `${(usage.budget_used / usage.budget_limit) * 100}%`, backgroundColor: v("--tw-accent") }} />
                      </div>
                      <span className="text-[10px] font-mono" style={{ color: v("--tw-text-secondary") }}>${usage.budget_used.toLocaleString()}/${usage.budget_limit.toLocaleString()}</span>
                    </div>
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
                  onMouseEnter={e => (e.currentTarget.style.backgroundColor = rowHover)}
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
                <span className="px-1.5 py-0.5 rounded text-[10px] font-medium" style={{ backgroundColor: sevColorMap[a.severity]?.bg, color: sevColorMap[a.severity]?.color }}>{a.severity}</span>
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
                <span className="px-1.5 py-0.5 rounded text-[10px] font-medium" style={{ backgroundColor: sevColorMap[a.severity]?.bg, color: sevColorMap[a.severity]?.color }}>{a.severity}</span>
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
          {anomaly.severity === "critical" ? <XCircle className="h-5 w-5 shrink-0" style={{ color: sevColorMap[anomaly.severity]?.color }} /> :
           anomaly.severity === "high" ? <AlertTriangle className="h-5 w-5 shrink-0" style={{ color: sevColorMap[anomaly.severity]?.color }} /> :
           <AlertOctagon className="h-5 w-5 shrink-0" style={{ color: sevColorMap[anomaly.severity]?.color }} />}
          <div className="flex-1">
            <h2 className="text-base font-semibold mb-1" style={{ color: v("--tw-text") }}>{anomaly.summary}</h2>
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold" style={{ backgroundColor: sevColorMap[anomaly.severity]?.bg, color: sevColorMap[anomaly.severity]?.color }}>{anomaly.severity.toUpperCase()}</span>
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
 * @param {Array<any>} props.runsData
 * @param {boolean} props.light
 */
function TowerRunDetail({ runId, runsData }) {
  const v = (n) => `hsl(var(${n}))`;
  const { t: tr } = useTranslation();
  const run = runsData.find(r => r.run_id === runId);
  const timeline = getRunTimeline(runId);

  if (!run) return <div style={{ color: v("--tw-text-muted") }}>{tr("ppl.tower.runNotFound", { defaultValue: "Run not found" })}</div>;

  const statusColor = run.status === "failed"
    ? { color: "hsl(var(--destructive))", bg: "hsl(var(--destructive) / 0.12)" }
    : run.status === "succeeded"
      ? { color: "hsl(var(--success))", bg: "hsl(var(--success) / 0.12)" }
      : run.status === "running"
        ? { color: "hsl(var(--info))", bg: "hsl(var(--info) / 0.12)" }
        : { color: "hsl(var(--muted-foreground))", bg: "hsl(var(--muted-foreground) / 0.12)" };
  const sourceColors = {
    Hub: { color: "hsl(var(--info))", bg: "hsl(var(--info) / 0.12)" },
    Tools: { color: "hsl(var(--warning))", bg: "hsl(var(--warning) / 0.12)" },
    Connectors: { color: "hsl(var(--accent))", bg: "hsl(var(--accent) / 0.12)" },
    Memory: { color: "hsl(var(--success))", bg: "hsl(var(--success) / 0.12)" },
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg p-5" style={{ backgroundColor: v("--tw-bg-surface"), border: `1px solid ${v("--tw-border")}` }}>
        <div className="flex items-center gap-3 mb-3">
          <h2 className="text-lg font-mono" style={{ color: v("--tw-text") }}>{run.run_id}</h2>
          <span className="px-2 py-0.5 rounded text-xs font-medium" style={{ color: statusColor.color, backgroundColor: statusColor.bg }}>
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
              <div className="mt-0.5 h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: sourceColors[ev.source]?.color || "hsl(var(--muted-foreground))" }} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: sourceColors[ev.source]?.bg || "hsl(var(--muted-foreground) / 0.12)", color: sourceColors[ev.source]?.color || "hsl(var(--muted-foreground))" }}>{ev.source}</span>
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

