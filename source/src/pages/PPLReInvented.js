import React, { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from "framer-motion";
import {
  Zap, Bot, ShieldCheck, TrendingUp, LayoutDashboard, Activity, Shield,
  BarChart3, Layers, Server, Plug, GitBranch, Users, Bell, Sun, Moon,
  AlertOctagon, Wrench, Brain, FileDown, DollarSign, Search,
  Phone, HardHat, Monitor, Briefcase, HeartPulse, Cpu, Factory, Building2,
  ChevronDown, CheckCircle2, XCircle, Clock, Pause, AlertTriangle, Timer,
  ChevronLeft, Lightbulb, Palette, Rocket, RefreshCw, ArrowLeft,
  Sparkles, Wand2, FlaskConical, Settings2, Globe, Heart, Star,
} from "lucide-react";
import { NavLink, Outlet, useLocation, useNavigate, useOutletContext } from "react-router-dom";

import AgentChatCanvas from "@/components/ppl/AgentChatCanvas";
import { PPLThemeProvider } from "@/components/ppl/PPLThemeContext";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

import { steps, events } from "@/data/hubMockData";

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

// Hub data
import { runs, runVolume24h, slos } from "@/data/hubMockData";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend, LineChart, Line } from "recharts";

// Tower data
import {
  productHealth, ctSLOs, keyMetrics, anomalies,
  ctRuns, connectorEvents, connectorDenials, toolEvents, exportDenied, exportDeniedTrend,
  memoryLatency, memoryDenials, memoryDenyTrend, getRunTimeline,
} from "@/data/controlTowerMockData";

// Import both theme CSS
import "@/styles/hub-theme.css";
import "@/styles/tower-theme.css";
import { useLazyQuery, useQuery } from "@apollo/client/react";
import { fetchAgentQuery, fetchSectionsQuery, searchCatalogQuery } from "../helpers/GraphQL/Queries";
import { setAllAssetsDetails } from "../store/actions/common.action";
import { getTwoInitials } from "../helpers/util-common";
import { useTranslation } from "react-i18next";
import { LANGUAGE_STORAGE_KEY, SUPPORTED_LANGS } from "@/i18n";

const LUCIDE_ICON_BY_NAME = {
  Heart,
  Star,
  Zap,
  Bot,
  Shield,
  Activity,
  LayoutDashboard,
  BarChart3,
  Server,
  Plug,
  Users,
  Monitor,
  Wrench,
  DollarSign,
  Phone,
  HardHat,
  Cpu,
  Factory,
  Building2,
  HeartPulse,
  Sparkles,
  Wand2,
  FlaskConical,
  Settings2,
  Globe,
  Layers,
};

const LUCIDE_ICON_BY_NAME_LOWER = Object.fromEntries(
  Object.entries(LUCIDE_ICON_BY_NAME).map(([k, v]) => [k.toLowerCase(), v]),
);

/**
 * @param {unknown} icon
 * @returns {import('react').ElementType}
 */
function resolveLucideIcon(icon) {
  if (typeof icon === "string") {
    return LUCIDE_ICON_BY_NAME_LOWER[icon.trim().toLowerCase()] || Layers;
  }
  return icon || Layers;
}

/**
 * `fetchAgents.data` can be an array or a JSON string depending on backend.
 * Normalize it to an array so we never crash rendering.
 *
 * @param {unknown} raw
 * @returns {any[]}
 */
function normalizeAgentsData(raw) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

/** @typedef {'marketplace'|'myagents'|'hub'|'tower'|'settings'|'register'|'validation'} Tab */
/** @typedef {{ category: (string|null), value: (string|null) }} ReInventedFilter */
/** @typedef {'consumer'|'orgadmin'|'engineering'} Persona */

const tabs = [
  { id: "marketplace", label: "Agent Marketplace", icon: LayoutDashboard, description: "Browse & deploy AI agents" },
  { id: "hub", label: "Integration Hub", icon: Activity, description: "Orchestration & runs" },
  { id: "tower", label: "Control Tower", icon: Shield, description: "Governance & compliance" },
];

// PPL theme tokens (light/dark)
const tk = (light) => ({
  pageBg: light ? "bg-[hsl(200_15%_97%)]" : "bg-[hsl(200_30%_6%)]",
  cardBg: light ? "bg-white" : "bg-[hsl(200_25%_10%)]",
  border: light ? "border-[hsl(200_15%_90%)]" : "border-[hsl(200_30%_15%)]",
  borderSubtle: light ? "border-[hsl(200_15%_92%)]" : "border-[hsl(200_30%_12%)]",
  textPrimary: light ? "text-[hsl(200_30%_15%)]" : "text-white",
  textSecondary: light ? "text-[hsl(200_15%_40%)]" : "text-[hsl(200_15%_55%)]",
  textMuted: light ? "text-[hsl(200_10%_55%)]" : "text-[hsl(200_10%_45%)]",
  tableRowHover: light ? "hover:bg-[hsl(200_15%_97%)]" : "hover:bg-[hsl(200_25%_9%)]",
  pillBg: light ? "bg-[hsl(187_100%_27%/0.08)]" : "bg-[hsl(187_100%_40%/0.12)]",
  pillBorder: light ? "border-[hsl(187_100%_27%/0.15)]" : "border-[hsl(187_100%_40%/0.2)]",
  sidebarBg: light ? "bg-white" : "bg-[hsl(200_30%_8%)]",
  headerBg: light ? "bg-white/90" : "bg-[hsl(200_30%_8%/0.9)]",
  inputBg: light ? "bg-[hsl(200_15%_96%)]" : "bg-[hsl(200_25%_12%)]",
  inputBorder: light ? "border-[hsl(200_15%_88%)]" : "border-[hsl(200_30%_18%)]",
  inputText: light ? "text-[hsl(200_30%_15%)]" : "text-white",
  inputPlaceholder: light ? "placeholder:text-[hsl(200_10%_60%)]" : "placeholder:text-[hsl(200_10%_40%)]",
  navText: light ? "text-[hsl(200_15%_40%)]" : "text-[hsl(200_15%_60%)]",
  navHover: light ? "hover:text-[hsl(200_30%_15%)] hover:bg-[hsl(200_15%_95%)]" : "hover:text-white hover:bg-[hsl(200_30%_14%)]",
  sectionLabel: light ? "text-[hsl(200_10%_55%)]" : "text-[hsl(200_10%_50%)]",
});

// Hub helpers
const hubStatusConfig = {
  queued:    { hex: "#6b7a90", icon: Clock },
  running:   { hex: "#3b82f6", icon: Timer },
  succeeded: { hex: "#22a55e", icon: CheckCircle2 },
  failed:    { hex: "#ef4444", icon: XCircle },
  cancelled: { hex: "#6b7a90", icon: Pause },
  timed_out: { hex: "#f59e0b", icon: AlertTriangle },
};

// Tower helpers
const towerStatusStyle = (light) => ({
  healthy: { color: light ? "hsl(152 69% 30%)" : "hsl(152 69% 40%)", bg: light ? "hsl(152 69% 40% / 0.08)" : "hsl(152 69% 40% / 0.12)" },
  degraded: { color: light ? "hsl(38 80% 40%)" : "hsl(38 92% 50%)", bg: light ? "hsl(38 92% 50% / 0.08)" : "hsl(38 92% 50% / 0.12)" },
  incident: { color: light ? "hsl(0 72% 46%)" : "hsl(0 72% 51%)", bg: light ? "hsl(0 72% 51% / 0.08)" : "hsl(0 72% 51% / 0.12)" },
});

const sevColorMap = { critical: "#ef4444", high: "#f59e0b", warning: "#f59e0b", info: "#3b82f6" };

/**
 * @param {{ persona?: Persona }} [props]
 */
export default function PPLReInvented({ persona = "consumer" } = {}) {
  const location = useLocation();
  const navigate = useNavigate();
  const mainScrollRef = useRef(null);
  const dispatch = useDispatch();
  const [light, setLight] = useState(true);
  const [sidebarFilter, setSidebarFilter] = useState({ category: null, value: null });
  const [runningAgent, setRunningAgent] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [filtered, setFiltered] = useState([])
  const [searchText, setSearchText] = useState("");
  const [searchData,setSearchData]=useState([])
  const [searchTriggered, setSearchTriggered] = useState(false);
  const t = tk(light);
  const { username } = useSelector((state) => state.UserReducer);
  const nameInitials = username ? getTwoInitials(username) : "";
  const { t: tr, i18n } = useTranslation();
  const currentLang = String(i18n.resolvedLanguage || i18n.language || "en").split("-")[0].toLowerCase();
  const langNames = {
    en: "English",
    es: "Español",
    fr: "Français",
    de: "Deutsch",
    pt: "Português",
    it: "Italiano",
    ar: "العربية",
    ja: "日本語",
    ko: "한국어",
  };

  const onChangeLanguage = (lng) => {
    i18n.changeLanguage(lng);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lng);
    } catch {
      // ignore storage failures
    }
  };

  const { data: FetchAgentData, loading: FetchAgentLoading, error: FetchAgentError } = useQuery(fetchAgentQuery);
  const [fetchSearch,{data:SearchAgentData,loading:SearcgAgentLoading,error:SearchAgentError}]= useLazyQuery(searchCatalogQuery)
  useEffect(() => {
    if (FetchAgentData?.fetchAgents?.statusCode === 200) {
      const allAgents = normalizeAgentsData(FetchAgentData?.fetchAgents?.data);
      dispatch(setAllAssetsDetails(allAgents));
      const assetsData = allAgents.filter(agent => {
        if (!sidebarFilter.category || !sidebarFilter.value) return true;
        if (sidebarFilter.category === 1) return agent.catalog_id === 1 && agent.catalog_data_name === sidebarFilter.value;
        if (sidebarFilter.category === 2) return agent.catalog_id === 2 && agent.catalog_data_name === sidebarFilter.value;
        if (sidebarFilter.category === 4) return ["SCADA", "OMS", "Weather API"].some(i => i === sidebarFilter.value);   // agent.integrations : ["SCADA", "OMS", "Weather API"]
        if (sidebarFilter.category === 5) return agent.catalog_id === 5 && agent.catalog_data_name === sidebarFilter.value;
        if (sidebarFilter.category === 3) return agent.catalog_id === 3 && agent.catalog_data_name === sidebarFilter.value;
        return true;
      });
      setFiltered(assetsData);
    }
  },[FetchAgentData, dispatch, sidebarFilter]);

  useEffect(()=>{
    if (SearchAgentData?.catalogSearch?.statusCode===0){
      setSearchData(SearchAgentData?.catalogSearch?.searchResult)    
  }

  },[SearchAgentData,dispatch])


  const handleSearch = (e) => {
  if (e.key === "Enter") {
     setSearchTriggered(true);
    fetchSearch({variables:{query:searchText}});
  }
};

useEffect(() => {
  if (!searchText || searchText.trim() === "") {
    setSearchTriggered(false);
  }
}, [searchText]);

const formatUsername = (username = "") => {
  return username
    .split('.')
    .filter(Boolean)
    .map(part => part[0].toUpperCase() + part.slice(1))
    .join('.');
};

const handleLogOut =()=>{
    console.log("inside logout")
    window.location.href = "https://login.microsoftonline.com/3946245e-d486-44ff-8819-16cf8d49689b/oauth2/v2.0/logout";
}

  const filterCategoryLabel =
    sidebarFilter.category === 2
      ? tr("ppl.filters.category.skill", { defaultValue: "Skill" })
      : sidebarFilter.category === 1
        ? tr("ppl.filters.category.function", { defaultValue: "Function" })
        : sidebarFilter.category === 4
          ? tr("ppl.filters.category.system", { defaultValue: "System" })
          : sidebarFilter.category === 3
            ? tr("ppl.filters.category.tool", { defaultValue: "Tool" })
            : tr("ppl.filters.category.area", { defaultValue: "Area" });

  const filterLabel = sidebarFilter.value ? `${filterCategoryLabel}: ${sidebarFilter.value}` : null;
  const onClearFilter = () => setSidebarFilter({ category: null, value: null });
  const isDetailsRoute = location.pathname.includes("/details/");
  const isSettingsRoute = location.pathname.includes("/settings");
  const showHero = !isSettingsRoute;
  const showMainTabs = !isSettingsRoute;

  useEffect(() => {
    if (isDetailsRoute) {
      mainScrollRef.current?.scrollTo({ top: 0 });
    }
  }, [isDetailsRoute]);

  return (
    <PPLThemeProvider
      theme={light ? "light" : "dark"}
      onThemeChange={(next) => setLight(next === "light")}
    >
    <div
      data-ppl-theme={light ? "light" : "dark"}
      className={`min-h-screen ${t.pageBg} transition-colors duration-300 flex`}
    >
      {/* Fixed Sidebar */}
      <ReInventedSidebar
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        activeFilter={sidebarFilter}
        onFilterChange={setSidebarFilter}
        t={t}
        persona={persona}
      />

      {/* Main scrollable area */}
      <div
        ref={mainScrollRef}
        className={`ppl-scrollbar flex-1 overflow-auto h-screen transition-all duration-300 ${sidebarCollapsed ? "ml-[68px]" : "ml-60"}`}
      >
        {/* Header */}
        <header className={`sticky top-0 z-50 ${t.headerBg} backdrop-blur-xl border-b ${t.border}`}>
          <div className="flex items-center justify-between h-14 px-6">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-[hsl(187_100%_27%)] flex items-center justify-center">
                <Zap className="h-4 w-4 text-white" />
              </div>
              <div className="flex flex-col leading-none">
                <span className={`text-sm font-bold ${t.textPrimary}`}>{tr("ppl.brand.title", { defaultValue: "PPL Electric" })}</span>
                <span className={`text-[10px] ${t.textMuted}`}>{tr("ppl.brand.subtitle", { defaultValue: "ReInvented" })}</span>
              </div>
            </div>

            <div className="hidden md:flex flex-1 max-w-md mx-8">
              <div className="relative w-full">
                <Search className={`absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 ${t.textMuted}`} />
                <input type="text" placeholder={tr("ppl.searchPlaceholder", { defaultValue: "Search agents, runs, connectors..." })}
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                onKeyDown={handleSearch} 
                className={`w-full h-9 pl-10 pr-10 rounded-full ${t.inputBg} border ${t.inputBorder} text-sm ${t.inputText} ${t.inputPlaceholder} focus:outline-none focus:ring-2 focus:ring-[hsl(187_100%_27%/0.3)] transition-all`}/>
                {searchText && searchText.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSearchText("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-[hsl(187_100%_27%/0.1)] transition-colors"
                    >
                      <XCircle className={`h-4 w-4 ${t.textMuted}`} />
                    </button>
                    )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button onClick={() => setLight(!light)}
                className={`h-9 w-9 rounded-xl flex items-center justify-center ${t.textSecondary} transition-colors hover:opacity-80`}>
                {light ? <Moon className="h-[18px] w-[18px]" /> : <Sun className="h-[18px] w-[18px]" />}
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className={`h-9 px-3 rounded-xl flex items-center gap-2 ${t.textSecondary} transition-colors hover:opacity-80`}
                    title={tr("common.changeLanguage", { defaultValue: "Change language" })}
                    aria-label={tr("common.changeLanguage", { defaultValue: "Change language" })}
                    type="button"
                  >
                    <Globe className="h-[18px] w-[18px]" />
                    <span className="text-[11px] font-semibold">{currentLang.toUpperCase()}</span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  <DropdownMenuLabel className="text-xs">{tr("common.language", { defaultValue: "Language" })}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {SUPPORTED_LANGS.map((lng) => (
                    <DropdownMenuItem
                      key={lng}
                      onClick={() => onChangeLanguage(lng)}
                      className={`cursor-pointer ${currentLang === lng ? "font-semibold text-[hsl(187_100%_27%)]" : ""}`}
                    >
                      {langNames[lng] || lng.toUpperCase()}
                      {currentLang === lng && <CheckCircle2 className="ml-auto h-3.5 w-3.5 text-[hsl(187_100%_27%)]" />}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <button className={`h-9 w-9 rounded-xl flex items-center justify-center ${t.textSecondary} transition-colors hover:opacity-80`}>
                <Bell className="h-[18px] w-[18px]" />
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="h-9 w-9 rounded-full bg-[hsl(187_100%_27%)] flex items-center justify-center text-xs font-semibold text-white ml-1 cursor-pointer hover:ring-2 hover:ring-[hsl(187_100%_27%/0.4)] transition-all">
                    {nameInitials}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuLabel className="font-normal">{tr("ppl.user.label", {defaultValue: formatUsername(username)})}</DropdownMenuLabel>

                  <DropdownMenuLabel className="text-xs">{tr("ppl.persona.label", { defaultValue: "Persona" })}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {([
                    { id: "consumer", labelKey: "ppl.persona.consumer", defaultLabel: "Consumer", icon: Users, route: "/ppl-reinv" },
                    { id: "orgadmin", labelKey: "ppl.persona.orgadmin", defaultLabel: "Org Admin", icon: Shield, route: "/ppl-reinv-orgadmin" },
                    { id: "engineering", labelKey: "ppl.persona.engineering", defaultLabel: "Engineering", icon: HardHat, route: "/ppl-reinv-engineering" },
                  ]).map(p => (
                    <DropdownMenuItem
                      key={p.id}
                      onClick={() => navigate(p.route)}
                      className={`cursor-pointer ${persona === p.id ? "font-semibold text-[hsl(187_100%_27%)]" : ""}`}
                    >
                      <p.icon className="mr-2 h-4 w-4" />
                      {tr(p.labelKey, { defaultValue: p.defaultLabel })}
                      {persona === p.id && <CheckCircle2 className="ml-auto h-3.5 w-3.5 text-[hsl(187_100%_27%)]" />}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                   <button className="px-2 py-1.5 text-sm" onClick={handleLogOut}>
                    Log out
                  </button>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {/* Hero */}
        {showHero && (
          <section className="pt-10 pb-6 px-6">
            <div className="max-w-3xl mx-auto text-center">
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full ${t.pillBg} border ${t.pillBorder} text-[hsl(187_100%_35%)] text-xs font-medium mb-4`}>
                <span className="h-1.5 w-1.5 rounded-full bg-[hsl(25_95%_53%)] animate-pulse" />
                {tr("ppl.hero.badge", { defaultValue: "PPL Electric Utilities — Unified AI Platform" })}
              </motion.div>
              <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
                className={`text-3xl md:text-4xl font-bold ${t.textPrimary} leading-tight`}>
                {tr("ppl.hero.welcomeBackPrefix", { defaultValue: "Welcome back," })}{" "}
                <span className="bg-gradient-to-r from-[hsl(187_100%_30%)] to-[hsl(25_95%_53%)] bg-clip-text text-transparent">{formatUsername(username)}</span>
              </motion.h1>
              <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                className={`mt-2 text-base ${t.textSecondary}`}>
                {tr("ppl.hero.tagline", { defaultValue: "Marketplace · Integration Hub · Control Tower — all in one place" })}
              </motion.p>
            </div>
          </section>
        )}

        {/* Tab Navigation */}
        {showMainTabs && (
          <div className="px-6 pb-6">
            <div className="max-w-[1440px] mx-auto">
              <div className={`flex gap-2 p-1.5 rounded-2xl ${t.cardBg} border ${t.border} w-fit mx-auto`}>
                {tabs.map(tab => (
                  <NavLink
                  key={tab.id}
                  to={tab.id}
                  className={({ isActive }) => `flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                    (isActive || (isDetailsRoute && tab.id === "marketplace"))
                      ? "bg-[hsl(187_100%_27%)] text-white shadow-lg shadow-[hsl(187_100%_27%/0.3)]"
                      : `${t.textSecondary} hover:${t.textPrimary}`
                  }`}
                >
                  <tab.icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{tr(`ppl.tabs.${tab.id}`, { defaultValue: tab.label })}</span>
                </NavLink>
              ))}
            </div>
          </div>
        </div>
        )}

        {/* Tab Content */}
        <div className="px-6 pb-12">
          <div className="max-w-[1440px] mx-auto">
                <Outlet
                  context={{
                    t,
                    filtered,
                    setRunningAgent,
                    light,
                    filterLabel,
                    onClearFilter,
                    searchText,
                    searchData,
                    setFiltered,
                    SearcgAgentLoading,
                    searchTriggered,
                    persona,
                  }}
                />
          </div>
        </div>
      </div>
    </div>

    {/* Agent Chat Canvas */}
    {runningAgent && (
      <AgentChatCanvas agent={runningAgent} light={light} onClose={() => setRunningAgent(null)} />
    )}

    </PPLThemeProvider>
  );
}

export function PPLReInventedHubRoute() {
  const { light } = useOutletContext();
  return (
    <div className={`hub-root ${light ? "hub-light" : ""}`}>
      <HubTab light={light} />
    </div>
  );
}

export function PPLReInventedTowerRoute() {
  const { light } = useOutletContext();
  return (
    <div className={`tower-root ${light ? "tower-light" : ""}`}>
      <TowerTab light={light} />
    </div>
  );
}

/* ── Collapsible Filter Section ── */
/**
 * @param {object} props
 * @param {string} props.label
 * @param {boolean} props.collapsed
 * @param {Array<{ catalogDataName: string, icon?: (string | import('react').ElementType), to?: string }>} props.items
 * @param {ReturnType<typeof tk>} props.t
 * @param {boolean} [props.defaultOpen]
 * @param {string} props.category
 * @param {ReInventedFilter} props.activeFilter
 * @param {(f: ReInventedFilter) => void} props.onFilter
 */
function CollapsibleFilterSection({ label, collapsed, items, t: themeTokens, defaultOpen = false, category, activeFilter, onFilter }) {
  const [open, setOpen] = useState(defaultOpen);
  const isActive = (l) => activeFilter.category === category && activeFilter.value === l;
  return (
    <div className="space-y-0.5">
      {!collapsed ? (
        <button onClick={() => setOpen(!open)}
          className={`w-full flex items-center justify-between text-[10px] font-semibold ${themeTokens.sectionLabel} uppercase tracking-wider px-3 mb-1 hover:opacity-80 transition-opacity`}>
          <span>{label}</span>
          <ChevronDown className={`h-3 w-3 transition-transform duration-200 ${open ? "" : "-rotate-90"}`} />
        </button>
      ) : (
        <div className="h-px mx-2 my-2 bg-current opacity-10" />
      )}
      {(open || collapsed) && items.map(item => {
        const Icon = resolveLucideIcon(item.icon);
        return(
          <button key={item.catalogDataName}
            onClick={() => isActive(item.catalogDataName) ? onFilter({ category: null, value: null }) : onFilter({ category, value: item.catalogDataName })}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors ${
              isActive(item.catalogDataName)
                ? "bg-[hsl(187_100%_27%/0.15)] text-[hsl(187_100%_35%)] font-medium"
                : `${themeTokens.navText} ${themeTokens.navHover}`
            }`}>
            {Icon ? <Icon className="h-[18px] w-[18px] flex-shrink-0" /> : null}
            {!collapsed && <span className="truncate">{item.catalogDataName}</span>}
          </button>
        )
      })}
    </div>
  );
}

/* ── Collapsible Nav Link Section (for Accenture Tools – filter or coming soon) ── */
/**
 * @param {object} props
 * @param {string} props.label
 * @param {boolean} props.collapsed
 * @param {ReturnType<typeof tk>} props.t
 * @param {Array<{ catalogDataName: string, icon?: (string | import('react').ElementType), to?: string }>} props.items
 * @param {ReInventedFilter} [props.activeFilter]
 * @param {(f: ReInventedFilter) => void} [props.onFilter]
 */
function CollapsibleNavLinkSection({ label, collapsed, t: themeTokens, items, activeFilter, onFilter }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-0.5">
      {!collapsed ? (
        <button onClick={() => setOpen(!open)}
          className={`w-full flex items-center justify-between text-[10px] font-semibold ${themeTokens.sectionLabel} uppercase tracking-wider px-3 mb-1 hover:opacity-80 transition-opacity`}>
          <span>{label}</span>
          <ChevronDown className={`h-3 w-3 transition-transform duration-200 ${open ? "" : "-rotate-90"}`} />
        </button>
      ) : (
        <div className="h-px mx-2 my-2 bg-current opacity-10" />
      )}
      {(open || collapsed) && items.map(item => {
        const isActive = activeFilter?.category === 3 && activeFilter?.value === item.catalogDataName;
        const Icon = resolveLucideIcon(item.icon);
        return (
          <button key={item.catalogDataName}
            onClick={() => {
              if (onFilter) {
                onFilter(isActive ? { category: null, value: null } : { category: 3, value: item.catalogDataName });
              }
            }}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm ${isActive ? "bg-[hsl(187_100%_27%/0.15)] text-[hsl(187_100%_35%)] font-medium" : `${themeTokens.navText} ${themeTokens.navHover}`} transition-colors text-left`}>
            {Icon ? <Icon className="h-[18px] w-[18px] flex-shrink-0" /> : null}
            {!collapsed && <span>{item.catalogDataName}</span>}
          </button>
        );
      })}
    </div>
  );
}

/* ── Sidebar ── */
/**
 * @param {object} props
 * @param {boolean} props.collapsed
 * @param {(v: boolean) => void} props.setCollapsed
 * @param {ReInventedFilter} props.activeFilter
 * @param {(f: ReInventedFilter) => void} props.onFilterChange
 * @param {ReturnType<typeof tk>} props.t
 * @param {Persona} [props.persona]
 */
function ReInventedSidebar({ collapsed, setCollapsed, activeFilter, onFilterChange, t: themeTokens, persona = "consumer" }) {
  const isOrgAdmin = persona === "orgadmin";
  const isEngineering = persona === "engineering";
  const location = useLocation();
  const isDetailsRoute = location.pathname.includes("/details/");
  const { t: tr } = useTranslation();

  const { data: fetchSectionsData } = useQuery(fetchSectionsQuery);

  const sectionsData = useMemo(() => {
    if (fetchSectionsData?.fetchSections?.statusCode === 200) {
      return fetchSectionsData?.fetchSections?.data
    }
    else{
      return []
    }
  },[fetchSectionsData]);

  return (
    <aside className={`fixed top-0 left-0 h-screen z-40 ${themeTokens.sidebarBg} border-r ${themeTokens.border} flex flex-col transition-all duration-300 shrink-0 ${collapsed ? "w-[68px]" : "w-60"}`}>
      <div className={`flex items-center gap-3 h-16 px-4 border-b ${themeTokens.border}`}>
        <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-[hsl(276_100%_50%)] to-[hsl(187_100%_27%)] flex items-center justify-center flex-shrink-0">
          <span className="text-white font-bold text-sm">{">"}</span>
        </div>
        {!collapsed && (
          <div className="flex flex-col min-w-0">
            <span className={`text-sm font-semibold ${themeTokens.textPrimary} truncate leading-tight`}>{isOrgAdmin ? "Org Admin" : isEngineering ? "Engineering" : "Navigation"}</span>
          </div>
        )}
      </div>

      <nav className="ppl-scrollbar flex-1 py-3 px-2 space-y-4 overflow-y-auto">
        <div className="space-y-0.5">
          {!collapsed && <p className={`text-[10px] font-semibold ${themeTokens.sectionLabel} uppercase tracking-wider px-3 mb-2`}>{tr("ppl.sidebar.main", { defaultValue: "Main" })}</p>}
          <NavLink
            to="marketplace"
            className={({ isActive }) => `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${
              (isActive || isDetailsRoute)
                ? "bg-[hsl(187_100%_27%/0.15)] text-[hsl(187_100%_35%)] font-medium"
                : `${themeTokens.navText} ${themeTokens.navHover}`
            }`}
          >
            <LayoutDashboard className="h-[18px] w-[18px] flex-shrink-0" />
            {!collapsed && <span>{tr("ppl.sidebar.marketplace", { defaultValue: "Marketplace" })}</span>}
          </NavLink>
          <NavLink
            to="myagents"
            className={({ isActive }) => `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${
              isActive
                ? "bg-[hsl(187_100%_27%/0.15)] text-[hsl(187_100%_35%)] font-medium"
                : `${themeTokens.navText} ${themeTokens.navHover}`
            }`}
          >
            <Heart className="h-[18px] w-[18px] flex-shrink-0" />
            {!collapsed && <span>{tr("ppl.sidebar.myAgents", { defaultValue: "My Agents" })}</span>}
          </NavLink>
          {isEngineering && (
            <>
              <NavLink
                to="register"
                className={({ isActive }) => `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${
                  isActive
                    ? "bg-[hsl(187_100%_27%/0.15)] text-[hsl(187_100%_35%)] font-medium"
                    : `${themeTokens.navText} ${themeTokens.navHover}`
                }`}
              >
                <Sparkles className="h-[18px] w-[18px] flex-shrink-0" />
                {!collapsed && <span>{tr("ppl.sidebar.registerActivate", { defaultValue: "Register & Activate" })}</span>}
              </NavLink>
              <NavLink
                to="validation"
                className={({ isActive }) => `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${
                  isActive
                    ? "bg-[hsl(187_100%_27%/0.15)] text-[hsl(187_100%_35%)] font-medium"
                    : `${themeTokens.navText} ${themeTokens.navHover}`
                }`}
              >
                <Shield className="h-[18px] w-[18px] flex-shrink-0" />
                {!collapsed && <span>{tr("ppl.sidebar.validation", { defaultValue: "Validation" })}</span>}
              </NavLink>
            </>
          )}
          {isOrgAdmin && (
            <NavLink
              to="settings"
              className={({ isActive }) => `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${
                isActive
                  ? "bg-[hsl(187_100%_27%/0.15)] text-[hsl(187_100%_35%)] font-medium"
                  : `${themeTokens.navText} ${themeTokens.navHover}`
              }`}
            >
              <Settings2 className="h-[18px] w-[18px] flex-shrink-0" />
              {!collapsed && <span>{tr("ppl.sidebar.settings", { defaultValue: "Settings" })}</span>}
            </NavLink>
          )}
        </div>
        
        {
          sectionsData && sectionsData.length > 0 && sectionsData.map((sections) => {
            if (sections.catalogId === 3) {
              return(
                <CollapsibleNavLinkSection label={sections.catalogName} collapsed={collapsed} t={themeTokens} items={sections.catalogData} activeFilter={activeFilter} onFilter={onFilterChange} />
              )
            }else{
              return(
                <CollapsibleFilterSection label={sections.catalogName} collapsed={collapsed} items={sections.catalogData} t={themeTokens} defaultOpen category={sections.catalogId} activeFilter={activeFilter} onFilter={onFilterChange} />
              )
            }
          })
        }
      </nav>

      <div className={`border-t ${themeTokens.border} p-2`}>
        <button onClick={() => setCollapsed(!collapsed)}
          className={`w-full flex items-center justify-center h-9 rounded-xl ${themeTokens.navText} ${themeTokens.navHover} transition-colors`}>
          <ChevronLeft className={`h-4 w-4 transition-transform ${collapsed ? "rotate-180" : ""}`} />
        </button>
      </div>
    </aside>
  );
}
/* ── Hub Tab ── */
/**
 * @param {object} props
 * @param {boolean} props.light
 */
function HubTab({ light }) {
  const s = (v) => `hsl(var(${v}))`;
  const sm = (v) => `hsl(var(${v}-muted))`;
  const { t: tr } = useTranslation();
  const [selectedRunId, setSelectedRunId] = useState(null);
  const [allAssets, setAllAssets] = useState([]);

  const { data: FetchAgentData, loading: FetchAgentLoading, error: FetchAgentError } = useQuery(fetchAgentQuery);

  useEffect(() => {
    if (FetchAgentData?.fetchAgents?.statusCode === 200) {
      setAllAssets(normalizeAgentsData(FetchAgentData?.fetchAgents?.data));
    }
  },[FetchAgentData])

  const counts = Object.fromEntries(
    Object.keys(hubStatusConfig).map(st => [st, runs.filter(r => r.status === st).length])
  );
  const total = runs.length;
  const successRate = total ? ((counts.succeeded / total) * 100).toFixed(1) : "0";
  const durations = runs.filter(r => r.duration_ms).map(r => r.duration_ms).sort((a, b) => a - b);
  const p95 = durations.length ? (durations[Math.floor(durations.length * 0.95)] / 1000).toFixed(1) : "–";

  // If a run is selected, show the detail view
  if (selectedRunId) {
    return <HubRunDetailInline runId={selectedRunId} onBack={() => setSelectedRunId(null)} />;
  }

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold" style={{ color: s("--hub-text") }}>
        {tr("ppl.hub.overviewTitle", { defaultValue: "Integration Hub — Overview" })}
      </h2>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {Object.entries(hubStatusConfig).map(([status, cfg]) => {
          const Icon = cfg.icon;
          return (
            <div key={status} className="rounded-lg p-4" style={{ backgroundColor: s("--hub-bg-surface"), border: `1px solid ${s("--hub-border")}` }}>
              <div className="flex items-center gap-2 mb-1">
                <Icon className="h-4 w-4" style={{ color: cfg.hex }} />
                <span className="text-xs capitalize" style={{ color: s("--hub-text-muted") }}>
                  {tr(`ppl.hub.status.${status}`, { defaultValue: status.replaceAll("_", " ") })}
                </span>
              </div>
              <div className="text-2xl font-bold font-mono" style={{ color: cfg.hex }}>{counts[status]}</div>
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
          <BarChart data={runVolume24h} barGap={1}>
            <CartesianGrid strokeDasharray="3 3" stroke={light ? "hsl(215 18% 88%)" : "hsl(215 20% 18%)"} />
            <XAxis dataKey="hour" tick={{ fill: light ? "hsl(215, 12%, 55%)" : "hsl(215, 12%, 42%)", fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: light ? "hsl(215, 12%, 55%)" : "hsl(215, 12%, 42%)", fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ backgroundColor: light ? "#fff" : "hsl(216, 22%, 11%)", border: `1px solid ${light ? "hsl(215, 18%, 86%)" : "hsl(215, 20%, 18%)"}`, borderRadius: 8, fontSize: 12, color: light ? "hsl(216, 28%, 12%)" : "hsl(210, 25%, 90%)" }} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="succeeded" stackId="a" fill="#22a55e" name={tr("ppl.hub.status.succeeded", { defaultValue: "Succeeded" })} />
            <Bar dataKey="failed" stackId="a" fill="#ef4444" name={tr("ppl.hub.status.failed", { defaultValue: "Failed" })} />
            <Bar dataKey="cancelled" stackId="a" fill="#6b7a90" radius={[2, 2, 0, 0]} name={tr("ppl.hub.status.cancelled", { defaultValue: "Cancelled" })} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* SLOs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {slos.map(slo => {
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
          <span className="flex items-center gap-1.5 text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ backgroundColor: "hsl(152 50% 40% / 0.12)", color: s("--hub-success") }}>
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
                const cpu = [12, 45, 78, 23, 56, 89, 34, 67, 8, 91, 42, 15, 63, 37, 72, 28, 54, 19][i] || 30;
                const mem = [128, 256, 512, 192, 384, 640, 224, 448, 96, 768, 320, 160, 480, 288, 576, 208, 416, 144][i] || 256;
                const vol = [1.2, 3.4, 8.7, 2.1, 5.6, 12.3, 3.8, 7.2, 0.8, 15.6, 4.5, 1.9, 6.8, 3.2, 9.4, 2.6, 5.1, 1.4][i] || 2.0;
                const cache = [94, 87, 72, 96, 83, 65, 91, 78, 98, 58, 85, 93, 76, 89, 69, 92, 81, 95][i] || 80;
                const proxy = ["direct", "proxy-us-east", "proxy-eu-west", "direct", "proxy-ap-south", "proxy-us-west", "direct", "proxy-eu-central", "direct", "proxy-us-east", "proxy-ap-south", "direct", "proxy-eu-west", "proxy-us-west", "direct", "proxy-eu-central", "proxy-ap-south", "direct"][i] || "direct";
                const latency = [12, 45, 89, 18, 67, 134, 23, 56, 9, 178, 38, 14, 72, 31, 95, 21, 48, 11][i] || 30;
                const agentStatus = ["Running", "Running", "Idle", "Running", "Scaling", "Running", "Idle", "Running", "Idle", "Running", "Running", "Idle", "Running", "Idle", "Running", "Running", "Idle", "Running"][i] || "Idle";
                const statusStyle = agentStatus === "Running"
                  ? { bg: "hsl(152 50% 40% / 0.12)", color: s("--hub-success") }
                  : agentStatus === "Scaling"
                  ? { bg: "hsl(38 70% 50% / 0.12)", color: s("--hub-warning") }
                  : { bg: light ? "hsl(215 18% 90%)" : "hsl(215 20% 18%)", color: s("--hub-text-muted") };
                const cpuColor = cpu > 80 ? s("--hub-error") : cpu > 50 ? s("--hub-warning") : s("--hub-success");
                const cacheColor = cache >= 90 ? s("--hub-success") : cache >= 75 ? s("--hub-warning") : s("--hub-error");
                const latencyColor = latency > 100 ? s("--hub-error") : latency > 50 ? s("--hub-warning") : s("--hub-success");

                return (
                  <tr key={agent.agent_id} style={{ borderBottom: `1px solid ${light ? "hsl(215 18% 92%)" : "hsl(215 20% 14%)"}` }}
                    onMouseEnter={e => (e.currentTarget.style.backgroundColor = light ? "hsl(215 18% 96%)" : "hsl(216 22% 12%)")}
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
                        <div className="w-12 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: light ? "hsl(215 18% 90%)" : "hsl(215 20% 16%)" }}>
                          <div className="h-full rounded-full transition-all" style={{ width: `${cpu}%`, backgroundColor: cpuColor }} />
                        </div>
                        {cpu}%
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono" style={{ color: s("--hub-text") }}>{mem} MB</td>
                    <td className="px-4 py-2.5 text-right font-mono" style={{ color: s("--hub-text") }}>{vol}K req</td>
                    <td className="px-4 py-2.5 text-right font-mono" style={{ color: cacheColor }}>{cache}%</td>
                    <td className="px-4 py-2.5">
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono" style={{
                        backgroundColor: proxy === "direct" ? (light ? "hsl(187 50% 92%)" : "hsl(187 50% 15%)") : (light ? "hsl(270 40% 93%)" : "hsl(270 40% 15%)"),
                        color: proxy === "direct" ? s("--hub-info") : "hsl(270 60% 60%)",
                      }}>{proxy}</span>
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
              <CartesianGrid strokeDasharray="3 3" stroke={light ? "hsl(215 18% 88%)" : "hsl(215 20% 18%)"} />
              <XAxis dataKey="t" tick={{ fill: light ? "hsl(215 12% 55%)" : "hsl(215 12% 42%)", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: light ? "hsl(215 12% 55%)" : "hsl(215 12% 42%)", fontSize: 10 }} axisLine={false} tickLine={false} domain={[0, 100]} />
              <Tooltip contentStyle={{ backgroundColor: light ? "#fff" : "hsl(216 22% 11%)", border: `1px solid ${light ? "hsl(215 18% 86%)" : "hsl(215 20% 18%)"}`, borderRadius: 8, fontSize: 12, color: light ? "hsl(216 28% 12%)" : "hsl(210 25% 90%)" }} />
              <Line type="monotone" dataKey="cpu" stroke="#009CDE" strokeWidth={2} dot={false} name={tr("common.cpuPct", { defaultValue: "CPU %" })} />
              <Line type="monotone" dataKey="mem" stroke="#f59e0b" strokeWidth={2} dot={false} name={tr("ppl.hub.memoryPct", { defaultValue: "Memory %" })} />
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
              <CartesianGrid strokeDasharray="3 3" stroke={light ? "hsl(215 18% 88%)" : "hsl(215 20% 18%)"} />
              <XAxis dataKey="t" tick={{ fill: light ? "hsl(215 12% 55%)" : "hsl(215 12% 42%)", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left" tick={{ fill: light ? "hsl(215 12% 55%)" : "hsl(215 12% 42%)", fontSize: 10 }} axisLine={false} tickLine={false} domain={[0, 100]} />
              <YAxis yAxisId="right" orientation="right" tick={{ fill: light ? "hsl(215 12% 55%)" : "hsl(215 12% 42%)", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ backgroundColor: light ? "#fff" : "hsl(216 22% 11%)", border: `1px solid ${light ? "hsl(215 18% 86%)" : "hsl(215 20% 18%)"}`, borderRadius: 8, fontSize: 12, color: light ? "hsl(216 28% 12%)" : "hsl(210 25% 90%)" }} />
              <Bar yAxisId="right" dataKey="vol" fill="#22a55e" radius={[2, 2, 0, 0]} name={tr("ppl.hub.volumeKReq", { defaultValue: "Volume (K req)" })} />
              <Line yAxisId="left" type="monotone" dataKey="cache" stroke="#a855f7" strokeWidth={2} dot={false} name={tr("ppl.hub.cacheHitPct", { defaultValue: "Cache Hit %" })} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Agent Proxy Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: tr("ppl.hub.directConnections", { defaultValue: "Direct Connections" }), value: "7", color: s("--hub-info"), icon: "⚡" },
          { label: tr("ppl.hub.proxiedAgents", { defaultValue: "Proxied Agents" }), value: "11", color: "hsl(270 60% 60%)", icon: "🔀" },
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
              {runs.slice(0, 15).map(r => (
                <tr key={r.run_id} className="transition-colors cursor-pointer"
                  onClick={() => setSelectedRunId(r.run_id)}
                  style={{ borderBottom: `1px solid ${sm("--hub-border")}` }}
                  onMouseEnter={e => (e.currentTarget.style.backgroundColor = light ? "hsl(215 18% 96%)" : "hsl(216 22% 12%)")}
                  onMouseLeave={e => (e.currentTarget.style.backgroundColor = "transparent")}>
                  <td className="px-4 py-2.5 font-mono" style={{ color: s("--hub-accent-text") }}>{r.run_id.slice(0, 12)}…</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: s("--hub-text") }}>{r.workflow_id}</td>
                  <td className="px-4 py-2.5">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium"
                      style={{ color: hubStatusConfig[r.status]?.hex, backgroundColor: hubStatusConfig[r.status]?.hex + "18" }}>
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
  queued: "#6b7a90", running: "#3b82f6", succeeded: "#22a55e",
  failed: "#ef4444", cancelled: "#6b7a90", timed_out: "#f59e0b",
  completed: "#22a55e", retrying: "#f59e0b", pending: "#6b7a90",
};

/**
 * @param {object} props
 * @param {string} props.runId
 * @param {() => void} props.onBack
 * @param {boolean} props.light
 */
function HubRunDetailInline({ runId, onBack }) {
  const s = (v) => `hsl(var(${v}))`;
  const { t: tr } = useTranslation();
  const run = runs.find(r => r.run_id === runId);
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
                style={{ color: runDetailStatusHex[run.status], backgroundColor: runDetailStatusHex[run.status] + "18" }}>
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
                    style={{ color: runDetailStatusHex[st.status], backgroundColor: runDetailStatusHex[st.status] + "18" }}>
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
function TowerTab({ light }) {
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
