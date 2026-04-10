import React, { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowLeft,
  Bell,
  CheckCircle2,
  Globe,
  HardHat,
  LayoutDashboard,
  LogOut,
  Moon,
  Search,
  Shield,
  Sun,
  Users,
  XCircle,
} from "lucide-react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import keycloak from "@/helpers/auth/keycloak";

import AgentChatCanvas from "@/components/ppl/AgentChatCanvas";
import ReInventedSidebar from "@/components/ppl/PPLReInventedSidebar";
import { PPLThemeProvider, usePPLTheme, p, accent } from "@/components/ppl/PPLThemeContext";

import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

import { useApolloClient, useLazyQuery, useQuery } from "@apollo/client/react";
import { fetchAgentQuery, searchCatalogQuery } from "@/helpers/GraphQL/Queries";
import { setAllAssetsDetails, setUser } from "@/store/actions/common.action";
import { getTwoInitials } from "@/helpers/util-common";
import { useTranslation } from "react-i18next";
import { normalizeAgentsData } from "@/components/ppl/PPLReInventedUtils";
import { normalizeLanguage } from "@/i18n";
import { setCurrentLanguage } from "../store/actions/common.action";

// eslint no-unused-vars doesn't count JSX member usage (e.g. <moty
const _motion = motion;

/** @typedef {'marketplace'|'myagents'|'hub'|'tower'|'settings'|'register'|'review'} Tab */
/** @typedef {{ category: (string|null), value: (string|null) }} ReInventedFilter */
/** @typedef {'employee'|'consumer'|'orgadmin'|'engineering'} Persona */

const tabs = [
  { id: "marketplace", label: "Agent & MCP Marketplace", icon: LayoutDashboard, description: "Browse and deploy AI agents" },
  { id: "hub", label: "Integration Hub", icon: Activity, description: "Orchestration & runs" },
  { id: "tower", label: "Control Tower", icon: Shield, description: "Governance & compliance" },
];

const languageOptions = [
  { id: "en", label: "English", shortLabel: "EN" },
  { id: "es", label: "Español", shortLabel: "ES" },
  { id: "fr", label: "Français", shortLabel: "FR" },
  { id: "de", label: "Deutsch", shortLabel: "DE" },
  { id: "pt", label: "Português", shortLabel: "PT" },
  { id: "it", label: "Italiano", shortLabel: "IT" },
  { id: "ar", label: "العربية", shortLabel: "AR" },
  { id: "ja", label: "日本語", shortLabel: "JA" },
  { id: "ko", label: "한국어", shortLabel: "KO" },
];

/**
 * @param {{ persona?: Persona, client?: any }} [props]
 */
export default function PPLReInvented({ persona = "employee", client } = {}) {
  return (
    <PPLThemeProvider>
      <PPLReInventedInner persona={persona} client={client} />
    </PPLThemeProvider>
  );
}

function PPLReInventedInner({ persona = "employee", client } = {}) {
  const location = useLocation();
  const navigate = useNavigate();
  const mainScrollRef = useRef(null);
  const dispatch = useDispatch();
  const { theme, setTheme } = usePPLTheme();
  const light = theme === "light";
  const [sidebarFilter, setSidebarFilter] = useState({ category: null, value: null ,catalogDataId:null});
  const [runningAgent, setRunningAgent] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [filtered, setFiltered] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [searchData, setSearchData] = useState([]);
  const [searchTriggered, setSearchTriggered] = useState(false);
  const t = p(theme);
  const a = accent(theme);
  const { username, roles = [] } = useSelector((state) => state.UserReducer);
  console.log("User roles from Redux:", roles, "Username:", username); 
  const nameInitials = username ? getTwoInitials(username) : "";
  const { t: tr, i18n } = useTranslation();
  const fullName = username ? String(username).trim() : tr("ppl.hero.userFallback", { defaultValue: "there" });
  const firstName = username ? String(username).trim().split(/\s+/)[0] : tr("ppl.hero.userFallback", { defaultValue: "there" });
  const accentColor = a.color;
  const currentLanguage = normalizeLanguage(i18n.resolvedLanguage || i18n.language) || "en";
  const currentLanguageOption = languageOptions.find((option) => option.id === currentLanguage) || languageOptions[0];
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
  const selectedLanguage = `${currentLanguage}-${langNames[currentLanguage]}`;
  const isConsumerPersona = persona === "consumer";
  dispatch(setCurrentLanguage(selectedLanguage));

  const onChangeLanguage = (lng) => {
    i18n.changeLanguage(lng);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lng);
    } catch {
      // ignore storage failures
    }
    };



//const handleLogout = async () => {
//    console.log("Logout initiated - clearing tokens and redirecting...");
//    dispatch(setUser(null));

//    try {
//        await client.clearStore();
//    } catch (e) {
//        console.error("Error clearing Apollo cache:", e);
//    }

//    // Clear all storage (including session start time)
//    localStorage.clear();
//    sessionStorage.clear();

//    // Clear Keycloak token locally (same as session expiry - no keycloak.logout() to avoid prompts)
//    keycloak.clearToken();

//    // Redirect to login page with expired parameter to force re-authentication
//    const loginUrl = `${window.location.pathname}${window.location.search}#/ppl-reinv/login?expired=true`;
//    window.location.replace(loginUrl);
    //};


//latest updated

//const handleLogout = async () => {
//    console.log("Logout initiated...");

//    try {
//        await client.clearStore();
//    } catch (e) {
//        console.error("Error clearing Apollo cache:", e);
//    }

//    //clear app state
//    dispatch(setUser(null));

//    // clear custom session tracking
//    clearSession();

//    keycloak.logout({
//        redirectUri: `${window.location.origin}/#/ppl-reinv/login?expired=true`
//    });
//};


const handleLogout = (dispatch) => {
    console.log("Logout initiated...");

    // Clear local app state
    dispatch(setUser(null));
    //keycloak.clearToken();
    // clearSession();

    // Trigger SSO logout via Keycloak
    /*https://<keycloak-server>/auth/realms/<realm>/protocol/openid-connect/logout
    ?client_id =...
    & post_logout_redirect_uri=<appurl>
    & id_token_hint=...*/

    keycloak.logout({
        redirectUri: "https://fullstackdecdev.gvsmb.com/riai/marketplace-ui#/ppl-reinv",
        idTokenHint: keycloak.idToken
    });
};

const { data: FetchAgentData, loading: fetchAgentLoading, error: FetchAgentError } = useQuery(fetchAgentQuery, {
    variables: { lang: selectedLanguage },
    skip: isConsumerPersona,
  });
  const [fetchSearch, { data: SearchAgentData, loading: SearcgAgentLoading }] = useLazyQuery(searchCatalogQuery);
  const audience = useMemo(() => {
    if (persona === "consumer") return ["external"];
    if (persona === "employee" || persona === "orgadmin" || persona === "engineering") return ["internal"];
    return [];
  }, [persona]);
  const totalAgentCount = useMemo(() => {
  const allAgents = normalizeAgentsData(FetchAgentData?.fetchAgents?.data);
    return allAgents.filter(
      (agent) =>
        Array.isArray(agent.audience) &&
        agent.audience.some((val) => audience.includes(val)),
    ).length;
  }, [FetchAgentData, audience]);

  const outletKey = persona;
  useEffect(() => {
    setSidebarFilter({ category: null, value: null, catalogDataId: null });
    setRunningAgent(null);
    setFiltered([]);
    setSearchText("");
    setSearchData([]);
    setSearchTriggered(false);
  }, [persona]);

  useEffect(() => {
    if (FetchAgentData?.fetchAgents?.statusCode === 200) {
      const allAgents = normalizeAgentsData(FetchAgentData?.fetchAgents?.data);
      const audienceFilteredAgents = allAgents.filter(
        (agent) =>
          Array.isArray(agent.audience) &&
          agent.audience.some((val) => audience.includes(val)),
      );
      dispatch(setAllAssetsDetails(allAgents));
      const assetsData = audienceFilteredAgents.filter(agent => {
        if (!sidebarFilter.category || !sidebarFilter.value) return true;
        const catalogIds = Array.isArray(agent?.catalog_id) ? agent.catalog_id : [];
        const catalogDataIds = Array.isArray(agent?.catalog_data_id)
          ? agent.catalog_data_id
          : [];
        // const integration = Array.isArray(agent?.integration) ? agent.integration : [];

        if (sidebarFilter.category === 1) return catalogIds.includes(1) && catalogDataIds.includes(sidebarFilter.catalogDataId);
        if (sidebarFilter.category === 2) return catalogIds.includes(2) && catalogDataIds.includes(sidebarFilter.catalogDataId);
        if (sidebarFilter.category === 4) return catalogIds.includes(4) && catalogDataIds.includes(sidebarFilter.catalogDataId);      // return integration.some(i => i === sidebarFilter.value);
        if (sidebarFilter.category === 5) return catalogIds.includes(5) && catalogDataIds.includes(sidebarFilter.catalogDataId);
        if (sidebarFilter.category === 3) return catalogIds.includes(3) && catalogDataIds.includes(sidebarFilter.catalogDataId);
        return true;
      });
      setFiltered(assetsData);
    }
  }, [FetchAgentData, dispatch, sidebarFilter, audience]);

  useEffect(() => {
    if (SearchAgentData?.catalogSearch?.statusCode === 0) {
      setSearchData(SearchAgentData?.catalogSearch?.searchResult);
    }
  }, [SearchAgentData, dispatch]);

  const handleSearch = (e) => {
    if (isConsumerPersona) {
      return;
    }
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

  const filterCategoryLabel =
    sidebarFilter.category === 2
      ? tr("ppl.filters.category.skill", { defaultValue: "Skill" })
      : sidebarFilter.category === 1
        ? tr("ppl.filters.category.function", { defaultValue: "Function" })
        : sidebarFilter.category === 4
          ? tr("ppl.filters.category.system", { defaultValue: "System" })
          : sidebarFilter.category === 3
            ? tr("ppl.filters.category.tool", { defaultValue: "Tool" })
            : sidebarFilter.category === 5
              ? tr("ppl.filters.category.navigation", { defaultValue: "Navigation" })
              : tr("ppl.filters.category.area", { defaultValue: "Area" });

  const filterLabel = sidebarFilter.value ? `${filterCategoryLabel}: ${sidebarFilter.value}` : null;
  const onClearFilter = () => setSidebarFilter({ category: null, value: null, catalogDataId: null });
  const isDetailsRoute = location.pathname.includes("/details/");
  const isSettingsRoute = location.pathname.includes("/settings");
  const showHero = !isSettingsRoute;

  useEffect(() => {
    if (isDetailsRoute) {
      mainScrollRef.current?.scrollTo({ top: 0 });
    }
  }, [isDetailsRoute]);

  return (
    <>
      <div
        data-ppl-theme={theme}
        className={`min-h-screen ${t.pageBg} transition-colors duration-300 flex font-sans`}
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
            <div className="flex items-center justify-between h-14 px-6 md:px-12 lg:px-16">
              {/*<button
                type="button"
                onClick={() => navigate("/ppl-reinv-landing")}
                className={`h-8 w-8 rounded-lg flex items-center justify-center ${t.textSecondary} ${t.detailBtnHover} transition-colors`}
                aria-label={tr("common.back", { defaultValue: "Back" })}
                title={tr("common.backToLanding", { defaultValue: "Back to Landing" })}
              >
                <ArrowLeft className="h-4 w-4" />
              </button>*/}

              <div className="hidden md:flex flex-1 max-w-md mx-8">
                <div className="relative w-full">
                  <Search className={`absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 ${t.textMuted}`} />
                  <input
                    type="text"
                    placeholder={tr("ppl.searchPlaceholder", { defaultValue: "Search agents by name, department, integration..." })}
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    onKeyDown={handleSearch}
                    className={`w-full h-9 pl-10 pr-4 rounded-full ${t.inputBg} border ${t.inputBorder} text-sm ${t.inputText} ${t.inputPlaceholder} focus:outline-none focus:ring-2 ${a.focusRing} transition-all`}
                  />
                  {searchText && searchText.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSearchText("")}
                      className={`absolute right-3 top-1/2 -translate-y-1/2 ${t.textMuted} hover:opacity-70`}
                    >
                      <XCircle className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="ml-auto flex items-center gap-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      className={`h-9 w-9 rounded-xl flex items-center justify-center ${t.textSecondary} transition-colors hover:opacity-80`}
                      title={tr("ppl.theme.label", { defaultValue: "Theme" })}
                      aria-label={tr("ppl.theme.label", { defaultValue: "Theme" })}
                      type="button"
                    >
                      {theme === "dark" ? <Moon className="h-[18px] w-[18px]" /> : <Sun className="h-[18px] w-[18px]" />}
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-40">
                    {[
                      { id: "light", label: tr("ppl.theme.light", { defaultValue: "Light" }), icon: Sun },
                      { id: "dark", label: tr("ppl.theme.dark", { defaultValue: "Dark" }), icon: Moon },
                    ].map((option) => (
                      <DropdownMenuItem
                        key={option.id}
                        onClick={() => setTheme(option.id)}
                        className={`cursor-pointer ${theme === option.id ? "font-semibold" : ""}`}
                      >
                        <option.icon className="mr-2 h-4 w-4" />
                        {option.label}
                        {theme === option.id && <CheckCircle2 className="ml-auto h-3.5 w-3.5" style={{ color: accentColor }} />}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      className={`flex h-9 items-center gap-2 rounded-xl px-3 ${t.textSecondary} transition-colors hover:opacity-80`}
                      title={tr("changeLanguage", { defaultValue: "Change language" })}
                      aria-label={tr("changeLanguage", { defaultValue: "Change language" })}
                      type="button"
                    >
                      <Globe className="h-4 w-4" />
                      <span className="text-sm font-semibold uppercase">{currentLanguageOption.shortLabel}</span>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52 p-0 overflow-hidden rounded-2xl">
                    <DropdownMenuLabel className="px-4 py-3 text-sm font-semibold">
                      {tr("changeLanguage", { defaultValue: "Language" })}
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {languageOptions.map((option) => (
                      <DropdownMenuItem
                        key={option.id}
                        onClick={() => i18n.changeLanguage(option.id)}
                        className={`cursor-pointer px-4 py-2.5 text-sm ${currentLanguage === option.id ? "font-semibold" : "font-normal"}`}
                      >
                        <span className={currentLanguage === option.id ? a.softText : ""}>{option.label}</span>
                        {currentLanguage === option.id && <CheckCircle2 className="ml-auto h-4 w-4" style={{ color: accentColor }} />}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                <button className="relative flex h-9 w-9 items-center justify-center rounded-full text-[hsl(192_26%_33%)] transition-colors hover:bg-[hsl(180_39%_96%)]" style={{pointerEvents: "none"}} title="Coming soon!" type="button">
                  <Bell className="h-[18px] w-[18px]" />
                  <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-[hsl(358_85%_61%)]" />
                </button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      className={`h-9 w-9 rounded-full ${a.solidBg} flex items-center justify-center text-xs font-semibold text-white ml-1 cursor-pointer transition-all hover:scale-[1.02] ${a.solidShadow}`}
                      title={fullName}
                      aria-label={fullName}
                      type="button"
                    >
                      {nameInitials}
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuLabel className="text-xs">{tr("ppl.persona.label", { defaultValue: "Persona" })}</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {([
                      { id: "consumer", labelKey: "ppl.persona.consumer", defaultLabel: "Consumer", icon: Globe, route: "/ppl-reinv-consumer" },
                      { id: "employee", labelKey: "ppl.persona.employee", defaultLabel: "Employee", icon: Users, route: "/ppl-reinv" },
                      { id: "engineering", labelKey: "ppl.persona.engineering", defaultLabel: "Engineering", icon: HardHat, route: "/ppl-reinv-engineering" },
                      { id: "orgadmin", labelKey: "ppl.persona.orgadmin", defaultLabel: "Org Admin", icon: Shield, route: "/ppl-reinv-orgadmin" },
                    ]).filter(p => {
                      if (roles.includes("312826-RIAI-marketplace-N-admin")) return true;
                      if (roles.includes("312826-RIAI-marketplace-N-contributor")) return p.id === "employee" || p.id === "engineering";
                      if (roles.includes("312826-RIAI-marketplace-N-user")) return p.id === "employee";
                      return p.id === "employee";
                    }).map(p => (
                      <DropdownMenuItem
                        key={p.id}
                        onClick={() => navigate(p.route)}
                        className={`cursor-pointer ${persona === p.id ? "font-semibold" : ""}`}
                      >
                        <p.icon className="mr-2 h-4 w-4" />
                        {tr(p.labelKey, { defaultValue: p.defaultLabel })}
                        {persona === p.id && <CheckCircle2 className="ml-auto h-3.5 w-3.5" style={{ color: accentColor }} />}
                      </DropdownMenuItem>
                    ))}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => handleLogout(dispatch)}
                      className="cursor-pointer text-red-600 focus:text-red-600"
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      {tr("common.logout", { defaultValue: "Logout" })}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </header>

          {/* Hero */}
          {showHero && (
            <section className="pt-10 pb-6 px-6 md:px-12 lg:px-16">
              <div className="max-w-3xl mx-auto text-center">
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                  className={`inline-flex items-center gap-2 px-3 py-1 rounded-full ${t.pillBg} border ${t.pillBorder} ${a.softText} text-xs font-medium mb-4`}>
                  <span className="h-1.5 w-1.5 rounded-full bg-[hsl(25_95%_53%)] animate-pulse" />
                  {tr("ppl.hero.badge", { defaultValue: "Accenture - Unified AI Platform" })}
                </motion.div>
                <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
                  className={`text-3xl md:text-4xl font-bold ${t.textPrimary} leading-tight`}>
                  {tr("ppl.hero.welcomeBackPrefix", { defaultValue: "Welcome back," })}{" "}
                  <span className={`bg-gradient-to-r ${a.gradient} bg-clip-text text-transparent`}>{firstName}</span>
                </motion.h1>
              </div>
            </section>
          )}

          {/* Tab Content */}
          <div className="px-6 md:px-12 lg:px-16 pb-12" style={{paddingRight: "2rem", paddingLeft: "2rem"}}>
            <div className="max-w-[1440px] mx-auto">
              <Outlet
                key={outletKey}
                context={{
                  t,
                  filtered,
                  totalAgentCount,
                  setRunningAgent,
                  light,
                  activeFilter: sidebarFilter,
                  filterLabel,
                  onClearFilter,
                  searchText,
                  searchData,
                  setFiltered,
                  SearcgAgentLoading,
                  fetchAgentLoading,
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
    </>
  );
}
