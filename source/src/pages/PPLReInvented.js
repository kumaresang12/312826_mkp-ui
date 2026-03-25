import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import {
  Activity,
  Bell,
  CheckCircle2,
  Globe,
  HardHat,
  LayoutDashboard,
  Moon,
  Search,
  Shield,
  Sun,
  Users,
  XCircle,
  Zap,
} from "lucide-react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";

import AgentChatCanvas from "@/components/ppl/AgentChatCanvas";
import ReInventedSidebar from "@/components/ppl/PPLReInventedSidebar";
import { PPLThemeProvider } from "@/components/ppl/PPLThemeContext";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

import { useLazyQuery, useQuery } from "@apollo/client/react";
import { fetchAgentQuery, searchCatalogQuery } from "@/helpers/GraphQL/Queries";
import { setAllAssetsDetails } from "@/store/actions/common.action";
import { getTwoInitials } from "@/helpers/util-common";
import { useTranslation } from "react-i18next";
import { LANGUAGE_STORAGE_KEY, SUPPORTED_LANGS } from "@/i18n";
import { normalizeAgentsData, tk } from "@/components/ppl/PPLReInventedUtils";

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

/** @typedef {'marketplace'|'myagents'|'hub'|'tower'|'settings'|'register'|'review'} Tab */
/** @typedef {{ category: (string|null), value: (string|null) }} ReInventedFilter */
/** @typedef {'consumer'|'orgadmin'|'engineering'} Persona */

const tabs = [
  { id: "marketplace", label: "Agent Marketplace", icon: LayoutDashboard, description: "Browse & deploy AI agents" },
  { id: "hub", label: "Integration Hub", icon: Activity, description: "Orchestration & runs" },
  { id: "tower", label: "Control Tower", icon: Shield, description: "Governance & compliance" },
];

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
  const [filtered, setFiltered] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [searchData, setSearchData] = useState([]);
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

  const { data: FetchAgentData } = useQuery(fetchAgentQuery);
  const [fetchSearch, { data: SearchAgentData, loading: SearcgAgentLoading }] = useLazyQuery(searchCatalogQuery);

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
  }, [FetchAgentData, dispatch, sidebarFilter]);

  useEffect(() => {
    if (SearchAgentData?.catalogSearch?.statusCode === 0) {
      setSearchData(SearchAgentData?.catalogSearch?.searchResult);
    }
  }, [SearchAgentData, dispatch]);

  const handleSearch = (e) => {
    if (e.key === "Enter") {
      setSearchTriggered(true);
      fetchSearch({ variables: { query: searchText } });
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
    localStorage.clear();
    sessionStorage.clear();
    const azureLogoutUrl = "https://login.microsoftonline.com/3946245e-d486-44ff-8819-16cf8d49689b/oauth2/v2.0/logout";

    const keycloakLogoutUrl =
        "https://reinvention-marketplace.gvsmb.com/auth/realms/devopsplatform/protocol/openid-connect/logout"
        + "?post_logout_redirect_uri=" + encodeURIComponent(azureLogoutUrl);

    // 4. Redirect to Keycloak logout
    window.location.href = keycloakLogoutUrl;
    // window.location.href = "https://login.microsoftonline.com/3946245e-d486-44ff-8819-16cf8d49689b/oauth2/v2.0/logout";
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
                  <input
                    type="text"
                    placeholder={tr("ppl.searchPlaceholder", { defaultValue: "Search agents, runs, connectors..." })}
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    onKeyDown={handleSearch}
                    className={`w-full h-9 pl-10 pr-10 rounded-full ${t.inputBg} border ${t.inputBorder} text-sm ${t.inputText} ${t.inputPlaceholder} focus:outline-none focus:ring-2 focus:ring-[hsl(187_100%_27%/0.3)] transition-all`}
                  />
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
                <button
                  onClick={() => setLight(!light)}
                  className={`h-9 w-9 rounded-xl flex items-center justify-center ${t.textSecondary} transition-colors hover:opacity-80`}
                  type="button"
                >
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
                <button className={`h-9 w-9 rounded-xl flex items-center justify-center ${t.textSecondary} transition-colors hover:opacity-80`} style={{pointerEvents: "none"}} title="Coming soon!" type="button">
                  <Bell className="h-[18px] w-[18px]" />
                </button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="h-9 w-9 rounded-full bg-[hsl(187_100%_27%)] flex items-center justify-center text-xs font-semibold text-white ml-1 cursor-pointer hover:ring-2 hover:ring-[hsl(187_100%_27%/0.4)] transition-all" type="button">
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
