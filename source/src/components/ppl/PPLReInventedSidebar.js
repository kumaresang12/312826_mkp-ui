import React, { useEffect, useMemo, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@apollo/client/react";
import { useSelector } from "react-redux";
import { accent, usePPLTheme } from "@/components/ppl/PPLThemeContext";
import { useBranding } from "@/branding/BrandingProvider";
import {
  Activity,
  BarChart3,
  Bot,
  Building2,
  ChevronDown,
  ChevronLeft,
  CircuitBoard,
  Cpu,
  DollarSign,
  Factory,
  FlaskConical,
  Globe,
  HardHat,
  Heart,
  HeartPulse,
  Layers,
  LayoutDashboard,
  Lightbulb,
  Monitor,
  Palette,
  Phone,
  Plug,
  RefreshCw,
  Rocket,
  Server,
  Settings2,
  Shield,
  Sparkles,
  Star,
  Users,
  Wand2,
  Wrench,
  Zap,
} from "lucide-react";

import { FETCH_LEFT_NAV_CATALOG_DATA_QUERY, FETCH_ACTIVE_NAVIGATION_PANE_QUERY } from "@/helpers/GraphQL/Queries";

/** @typedef {{ category: (string|number|null), value: (string|null) }} ReInventedFilter */
/** @typedef {'employee'|'consumer'|'orgadmin'|'engineering'} Persona */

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
  Lightbulb,
  Palette,
  Rocket,
  RefreshCw,
  CircuitBoard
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

/* ── Collapsible Filter Section ── */
/**
 * @param {object} props
 * @param {string} props.label
 * @param {boolean} props.collapsed
 * @param {Array<{ catalogDataName: string, icon?: (string | import('react').ElementType), to?: string }>} props.items
 * @param {any} props.t
 * @param {boolean} [props.defaultOpen]
 * @param {string|number} props.category
 * @param {ReInventedFilter} props.activeFilter
 * @param {(f: ReInventedFilter) => void} props.onFilter
 */
function CollapsibleFilterSection({ label, collapsed, items, t: themeTokens, defaultOpen = false, category, activeFilter, onFilter }) {
  const [open, setOpen] = useState(defaultOpen);
  const { theme } = usePPLTheme();
  const a = accent(theme);
  const isActive = (l) => activeFilter.category === category && activeFilter.value === l;
  return (
    <div className="space-y-0.5">
      {!collapsed ? (
        <button
          onClick={() => setOpen(!open)}
          className={`w-full flex items-center justify-between text-[10px] font-semibold ${themeTokens.sectionLabel} uppercase tracking-wider px-3 mb-1 hover:opacity-80 transition-opacity`}
          type="button"
        >
          <span>{label}</span>
          <ChevronDown className={`h-3 w-3 transition-transform duration-200 ${open ? "" : "-rotate-90"}`} />
        </button>
      ) : (
        <div className="h-px mx-2 my-2 bg-current opacity-10" />
      )}
      {(open || collapsed) && items.map(item => {
        const Icon = resolveLucideIcon(item.icon);
        return (
          <button
            key={item.catalogDataName}
            onClick={() => isActive(item.catalogDataName) ? onFilter({ category: null, value: null, catalogDataId: null }) : onFilter({ category, value: item.catalogDataName, catalogDataId: item?.catalogDataId })}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors ${
              isActive(item.catalogDataName)
                ? `${a.softBg} ${a.softText} font-medium`
                : `${themeTokens.navText} ${themeTokens.navHover}`
            }`}
            type="button"
          >
            {Icon ? <Icon className="h-[18px] w-[18px] flex-shrink-0" /> : null}
            {!collapsed && <span className="truncate">{item.catalogDataName}</span>}
          </button>
        );
      })}
    </div>
  );
}

/* ── Collapsible Nav Link Section ── */
/**
 * @param {object} props
 * @param {string} props.label
 * @param {boolean} props.collapsed
 * @param {any} props.t
 * @param {Array<{ catalogDataName: string, icon?: (string | import('react').ElementType), to?: string }>} props.items
 * @param {ReInventedFilter} [props.activeFilter]
 * @param {(f: ReInventedFilter) => void} [props.onFilter]
 */
function CollapsibleNavLinkSection({ label, collapsed, t: themeTokens, items, activeFilter, onFilter }) {
  const [open, setOpen] = useState(false);
  const { theme } = usePPLTheme();
  const a = accent(theme);

  return (
    <div className="space-y-0.5">
      {!collapsed ? (
        <button
          onClick={() => setOpen(!open)}
          className={`w-full flex items-center justify-between text-[10px] font-semibold ${themeTokens.sectionLabel} uppercase tracking-wider px-3 mb-1 hover:opacity-80 transition-opacity`}
          type="button"
        >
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
          <button
            key={item.catalogDataName}
            onClick={() => {
              if (onFilter) {
                onFilter(isActive ? { category: null, value: null, catalogDataId: null } : { category: 3, value: item.catalogDataName, catalogDataId: item?.catalogDataId });
              }
            }}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm ${
              isActive
                ? `${a.softBg} ${a.softText} font-medium`
                : `${themeTokens.navText} ${themeTokens.navHover}`
            } transition-colors text-left`}
            type="button"
          >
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
 * @param {any} props.t
 * @param {Persona} [props.persona]
 */
export default function ReInventedSidebar({ collapsed, setCollapsed, activeFilter, onFilterChange, t: themeTokens, persona = "employee" }) {
  const { theme } = usePPLTheme();
  const a = accent(theme);
  const { branding } = useBranding();
  const [hasLogoLoadError, setHasLogoLoadError] = useState(false);
  const isConsumer = persona === "consumer";
  const isOrgAdmin = persona === "orgadmin";
  const isEngineering = persona === "engineering";
  const location = useLocation();
  const isDetailsRoute = location.pathname.includes("/details/");
  const { t: tr } = useTranslation();
  const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);
  const reduxCatalogConfig = useSelector((state) => state?.commonReducer?.catalogConfig);
  const marketplaceLabel = tr("ppl.sidebar.marketplace", { defaultValue: "Marketplace" });
  const personaLabel = isOrgAdmin
    ? tr("ppl.persona.orgadmin", { defaultValue: "Org Admin" })
    : isEngineering
      ? tr("ppl.persona.engineering", { defaultValue: "Engineering" })
      : isConsumer
        ? tr("ppl.persona.consumer", { defaultValue: "Consumer" })
        : tr("ppl.persona.employee", { defaultValue: "Employee" });

  useEffect(() => {
    setHasLogoLoadError(false);
  }, [branding.logoImageUrl]);

  const { data: fetchSectionsData } = useQuery(FETCH_LEFT_NAV_CATALOG_DATA_QUERY, {
    variables: { lang: selectedLanguage },
    skip: isConsumer || (Array.isArray(reduxCatalogConfig) && reduxCatalogConfig.length > 0),
    fetchPolicy: "network-only",
  });

  const sectionsData = useMemo(() => {
    if (Array.isArray(reduxCatalogConfig) && reduxCatalogConfig.length > 0) {
      return reduxCatalogConfig
        .filter((section) => section?.catalogIsActive !== false)
        .map((section) => ({
          catalogId: section?.catalogId || section?.key,
          catalogName: section?.catalogName || section?.title,
          catalogDescription: section?.catalogDescription || section?.description,
          catalogData: Array.isArray(section?.items)
            ? section.items
                .filter((item) => item?.itemIsActive !== false)
                .map((item) => ({
                  catalogDataId: item?.catalogDataId || item?.key,
                  catalogDataName: item?.catalogDataName || item?.label || item?.title,
                  icon: item?.icon,
                }))
            : [],
        }));
    }

    if (fetchSectionsData?.fetchLeftNavCatalogData?.statusCode === 200) {
      return (fetchSectionsData?.fetchLeftNavCatalogData?.data || []).map((section) => ({
        catalogId: section?.catalogId,
        catalogName: section?.catalogName,
        catalogDescription: section?.catalogDescription,
        catalogData: Array.isArray(section?.catalogItems)
          ? section.catalogItems
              .filter((item) => item?.isActive)
              .map((item) => ({
                catalogDataId: item?.catalogDataId,
                catalogDataName: item?.catalogDataName,
                icon: item?.icon,
              }))
          : [],
      }));
    }

    return [];
  }, [reduxCatalogConfig, fetchSectionsData]);

  const { data: fetchActiveNavPaneData } = useQuery(FETCH_ACTIVE_NAVIGATION_PANE_QUERY, {
    skip: isConsumer,
  });

  const activeNavPanes = useMemo(() => {
    const payload = fetchActiveNavPaneData?.fetchActiveNavigationPane;
    if (!payload || (payload?.statusCode != null && Number(payload.statusCode) !== 200)) {
      return [];
    }

    return Array.isArray(payload?.data)
      ? payload.data
          .filter((item) => item?.isActive)
          .map((item) => ({
            catalogDataId: item.navigationPaneId,
            catalogDataName: item.navigationPaneName,
          }))
      : [];
  }, [fetchActiveNavPaneData]);

  return (
    <aside
      className={`fixed top-0 left-0 h-screen z-40 ${themeTokens.sidebarBg} border-r ${themeTokens.border} flex flex-col transition-all duration-300 shrink-0 ${collapsed ? "w-[68px]" : "w-60"}`}
    >
      <div className={`flex items-center gap-3 h-20 px-4 border-b ${themeTokens.border}`} style={{height: "56.5px"}}>
        <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-[18px] flex-shrink-0 shadow-enterprise-md">
          {branding.logoImageUrl && !hasLogoLoadError ? (
            <img
              src={branding.logoImageUrl}
              alt=""
              className="h-7 w-7 object-contain"
              onError={() => setHasLogoLoadError(true)}
            />
          ) : (
            <span
              aria-hidden="true"
              className="relative inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-[1.15rem] bg-[linear-gradient(135deg,#b45cff_0%,#8b7dff_62%,#88a3ff_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]"
            >
              <span className="absolute right-[-1px] top-[-1px] h-3.5 w-3.5 rounded-full bg-[radial-gradient(circle,rgba(110,231,183,0.42)_0%,rgba(110,231,183,0.18)_48%,rgba(110,231,183,0)_78%)] blur-[0.5px]" />
              <span className="text-[1.35rem] font-extrabold leading-none text-white drop-shadow-[0_1px_1px_rgba(67,56,202,0.18)]">
                {branding.logoGlyph || ">"}
              </span>
            </span>
          )}
        </div>
        {!collapsed && (
          <div className="flex min-w-0 self-stretch flex-col justify-center">
            {/* <span className={`text-base font-semibold ${themeTokens.textPrimary} truncate leading-tight`}>
              RIAI
            </span> */}
            <span
              className={`text-sm ${themeTokens.sectionLabel} truncate leading-tight`}
              title={`${marketplaceLabel} | ${personaLabel}`}
            >
              {marketplaceLabel}
              {" | "}
              {personaLabel}
            </span>
          </div>
        )}
      </div>

      <nav className="ppl-scrollbar flex-1 py-3 px-2 space-y-4 overflow-y-auto">
        <div className="space-y-0.5">
          {!collapsed && (
            <p className={`text-[10px] font-semibold ${themeTokens.sectionLabel} uppercase tracking-wider px-3 mb-2`}>
              {tr("ppl.sidebar.main", { defaultValue: "Main" })}
            </p>
          )}
          <NavLink
            to="marketplace"
            className={({ isActive }) => `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${
              (isActive || isDetailsRoute)
                ? `${a.softBg} ${a.softText} font-medium`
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
                ? `${a.softBg} ${a.softText} font-medium`
                : `${themeTokens.navText} ${themeTokens.navHover}`
            }`}
          >
            <Heart className="h-[18px] w-[18px] flex-shrink-0" />
            {!collapsed && (
              <span>{tr("common.favorites", { defaultValue: "Favorites" })}</span>
            )}
          </NavLink>
          {isEngineering && (
            <>
              <NavLink
                to="register"
                className={({ isActive }) => `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${
                  isActive
                    ? `${a.softBg} ${a.softText} font-medium`
                    : `${themeTokens.navText} ${themeTokens.navHover}`
                }`}
              >
                <Sparkles className="h-[18px] w-[18px] flex-shrink-0" />
                {!collapsed && <span>{tr("ppl.sidebar.registerActivate", { defaultValue: "Register" })}</span>}
              </NavLink>
              <NavLink
                to="review"
                className={({ isActive }) => `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${
                  isActive
                    ? `${a.softBg} ${a.softText} font-medium`
                    : `${themeTokens.navText} ${themeTokens.navHover}`
                }`}
              >
                <Shield className="h-[18px] w-[18px] flex-shrink-0" />
                {!collapsed && <span>{tr("ppl.sidebar.reviewActivate", { defaultValue: "Review & Activate" })}</span>}
              </NavLink>
            </>
          )}
          {isOrgAdmin && (
            <NavLink
              to="settings"
              className={({ isActive }) => `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${
                isActive
                  ? `${a.softBg} ${a.softText} font-medium`
                  : `${themeTokens.navText} ${themeTokens.navHover}`
              }`}
            >
              <Settings2 className="h-[18px] w-[18px] flex-shrink-0" />
              {!collapsed && <span>{tr("ppl.sidebar.settings", { defaultValue: "Settings" })}</span>}
            </NavLink>
          )}
        </div>

        {!isConsumer && activeNavPanes && activeNavPanes.length > 0 && (
          <CollapsibleFilterSection
            label={tr("ppl.sidebar.activeNavigation", { defaultValue: "Navigation" })}
            collapsed={collapsed}
            items={activeNavPanes}
            t={themeTokens}
            defaultOpen
            category={5}
            activeFilter={activeFilter}
            onFilter={onFilterChange}
          />
        )}

        {!isConsumer && sectionsData && sectionsData.length > 0 && sectionsData.map((sections) => {
          if (sections.catalogId === 3) {
            return (
              <CollapsibleNavLinkSection
                key={`${sections.catalogId}-${sections.catalogName}`}
                label={sections.catalogName}
                collapsed={collapsed}
                t={themeTokens}
                items={sections.catalogData}
                activeFilter={activeFilter}
                onFilter={onFilterChange}
              />
            );
          }
          return (
            <CollapsibleFilterSection
              key={`${sections.catalogId}-${sections.catalogName}`}
              label={sections.catalogName}
              collapsed={collapsed}
              items={sections.catalogData}
              t={themeTokens}
              defaultOpen
              category={sections.catalogId}
              activeFilter={activeFilter}
              onFilter={onFilterChange}
            />
          );
        })}
      </nav>

      <div className={`border-t ${themeTokens.border} p-2`}>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={`w-full flex items-center justify-center h-9 rounded-xl ${themeTokens.navText} ${themeTokens.navHover} transition-colors`}
          type="button"
        >
          <ChevronLeft className={`h-4 w-4 transition-transform ${collapsed ? "rotate-180" : ""}`} />
        </button>
      </div>
    </aside>
  );
}