import React, { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bell,
  Building2,
  Bot,
  CheckCircle2,
  ChevronDown,
  Cpu,
  DollarSign,
  Factory,
  FlaskConical,
  Globe,
  HardHat,
  Heart,
  HeartPulse,
  LayoutDashboard,
  Lightbulb,
  Moon,
  Monitor,
  Palette as PaletteIcon,
  Phone,
  RefreshCw,
  Rocket,
  Search,
  Server,
  Shield,
  Sparkles,
  Sun,
  Settings2,
  Users,
  Wand2,
  Wrench,
  XCircle,
  Zap,
} from "lucide-react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

import AgentChatCanvas from "@/components/ppl/AgentChatCanvas";
import PPLAssetPreviewCard from "@/components/ppl/PPLAssetPreviewCard";
import ReInventedSidebar from "@/components/ppl/PPLReInventedSidebar";
import { PPLThemeProvider, usePPLTheme, p, accent } from "@/components/ppl/PPLThemeContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLazyQuery, useMutation, useQuery } from "@apollo/client/react";
import { fetchAgentQuery, fetchCatalogDataQuery, fetchMCPsQuery, searchCatalogQuery } from "@/helpers/GraphQL/Queries";
import { CheckSessionId } from "@/helpers/GraphQL/Mutations";
import { handleAgentRunNavigation } from "@/helpers/agentEndpointUrl";
import { setAllAssetsDetails, setAllMcpDetails, setCurrentLanguage, setSessionId } from "@/store/actions/common.action";
import { useTranslation } from "react-i18next";
import { normalizeAgentsData, normalizeMcpsData } from "@/components/ppl/PPLReInventedUtils";
import { normalizeLanguage } from "@/i18n";

/** @typedef {'employee'|'consumer'|'orgadmin'|'engineering'} Persona */

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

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

const assetTypeOptions = [
  { id: "agents", label: "AI Agents" },
  { id: "mcps", label: "MCP Servers" },
];

const featuredTabs = [
  { id: "all", label: "All" },
  { id: "agents", label: "Agents" },
  { id: "mcps", label: "MCPs" },
];

const whyMarketplaceCards = [
  {
    icon: Zap,
    title: "Speed over scratch",
    body: "Quickly deploy ready-made AI agents to accelerate delivery and reduce build effort.",
    bullets: ["Launch solutions without starting from zero", "Lower development cost and effort", "Speed up time-to-value"],
  },
  {
    icon: Sparkles,
    title: "Mix, match, scale",
    body: "Flexibly combine and expand agents to meet evolving business needs at scale.",
    bullets: ["Tailor solutions for different use cases", "Reuse components across teams", "Scale without reengineering"],
  },
  {
    icon: Shield,
    title: "One place, full control",
    body: "Manage, govern, and monitor all agents centrally for consistency and risk control.",
    bullets: ["Enforce standards and compliance", "Gain visibility across deployments", "Simplify operations and oversight"],
  },
];

const footerColumns = [
  {
    title: "For customers",
    links: ["AI Agent Catalog", "Enterprise Solutions", "Pricing Plans", "Support Center"],
  },
  {
    title: "For partners",
    links: ["Partner Program", "API Documentation", "Integration Hub", "Developer Portal"],
  },
  {
    title: "Business",
    links: ["Case Studies", "Industry Insights", "Responsible AI", "Security & Compliance"],
  },
  {
    title: "Company",
    links: ["About Accenture", "Careers", "Newsroom", "Contact Us"],
  },
];

const catalogBackendIconMap = {
  Wrench,
  DollarSign,
  Zap,
  Monitor,
  Shield,
  HardHat,
  Users,
  Phone,
  Rocket,
  Lightbulb,
  RefreshCw,
  Palette: PaletteIcon,
  Settings2,
  Sparkles,
  Wand2,
  Globe,
  FlaskConical,
  Server,
  Cpu,
  Building2,
  BarChart3,
  Factory,
  HeartPulse,
};

function getCatalogIcon(iconName) {
  if (!iconName) return null;
  return catalogBackendIconMap[String(iconName).trim()] || null;
}

function normalizeCatalogSections(raw) {
  const sections = Array.isArray(raw) ? raw : [];
  return sections
    .filter((section) => section?.isActive !== false)
    .map((section) => ({
      catalogId: section?.catalogId,
      catalogName: section?.catalogName,
      catalogDescription: section?.catalogDescription,
      catalogData: Array.isArray(section?.catalogItems)
        ? section.catalogItems
            .filter((item) => item?.isActive !== false)
            .map((item) => ({
              catalogDataId: item?.catalogDataId,
              catalogDataName: item?.catalogDataName,
              icon: item?.icon,
            }))
        : [],
    }))
    .filter((section) => section.catalogData.length > 0);
}

function readUsage(rawUsage) {
  if (!rawUsage) return {};
  if (typeof rawUsage === "object") return rawUsage;
  if (typeof rawUsage === "string") {
    try {
      return JSON.parse(rawUsage);
    } catch {
      return {};
    }
  }
  return {};
}

function getAssetLabels(asset) {
  if (Array.isArray(asset?.catalog_data_names)) return asset.catalog_data_names.filter(Boolean);
  if (asset?.catalog_data_name) return [asset.catalog_data_name];
  if (asset?.catalogDataName) return [asset.catalogDataName];
  return [];
}

function interleavePreviewAssets(agentAssets, mcpAssets) {
  const combined = [];
  let agentIndex = 0;
  let mcpIndex = 0;

  while (combined.length < 3 && (agentIndex < agentAssets.length || mcpIndex < mcpAssets.length)) {
    if (agentIndex < agentAssets.length) {
      combined.push({ type: "agents", asset: agentAssets[agentIndex] });
      agentIndex += 1;
    }
    if (combined.length >= 3) break;
    if (mcpIndex < mcpAssets.length) {
      combined.push({ type: "mcps", asset: mcpAssets[mcpIndex] });
      mcpIndex += 1;
    }
  }

  return combined.slice(0, 3);
}

function AccentureMark() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className="h-[18px] w-[22px]">
      <defs>
        <linearGradient id="ppl-accenture-mark-top" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#c100ff" />
          <stop offset="55%" stopColor="#a400ff" />
          <stop offset="100%" stopColor="#8b1eff" />
        </linearGradient>
        <linearGradient id="ppl-accenture-mark-bottom" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ad00ff" />
          <stop offset="60%" stopColor="#8200d8" />
          <stop offset="100%" stopColor="#5e0fa9" />
        </linearGradient>
      </defs>
      <polygon points="8,6 8,20 56,39 56,25" fill="url(#ppl-accenture-mark-top)" />
      <polygon points="8,58 8,44 56,25 56,39" fill="url(#ppl-accenture-mark-bottom)" />
    </svg>
  );
}

function MarketplaceFooter() {
  return (
    <footer className="bg-[#f5f5f2] px-6 py-10 md:px-10 lg:px-12">
      <div className="mx-auto grid max-w-[1220px] gap-10 md:grid-cols-[1.45fr_repeat(4,1fr)]">
        <div>
          <h3 className="whitespace-nowrap bg-[linear-gradient(90deg,#4ebdc7_0%,#61c1bf_28%,#86b88c_48%,#99b67d_58%,#b8ae67_78%,#d29c30_100%)] bg-clip-text text-transparent md:text-[2rem]">About Marketplace</h3>
          <p className="mt-4 max-w-[275px] text-[12px] leading-6 text-[#6c726f]">
            Accenture&apos;s AI Agent Marketplace connects enterprise teams with production-ready AI assets, accelerating innovation and driving measurable business outcomes.
          </p>
        </div>

        {footerColumns.map((column) => (
          <div key={column.title}>
            <h4 className="text-[14px] font-medium text-[#3f718a]">{column.title}</h4>
            <div className="mt-4 space-y-3 text-[13px] text-[#6f706d]">
              {column.links.map((link) => (
                <div key={link}>{link}</div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </footer>
  );
}

function MarketplaceRingIcon({ centerColor = "#f4f6f7" }) {
  return (
    <span
      aria-hidden="true"
      className="relative block h-[22px] w-[22px] rounded-full bg-[conic-gradient(from_210deg,#6abec6_0deg,#6abec6_92deg,#8db88f_92deg,#8db88f_188deg,#cfb257_188deg,#cfb257_300deg,#6abec6_300deg,#6abec6_360deg)]"
    >
      <span className="absolute inset-[4px] rounded-full" style={{ backgroundColor: centerColor }} />
    </span>
  );
}

function BrandMark({ sidebarOffset = 60 }) {
  const dividerLeft = Math.max(48, Number(sidebarOffset) || 60);
  return (
    <div className="relative h-full flex-1 min-w-0">
      <span aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2">
        <AccentureMark />
      </span>

      <span aria-hidden="true" className="absolute top-1/2 h-6 w-px -translate-y-1/2 bg-[#cfd5dd]" style={{ left: `${dividerLeft}px` }} />

      <span className="absolute top-1/2 flex -translate-y-1/2 items-center gap-[14px]" style={{ left: `${dividerLeft + 14}px` }}>
        <MarketplaceRingIcon centerColor="#f4f6f7" />
        <span className="text-[15px] font-medium uppercase tracking-[0.31em] text-[#2f2947]">Marketplace</span>
      </span>
    </div>
  );
}

function AssetPreviewCard({ asset, type, light, emphasized = false, onPrimary, onDetails }) {
  const [hovered, setHovered] = useState(false);
  const usage = readUsage(asset?.usage);
  const title = asset?.name || asset?.title || asset?.serverName || asset?.mcpName || "Untitled";
  const description = asset?.description || asset?.summary || "No description available.";
  const ratingValue = Number(usage?.rating || asset?.rating || 4.8);
  const rating = Number.isFinite(ratingValue) ? ratingValue.toFixed(1) : "4.8";
  const labels = getAssetLabels(asset).slice(0, 2);
  const primaryLabel = type === "agents" ? "Run Agent" : "View MCP";
  const typeLabel = type === "agents" ? "Agent" : "MCP";
  const highlighted = emphasized || hovered;

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={[
        "rounded-[20px] p-px shadow-[0_10px_28px_rgba(215,225,231,0.12)] transition-all duration-300 hover:-translate-y-[2px] hover:shadow-[0_14px_34px_rgba(210,222,229,0.18)]",
        highlighted
          ? "bg-[linear-gradient(135deg,#53c0c8_0%,#d7aa4b_100%)]"
          : "bg-[#dde6eb]",
      ].join(" ")}
    >
      <div className="rounded-[19px] bg-white px-6 pb-7 pt-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-flex rounded-full bg-[hsl(34_85%_94%)] px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.12em] text-[hsl(30_67%_52%)]">
              {typeLabel}
            </span>
            <h3 className="mt-4 line-clamp-2 text-[15px] font-semibold leading-[1.2] text-[#111827] md:text-[17px]">
              {title}
            </h3>
          </div>
          <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#6b7280]">
            <Sparkles className="h-3.5 w-3.5 text-[#f1b24e]" />
            {rating}
          </div>
        </div>

        <p className="mt-4 line-clamp-3 min-h-[58px] text-[12px] leading-[1.5] text-[#4b5563]">{description}</p>

        <div className="mt-5 flex flex-wrap gap-2">
          {labels.length > 0 ? labels.map((label) => (
            <span key={label} className="rounded-full bg-[hsl(31_82%_94%)] px-2.5 py-1 text-[9px] font-medium text-[hsl(28_58%_52%)]">
              {label}
            </span>
          )) : (
            <span className="rounded-full bg-[hsl(191_56%_94%)] px-2.5 py-1 text-[9px] font-medium text-[hsl(189_58%_39%)]">
              {light ? "Featured" : "Catalog"}
            </span>
          )}
        </div>

        <div className="mt-8 flex items-center gap-3">
          <button
            type="button"
            onClick={onPrimary}
            className="inline-flex h-[32px] min-w-[88px] items-center justify-center rounded-[6px] bg-[#4cbcc5] px-4 text-[11px] font-medium text-white transition-colors hover:bg-[#43aeb7]"
          >
            {primaryLabel}
          </button>
          <button
            type="button"
            onClick={onDetails}
            className="inline-flex h-[32px] min-w-[88px] items-center justify-center rounded-[6px] border border-[#53bec7] px-4 text-[11px] font-medium text-[#53bec7] transition-colors hover:bg-[#f8fcfc]"
          >
            Details
          </button>
        </div>
      </div>
    </motion.article>
  );
}

/**
 * @param {{ persona?: Persona }} [props]
 */
export default function PPLReInvented({ persona = "employee" } = {}) {
  return (
    <PPLThemeProvider>
      <PPLReInventedInner persona={persona} />
    </PPLThemeProvider>
  );
}

function PPLReInventedInner({ persona = "employee" } = {}) {
  const location = useLocation();
  const navigate = useNavigate();
  const mainScrollRef = useRef(null);
  const dispatch = useDispatch();
  const { enterpriseId } = useSelector((state) => state?.UserReducer || {});
  const { theme, setTheme } = usePPLTheme();
  const light = theme === "light";
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [sidebarFilter, setSidebarFilter] = useState({ category: null, value: null, catalogDataId: null });
  const [activeFilters, setActiveFilters] = useState([]);
  const [marketplaceView, setMarketplaceView] = useState("agents");
  const [runningAgent, setRunningAgent] = useState(null);
  const [filtered, setFiltered] = useState([]);
  const isExploreRoute = location.pathname.includes("/marketplace/explore");
  const AGENT_PAGE_SIZE = 6;
  const [agentPage, setAgentPage] = useState(1);
  const [searchText, setSearchText] = useState("");
  const [searchData, setSearchData] = useState([]);
  const [searchTriggered, setSearchTriggered] = useState(false);
  const [featuredTab, setFeaturedTab] = useState("all");
  const [assetType, setAssetType] = useState("agents");
  const [catalogSectionId, setCatalogSectionId] = useState(null);
  const [runcheckSessionId] = useMutation(CheckSessionId);
  const tokens = p(theme);
  const themeAccent = accent(theme);
  const { t: tr, i18n } = useTranslation();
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

  const [fetchSearch, { data: searchCatalogData, loading: SearcgAgentLoading }] = useLazyQuery(searchCatalogQuery);

  const searchIds = useMemo(() => {
    const raw = searchCatalogData?.catalogSearch?.searchResult;
    if (!Array.isArray(raw)) return [];
    return Array.from(
      new Set(
        raw
          .map((item) => item?.assetId)
          .filter(Boolean)
          .map((value) => String(value).trim())
          .filter(Boolean),
      ),
    );
  }, [searchCatalogData]);

  const audience = useMemo(() => {
    if (persona === "consumer") return ["external"];
    if (persona === "employee" || persona === "orgadmin" || persona === "engineering") return ["internal"];
    return [];
  }, [persona]);

  const hasCatalogFilter = sidebarFilter?.category != null && sidebarFilter?.catalogDataId != null;
  const fetchAgentsVariables = useMemo(() => ({
    lang: selectedLanguage,
    page: isExploreRoute ? 1 : searchTriggered && searchIds.length > 0 ? null : agentPage,
    limit: isExploreRoute ? AGENT_PAGE_SIZE : searchTriggered && searchIds.length > 0 ? null : AGENT_PAGE_SIZE,
    catalogId: isExploreRoute ? null : hasCatalogFilter ? Number(sidebarFilter.category) : null,
    catalogDataId: isExploreRoute ? null : hasCatalogFilter ? Number(sidebarFilter.catalogDataId) : null,
    audience,
    assetIds: isExploreRoute ? null : searchTriggered ? searchIds : null,
  }), [AGENT_PAGE_SIZE, agentPage, audience, hasCatalogFilter, isExploreRoute, searchIds, searchTriggered, selectedLanguage, sidebarFilter.catalogDataId, sidebarFilter.category]);

  const fetchMcpsVariables = useMemo(() => ({
    lang: selectedLanguage,
    page: 1,
    limit: isExploreRoute ? 6 : searchTriggered && searchIds.length > 0 ? null : 9,
    catalogId: isExploreRoute ? null : hasCatalogFilter ? Number(sidebarFilter.category) : null,
    catalogDataId: isExploreRoute ? null : hasCatalogFilter ? Number(sidebarFilter.catalogDataId) : null,
    assetIds: isExploreRoute ? null : searchTriggered ? searchIds : null,
  }), [hasCatalogFilter, isExploreRoute, searchIds, searchTriggered, selectedLanguage, sidebarFilter.catalogDataId, sidebarFilter.category]);

  const fetchAllAgentsVariables = useMemo(() => ({
    lang: selectedLanguage,
    page: null,
    limit: null,
    audience,
    catalogId: null,
    catalogDataId: null,
    assetIds: null,
  }), [audience, selectedLanguage]);

  const fetchAllMcpsVariables = useMemo(() => ({
    lang: selectedLanguage,
    page: null,
    limit: null,
    catalogId: null,
    catalogDataId: null,
    assetIds: null,
  }), [selectedLanguage]);

  const { data: fetchAgentData, loading: fetchAgentLoading } = useQuery(fetchAgentQuery, {
    variables: fetchAgentsVariables,
    skip: isConsumerPersona || !selectedLanguage,
  });

  const { data: fetchMcpData, loading: fetchMcpLoading } = useQuery(fetchMCPsQuery, {
    variables: fetchMcpsVariables,
    skip: isConsumerPersona || !selectedLanguage,
  });

  const { data: fetchCatalogData } = useQuery(fetchCatalogDataQuery, {
    variables: { lang: selectedLanguage },
    skip: isConsumerPersona || !selectedLanguage,
  });

  const { data: fetchAllAgentData } = useQuery(fetchAgentQuery, {
    variables: fetchAllAgentsVariables,
    skip: isConsumerPersona || !selectedLanguage,
  });

  const { data: fetchAllMcpData } = useQuery(fetchMCPsQuery, {
    variables: fetchAllMcpsVariables,
    skip: isConsumerPersona || !selectedLanguage,
  });

  const totalAgentCount = useMemo(() => {
    const count = fetchAgentData?.fetchAgents?.totalCount;
    return typeof count === "number" ? count : 0;
  }, [fetchAgentData]);

  const featuredMcps = useMemo(() => normalizeMcpsData(fetchMcpData?.fetchMCPs?.data), [fetchMcpData]);
  const catalogSections = useMemo(() => normalizeCatalogSections(fetchCatalogData?.fetchCatalogData?.data), [fetchCatalogData]);
  const featuredCatalogSections = useMemo(() => catalogSections.slice(0, 3), [catalogSections]);
  const activeCatalogSection = useMemo(
    () => featuredCatalogSections.find((section) => section.catalogId === catalogSectionId) || featuredCatalogSections[0] || null,
    [catalogSectionId, featuredCatalogSections],
  );

  const isDetailsRoute = location.pathname.includes("/details/");
  const isMarketplaceRoute = /\/marketplace\/?$/.test(location.pathname);
  const showMarketplaceLanding = isMarketplaceRoute && !isConsumerPersona;
  const outletKey = persona;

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
  const onClearActiveFilters = () => setActiveFilters([]);

  const featuredAssets = useMemo(() => {
    const agents = filtered.slice(0, 6);
    const mcps = featuredMcps.slice(0, 6);
    if (featuredTab === "agents") {
      return agents.slice(0, 3).map((asset) => ({ type: "agents", asset }));
    }
    if (featuredTab === "mcps") {
      return mcps.slice(0, 3).map((asset) => ({ type: "mcps", asset }));
    }
    return interleavePreviewAssets(agents, mcps);
  }, [featuredMcps, featuredTab, filtered]);

  useEffect(() => {
    dispatch(setCurrentLanguage(selectedLanguage));
  }, [dispatch, selectedLanguage]);

  useEffect(() => {
    if (fetchAgentData?.fetchAgents?.statusCode === 200) {
      const pageAgents = normalizeAgentsData(fetchAgentData?.fetchAgents?.data);
      setFiltered(pageAgents);
    }
  }, [dispatch, fetchAgentData]);

  useEffect(() => {
    if (fetchAllAgentData?.fetchAgents?.statusCode === 200) {
      dispatch(setAllAssetsDetails(normalizeAgentsData(fetchAllAgentData?.fetchAgents?.data)));
    }
  }, [dispatch, fetchAllAgentData]);

  useEffect(() => {
    if (fetchAllMcpData?.fetchMCPs?.statusCode === 200) {
      dispatch(setAllMcpDetails(normalizeMcpsData(fetchAllMcpData?.fetchMCPs?.data)));
    }
  }, [dispatch, fetchAllMcpData]);

  useEffect(() => {
    if (searchCatalogData?.catalogSearch?.statusCode === 0) {
      setSearchData(searchCatalogData.catalogSearch.searchResult || []);
    }
  }, [searchCatalogData]);

  useEffect(() => {
    if (!searchText || searchText.trim() === "") {
      setSearchTriggered(false);
    }
  }, [searchText]);

  useEffect(() => {
    setSidebarFilter({ category: null, value: null, catalogDataId: null });
    setActiveFilters([]);
    setRunningAgent(null);
    setFiltered([]);
    setAgentPage(1);
    setSearchText("");
    setSearchData([]);
    setSearchTriggered(false);
    setFeaturedTab("all");
    setAssetType("agents");
    setMarketplaceView("agents");
  }, [persona]);

  useEffect(() => {
    setAgentPage(1);
  }, [selectedLanguage, sidebarFilter.category, sidebarFilter.catalogDataId]);

  useEffect(() => {
    if (!catalogSectionId && featuredCatalogSections.length > 0) {
      setCatalogSectionId(featuredCatalogSections[0].catalogId);
      return;
    }
    if (catalogSectionId && !featuredCatalogSections.some((section) => section.catalogId === catalogSectionId) && featuredCatalogSections.length > 0) {
      setCatalogSectionId(featuredCatalogSections[0].catalogId);
    }
  }, [catalogSectionId, featuredCatalogSections]);

  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, []);

  useEffect(() => {
    if (isDetailsRoute) {
      mainScrollRef.current?.scrollTo({ top: 0 });
    }
  }, [isDetailsRoute]);

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const triggerSearch = React.useCallback((query) => {
    const nextQuery = typeof query === "string" ? query : searchText;
    const trimmedQuery = nextQuery.trim();
    setSearchTriggered(Boolean(trimmedQuery));
    if (trimmedQuery) {
      fetchSearch({ variables: { query: trimmedQuery } });
    }
  }, [fetchSearch, searchText]);

  const handleHeroSearch = (event) => {
    if (isConsumerPersona || event.key !== "Enter") return;
    if (assetType === "agents") {
      setFeaturedTab("agents");
    } else {
      setFeaturedTab("mcps");
    }
    triggerSearch(searchText);
    scrollToSection("featured-agents-section");
  };

  const handleExploreFullCatalog = () => {
    setFeaturedTab(assetType === "mcps" ? "mcps" : "all");
    scrollToSection("featured-agents-section");
  };

  const handleExploreMore = () => {
    const [, routeRoot] = location.pathname.split("/");
    if (!routeRoot) return;
    navigate(`/${routeRoot}/marketplace/explore`);
  };

  const handleCategoryChip = (item) => {
    const nextFilter = sidebarFilter.category === activeCatalogSection?.catalogId && sidebarFilter.catalogDataId === item.catalogDataId
      ? { category: null, value: null, catalogDataId: null }
      : { category: activeCatalogSection?.catalogId, value: item.catalogDataName, catalogDataId: item.catalogDataId };
    setSidebarFilter(nextFilter);
    setFeaturedTab("all");
    scrollToSection("featured-agents-section");
  };

  const handleAssetDetails = (asset, type) => {
    const [, routeRoot] = location.pathname.split("/");
    const detailsPath = routeRoot ? `/${routeRoot}/details/${asset.asset_id}` : `/details/${asset.asset_id}`;
    navigate(detailsPath, { state: { from: location.pathname, view: type } });
  };

  const handleAssetPrimary = async (asset, type) => {
    if (type === "agents") {
      try {
        const response = await runcheckSessionId({
          variables: {
            username: enterpriseId,
            agentName: asset.name,
            assetId: asset.asset_id,
          },
        });

        if (response?.data?.checkSessionId?.statusCode === 200) {
          const sessionId = response.data.checkSessionId.data.sessionId;
          dispatch(setSessionId(sessionId));

          if (asset.has_ui) {
            window.open(asset.agent_endpoint, "_blank", "noopener,noreferrer");
          } else {
            handleAgentRunNavigation(asset, null, setRunningAgent);
          }
        }
      } catch (error) {
        console.error("Session error", error);
      }
      return;
    }
    handleAssetDetails(asset, type);
  };

  return (
    <>
      <div data-ppl-theme={theme} className={`relative isolate flex h-screen overflow-hidden ${tokens.pageBg} font-sans transition-colors duration-300`}>
              <header className="fixed inset-x-0 top-0 z-50 border-b border-[#eceff2] bg-[#f4f6f7]">
                  <div className="flex h-[54px] items-center justify-between  lg:px-8" style={{ paddingLeft:0 }}>
            <BrandMark sidebarOffset={sidebarCollapsed ? 60 : 210} />

            <div className="ml-auto flex items-center gap-1.5">
              <button
                type="button"
                title={tr("common.search", { defaultValue: "Search" })}
                className={`flex h-8 w-8 items-center justify-center rounded-lg ${tokens.textSecondary} transition-colors hover:bg-white/75 hover:text-[hsl(183_43%_18%)]`}
              >
                <Search className="h-[16px] w-[16px]" />
              </button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className={`flex h-8 w-8 items-center justify-center rounded-lg ${tokens.textSecondary} transition-colors hover:bg-white/75 hover:text-[hsl(183_43%_18%)]`}
                    title={tr("ppl.theme.label", { defaultValue: "Theme" })}
                    aria-label={tr("ppl.theme.label", { defaultValue: "Theme" })}
                    type="button"
                  >
                    {theme === "dark" ? <Moon className="h-[18px] w-[18px]" /> : <Sun className="h-[18px] w-[18px]" />}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40 rounded-2xl">
                  {[
                    { id: "light", label: tr("ppl.theme.light", { defaultValue: "Light" }), icon: Sun },
                    { id: "dark", label: tr("ppl.theme.dark", { defaultValue: "Dark" }), icon: Moon },
                  ].map((option) => (
                    <DropdownMenuItem
                      key={option.id}
                      onClick={() => setTheme(option.id)}
                      className={`cursor-pointer ${theme === option.id ? "font-semibold" : "font-normal"}`}
                    >
                      <option.icon className="mr-2 h-4 w-4" />
                      {option.label}
                      {theme === option.id && <CheckCircle2 className="ml-auto h-3.5 w-3.5" style={{ color: themeAccent.color }} />}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className={`flex h-8 items-center gap-1.5 rounded-lg px-2.5 ${tokens.textSecondary} transition-colors hover:bg-white/75 hover:text-[hsl(183_43%_18%)]`}
                    title={tr("changeLanguage", { defaultValue: "Change language" })}
                    aria-label={tr("changeLanguage", { defaultValue: "Change language" })}
                    type="button"
                  >
                    <Globe className="h-4 w-4" />
                    <span className="text-sm font-semibold uppercase">{currentLanguageOption.shortLabel}</span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52 rounded-2xl p-0 overflow-hidden">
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
                      <span className={currentLanguage === option.id ? themeAccent.softText : ""}>{option.label}</span>
                      {currentLanguage === option.id && <CheckCircle2 className="ml-auto h-4 w-4" style={{ color: themeAccent.color }} />}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <button
                className="relative flex h-8 w-8 items-center justify-center rounded-lg text-[hsl(192_26%_33%)] transition-colors hover:bg-white/75"
                style={{ pointerEvents: "none" }}
                title="Coming soon!"
                type="button"
              >
                <Bell className="h-[18px] w-[18px]" />
              </button>
            </div>
          </div>
        </header>

        <ReInventedSidebar persona={persona} collapsed={sidebarCollapsed} setCollapsed={setSidebarCollapsed} />

        <div ref={mainScrollRef} className={`ppl-scrollbar relative min-h-0 flex-1 overflow-auto pt-[54px] transition-all duration-300 ${sidebarCollapsed ? "ml-[60px]" : "ml-[210px]"}`}>
          {light && showMarketplaceLanding && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.99)_0%,rgba(255,255,255,0.97)_24%,rgba(237,247,249,0.76)_52%,rgba(247,241,227,0.42)_73%,rgba(250,250,249,1)_100%)]" />
              <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(184,230,239,0.26)_0%,rgba(184,230,239,0.06)_18%,rgba(255,255,255,0)_34%,rgba(255,255,255,0)_60%,rgba(234,214,155,0.08)_76%,rgba(189,229,237,0.16)_100%)]" />
              <div className="absolute left-[-12%] top-[3.5rem] h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(158,227,237,0.24)_0%,rgba(158,227,237,0.1)_34%,transparent_70%)]" />
              <div className="absolute left-[16%] top-[17rem] h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(202,238,244,0.24)_0%,rgba(202,238,244,0.08)_38%,transparent_72%)]" />
              <div className="absolute right-[-10%] top-[5.5rem] h-[30rem] w-[30rem] rounded-full bg-[radial-gradient(circle,rgba(197,233,240,0.18)_0%,rgba(197,233,240,0.06)_38%,transparent_74%)]" />
              <div className="absolute right-[-6%] top-[17rem] h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle,rgba(233,203,127,0.18)_0%,rgba(233,203,127,0.06)_40%,transparent_76%)]" />
              <div className="absolute left-[3.4%] top-[38.8%] h-[74px] w-[74px] rounded-full border-[5px] border-white/90 bg-transparent shadow-[0_0_14px_rgba(255,255,255,0.95),0_0_34px_rgba(255,255,255,0.55)]" />
              <div className="absolute left-[9.25%] top-[32.9%] h-[20px] w-[20px] rounded-full border-[3px] border-white/85 bg-transparent shadow-[0_0_10px_rgba(255,255,255,0.82),0_0_20px_rgba(255,255,255,0.34)]" />
              <div className="absolute right-[4.2%] top-[41.6%] h-[78px] w-[78px] rounded-full border-[5px] border-white/90 bg-transparent shadow-[0_0_14px_rgba(255,255,255,0.95),0_0_34px_rgba(255,255,255,0.55)]" />
              <div className="absolute right-[9.25%] top-[36.6%] h-[22px] w-[22px] rounded-full border-[3px] border-white/85 bg-transparent shadow-[0_0_10px_rgba(255,255,255,0.82),0_0_20px_rgba(255,255,255,0.34)]" />
              <div className="absolute right-[14.2%] top-[33.6%] h-[10px] w-[10px] rounded-full border-[2px] border-white/82 bg-transparent shadow-[0_0_8px_rgba(255,255,255,0.78),0_0_14px_rgba(255,255,255,0.24)]" />
            </div>
          )}

          {showMarketplaceLanding ? (
            <main className="relative z-10">
              <section className="mb-[4.75rem] px-6 pb-3 pt-16 md:px-10 md:pb-4 lg:px-12 lg:pt-20 lg:pb-5">
                <div className="mx-auto flex max-w-[1220px] flex-col items-center text-center">
                  <motion.h1
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    className="mx-auto max-w-[900px] text-[2.6rem] font-light leading-[1.08] tracking-[-0.035em] md:text-[2rem]"
                  >
                    <span className="inline-block bg-[linear-gradient(90deg,#4ebdc7_0%,#61c1bf_28%,#86b88c_48%,#99b67d_58%,#b8ae67_78%,#d29c30_100%)] bg-clip-text text-transparent">
                      Discover enterprise-ready
                    </span><br />
                    <span className="inline-block bg-[linear-gradient(90deg,#4ebdc7_0%,#61c1bf_28%,#86b88c_48%,#99b67d_58%,#b8ae67_78%,#d29c30_100%)] bg-clip-text text-transparent">
                      Agents, Solutions, MCP's and more
                    </span>
                  </motion.h1>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.55, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
                    className="mx-auto mt-10 flex w-full max-w-[956px] flex-col gap-3 md:flex-row md:items-center"
                  >
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <div className="rounded-[12px] bg-[linear-gradient(90deg,#53c0c8_0%,#d5a84d_100%)] p-px md:w-[210px]">
                          <button
                            type="button"
                            className="inline-flex h-[60px] w-full items-center justify-between rounded-[11px] bg-white/95 px-6 text-[16px] font-medium shadow-[0_8px_22px_rgba(214,227,232,0.18)]"
                          >
                            <span className="bg-[linear-gradient(90deg,#5dbfc7_0%,#7fc09f_58%,#c6aa56_100%)] bg-clip-text text-transparent">
                              {assetTypeOptions.find((option) => option.id === assetType)?.label || "AI Agents"}
                            </span>
                            <ChevronDown className="h-[18px] w-[18px] text-[#c8ab57]" />
                          </button>
                        </div>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="w-44 rounded-2xl">
                        {assetTypeOptions.map((option) => (
                          <DropdownMenuItem
                            key={option.id}
                            onClick={() => {
                              setAssetType(option.id);
                              setFeaturedTab(option.id === "mcps" ? "mcps" : "agents");
                            }}
                            className={`cursor-pointer ${assetType === option.id ? "font-semibold" : "font-normal"}`}
                          >
                            {option.label}
                            {assetType === option.id && <CheckCircle2 className="ml-auto h-4 w-4" style={{ color: themeAccent.color }} />}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>

                    <div className="relative flex-1 overflow-hidden rounded-[12px] border border-[#d9e3e8] bg-white/94 shadow-[0_8px_22px_rgba(214,227,232,0.18)]">
                      <Search className="absolute left-6 top-1/2 h-6 w-6 -translate-y-1/2 text-[hsl(210_10%_68%)]" />
                      <input
                        type="text"
                        placeholder={tr("common.search", { defaultValue: "Search" })}
                        value={searchText}
                        onChange={(event) => setSearchText(event.target.value)}
                        onKeyDown={handleHeroSearch}
                        className="h-[60px] w-full bg-transparent pl-[58px] pr-14 text-[16px] text-[#667085] placeholder:text-[#98a2b3] focus:outline-none"
                      />
                      {searchText && (
                        <button
                          type="button"
                          onClick={() => setSearchText("")}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-[hsl(210_8%_68%)] hover:opacity-70"
                        >
                          <XCircle className="h-5 w-5" />
                        </button>
                      )}
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                    className="mt-10"
                  >
                    <button
                      type="button"
                      onClick={handleExploreFullCatalog}
                      className="inline-flex h-[42px] items-center gap-2 rounded-[10px] bg-[#49bcc4] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#40aeb6]"
                    >
                      Explore Full Catalog
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </motion.div>
                </div>
              </section>

              <div className="mx-auto -mt-1 max-w-[1220px] px-6 md:px-10 lg:px-12">
                <div className="h-px bg-[linear-gradient(90deg,transparent,rgba(190,210,216,0.9),transparent)]" />
              </div>

              <section
                id="featured-agents-section"
                className="px-6 pb-20 pt-6 md:px-10 md:pt-8 lg:px-12"
                style={{
                  background:
                    "radial-gradient(circle at 18% 18%, rgba(196, 236, 244, 0.34) 0%, rgba(196, 236, 244, 0.12) 18%, rgba(255, 255, 255, 0) 40%), radial-gradient(circle at 82% 20%, rgba(197, 235, 242, 0.2) 0%, rgba(197, 235, 242, 0.08) 18%, rgba(255, 255, 255, 0) 40%), radial-gradient(circle at 78% 78%, rgba(237, 209, 142, 0.18) 0%, rgba(237, 209, 142, 0.08) 20%, rgba(255, 255, 255, 0) 42%), radial-gradient(circle at 24% 82%, rgba(237, 209, 142, 0.12) 0%, rgba(237, 209, 142, 0.05) 18%, rgba(255, 255, 255, 0) 40%), linear-gradient(180deg, rgba(252, 252, 249, 0.92) 0%, rgba(251, 251, 248, 0.98) 100%)",
                }}
              >
                <div className="mx-auto max-w-[1220px]">
                  <div className="text-center">
                    <h2 className="inline-block bg-[linear-gradient(90deg,#4ebdc7_0%,#61c1bf_28%,#86b88c_48%,#99b67d_58%,#b8ae67_78%,#d29c30_100%)] bg-clip-text text-transparent md:text-[2rem]">
                      Featured Agents
                    </h2>
                    <div className="mt-7 flex flex-wrap items-center justify-center gap-10 text-[13px] text-[#3d4262]">
                      {featuredTabs.map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setFeaturedTab(tab.id)}
                          className={`relative pb-3 transition-colors ${featuredTab === tab.id ? "font-semibold text-[#232946]" : "font-normal text-[#4b5170] hover:text-[#232946]"}`}
                        >
                          {tab.id === "agents" ? "AI Agents" : tab.label}
                          {featuredTab === tab.id && <span className="absolute inset-x-0 bottom-0 mx-auto h-[2px] w-10 rounded-full bg-[linear-gradient(90deg,#53c0c8_0%,#d6aa48_100%)]" />}
                        </button>
                      ))}
                    </div>
                    {filterLabel && (
                      <div className="mt-4 inline-flex items-center gap-3 rounded-full bg-white/80 px-4 py-2 text-[12px] text-[hsl(212_10%_38%)] shadow-[0_12px_28px_rgba(217,226,230,0.2)]">
                        <span>{filterLabel}</span>
                        <button type="button" onClick={onClearFilter} className="font-semibold text-[hsl(186_54%_46%)] hover:opacity-80">
                          Clear
                        </button>
                      </div>
                    )}
                  </div>

                  {(fetchAgentLoading || fetchMcpLoading || SearcgAgentLoading) && featuredAssets.length === 0 ? (
                    <div className="mt-12 text-center text-sm text-[hsl(214_10%_50%)]">Loading featured assets...</div>
                  ) : featuredAssets.length === 0 ? (
                    <div className="mt-12 rounded-[24px] border border-[hsl(190_25%_86%)] bg-white/82 px-6 py-10 text-center text-sm text-[hsl(214_10%_48%)] shadow-[0_20px_40px_rgba(216,226,230,0.18)]">
                      No featured assets available for the selected view.
                    </div>
                  ) : (
                    <div className="mt-10 grid gap-6 lg:grid-cols-3">
                      {featuredAssets.map(({ asset, type }) => (
                        <PPLAssetPreviewCard
                          key={`${type}-${asset.asset_id}`}
                          asset={asset}
                          type={type}
                          light={light}
                          onPrimary={() => handleAssetPrimary(asset, type)}
                          onDetails={() => handleAssetDetails(asset, type)}
                        />
                      ))}
                    </div>
                  )}

                  <div className="mt-12 flex justify-center">
                    <button
                      type="button"
                      onClick={handleExploreMore}
                      className="inline-flex h-[40px] items-center gap-2 rounded-[10px] bg-black px-6 text-[14px] font-medium text-white transition-opacity hover:opacity-86"
                    >
                      Explore More
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </section>

              <section id="featured-categories-section" className="bg-[#57bcc2] px-6 py-14 md:px-10 lg:px-12">
                <div className="mx-auto max-w-[1220px] text-center text-white">
                  <h2 className="text-[2rem] font-light tracking-[-0.03em] md:text-[2.5rem]">Featured categories and industries</h2>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-[11px] text-white/85">
                    {featuredCatalogSections.map((section) => (
                      <button
                        key={section.catalogId}
                        type="button"
                        onClick={() => setCatalogSectionId(section.catalogId)}
                        className={`relative pb-2 transition-colors ${activeCatalogSection?.catalogId === section.catalogId ? "font-semibold text-white" : "font-normal text-white/78 hover:text-white"}`}
                      >
                        {section.catalogName}
                        {activeCatalogSection?.catalogId === section.catalogId && <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-white" />}
                      </button>
                    ))}
                  </div>

                  <div className="mx-auto mt-8 flex max-w-5xl flex-wrap items-center justify-center gap-3">
                    {activeCatalogSection?.catalogData.map((item) => {
                      const active = sidebarFilter.category === activeCatalogSection.catalogId && sidebarFilter.catalogDataId === item.catalogDataId;
                      const Icon = getCatalogIcon(item.icon);
                      return (
                        <button
                          key={`${activeCatalogSection.catalogId}-${item.catalogDataId}`}
                          type="button"
                          onClick={() => handleCategoryChip(item)}
                          className={`inline-flex items-center gap-2 rounded-[10px] px-4 py-[10px] text-[12px] font-medium shadow-[0_6px_16px_rgba(44,113,117,0.10)] transition-all ${active ? "bg-[hsl(206_60%_14%)] text-white" : "bg-white text-[#8f6bc0] hover:-translate-y-[1px] hover:bg-[#fbfdfe]"}`}
                        >
                          {Icon && <Icon className="h-[14px] w-[14px] shrink-0" />}
                          {item.catalogDataName}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-8">
                    <button
                      type="button"
                      onClick={() => setSidebarFilter({ category: null, value: null, catalogDataId: null })}
                      className="inline-flex h-[34px] items-center gap-2 rounded-md bg-black px-[18px] text-[10px] font-semibold text-white transition-opacity hover:opacity-86"
                    >
                      See all
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </section>

              <section
                className="px-6 py-[82px] md:px-10 lg:px-12"
                style={{
                  background:
                    "radial-gradient(circle at 17% 10%, rgba(195, 234, 241, 0.18) 0%, rgba(195, 234, 241, 0.08) 17%, rgba(255, 255, 255, 0) 39%), radial-gradient(circle at 79% 12%, rgba(231, 214, 167, 0.16) 0%, rgba(231, 214, 167, 0.07) 16%, rgba(255, 255, 255, 0) 36%), linear-gradient(180deg, #ffffff 0%, #fffdfa 100%)",
                }}
              >
                <div className="mx-auto max-w-[1220px]">
                  <div className="text-center">
                    <h2 className="inline-block bg-[linear-gradient(90deg,#4ebdc7_0%,#61c1bf_28%,#86b88c_48%,#99b67d_58%,#b8ae67_78%,#d29c30_100%)] bg-clip-text text-transparent md:text-[2rem]">Why Marketplace</h2>
                    <p className="mt-2 text-[13px] text-[#565e71]">Why leading enterprises choose Accenture&apos;s AI Agent Marketplace.</p>
                  </div>

                  <div className="mx-auto mt-10 grid max-w-[980px] gap-6 lg:grid-cols-3">
                    {whyMarketplaceCards.map((card) => (
                      <div
                        key={card.title}
                        className="rounded-[22px] bg-[linear-gradient(180deg,#74cdd2_0%,#e4bc67_100%)] p-px shadow-[0_10px_26px_rgba(218,226,231,0.14)]"
                      >
                        <div className="flex h-full min-h-[238px] flex-col rounded-[21px] bg-white px-10 pb-7 pt-6 text-center">
                          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#edf5f1] text-[#66beb8]">
                            <card.icon className="h-[19px] w-[19px]" />
                          </div>
                          <h3 className="mt-6 text-[18px] font-semibold tracking-[-0.02em] text-[#151b2f]">{card.title}</h3>
                          <p className="mt-2 text-[11px] leading-[1.45] text-[#51586a]">{card.body}</p>
                          <ul className="mx-auto mt-5 space-y-1.5 text-left text-[11px] leading-[1.55] text-[#1f2540]">
                          {card.bullets.map((bullet) => (
                            <li key={bullet} className="flex gap-2">
                              <span className="mt-[7px] h-[4px] w-[4px] rounded-full bg-[#232842]" />
                              <span>{bullet}</span>
                            </li>
                          ))}
                          </ul>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

            </main>
                  ) : (
                      <div className="px-6 pb-12 pt-8 md:px-10 lg:px-12" style={{ paddingLeft:"1rem" }}>
              <div className="mx-auto max-w-[1440px]">
                <Outlet
                  key={outletKey}
                  context={{
                    t: tokens,
                    filtered,
                    totalAgentCount,
                    agentPage,
                    agentPageSize: AGENT_PAGE_SIZE,
                    setAgentPage,
                    setRunningAgent,
                    light,
                    activeFilter: sidebarFilter,
                    setActiveFilter: setSidebarFilter,
                    activeFilters,
                    setActiveFilters,
                    onClearActiveFilters,
                    filterLabel,
                    onClearFilter,
                    catalogSections,
                    marketplaceView,
                    setMarketplaceView,
                    marketplaceVariant: isExploreRoute ? "preview" : "default",
                    searchText,
                    setSearchText,
                    searchData,
                    setFiltered,
                    SearcgAgentLoading,
                    fetchAgentLoading,
                    searchTriggered,
                    triggerSearch,
                    persona,
                  }}
                />
              </div>
            </div>
          )}

          <MarketplaceFooter />
        </div>
      </div>

      {runningAgent && <AgentChatCanvas agent={runningAgent} light={light} onClose={() => setRunningAgent(null)} />}
    </>
  );
}
