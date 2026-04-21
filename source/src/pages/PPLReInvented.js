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
  LogOut,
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
  Star,
  Sun,
  Settings2,
  Users,
  Wand2,
  Wrench,
  XCircle,
  Zap,
} from "lucide-react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import keycloak from "@/helpers/auth/keycloak";

import AgentChatCanvas from "@/components/ppl/AgentChatCanvas";
import PPLAssetPreviewCard from "@/components/ppl/PPLAssetPreviewCard";
import ReInventedSidebar from "@/components/ppl/PPLReInventedSidebar";
import AccentureMark from "@/components/ppl/AccentureMark";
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
import { fetchAgentQuery, fetchCatalogDataQuery, fetchFavoriteAgentsQuery, fetchMCPsQuery, searchCatalogQuery } from "@/helpers/GraphQL/Queries";
import { addFavoriteAssetMutation, CheckSessionId, removeFavoriteAssetMutation } from "@/helpers/GraphQL/Mutations";
import { setAllAssetsDetails, setAllMcpDetails, setCurrentLanguage, setSelectedFavorite, setSessionId, setUser } from "@/store/actions/common.action";
import { getTwoInitials } from "@/helpers/util-common";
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
  { id: "agents", labelKey: "ppl.reinventedLanding.assetTypes.agents", defaultLabel: "AI Agents" },
  { id: "mcps", labelKey: "ppl.reinventedLanding.assetTypes.mcps", defaultLabel: "MCP Servers" },
];

const featuredTabs = [
  { id: "all", labelKey: "ppl.reinventedLanding.tabs.all", defaultLabel: "All", status: "Active" },
  { id: "agents", labelKey: "ppl.reinventedLanding.tabs.agents", defaultLabel: "Agents", status: "Active" },
  { id: "mcps", labelKey: "ppl.reinventedLanding.tabs.mcps", defaultLabel: "MCPs", status: "Active" },
  { id: "skills", labelKey: "ppl.reinventedLanding.tabs.skills", defaultLabel: "Skills", status: "Upcoming" },
];

const whyMarketplaceCards = [
  {
    icon: Zap,
    titleKey: "ppl.reinventedLanding.why.cards.speed.title",
    defaultTitle: "Speed over scratch",
    bodyKey: "ppl.reinventedLanding.why.cards.speed.body",
    defaultBody: "Quickly deploy ready-made AI agents to accelerate delivery and reduce build effort.",
    bullets: [
      { key: "ppl.reinventedLanding.why.cards.speed.bullets.launch", defaultText: "Launch solutions without starting from zero" },
      { key: "ppl.reinventedLanding.why.cards.speed.bullets.cost", defaultText: "Lower development cost and effort" },
      { key: "ppl.reinventedLanding.why.cards.speed.bullets.value", defaultText: "Speed up time-to-value" },
    ],
  },
  {
    icon: Sparkles,
    titleKey: "ppl.reinventedLanding.why.cards.mix.title",
    defaultTitle: "Mix, match, scale",
    bodyKey: "ppl.reinventedLanding.why.cards.mix.body",
    defaultBody: "Flexibly combine and expand agents to meet evolving business needs at scale.",
    bullets: [
      { key: "ppl.reinventedLanding.why.cards.mix.bullets.tailor", defaultText: "Tailor solutions for different use cases" },
      { key: "ppl.reinventedLanding.why.cards.mix.bullets.reuse", defaultText: "Reuse components across teams" },
      { key: "ppl.reinventedLanding.why.cards.mix.bullets.scale", defaultText: "Scale without reengineering" },
    ],
  },
  {
    icon: Shield,
    titleKey: "ppl.reinventedLanding.why.cards.control.title",
    defaultTitle: "One place, full control",
    bodyKey: "ppl.reinventedLanding.why.cards.control.body",
    defaultBody: "Manage, govern, and monitor all agents centrally for consistency and risk control.",
    bullets: [
      { key: "ppl.reinventedLanding.why.cards.control.bullets.standards", defaultText: "Enforce standards and compliance" },
      { key: "ppl.reinventedLanding.why.cards.control.bullets.visibility", defaultText: "Gain visibility across deployments" },
      { key: "ppl.reinventedLanding.why.cards.control.bullets.ops", defaultText: "Simplify operations and oversight" },
    ],
  },
];

const footerColumns = [
  {
    titleKey: "ppl.reinventedLanding.footer.columns.customers",
    defaultTitle: "For customers",
    links: [
      { key: "ppl.reinventedLanding.footer.links.aiAgentCatalog", defaultText: "AI Agent Catalog" },
      { key: "ppl.reinventedLanding.footer.links.enterpriseSolutions", defaultText: "Enterprise Solutions" },
      { key: "ppl.reinventedLanding.footer.links.pricingPlans", defaultText: "Pricing Plans" },
      { key: "ppl.reinventedLanding.footer.links.supportCenter", defaultText: "Support Center" },
    ],
  },
  {
    titleKey: "ppl.reinventedLanding.footer.columns.partners",
    defaultTitle: "For partners",
    links: [
      { key: "ppl.reinventedLanding.footer.links.partnerProgram", defaultText: "Partner Program" },
      { key: "ppl.reinventedLanding.footer.links.apiDocumentation", defaultText: "API Documentation" },
      { key: "ppl.reinventedLanding.footer.links.integrationHub", defaultText: "Integration Hub" },
      { key: "ppl.reinventedLanding.footer.links.developerPortal", defaultText: "Developer Portal" },
    ],
  },
  {
    titleKey: "ppl.reinventedLanding.footer.columns.business",
    defaultTitle: "Business",
    links: [
      { key: "ppl.reinventedLanding.footer.links.caseStudies", defaultText: "Case Studies" },
      { key: "ppl.reinventedLanding.footer.links.industryInsights", defaultText: "Industry Insights" },
      { key: "ppl.reinventedLanding.footer.links.responsibleAi", defaultText: "Responsible AI" },
      { key: "ppl.reinventedLanding.footer.links.securityCompliance", defaultText: "Security & Compliance" },
    ],
  },
  {
    titleKey: "ppl.reinventedLanding.footer.columns.company",
    defaultTitle: "Company",
    links: [
      { key: "ppl.reinventedLanding.footer.links.aboutAccenture", defaultText: "About Accenture" },
      { key: "ppl.reinventedLanding.footer.links.careers", defaultText: "Careers" },
      { key: "ppl.reinventedLanding.footer.links.newsroom", defaultText: "Newsroom" },
      { key: "ppl.reinventedLanding.footer.links.contactUs", defaultText: "Contact Us" },
    ],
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

// function BrandMark({ light = true }) {
//   const { t: tr } = useTranslation();

//   return (
//     <svg viewBox="0 0 64 64" aria-hidden="true" className="h-[18px] w-[22px]">
//       <defs>
//         <linearGradient id="ppl-accenture-mark-top" x1="0%" y1="0%" x2="100%" y2="100%">
//           <stop offset="0%" stopColor="#c100ff" />
//           <stop offset="55%" stopColor="#a400ff" />
//           <stop offset="100%" stopColor="#8b1eff" />
//         </linearGradient>
//         <linearGradient id="ppl-accenture-mark-bottom" x1="0%" y1="0%" x2="100%" y2="100%">
//           <stop offset="0%" stopColor="#ad00ff" />
//           <stop offset="60%" stopColor="#8200d8" />
//           <stop offset="100%" stopColor="#5e0fa9" />
//         </linearGradient>
//       </defs>
//       <polygon points="8,6 8,20 56,39 56,25" fill="url(#ppl-accenture-mark-top)" />
//       <polygon points="8,58 8,44 56,25 56,39" fill="url(#ppl-accenture-mark-bottom)" />
//     </svg>
//   );
// }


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
          <div key={column.titleKey || column.defaultTitle}>
            <h4 className="text-[14px] font-medium text-[#3f718a]">{column.defaultTitle}</h4>
            <div className="mt-4 space-y-3 text-[13px] text-[#6f706d]">
              {column.links.map((link) => (
                <div key={link.key || link.defaultText}>{link.defaultText}</div>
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

function BrandMark({ sidebarOffset = 60, light }) {
  const dividerLeft = Math.max(48, Number(sidebarOffset) || 60);
  const { t: tr } = useTranslation();
  return (
    <div className="relative h-full flex-1 min-w-0">
      <span aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2">
        <AccentureMark />
      </span>

      <span aria-hidden="true" className="absolute top-1/2 h-6 w-px -translate-y-1/2 bg-[#cfd5dd]" style={{ left: `${dividerLeft}px` }} />

      <span className="absolute top-1/2 flex -translate-y-1/2 items-center gap-[14px]" style={{ left: `${dividerLeft + 14}px` }}>
        <MarketplaceRingIcon centerColor={light ? "#f4f6f7" : "hsl(183 30% 12%)"} />
        <span className={`text-[15px] font-medium uppercase tracking-[0.31em] ${light ? "text-[#2f2947]" : "text-[hsl(0_0%_94%)]"}`}>Marketplace</span>
      </span>
      {/* <span className={`text-[15px] font-medium uppercase tracking-[0.38em] ${light ? "text-[#32385d]" : "text-[hsl(174_22%_78%)]"}`}>
        {tr("ppl.sidebar.marketplace", { defaultValue: "Marketplace" })}
      </span> */}
    </div>
  );
}

function AssetPreviewCard({ asset, type, light, emphasized = false, isFavorite = false, onToggleFavorite, onPrimary, onDetails }) {
  const { t: tr } = useTranslation();
  const [hovered, setHovered] = useState(false);
  const usage = readUsage(asset?.usage);
  const title = asset?.name || asset?.title || asset?.serverName || asset?.mcpName || tr("ppl.reinventedLanding.tiles.untitled", { defaultValue: "Untitled" });
  const description = asset?.description || asset?.summary || tr("common.noDescriptionProvided", { defaultValue: "No description provided." });
  const ratingValue = Number(usage?.rating || asset?.rating || 4.8);
  const rating = Number.isFinite(ratingValue) ? ratingValue.toFixed(1) : "4.8";
  const labels = getAssetLabels(asset).slice(0, 2);
  const primaryLabel = type === "agents"
    ? tr("common.runAgent", { defaultValue: "Run Agent" })
    : tr("ppl.reinventedLanding.tiles.viewMcp", { defaultValue: "View MCP" });
  const typeLabel = type === "agents"
    ? tr("common.agent", { defaultValue: "Agent" })
    : tr("common.mcp", { defaultValue: "MCP" });
  const highlighted = emphasized || hovered;
  const shellClass = light
    ? highlighted
      ? "bg-[linear-gradient(135deg,#53c0c8_0%,#d7aa4b_100%)]"
      : "bg-[#dde6eb]"
    : highlighted
      ? "bg-[linear-gradient(135deg,rgba(83,192,200,0.92)_0%,rgba(215,170,75,0.88)_100%)]"
      : "bg-[rgba(116,153,160,0.34)]";
  const surfaceClass = light ? "bg-white" : "bg-[hsl(183_30%_12%)]";
  const typeBadgeClass = light
    ? "bg-[hsl(34_85%_94%)] text-[hsl(30_67%_52%)]"
    : "bg-[hsl(39_55%_18%)] text-[hsl(39_88%_70%)]";
  const titleClass = light ? "text-[#111827]" : "text-[hsl(0_0%_96%)]";
  const descriptionClass = light ? "text-[#4b5563]" : "text-[hsl(174_12%_66%)]";
  const labelClass = light
    ? "bg-[hsl(31_82%_94%)] text-[hsl(28_58%_52%)]"
    : "bg-[hsl(183_24%_18%)] text-[hsl(174_26%_73%)]";
  const fallbackBadgeClass = light
    ? "bg-[hsl(191_56%_94%)] text-[hsl(189_58%_39%)]"
    : "bg-[hsl(190_50%_18%)] text-[hsl(185_62%_72%)]";
  const detailButtonClass = light
    ? "border-[#53bec7] text-[#53bec7] hover:bg-[#f8fcfc]"
    : "border-[hsl(184_46%_44%)] text-[hsl(184_58%_67%)] hover:bg-[hsl(183_26%_16%)]";
  const favoriteButtonClass = light
    ? "hover:bg-[hsl(0_80%_97%)]"
    : "hover:bg-[hsl(183_26%_16%)]";
  const favoriteIconClass = isFavorite
    ? "fill-[hsl(0_72%_55%)] text-[hsl(0_72%_55%)]"
    : light
      ? "text-[hsl(220_12%_69%)]"
      : "text-[hsl(174_12%_60%)]";
  const ratingBadgeClass = light
    ? "bg-[hsl(34_85%_94%)] text-[#5a4932]"
    : "bg-[hsl(39_42%_20%)] text-[hsl(39_82%_82%)]";
  const singleLineClampStyle = {
    display: "-webkit-box",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: 1,
    overflow: "hidden",
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={[
        "h-full rounded-[20px] p-px shadow-[0_10px_28px_rgba(215,225,231,0.12)] transition-all duration-300 hover:-translate-y-[2px] hover:shadow-[0_14px_34px_rgba(210,222,229,0.18)]",
        shellClass,
      ].join(" ")}
    >
      <div className={`flex h-full flex-col rounded-[19px] px-6 pb-7 pt-6 ${surfaceClass}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className={`inline-flex rounded-full px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.12em] ${typeBadgeClass}`}>
              {typeLabel}
            </span>
            <h3 className={`mt-4 text-[15px] font-medium leading-[1.2] md:text-[17px] ${titleClass}`} title={title} style={{ ...singleLineClampStyle, width: "17rem" }}>
              {title}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleFavorite?.(asset)}
              title={isFavorite ? tr("common.removeFromFavorites", { defaultValue: "Remove from favorites" }) : tr("common.addToFavorites", { defaultValue: "Add to favorites" })}
              aria-label={isFavorite ? tr("common.removeFromFavorites", { defaultValue: "Remove from favorites" }) : tr("common.addToFavorites", { defaultValue: "Add to favorites" })}
              className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${favoriteButtonClass}`}
            >
              <Heart className={`h-[18px] w-[18px] ${favoriteIconClass}`} />
            </button>
            <div className={`inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium ${ratingBadgeClass}`}>
              <Star className="h-3.5 w-3.5 fill-[#d8a63c] text-[#d8a63c]" />
              <span>{rating}</span>
            </div>
          </div>
        </div>

        <p className={`mt-4 min-h-[58px] text-[12px] leading-[1.5] line-clamp-2 ${descriptionClass}`} title={description}>{description}</p>

        <div className="mt-5 min-h-[34px] flex flex-wrap gap-2">
          {labels.length > 0 ? labels.map((label) => (
            <span key={label} className={`inline-flex items-center rounded-full px-2.5 py-1 text-[9px] font-medium leading-none ${labelClass}`}>
              {label}
            </span>
          )) : (
            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[9px] font-medium leading-none ${fallbackBadgeClass}`}>
              {light
                ? tr("ppl.reinventedLanding.tiles.featured", { defaultValue: "Featured" })
                : tr("ppl.reinventedLanding.tiles.catalog", { defaultValue: "Catalog" })}
            </span>
          )}
        </div>

        <div className="mt-auto flex items-center gap-3 pt-8">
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
            className={`inline-flex h-[32px] min-w-[88px] items-center justify-center rounded-[6px] border px-4 text-[11px] font-medium transition-colors ${detailButtonClass}`}
          >
            {tr("common.details", { defaultValue: "Details" })}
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
  const selectedFavorite = useSelector((state) => state?.commonReducer?.selectedFavorite ?? []);
  const { enterpriseId, username, roles = [] } = useSelector((state) => state?.UserReducer || {});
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
  const [addFavoriteAsset] = useMutation(addFavoriteAssetMutation);
  const [removeFavoriteAsset] = useMutation(removeFavoriteAssetMutation);
  const tokens = p(theme);
  const themeAccent = accent(theme);
  const { t: tr, i18n } = useTranslation();
  const currentLanguage = normalizeLanguage(i18n.resolvedLanguage || i18n.language) || "en";
  const nameInitials = username ? getTwoInitials(username) : "";
  const fullName = username ? String(username).trim() : tr("ppl.hero.userFallback", { defaultValue: "there" });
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
  const registerAssetPath = useMemo(() => {
    const normalizedPath = location.pathname.replace(/\/+$/, "");
    if (normalizedPath.includes("/marketplace")) {
      return normalizedPath.replace(/\/marketplace(?:\/explore)?$/, "/register/asset");
    }
    return `${normalizedPath}/register/asset`;
  }, [location.pathname]);
  const exploreMarketplacePath = useMemo(() => {
    const normalizedPath = location.pathname.replace(/\/+$/, "");
    if (/\/marketplace(?:\/explore)?$/.test(normalizedPath)) {
      return normalizedPath.replace(/\/marketplace(?:\/explore)?$/, "/marketplace/explore");
    }
    return `${normalizedPath}/marketplace/explore`;
  }, [location.pathname]);
  const landingTheme = light
    ? {
        header: "border-b border-[rgba(232,238,240,0.7)] bg-white/72",
        topControlHover: "hover:bg-white/75 hover:text-[hsl(183_43%_18%)]",
        bellButton: "text-[hsl(192_26%_33%)] hover:bg-white/75",
        heroSelectShell: "bg-[linear-gradient(90deg,#53c0c8_0%,#d5a84d_100%)]",
        heroSelectButton: "bg-white/95 text-[hsl(183_43%_18%)] shadow-[0_8px_22px_rgba(214,227,232,0.18)]",
        heroSearchShell: "border-[#d9e3e8] bg-white/94 shadow-[0_8px_22px_rgba(214,227,232,0.18)]",
        heroSearchIcon: "text-[hsl(210_10%_68%)]",
        heroSearchInput: "text-[#667085] placeholder:text-[#98a2b3]",
        heroSearchClear: "text-[hsl(210_8%_68%)]",
        heroCta: "bg-[#49bcc4] hover:bg-[#40aeb6] text-white",
        divider: "bg-[linear-gradient(90deg,transparent,rgba(190,210,216,0.9),transparent)]",
        featuredSectionStyle: {
          background:
            "radial-gradient(circle at 18% 18%, rgba(196, 236, 244, 0.34) 0%, rgba(196, 236, 244, 0.12) 18%, rgba(255, 255, 255, 0) 40%), radial-gradient(circle at 82% 20%, rgba(197, 235, 242, 0.2) 0%, rgba(197, 235, 242, 0.08) 18%, rgba(255, 255, 255, 0) 40%), radial-gradient(circle at 78% 78%, rgba(237, 209, 142, 0.18) 0%, rgba(237, 209, 142, 0.08) 20%, rgba(255, 255, 255, 0) 42%), radial-gradient(circle at 24% 82%, rgba(237, 209, 142, 0.12) 0%, rgba(237, 209, 142, 0.05) 18%, rgba(255, 255, 255, 0) 40%), linear-gradient(180deg, rgba(252, 252, 249, 0.92) 0%, rgba(251, 251, 248, 0.98) 100%)",
        },
        tabsText: "text-[#3d4262]",
        tabActive: "font-medium text-[#232946]",
        tabInactive: "font-normal text-[#4b5170] hover:text-[#232946]",
        filterPill: "bg-white/80 text-[hsl(212_10%_38%)] shadow-[0_12px_28px_rgba(217,226,230,0.2)]",
        loadingText: "text-[hsl(214_10%_50%)]",
        emptyState: "border-[hsl(190_25%_86%)] bg-white/82 text-[hsl(214_10%_48%)] shadow-[0_20px_40px_rgba(216,226,230,0.18)]",
        exploreMore: "bg-black text-white hover:opacity-86",
        categoriesSection: "bg-[#57bcc2]",
        categoryChipActive: "bg-[hsl(206_60%_14%)] text-white",
        categoryChipInactive: "bg-white text-[#8f6bc0] hover:-translate-y-[1px] hover:bg-[#fbfdfe]",
        categorySeeAll: "bg-black text-white hover:opacity-86",
        whySectionStyle: {
          background:
            "radial-gradient(circle at 17% 10%, rgba(195, 234, 241, 0.18) 0%, rgba(195, 234, 241, 0.08) 17%, rgba(255, 255, 255, 0) 39%), radial-gradient(circle at 79% 12%, rgba(231, 214, 167, 0.16) 0%, rgba(231, 214, 167, 0.07) 16%, rgba(255, 255, 255, 0) 36%), linear-gradient(180deg, #ffffff 0%, #fffdfa 100%)",
        },
        whySubtext: "text-[#565e71]",
        whyCardShell: "bg-[linear-gradient(180deg,#74cdd2_0%,#e4bc67_100%)] shadow-[0_10px_26px_rgba(218,226,231,0.14)]",
        whyCardSurface: "bg-white",
        whyCardIcon: "bg-[#edf5f1] text-[#66beb8]",
        whyCardTitle: "text-[#151b2f]",
        whyCardBody: "text-[#51586a]",
        whyCardBullet: "text-[#1f2540]",
        whyCardBulletDot: "bg-[#232842]",
        footer: "bg-[#f5f5f2]",
        footerBorder: "border-t border-[rgba(210,220,224,0.92)]",
        footerBody: "text-[#6c726f]",
        footerHeading: "text-[#3f718a]",
        footerLink: "text-[#6f706d]",
      }
    : {
        header: "border-b border-[hsl(183_30%_18%)] bg-[hsl(183_35%_10%/0.92)]",
        topControlHover: "hover:bg-[hsl(183_30%_16%)] hover:text-white",
        bellButton: "text-[hsl(174_12%_60%)] hover:bg-[hsl(183_30%_16%)]",
        heroSelectShell: "bg-[linear-gradient(90deg,rgba(83,192,200,0.95)_0%,rgba(213,168,77,0.9)_100%)]",
        heroSelectButton: "bg-[hsl(183_30%_12%)] text-[hsl(0_0%_96%)] shadow-[0_10px_28px_rgba(5,18,20,0.34)]",
        heroSearchShell: "border-[hsl(183_30%_22%)] bg-[hsl(183_31%_10%/0.94)] shadow-[0_12px_32px_rgba(4,15,17,0.38)]",
        heroSearchIcon: "text-[hsl(174_12%_60%)]",
        heroSearchInput: "text-[hsl(0_0%_96%)] placeholder:text-[hsl(174_12%_46%)]",
        heroSearchClear: "text-[hsl(174_10%_62%)]",
        heroCta: "bg-[hsl(187_54%_50%)] hover:bg-[hsl(187_54%_44%)] text-[hsl(183_43%_8%)]",
        divider: "bg-[linear-gradient(90deg,transparent,rgba(70,111,117,0.9),transparent)]",
        featuredSectionStyle: {
          background:
            "radial-gradient(circle at 18% 18%, rgba(55, 122, 131, 0.28) 0%, rgba(55, 122, 131, 0.12) 18%, rgba(7, 19, 22, 0) 42%), radial-gradient(circle at 82% 20%, rgba(196, 156, 78, 0.14) 0%, rgba(196, 156, 78, 0.05) 18%, rgba(7, 19, 22, 0) 40%), radial-gradient(circle at 78% 78%, rgba(66, 112, 118, 0.18) 0%, rgba(66, 112, 118, 0.06) 20%, rgba(7, 19, 22, 0) 44%), linear-gradient(180deg, rgba(8, 22, 24, 0.96) 0%, rgba(11, 27, 30, 0.98) 100%)",
        },
        tabsText: "text-[hsl(174_12%_66%)]",
        tabActive: "font-medium text-[hsl(0_0%_96%)]",
        tabInactive: "font-normal text-[hsl(174_12%_60%)] hover:text-[hsl(0_0%_96%)]",
        filterPill: "bg-[hsl(183_28%_14%/0.92)] text-[hsl(174_12%_74%)] shadow-[0_14px_32px_rgba(4,16,18,0.34)]",
        loadingText: "text-[hsl(174_12%_60%)]",
        emptyState: "border-[hsl(183_28%_20%)] bg-[hsl(183_30%_12%)] text-[hsl(174_12%_68%)] shadow-[0_20px_40px_rgba(4,16,18,0.28)]",
        exploreMore: "bg-[hsl(183_30%_16%)] text-[hsl(0_0%_96%)] hover:bg-[hsl(183_30%_20%)]",
        categoriesSection: "bg-[linear-gradient(135deg,hsl(187_48%_34%)_0%,hsl(174_28%_28%)_55%,hsl(42_45%_39%)_100%)]",
        categoryChipActive: "bg-[hsl(183_43%_10%)] text-white",
        categoryChipInactive: "bg-[hsl(183_30%_12%)] text-[hsl(174_18%_80%)] hover:-translate-y-[1px] hover:bg-[hsl(183_30%_16%)]",
        categorySeeAll: "bg-[hsl(183_43%_10%)] text-white hover:bg-[hsl(183_43%_14%)]",
        whySectionStyle: {
          background:
            "radial-gradient(circle at 17% 10%, rgba(64, 125, 133, 0.22) 0%, rgba(64, 125, 133, 0.08) 18%, rgba(8, 22, 24, 0) 40%), radial-gradient(circle at 79% 12%, rgba(192, 157, 84, 0.15) 0%, rgba(192, 157, 84, 0.06) 17%, rgba(8, 22, 24, 0) 38%), linear-gradient(180deg, rgba(9, 22, 25, 1) 0%, rgba(13, 28, 31, 1) 100%)",
        },
        whySubtext: "text-[hsl(174_12%_64%)]",
        whyCardShell: "bg-[linear-gradient(180deg,rgba(116,205,210,0.72)_0%,rgba(228,188,103,0.66)_100%)] shadow-[0_14px_28px_rgba(4,16,18,0.34)]",
        whyCardSurface: "bg-[hsl(183_30%_12%)]",
        whyCardIcon: "bg-[hsl(183_24%_18%)] text-[hsl(174_40%_65%)]",
        whyCardTitle: "text-[hsl(0_0%_96%)]",
        whyCardBody: "text-[hsl(174_12%_68%)]",
        whyCardBullet: "text-[hsl(174_12%_78%)]",
        whyCardBulletDot: "bg-[hsl(174_34%_62%)]",
        footer: "bg-[hsl(183_33%_9%)]",
        footerBorder: "border-t border-[hsl(183_26%_18%)] shadow-[inset_0_1px_0_rgba(114,166,171,0.12)]",
        footerBody: "text-[hsl(174_10%_62%)]",
        footerHeading: "text-[hsl(184_34%_66%)]",
        footerLink: "text-[hsl(174_10%_68%)]",
      };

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
  const activeSearchQuery = searchTriggered && searchText.trim() ? searchText.trim() : "";
  const isSearchLoading = Boolean(activeSearchQuery) && SearcgAgentLoading;
  const isSearchEmpty = Boolean(activeSearchQuery)
    && searchTriggered
    && !SearcgAgentLoading
    && searchCatalogData?.catalogSearch?.statusCode === 0
    && searchIds.length === 0;
  const isAgentResultsLoading = !isSearchLoading && fetchAgentLoading && featuredTab !== "mcps";
  const onClearFilter = () => setSidebarFilter({ category: null, value: null, catalogDataId: null });
  const onClearActiveFilters = () => setActiveFilters([]);

  // useEffect(() => {
  //   if (fetchFavoriteAgentsData?.fetchFavoriteAgents?.statusCode === 200) {
  //     dispatch(setSelectedFavorite(fetchFavoriteAgentsData?.fetchFavoriteAgents?.data?.favoriteAssets ?? []));
  //   }
  // }, [dispatch, fetchFavoriteAgentsData]);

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

  const handleToggleFavorite = async (asset) => {
    if (!enterpriseId || !asset?.asset_id) return;

    const isFavorite = selectedFavorite.some((item) => item?.asset_id === asset.asset_id);

    try {
      if (isFavorite) {
        const response = await removeFavoriteAsset({
          variables: { assetId: asset.asset_id, enterpriseId },
        });

        if (response?.data?.removeFavoriteAsset?.statusCode === 200) {
          await refetchFavoriteAgents();
        }
        return;
      }

      const response = await addFavoriteAsset({
        variables: { assetId: asset.asset_id, enterpriseId },
      });

      if (response?.data?.addFavoriteAsset?.statusCode === 200) {
        await refetchFavoriteAgents();
      }
    } catch (error) {
      console.error("Favorite update error", error);
    }
  };

  useEffect(() => {
    dispatch(setCurrentLanguage(selectedLanguage));
  }, [dispatch, selectedLanguage]);

  useEffect(() => {
    if (isConsumerPersona) {
      setFiltered([]);
      return;
    }

    if (fetchAgentData?.fetchAgents?.statusCode === 200) {
      const pageAgents = normalizeAgentsData(fetchAgentData?.fetchAgents?.data);
      setFiltered(pageAgents);
      return;
    }

    setFiltered([]);
  }, [dispatch, fetchAgentData, isConsumerPersona, persona]);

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

  const handleExploreMarketplace = () => {
    navigate(exploreMarketplacePath);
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

  const handleRunAgent = async (asset) => {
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
          setRunningAgent(asset)

        }
      }
    } catch (error) {
      console.error("Session error", error);
    }
  };

  const handleAssetPrimary = async (asset, type) => {
    if (type === "agents") {
      await handleRunAgent(asset);
      return;
    }
    handleAssetDetails(asset, type);
  };

  const handleLogout = () => {
    dispatch(setUser(null));

    // Trigger SSO logout via Keycloak
    keycloak?.logout?.({
      redirectUri: `${window.location.origin}${window.location.pathname}#/ppl-reinv/login?expired=true`,
      idpHint: process.env.KEYCLOAK_IP_ALIAS,
    });
  };

  return (
    <>
      <div data-ppl-theme={theme} className={`relative isolate flex h-screen overflow-hidden ${tokens.pageBg} font-sans transition-colors duration-300`}>
              <header className={`fixed inset-x-0 top-0 z-50 backdrop-blur-md ${landingTheme.header}`}>
                  <div className="flex h-[54px] items-center justify-between  lg:px-8" style={{ paddingLeft:0 }}>
            <BrandMark sidebarOffset={sidebarCollapsed ? 60 : 210} light={light} />

            <div className="ml-auto flex items-center gap-1.5">
              <button
                type="button"
                title={tr("common.search", { defaultValue: "Search" })}
                className={`flex h-8 w-8 items-center justify-center rounded-lg ${tokens.textSecondary} transition-colors ${landingTheme.topControlHover}`}
              >
                <Search className="h-[16px] w-[16px]" />
              </button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className={`flex h-8 w-8 items-center justify-center rounded-lg ${tokens.textSecondary} transition-colors ${landingTheme.topControlHover}`}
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
                    className={`flex h-8 items-center gap-1.5 rounded-lg px-2.5 ${tokens.textSecondary} transition-colors ${landingTheme.topControlHover}`}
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
                className={`relative flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${landingTheme.bellButton}`}
                style={{ pointerEvents: "none" }}
                title="Coming soon!"
                type="button"
              >
                <Bell className="h-[18px] w-[18px]" />
              </button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className={`h-8 w-8 rounded-full ${themeAccent.solidBg} flex items-center justify-center text-xs font-semibold text-white ml-1 cursor-pointer transition-all hover:scale-[1.02] ${themeAccent.solidShadow}`}
                    title={fullName}
                    aria-label={fullName}
                    type="button"
                  >
                    {nameInitials}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 rounded-2xl">
                  <DropdownMenuLabel className="text-xs">{tr("ppl.persona.label", { defaultValue: "Persona" })}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {([
                    { id: "consumer", labelKey: "ppl.persona.consumer", defaultLabel: "Consumer", icon: Globe, route: "/ppl-reinv-consumer" },
                    { id: "employee", labelKey: "ppl.persona.employee", defaultLabel: "Employee", icon: Users, route: "/ppl-reinv" },
                    { id: "engineering", labelKey: "ppl.persona.engineering", defaultLabel: "Engineering", icon: HardHat, route: "/ppl-reinv-engineering" },
                    { id: "orgadmin", labelKey: "ppl.persona.orgadmin", defaultLabel: "Org Admin", icon: Shield, route: "/ppl-reinv-orgadmin" },
                  ]).filter((personaOption) => {
                    if (roles.includes("admin")) return true;
                    if (roles.includes("contributor")) return personaOption.id === "employee" || personaOption.id === "engineering";
                    if (roles.includes("user")) return personaOption.id === "employee";
                    return personaOption.id === "employee";
                  }).map((personaOption) => (
                    <DropdownMenuItem
                      key={personaOption.id}
                      onClick={() => navigate(personaOption.route)}
                      className={`cursor-pointer data-[highlighted]:bg-[hsl(174_33%_49%)] data-[highlighted]:text-white data-[highlighted]:[&_[data-persona-check]]:text-white focus:bg-[hsl(174_33%_49%)] focus:text-white ${persona === personaOption.id ? "font-semibold" : ""}`}
                    >
                      <personaOption.icon className="mr-2 h-4 w-4" />
                      <span
                        className="truncate whitespace-nowrap overflow-hidden"
                        title={tr(personaOption.labelKey, { defaultValue: personaOption.defaultLabel })}
                      >
                        {tr(personaOption.labelKey, { defaultValue: personaOption.defaultLabel })}
                      </span>
                      {persona === personaOption.id && <CheckCircle2 data-persona-check className="ml-auto h-3.5 w-3.5 text-[hsl(174_33%_49%)]" />}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleLogout}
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

        <ReInventedSidebar persona={persona} collapsed={sidebarCollapsed} setCollapsed={setSidebarCollapsed} />

        <div ref={mainScrollRef} className={`ppl-scrollbar relative min-h-0 flex-1 overflow-auto pt-[54px] transition-all duration-300 ${sidebarCollapsed ? "ml-[60px]" : "ml-[210px]"}`}>
          {showMarketplaceLanding && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
              {light ? (
                <>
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
                </>
              ) : (
                <>
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(10,26,29,0.98)_0%,rgba(9,23,26,0.97)_24%,rgba(10,27,30,0.94)_52%,rgba(16,36,40,0.92)_73%,rgba(8,22,24,1)_100%)]" />
                  <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(52,114,121,0.28)_0%,rgba(52,114,121,0.08)_18%,rgba(255,255,255,0)_34%,rgba(255,255,255,0)_60%,rgba(196,156,78,0.12)_76%,rgba(72,124,130,0.18)_100%)]" />
                  <div className="absolute left-[-12%] top-[3.5rem] h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(72,146,156,0.26)_0%,rgba(72,146,156,0.12)_34%,transparent_70%)]" />
                  <div className="absolute left-[16%] top-[17rem] h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(53,105,114,0.24)_0%,rgba(53,105,114,0.08)_38%,transparent_72%)]" />
                  <div className="absolute right-[-10%] top-[5.5rem] h-[30rem] w-[30rem] rounded-full bg-[radial-gradient(circle,rgba(54,111,119,0.22)_0%,rgba(54,111,119,0.06)_38%,transparent_74%)]" />
                  <div className="absolute right-[-6%] top-[17rem] h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle,rgba(204,168,92,0.18)_0%,rgba(204,168,92,0.05)_40%,transparent_76%)]" />
                  <div className="absolute left-[3.4%] top-[38.8%] h-[74px] w-[74px] rounded-full border-[5px] border-[rgba(95,177,184,0.34)] bg-transparent shadow-[0_0_14px_rgba(67,140,148,0.34),0_0_34px_rgba(12,34,37,0.45)]" />
                  <div className="absolute left-[9.25%] top-[32.9%] h-[20px] w-[20px] rounded-full border-[3px] border-[rgba(95,177,184,0.30)] bg-transparent shadow-[0_0_10px_rgba(67,140,148,0.28),0_0_20px_rgba(12,34,37,0.28)]" />
                  <div className="absolute right-[4.2%] top-[41.6%] h-[78px] w-[78px] rounded-full border-[5px] border-[rgba(208,173,97,0.26)] bg-transparent shadow-[0_0_14px_rgba(204,168,92,0.18),0_0_34px_rgba(12,34,37,0.38)]" />
                  <div className="absolute right-[9.25%] top-[36.6%] h-[22px] w-[22px] rounded-full border-[3px] border-[rgba(208,173,97,0.24)] bg-transparent shadow-[0_0_10px_rgba(204,168,92,0.18),0_0_20px_rgba(12,34,37,0.24)]" />
                  <div className="absolute right-[14.2%] top-[33.6%] h-[10px] w-[10px] rounded-full border-[2px] border-[rgba(95,177,184,0.30)] bg-transparent shadow-[0_0_8px_rgba(67,140,148,0.22),0_0_14px_rgba(12,34,37,0.22)]" />
                </>
              )}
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
                      {tr("ppl.reinventedLanding.hero.titleLine1", { defaultValue: "Discover enterprise-ready" })}
                    </span><br />
                    <span className="inline-block bg-[linear-gradient(90deg,#4ebdc7_0%,#61c1bf_28%,#86b88c_48%,#99b67d_58%,#b8ae67_78%,#d29c30_100%)] bg-clip-text text-transparent">
                      {tr("ppl.reinventedLanding.hero.titleLine2", { defaultValue: "Agents, Solutions, MCP's and more" })}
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
                        <div className={`rounded-[12px] p-px md:w-[210px] ${landingTheme.heroSelectShell}`}>
                          <button
                            type="button"
                            className={`inline-flex h-[60px] w-full items-center justify-between rounded-[11px] px-6 text-[16px] font-medium ${landingTheme.heroSelectButton}`}
                          >
                            <span className="bg-[linear-gradient(90deg,#5dbfc7_0%,#7fc09f_58%,#c6aa56_100%)] bg-clip-text text-transparent">
                              {tr(assetTypeOptions.find((option) => option.id === assetType)?.labelKey || "ppl.reinventedLanding.assetTypes.agents", {
                                defaultValue: assetTypeOptions.find((option) => option.id === assetType)?.defaultLabel || "AI Agents",
                              })}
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
                            className={`cursor-pointer ${assetType === option.id ? "font-medium" : "font-normal"}`}
                          >
                            {tr(option.labelKey, { defaultValue: option.defaultLabel })}
                            {assetType === option.id && <CheckCircle2 className="ml-auto h-4 w-4" style={{ color: themeAccent.color }} />}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>

                    <div className={`relative flex-1 overflow-hidden rounded-[12px] border ${landingTheme.heroSearchShell}`}>
                      <Search className={`absolute left-6 top-1/2 h-6 w-6 -translate-y-1/2 ${landingTheme.heroSearchIcon}`} />
                      <input
                        type="text"
                        placeholder={tr("common.search", { defaultValue: "Search" })}
                        value={searchText}
                        onChange={(event) => setSearchText(event.target.value)}
                        onKeyDown={handleHeroSearch}
                        className={`h-[60px] w-full bg-transparent pl-[58px] pr-14 text-[16px] focus:outline-none ${landingTheme.heroSearchInput}`}
                      />
                      {searchText && (
                        <button
                          type="button"
                          onClick={() => setSearchText("")}
                          className={`absolute right-4 top-1/2 -translate-y-1/2 hover:opacity-70 ${landingTheme.heroSearchClear}`}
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
                      onClick={handleExploreMarketplace}
                      className={`inline-flex h-[42px] items-center gap-2 rounded-[10px] px-6 text-[14px] font-medium transition-colors ${landingTheme.heroCta}`}
                    >
                      {tr("ppl.reinventedLanding.hero.exploreFullCatalog", { defaultValue: "Explore Full Catalog" })}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </motion.div>
                </div>
              </section>

              <div className="mx-auto -mt-1 max-w-[1220px] px-6 md:px-10 lg:px-12">
                <div className={`h-px ${landingTheme.divider}`} />
              </div>

              <section
                id="featured-agents-section"
                className="px-6 pb-20 pt-6 md:px-10 md:pt-8 lg:px-12"
                style={landingTheme.featuredSectionStyle}
              >
                <div className="mx-auto max-w-[1220px]">
                  <div className="text-center">
                    <h2 className="inline-block bg-[linear-gradient(90deg,#4ebdc7_0%,#61c1bf_28%,#86b88c_48%,#99b67d_58%,#b8ae67_78%,#d29c30_100%)] bg-clip-text text-transparent md:text-[2rem]">
                      {tr("ppl.reinventedLanding.sections.featuredAgents", { defaultValue: "Featured Agents" })}
                    </h2>
                    <div className={`mt-7 flex flex-wrap items-center justify-center gap-10 text-[13px] ${landingTheme.tabsText}`}>
                      {featuredTabs.map((tab) => {
                        const isUpcoming = tab.status === "Upcoming";
                        const isActiveTab = featuredTab === tab.id && !isUpcoming;

                        return (
                          <button
                            key={tab.id}
                            type="button"
                            disabled={isUpcoming}
                            onClick={() => {
                              if (!isUpcoming) setFeaturedTab(tab.id);
                            }}
                            className={[
                              "relative pb-3 transition-colors",
                              isActiveTab ? landingTheme.tabActive : landingTheme.tabInactive,
                              isUpcoming ? "cursor-not-allowed opacity-45" : "",
                            ].join(" ")}
                            title={tab.status}
                          >
                            {tr(tab.id === "agents" ? "ppl.reinventedLanding.assetTypes.agents" : tab.labelKey, {
                              defaultValue: tab.id === "agents" ? "AI Agents" : tab.defaultLabel,
                            })}
                            {isActiveTab && <span className="absolute inset-x-0 bottom-0 mx-auto h-[2px] w-10 rounded-full bg-[linear-gradient(90deg,#53c0c8_0%,#d6aa48_100%)]" />}
                          </button>
                        );
                      })}
                    </div>
                    {filterLabel && (
                      <div className={`mt-4 inline-flex items-center gap-3 rounded-full px-4 py-2 text-[12px] ${landingTheme.filterPill}`}>
                        <span>{filterLabel}</span>
                        <button type="button" onClick={onClearFilter} className="font-medium text-[hsl(186_54%_46%)] hover:opacity-80">
                          {tr("common.clear", { defaultValue: "Clear" })}
                        </button>
                      </div>
                    )}
                  </div>

                  {activeSearchQuery && (
                    <div className="mt-10 text-left">
                      <div className={`text-[1.1rem] font-medium ${light ? "text-[#20353a]" : "text-[hsl(0_0%_96%)]"}`}>
                        {tr("ppl.marketplace.title.search", { defaultValue: "Search: {{query}}", query: activeSearchQuery })}
                      </div>
                      {isSearchLoading && (
                        <p className={`mt-1 text-sm ${landingTheme.loadingText}`}>
                          {tr("common.searching", { defaultValue: "Searching..." })}
                        </p>
                      )}
                    </div>
                  )}

                  {isSearchLoading ? null : isSearchEmpty ? (
                    <div className={`mt-12 rounded-[24px] border px-6 py-10 text-center text-sm ${landingTheme.emptyState}`}>
                      {tr("ppl.reinventedLanding.sections.noAgentsFoundForQuery", { defaultValue: 'No agents found for "{{query}}"', query: activeSearchQuery })}
                    </div>
                  ) : isAgentResultsLoading ? (
                    <div className={`mt-12 text-center text-sm ${landingTheme.loadingText}`}>
                      {tr("common.loading", { defaultValue: "Loading..." })}
                    </div>
                  ) : (fetchMcpLoading || SearcgAgentLoading) && featuredAssets.length === 0 ? (
                    <div className={`mt-12 text-center text-sm ${landingTheme.loadingText}`}>{tr("ppl.reinventedLanding.sections.loadingFeaturedAssets", { defaultValue: "Loading featured assets..." })}</div>
                  ) : featuredAssets.length === 0 ? (
                    <div className={`mt-12 rounded-[24px] border px-6 py-10 text-center text-sm ${landingTheme.emptyState}`}>
                      {tr("ppl.reinventedLanding.sections.noFeaturedAssets", { defaultValue: "No featured assets available for the selected view." })}
                    </div>
                  ) : (
                    <div className="mt-10 grid gap-6 lg:grid-cols-3">
                      {featuredAssets.map(({ asset, type }) => (
                        <PPLAssetPreviewCard
                          key={`${type}-${asset.asset_id}`}
                          asset={asset}
                          type={type}
                          light={light}
                          isFavorite={selectedFavorite.some((item) => item?.asset_id === asset.asset_id)}
                          onToggleFavorite={handleToggleFavorite}
                          onPrimary={() => handleAssetPrimary(asset, type)}
                          onDetails={() => handleAssetDetails(asset, type)}
                        />
                      ))}
                    </div>
                  )}

                  <div className="mt-12 flex justify-center">
                    <button
                      type="button"
                      onClick={handleExploreMarketplace}
                      className="inline-flex h-[40px] items-center gap-2 rounded-[10px] bg-black px-6 text-[14px] font-medium text-white transition-opacity hover:opacity-86"
                    >
                      {tr("ppl.reinventedLanding.buttons.exploreMore", { defaultValue: "Explore More" })}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </section>

              <section id="featured-categories-section" className={`px-6 py-14 md:px-10 lg:px-12 ${landingTheme.categoriesSection}`}>
                <div className="mx-auto max-w-[1220px] text-center text-white">
                  <h2 className="text-[2rem] font-light tracking-[-0.03em] md:text-[2.5rem]">{tr("ppl.reinventedLanding.sections.featuredCategoriesIndustries", { defaultValue: "Featured categories and industries" })}</h2>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-[11px] text-white/85">
                    {featuredCatalogSections.map((section) => (
                      <button
                        key={section.catalogId}
                        type="button"
                        onClick={() => setCatalogSectionId(section.catalogId)}
                        className={`relative pb-2 transition-colors ${activeCatalogSection?.catalogId === section.catalogId ? "font-medium text-white" : "font-normal text-white/78 hover:text-white"}`}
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
                          className={`inline-flex items-center gap-2 rounded-[10px] px-4 py-[10px] text-[12px] font-medium shadow-[0_6px_16px_rgba(44,113,117,0.10)] transition-all ${active ? landingTheme.categoryChipActive : landingTheme.categoryChipInactive}`}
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
                      onClick={handleExploreMarketplace}
                      className={`inline-flex h-[34px] items-center gap-2 rounded-md px-[18px] text-[10px] font-medium transition-opacity ${landingTheme.categorySeeAll}`}
                    >
                      {tr("ppl.reinventedLanding.buttons.seeAll", { defaultValue: "See all" })}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </section>

              <section
                className="px-6 py-[82px] md:px-10 lg:px-12"
                style={landingTheme.whySectionStyle}
              >
                <div className="mx-auto max-w-[1220px]">
                  <div className="text-center">
                    <h2 className="inline-block bg-[linear-gradient(90deg,#4ebdc7_0%,#61c1bf_28%,#86b88c_48%,#99b67d_58%,#b8ae67_78%,#d29c30_100%)] bg-clip-text text-transparent md:text-[2rem]">
                      {tr("ppl.reinventedLanding.register.title", { defaultValue: "Want to register Agents & MCPs" })}
                    </h2>
                    <p className={`mt-2 text-[13px] ${landingTheme.whySubtext}`}>
                      {tr("ppl.reinventedLanding.register.subtitle", { defaultValue: "The Marketplace enables onboarding of agents through multiple registration models while ensuring alignment with industry standards for agent orchestration" })}
                    </p>
                  </div>

                  <div className="mt-8 flex justify-center">
                    <div title={persona !== "engineering" ? tr("common.noPermission", { defaultValue: "The current user role does not have the required permissions to perform this action." }) : ""}>
                      <button
                        type="button"
                        onClick={() => navigate(registerAssetPath)}
                        className={[
                          "group flex w-full max-w-[22rem] items-center gap-3 rounded-[18px] border px-4 py-3 text-left shadow-[0_10px_28px_rgba(15,23,42,0.08)] transition-all duration-200 hover:-translate-y-[1px]",
                          light
                            ? "border-[rgba(221,229,233,0.95)] bg-white hover:border-[rgba(188,218,208,0.95)] hover:shadow-[0_16px_36px_rgba(162,185,176,0.18)]"
                            : "border-[hsl(183_25%_20%)] bg-[hsl(183_29%_13%)] hover:border-[hsl(174_28%_36%)] hover:shadow-[0_16px_36px_rgba(4,16,18,0.35)]",
                        ].join(" ")}
                        style={{pointerEvents: persona !== "engineering" ? "none" : "default"}}
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[linear-gradient(135deg,#7bbd67_0%,#69a95c_100%)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]">
                          <Sparkles className="h-[18px] w-[18px]" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={`block text-[14px] font-medium ${light ? "text-[#1f2937]" : "text-[hsl(0_0%_96%)]"}`}>
                            {tr("ppl.reinventedLanding.register.buttonTitle", { defaultValue: "Register an agent" })}
                          </span>
                          <span className={`mt-1 block text-[12px] leading-[1.45] ${light ? "text-[#4b5563]" : "text-[hsl(174_12%_68%)]"}`}>
                            {tr("ppl.reinventedLanding.register.buttonBody", { defaultValue: "Add custom knowledge, workflows, and skills to the marketplace" })}
                          </span>
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              <div className="mx-auto -mt-1 max-w-[1220px] px-6 md:px-10 lg:px-12">
                <div className={`h-px ${landingTheme.divider}`} />
              </div>

              <section
                className="px-6 py-[82px] md:px-10 lg:px-12"
                style={landingTheme.whySectionStyle}
              >
                <div className="mx-auto max-w-[1220px]">
                  <div className="text-center">
                    <h2 className="inline-block bg-[linear-gradient(90deg,#4ebdc7_0%,#61c1bf_28%,#86b88c_48%,#99b67d_58%,#b8ae67_78%,#d29c30_100%)] bg-clip-text text-transparent md:text-[2rem]">{tr("ppl.reinventedLanding.why.title", { defaultValue: "Why Marketplace" })}</h2>
                    <p className={`mt-2 text-[13px] ${landingTheme.whySubtext}`}>{tr("ppl.reinventedLanding.why.subtitle", { defaultValue: "Why leading enterprises choose Accenture's AI Agent Marketplace." })}</p>
                  </div>

                  <div className="mx-auto mt-10 grid max-w-[980px] gap-6 lg:grid-cols-3">
                    {whyMarketplaceCards.map((card) => (
                      <div
                        key={card.titleKey}
                        className={`rounded-[22px] p-px ${landingTheme.whyCardShell}`}
                      >
                        <div className={`flex h-full min-h-[238px] flex-col rounded-[21px] px-10 pb-7 pt-6 text-center ${landingTheme.whyCardSurface}`}>
                          <div className={`mx-auto flex h-11 w-11 items-center justify-center rounded-full ${landingTheme.whyCardIcon}`}>
                            <card.icon className="h-[19px] w-[19px]" />
                          </div>
                          <h3 className={`mt-6 text-[18px] font-medium tracking-[-0.02em] ${landingTheme.whyCardTitle}`}>{tr(card.titleKey, { defaultValue: card.defaultTitle })}</h3>
                          <p className={`mt-2 text-[11px] leading-[1.45] ${landingTheme.whyCardBody}`}>{tr(card.bodyKey, { defaultValue: card.defaultBody })}</p>
                          <ul className={`mx-auto mt-5 space-y-1.5 text-left text-[11px] leading-[1.55] ${landingTheme.whyCardBullet}`}>
                          {card.bullets.map((bullet) => (
                            <li key={bullet.key} className="flex gap-2">
                              <span className={`mt-[7px] h-[4px] w-[4px] rounded-full ${landingTheme.whyCardBulletDot}`} />
                              <span>{tr(bullet.key, { defaultValue: bullet.defaultText })}</span>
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
                      <div className="px-6 pt-8 md:px-10 lg:px-12" style={{ paddingLeft:"1rem" }}>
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
          <footer className={`px-6 py-10 md:px-10 lg:px-12 ${landingTheme.footer} ${landingTheme.footerBorder}`}>
            <div className="mx-auto grid max-w-[1220px] gap-10 md:grid-cols-[1.45fr_repeat(4,1fr)]">
              <div>
                <h3 className="whitespace-nowrap bg-[linear-gradient(90deg,#4ebdc7_0%,#61c1bf_28%,#86b88c_48%,#99b67d_58%,#b8ae67_78%,#d29c30_100%)] bg-clip-text text-transparent md:text-[2rem]">{tr("ppl.reinventedLanding.about.title", { defaultValue: "About Marketplace" })}</h3>
                <p className={`mt-4 max-w-[275px] text-[12px] leading-6 ${landingTheme.footerBody}`}>
                  {tr("ppl.reinventedLanding.about.body", { defaultValue: "Accenture's AI Agent Marketplace connects enterprise teams with production-ready AI assets, accelerating innovation and driving measurable business outcomes." })}
                </p>
              </div>

              {footerColumns.map((column) => (
                <div key={column.titleKey}>
                  <h4 className={`text-[14px] font-medium ${landingTheme.footerHeading}`}>{tr(column.titleKey, { defaultValue: column.defaultTitle })}</h4>
                  <div className={`mt-4 space-y-3 text-[13px] ${landingTheme.footerLink}`}>
                    {column.links.map((link) => (
                      <div key={link.key}>{tr(link.key, { defaultValue: link.defaultText })}</div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </footer>
        </div>
      </div>

      {runningAgent && <AgentChatCanvas agent={runningAgent} light={light} onClose={() => setRunningAgent(null)} />}
    </>
  );
}
