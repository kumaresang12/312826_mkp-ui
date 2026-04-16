import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { useQuery } from "@apollo/client/react";
import { useSelector } from "react-redux";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Pause,
  Timer,
  XCircle,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
  LineChart,
  Line,
} from "recharts";

import { runs, runVolume24h, slos, steps, events } from "@/data/hubMockData";
import { fetchAgentQuery } from "@/helpers/GraphQL/Queries";
import { normalizeAgentsData } from "@/components/ppl/PPLReInventedUtils";

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

const hubStatusConfig = {
  queued: { color: "hsl(var(--muted-foreground))", bg: "hsl(var(--muted-foreground) / 0.12)", icon: Clock },
  running: { color: "hsl(var(--info))", bg: "hsl(var(--info) / 0.12)", icon: Timer },
  succeeded: { color: "hsl(var(--success))", bg: "hsl(var(--success) / 0.12)", icon: CheckCircle2 },
  failed: { color: "hsl(var(--destructive))", bg: "hsl(var(--destructive) / 0.12)", icon: XCircle },
  cancelled: { color: "hsl(var(--muted-foreground))", bg: "hsl(var(--muted-foreground) / 0.12)", icon: Pause },
  timed_out: { color: "hsl(var(--warning))", bg: "hsl(var(--warning) / 0.12)", icon: AlertTriangle },
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const minutesAgoIso = (minutesAgo) => new Date(Date.now() - minutesAgo * 60000).toISOString();
const terminalStatuses = ["succeeded", "succeeded", "succeeded", "failed", "succeeded", "timed_out", "cancelled"];
const runtimeStatusCycle = ["Running", "Running", "Idle", "Running", "Scaling", "Running", "Idle", "Running", "Idle"];
const runtimeCpuSeed = [12, 45, 78, 23, 56, 89, 34, 67, 8, 91, 42, 15, 63, 37, 72, 28, 54, 19];
const runtimeMemorySeed = [128, 256, 512, 192, 384, 640, 224, 448, 96, 768, 320, 160, 480, 288, 576, 208, 416, 144];
const runtimeVolumeSeed = [1.2, 3.4, 8.7, 2.1, 5.6, 12.3, 3.8, 7.2, 0.8, 15.6, 4.5, 1.9, 6.8, 3.2, 9.4, 2.6, 5.1, 1.4];
const runtimeCacheSeed = [94, 87, 72, 96, 83, 65, 91, 78, 98, 58, 85, 93, 76, 89, 69, 92, 81, 95];
const runtimeLatencySeed = [12, 45, 89, 18, 67, 134, 23, 56, 9, 178, 38, 14, 72, 31, 95, 21, 48, 11];
const runtimeProxySeed = ["direct", "proxy-us-east", "proxy-eu-west", "direct", "proxy-ap-south", "proxy-us-west", "direct", "proxy-eu-central", "direct", "proxy-us-east", "proxy-ap-south", "direct", "proxy-eu-west", "proxy-us-west", "direct", "proxy-eu-central", "proxy-ap-south", "direct"];

function createRuntimeMetrics(agents) {
  return agents.slice(0, 18).map((agent, index) => ({
    agentId: agent.agent_id,
    cpu: runtimeCpuSeed[index] || 30,
    mem: runtimeMemorySeed[index] || 256,
    vol: runtimeVolumeSeed[index] || 2.0,
    cache: runtimeCacheSeed[index] || 80,
    proxy: runtimeProxySeed[index] || "direct",
    latency: runtimeLatencySeed[index] || 30,
    agentStatus: runtimeStatusCycle[index % runtimeStatusCycle.length] || "Idle",
  }));
}

function evolveRuntimeMetrics(previousMetrics, tick) {
  return previousMetrics.map((metric, index) => {
    const cpu = clamp(metric.cpu + (((tick + index) % 2 === 0 ? 5 : -4) + (index % 3) - 1), 6, 96);
    const mem = clamp(metric.mem + (((tick + index) % 3 === 0 ? 24 : -16) + (index % 4) * 4), 96, 896);
    const vol = Number(clamp(metric.vol + (((tick + index) % 2 === 0 ? 0.5 : -0.35) + ((index % 5) * 0.08)), 0.5, 18).toFixed(1));
    const cache = clamp(metric.cache + (((tick + index) % 4 === 0 ? -3 : 2) - (index % 2)), 56, 99);
    const latency = clamp(metric.latency + (((tick + index) % 2 === 0 ? 9 : -7) + (index % 4) - 1), 8, 210);
    const agentStatus = cpu > 84 ? "Scaling" : cpu > 22 ? "Running" : runtimeStatusCycle[(tick + index) % runtimeStatusCycle.length];

    return {
      ...metric,
      cpu,
      mem,
      vol,
      cache,
      latency,
      agentStatus,
    };
  });
}

function evolveRuns(previousRuns, tick) {
  return previousRuns.map((run, index) => {
    if (index >= 24) return run;

    const phase = (tick + index * 2) % 12;
    const status = phase <= 1
      ? "queued"
      : phase <= 5
        ? "running"
        : terminalStatuses[(tick + index) % terminalStatuses.length];

    if (status === "queued") {
      return {
        ...run,
        status,
        created_at: minutesAgoIso(index + 1),
        started_at: null,
        completed_at: null,
        duration_ms: null,
      };
    }

    if (status === "running") {
      return {
        ...run,
        status,
        created_at: minutesAgoIso(index + 3),
        started_at: minutesAgoIso((index % 6) + 1),
        completed_at: null,
        duration_ms: null,
      };
    }

    const completedMinutesAgo = (index % 3) + 1;
    const startedMinutesAgo = completedMinutesAgo + (index % 8) + 2;

    return {
      ...run,
      status,
      created_at: minutesAgoIso(startedMinutesAgo + 1),
      started_at: minutesAgoIso(startedMinutesAgo),
      completed_at: minutesAgoIso(completedMinutesAgo),
      duration_ms: (startedMinutesAgo - completedMinutesAgo) * 60000,
    };
  });
}

function evolveRunVolume(previousVolume, tick) {
  return previousVolume.map((entry, index) => ({
    ...entry,
    succeeded: clamp(entry.succeeded + ((tick + index) % 4 === 0 ? 2 : -1), 18, 62),
    failed: clamp(entry.failed + ((tick + index) % 5 === 0 ? 1 : 0), 1, 10),
    cancelled: clamp(entry.cancelled + ((tick + index) % 9 === 0 ? 1 : -1), 0, 4),
  }));
}

function evolveSlos(previousSlos, tick) {
  return previousSlos.map((slo, index) => {
    const delta = ((tick + index) % 3 === 0 ? 0.08 : -0.04) * (index % 2 === 0 ? 1 : -1);
    const current = Number(clamp(slo.current + delta, 0, 1000).toFixed(2));
    const status = index === 0
      ? current >= 99 ? "ok" : current >= 97 ? "warn" : "error"
      : index === 1
        ? current < 30 ? "ok" : current < 35 ? "warn" : "error"
        : index === 2
          ? current < 5 ? "ok" : current < 6 ? "warn" : "error"
          : current >= 99.9 ? "ok" : current >= 99.7 ? "warn" : "error";

    return {
      ...slo,
      current,
      status,
    };
  });
}

/* ── Hub Tab ── */
/**
 * @param {object} props
 * @param {boolean} props.light
 */
export default function HubTab({ light }) {
  const s = (v) => `hsl(var(${v}))`;
  const sm = (v) => `hsl(var(${v}-muted))`;
  const gridStroke = s("--hub-border");
  const tickFill = s("--hub-text-muted");
  const tooltipBg = s("--hub-bg-surface");
  const tooltipBorder = s("--hub-border");
  const tooltipColor = s("--hub-text");
  const liveBadgeBg = "hsl(var(--success) / 0.12)";
  const warningBadgeBg = "hsl(var(--warning) / 0.12)";
  const neutralBadgeBg = s("--hub-border");
  const rowBorder = sm("--hub-border");
  const rowHover = s("--hub-bg-elevated");
  const progressTrack = s("--hub-border");
  const { t: tr } = useTranslation();
  const [selectedRunId, setSelectedRunId] = useState(null);
  const [allAssets, setAllAssets] = useState([]);
  const [liveRuns, setLiveRuns] = useState(() => runs.map((run) => ({ ...run })));
  const [liveRunVolume, setLiveRunVolume] = useState(() => runVolume24h.map((entry) => ({ ...entry })));
  const [liveSlos, setLiveSlos] = useState(() => slos.map((slo) => ({ ...slo })));
  const [runtimeMetrics, setRuntimeMetrics] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(() => new Date());
  const tickRef = useRef(0);
  const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);

  const { data: FetchAgentData } = useQuery(fetchAgentQuery, { variables: {lang: selectedLanguage} });

  useEffect(() => {
    if (FetchAgentData?.fetchAgents?.statusCode === 200) {
      setAllAssets(normalizeAgentsData(FetchAgentData?.fetchAgents?.data));
    }
  }, [FetchAgentData]);

  useEffect(() => {
    if (allAssets.length > 0) {
      setRuntimeMetrics(createRuntimeMetrics(allAssets));
    }
  }, [allAssets]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      tickRef.current += 1;
      const tick = tickRef.current;
      setLiveRuns((previousRuns) => evolveRuns(previousRuns, tick));
      setLiveRunVolume((previousVolume) => evolveRunVolume(previousVolume, tick));
      setLiveSlos((previousSlos) => evolveSlos(previousSlos, tick));
      setRuntimeMetrics((previousMetrics) => previousMetrics.length ? evolveRuntimeMetrics(previousMetrics, tick) : previousMetrics);
      setLastUpdated(new Date());
    }, 4000);

    return () => window.clearInterval(intervalId);
  }, []);

  const counts = Object.fromEntries(
    Object.keys(hubStatusConfig).map(st => [st, liveRuns.filter(r => r.status === st).length])
  );
  const total = liveRuns.length;
  const successRate = total ? ((counts.succeeded / total) * 100).toFixed(1) : "0";
  const durations = liveRuns.filter(r => r.duration_ms).map(r => r.duration_ms).sort((a, b) => a - b);
  const p95 = durations.length ? (durations[Math.floor(durations.length * 0.95)] / 1000).toFixed(1) : "–";

  // If a run is selected, show the detail view
  if (selectedRunId) {
    return <HubRunDetailInline runId={selectedRunId} runsData={liveRuns} onBack={() => setSelectedRunId(null)} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold" style={{ color: s("--hub-text") }}>
          {tr("ppl.hub.overviewTitle", { defaultValue: "Integration Hub — Overview" })}
        </h2>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-[10px] font-medium px-2.5 py-1 rounded-full" style={{ backgroundColor: liveBadgeBg, color: s("--hub-success") }}>
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" /> {tr("common.liveUpdates", { defaultValue: "Live updates" })}
          </span>
          <span className="text-[11px]" style={{ color: s("--hub-text-muted") }}>
            {tr("common.lastUpdated", { defaultValue: "Last updated" })}: {lastUpdated.toLocaleTimeString()}
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {Object.entries(hubStatusConfig).map(([status, cfg]) => {
          const Icon = cfg.icon;
          return (
            <div key={status} className="rounded-lg p-4" style={{ backgroundColor: s("--hub-bg-surface"), border: `1px solid ${s("--hub-border")}` }}>
              <div className="flex items-center gap-2 mb-1">
                <Icon className="h-4 w-4" style={{ color: cfg.color }} />
                <span className="text-xs capitalize" style={{ color: s("--hub-text-muted") }}>
                  {tr(`ppl.hub.status.${status}`, { defaultValue: status.replaceAll("_", " ") })}
                </span>
              </div>
              <div className="text-2xl font-bold font-mono" style={{ color: cfg.color }}>{counts[status]}</div>
            </div>
          );
        })}
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: tr("common.totalRuns", { defaultValue: "Total Runs" }), value: total, color: s("--hub-text") },
          { label: tr("ppl.hub.successRate", { defaultValue: "Success Rate" }), value: `${successRate}%`, color: s("--hub-success") },
          { label: tr("ppl.hub.p95Duration", { defaultValue: "P95 Duration" }), value: `${p95}s`, color: s("--hub-text") },
          { label: tr("ppl.hub.activeNow", { defaultValue: "Active Now" }), value: counts.running + counts.queued, color: s("--hub-info") },
        ].map(m => (
          <div key={m.label} className="rounded-lg p-4" style={{ backgroundColor: s("--hub-bg-surface"), border: `1px solid ${s("--hub-border")}` }}>
            <div className="text-xs mb-1" style={{ color: s("--hub-text-muted") }}>{m.label}</div>
            <div className="text-2xl font-bold font-mono" style={{ color: m.color }}>{m.value}</div>
          </div>
        ))}
      </div>

      {/* Chart */}
      <div className="rounded-lg p-5" style={{ backgroundColor: s("--hub-bg-surface"), border: `1px solid ${s("--hub-border")}` }}>
        <h3 className="text-sm font-medium mb-4" style={{ color: s("--hub-text-secondary") }}>
          {tr("ppl.hub.runVolume24h", { defaultValue: "Run Volume (24h)" })}
        </h3>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={liveRunVolume} barGap={1}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
            <XAxis dataKey="hour" tick={{ fill: tickFill, fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: tickFill, fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ backgroundColor: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: 8, fontSize: 12, color: tooltipColor }} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="succeeded" stackId="a" fill="hsl(var(--success))" name={tr("ppl.hub.status.succeeded", { defaultValue: "Succeeded" })} />
            <Bar dataKey="failed" stackId="a" fill="hsl(var(--destructive))" name={tr("ppl.hub.status.failed", { defaultValue: "Failed" })} />
            <Bar dataKey="cancelled" stackId="a" fill="hsl(var(--muted-foreground))" radius={[2, 2, 0, 0]} name={tr("ppl.hub.status.cancelled", { defaultValue: "Cancelled" })} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* SLOs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {liveSlos.map(slo => {
          const statusVar = slo.status === "ok" ? "--hub-success" : slo.status === "warn" ? "--hub-warning" : "--hub-error";
          return (
            <div key={slo.name} className="rounded-lg p-4"
              style={{ backgroundColor: s("--hub-bg-surface"), border: `1px solid ${sm(statusVar)}` }}>
              <div className="text-xs mb-1" style={{ color: s("--hub-text-muted") }}>{slo.name}</div>
              <div className="text-xl font-bold font-mono" style={{ color: s(statusVar) }}>{slo.current}{slo.unit}</div>
              <div className="text-[10px] mt-1" style={{ color: s("--hub-text-muted") }}>
                {tr("common.target", { defaultValue: "Target" })}: {slo.target}
              </div>
            </div>
          );
        })}
      </div>

      {/* Agent Runtime Metrics */}
      <div className="rounded-lg overflow-hidden" style={{ backgroundColor: s("--hub-bg-surface"), border: `1px solid ${s("--hub-border")}` }}>
        <div className="px-5 py-3 flex items-center justify-between" style={{ borderBottom: `1px solid ${s("--hub-border")}` }}>
          <h3 className="text-sm font-medium" style={{ color: s("--hub-text-secondary") }}>
            {tr("ppl.hub.agentRuntimeTitle", { defaultValue: "Agent Runtime — Real-time Metrics" })}
          </h3>
          <span className="flex items-center gap-1.5 text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ backgroundColor: liveBadgeBg, color: s("--hub-success") }}>
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" /> {tr("common.live", { defaultValue: "Live" })}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr style={{ borderBottom: `1px solid ${s("--hub-border")}`, color: s("--hub-text-muted") }}>
                {[
                  { key: "common.agent", dv: "Agent" },
                  { key: "common.department", dv: "Department" },
                  { key: "common.status", dv: "Status" },
                  { key: "common.cpuPct", dv: "CPU %" },
                  { key: "common.memory", dv: "Memory" },
                  { key: "common.volume", dv: "Volume" },
                  { key: "common.cacheHit", dv: "Cache Hit" },
                  { key: "common.agentProxy", dv: "Agent Proxy" },
                  { key: "common.latency", dv: "Latency" },
                ].map(h => {
                  const label = tr(h.key, { defaultValue: h.dv });
                  const isRight = ["common.cpuPct", "common.memory", "common.volume", "common.cacheHit", "common.latency"].includes(h.key);
                  return (
                    <th key={h.key} className={`${isRight ? "text-right" : "text-left"} px-4 py-2.5 font-medium`}>{label}</th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {allAssets.slice(0, 18).map((agent, i) => {
                const runtimeMetric = runtimeMetrics[i] || createRuntimeMetrics([agent])[0] || {};
                const cpu = runtimeMetric.cpu || 30;
                const mem = runtimeMetric.mem || 256;
                const vol = runtimeMetric.vol || 2.0;
                const cache = runtimeMetric.cache || 80;
                const proxy = runtimeMetric.proxy || "direct";
                const latency = runtimeMetric.latency || 30;
                const agentStatus = runtimeMetric.agentStatus || "Idle";
                const statusStyle = agentStatus === "Running"
                  ? { bg: liveBadgeBg, color: s("--hub-success") }
                  : agentStatus === "Scaling"
                  ? { bg: warningBadgeBg, color: s("--hub-warning") }
                  : { bg: neutralBadgeBg, color: s("--hub-text-muted") };
                const cpuColor = cpu > 80 ? s("--hub-error") : cpu > 50 ? s("--hub-warning") : s("--hub-success");
                const cacheColor = cache >= 90 ? s("--hub-success") : cache >= 75 ? s("--hub-warning") : s("--hub-error");
                const latencyColor = latency > 100 ? s("--hub-error") : latency > 50 ? s("--hub-warning") : s("--hub-success");
                const proxyStyle = proxy === "direct"
                  ? { backgroundColor: "hsl(var(--info) / 0.12)", color: s("--hub-info") }
                  : { backgroundColor: "hsl(var(--accent) / 0.12)", color: "hsl(var(--accent))" };

                return (
                  <tr key={agent.agent_id} style={{ borderBottom: `1px solid ${rowBorder}` }}
                    onMouseEnter={e => (e.currentTarget.style.backgroundColor = rowHover)}
                    onMouseLeave={e => (e.currentTarget.style.backgroundColor = "transparent")}>
                    <td className="px-4 py-2.5 font-medium max-w-[180px] truncate" style={{ color: s("--hub-text") }}>{agent.name}</td>
                    <td className="px-4 py-2.5" style={{ color: s("--hub-text-secondary") }}>{agent.catalog_data_name}</td>
                    <td className="px-4 py-2.5">
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-medium" style={{ backgroundColor: statusStyle.bg, color: statusStyle.color }}>
                        {tr(`ppl.hub.agentStatus.${agentStatus.toLowerCase()}`, { defaultValue: agentStatus })}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono" style={{ color: cpuColor }}>
                      <div className="flex items-center justify-end gap-1.5">
                        <div className="w-12 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: progressTrack }}>
                          <div className="h-full rounded-full transition-all" style={{ width: `${cpu}%`, backgroundColor: cpuColor }} />
                        </div>
                        {cpu}%
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono" style={{ color: s("--hub-text") }}>{mem} MB</td>
                    <td className="px-4 py-2.5 text-right font-mono" style={{ color: s("--hub-text") }}>{vol}K req</td>
                    <td className="px-4 py-2.5 text-right font-mono" style={{ color: cacheColor }}>{cache}%</td>
                    <td className="px-4 py-2.5">
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono" style={proxyStyle}>{proxy}</span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono" style={{ color: latencyColor }}>{latency}ms</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Aggregate Resource Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-lg p-5" style={{ backgroundColor: s("--hub-bg-surface"), border: `1px solid ${s("--hub-border")}` }}>
          <h3 className="text-sm font-medium mb-4" style={{ color: s("--hub-text-secondary") }}>
            {tr("ppl.hub.cpuMemoryAvgTitle", { defaultValue: "CPU & Memory (Avg across Agents)" })}
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={[
              { t: "00:00", cpu: 32, mem: 48 }, { t: "04:00", cpu: 28, mem: 45 }, { t: "08:00", cpu: 55, mem: 62 },
              { t: "10:00", cpu: 72, mem: 71 }, { t: "12:00", cpu: 68, mem: 68 }, { t: "14:00", cpu: 81, mem: 76 },
              { t: "16:00", cpu: 74, mem: 72 }, { t: "18:00", cpu: 58, mem: 64 }, { t: "20:00", cpu: 42, mem: 55 },
              { t: "22:00", cpu: 35, mem: 50 }, { t: "Now", cpu: 47, mem: 58 },
            ]}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
              <XAxis dataKey="t" tick={{ fill: tickFill, fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: tickFill, fontSize: 10 }} axisLine={false} tickLine={false} domain={[0, 100]} />
              <Tooltip contentStyle={{ backgroundColor: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: 8, fontSize: 12, color: tooltipColor }} />
              <Line type="monotone" dataKey="cpu" stroke="hsl(var(--info))" strokeWidth={2} dot={false} name={tr("common.cpuPct", { defaultValue: "CPU %" })} />
              <Line type="monotone" dataKey="mem" stroke="hsl(var(--warning))" strokeWidth={2} dot={false} name={tr("ppl.hub.memoryPct", { defaultValue: "Memory %" })} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="rounded-lg p-5" style={{ backgroundColor: s("--hub-bg-surface"), border: `1px solid ${s("--hub-border")}` }}>
          <h3 className="text-sm font-medium mb-4" style={{ color: s("--hub-text-secondary") }}>
            {tr("ppl.hub.cacheHitAndVolumeTitle", { defaultValue: "Cache Hit Rate & Request Volume" })}
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={[
              { t: "00:00", cache: 92, vol: 4.2 }, { t: "04:00", cache: 94, vol: 3.1 }, { t: "08:00", cache: 86, vol: 8.5 },
              { t: "10:00", cache: 78, vol: 12.4 }, { t: "12:00", cache: 81, vol: 11.2 }, { t: "14:00", cache: 74, vol: 14.8 },
              { t: "16:00", cache: 79, vol: 13.1 }, { t: "18:00", cache: 85, vol: 9.6 }, { t: "20:00", cache: 90, vol: 6.3 },
              { t: "22:00", cache: 93, vol: 4.8 }, { t: "Now", cache: 88, vol: 7.2 },
            ]}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
              <XAxis dataKey="t" tick={{ fill: tickFill, fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left" tick={{ fill: tickFill, fontSize: 10 }} axisLine={false} tickLine={false} domain={[0, 100]} />
              <YAxis yAxisId="right" orientation="right" tick={{ fill: tickFill, fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ backgroundColor: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: 8, fontSize: 12, color: tooltipColor }} />
              <Bar yAxisId="right" dataKey="vol" fill="hsl(var(--success))" radius={[2, 2, 0, 0]} name={tr("ppl.hub.volumeKReq", { defaultValue: "Volume (K req)" })} />
              <Line yAxisId="left" type="monotone" dataKey="cache" stroke="hsl(var(--accent))" strokeWidth={2} dot={false} name={tr("ppl.hub.cacheHitPct", { defaultValue: "Cache Hit %" })} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Agent Proxy Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: tr("ppl.hub.directConnections", { defaultValue: "Direct Connections" }), value: "7", color: s("--hub-info"), icon: "⚡" },
          { label: tr("ppl.hub.proxiedAgents", { defaultValue: "Proxied Agents" }), value: "11", color: "hsl(var(--accent))", icon: "🔀" },
          { label: tr("ppl.hub.avgProxyLatency", { defaultValue: "Avg Proxy Latency" }), value: "62ms", color: s("--hub-warning"), icon: "⏱" },
          { label: tr("ppl.hub.cacheSavings", { defaultValue: "Cache Savings" }), value: "34.2 GB", color: s("--hub-success"), icon: "💾" },
        ].map(m => (
          <div key={m.label} className="rounded-lg p-4" style={{ backgroundColor: s("--hub-bg-surface"), border: `1px solid ${s("--hub-border")}` }}>
            <div className="text-lg mb-1">{m.icon}</div>
            <div className="text-xl font-bold font-mono" style={{ color: m.color }}>{m.value}</div>
            <div className="text-[10px] mt-1" style={{ color: s("--hub-text-muted") }}>{m.label}</div>
          </div>
        ))}
      </div>

      {/* Recent Runs Table */}
      <div className="rounded-lg overflow-hidden" style={{ backgroundColor: s("--hub-bg-surface"), border: `1px solid ${s("--hub-border")}` }}>
        <div className="px-5 py-3" style={{ borderBottom: `1px solid ${s("--hub-border")}` }}>
          <h3 className="text-sm font-medium" style={{ color: s("--hub-text-secondary") }}>
            {tr("ppl.hub.recentRuns", { defaultValue: "Recent Runs" })}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr style={{ borderBottom: `1px solid ${s("--hub-border")}`, color: s("--hub-text-muted") }}>
                {[
                  { key: "common.runId", dv: "Run ID" },
                  { key: "common.workflow", dv: "Workflow" },
                  { key: "common.status", dv: "Status" },
                  { key: "common.tenant", dv: "Tenant" },
                  { key: "common.region", dv: "Region" },
                  { key: "common.started", dv: "Started" },
                  { key: "common.duration", dv: "Duration" },
                ].map(h => (
                  <th key={h.key} className="text-left px-4 py-2.5 font-medium">{tr(h.key, { defaultValue: h.dv })}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {liveRuns.slice(0, 15).map(r => (
                <tr key={r.run_id} className="transition-colors cursor-pointer"
                  onClick={() => setSelectedRunId(r.run_id)}
                  style={{ borderBottom: `1px solid ${sm("--hub-border")}` }}
                  onMouseEnter={e => (e.currentTarget.style.backgroundColor = rowHover)}
                  onMouseLeave={e => (e.currentTarget.style.backgroundColor = "transparent")}>
                  <td className="px-4 py-2.5 font-mono" style={{ color: s("--hub-accent-text") }}>{r.run_id.slice(0, 12)}…</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: s("--hub-text") }}>{r.workflow_id}</td>
                  <td className="px-4 py-2.5">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium"
                      style={{ color: hubStatusConfig[r.status]?.color, backgroundColor: hubStatusConfig[r.status]?.bg }}>
                      {tr(`ppl.hub.status.${r.status}`, { defaultValue: r.status.replaceAll("_", " ") })}
                    </span>
                  </td>
                  <td className="px-4 py-2.5" style={{ color: s("--hub-text-secondary") }}>{r.tenant_id}</td>
                  <td className="px-4 py-2.5" style={{ color: s("--hub-text-secondary") }}>{r.region}</td>
                  <td className="px-4 py-2.5" style={{ color: s("--hub-text-secondary") }}>{r.started_at ? new Date(r.started_at).toLocaleTimeString() : "–"}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: s("--hub-text-secondary") }}>{r.duration_ms ? `${(r.duration_ms / 1000).toFixed(1)}s` : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ── Hub Run Detail (inline) ── */
const runDetailStatusHex = {
  queued: { color: "hsl(var(--muted-foreground))", bg: "hsl(var(--muted-foreground) / 0.12)" },
  running: { color: "hsl(var(--info))", bg: "hsl(var(--info) / 0.12)" },
  succeeded: { color: "hsl(var(--success))", bg: "hsl(var(--success) / 0.12)" },
  failed: { color: "hsl(var(--destructive))", bg: "hsl(var(--destructive) / 0.12)" },
  cancelled: { color: "hsl(var(--muted-foreground))", bg: "hsl(var(--muted-foreground) / 0.12)" },
  timed_out: { color: "hsl(var(--warning))", bg: "hsl(var(--warning) / 0.12)" },
  completed: { color: "hsl(var(--success))", bg: "hsl(var(--success) / 0.12)" },
  retrying: { color: "hsl(var(--warning))", bg: "hsl(var(--warning) / 0.12)" },
  pending: { color: "hsl(var(--muted-foreground))", bg: "hsl(var(--muted-foreground) / 0.12)" },
};

/**
 * @param {object} props
 * @param {string} props.runId
 * @param {Array<any>} props.runsData
 * @param {() => void} props.onBack
 */
function HubRunDetailInline({ runId, runsData, onBack }) {
  const s = (v) => `hsl(var(${v}))`;
  const { t: tr } = useTranslation();
  const run = runsData.find(r => r.run_id === runId);
  const runSteps = steps.filter(st => st.run_id === runId);
  const runEvents = events.filter(e => e.run_id === runId);
  const [eventsPage, setEventsPage] = useState(0);
  const eventsPerPage = 10;

  if (!run) return (
    <div className="text-center py-20" style={{ color: s("--hub-text-muted") }}>
      <p className="text-lg">{tr("ppl.hub.runNotFound", { defaultValue: "Run not found" })}</p>
      <button onClick={onBack} className="text-sm mt-2 hover:underline" style={{ color: s("--hub-accent-text") }}>
        ← {tr("common.backToOverview", { defaultValue: "Back to overview" })}
      </button>
    </div>
  );

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm transition-colors hover:opacity-80" style={{ color: s("--hub-text-muted") }}>
        <ArrowLeft className="h-4 w-4" /> {tr("common.backToOverview", { defaultValue: "Back to overview" })}
      </button>

      {/* Header */}
      <div className="rounded-lg p-5" style={{ backgroundColor: s("--hub-bg-surface"), border: `1px solid ${s("--hub-border")}` }}>
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <h1 className="text-lg font-mono" style={{ color: s("--hub-text") }}>{run.run_id}</h1>
              <span className="px-2 py-0.5 rounded text-xs font-medium"
                style={{ color: runDetailStatusHex[run.status]?.color, backgroundColor: runDetailStatusHex[run.status]?.bg }}>
                {tr(`ppl.hub.status.${run.status}`, { defaultValue: String(run.status).replaceAll("_", " ") })}
              </span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-2 text-xs">
              {[
                { key: "common.workflow", dv: "Workflow", value: run.workflow_id, mono: true },
                { key: "common.tenant", dv: "Tenant", value: run.tenant_id },
                { key: "common.region", dv: "Region", value: run.region },
                { key: "common.duration", dv: "Duration", value: run.duration_ms ? `${(run.duration_ms / 1000).toFixed(1)}s` : "–", mono: true },
                { key: "common.created", dv: "Created", value: new Date(run.created_at).toLocaleString() },
                { key: "common.started", dv: "Started", value: run.started_at ? new Date(run.started_at).toLocaleString() : "–" },
                { key: "common.completed", dv: "Completed", value: run.completed_at ? new Date(run.completed_at).toLocaleString() : "–" },
              ].map(({ key, dv, value, mono }) => (
                <div key={key}>
                  <span style={{ color: s("--hub-text-muted") }}>{tr(key, { defaultValue: dv })}:</span>{" "}
                  <span className={mono ? "font-mono" : ""} style={{ color: s("--hub-text"), marginLeft: 4 }}>{String(value)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Steps */}
      <div className="rounded-lg overflow-hidden" style={{ backgroundColor: s("--hub-bg-surface"), border: `1px solid ${s("--hub-border")}` }}>
        <div className="px-5 py-3" style={{ borderBottom: `1px solid ${s("--hub-border")}` }}>
          <h2 className="text-sm font-medium" style={{ color: s("--hub-text-secondary") }}>
            {tr("ppl.hub.stepTimeline", { defaultValue: "Step Timeline" })}
          </h2>
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr style={{ borderBottom: `1px solid ${s("--hub-border")}`, color: s("--hub-text-muted") }}>
              {[
                { key: "common.step", dv: "Step" },
                { key: "common.type", dv: "Type" },
                { key: "common.status", dv: "Status" },
                { key: "common.started", dv: "Started" },
                { key: "common.duration", dv: "Duration" },
                { key: "common.flags", dv: "Flags" },
              ].map(h => <th key={h.key} className="text-left px-4 py-2.5 font-medium">{tr(h.key, { defaultValue: h.dv })}</th>)}
            </tr>
          </thead>
          <tbody>
            {runSteps.map(st => (
              <tr key={st.step_id} style={{ borderBottom: `1px solid ${s("--hub-border")}` }}>
                <td className="px-4 py-2.5 font-mono" style={{ color: s("--hub-text") }}>{st.name}</td>
                <td className="px-4 py-2.5" style={{ color: s("--hub-text-secondary") }}>{st.step_type}</td>
                <td className="px-4 py-2.5">
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-medium"
                    style={{ color: runDetailStatusHex[st.status]?.color, backgroundColor: runDetailStatusHex[st.status]?.bg }}>
                    {tr(`ppl.hub.status.${st.status}`, { defaultValue: String(st.status).replaceAll("_", " ") })}
                  </span>
                </td>
                <td className="px-4 py-2.5" style={{ color: s("--hub-text-secondary") }}>{new Date(st.started_at).toLocaleTimeString()}</td>
                <td className="px-4 py-2.5 font-mono" style={{ color: s("--hub-text-secondary") }}>{st.duration_ms ? `${(st.duration_ms / 1000).toFixed(1)}s` : "–"}</td>
                <td className="px-4 py-2.5 flex gap-1">
                  {st.policy_denied && (
                    <span className="px-1 py-0.5 rounded text-[9px]" style={{ backgroundColor: `${s("--hub-error")}18`, color: s("--hub-error") }}>
                      {tr("ppl.hub.flags.policyDenied", { defaultValue: "POLICY DENIED" })}
                    </span>
                  )}
                  {st.budget_exceeded && (
                    <span className="px-1 py-0.5 rounded text-[9px]" style={{ backgroundColor: `${s("--hub-warning")}18`, color: s("--hub-warning") }}>
                      {tr("ppl.hub.flags.budgetExceeded", { defaultValue: "BUDGET EXCEEDED" })}
                    </span>
                  )}
                  {st.error && <span className="text-[9px]" style={{ color: s("--hub-error") }}>{st.error}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Events */}
      <div className="rounded-lg overflow-hidden" style={{ backgroundColor: s("--hub-bg-surface"), border: `1px solid ${s("--hub-border")}` }}>
        <div className="px-5 py-3 flex items-center justify-between" style={{ borderBottom: `1px solid ${s("--hub-border")}` }}>
          <h2 className="text-sm font-medium" style={{ color: s("--hub-text-secondary") }}>
            {tr("ppl.hub.runEvents", { defaultValue: "Run Events" })}
          </h2>
          <span className="text-[10px]" style={{ color: s("--hub-text-muted") }}>
            {runEvents.length} {tr(runEvents.length === 1 ? "common.event" : "common.events", { defaultValue: runEvents.length === 1 ? "event" : "events" })}
          </span>
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr style={{ borderBottom: `1px solid ${s("--hub-border")}`, color: s("--hub-text-muted") }}>
              {[
                { key: "common.event", dv: "Event" },
                { key: "common.timestamp", dv: "Timestamp" },
                { key: "common.traceId", dv: "Trace ID" },
                { key: "common.step", dv: "Step" },
                { key: "common.details", dv: "Details" },
              ].map(h => <th key={h.key} className="text-left px-4 py-2.5 font-medium">{tr(h.key, { defaultValue: h.dv })}</th>)}
            </tr>
          </thead>
          <tbody>
            {runEvents.slice(eventsPage * eventsPerPage, (eventsPage + 1) * eventsPerPage).map((e, i) => (
              <tr key={i} style={{ borderBottom: `1px solid ${s("--hub-border")}` }}>
                <td className="px-4 py-2.5 font-mono" style={{ color: s("--hub-text") }}>{e.event_type}</td>
                <td className="px-4 py-2.5" style={{ color: s("--hub-text-secondary") }}>{new Date(e.timestamp).toLocaleString()}</td>
                <td className="px-4 py-2.5 font-mono" style={{ color: s("--hub-text-muted") }}>{e.trace_id}</td>
                <td className="px-4 py-2.5 font-mono" style={{ color: s("--hub-text-secondary") }}>{e.step_id || "–"}</td>
                <td className="px-4 py-2.5" style={{ color: s("--hub-text-secondary") }}>{e.details || "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {runEvents.length > eventsPerPage && (
          <div className="px-5 py-3 flex gap-2" style={{ borderTop: `1px solid ${s("--hub-border")}` }}>
            <button onClick={() => setEventsPage(p => Math.max(0, p - 1))} disabled={eventsPage === 0}
              className="text-xs disabled:opacity-30" style={{ color: s("--hub-text-muted") }}>← {tr("common.prev", { defaultValue: "Prev" })}</button>
            <button onClick={() => setEventsPage(p => p + 1)} disabled={(eventsPage + 1) * eventsPerPage >= runEvents.length}
              className="text-xs disabled:opacity-30" style={{ color: s("--hub-text-muted") }}>{tr("common.next", { defaultValue: "Next" })} →</button>
          </div>
        )}
      </div>
    </motion.div>
  );
}

