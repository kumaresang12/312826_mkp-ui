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
  Download,
  Eye,
  Factory,
  FileCheck,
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
  Play,
  RefreshCw,
  Rocket,
  Search,
  Server,
  Shield,
  ShieldCheck,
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
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";

import AgentChatCanvas from "@/components/ppl/AgentChatCanvas1";
import PPLAssetPreviewCard from "@/components/ppl/PPLAssetPreviewCard";
import ReInventedSidebar from "@/components/ppl/PPLReInventedSidebar";
import BrandLogo from "@/components/ppl/BrandLogo";
import BrandBanner from "@/components/ppl/BrandBanner";
import brandConfig from "../../config.json";
import MarketplaceIcon from "@/components/ppl/MarketplaceIcon";
import { PPLThemeProvider, usePPLTheme, p, accent } from "@/components/ppl/PPLThemeContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { useLazyQuery, useMutation, useQuery } from "@apollo/client/react";
import { fetchAgentQuery, fetchAssetTypesQuery, fetchCatalogDataQuery, fetchFavoriteAgentsQuery, fetchMCPsQuery, fetchSkillsQuery, fetchDataProductsQuery, searchCatalogQuery, FetchTenantTree } from "@/helpers/GraphQL/Queries";
import { addFavoriteAssetMutation, removeFavoriteAssetMutation,CLONE_AND_DOWNLOAD_REPO } from "@/helpers/GraphQL/Mutations";
import { setAllAssetsDetails, setAllDataProductDetails, setAllMcpDetails, setCurrentLanguage, setSelectedFavorite, setAllSkillDetails } from "@/store/actions/common.action";
import { useTranslation } from "react-i18next";
import { buildPrioritizedSearchIds, filterHasNodeIds, matchesNodeFilter, normalizeAgentsData, normalizeMcpsData, normalizeSkillsData, normalizeDataProductsData } from "@/components/ppl/PPLReInventedUtils";
import { normalizeLanguage } from "@/i18n";
import { runAgentFlow } from "@/helpers/runAgentFlow";
import { languageOptions, langNames } from "@/data/accenturePplAgents";
import { setRefetchAllAgents, setRefetchAllMcps, setRefetchAllSkills, setRefetchAllDataProducts } from "../store/actions/common.action";
import { grad, gradAlpha, hasBrandColors, primary as brandPrimary } from "@/components/ppl/brandColors";
import AccentureMark from "../../src/components/ppl/AccentureMark";
import { toast } from "@/components/ui/sonner";

/** @typedef {'employee'|'consumer'|'orgadmin'|'engineering'} Persona */

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

const EMPTY_ASSETS = [];
const EMPTY_FILTER = { category: null, value: null, catalogDataId: null, nodeId: null, nodeIds: [] };

const assetTypeOptions = [
  { id: "agents", labelKey: "ppl.reinventedLanding.assetTypes.agents", defaultLabel: "AI Agents" },
  { id: "mcps", labelKey: "ppl.reinventedLanding.assetTypes.mcps", defaultLabel: "MCP Servers" },
];

// Asset type ID to tab mapping
const ASSET_TYPE_TAB_MAP = {
  1: { id: "agents", defaultLabel: "Agents" },
  2: { id: "mcps", defaultLabel: "MCPs" },
  3: { id: "data_products", defaultLabel: "Data Products" },
  4: { id: "skills", defaultLabel: "Skills" },
};

const whyMarketplaceCards = [
  {
    icon: Zap,
    titleKey: "ppl.reinventedLanding.why.cards.speed.title",
    defaultTitle: "Speed Over Scratch",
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
    defaultTitle: "Mix, Match, Scale",
    bodyKey: "ppl.reinventedLanding.why.cards.mix.body",
    defaultBody: "Flexibly combine and expand agents to meet evolving business needs at scale.",
    bullets: [
      { key: "ppl.reinventedLanding.why.cards.mix.bullets.tailor", defaultText: "Tailor solutions for different use cases" },
      { key: "ppl.reinventedLanding.why.cards.mix.bullets.reuse", defaultText: "Reuse components across teams" },
      { key: "ppl.reinventedLanding.why.cards.mix.bullets.scale", defaultText: "Scale without re-engineering" },
    ],
  },
  {
    icon: Shield,
    titleKey: "ppl.reinventedLanding.why.cards.control.title",
    defaultTitle: "One Place, Full Control",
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

function getAssetCatalogMetadata(asset) {
  const catalogIds = Array.isArray(asset?.catalog_id)
    ? asset.catalog_id
    : Array.isArray(asset?.catalogId)
      ? asset.catalogId
      : Array.isArray(asset?.catalogIds)
        ? asset.catalogIds
        : Array.isArray(asset?.catalog)
          ? asset.catalog
          : asset?.catalog_id != null
            ? [asset.catalog_id]
            : asset?.catalogId != null
              ? [asset.catalogId]
              : [];

  const catalogDataIds = Array.isArray(asset?.catalog_data_id)
    ? asset.catalog_data_id
    : Array.isArray(asset?.catalogDataId)
      ? asset.catalogDataId
      : Array.isArray(asset?.catalogDataIds)
        ? asset.catalogDataIds
        : Array.isArray(asset?.catalog_data)
          ? asset.catalog_data
          : Array.isArray(asset?.catalogData)
            ? asset.catalogData
            : asset?.catalog_data_id != null
              ? [asset.catalog_data_id]
              : asset?.catalogDataId != null
                ? [asset.catalogDataId]
                : [];

  const catalogDataNames = Array.isArray(asset?.catalog_data_names)
    ? asset.catalog_data_names
    : asset?.catalog_data_name
      ? [asset.catalog_data_name]
      : Array.isArray(asset?.catalogDataNames)
        ? asset.catalogDataNames
        : asset?.catalogDataName
          ? [asset.catalogDataName]
          : [];

  const integrationsRaw =
    asset?.integrations ??
    asset?.clients ??
    asset?.supportedClients ??
    asset?.supported_clients ??
    asset?.clientConfigurations;

  const integrations = Array.isArray(integrationsRaw)
    ? integrationsRaw.filter(Boolean)
    : typeof integrationsRaw === "string"
      ? integrationsRaw.split(",").map((value) => String(value).trim()).filter(Boolean)
      : [];

  return { catalogIds, catalogDataIds, catalogDataNames, integrations };
}

function matchesCatalogFilter(asset, filter) {
  if (!filter) return true;

  const category = Number(filter.category);
  const catalogDataIdNum = filter.catalogDataId == null ? Number.NaN : Number(filter.catalogDataId);
  const needle = String(filter.value || "").toLowerCase().trim();
  const { catalogIds, catalogDataIds, catalogDataNames, integrations } = getAssetCatalogMetadata(asset);

  const matchesCategory = Number.isFinite(category) && catalogIds.some((id) => Number(id) === category);

  const matchesIds =
    matchesCategory
    && Number.isFinite(catalogDataIdNum)
    && catalogDataIds.some((id) => Number(id) === catalogDataIdNum);

  if (matchesIds) return true;
  if (matchesCategory && !Number.isFinite(catalogDataIdNum) && !needle) return true;
  if (!needle) return false;

  const nameMatches = catalogDataNames.some((name) => String(name || "").toLowerCase().trim() === needle);

  if (category === 4) {
    return integrations.some((integration) => String(integration || "").toLowerCase().trim() === needle) || nameMatches;
  }

  return nameMatches;
}

const assetPreviewBadgeIcons = {
  "IT Verified": ShieldCheck,
  "NERC Compliant": FileCheck,
  "Audit Enabled": Eye,
  "PUC Approved": ShieldCheck,
  "Safety Certified": ShieldCheck,
  "OSHA Compliant": ShieldCheck,
};

function interleaveAssets(agentAssets, mcpAssets) {
  const combined = [];
  let agentIndex = 0;
  let mcpIndex = 0;

  while (agentIndex < agentAssets.length || mcpIndex < mcpAssets.length) {
    if (agentIndex < agentAssets.length) {
      combined.push({ type: "agents", asset: agentAssets[agentIndex] });
      agentIndex += 1;
    }
    if (mcpIndex < mcpAssets.length) {
      combined.push({ type: "mcps", asset: mcpAssets[mcpIndex] });
      mcpIndex += 1;
    }
  }

  return combined;
}

function matchesAssetFilter(asset, filter) {
  if (!filter) return true;
  if (filterHasNodeIds(filter)) {
    return matchesNodeFilter(asset, filter);
  }
  return matchesCatalogFilter(asset, filter);
}

function BrandMark({ sidebarOffset = 60, light, sidebarCollapsed }) {
  const dividerLeft = Math.max(47, Number(sidebarOffset) || 60);
  const { t: tr } = useTranslation();
  return (
    <div className="relative h-full flex-1 min-w-0">
      <span aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2">
        <AccentureMark />
      </span>

      {/* {!sidebarCollapsed && (
        <span
          className={`absolute left-[38px] top-1/2 -translate-y-1/2 pl-4 text-[15px] font-semibold uppercase tracking-[0.18em] ${light ? "text-[#2f2947]" : "text-[hsl(0_0%_94%)]"}`}
        >
          RIAI
        </span>
      )} */}

      <span aria-hidden="true" className="absolute top-1/2 h-6 w-px -translate-y-1/2 bg-[#cfd5dd]" style={{ left: `48px` }} />

      {/* <span className="absolute top-1/2 flex -translate-y-1/2 items-center gap-[14px]" style={{ left: `${dividerLeft + 14}px` }}> */}
      <span className="absolute top-1/2 flex -translate-y-1/2 items-center gap-[12px]" style={{ left: `64px` }}>
        {brandConfig.brand_logo?.src && (
          <>
            <BrandLogo />
            {/* <span style={{ borderLeft: '1px solid #e0e7ef', height: 25, margin: '0 8px' }} aria-hidden="true" /> */}
          </>
        )}
        {brandConfig.brand_name && !sidebarCollapsed && (
          <>
            <span
              className="text-[15px] font-semibold uppercase tracking-[0.12em]"
              style={hasBrandColors ? { color: brandPrimary } : { color: light ? "#2f2947" : "hsl(0 0% 94%)" }}
            >
              {brandConfig.brand_name}
            </span>
            <span style={{ borderLeft: '1px solid #e0e7ef', height: 25, margin: '0 8px' }} aria-hidden="true" />
          </>
        )}
        <MarketplaceIcon className="h-[22px] w-[22px]" />
        <span
          className={`text-[17px] font-medium uppercase ${hasBrandColors ? "" : light ? "text-[#2f2947]" : "text-[hsl(0_0%_94%)]"}`}
          style={hasBrandColors ? { color: brandPrimary } : undefined}
        >
          RE<span style={{ fontWeight: "200" }}>INVENTION.AI</span>
        </span>
      </span>
    </div>
  );
}

function AssetPreviewCard({ asset, type, light, emphasized = false, isFavorite = false, onToggleFavorite, onPrimary, onDetails, onDownload }) {
  const { t: tr } = useTranslation();
  const [hovered, setHovered] = useState(false);
  const usage = readUsage(asset?.usage);
  const title = asset?.name || asset?.title || asset?.serverName || asset?.mcpName || asset?.skillName || asset?.displayName || tr("ppl.reinventedLanding.tiles.untitled", { defaultValue: "Untitled" });
  const description = asset?.description || asset?.summary || asset?.skillDescription || asset?.shortDescription || tr("common.noDescriptionProvided", { defaultValue: "No description provided." });
  const ratingValue = typeof usage?.rating === "string" ? Number(usage?.rating.split("/")[0] || 4.8) : 4.8;
  const rating = Number.isFinite(ratingValue) ? ratingValue.toFixed(1) : "4.8";
  const labels = getAssetLabels(asset);
  const catalogLabel = labels.join(", ") || (type === "agents"
    ? tr("common.agent", { defaultValue: "Agent" })
    : type === "skills"
      ? tr("ppl.reinventedLanding.tabs.skills", { defaultValue: "Skills" })
      : type === "data_products"
        ? tr("ppl.reinventedLanding.tabs.dataProducts", { defaultValue: "Data Products" })
        : tr("common.mcps", { defaultValue: "MCP Servers" }));
  const badges = Array.isArray(asset?.capabilities)
    ? asset.capabilities.filter(Boolean)
    : [];
  const integrations = Array.isArray(asset?.integration)
    ? asset.integration.filter(Boolean)
    : Array.isArray(asset?.integrations)
      ? asset.integrations.filter(Boolean)
      : [];
  const integrationsLabel = integrations.length
    ? integrations.map((value) => value.charAt(0).toUpperCase() + value.slice(1)).join(" · ")
    : "";
  const runCount = usage?.total_runs == null ? "-" : String(usage.total_runs);
  const hasPrimaryAction = type === "agents";
  const normalizedSkillType = String(asset?.type || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  const skillRepoUrl = asset?.repo_url || asset?.repoUrl;

  const canDownloadSkill = type === "skills" && normalizedSkillType === "source_code" && Boolean(skillRepoUrl);
  const highlighted = emphasized || hovered;
  const shellClass = light
    ? highlighted
      ? hasBrandColors ? "" : "bg-[linear-gradient(135deg,#53c0c8_0%,#d7aa4b_100%)]"
      : "bg-[#dde6eb]"
    : "bg-[hsl(183_30%_12%)] border-[hsl(183_30%_18%)] hover:border-[hsl(174_33%_49%/0.4)]";
  const shellStyle = (light && highlighted && hasBrandColors) ? { background: grad(135) } : undefined;
  const surfaceClass = light ? "bg-white" : "bg-[hsl(183_30%_12%)]";
  const wrapperClass = light
    ? "rounded-[20px] p-px"
    : "group relative overflow-hidden rounded-2xl border p-6 transition-all duration-300";
  const containerClass = light
    ? "rounded-[19px] px-6 pb-7 pt-6"
    : "px-0 pb-0 pt-0";
  const shadowClass = light
    ? "shadow-[0_10px_28px_rgba(215,225,231,0.12)] hover:shadow-[0_14px_34px_rgba(210,222,229,0.18)]"
    : "shadow-[0_8px_24px_hsl(183_43%_4%/0.45),0_2px_8px_hsl(183_43%_4%/0.28)] hover:shadow-[0_16px_48px_hsl(183_43%_3%/0.55),0_6px_18px_hsl(183_43%_4%/0.35)]";
  const typeBadgeClass = light
    ? "bg-[hsl(34_85%_94%)] text-[hsl(30_67%_52%)]"
    : "bg-[hsl(39_55%_18%)] text-[hsl(39_88%_70%)]";
  const titleClass = light ? "text-[#111827]" : "text-[hsl(0_0%_96%)]";
  const descriptionClass = light ? "text-[#4b5563]" : "text-[hsl(174_12%_66%)]";
  const chipClass = light
    ? "bg-[hsl(120_20%_94%)] text-[hsl(112_34%_39%)]"
    : "bg-[hsl(145_18%_20%)] text-[hsl(118_28%_76%)]";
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
  const metaClass = light ? "text-[#98a2b3]" : "text-[hsl(174_12%_60%)]";
  const metaDividerClass = light ? "text-[hsl(216_12%_84%)]" : "text-[hsl(183_30%_20%)]";
  const primaryButtonClass = light
    ? "inline-flex h-9 w-full max-w-[200px] rounded-[8px] bg-[#53c0c8] px-5 text-white text-[11px] font-medium items-center justify-center transition-all duration-200 hover:bg-[#40aeb6] active:scale-[0.98] shadow-[0_1px_8px_rgba(83,192,200,0.3)] riai-button-color"
    : "inline-flex h-9 w-full max-w-[200px] rounded-[8px] bg-[#53c0c8] px-5 text-[hsl(183_43%_8%)] text-[11px] font-medium items-center justify-center transition-all duration-200 hover:bg-[#40aeb6] active:scale-[0.98] shadow-[0_1px_8px_rgba(83,192,200,0.3)] riai-button-color";
  const btnColor = brandConfig.button?.color || "";
  const primaryButtonStyle = btnColor ? { backgroundColor: btnColor, color: "#ffffff", boxShadow: `0 1px 8px ${btnColor}4d` } : undefined;
  const secondaryButtonClass = light
    ? "inline-flex h-9 w-full max-w-[160px] rounded-[8px] border border-[#53c0c8] bg-white px-5 text-[11px] font-medium text-[#53c0c8] items-center justify-center transition-all duration-200 hover:bg-[#f4fcfd]"
    : "inline-flex h-9 w-full max-w-[160px] rounded-[8px] border border-[#53c0c8] bg-[hsl(183_30%_12%)] px-5 text-[11px] font-medium text-[#7ad4da] items-center justify-center transition-all duration-200 hover:bg-[hsl(183_26%_16%)]";
  const secondaryButtonStyle = btnColor ? { borderColor: btnColor, color: btnColor, backgroundColor: light ? "#ffffff" : undefined } : undefined;
  const chipStyle = hasBrandColors ? { background: `${brandPrimary}1a`, color: brandPrimary } : undefined;
  const singleLineClampStyle = {
    display: "-webkit-box",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: 1,
    overflow: "hidden",
  };
  const descriptionClampStyle = {
    display: "-webkit-box",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: 3,
    overflow: "hidden",
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={shellStyle}
      className={[
        "h-full hover:-translate-y-[2px]",
        wrapperClass,
        shadowClass,
        shellClass,
      ].join(" ")}
    >
      {!light && (
        <>
          <div className="absolute left-6 right-6 top-0 h-[1px] bg-gradient-to-r from-transparent via-[hsl(174_33%_49%/0.08)] to-transparent transition-all duration-500 group-hover:via-[hsl(174_33%_49%/0.2)]" />
          <div className="pointer-events-none absolute -right-20 -top-20 h-40 w-40 rounded-full bg-[hsl(174_33%_49%/0.02)] blur-3xl transition-all duration-700 group-hover:bg-[hsl(174_33%_49%/0.04)]" />
        </>
      )}
      <div className={`flex h-full flex-col ${containerClass} ${surfaceClass}`}>
        <div className="relative flex items-start justify-between mb-3 gap-3">
          <div className="min-w-0 space-y-2">
            <span
              title={catalogLabel}
              className={`inline-block max-w-full rounded-[18px] px-3.5 py-1.5 text-[9px] font-medium uppercase tracking-[0.12em] truncate whitespace-nowrap overflow-hidden ${typeBadgeClass}`}
              style={singleLineClampStyle}
            >
              {catalogLabel}
            </span>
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
            <div className={`flex items-center gap-1.5 rounded-full px-3 py-1 ${ratingBadgeClass}`}>
              <Star className="h-3 w-3 fill-[#d8a63c] text-[#d8a63c]" />
              <span className="text-[12px]">{rating}</span>
            </div>
          </div>
        </div>

        <div className="relative mb-3 flex-1">
          <h3 className={`text-[15px] font-medium leading-[1.2] md:text-[17px] ${titleClass}`} title={title} style={singleLineClampStyle}>
            {title}
          </h3>

          <p
            className={`mt-4 min-h-[58px] text-[12px] leading-[1.5] ${descriptionClass}`}
            style={descriptionClampStyle}
            title={description}
          >
            {description}
          </p>
        </div>

        {type !== "data_products" && (
          <div className={`relative mb-3 flex items-center gap-1.5 text-[11px] ${metaClass}`}>
            <Activity className="h-3.5 w-3.5" />
            <span className="font-medium">{runCount}</span>
            <span className={metaDividerClass}>•</span>
            <span className="truncate">{integrationsLabel}</span>
          </div>
        )}


        <div className="relative mb-4 flex items-center gap-1.5 min-w-0">
          {(badges.length > 0 ? badges.slice(0, 2) : type !== "data_products" ? labels : []).map((badge) => {
            const Icon = assetPreviewBadgeIcons[badge] || ShieldCheck;
            return (
              <span
                key={badge}
                title={badge}
                className={`flex max-w-[120px] items-center gap-1 rounded-[16px] px-3 py-1.5 text-[9px] font-medium whitespace-nowrap overflow-hidden truncate ${hasBrandColors ? "" : chipClass}`}
                style={chipStyle}
              >
                {badges.length > 0 && <Icon className="h-3 w-3 shrink-0" />}
                <span className="truncate">{badge}</span>
              </span>
            );
          })}
          {badges.length > 2 && (
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[9px] font-medium ${hasBrandColors ? "" : chipClass}`} style={chipStyle}>
              +{badges.length - 2}
            </span>
          )}
        </div>


        <div className={`relative mt-auto flex flex-nowrap items-center justify-center gap-3 border-t pt-4 ${light ? "border-[#d9e3e8]" : "border-[hsl(183_26%_18%)]"}`}>
          {hasPrimaryAction ? (
            <button
              type="button"
              onClick={onPrimary}
              className={primaryButtonClass}
              style={primaryButtonStyle}
            >
              {tr("common.runAgent", { defaultValue: "Run Agent" })}
            </button>
          ) : null}
          {type === "skills" ? (
            <span
              className="inline-flex"
              title={
                canDownloadSkill
                  ? tr("common.download", { defaultValue: "Download" })
                  : tr("common.notAvailable", {
                    defaultValue: "Download is available only for source code type.",
                  })
              }
            >
              <button
                type="button"
                onClick={canDownloadSkill ? () => onDownload?.(asset) : undefined}
                disabled={!canDownloadSkill}
                className={`${secondaryButtonClass} gap-1.5 disabled:cursor-not-allowed disabled:opacity-50`}
              >
                <Download className="h-3.5 w-3.5" />
                {tr("common.download", { defaultValue: "Download" })}
              </button>
            </span>
          ) : null}

          <button
            type="button"
            onClick={onDetails}
            className={secondaryButtonClass}
            style={secondaryButtonStyle}
          >
            {tr("common.details", { defaultValue: "Details" })}
          </button>
        </div>
      </div>
    </motion.article>
  );
}

const parseTenantTree = (treeJson) => {
  if (Array.isArray(treeJson)) return treeJson;
  if (typeof treeJson !== 'string') return [];

  try {
    const parsedTree = JSON.parse(treeJson);
    return Array.isArray(parsedTree) ? parsedTree : [];
  } catch {
    return [];
  }
};

/**
 * @param {{ persona?: Persona, client?: any }} [props]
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
  const { enterpriseId } = useSelector((state) => state?.UserReducer || {});
  const { theme, setTheme } = usePPLTheme();
  const light = theme === "light";
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [sidebarFilter, setSidebarFilter] = useState(EMPTY_FILTER);
  const [activeFilters, setActiveFilters] = useState([]);
  const [marketplaceView, setMarketplaceView] = useState("agents");
  const [runningAgent, setRunningAgent] = useState(null);
  const [filtered, setFiltered] = useState([]);
  const isExploreRoute = location.pathname.includes("/marketplace/explore");
  const AGENT_PAGE_SIZE = 9;
  const LANDING_AGENT_PAGE_SIZE = 9;
  const LANDING_MCP_PAGE_SIZE = 9;
  const LANDING_SKILL_PAGE_SIZE = 9;
  const LANDING_DATA_PRODUCT_PAGE_SIZE = 9;
  const [agentPage, setAgentPage] = useState(1);
  const [landingPage, setLandingPage] = useState(1);
  const [landingMcpPage, setLandingMcpPage] = useState(1);
  const [landingSkillPage, setLandingSkillPage] = useState(1);
  const [landingDataProductPage, setLandingDataProductPage] = useState(1);
  const [searchText, setSearchText] = useState("");
  const [searchData, setSearchData] = useState([]);
  const [searchTriggered, setSearchTriggered] = useState(false);
  const [featuredTab, setFeaturedTab] = useState("agents");
  const [assetType, setAssetType] = useState("agents");
  const [treeJson, setTreeJson] = useState([]);
  const [catalogSectionId, setCatalogSectionId] = useState(null);
  const [addFavoriteAsset] = useMutation(addFavoriteAssetMutation);
  const [removeFavoriteAsset] = useMutation(removeFavoriteAssetMutation);
  const tokens = p(theme);
  const themeAccent = accent(theme);
  const { t: tr, i18n } = useTranslation();
  const currentLanguage = normalizeLanguage(i18n.resolvedLanguage || i18n.language) || "en";
  const currentLanguageOption = languageOptions.find((option) => option.id === currentLanguage) || languageOptions[0];
  const selectedLanguage = `${currentLanguage}-${langNames[currentLanguage]}`;
  const isConsumerPersona = persona === "consumer";
  const allAgents = useSelector((state) => state?.commonReducer?.allAssetsDetails) || EMPTY_ASSETS;
  const allMcps = useSelector((state) => state?.commonReducer?.allMcpDetails) || EMPTY_ASSETS;
  const allDataProductsFromStore = useSelector((state) => state?.commonReducer?.allDataProductDetails) || EMPTY_ASSETS;
  const allSkills = useSelector((state) => state?.commonReducer?.allSkillDetails) || EMPTY_ASSETS;
  
  const [cloneAndDownload] = useMutation(CLONE_AND_DOWNLOAD_REPO);

  // Search API call to get matching asset IDs
  const [fetchSearch, { data: searchCatalogData, loading: SearcgAgentLoading }] = useLazyQuery(searchCatalogQuery);

  const activeSearchQuery = searchTriggered && searchText.trim() ? searchText.trim() : "";
  const localSearchAssets = useMemo(() => [...allAgents, ...allMcps, ...allDataProductsFromStore, ...allSkills], [allAgents, allMcps, allDataProductsFromStore, allSkills]);

  // Get search IDs from API response, then filter from Redux data (no second API call)
  const searchIds = useMemo(() => {
    return buildPrioritizedSearchIds(
      searchCatalogData?.catalogSearch?.searchResult, // IDs from search API
      localSearchAssets,
      activeSearchQuery,
    );
  }, [activeSearchQuery, localSearchAssets, searchCatalogData]);

  const audience = useMemo(() => {
    if (persona === "consumer") return ["external"];
    if (persona === "employee" || persona === "orgadmin" || persona === "engineering") return ["internal"];
    return [];
  }, [persona]);

  const hasNodeFilter = filterHasNodeIds(sidebarFilter);
  const hasCatalogFilter = !hasNodeFilter && sidebarFilter?.category != null;
  const hasActiveSearch = Boolean(activeSearchQuery);
  const fetchAgentsVariables = useMemo(() => ({
    lang: selectedLanguage,
    page: isExploreRoute ? 1 : searchTriggered && searchIds.length > 0 ? null : agentPage,
    limit: isExploreRoute ? AGENT_PAGE_SIZE : searchTriggered && searchIds.length > 0 ? null : AGENT_PAGE_SIZE,
    catalogId: hasCatalogFilter ? Number(sidebarFilter.category) : null,
    catalogDataId: sidebarFilter?.catalogDataId != null ? Number(sidebarFilter.catalogDataId) : null,
    audience,
    assetIds: null, // Client-side filtering from Redux data - no API call for search
  }), [AGENT_PAGE_SIZE, agentPage, audience, hasCatalogFilter, isExploreRoute, searchIds.length, searchTriggered, selectedLanguage, sidebarFilter.catalogDataId, sidebarFilter.category]);

  const fetchMcpsVariables = useMemo(() => ({
    lang: selectedLanguage,
    page: 1,
    limit: isExploreRoute ? 6 : searchTriggered && searchIds.length > 0 ? null : 9,
    catalogId: hasCatalogFilter ? Number(sidebarFilter.category) : null,
    catalogDataId: sidebarFilter?.catalogDataId != null ? Number(sidebarFilter.catalogDataId) : null,
    assetIds: isExploreRoute ? null : searchTriggered ? searchIds : null,
  }), [hasCatalogFilter, isExploreRoute, searchIds, searchTriggered, selectedLanguage, sidebarFilter.catalogDataId, sidebarFilter.category]);

  // First page quick load variables (page 1, limit 9 for agents, limit 6 for MCPs)
  const fetchFirstPageAgentsVariables = useMemo(() => ({
    lang: selectedLanguage,
    page: 1,
    limit: LANDING_AGENT_PAGE_SIZE,
    audience,
    catalogId: null,
    catalogDataId: null,
    assetIds: null,
  }), [audience, selectedLanguage, LANDING_AGENT_PAGE_SIZE]);

  const fetchFirstPageMcpsVariables = useMemo(() => ({
    lang: selectedLanguage,
    page: 1,
    limit: LANDING_MCP_PAGE_SIZE,
    catalogId: null,
    catalogDataId: null,
    assetIds: null,
  }), [selectedLanguage, LANDING_MCP_PAGE_SIZE]);

  // Full data load variables (page null, limit null for all data)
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

  const fetchAllSkillsVariables = useMemo(() => ({
    lang: selectedLanguage,
    page: null,
    limit: null,
    audience: null,
    catalogId: null,
    catalogDataId: null,
    assetIds: null, // Client-side filtering from Redux data - no API call for search
  }), [selectedLanguage]);

  const fetchAllDataProductsVariables = useMemo(() => ({
    assetId: null,
    lang: selectedLanguage,
    assetIds: searchTriggered ? searchIds : null,
    page: null,
    limit: null,
    catalogId: null,
    catalogDataId: null,
    audience: null,
  }), [selectedLanguage, searchTriggered, searchIds]);

  const { data: fetchAgentData, loading: fetchAgentLoading, refetch: refetchAllAgents } = useQuery(fetchAgentQuery, {
    variables: fetchAgentsVariables,
    skip: isConsumerPersona || !selectedLanguage || hasCatalogFilter || hasActiveSearch,
  });

  const { loading: fetchMcpLoading, refetch: refetchAllMcps } = useQuery(fetchMCPsQuery, {
    variables: fetchMcpsVariables,
    skip: isConsumerPersona || !selectedLanguage || hasCatalogFilter || hasActiveSearch,
  });

  const { data: fetchSkillsData, loading: fetchSkillsLoading, refetch: refetchAllSkills } = useQuery(fetchSkillsQuery, {
    variables: fetchAllSkillsVariables,
    skip: isConsumerPersona || !selectedLanguage || hasCatalogFilter || hasActiveSearch,
  });

  const { data: fetchDataProductsData, loading: fetchDataProductsLoading, refetch: refetchAllDataProducts } = useQuery(fetchDataProductsQuery, {
    variables: fetchAllDataProductsVariables,
    skip: isConsumerPersona || !selectedLanguage,
  });

  const { data: fetchCatalogData } = useQuery(fetchCatalogDataQuery, {
    variables: { lang: selectedLanguage },
    skip: isConsumerPersona || !selectedLanguage,
  });

  const { data: tenantTreeData, loading: tenantTreeLoading, error: fetchTenantTreeError, refetch: refetchTenantTree } = useQuery(FetchTenantTree , {variables: { tenantCode: "marketplace", includeEntities: true }, fetchPolicy: 'network-only', notifyOnNetworkStatusChange: true,});
    // const tenantTreeData = {
    //       "getTenantTree": {
    //           "statusCode": 200,
    //           "statusMessage": "Success",
    //           "treeJson": [
    //               {
    //                   "id": 1,
    //                   "parent_id": null,
    //                   "name": "Engineering",
    //                   "slug": "engineering",
    //                   "description": "Engineering functions",
    //                   "depth": 1,
    //                   "sort_order": 100,
    //                   "status": "active",
    //                   "metadata": "{\"displayName\": \"Engineering\"}",
    //                   "created_by": null,
    //                   "created_at": "2026-07-22 11:08:19.242164+00:00",
    //                   "updated_at": "2026-07-22 11:08:19.242164+00:00",
    //                   "archived_at": null,
    //                   "children": [
    //                       {
    //                           "id": 2,
    //                           "parent_id": 1,
    //                           "name": "Electrical",
    //                           "slug": "electrical",
    //                           "description": "Electrical engineering functions",
    //                           "depth": 2,
    //                           "sort_order": 100,
    //                           "status": "active",
    //                           "metadata": "{\"displayName\": \"Electrical\"}",
    //                           "created_by": null,
    //                           "created_at": "2026-07-22 11:08:19.242164+00:00",
    //                           "updated_at": "2026-07-22 11:08:19.242164+00:00",
    //                           "archived_at": null,
    //                           "children": [
    //                               {
    //                                   "id": 3,
    //                                   "parent_id": 2,
    //                                   "name": "Transmission",
    //                                   "slug": "transmission",
    //                                   "description": "Electrical transmission functions",
    //                                   "depth": 3,
    //                                   "sort_order": 100,
    //                                   "status": "active",
    //                                   "metadata": "{\"displayName\": \"Transmission\"}",
    //                                   "created_by": null,
    //                                   "created_at": "2026-07-22 11:08:19.242164+00:00",
    //                                   "updated_at": "2026-07-22 11:08:19.242164+00:00",
    //                                   "archived_at": null,
    //                                   "children": [
    //                                       {
    //                                           "id": 4,
    //                                           "parent_id": 3,
    //                                           "name": "High Voltage",
    //                                           "slug": "high-voltage",
    //                                           "description": "High-voltage transmission functions",
    //                                           "depth": 4,
    //                                           "sort_order": 100,
    //                                           "status": "active",
    //                                           "metadata": "{\"displayName\": \"High Voltage\"}",
    //                                           "created_by": null,
    //                                           "created_at": "2026-07-22 11:08:19.242164+00:00",
    //                                           "updated_at": "2026-07-22 11:08:19.242164+00:00",
    //                                           "archived_at": null,
    //                                           "children": [
    //                                               {
    //                                                   "id": 5,
    //                                                   "parent_id": 4,
    //                                                   "name": "Substations",
    //                                                   "slug": "substations",
    //                                                   "description": "High-voltage substations",
    //                                                   "depth": 5,
    //                                                   "sort_order": 100,
    //                                                   "status": "active",
    //                                                   "metadata": "{\"displayName\": \"Substations\"}",
    //                                                   "created_by": null,
    //                                                   "created_at": "2026-07-22 11:08:19.242164+00:00",
    //                                                   "updated_at": "2026-07-22 11:08:19.242164+00:00",
    //                                                   "archived_at": null,
    //                                                   "children": [
    //                                                       {
    //                                                           "id": 6,
    //                                                           "parent_id": 5,
    //                                                           "name": "Protection Relays",
    //                                                           "slug": "protection-relays",
    //                                                           "description": "Protection relay assets and automation capabilities",
    //                                                           "depth": 6,
    //                                                           "sort_order": 100,
    //                                                           "status": "active",
    //                                                           "metadata": "{\"category\": \"Substations\", \"displayName\": \"Protection Relays\"}",
    //                                                           "created_by": null,
    //                                                           "created_at": "2026-07-22 11:08:19.242164+00:00",
    //                                                           "updated_at": "2026-07-22 11:08:19.242164+00:00",
    //                                                           "archived_at": null,
    //                                                           "children": [
    //                                                               {
    //                                                                   "id": 7,
    //                                                                   "parent_id": 6,
    //                                                                   "name": "Relay Monitoring",
    //                                                                   "slug": "relay-monitoring",
    //                                                                   "description": "Continuous protection relay monitoring",
    //                                                                   "depth": 7,
    //                                                                   "sort_order": 100,
    //                                                                   "status": "active",
    //                                                                   "metadata": "{\"displayName\": \"Relay Monitoring\"}",
    //                                                                   "created_by": null,
    //                                                                   "created_at": "2026-07-22 11:08:19.242164+00:00",
    //                                                                   "updated_at": "2026-07-22 11:08:19.242164+00:00",
    //                                                                   "archived_at": null,
    //                                                                   "children": [
    //                                                                       {
    //                                                                           "id": 8,
    //                                                                           "parent_id": 7,
    //                                                                           "name": "Relay Event Analysis",
    //                                                                           "slug": "relay-event-analysis",
    //                                                                           "description": "Analysis of relay alarms and events",
    //                                                                           "depth": 8,
    //                                                                           "sort_order": 100,
    //                                                                           "status": "active",
    //                                                                           "metadata": "{\"displayName\": \"Relay Event Analysis\"}",
    //                                                                           "created_by": null,
    //                                                                           "created_at": "2026-07-22 11:08:19.242164+00:00",
    //                                                                           "updated_at": "2026-07-22 11:08:19.242164+00:00",
    //                                                                           "archived_at": null,
    //                                                                           "children": [
    //                                                                               {
    //                                                                                   "id": 9,
    //                                                                                   "parent_id": 8,
    //                                                                                   "name": "Fault Classification",
    //                                                                                   "slug": "fault-classification",
    //                                                                                   "description": "Level-nine node used for maximum-depth validation",
    //                                                                                   "depth": 9,
    //                                                                                   "sort_order": 100,
    //                                                                                   "status": "active",
    //                                                                                   "metadata": "{\"displayName\": \"Fault Classification\"}",
    //                                                                                   "created_by": null,
    //                                                                                   "created_at": "2026-07-22 11:08:19.242164+00:00",
    //                                                                                   "updated_at": "2026-07-22 11:08:19.242164+00:00",
    //                                                                                   "archived_at": null,
    //                                                                                   "children": [],
    //                                                                                   "attached_entities": [
    //                                                                                       {
    //                                                                                           "id": 8,
    //                                                                                           "owner_service": "Skill",
    //                                                                                           "entity_type": "Skill",
    //                                                                                           "entity_id": "Skill_2",
    //                                                                                           "relation_metadata": "{\"entityType\": \"Skill\", \"description\": \"Classifies relay fault categories at the deepest level\", \"displayName\": \"Fault Classification Skill\", \"ownerService\": \"Skill\"}",
    //                                                                                           "attached_by": null,
    //                                                                                           "attached_at": "2026-07-22 11:08:19.242164+00:00"
    //                                                                                       }
    //                                                                                   ]
    //                                                                               }
    //                                                                           ],
    //                                                                           "attached_entities": []
    //                                                                       }
    //                                                                   ],
    //                                                                   "attached_entities": [
    //                                                                       {
    //                                                                           "id": 7,
    //                                                                           "owner_service": "MCP",
    //                                                                           "entity_type": "MCP",
    //                                                                           "entity_id": "Mcp_2",
    //                                                                           "relation_metadata": "{\"entityType\": \"MCP\", \"description\": \"Exposes live relay monitoring and alarm information\", \"displayName\": \"Relay Monitoring MCP\", \"ownerService\": \"MCP\"}",
    //                                                                           "attached_by": null,
    //                                                                           "attached_at": "2026-07-22 11:08:19.242164+00:00"
    //                                                                       }
    //                                                                   ]
    //                                                               }
    //                                                           ],
    //                                                           "attached_entities": [
    //                                                               {
    //                                                                   "id": 1,
    //                                                                   "owner_service": "Agent",
    //                                                                   "entity_type": "Agent",
    //                                                                   "entity_id": "Agent_1",
    //                                                                   "relation_metadata": "{\"entityType\": \"Agent\", \"description\": \"Analyzes protection relay events and fault records\", \"displayName\": \"Protection Relay Analysis Agent\", \"ownerService\": \"Agent\"}",
    //                                                                   "attached_by": null,
    //                                                                   "attached_at": "2026-07-22 11:08:19.242164+00:00"
    //                                                               },
    //                                                               {
    //                                                                   "id": 2,
    //                                                                   "owner_service": "Agent",
    //                                                                   "entity_type": "Agent",
    //                                                                   "entity_id": "Agent_2",
    //                                                                   "relation_metadata": "{\"entityType\": \"Agent\", \"description\": \"Assists with relay configuration and validation\", \"displayName\": \"Relay Configuration Agent\", \"ownerService\": \"Agent\"}",
    //                                                                   "attached_by": null,
    //                                                                   "attached_at": "2026-07-22 11:08:19.242164+00:00"
    //                                                               },
    //                                                               {
    //                                                                   "id": 3,
    //                                                                   "owner_service": "MCP",
    //                                                                   "entity_type": "MCP",
    //                                                                   "entity_id": "Mcp_1",
    //                                                                   "relation_metadata": "{\"entityType\": \"MCP\", \"description\": \"Provides protection relay data and operations\", \"displayName\": \"Protection Relay MCP\", \"ownerService\": \"MCP\"}",
    //                                                                   "attached_by": null,
    //                                                                   "attached_at": "2026-07-22 11:08:19.242164+00:00"
    //                                                               },
    //                                                               {
    //                                                                   "id": 4,
    //                                                                   "owner_service": "Skill",
    //                                                                   "entity_type": "Skill",
    //                                                                   "entity_id": "Skill_1",
    //                                                                   "relation_metadata": "{\"entityType\": \"Skill\", \"description\": \"Detects relay faults from event and telemetry data\", \"displayName\": \"Relay Fault Detection\", \"ownerService\": \"Skill\"}",
    //                                                                   "attached_by": null,
    //                                                                   "attached_at": "2026-07-22 11:08:19.242164+00:00"
    //                                                               },
    //                                                               {
    //                                                                   "id": 5,
    //                                                                   "owner_service": "Workflow",
    //                                                                   "entity_type": "Workflow",
    //                                                                   "entity_id": "Workflow_1",
    //                                                                   "relation_metadata": "{\"entityType\": \"Workflow\", \"description\": \"Runs the protection relay inspection process\", \"displayName\": \"Protection Relay Inspection Workflow\", \"ownerService\": \"Workflow\"}",
    //                                                                   "attached_by": null,
    //                                                                   "attached_at": "2026-07-22 11:08:19.242164+00:00"
    //                                                               }
    //                                                           ]
    //                                                       },
    //                                                       {
    //                                                           "id": 10,
    //                                                           "parent_id": 5,
    //                                                           "name": "Breakers & Switchgear",
    //                                                           "slug": "breakers-and-switchgear",
    //                                                           "description": "Circuit breakers and switchgear",
    //                                                           "depth": 6,
    //                                                           "sort_order": 200,
    //                                                           "status": "active",
    //                                                           "metadata": "{\"displayName\": \"Breakers & Switchgear\"}",
    //                                                           "created_by": null,
    //                                                           "created_at": "2026-07-22 11:08:19.242164+00:00",
    //                                                           "updated_at": "2026-07-22 11:08:19.242164+00:00",
    //                                                           "archived_at": null,
    //                                                           "children": [],
    //                                                           "attached_entities": [
    //                                                               {
    //                                                                   "id": 9,
    //                                                                   "owner_service": "Agent",
    //                                                                   "entity_type": "Agent",
    //                                                                   "entity_id": "Agent_3",
    //                                                                   "relation_metadata": "{\"entityType\": \"Agent\", \"description\": \"Evaluates breaker health and maintenance requirements\", \"displayName\": \"Breaker Health Analysis Agent\", \"ownerService\": \"Agent\"}",
    //                                                                   "attached_by": null,
    //                                                                   "attached_at": "2026-07-22 11:08:19.242164+00:00"
    //                                                               }
    //                                                           ]
    //                                                       }
    //                                                   ],
    //                                                   "attached_entities": [
    //                                                       {
    //                                                           "id": 6,
    //                                                           "owner_service": "Workflow",
    //                                                           "entity_type": "Workflow",
    //                                                           "entity_id": "Workflow_2",
    //                                                           "relation_metadata": "{\"entityType\": \"Workflow\", \"description\": \"Coordinates substation inspection and maintenance\", \"displayName\": \"Substation Maintenance Workflow\", \"ownerService\": \"Workflow\"}",
    //                                                           "attached_by": null,
    //                                                           "attached_at": "2026-07-22 11:08:19.242164+00:00"
    //                                                       }
    //                                                   ]
    //                                               },
    //                                               {
    //                                                   "id": 11,
    //                                                   "parent_id": 4,
    //                                                   "name": "Overhead Lines",
    //                                                   "slug": "overhead-lines",
    //                                                   "description": "High-voltage overhead transmission lines",
    //                                                   "depth": 5,
    //                                                   "sort_order": 200,
    //                                                   "status": "active",
    //                                                   "metadata": "{\"displayName\": \"Overhead Lines\"}",
    //                                                   "created_by": null,
    //                                                   "created_at": "2026-07-22 11:08:19.242164+00:00",
    //                                                   "updated_at": "2026-07-22 11:08:19.242164+00:00",
    //                                                   "archived_at": null,
    //                                                   "children": [],
    //                                                   "attached_entities": [
    //                                                       {
    //                                                           "id": 10,
    //                                                           "owner_service": "MCP",
    //                                                           "entity_type": "MCP",
    //                                                           "entity_id": "Mcp_3",
    //                                                           "relation_metadata": "{\"entityType\": \"MCP\", \"description\": \"Provides overhead line inspection information\", \"displayName\": \"Overhead Line Inspection MCP\", \"ownerService\": \"MCP\"}",
    //                                                           "attached_by": null,
    //                                                           "attached_at": "2026-07-22 11:08:19.242164+00:00"
    //                                                       }
    //                                                   ]
    //                                               }
    //                                           ],
    //                                           "attached_entities": []
    //                                       },
    //                                       {
    //                                           "id": 12,
    //                                           "parent_id": 3,
    //                                           "name": "Medium Voltage",
    //                                           "slug": "medium-voltage",
    //                                           "description": "Medium-voltage electrical functions",
    //                                           "depth": 4,
    //                                           "sort_order": 200,
    //                                           "status": "active",
    //                                           "metadata": "{\"displayName\": \"Medium Voltage\"}",
    //                                           "created_by": null,
    //                                           "created_at": "2026-07-22 11:08:19.242164+00:00",
    //                                           "updated_at": "2026-07-22 11:08:19.242164+00:00",
    //                                           "archived_at": null,
    //                                           "children": [],
    //                                           "attached_entities": [
    //                                               {
    //                                                   "id": 11,
    //                                                   "owner_service": "Workflow",
    //                                                   "entity_type": "Workflow",
    //                                                   "entity_id": "Workflow_3",
    //                                                   "relation_metadata": "{\"entityType\": \"Workflow\", \"description\": \"Runs a medium-voltage network assessment\", \"displayName\": \"Medium Voltage Assessment Workflow\", \"ownerService\": \"Workflow\"}",
    //                                                   "attached_by": null,
    //                                                   "attached_at": "2026-07-22 11:08:19.242164+00:00"
    //                                               }
    //                                           ]
    //                                       }
    //                                   ],
    //                                   "attached_entities": []
    //                               },
    //                               {
    //                                   "id": 14,
    //                                   "parent_id": 2,
    //                                   "name": "Distribution",
    //                                   "slug": "distribution",
    //                                   "description": "Electrical distribution functions",
    //                                   "depth": 3,
    //                                   "sort_order": 200,
    //                                   "status": "active",
    //                                   "metadata": "{\"displayName\": \"Distribution\"}",
    //                                   "created_by": null,
    //                                   "created_at": "2026-07-22 11:08:19.242164+00:00",
    //                                   "updated_at": "2026-07-22 11:08:19.242164+00:00",
    //                                   "archived_at": null,
    //                                   "children": [
    //                                       {
    //                                           "id": 15,
    //                                           "parent_id": 14,
    //                                           "name": "Distribution Planning",
    //                                           "slug": "distribution-planning",
    //                                           "description": "Empty node used to validate successful archive",
    //                                           "depth": 4,
    //                                           "sort_order": 100,
    //                                           "status": "active",
    //                                           "metadata": "{\"displayName\": \"Distribution Planning\"}",
    //                                           "created_by": null,
    //                                           "created_at": "2026-07-22 11:08:19.242164+00:00",
    //                                           "updated_at": "2026-07-22 11:08:19.242164+00:00",
    //                                           "archived_at": null,
    //                                           "children": [],
    //                                           "attached_entities": []
    //                                       }
    //                                   ],
    //                                   "attached_entities": []
    //                               }
    //                           ],
    //                           "attached_entities": []
    //                       }
    //                   ],
    //                   "attached_entities": []
    //               },
    //               {
    //                   "id": 13,
    //                   "parent_id": null,
    //                   "name": "Mechanical",
    //                   "slug": "mechanical",
    //                   "description": "Mechanical engineering functions",
    //                   "depth": 1,
    //                   "sort_order": 200,
    //                   "status": "active",
    //                   "metadata": "{\"displayName\": \"Mechanical\"}",
    //                   "created_by": null,
    //                   "created_at": "2026-07-22 11:08:19.242164+00:00",
    //                   "updated_at": "2026-07-22 11:08:19.242164+00:00",
    //                   "archived_at": null,
    //                   "children": [],
    //                   "attached_entities": [
    //                       {
    //                           "id": 12,
    //                           "owner_service": "Agent",
    //                           "entity_type": "Agent",
    //                           "entity_id": "Agent_4",
    //                           "relation_metadata": "{\"entityType\": \"Agent\", \"description\": \"Provides general mechanical engineering assistance\", \"displayName\": \"Mechanical Engineering Assistant\", \"ownerService\": \"Agent\"}",
    //                           "attached_by": null,
    //                           "attached_at": "2026-07-22 11:08:19.242164+00:00"
    //                       }
    //                   ]
    //               }
    //           ],
    //           "tenant": {
    //               "id": 1,
    //               "code": "marketplace",
    //               "name": "Marketplace",
    //               "description": "Marketplace hierarchy for engineering functions",
    //               "maxDepth": 9,
    //               "status": "active",
    //               "createdBy": null,
    //               "createdAt": "2026-07-22 11:08:19.242164+00:00",
    //               "updatedAt": "2026-07-22 11:08:19.242164+00:00"
    //           }
    //       }
    //   }

  // Fetch asset types for dynamic tabs
  const { data: fetchAssetTypesData } = useQuery(fetchAssetTypesQuery, {
    skip: isConsumerPersona,
  });

  // Dynamic featured tabs based on asset types API
  const featuredTabs = useMemo(() => {
    const assetTypes = fetchAssetTypesData?.fetchAssetTypes?.data || [];

    // Filter to only show asset types where isEnabled is true
    const filteredTypes = assetTypes.filter((type) => type.isEnabled === true);

    // Map to tab format using assetTypeName from API
    const tabs = filteredTypes.map((type) => {
      const tabConfig = ASSET_TYPE_TAB_MAP[type.assetTypeId];
      if (!tabConfig) return null;

      return {
        ...tabConfig,
        assetTypeId: type.assetTypeId,
        assetTypeName: type.assetTypeName || tabConfig.defaultLabel,
        status: type.isActive === true ? "Active" : "Upcoming",
      };
    }).filter(Boolean);


    // Sort by asset type ID to maintain order (agents, mcps, skills, data_products)
    tabs.sort((a, b) => a.assetTypeId - b.assetTypeId);

    // Fallback to default tabs if API returns empty
    if (tabs.length === 0) {
      return [
        { id: "agents", assetTypeName: "Agents", status: "Active" },
        { id: "mcps", assetTypeName: "MCPs", status: "Active" },
        { id: "skills", assetTypeName: "Skills", status: "Upcoming" },
        { id: "data_products", assetTypeName: "Data Products", status: "Active" },
      ];
    }

    return tabs;
  }, [fetchAssetTypesData]);

  useEffect(() => {
    if (!featuredTabs.length) return;

    const firstAvailableTabId = featuredTabs.find((tab) => tab.status !== "Upcoming")?.id || featuredTabs[0]?.id;
    const firstAvailableAssetTypeId = featuredTabs
      .map((tab) => tab.id)
      .find((tabId) => assetTypeOptions.some((option) => option.id === tabId));

    if (!firstAvailableTabId) return;

    const hasSelectedFeaturedTab = featuredTabs.some((tab) => tab.id === featuredTab);
    if (!hasSelectedFeaturedTab) {
      setFeaturedTab(firstAvailableTabId);
    }

    const hasSelectedAssetType = Boolean(firstAvailableAssetTypeId) && featuredTabs.some((tab) => tab.id === assetType);
    if (!hasSelectedAssetType && firstAvailableAssetTypeId) {
      setAssetType(firstAvailableAssetTypeId);
    }
  }, [assetType, featuredTab, featuredTabs]);

  const { data: fetchFavoriteAgentsData, refetch: refetchFavoriteAgents } = useQuery(fetchFavoriteAgentsQuery, {
    variables: { enterpriseId, lang: selectedLanguage },
    skip: isConsumerPersona || !enterpriseId || !selectedLanguage,
  });

  // First page quick load queries (page 1, limit 9/6) - loads fast for immediate display
  const { data: fetchFirstPageAgentData } = useQuery(fetchAgentQuery, {
    variables: fetchFirstPageAgentsVariables,
    skip: isConsumerPersona || !selectedLanguage,
  });

  const { data: fetchFirstPageMcpData } = useQuery(fetchMCPsQuery, {
    variables: fetchFirstPageMcpsVariables,
    skip: isConsumerPersona || !selectedLanguage,
  });

  // Full data queries (page null, limit null) - loads all data in background
  const { data: fetchAllAgentData, loading: fetchAllAgentLoading } = useQuery(fetchAgentQuery, {
    variables: fetchAllAgentsVariables,
    skip: isConsumerPersona || !selectedLanguage || hasCatalogFilter,
  });

  const { data: fetchAllMcpData, loading: fetchAllMcpLoading } = useQuery(fetchMCPsQuery, {
    variables: fetchAllMcpsVariables,
    skip: isConsumerPersona || !selectedLanguage || hasCatalogFilter,
  });

  useEffect(() => {
    if (tenantTreeData?.getTenantTree?.statusCode === 200) {
      const tenantTree = parseTenantTree(tenantTreeData?.getTenantTree?.treeJson);
      setTreeJson(tenantTree);
    }
  },[tenantTreeData]);

  const totalAgentCount = useMemo(() => {
    const count = fetchAgentData?.fetchAgents?.totalCount;
    return typeof count === "number" ? count : 0;
  }, [fetchAgentData]);

  const allAgentsData = useMemo(
    () => normalizeAgentsData(fetchAllAgentData?.fetchAgents?.data || fetchAgentData?.fetchAgents?.data),
    [fetchAllAgentData, fetchAgentData],
  );
  const allMcpsData = useMemo(
    () => normalizeMcpsData(fetchAllMcpData?.fetchMCPs?.data),
    [fetchAllMcpData],
  );

  // First page quick data (for fast initial display)
  const firstPageAgentsData = useMemo(
    () => normalizeAgentsData(fetchFirstPageAgentData?.fetchAgents?.data),
    [fetchFirstPageAgentData],
  );
  const firstPageMcpsData = useMemo(
    () => normalizeMcpsData(fetchFirstPageMcpData?.fetchMCPs?.data),
    [fetchFirstPageMcpData],
  );
  const allSkillsData = useMemo(
    () => normalizeSkillsData(fetchSkillsData?.fetchSkills?.data),
    [fetchSkillsData],
  );

  const allDataProductsData = useMemo(() => {
    const apiData = normalizeDataProductsData(fetchDataProductsData?.fetchDataProducts?.data);
    return apiData.length > 0 ? apiData : [];
  }, [fetchDataProductsData]);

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
      heroSelectShell: hasBrandColors ? "" : "bg-[linear-gradient(90deg,#53c0c8_0%,#d5a84d_100%)]",
      heroSelectShellStyle: hasBrandColors ? { background: grad(90) } : undefined,
      heroSelectButton: "bg-white/95 text-[hsl(183_43%_18%)] shadow-[0_8px_22px_rgba(214,227,232,0.18)]",
      heroSearchShell: "bg-white shadow-[0_8px_22px_rgba(214,227,232,0.18)]",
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
      whyCardShell: hasBrandColors ? `shadow-[0_10px_26px_rgba(218,226,231,0.14)]` : "bg-[linear-gradient(180deg,#74cdd2_0%,#e4bc67_100%)] shadow-[0_10px_26px_rgba(218,226,231,0.14)]",
      whyCardShellStyle: hasBrandColors ? { background: grad(180) } : undefined,
      whyCardSurface: "bg-white",
      whyCardIcon: hasBrandColors ? "" : "bg-[#edf5f1] text-[#66beb8]",
      whyCardIconStyle: hasBrandColors ? { background: `${brandPrimary}1a`, color: brandPrimary } : undefined,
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
      heroSelectShell: hasBrandColors ? "" : "bg-[linear-gradient(90deg,rgba(83,192,200,0.95)_0%,rgba(213,168,77,0.9)_100%)]",
      heroSelectShellStyle: hasBrandColors ? { background: gradAlpha(90, 0.95, 0.9) } : undefined,
      heroSelectButton: "bg-[hsl(183_30%_12%)] text-[hsl(0_0%_96%)] shadow-[0_10px_28px_rgba(5,18,20,0.34)]",
      heroSearchShell: "bg-[hsl(183_31%_10%)] shadow-[0_12px_32px_rgba(4,15,17,0.38)]",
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
      whyCardShell: hasBrandColors ? `shadow-[0_14px_28px_rgba(4,16,18,0.34)]` : "bg-[linear-gradient(180deg,rgba(116,205,210,0.72)_0%,rgba(228,188,103,0.66)_100%)] shadow-[0_14px_28px_rgba(4,16,18,0.34)]",
      whyCardShellStyle: hasBrandColors ? { background: gradAlpha(180, 0.72, 0.66) } : undefined,
      whyCardSurface: "bg-[hsl(183_30%_12%)]",
      whyCardIcon: hasBrandColors ? "" : "bg-[hsl(183_24%_18%)] text-[hsl(174_40%_65%)]",
      whyCardIconStyle: hasBrandColors ? { background: `${brandPrimary}2e`, color: brandPrimary } : undefined,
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

  // Get catalog section name when only category is selected (no specific item)
  const selectedCatalogSectionName = !hasNodeFilter && sidebarFilter.category != null && !sidebarFilter.value
    ? catalogSections.find((section) => Number(section?.catalogId) === Number(sidebarFilter.category))?.catalogName
    : null;

  const filterLabel = hasNodeFilter
    ? (sidebarFilter.value || null)
    : sidebarFilter.value
      ? `${filterCategoryLabel}: ${sidebarFilter.value}`
    : selectedCatalogSectionName
      ? selectedCatalogSectionName
      : null;
  const isSearchLoading = Boolean(activeSearchQuery) && SearcgAgentLoading;
  const isSearchEmpty = Boolean(activeSearchQuery)
    && searchTriggered
    && !SearcgAgentLoading
    && searchCatalogData?.catalogSearch?.statusCode === 200
    && searchIds.length === 0;
  const onClearFilter = () => setSidebarFilter(EMPTY_FILTER);
  const onClearActiveFilters = () => setActiveFilters([]);

  useEffect(() => {
    dispatch(setRefetchAllAgents(refetchAllAgents));
    dispatch(setRefetchAllMcps(refetchAllMcps));
    dispatch(setRefetchAllSkills(refetchAllSkills));
    dispatch(setRefetchAllDataProducts(refetchAllDataProducts));
  }, [dispatch, refetchAllAgents, refetchAllMcps, refetchAllSkills, refetchAllDataProducts]);

  useEffect(() => {
    if (fetchFavoriteAgentsData?.fetchFavoriteAgents?.statusCode === 200) {
      dispatch(setSelectedFavorite(fetchFavoriteAgentsData?.fetchFavoriteAgents?.data?.favoriteAssets ?? []));
    }
  }, [dispatch, fetchFavoriteAgentsData]);

  const effectiveLandingFilters = useMemo(() => {
    if (Array.isArray(activeFilters) && activeFilters.length > 0) {
      return activeFilters.filter((filter) => filter && filter.category != null && (filter.catalogDataId != null || filter.value != null));
    }
    if (sidebarFilter?.category != null) {
      return [sidebarFilter];
    }
    return [];
  }, [activeFilters, sidebarFilter]);

  // For landing page, show loading only if:
  // - Not in search mode AND agent data is loading AND not MCPs tab
  // - AND we don't have first page data available for quick display
  const hasFirstPageQuickData = landingPage === 1 && !activeSearchQuery && effectiveLandingFilters.length === 0 && firstPageAgentsData.length > 0;
  const isAgentResultsLoading = !isSearchLoading && fetchAgentLoading && featuredTab !== "mcps" && !hasFirstPageQuickData;

  const landingAgentResults = useMemo(() => {
    // Determine if we should use first page data for quick display
    const hasNoFilters = effectiveLandingFilters.length === 0;
    const hasNoSearch = !activeSearchQuery;
    const isOnFirstPage = landingPage === 1;
    const fullDataNotLoaded = fetchAllAgentLoading || allAgentsData.length === 0;
    const firstPageDataAvailable = firstPageAgentsData.length > 0;

    // Use first page data for quick display when:
    // - On page 1, no filters, no search
    // - Full data is not yet loaded
    // - First page data is available
    if (isOnFirstPage && hasNoFilters && hasNoSearch && fullDataNotLoaded && firstPageDataAvailable) {
      return firstPageAgentsData;
    }

    // Use full data once loaded
    let nextAgents = Array.isArray(allAgentsData) ? allAgentsData : [];

    if (effectiveLandingFilters.length > 0) {
      nextAgents = nextAgents.filter((asset) => effectiveLandingFilters.some((filter) => matchesAssetFilter(asset, filter)));
    }

    if (activeSearchQuery) {
      if (searchIds.length === 0) return [];
      const agentMap = new Map(nextAgents.map((asset) => [String(asset?.asset_id || "").trim(), asset]));
      return searchIds.map((id) => agentMap.get(String(id || "").trim())).filter(Boolean);
    }

    return nextAgents;
  }, [activeSearchQuery, allAgentsData, effectiveLandingFilters, searchIds, landingPage, fetchAllAgentLoading, firstPageAgentsData]);

  const landingMcpResults = useMemo(() => {
    // Determine if we should use first page data for quick display
    const hasNoFilters = effectiveLandingFilters.length === 0;
    const hasNoSearch = !activeSearchQuery;
    const isOnFirstPage = landingMcpPage === 1;
    const fullDataNotLoaded = fetchAllMcpLoading || allMcpsData.length === 0;
    const firstPageDataAvailable = firstPageMcpsData.length > 0;

    // Use first page data for quick display when:
    // - On page 1, no filters, no search
    // - Full data is not yet loaded
    // - First page data is available
    if (isOnFirstPage && hasNoFilters && hasNoSearch && fullDataNotLoaded && firstPageDataAvailable) {
      return firstPageMcpsData;
    }

    // Use full data once loaded
    let nextMcps = Array.isArray(allMcpsData) ? allMcpsData : [];

    if (effectiveLandingFilters.length > 0) {
      nextMcps = nextMcps.filter((asset) => effectiveLandingFilters.some((filter) => matchesAssetFilter(asset, filter)));
    }

    if (activeSearchQuery) {
      if (searchIds.length === 0) return [];
      const mcpMap = new Map(nextMcps.map((asset) => [String(asset?.asset_id || "").trim(), asset]));
      return searchIds.map((id) => mcpMap.get(String(id || "").trim())).filter(Boolean);
    }

    return nextMcps;
  }, [activeSearchQuery, allMcpsData, effectiveLandingFilters, searchIds, landingMcpPage, fetchAllMcpLoading, firstPageMcpsData]);

  const landingSkillResults = useMemo(() => {
    let nextSkills = Array.isArray(allSkillsData) ? allSkillsData : [];

    if (effectiveLandingFilters.length > 0) {
      nextSkills = nextSkills.filter((asset) => effectiveLandingFilters.some((filter) => matchesAssetFilter(asset, filter)));
    }

    if (activeSearchQuery) {
      if (searchIds.length === 0) return [];
      const skillMap = new Map(nextSkills.map((asset) => [String(asset?.asset_id || "").trim(), asset]));
      return searchIds.map((id) => skillMap.get(String(id || "").trim())).filter(Boolean);
    }

    return nextSkills;
  }, [activeSearchQuery, allSkillsData, effectiveLandingFilters, searchIds]);

  const landingDataProductResults = useMemo(() => {
    let nextDataProducts = Array.isArray(allDataProductsData) ? allDataProductsData : [];

    if (effectiveLandingFilters.length > 0) {
      nextDataProducts = nextDataProducts.filter((asset) => effectiveLandingFilters.some((filter) => matchesAssetFilter(asset, filter)));
    }

    if (activeSearchQuery) {
      if (searchIds.length === 0) return [];
      const dataProductMap = new Map(nextDataProducts.map((asset) => [String(asset?.asset_id || "").trim(), asset]));
      return searchIds.map((id) => dataProductMap.get(String(id || "").trim())).filter(Boolean);
    }

    return nextDataProducts;
  }, [activeSearchQuery, allDataProductsData, effectiveLandingFilters, searchIds]);

  const landingCombinedResults = useMemo(() => interleaveAssets(landingAgentResults, landingMcpResults), [landingAgentResults, landingMcpResults]);

  const landingPageSize = featuredTab === "mcps"
    ? LANDING_MCP_PAGE_SIZE
    : featuredTab === "skills"
      ? LANDING_SKILL_PAGE_SIZE
      : featuredTab === "data_products"
        ? LANDING_DATA_PRODUCT_PAGE_SIZE
        : LANDING_AGENT_PAGE_SIZE;

  // Get total count from API for pagination (use first page API totalCount when full data not loaded yet)
  const firstPageAgentTotalCount = fetchFirstPageAgentData?.fetchAgents?.totalCount ?? 0;
  const firstPageMcpTotalCount = fetchFirstPageMcpData?.fetchMCPs?.totalCount ?? 0;

  // Use API totalCount for pagination when showing first page data, otherwise use actual data length
  const landingTotalItems = useMemo(() => {
    const hasNoFilters = effectiveLandingFilters.length === 0;
    const hasNoSearch = !activeSearchQuery;

    if (featuredTab === "agents") {
      // If showing first page quick data, use API totalCount for correct pagination
      if (hasNoFilters && hasNoSearch && fetchAllAgentLoading && firstPageAgentTotalCount > 0) {
        return firstPageAgentTotalCount;
      }
      return landingAgentResults.length;
    }
    if (featuredTab === "mcps") {
      // If showing first page quick data, use API totalCount for correct pagination
      if (hasNoFilters && hasNoSearch && fetchAllMcpLoading && firstPageMcpTotalCount > 0) {
        return firstPageMcpTotalCount;
      }
      return landingMcpResults.length;
    }
    if (featuredTab === "skills") {
      return landingSkillResults.length;
    }
    if (featuredTab === "data_products") {
      return landingDataProductResults.length;
    }
    return landingCombinedResults.length;
  }, [featuredTab, effectiveLandingFilters, activeSearchQuery, fetchAllAgentLoading, fetchAllMcpLoading, firstPageAgentTotalCount, firstPageMcpTotalCount, landingAgentResults.length, landingMcpResults.length, landingDataProductResults.length, landingCombinedResults.length]);

  const landingTotalPages = Math.max(1, Math.ceil(Number(landingTotalItems || 0) / Number(landingPageSize || 1)));
  const landingCurrentPage = Math.min(
    Math.max(Number((featuredTab === "mcps" ? landingMcpPage : featuredTab === "skills" ? landingSkillPage : featuredTab === "data_products" ? landingDataProductPage : landingPage) || 1), 1),
    landingTotalPages,
  );

  const featuredAssets = useMemo(() => {
    const start = (landingCurrentPage - 1) * landingPageSize;
    if (featuredTab === "agents") {
      return landingAgentResults.slice(start, start + landingPageSize).map((asset) => ({ type: "agents", asset }));
    }
    if (featuredTab === "mcps") {
      return landingMcpResults.slice(start, start + landingPageSize).map((asset) => ({ type: "mcps", asset }));
    }
    if (featuredTab === "skills") {
      return landingSkillResults.slice(start, start + landingPageSize).map((asset) => ({ type: "skills", asset }));
    }
    if (featuredTab === "data_products") {
      return landingDataProductResults.slice(start, start + landingPageSize).map((asset) => ({ type: "data_products", asset }));
    }
    return landingCombinedResults.slice(start, start + landingPageSize);
  }, [featuredTab, landingAgentResults, landingCombinedResults, landingCurrentPage, landingDataProductResults, landingMcpResults, landingPageSize, landingSkillResults]);

  const landingPaginationItems = useMemo(() => {
    if (landingTotalPages <= 7) return Array.from({ length: landingTotalPages }, (_, index) => index + 1);
    if (landingCurrentPage <= 4) return [1, 2, 3, 4, 5, "ellipsis", landingTotalPages];
    if (landingCurrentPage >= landingTotalPages - 3) {
      return [1, "ellipsis", landingTotalPages - 4, landingTotalPages - 3, landingTotalPages - 2, landingTotalPages - 1, landingTotalPages];
    }
    return [1, "ellipsis", landingCurrentPage - 1, landingCurrentPage, landingCurrentPage + 1, "ellipsis", landingTotalPages];
  }, [landingCurrentPage, landingTotalPages]);

  useEffect(() => {
    if (!activeSearchQuery || !searchTriggered) return;
    if (fetchAgentLoading || fetchMcpLoading || fetchSkillsLoading || fetchDataProductsLoading || SearcgAgentLoading) return;

    const hasAgentResults = landingAgentResults.length > 0;
    const hasMcpResults = landingMcpResults.length > 0;
    const hasSkillResults = landingSkillResults.length > 0;
    const hasDataProductResults = landingDataProductResults.length > 0;

    if (
      (featuredTab === "agents" && hasAgentResults)
      || (featuredTab === "mcps" && hasMcpResults)
      || (featuredTab === "skills" && hasSkillResults)
      || (featuredTab === "data_products" && hasDataProductResults)
    ) {
      return;
    }

    if (hasAgentResults) {
      setFeaturedTab("agents");
      return;
    }
    if (hasMcpResults) {
      setFeaturedTab("mcps");
      return;
    }
    if (hasSkillResults) {
      setFeaturedTab("skills");
      return;
    }
    if (hasDataProductResults) {
      setFeaturedTab("data_products");
    }
  }, [
    activeSearchQuery,
    fetchAgentLoading,
    fetchMcpLoading,
    fetchSkillsLoading,
    fetchDataProductsLoading,
    landingAgentResults.length,
    landingMcpResults.length,
    landingSkillResults.length,
    landingDataProductResults.length,
    SearcgAgentLoading,
    searchTriggered,
  ]);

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

    // Use full data from Redux and filter client-side when category filter is active
    const sourceData = allAgentsData || [];

    if (hasCatalogFilter) {
      // Client-side filtering using Redux data
      const filteredData = sourceData.filter(asset => matchesCatalogFilter(asset, sidebarFilter));
      setFiltered(filteredData);
      return;
    }

    // No filter - use paginated data or all data
    if (fetchAgentData?.fetchAgents?.statusCode === 200) {
      const pageAgents = normalizeAgentsData(fetchAgentData?.fetchAgents?.data);
      setFiltered(pageAgents);
      return;
    }

    setFiltered(sourceData);
  }, [fetchAgentData, isConsumerPersona, persona, allAgentsData, hasCatalogFilter, hasNodeFilter, sidebarFilter]);

  useEffect(() => {
    if (fetchAllAgentData?.fetchAgents?.statusCode === 200) {
      dispatch(setAllAssetsDetails(allAgentsData));
    }
  }, [allAgentsData, dispatch, fetchAllAgentData]);

  useEffect(() => {
    if (fetchAllMcpData?.fetchMCPs?.statusCode === 200) {
      dispatch(setAllMcpDetails(allMcpsData));
    }
  }, [allMcpsData, dispatch, fetchAllMcpData]);

  useEffect(() => {
    if (fetchDataProductsData?.fetchDataProducts?.statusCode === 200) {
      dispatch(setAllDataProductDetails(allDataProductsData));
    }
  }, [allDataProductsData, dispatch, fetchDataProductsData]);

  useEffect(() => {
    if (fetchSkillsData?.fetchSkills?.statusCode === 200) {
      dispatch(setAllSkillDetails(allSkillsData));
    }
  }, [allSkillsData, dispatch, fetchSkillsData]);

  // Store search results from API for use in filtering
  useEffect(() => {
    if (searchCatalogData?.catalogSearch?.statusCode === 200) {
      setSearchData(searchCatalogData.catalogSearch.searchResult || []);
    }
  }, [searchCatalogData]);

  useEffect(() => {
    if (!searchText || searchText.trim() === "") {
      setSearchTriggered(false);
    }
  }, [searchText]);

  useEffect(() => {
    setSidebarFilter(EMPTY_FILTER);
    setActiveFilters([]);
    setRunningAgent(null);
    setAgentPage(1);
    setLandingPage(1);
    setLandingMcpPage(1);
    setLandingSkillPage(1);
    setLandingDataProductPage(1);
    setSearchText("");
    setSearchData([]);
    setSearchTriggered(false);
    setFeaturedTab("agents");
    setAssetType("agents");
    setMarketplaceView("agents");
  }, [persona]);

  useEffect(() => {
    setAgentPage(1);
  }, [selectedLanguage, sidebarFilter.category, sidebarFilter.catalogDataId, sidebarFilter.nodeId]);

  useEffect(() => {
    setLandingPage(1);
    setLandingMcpPage(1);
    setLandingSkillPage(1);
    setLandingDataProductPage(1);
  }, [activeFilters, activeSearchQuery, featuredTab, selectedLanguage, sidebarFilter.catalogDataId, sidebarFilter.category, sidebarFilter.nodeId]);

  useEffect(() => {
    if (featuredTab === "mcps") {
      if (landingMcpPage > landingTotalPages) setLandingMcpPage(landingTotalPages);
      return;
    }
    if (featuredTab === "skills") {
      if (landingSkillPage > landingTotalPages) setLandingSkillPage(landingTotalPages);
      return;
    }
    if (featuredTab === "data_products") {
      if (landingDataProductPage > landingTotalPages) setLandingDataProductPage(landingTotalPages);
      return;
    }
    if (landingPage > landingTotalPages) setLandingPage(landingTotalPages);
  }, [featuredTab, landingDataProductPage, landingMcpPage, landingPage, landingSkillPage, landingTotalPages]);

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

  const clearSearch = React.useCallback(() => {
    setSearchText("");
    setSearchData([]);
    setSearchTriggered(false);
  }, []);

  const triggerSearch = React.useCallback((query) => {
    const nextQuery = typeof query === "string" ? query : searchText;
    const trimmedQuery = nextQuery.trim();
    setSearchTriggered(Boolean(trimmedQuery));
    if (trimmedQuery) {
      // Call search API to get matching asset IDs (filtering done client-side from Redux)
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
    const preferredView = featuredTab === "mcps"
      ? "mcps"
      : featuredTab === "agents"
        ? "agents"
        : assetType === "mcps"
          ? "mcps"
          : "agents";

    const prefillFilters = sidebarFilter?.value
      ? [sidebarFilter]
      : (Array.isArray(activeFilters) && activeFilters.length > 0 ? activeFilters : []);

    setMarketplaceView(preferredView);
    navigate(exploreMarketplacePath, {
      state: {
        view: preferredView,
        prefillFilter: prefillFilters[0] || null,
        prefillFilters,
      },
    });
  };

  const handleCategoryChip = (item) => {
    const nextFilter = sidebarFilter.category === activeCatalogSection?.catalogId && sidebarFilter.catalogDataId === item.catalogDataId
      ? EMPTY_FILTER
      : { category: activeCatalogSection?.catalogId, value: item.catalogDataName, catalogDataId: item.catalogDataId, nodeId: null, nodeIds: [] };
    setActiveFilters([]);
    setSidebarFilter(nextFilter);
    setFeaturedTab("agents");
    scrollToSection("featured-agents-section");
  };

  const handleSidebarCatalogSelect = React.useCallback((nextFilter) => {
    setActiveFilters([]);
    setSidebarFilter({
      category: nextFilter?.category ?? null,
      value: nextFilter?.value ?? null,
      catalogDataId: nextFilter?.catalogDataId ?? null,
      nodeId: nextFilter?.nodeId ?? null,
      nodeIds: Array.isArray(nextFilter?.nodeIds) ? nextFilter.nodeIds : [],
    });

    if (!isDetailsRoute) {
      scrollToSection("featured-agents-section");
    }
  }, [isDetailsRoute]);

  const handleAssetDetails = (asset, type) => {
    const [, routeRoot] = location.pathname.split("/");
    const detailsPath = routeRoot ? `/${routeRoot}/details/${asset.asset_id}` : `/details/${asset.asset_id}`;
    navigate(detailsPath, { state: { from: location.pathname, view: type } });
  };

  const handleSkillDownload = async (asset) => {
    const repoUrl = asset?.repo_url || asset?.repoUrl;
    const branch = asset?.branch || "main";
    const skillName = asset?.name || asset?.asset_name;

    if (!repoUrl) return;

    try {
      const { data } = await cloneAndDownload({
        variables: { skillName, branch },
      });

      const result = data?.cloneAndDownloadRepo;
      if (!result?.success) throw new Error(result?.error || "Download failed");

      const bytes = Uint8Array.from(atob(result.fileContent), (c) => c.charCodeAt(0));
      const blob = new Blob([bytes], { type: "application/zip" });
      const url = window.URL.createObjectURL(blob);

      const downloadName = (asset?.name || asset?.asset_name || "repository")
        .replace(/[<>:"/\\|?*\x00-\x1F]/g, "_")
        .trim();
      const link = document.createElement("a");
      link.href = url;
      link.download = downloadName.endsWith(".zip") ? downloadName : `${downloadName}.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error("Download failed", {
        // description: err?.message || "Could not download repository",
        duration: 10000,
        closeButton: false,
        position: "bottom-right",
        classNames: {
          toast:
            "group-[.toaster]:!bg-red-100/90 group-[.toaster]:!border-red-300/70 group-[.toaster]:!text-red-900 group-[.toaster]:backdrop-blur-md",
          description: "group-[.toast]:!text-red-800/85",
        },
      });
    }
  };

  const handleRunAgent = async (asset) => {
    try {
      await runAgentFlow({
        agent: asset,
        enterpriseId,
        dispatch,
        onRunNoUi: setRunningAgent,
      });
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

  return (
    <>
      <div data-ppl-theme={theme} className={`relative isolate flex h-screen overflow-hidden ${tokens.pageBg} font-sans transition-colors duration-300 riai-background`}>
        <header className={`fixed inset-x-0 top-0 z-50 backdrop-blur-md ${landingTheme.header}`}>
          <div className="flex h-[54px] items-center justify-between  lg:px-8" style={{ paddingLeft: 0 }}>
            <BrandMark sidebarOffset={sidebarCollapsed ? 60 : 270} light={light} sidebarCollapsed={sidebarCollapsed} />

            <div className="ml-auto flex items-center gap-1.5">
              {/* <button
                  type="button"
                  title={tr("common.search", { defaultValue: "Search" })}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${tokens.textSecondary} transition-colors ${landingTheme.topControlHover}`}
                >
                  <Search className="h-[16px] w-[16px]" />
                </button> */}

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
                {/* Old className: "w-40 rounded-2xl" */}
                <DropdownMenuContent
                  align="end"
                  className={`w-40 rounded-2xl p-0 overflow-hidden ${light ? "" : "border-[hsl(183_26%_20%)] bg-[hsl(183_31%_12%)] text-[hsl(0_0%_96%)] shadow-[0_16px_36px_rgba(4,16,18,0.42)]"}`}
                >
                  {[
                    { id: "light", label: tr("ppl.theme.light", { defaultValue: "Light" }), icon: Sun },
                    { id: "dark", label: tr("ppl.theme.dark", { defaultValue: "Dark" }), icon: Moon },
                  ].map((option) => (
                    <DropdownMenuItem
                      key={option.id}
                      onClick={() => setTheme(option.id)}
                      /* Old className: "cursor-pointer px-4 py-2 hover:bg-[#53c0c8] focus:bg-[#53c0c8] text-[#232946] hover:text-[#232946] focus: text-[#232946] ${theme === option.id ? 'font-medium' : 'font-normal'}" */
                      className={`cursor-pointer px-4 py-2 ${theme === option.id ? "font-medium" : "font-normal"} ${light ? "hover:bg-[#53c0c8] focus:bg-[#53c0c8] text-[#232946] hover:text-[#232946] focus:text-[#232946]" : "text-[hsl(0_0%_96%)] focus:bg-[hsl(183_30%_16%)] focus:text-[hsl(0_0%_100%)]"}`}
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
                    <span className="text-sm font-medium uppercase">{currentLanguageOption.shortLabel}</span>
                  </button>
                </DropdownMenuTrigger>
                {/* Old className: "w-52 rounded-2xl p-0 overflow-hidden" */}
                <DropdownMenuContent
                  align="end"
                  className={`w-52 rounded-2xl p-0 overflow-hidden ${light ? "" : "border-[hsl(183_26%_20%)] bg-[hsl(183_31%_12%)] text-[hsl(0_0%_96%)] shadow-[0_16px_36px_rgba(4,16,18,0.42)]"}`}
                >
                  {/* Old className: "px-4 py-3 text-sm font-medium" */}
                  <DropdownMenuLabel className={`px-4 py-3 text-sm font-medium ${light ? "" : "text-[hsl(174_12%_64%)]"}`}>
                    {tr("changeLanguage", { defaultValue: "Language" })}
                  </DropdownMenuLabel>
                  {/* Old className: default separator */}
                  <DropdownMenuSeparator className={light ? "" : "bg-[hsl(183_26%_18%)]"} />
                  {languageOptions.map((option) => (
                    <DropdownMenuItem
                      key={option.id}
                      onClick={() => i18n.changeLanguage(option.id)}
                      /* Old className: "cursor-pointer px-4 py-2.5 text-[#232946] hover:bg-[#53c0c8] hover:text-white focus:bg-[#53c0c8] focus:text-white ${currentLanguage === option.id ? 'font-medium' : 'font-normal'}" */
                      className={`cursor-pointer px-4 py-2.5 ${currentLanguage === option.id ? "font-medium" : "font-normal"} ${light ? "text-[#232946] hover:bg-[#53c0c8] hover:text-white focus:bg-[#53c0c8] focus:text-white" : "text-[hsl(0_0%_96%)] focus:bg-[hsl(183_30%_16%)] focus:text-[hsl(0_0%_100%)]"}`}
                    >
                      <span>{option.label}</span>
                      {currentLanguage === option.id && <CheckCircle2 className="ml-auto h-4 w-4" style={{ color: themeAccent.color }} />}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <button
                className={`relative flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${landingTheme.bellButton}`}
                style={{ pointerEvents: "none" }}
                title={tr("common.comingSoon", { defaultValue: "Coming soon" })}
                type="button"
              >
                <Bell className="h-[18px] w-[18px]" />
              </button>
            </div>
          </div>
        </header>

        <ReInventedSidebar
          persona={persona}
          collapsed={sidebarCollapsed}
          setCollapsed={setSidebarCollapsed}
          catalogSections={catalogSections}
          activeFilter={sidebarFilter}
          activeFilters={activeFilters}
          onCatalogSelect={handleSidebarCatalogSelect}
          treeJson={treeJson}
        />

        <div ref={mainScrollRef} className={`ppl-scrollbar relative min-h-0 flex-1 overflow-auto pt-[54px] transition-all duration-300 ${sidebarCollapsed ? "ml-[60px]" : "ml-[300px]"}`}>
          {showMarketplaceLanding ? (
            <main className="relative z-10">
              <section className="relative overflow-hidden px-6 pb-12 pt-16 md:px-10 lg:px-12 lg:pt-20">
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
                  {brandConfig.banner_image?.src && <BrandBanner />}
                </div>
                <div className="relative z-10 mx-auto flex max-w-[1220px] flex-col items-center text-center">
                  <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    className="mx-auto max-w-[940px]"
                  >
                    <div className="text-[0.82rem] font-semibold uppercase tracking-[0.03em] inline-block bg-[linear-gradient(90deg,#4ebdc7_0%,#61c1bf_28%,#86b88c_48%,#99b67d_58%,#b8ae67_78%,#d29c30_100%)] bg-clip-text text-transparent"
                      style={brandConfig.banner_image?.text_color ? { background: "none", WebkitTextFillColor: brandConfig.banner_image.text_color, color: brandConfig.banner_image.text_color } : undefined}
                    >
                      {tr("ppl.reinventedLanding.hero.bannerLabel", { defaultValue: "AI AGENT MARKETPLACE" })}
                    </div>
                    <h1 className={`mt-3 text-[2.1rem] font-semibold leading-[1.08] tracking-[-0.03em] md:text-[2.1rem] ${light ? "text-[#121417]" : "text-[hsl(0_0%_96%)]"}`}
                      style={brandConfig.banner_image?.text_color ? { color: brandConfig.banner_image.text_color } : undefined}
                    >
                      {tr("ppl.reinventedLanding.hero.titleLine1", { defaultValue: "Discover enterprise-ready" })}
                    </h1>
                    <div className="mt-2 text-[2rem] font-normal leading-[1.14] tracking-[-0.03em] text-[#70767d] md:text-[2rem]">
                      <span className="inline-block bg-[linear-gradient(90deg,#4ebdc7_0%,#61c1bf_28%,#86b88c_48%,#99b67d_58%,#b8ae67_78%,#d29c30_100%)] bg-clip-text text-transparent"
                        style={brandConfig.banner_image?.text_color ? { color: brandConfig.banner_image.text_color } : undefined}>
                        {tr("ppl.reinventedLanding.hero.titleLine2Accent", { defaultValue: "Agents," })}
                      </span>
                      <span>{" "}</span>
                      <span style={brandConfig.banner_image?.text_color ? { color: brandConfig.banner_image.text_color } : undefined}>
                        {tr("ppl.reinventedLanding.hero.titleLine2Rest", { defaultValue: "Workflows and MCP’s, all in one place" })}
                      </span>
                    </div>
                    <p
                      className="mx-auto mt-5 max-w-[640px] whitespace-pre-line text-[1rem] leading-[1.45] text-[#67727b] md:text-[1rem]"
                      style={brandConfig.banner_image?.text_color ? { color: brandConfig.banner_image.text_color } : undefined}
                    >
                      {tr("ppl.reinventedLanding.hero.subtitle", { defaultValue: "Agent Marketplace is your place to discover, activate, and manage\ntrusted agents, MCP and skills across Accenture" })}
                    </p>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.55, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
                    className="mx-auto mt-10 flex w-full max-w-[600px] flex-col gap-3 md:flex-row md:items-center"
                  >
                    {/* <DropdownMenu open={assetTypeMenuOpen} onOpenChange={setAssetTypeMenuOpen}>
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
                            <ChevronDown className={`h-[18px] w-[18px] text-[#c8ab57] transition-transform duration-200 ${assetTypeMenuOpen ? "rotate-180" : "rotate-0"}`} />
                          </button>
                        </div>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" sideOffset={10} className="w-[210px] rounded-[20px] p-2">
                        {assetTypeOptions.map((option) => (
                          <DropdownMenuItem
                            key={option.id}
                            onClick={() => {
                              setAssetType(option.id);
                              setFeaturedTab(option.id === "mcps" ? "mcps" : "agents");
                              setAssetTypeMenuOpen(false);
                            }}
                            className={`cursor-pointer hover:bg-[#53c0c8] focus:bg-[#53c0c8] text-[#232946] hover:text-[#232946] focus:text-[#232946] ${assetType === option.id ? "font-medium" : "font-normal"}`}
                          >
                            {tr(option.labelKey, { defaultValue: option.defaultLabel })}
                            {assetType === option.id && <CheckCircle2 className="ml-auto h-4 w-4" style={{ color: themeAccent.color }} />}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu> */}

                    <div
                      className={`relative flex-1 rounded-[12px] p-px ${hasBrandColors ? "" : "bg-[linear-gradient(90deg,#53c0c8_0%,#d5a84d_100%)]"}`}
                      style={hasBrandColors ? { background: grad(90) } : undefined}
                    >
                      <div className={`relative overflow-hidden rounded-[11px] ${landingTheme.heroSearchShell}`}>
                        <Search className={`absolute left-6 top-1/2 h-6 w-6 -translate-y-1/2 ${landingTheme.heroSearchIcon}`} />
                        <input
                          type="text"
                          placeholder={tr("common.search", { defaultValue: "Search" })}
                          value={searchText}
                          onChange={(event) => setSearchText(event.target.value)}
                          onKeyDown={handleHeroSearch}
                          className={`h-[55px] w-full bg-transparent pl-[58px] pr-14 text-[16px] focus:outline-none ${landingTheme.heroSearchInput}`}
                        />
                        {searchText && (
                          <button
                            type="button"
                            onClick={clearSearch}
                            className={`absolute right-4 top-1/2 -translate-y-1/2 hover:opacity-70 ${landingTheme.heroSearchClear}`}
                          >
                            <XCircle className="h-5 w-5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </motion.div>

                  {/* <motion.div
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
                  </motion.div> */}
                </div>
              </section>

              <div className="mx-auto -mt-1 max-w-[1220px] px-6 md:px-10 lg:px-12">
                <div className={`h-px ${landingTheme.divider}`} />
              </div>

              <section
                id="featured-agents-section"
                className="px-6 pb-10 pt-6 md:px-10 md:pt-8 lg:px-12"
                style={landingTheme.featuredSectionStyle}
              >
                <div className="mx-auto max-w-[1220px]">
                  <div className="text-center">
                    <h2
                      className={`inline-block bg-clip-text text-transparent md:text-[2rem] ${hasBrandColors ? "" : "bg-[linear-gradient(90deg,#4ebdc7_0%,#61c1bf_28%,#86b88c_48%,#99b67d_58%,#b8ae67_78%,#d29c30_100%)]"}`}
                      style={hasBrandColors ? { background: grad(90), WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" } : undefined}
                    >
                      {tr("ppl.reinventedLanding.sections.featuredAgents", { defaultValue: "Featured AI Agents & Tools" })}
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
                              if (isUpcoming) return;
                              setFeaturedTab(tab.id);
                              if (assetTypeOptions.some((option) => option.id === tab.id)) {
                                setAssetType(tab.id);
                              }
                            }}
                            className={[
                              "relative pb-3 transition-colors",
                              isActiveTab ? landingTheme.tabActive : landingTheme.tabInactive,
                              isUpcoming ? "cursor-not-allowed opacity-45" : "",
                            ].join(" ")}
                            title={isUpcoming ? tr("common.comingSoon", { defaultValue: "Coming soon" }) : tab.status}
                          >
                            {tab.assetTypeName}
                            {isActiveTab && <span
                              className={`absolute inset-x-0 bottom-0 mx-auto h-[2px] w-10 rounded-full ${hasBrandColors ? "" : "bg-[linear-gradient(90deg,#53c0c8_0%,#d6aa48_100%)]"}`}
                              style={hasBrandColors ? { background: grad(90) } : undefined}
                            />}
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
                      <div className="flex items-center gap-3">
                        <div className={`text-[1.1rem] font-medium ${light ? "text-[#20353a]" : "text-[hsl(0_0%_96%)]"}`}>
                          {tr("ppl.marketplace.title.search", { defaultValue: "Search: {{query}}", query: activeSearchQuery })}
                        </div>
                        <button
                          type="button"
                          onClick={clearSearch}
                          aria-label={tr("common.clear", { defaultValue: "Clear search" })}
                          title={tr("common.clear", { defaultValue: "Clear search" })}
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:opacity-80 ${landingTheme.heroSearchClear}`}
                        >
                          <XCircle className="h-5 w-5" />
                        </button>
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
                  ) : (fetchMcpLoading || fetchSkillsLoading || fetchDataProductsLoading || SearcgAgentLoading) && featuredAssets.length === 0 ? (
                    <div className={`mt-12 text-center text-sm ${landingTheme.loadingText}`}>{tr("ppl.reinventedLanding.sections.loadingFeaturedAssets", { defaultValue: "Loading featured assets..." })}</div>
                  ) : featuredAssets.length === 0 ? (
                    <div className={`mt-12 rounded-[24px] border px-6 py-10 text-center text-sm ${landingTheme.emptyState}`}>
                      {tr("ppl.reinventedLanding.sections.noFeaturedAssets", { defaultValue: "No featured assets available for the selected view." })}
                    </div>
                  ) : (
                    <div className="mt-10 grid gap-6 lg:grid-cols-3">
                      {featuredAssets.map(({ asset, type }) => (
                        <AssetPreviewCard
                          key={`${type}-${asset.asset_id}`}
                          asset={asset}
                          type={type}
                          light={light}
                          isFavorite={selectedFavorite.some((item) => item?.asset_id === asset.asset_id)}
                          onToggleFavorite={handleToggleFavorite}
                          onPrimary={() => handleAssetPrimary(asset, type)}
                          onDetails={() => handleAssetDetails(asset, type)}
                          onDownload={() => handleSkillDownload(asset)}
                        />
                      ))}
                    </div>
                  )}

                  {landingTotalPages > 1 && featuredAssets.length > 0 && (
                    <div className="mt-12 flex justify-center">
                      <Pagination>
                        <PaginationContent className="gap-1">
                          <PaginationItem>
                            <PaginationPrevious
                              href="#featured-agents-section"
                              onClick={(event) => {
                                event.preventDefault();
                                if (landingCurrentPage <= 1) return;
                                if (featuredTab === "mcps") {
                                  setLandingMcpPage(landingCurrentPage - 1);
                                } else if (featuredTab === "skills") {
                                  setLandingSkillPage(landingCurrentPage - 1);
                                } else if (featuredTab === "data_products") {
                                  setLandingDataProductPage(landingCurrentPage - 1);
                                } else {
                                  setLandingPage(landingCurrentPage - 1);
                                }
                              }}
                              className={`mr-1 h-7 rounded-none border-r border-[#d4dbe0] px-2 text-[12px] text-[#4f5f6d] hover:bg-transparent ${landingCurrentPage <= 1 ? "pointer-events-none opacity-50" : ""}`}
                            />
                          </PaginationItem>

                          {landingPaginationItems.map((item, index) => (
                            item === "ellipsis" ? (
                              <PaginationItem key={`ellipsis-${index}`}>
                                <PaginationEllipsis />
                              </PaginationItem>
                            ) : (
                              <PaginationItem key={`page-${item}`}>
                                <PaginationLink
                                  href="#featured-agents-section"
                                  size="icon"
                                  isActive={landingCurrentPage === item}
                                  onClick={(event) => {
                                    event.preventDefault();
                                    if (featuredTab === "mcps") {
                                      setLandingMcpPage(item);
                                    } else if (featuredTab === "skills") {
                                      setLandingSkillPage(item);
                                    } else if (featuredTab === "data_products") {
                                      setLandingDataProductPage(item);
                                    } else {
                                      setLandingPage(item);
                                    }
                                  }}
                                  style={landingCurrentPage === item ? {
                                    border: "2px solid transparent",
                                    backgroundImage: hasBrandColors
                                      ? (light
                                        ? `linear-gradient(#ffffff,#ffffff), ${grad(90)}`
                                        : `linear-gradient(hsl(183 30% 12%),hsl(183 30% 12%)), ${grad(90)}`)
                                      : (light
                                        ? "linear-gradient(#ffffff,#ffffff), linear-gradient(90deg,#53c0c8 0%,#d5a84d 100%)"
                                        : "linear-gradient(hsl(183 30% 12%),hsl(183 30% 12%)), linear-gradient(90deg,#53c0c8 0%,#d5a84d 100%)"),
                                    backgroundOrigin: "border-box",
                                    backgroundClip: "padding-box, border-box",
                                    color: light ? "#2f2947" : "hsl(0 0% 96%)",
                                  } : undefined}
                                  className={landingCurrentPage === item
                                    ? `mx-[1px] h-7 w-7 rounded-full text-[12px] font-semibold ${light ? "text-[#2f2947]" : "text-[hsl(0_0%_96%)]"}`
                                    : "mx-[1px] h-7 w-7 rounded-full bg-transparent text-[12px] text-[#4a5f6c] hover:bg-transparent"}
                                >
                                  {item}
                                </PaginationLink>
                              </PaginationItem>
                            )
                          ))}

                          <PaginationItem>
                            <PaginationNext
                              href="#featured-agents-section"
                              onClick={(event) => {
                                event.preventDefault();
                                if (landingCurrentPage >= landingTotalPages) return;
                                if (featuredTab === "mcps") {
                                  setLandingMcpPage(landingCurrentPage + 1);
                                } else if (featuredTab === "skills") {
                                  setLandingSkillPage(landingCurrentPage + 1);
                                } else if (featuredTab === "data_products") {
                                  setLandingDataProductPage(landingCurrentPage + 1);
                                } else {
                                  setLandingPage(landingCurrentPage + 1);
                                }
                              }}
                              className={`ml-1 h-7 rounded-none border-l border-[#d4dbe0] px-2 text-[12px] text-[#4f5f6d] hover:bg-transparent ${landingCurrentPage >= landingTotalPages ? "pointer-events-none opacity-50" : ""}`}
                            />
                          </PaginationItem>
                        </PaginationContent>
                      </Pagination>
                    </div>
                  )}
                </div>
              </section>

              <div className="mx-auto -mt-1 max-w-[1220px] px-6 md:px-10 lg:px-12">
                <div className={`h-px ${landingTheme.divider}`} />
              </div>

              {/* <section id="featured-categories-section" className={`px-6 py-8 md:px-10 lg:px-12 ${landingTheme.categoriesSection}`}>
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
              </section> */}

              <section
                className="px-6 py-[35px] md:px-10 lg:px-12"
                style={landingTheme.whySectionStyle}
              >
                <div className="mx-auto max-w-[1220px]">
                  <div className="text-center">
                    <h2 className={`inline-block bg-clip-text text-transparent md:text-[2rem] ${hasBrandColors ? "" : "bg-[linear-gradient(90deg,#4ebdc7_0%,#61c1bf_28%,#86b88c_48%,#99b67d_58%,#b8ae67_78%,#d29c30_100%)]"}`}
                      style={hasBrandColors ? { background: grad(90), WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" } : undefined}
                    >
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
                        style={{ pointerEvents: persona !== "engineering" ? "none" : "default" }}
                      >
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] ${hasBrandColors ? "" : "bg-[linear-gradient(135deg,#7bbd67_0%,#69a95c_100%)]"} text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]`}
                          style={hasBrandColors ? { background: grad(135) } : undefined}
                        >
                          <Sparkles className="h-[18px] w-[18px]" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={`block text-[14px] font-medium ${light ? "text-[#1f2937]" : "text-[hsl(0_0%_96%)]"}`}>
                            {tr("ppl.reinventedLanding.register.buttonTitle", { defaultValue: "Register an agent" })}
                          </span>
                          <span className={`mt-1 block text-[12px] leading-[1.45] ${light ? "text-[#4b5563]" : "text-[hsl(174_12%_68%)]"}`}>
                            {tr("ppl.reinventedLanding.register.buttonBody", { defaultValue: "Add custom knowledge, workflows, and skills to the Marketplace" })}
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
                className="px-6 py-[25px] md:px-10 lg:px-12"
                style={landingTheme.whySectionStyle}
              >
                <div className="mx-auto max-w-[1220px]">
                  <div className="text-center">
                    <h2
                      className={`inline-block bg-clip-text text-transparent md:text-[2rem] ${hasBrandColors ? "" : "bg-[linear-gradient(90deg,#4ebdc7_0%,#61c1bf_28%,#86b88c_48%,#99b67d_58%,#b8ae67_78%,#d29c30_100%)]"}`}
                      style={hasBrandColors ? { background: grad(90), WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" } : undefined}
                    >{tr("ppl.reinventedLanding.why.title", { defaultValue: "Why Marketplace" })}</h2>
                    <p className={`mt-2 text-[13px] ${landingTheme.whySubtext}`}>{tr("ppl.reinventedLanding.why.subtitle", { defaultValue: "Why leading enterprises choose Accenture's AI Agent Marketplace." })}</p>
                  </div>

                  <div className="mx-auto mt-10 grid max-w-[980px] gap-6 lg:grid-cols-3">
                    {whyMarketplaceCards.map((card) => (
                      <div
                        key={card.titleKey}
                        className={`rounded-[22px] p-px ${landingTheme.whyCardShell}`}
                        style={landingTheme.whyCardShellStyle}
                      >
                        <div className={`flex h-full min-h-[238px] flex-col rounded-[21px] px-10 pb-7 pt-6 text-center ${landingTheme.whyCardSurface}`}>
                          <div className={`mx-auto flex h-11 w-11 items-center justify-center rounded-full ${landingTheme.whyCardIcon}`} style={landingTheme.whyCardIconStyle}>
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
            <div className="px-6 pb-12 pt-8 md:px-10 lg:px-12">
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
                    allAgentsData,
                    allMcpsData,
                    allSkillsData,
                    allDataProductsData,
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
          <footer className={`px-6 pt-10 pb-4 md:px-10 lg:px-12 ${landingTheme.footer} ${landingTheme.footerBorder}`}>
            <div className="mx-auto grid max-w-[1220px] gap-10 md:grid-cols-[1.45fr_repeat(4,1fr)]">
              <div>
                <h3
                  className={`whitespace-nowrap bg-clip-text text-transparent md:text-[2rem] ${hasBrandColors ? "" : "bg-[linear-gradient(90deg,#4ebdc7_0%,#61c1bf_28%,#86b88c_48%,#99b67d_58%,#b8ae67_78%,#d29c30_100%)]"}`}
                  style={hasBrandColors ? { background: grad(90), WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" } : undefined}
                >{tr("ppl.reinventedLanding.about.title", { defaultValue: "About Marketplace" })}</h3>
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
            <div className={`mt-6 border-t pt-4 text-center text-[12px] ${landingTheme.footerCopyright} ${landingTheme.footerBody}`}>
              {tr("ppl.reinventedLanding.footer.copyright", { defaultValue: "© 2026 Accenture. All rights reserved." })}
            </div>
          </footer>
        </div>
      </div>

      {runningAgent && <AgentChatCanvas agent={runningAgent} light={light} onClose={() => setRunningAgent(null)} />}
    </>
  );
}

