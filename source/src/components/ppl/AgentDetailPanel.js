import React, {useState, useEffect, useMemo} from "react";
import { useSelector } from "react-redux";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft, Star, ShieldCheck, FileCheck, Eye, Play, Users, Bot, Clock,
  DollarSign, TrendingUp, BookOpen, FileText, GitBranch, CheckCircle2,
  XCircle, AlertTriangle, Zap, Activity, Server, Cpu, BarChart3,
  ChevronDown, ChevronRight, ExternalLink, Download, Copy, Tag, Wrench, Lightbulb
} from "lucide-react";
import { useParams } from "react-router-dom";
import WikiDocBody from "./WikiDocBody.js";
import DataProductDetailPanel from "./DataProductDetailPanel";
import { accent, usePPLTheme } from "./PPLThemeContext";
import {getSignedUrl, getCdnBaseUrl} from "../../helpers/Local/CloudfrontSigner.js"

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

const badgeIcons = {
  "IT Verified": ShieldCheck, "NERC Compliant": FileCheck, "Audit Enabled": Eye,
  "PUC Approved": ShieldCheck, "Safety Certified": ShieldCheck, "OSHA Compliant": ShieldCheck,
};

// Mock execution steps
const generateExecutionSteps = (agent, tr) => [
  { step: 1, label: tr("ppl.agentDetails.exec.initialize", { defaultValue: "Initialize" }), description: `Load ${agent?.name || "agent"} configuration`, duration: "0.3s", status: "completed" },
  { step: 2, label: tr("ppl.agentDetails.exec.authenticate", { defaultValue: "Authenticate" }), description: "Validate credentials & permissions", duration: "0.5s", status: "completed" },
  { step: 3, label: tr("ppl.agentDetails.exec.connect", { defaultValue: "Connect" }), description: `Connect to ${agent?.integrations?.[0] || "API"}`, duration: "1.2s", status: "completed" },
  { step: 4, label: tr("ppl.agentDetails.exec.process", { defaultValue: "Process" }), description: "Execute primary analysis pipeline", duration: "3.8s", status: "running" },
  { step: 5, label: tr("ppl.agentDetails.exec.validate", { defaultValue: "Validate" }), description: "Run compliance & quality checks", duration: "1.1s", status: "pending" },
  { step: 6, label: tr("ppl.agentDetails.exec.output", { defaultValue: "Output" }), description: "Generate results & notifications", duration: "0.4s", status: "pending" },
];

const generateTechDocs = (agent, tr) => [
  { title: tr("ppl.agentDetails.techDocs.apiReference", { defaultValue: "API Reference" }), description: tr("ppl.agentDetails.techDocs.apiReferenceDesc", { defaultValue: "REST & A2A endpoint specifications" }), icon: Server, url: "#" },
  {
    title: tr("ppl.agentDetails.techDocs.integrationGuide", { defaultValue: "Integration Guide" }),
    description: tr("ppl.agentDetails.techDocs.integrationGuideDesc", {
      defaultValue: "Connect to {{system}}",
      system: agent?.integrations?.[0] || tr("ppl.agentDetails.techDocs.systems", { defaultValue: "systems" }),
    }),
    icon: Cpu,
    url: "#",
  },
  { title: tr("ppl.agentDetails.techDocs.configurationSchema", { defaultValue: "Configuration Schema" }), description: tr("ppl.agentDetails.techDocs.configurationSchemaDesc", { defaultValue: "YAML/JSON config parameters" }), icon: FileText, url: "#" },
  { title: tr("ppl.agentDetails.techDocs.runbook", { defaultValue: "Runbook" }), description: tr("ppl.agentDetails.techDocs.runbookDesc", { defaultValue: "Operational procedures & troubleshooting" }), icon: BookOpen, url: "#" },
  { title: tr("ppl.agentDetails.techDocs.dataDictionary", { defaultValue: "Data Dictionary" }), description: tr("ppl.agentDetails.techDocs.dataDictionaryDesc", { defaultValue: "Input/output field definitions" }), icon: BarChart3, url: "#" },
  { title: tr("ppl.agentDetails.techDocs.releaseNotes", { defaultValue: "Release Notes" }), description: tr("ppl.agentDetails.techDocs.releaseNotesDesc", { defaultValue: "Changelog & migration guides" }), icon: GitBranch, url: "#" },
];

export default function AgentDetailPanel({ agent, light, t, onBack, onRun }) {
  const { t: tr } = useTranslation();
  const { theme } = usePPLTheme();
  const a = accent(theme);
  const [activeSection, setActiveSection] = useState("about");
  const [expandedWiki, setExpandedWiki] = useState(-1);
  const [contributionId, setContributionId] = useState(agent?.contribution_id);
  const executionSteps = useMemo(() => generateExecutionSteps(agent, tr), [agent, tr]);
  const techDocs = useMemo(() => generateTechDocs(agent, tr), [agent, tr]);

  const { assetsId } = useParams();
  const assetType = (assetsId ?? '').split('_')[0].toLowerCase();
  // const contributionId = agent.contribution_id;
  const [data, setData] = useState({});
  const selectedLanguage = useSelector((state) => state?.commonReducer?.currentLang);
  const s3FolderName = selectedLanguage.split('-')[0] || "en"; // e.g., 'en' from 'en-English'

  // Update contributionId when agent prop changes
  useEffect(() => {
    if (agent?.contribution_id) {
      setContributionId(agent.contribution_id);
    }
  }, [agent?.contribution_id]);

  useEffect(() => {
    if (!contributionId || !process.env.CDN_URL) return;

    let cancelled = false;

    (async () => {
      try {
        console.log("inside")
      const cdnBaseUrl = getCdnBaseUrl();
      const rawUrl = `${cdnBaseUrl}/contribution/${assetType}/${contributionId}/manifest/${s3FolderName}/manifest.json`;

        const signedUrl = await getSignedUrl(rawUrl);
        if (cancelled) return;

        let res = await fetch(signedUrl, {
          method: "GET",
          credentials: "include",
          headers: { Accept: "application/json" },
        });

        if (!res.ok) {
          const signedUrl = await getSignedUrl(`${cdnBaseUrl}/contribution/${assetType}/${contributionId}/manifest/manifest.json`);
          if (signedUrl) {
            res = await fetch(signedUrl, {
              method: "GET",
              credentials: "include",
              headers: { Accept: "application/json" },
            });

            if (!res.ok) {
              const text = await res.text().catch(() => "");
              throw new Error(`Fetch failed: ${res.status} ${res.statusText} ${text}`);
            }
          }
          else {
            const text = await res.text().catch(() => "");
            throw new Error(`Fetch failed: ${res.status} ${res.statusText} ${text}`);
          }
        }

        const json = await res.json();
        if (!cancelled) {
          setData(json || {});
        }
      } catch (e) {
        console.error("fetch error:", e);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [contributionId, assetType, s3FolderName]);

  const hideTabs = assetType === "mcp" || assetType === "plugin"
    ? ["preview", "techdocs", "offers", "pricing", "roi", "compliance"]
    : assetType === "skill"
      ? ["roi", "wiki", "tools"]
      : ["tools"];

  const sections = useMemo(() => ([
    { id: "about", label: tr("ppl.agentDetails.sections.about", { defaultValue: "About" }), icon: Bot },
    { id: "preview", label: tr("ppl.agentDetails.sections.preview", { defaultValue: "Execution Preview" }), icon: Play },
    { id: "offers", label: tr("ppl.agentDetails.sections.offers", { defaultValue: "What It Offers" }), icon: Zap },
    { id: "pricing", label: tr("ppl.agentDetails.sections.pricing", { defaultValue: "Pricing" }), icon: DollarSign },
    { id: "roi", label: tr("ppl.agentDetails.sections.roi", { defaultValue: "ROI" }), icon: TrendingUp },
    { id: "wiki", label: tr("ppl.agentDetails.sections.wiki", { defaultValue: "Wiki" }), icon: BookOpen },
    { id: "techdocs", label: tr("ppl.agentDetails.sections.techdocs", { defaultValue: "Tech Docs" }), icon: FileText },
    { id: "versions", label: tr("ppl.agentDetails.sections.versions", { defaultValue: "Versions" }), icon: GitBranch },
    { id: "compliance", label: tr("ppl.agentDetails.sections.compliance", { defaultValue: "Compliance" }), icon: ShieldCheck },
    { id: "tools", label: assetType === "plugin" ? "Components" : "Tools", icon: Wrench },
  ].filter(s => !hideTabs.includes(s.id))), [tr, hideTabs, assetType]);

  const statusColor = (s) => {
    if (s === "passed") return light ? "text-[hsl(152_60%_30%)] bg-[hsl(152_60%_40%/0.08)]" : "text-[hsl(152_60%_55%)] bg-[hsl(152_60%_40%/0.12)]";
    if (s === "warning") return light ? "text-[hsl(38_80%_40%)] bg-[hsl(38_80%_50%/0.08)]" : "text-[hsl(38_80%_55%)] bg-[hsl(38_80%_50%/0.12)]";
    if (s === "failed") return light ? "text-[hsl(0_72%_45%)] bg-[hsl(0_72%_50%/0.08)]" : "text-[hsl(0_72%_55%)] bg-[hsl(0_72%_50%/0.12)]";
    return light ? "text-[hsl(200_10%_55%)] bg-[hsl(200_10%_55%/0.08)]" : "text-[hsl(200_10%_45%)] bg-[hsl(200_10%_45%/0.12)]";
  };

  const versionStatusColor = (s) => {
    if (s === "current") return `${a.solidBg} text-white`;
    if (s === "stable") return light ? "bg-[hsl(152_60%_40%/0.1)] text-[hsl(152_60%_30%)]" : "bg-[hsl(152_60%_40%/0.12)] text-[hsl(152_60%_55%)]";
    if (s === "deprecated") return light ? "bg-[hsl(38_80%_50%/0.1)] text-[hsl(38_80%_40%)]" : "bg-[hsl(38_80%_50%/0.12)] text-[hsl(38_80%_55%)]";
    return light ? "bg-[hsl(200_10%_90%)] text-[hsl(200_10%_50%)]" : "bg-[hsl(200_25%_15%)] text-[hsl(200_10%_50%)]";
  };

  const stepStatusIcon = (s) => {
    if (s === "completed") return <CheckCircle2 className="h-4 w-4 text-[hsl(152_60%_45%)]" />;
    if (s === "running") return <Activity className={`h-4 w-4 ${a.softText} animate-pulse`} />;
    return <Clock className="h-4 w-4 text-[hsl(200_10%_50%)]" />;
  };
  // const isLoading =
  //   fetchAgentsQueryLoading ||
  //   fetchMCPsQueryLoading ||
  //   !Assetsdata?.length ||
  //   !data;

  const catalogNames = Array.isArray(agent?.catalog_data_names)
    ? agent.catalog_data_names
    : agent?.catalog_data_names
      ? [agent.catalog_data_names]
      : [];

  const visibleNames = catalogNames.slice(0, 2);
  const remainingCount = catalogNames.length - visibleNames.length;
  const remainingNames = catalogNames.slice(2);

  const isDataProduct = assetType === "dataproduct";
  const versionsRows = useMemo(() => {
    const currentVersion = String(data?.version || "").trim();
    const currentLastUpdated = String(data?.lastUpdated || "").trim();
    const author = data?.publisher || tr("common.na", { defaultValue: "N/A" });

    const rawHistory = Array.isArray(data?.versionHistory) ? data.versionHistory : [];
    const normalizedHistory = rawHistory
      .map((entry) => {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) return null;
        const version = String(entry.version || "").trim();
        const date = String(entry.lastUpdated || "").trim();
        if (!version || !date) return null;
        return { version, date };
      })
      .filter(Boolean);

    // Backward compatibility for older manifests.
    const prevVersionLegacy = String(data?.prevVersion || "").trim();
    const prevLastUpdatedLegacy = String(data?.prevLastUpdated || "").trim();
    if (prevVersionLegacy && prevLastUpdatedLegacy) {
      normalizedHistory.push({ version: prevVersionLegacy, date: prevLastUpdatedLegacy });
    }

    const dedupeMap = new Map();
    normalizedHistory.forEach((entry) => {
      dedupeMap.set(`${entry.version}::${entry.date}`, entry);
    });
    const uniqueHistory = Array.from(dedupeMap.values()).sort((a, b) => {
      const aTs = Date.parse(a.date);
      const bTs = Date.parse(b.date);
      if (Number.isFinite(aTs) && Number.isFinite(bTs)) return bTs - aTs;
      return String(b.date).localeCompare(String(a.date));
    });

    const rows = [];
    if (currentVersion) {
      rows.push({
        version: currentVersion,
        date: currentLastUpdated,
        status: "current",
        changes: tr("ppl.agentDetails.versions.currentChange", { defaultValue: "Current published contribution." }),
        author,
      });
    }
    uniqueHistory.forEach((entry) => {
      if (entry.version === currentVersion && entry.date === currentLastUpdated) return;
      rows.push({
        version: entry.version,
        date: entry.date,
        status: "stable",
        changes: tr("ppl.agentDetails.versions.previousChange", { defaultValue: "Previous published contribution." }),
        author,
      });
    });
    return rows;
  }, [data, tr]);
  const formatVersionDate = (value) => {
    const raw = String(value || "").trim();
    if (!raw) return tr("common.na", { defaultValue: "N/A" });
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) return raw;
    return parsed.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.3 }}>

      {isDataProduct ? (
        <DataProductDetailPanel
          agent={agent}
          light={light}
          t={t}
          onBack={onBack}
          manifestData={data}
        />
      ) : (
      <>
      {/* Back + Header */}
      <div className="flex items-center gap-4 mb-6">
        <button onClick={onBack} className={`h-9 w-9 rounded-xl flex items-center justify-center ${t.cardBg} border ${t.border} ${t.textSecondary} hover:${t.textPrimary} transition-colors`}>
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className={`text-2xl font-medium ${t.textPrimary}`}>{agent?.name || tr("ppl.agentDetails.fallbackTitle", { defaultValue: "Agent Details" })}</h1>
            <div className="flex items-center gap-1.5 min-w-0">
              {visibleNames.map((name) => (
                <span
                  key={name}
                  title={name}
                  className={`px-2 py-0.5 rounded-lg text-[11px] font-medium uppercase max-w-[120px] whitespace-nowrap overflow-hidden truncate ${a.softBg} ${a.softText}`}
                >
                  {name}
                </span>
              ))}

              {/* Remaining count */}
              {remainingCount > 0 && (
                <span
                  className={`flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-medium shrink-0 ${a.softBg} ${a.softText}`}
                  title={remainingNames.join(", ")}
                >
                  +{remainingCount}
                </span>
              )}
            </div>
          </div>
          <p className={`text-sm ${t.textSecondary} mt-1`}>{agent?.description ? (agent.description.includes('.') ? agent.description.slice(0, agent.description.indexOf('.') + 1) : agent.description) : tr("ppl.agentDetails.noDescription", { defaultValue: "No description available" })}</p>

        </div>
        <div className="flex items-center gap-3">
          {data.usage?.rating && (
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg ${light ? "bg-[hsl(25_95%_53%/0.08)]" : "bg-[hsl(25_95%_53%/0.12)]"}`}>
              <Star className="h-4 w-4 text-[hsl(25_95%_53%)] fill-[hsl(25_95%_53%)]" />
              <span className={`text-sm font-medium ${t.textPrimary}`}>{data.usage.rating}</span>
            </div>
          )}
          {data.usage?.total_runs != null && (
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg ${light ? "bg-[hsl(200_15%_96%)]" : "bg-[hsl(200_25%_12%)]"}`}>
              <Users className={`h-4 w-4 ${a.softText}`} />
              <span className={`text-sm font-medium ${t.textPrimary}`}>{Number(data.usage.total_runs).toLocaleString()} {tr("common.runs", { defaultValue: "runs" })}</span>
            </div>
          )}
          {/* {onRun && (
            <button
              onClick={() => onRun(agent)}
              className={`h-11 px-7 rounded-full ${a.runAgentBg} text-white text-[15px] font-medium flex items-center gap-2 ${a.runAgentHover} active:scale-[0.98] transition-all ${a.runAgentShadow}`}
            >
              <Play className="h-4 w-4" /> {tr("common.runAgent", { defaultValue: "Run Agent" })}
            </button>
          )} */}
        </div>
      </div>

      {/* Section Nav */}
      <div className={`flex gap-1 p-1 rounded-xl ${t.cardBg} border ${t.border} mb-6 overflow-x-auto`}>
        {sections.map(s => (
          <button key={s.id} onClick={() => setActiveSection(s.id)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
              activeSection === s.id
              ? `${a.solidBg} text-white shadow-md`
              : `${t.textSecondary} hover:${t.textPrimary} ${a.softHover}`
              }`}>
            <s.icon className="h-3.5 w-3.5" />
            {s.label}
          </button>
        ))}
      </div>

      {/* Section Content */}
      {(data || agent) ? (
        <AnimatePresence mode="wait">
          <motion.div key={activeSection} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>

            {/* About */}
            {activeSection === "about" && (
              (data.description || agent?.description) ? (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className={`lg:col-span-2 ${t.cardBg} rounded-2xl border ${t.border} p-6`}>
                    <h2 className={`text-lg font-medium ${t.textPrimary} mb-4`}>{tr("ppl.agentDetails.aboutThisAgent", { defaultValue: "About This Agent" })}</h2>
                    <p className={`text-sm ${t.textSecondary} leading-relaxed mb-4`}>{data.description || agent?.description}</p>
                    <div className="flex flex-wrap gap-2 mt-6">
                      {(data.capabilities || agent?.capabilities || []).map(badge => {
                        const Icon = badgeIcons[badge] || ShieldCheck;
                        return (
                          <span key={badge} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[16px] text-xs font-medium ${a.metadataBadgeBg} ${a.metadataBadgeText}`}>
                            <Icon className="h-3.5 w-3.5" />{badge}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className={`${t.cardBg} rounded-2xl border ${t.border} p-5`}>
                      <h3 className={`text-sm font-medium ${t.textPrimary} mb-3`}>{tr("ppl.agentDetails.quickFacts", { defaultValue: "Quick Facts" })}</h3>
                      {[
                        { label: tr("common.category", { defaultValue: "Category" }), value: data.category?.[0]?.values?.[0] || data.department },
                        { label: tr("common.department", { defaultValue: "Department" }), value: data.department },
                        { label: tr("common.rating", { defaultValue: "Rating" }), value: data.usage?.rating },
                        { label: tr("common.totalRuns", { defaultValue: "Total Runs" }), value: data.usage?.total_runs },
                        { label: tr("common.integrations", { defaultValue: "Integrations" }), value: String((data.integration || []).length) },
                        { label: tr("common.currentVersion", { defaultValue: "Current Version" }), value: data.version },
                        { label: tr("common.lastUpdated", { defaultValue: "Last Updated" }), value: data.lastUpdated ? new Date(data.lastUpdated).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : tr("common.na", { defaultValue: "N/A" }) },
                        { label: tr("common.publisher", { defaultValue: "Publisher" }), value: data.publisher },
                      ].map(f => (
                        <div key={f.label} className={`flex justify-between py-2 border-b last:border-0 ${t.border}`}>
                          <span className={`text-xs ${t.textMuted}`}>{f.label}</span>
                          <span className={`text-xs font-medium ${t.textPrimary}`}>{f.value || tr("common.na", { defaultValue: "N/A" })}</span>
                        </div>
                      ))}
                    </div>
                    <div className={`${t.cardBg} rounded-2xl border ${t.border} p-5`}>
                      <h3 className={`text-sm font-medium ${t.textPrimary} mb-3`}>{tr("common.integrations", { defaultValue: "Integrations" })}</h3>
                      <div className="flex flex-wrap gap-2">
                        {(data.integration || []).length > 0 ? data.integration.map(i => (
                          <span key={i} className={`px-3 py-1.5 rounded-lg text-xs font-medium ${light ? "bg-[hsl(200_15%_96%)] text-[hsl(200_30%_30%)]" : "bg-[hsl(200_25%_14%)] text-[hsl(200_15%_65%)]"}`}>
                            {i}
                          </span>
                        )) : <span className={`text-xs ${t.textMuted}`}>{tr("ppl.agentDetails.noIntegrationsListed", { defaultValue: "No integrations listed" })}</span>}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className={`${t.cardBg} rounded-2xl border ${t.border} p-12 flex flex-col items-center justify-center`}>
                  <Bot className={`h-10 w-10 ${t.textMuted} mb-3`} />
                  <p className={`text-sm font-medium ${t.textPrimary} mb-1`}>{tr("ppl.agentDetails.noDetailsAvailable", { defaultValue: "No details available" })}</p>
                  <p className={`text-xs ${t.textMuted}`}>{tr("ppl.agentDetails.noAboutProvided", { defaultValue: "About information has not been provided for this agent." })}</p>
                </div>
              )
            )}

            {/* Execution Preview */}
            {activeSection === "preview" && (
              <div className={`${t.cardBg} rounded-2xl border ${t.border} p-6`}>
                <h2 className={`text-lg font-medium ${t.textPrimary} mb-2`}>{tr("ppl.agentDetails.executionPreview", { defaultValue: "Execution Preview" })}</h2>
                <p className={`text-sm ${t.textMuted} mb-6`}>{tr("ppl.agentDetails.simulatedRunPipelineFor", { defaultValue: "Simulated run pipeline for {{name}}", name: data.stepName || agent?.name || " " })}</p>
                <div className="space-y-3">
                  {executionSteps.map((step, i) => (
                    <motion.div key={step.step} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
                    className={`flex items-center gap-4 p-4 rounded-xl border ${
                      step.status === "running" ? `${a.border} ${a.softBg}` : t.border + " " + (light ? "bg-[hsl(200_15%_98%)]" : "bg-[hsl(200_25%_9%)]")
                        }`}>
                    <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${
                      step.status === "completed" ? "bg-[hsl(152_60%_40%/0.1)]" : step.status === "running" ? a.softBg : (light ? "bg-[hsl(200_15%_94%)]" : "bg-[hsl(200_25%_14%)]")
                        }`}>
                        {stepStatusIcon(step.status)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className={`text-sm font-medium ${t.textPrimary}`}>{tr("common.step", { defaultValue: "Step" })} {step.step}: {step.label}</span>
                          {step.status === "running" && (
                            <span className={`text-[10px] px-2 py-0.5 rounded-full ${a.softBg} ${a.softText} font-medium animate-pulse`}>
                              {tr("ppl.hub.status.running", { defaultValue: "Running" })}
                            </span>
                          )}
                        </div>
                        <p className={`text-xs ${t.textMuted} mt-0.5`}>{step.description}</p>
                      </div>
                      <span className={`text-xs font-mono ${t.textMuted}`}>{step.duration}</span>
                    </motion.div>
                  ))}
                </div>
                <div className={`mt-6 p-4 rounded-xl ${light ? "bg-[hsl(200_15%_96%)]" : "bg-[hsl(200_25%_9%)]"} border ${t.border}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-sm font-medium ${t.textPrimary}`}>{tr("ppl.agentDetails.estimatedTotalDuration", { defaultValue: "Estimated Total Duration" })}</span>
                    <span className={`text-sm font-medium font-mono ${t.textPrimary}`}>7.3s</span>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-[hsl(200_15%_90%)] overflow-hidden">
                    <motion.div initial={{ width: 0 }} animate={{ width: "55%" }} transition={{ duration: 2, ease: "easeInOut" }}
                      className="h-full rounded-full bg-gradient-to-r from-[hsl(187_100%_27%)] to-[hsl(152_60%_45%)]" />
                  </div>
                </div>
              </div>
            )}

            {/* What It Offers */}
            {activeSection === "offers" && (
              data.usecases?.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {data.usecases.map((offer, i) => (
                    <motion.div key={offer.title} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                      className={`${t.cardBg} rounded-2xl border ${t.border} p-6`}>
                      <div className={`h-10 w-10 rounded-xl flex items-center justify-center mb-4 ${a.softBg}`}>
                        <Zap className={`h-5 w-5 ${a.softText}`} />
                      </div>
                      <h3 className={`text-sm font-medium ${t.textPrimary} mb-2`}>{offer.title}</h3>
                      <p className={`text-xs ${t.textSecondary} leading-relaxed`}>{offer.description}</p>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className={`${t.cardBg} rounded-2xl border ${t.border} p-12 flex flex-col items-center justify-center`}>
                  <Zap className={`h-10 w-10 ${t.textMuted} mb-3`} />
                  <p className={`text-sm font-medium ${t.textPrimary} mb-1`}>{tr("ppl.agentDetails.noUseCasesAvailable", { defaultValue: "No use cases available" })}</p>
                  <p className={`text-xs ${t.textMuted}`}>{tr("ppl.agentDetails.noUseCasesProvided", { defaultValue: "Use case information has not been provided for this agent." })}</p>
                </div>
              )
            )}

            {/* Pricing */}
            {activeSection === "pricing" && (
              (data.roiAndValue?.pricing?.pricingModel || data.roiAndValue?.pricing?.basePrice || data.roiAndValue?.pricing?.benefits?.value?.length > 0) ? (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className={`lg:col-span-2 ${t.cardBg} rounded-2xl border ${t.border} p-6`}>
                    <h2 className={`text-lg font-medium ${t.textPrimary} mb-4`}>{tr("ppl.agentDetails.pricingModelTitle", { defaultValue: "Pricing Model" })}</h2>
                    <div className="grid grid-cols-2 gap-4 mb-6">
                      {[
                        { label: tr("ppl.agentDetails.pricingModel", { defaultValue: "Pricing Model" }), value: data.roiAndValue?.pricing?.pricingModel },
                        { label: tr("ppl.agentDetails.basePrice", { defaultValue: "Base Price" }), value: data.roiAndValue?.pricing?.basePrice },
                        { label: tr("ppl.agentDetails.perRun", { defaultValue: "Per Run" }), value: data.roiAndValue?.pricing?.pricePerRun },
                        { label: tr("ppl.agentDetails.estimatedMonthlyCost", { defaultValue: "Est. Monthly Cost" }), value: data.roiAndValue?.pricing?.estimatedMonthlyPrice },
                      ].map(p => (
                        <div key={p.label} className={`p-4 rounded-xl ${light ? "bg-[hsl(200_15%_97%)]" : "bg-[hsl(200_25%_9%)]"} border ${t.border}`}>
                          <span className={`text-xs ${t.textMuted} block mb-1`}>{p.label}</span>
                          <span className={`text-lg font-medium ${t.textPrimary}`}>{p.value || tr("common.na", { defaultValue: "N/A" })}</span>
                        </div>
                      ))}
                    </div>
                    {(data.roiAndValue?.pricing?.benefits?.value || []).length > 0 && (
                      <div className={`p-4 rounded-xl border-2 ${a.border} ${a.softBg}`}>
                        <div className="flex items-center gap-2 mb-3">
                          <Tag className={`h-4 w-4 ${a.softText}`} />
                          <span className={`text-sm font-medium ${t.textPrimary}`}>{data.roiAndValue?.pricing?.benefits?.label || tr("ppl.agentDetails.enterpriseTier", { defaultValue: "Enterprise Tier" })}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {data.roiAndValue.pricing.benefits.value.map(inc => (
                            <div key={inc} className="flex items-center gap-2">
                              <CheckCircle2 className="h-3.5 w-3.5 text-[hsl(152_60%_45%)]" />
                              <span className={`text-xs ${t.textSecondary}`}>{inc}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className={`${t.cardBg} rounded-2xl border ${t.border} p-5`}>
                    <h3 className={`text-sm font-medium ${t.textPrimary} mb-4`}>{tr("ppl.agentDetails.costBreakdown", { defaultValue: "Cost Breakdown" })}</h3>
                    <div className="space-y-3">
                      {Object.entries(data.roiAndValue?.pricing?.costBreakdown || {}).length > 0 ? Object.entries(data.roiAndValue.pricing.costBreakdown).map(([key, value]) => (
                        <div key={key}>
                          <div className="flex justify-between mb-1">
                            <span className={`text-xs ${t.textMuted}`}>{key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1')}</span>
                            <span className={`text-xs font-medium ${t.textPrimary}`}>{value}</span>
                          </div>
                          <div className={`h-1.5 rounded-full ${light ? "bg-[hsl(200_15%_92%)]" : "bg-[hsl(200_25%_15%)]"}`}>
                            <div className={`h-full rounded-full ${a.solidBg}`} style={{ width: value }} />
                          </div>
                        </div>
                      )) : <span className={`text-xs ${t.textMuted}`}>{tr("ppl.agentDetails.noCostBreakdownAvailable", { defaultValue: "No cost breakdown available" })}</span>}
                    </div>
                  </div>
                </div>
              ) : (
                <div className={`${t.cardBg} rounded-2xl border ${t.border} p-12 flex flex-col items-center justify-center`}>
                  <DollarSign className={`h-10 w-10 ${t.textMuted} mb-3`} />
                  <p className={`text-sm font-medium ${t.textPrimary} mb-1`}>{tr("ppl.agentDetails.noPricingAvailable", { defaultValue: "No pricing available" })}</p>
                  <p className={`text-xs ${t.textMuted}`}>{tr("ppl.agentDetails.noPricingProvided", { defaultValue: "Pricing information has not been provided for this agent." })}</p>
                </div>
              )
            )}

            {/* ROI */}
            {activeSection === "roi" && (
              data.roiAndValue?.roi ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                    {[
                      { label: tr("ppl.agentDetails.roi.monthlySavings", { defaultValue: "Monthly Savings" }), value: data.roiAndValue.roi.monthlyCostSaved, icon: DollarSign, color: "text-[hsl(152_60%_45%)]" },
                      { label: tr("ppl.agentDetails.roi.hoursSavedPerMonth", { defaultValue: "Hours Saved/Month" }), value: data.roiAndValue.roi.hoursSavedPerMonth, icon: Clock, color: a.softText },
                      { label: tr("ppl.agentDetails.roi.errorReduction", { defaultValue: "Error Reduction" }), value: data.roiAndValue.roi.errorReduction, icon: TrendingUp, color: "text-[hsl(25_95%_53%)]" },
                      { label: tr("ppl.agentDetails.roi.paybackPeriod", { defaultValue: "Payback Period" }), value: data.roiAndValue.roi.paybackPeriod, icon: Activity, color: "text-[hsl(260_60%_60%)]" },
                      { label: tr("ppl.agentDetails.roi.adoptionRate", { defaultValue: "Adoption Rate" }), value: data.roiAndValue.roi.adoptionRate, icon: Users, color: a.softText },
                      { label: tr("ppl.agentDetails.roi.satisfaction", { defaultValue: "Satisfaction" }), value: data.roiAndValue.roi.satisfaction, icon: Star, color: "text-[hsl(25_95%_53%)]" },
                    ].map((m, i) => (
                      <motion.div key={m.label} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.06 }}
                        className={`${t.cardBg} rounded-2xl border ${t.border} p-5`}>
                        <m.icon className={`h-5 w-5 ${m.color} mb-2`} />
                        <p className={`text-2xl font-medium ${t.textPrimary}`}>{m.value || "N/A"}</p>
                        <p className={`text-xs ${t.textMuted} mt-1`}>{m.label}</p>
                      </motion.div>
                    ))}
                  </div>
                  <div className={`${t.cardBg} rounded-2xl border ${t.border} p-6`}>
                    <h3 className={`text-sm font-medium ${t.textPrimary} mb-4`}>{tr("ppl.agentDetails.roi.impactSummary", { defaultValue: "ROI Impact Summary" })}</h3>
                    <p className={`text-sm ${t.textSecondary} leading-relaxed`}>{data.roiAndValue?.roi?.roiImpactSummary || tr("ppl.agentDetails.roi.noSummaryAvailable", { defaultValue: "No summary available." })}</p>
                  </div>
                </div>
              ) : (
                <div className={`${t.cardBg} rounded-2xl border ${t.border} p-12 flex flex-col items-center justify-center`}>
                  <TrendingUp className={`h-10 w-10 ${t.textMuted} mb-3`} />
                  <p className={`text-sm font-medium ${t.textPrimary} mb-1`}>{tr("ppl.agentDetails.noRoiDataAvailable", { defaultValue: "No ROI data available" })}</p>
                  <p className={`text-xs ${t.textMuted}`}>{tr("ppl.agentDetails.noRoiProvided", { defaultValue: "ROI information has not been provided for this agent." })}</p>
                </div>
              )
            )}

            {/* Wiki */}
            {activeSection === "wiki" && (
              <div className={`${t.cardBg} rounded-2xl border ${t.border} overflow-hidden`}>
                <div className="p-6 pb-3">
                  <div className="flex items-center gap-2 mb-1">
                    <BookOpen className={`h-5 w-5 ${a.softText}`} />
                    <h2 className={`text-lg font-medium ${t.textPrimary}`}>{tr("ppl.agentDetails.agentWiki", { defaultValue: "Agent Wiki" })}</h2>
                  </div>
                  <p className={`text-xs ${t.textMuted}`}>{tr("ppl.agentDetails.knowledgeBaseFor", { defaultValue: "Knowledge base for {{name}}", name: data.stepName || "" })}</p>
                </div>
                <WikiDocBody
                  src={getSignedUrl(`${getCdnBaseUrl()}/contribution/${assetType}/${contributionId}/policies/documentation/${s3FolderName}/wiki.txt`)}
                  backupSrc={getSignedUrl(`${getCdnBaseUrl()}/contribution/${assetType}/${contributionId}/policies/documentation/wiki.txt`)}
                  t={t}
                  light={light}
                  expandedWiki={expandedWiki}
                  setExpandedWiki={setExpandedWiki}
                />
              </div>
            )}

            {/* Tech Docs */}
            {activeSection === "techdocs" && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {techDocs.map((doc, i) => (
                  <motion.div key={doc.title} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                    className={`${t.cardBg} rounded-2xl border ${t.border} p-5 transition-colors`}>
                    <div className="flex items-start justify-between mb-3">
                      <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${light ? "bg-[hsl(200_15%_96%)]" : "bg-[hsl(200_25%_14%)]"}`}>
                        <doc.icon className={`h-5 w-5 ${t.textSecondary}`} />
                      </div>
                    </div>
                    <h3 className={`text-sm font-medium ${t.textPrimary} mb-1`}>{doc.title}</h3>
                    <p className={`text-xs ${t.textMuted}`}>{doc.description}</p>
                    <div className="flex gap-2 mt-4">
                      <span className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-medium ${light ? "bg-[hsl(38_80%_50%/0.08)] text-[hsl(38_80%_40%)]" : "bg-[hsl(38_80%_50%/0.12)] text-[hsl(38_80%_55%)]"}`}>
                        <Clock className="h-3 w-3" /> {tr("ppl.agentDetails.comingSoon", { defaultValue: "Coming Soon" })}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}

            {/* Versions */}
            {activeSection === "versions" && (
              versionsRows.length > 0 ? (
                <div className={`${t.cardBg} rounded-2xl border ${t.border} overflow-hidden`}>
                  <div className="p-6 pb-3">
                    <h2 className={`text-lg font-medium ${t.textPrimary}`}>{tr("ppl.agentDetails.versionHistory", { defaultValue: "Version History" })}</h2>
                    <p className={`text-xs ${t.textMuted} mt-1`}>{tr("ppl.agentDetails.allReleasesFor", { defaultValue: "All releases for {{name}}", name: data.stepName || "" })}</p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className={`border-b ${t.border}`}>
                          {[
                            { key: "common.version", dv: "Version" },
                            { key: "common.status", dv: "Status" },
                            { key: "common.releaseDate", dv: "Release Date" },
                            { key: "common.changes", dv: "Changes" },
                            { key: "common.author", dv: "Author" },
                          ].map(h => (
                            <th key={h.key} className={`text-left font-medium ${t.textMuted} px-6 py-3`}>{tr(h.key, { defaultValue: h.dv })}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {versionsRows.map((v, i) => (
                          <motion.tr key={`${v.version}-${v.status}-${i}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.08 }}
                            className={`border-b last:border-0 ${t.border}`}>
                            <td className={`px-6 py-4 font-mono font-medium ${t.textPrimary}`}>{v.version}</td>
                            <td className="px-6 py-4">
                              <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${versionStatusColor(v.status)}`}>{tr(`ppl.agentDetails.versionStatus.${v.status}`, { defaultValue: v.status })}</span>
                            </td>
                            <td className={`px-6 py-4 ${t.textSecondary}`}>{formatVersionDate(v.date)}</td>
                            <td className={`px-6 py-4 ${t.textSecondary} max-w-xs truncate`}>{v.changes}</td>
                            <td className={`px-6 py-4 ${t.textMuted}`}>{v.author}</td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className={`${t.cardBg} rounded-2xl border ${t.border} p-12 flex flex-col items-center justify-center`}>
                  <Clock className={`h-10 w-10 ${t.textMuted} mb-3`} />
                  <p className={`text-sm font-medium ${t.textPrimary} mb-1`}>{tr("ppl.agentDetails.comingSoon", { defaultValue: "Coming Soon" })}</p>
                  <p className={`text-xs ${t.textMuted}`}>{tr("ppl.agentDetails.versionsComingSoon", { defaultValue: "Version history will be available soon." })}</p>
                </div>
              )
            )}

            {/* Compliance */}
            {activeSection === "compliance" && (
              (data.validations?.complianceChecks || []).length > 0 ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-3 gap-4">
                    {[
                      { label: tr("common.passed", { defaultValue: "Passed" }), count: (data.validations?.complianceChecks || []).filter(c => c.status === "passed").length, color: "text-[hsl(152_60%_45%)]", bg: light ? "bg-[hsl(152_60%_40%/0.06)]" : "bg-[hsl(152_60%_40%/0.1)]" },
                      { label: tr("common.warnings", { defaultValue: "Warnings" }), count: (data.validations?.complianceChecks || []).filter(c => c.status === "warning").length, color: "text-[hsl(38_80%_50%)]", bg: light ? "bg-[hsl(38_80%_50%/0.06)]" : "bg-[hsl(38_80%_50%/0.1)]" },
                      { label: tr("common.na", { defaultValue: "N/A" }), count: (data.validations?.complianceChecks || []).filter(c => c.status === "not_applicable").length, color: t.textMuted, bg: light ? "bg-[hsl(200_15%_96%)]" : "bg-[hsl(200_25%_12%)]" },
                    ].map(s => (
                      <div key={s.label} className={`${t.cardBg} rounded-2xl border ${t.border} p-5 text-center`}>
                        <p className={`text-3xl font-medium ${s.color}`}>{s.count}</p>
                        <p className={`text-xs ${t.textMuted} mt-1`}>{s.label}</p>
                      </div>
                    ))}
                  </div>
                  <div className={`${t.cardBg} rounded-2xl border ${t.border} overflow-hidden`}>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className={`border-b ${t.border}`}>
                          {[
                            { key: "common.check", dv: "Check" },
                            { key: "common.status", dv: "Status" },
                            { key: "common.standardVersion", dv: "Standard/Version" },
                            { key: "common.lastAudit", dv: "Last Audit" },
                          ].map(h => (
                            <th key={h.key} className={`text-left font-medium ${t.textMuted} px-6 py-3`}>{tr(h.key, { defaultValue: h.dv })}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {(data.validations?.complianceChecks || []).map((check, i) => (
                          <motion.tr key={check.name || i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }}
                            className={`border-b last:border-0 ${t.border}`}>
                            <td className={`px-6 py-3.5 font-medium ${t.textPrimary}`}>{check.name}</td>
                            <td className="px-6 py-3.5">
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${statusColor(check.status)}`}>
                                {check.status === "passed" ? <CheckCircle2 className="h-3 w-3" /> : check.status === "warning" ? <AlertTriangle className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                                {check.status === "not_applicable"
                                  ? tr("common.na", { defaultValue: "N/A" })
                                  : tr(`ppl.agentDetails.complianceStatus.${check.status}`, { defaultValue: check.status })}
                              </span>
                            </td>
                            <td className={`px-6 py-3.5 font-mono text-xs ${t.textSecondary}`}>{check.version}</td>
                            <td className={`px-6 py-3.5 ${t.textMuted}`}>{check.last_audit}</td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className={`${t.cardBg} rounded-2xl border ${t.border} p-12 flex flex-col items-center justify-center`}>
                  <ShieldCheck className={`h-10 w-10 ${t.textMuted} mb-3`} />
                  <p className={`text-sm font-medium ${t.textPrimary} mb-1`}>{tr("ppl.agentDetails.noComplianceDataAvailable", { defaultValue: "No compliance data available" })}</p>
                  <p className={`text-xs ${t.textMuted}`}>{tr("ppl.agentDetails.noComplianceProvided", { defaultValue: "Compliance information has not been provided for this agent." })}</p>
                </div>
              )
            )}

            {/* Tools */}
            {activeSection === "tools" && (
              assetType === "plugin" && (data.plugin_structure || []).length > 0 ? (
                <div className={`${t.cardBg} rounded-2xl border ${t.border} overflow-hidden`}>
                  <div className="p-6">
                    <h2 className={`text-lg font-semibold ${t.textPrimary} mb-6`}>Plugin Structure</h2>
                    <div className="space-y-3">
                      {data.plugin_structure.map((component, idx) => {
                        const componentIcons = {
                          agents: Bot,
                          commands: Wrench,
                          hooks: Zap,
                          skills: Lightbulb,
                        };
                        const ComponentIcon = componentIcons[component.component] || Wrench;

                        return (
                          <motion.div
                            key={component.component}
                            initial={{ opacity: 0, x: -12 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.08 }}
                          >
                            <div className={`border-l-4 ${a.border} pl-4 py-3`} style={{ borderLeftColor: a.solidBg }}>
                              <div className="flex items-center gap-3 mb-3">
                                <div className={`h-8 w-8 rounded-lg ${a.softBg} flex items-center justify-center`}>
                                  <ComponentIcon className={`h-4 w-4 ${a.solidText}`} />
                                </div>
                                <div className="flex-1">
                                  <p className={`text-sm font-semibold ${t.textPrimary} capitalize`}>{component.component}</p>
                                  <p className={`text-xs ${t.textMuted}`}>{component.items.length} item{component.items.length !== 1 ? 's' : ''}</p>
                                </div>
                              </div>
                              <div className={`ml-11 space-y-1.5 py-2 pl-3 rounded-lg ${light ? "bg-[hsl(200_15%_97%)]" : "bg-[hsl(200_25%_10%)]"}`}>
                                {component.items.map((item, itemIdx) => (
                                  <motion.div
                                    key={item}
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    transition={{ delay: (idx * 0.08) + (itemIdx * 0.03) }}
                                    className="flex items-center gap-2 text-xs"
                                  >
                                    <span className={`text-[8px] font-bold ${a.softText}`}>▸</span>
                                    <span className={`${t.textSecondary} font-mono`}>{item}</span>
                                  </motion.div>
                                ))}
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (data.tools || []).length > 0 ? (
                <div className={`${t.cardBg} rounded-2xl border ${t.border} overflow-hidden`}>
                  <div className="p-6 pb-3">

                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className={`border-b ${t.border}`}>
                          <th className={`text-left font-medium ${t.textMuted} px-6 py-3`}>Name</th>
                          <th className={`text-left font-medium ${t.textMuted} px-6 py-3`}>Description</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.tools.map((tool, i) => (
                          <motion.tr
                            key={tool.name || i}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: i * 0.08 }}
                            className={`border-b last:border-0 ${t.border}`}
                          >
                            <td className={`px-6 py-4 font-medium ${t.textPrimary}`}>{tool.name}</td>
                            <td className={`px-6 py-4 ${t.textSecondary}`}>{tool.description}</td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className={`${t.cardBg} rounded-2xl border ${t.border} p-12 flex flex-col items-center justify-center`}>
                  <Wrench className={`h-10 w-10 ${t.textMuted} mb-3`} />
                  <p className={`text-sm font-medium ${t.textPrimary} mb-1`}>{assetType === "plugin" ? "No plugin structure available" : "No tools available"}</p>
                  <p className={`text-xs ${t.textMuted}`}>{assetType === "plugin" ? "Plugin structure has not been provided for this asset." : "Tools have not been provided for this asset."}</p>
                </div>
              )
            )}
          </motion.div>
        </AnimatePresence>) : null}
      </>
      )}
    </motion.div>
  );
}