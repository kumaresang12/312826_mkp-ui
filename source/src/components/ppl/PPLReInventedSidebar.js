import React, { useContext, useEffect, useMemo, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { AuthContext, emitCanvasEvent } from "@riai/canvas-contracts";
import {
  Activity,
  BarChart3,
  Building2,
  ChevronDown,
  ChevronLeft,
  Cpu,
  Factory,
  FlaskConical,
  CheckCircle2,
  Globe,
  HardHat,
  Heart,
  HeartPulse,
  LayoutDashboard,
  Lightbulb,
  Monitor,
  Palette as PaletteIcon,
  Phone,
  RefreshCw,
  Rocket,
  Server,
  Settings2,
  Shield,
  Sparkles,
  Users,
  Wand2,
  Wrench,
  LogOut,
  DollarSign,
  Zap,
  CircuitBoard
} from "lucide-react";

import { accent, usePPLTheme } from "@/components/ppl/PPLThemeContext";
import { getTwoInitials } from "@/helpers/util-common";
import { grad, hasBrandColors, primary as brandPrimary } from "@/components/ppl/brandColors";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { setUser } from "../../store/actions/common.action";

/** @typedef {'employee'|'consumer'|'orgadmin'|'engineering'} Persona */

/**
 * @typedef {{ catalogId?: number|string, catalogName?: string, catalogData?: Array<{ catalogDataId?: number|string, catalogDataName?: string, icon?: string }> }} SidebarCatalogSection
 */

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
  CircuitBoard
};

function getCatalogIcon(iconName) {
  if (!iconName) return null;
  return catalogBackendIconMap[String(iconName).trim()] || null;
}

/**
 * @param {unknown} roles
 * @returns {string[]}
 */
function normalizeRoles(roles) {
  if (!Array.isArray(roles)) return [];
  return roles
    .map((role) => {
      if (typeof role === "string") return role;
      if (role && typeof role === "object") return String(role.role || role.name || role.authority || "");
      return "";
    })
    .map((role) => role.trim().toLowerCase())
    .filter(Boolean);
}

export default function ReInventedSidebar({
  persona = "employee",
  collapsed = true,
  setCollapsed = () => { },
  catalogSections = [],
  activeFilter = null,
  activeFilters = [],
  onCatalogSelect = null,
  // When true, this renders inside a host shell (Canvas, via Module Federation) that
  // already provides its own top bar — so the sidebar must flow in normal layout instead
  // of being fixed to the browser viewport (which caused it to overlap the host's chrome).
  embedded = false,
}) {
  const { theme } = usePPLTheme();
  const tokens = accent(theme);
  const dark = theme === "dark";
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const shellAuth = useContext(AuthContext);
  const { t: tr } = useTranslation();
  const { username, roles = [] } = useSelector((state) => state.UserReducer);
  const normalizedRoles = useMemo(() => normalizeRoles(roles), [roles]);
  const hasAdminRole = normalizedRoles.includes("admin");
  const hasContributorRole = normalizedRoles.includes("contributor");
  const hasReviewerRole = normalizedRoles.includes("reviewer");
  const initials = username ? getTwoInitials(username) : "";
  const isConsumer = persona === "consumer";
  const isOrgAdmin = persona === "orgadmin";
  const isEngineering = persona === "engineering";
  const isDetailsRoute = location.pathname.includes("/details/");
  const [expandedSectionId, setExpandedSectionId] = useState(null);

  const navItems = useMemo(() => {
    const items = [
      {
        to: "marketplace",
        label: tr("ppl.sidebar.marketplace", { defaultValue: "Marketplace" }),
        icon: LayoutDashboard,
        active: (pathname) => pathname.includes("/marketplace") || pathname.endsWith("/ppl-reinv") || pathname.endsWith("/ppl-reinv-orgadmin") || pathname.endsWith("/ppl-reinv-engineering") || isDetailsRoute,
      },
    ];

    if (!isConsumer) {
      items.push({
        to: "myagents",
        label: tr("common.favorites", { defaultValue: "Favorites" }),
        icon: Heart,
        active: (pathname) => pathname.includes("/myagents"),
      });
    }

    if (isEngineering) {
      if (hasContributorRole) {
        items.push(
          {
            to: "register",
            label: tr("ppl.sidebar.registerActivate", { defaultValue: "Register" }),
            icon: Sparkles,
            active: (pathname) => pathname.includes("/register"),
          }
        );
      }

      if (hasReviewerRole) {
        items.push(
          {
            to: "review",
            label: tr("ppl.sidebar.reviewActivate", { defaultValue: "Review" }),
            icon: Shield,
            active: (pathname) => pathname.includes("/review"),
          },
        );
      }
    }

    if (isOrgAdmin) {
      items.push({
        to: "settings",
        label: tr("ppl.sidebar.settings", { defaultValue: "Settings" }),
        icon: Settings2,
        active: (pathname) => pathname.includes("/settings"),
      });
    }

    return items;
  }, [hasContributorRole, hasReviewerRole, isConsumer, isDetailsRoute, isEngineering, isOrgAdmin, tr]);

  const personaOptions = useMemo(
    () => ([
      { id: "consumer", labelKey: "ppl.persona.consumer", defaultLabel: "Consumer", icon: Globe, route: "/ppl-reinv-consumer" },
      { id: "employee", labelKey: "ppl.persona.employee", defaultLabel: "Employee", icon: Users, route: "/ppl-reinv" },
      { id: "engineering", labelKey: "ppl.persona.engineering", defaultLabel: "Engineering", icon: HardHat, route: "/ppl-reinv-engineering" },
      { id: "orgadmin", labelKey: "ppl.persona.orgadmin", defaultLabel: "Org Admin", icon: Shield, route: "/ppl-reinv-orgadmin" },
    ]).filter((option) => {
      if (hasAdminRole) return option.id !== "engineering" || hasContributorRole || hasReviewerRole;
      if (hasContributorRole || hasReviewerRole) return option.id === "employee" || option.id === "engineering";
      if (normalizedRoles.includes("user")) return option.id === "employee";
      return option.id === "employee";
    }),
    [hasAdminRole, hasContributorRole, hasReviewerRole, normalizedRoles],
  );

  const sidebarCatalogSections = useMemo(() => {
    if (!Array.isArray(catalogSections)) return [];
    return catalogSections.filter((section) => Array.isArray(section?.catalogData) && section.catalogData.length > 0);
  }, [catalogSections]);

  const collapsedCatalogItems = useMemo(() => (
    sidebarCatalogSections.flatMap((section) =>
      (section.catalogData || []).map((item) => ({
        ...item,
        category: section.catalogId,
      }))
    )
  ), [sidebarCatalogSections]);

  const effectiveFilters = useMemo(() => {
    if (Array.isArray(activeFilters) && activeFilters.length > 0) return activeFilters;
    if (activeFilter?.category != null) return [activeFilter];
    return [];
  }, [activeFilter, activeFilters]);

  const isMarketplaceSelected = useMemo(
    () => navItems.some((item) => item.to === "marketplace" && item.active(location.pathname)),
    [location.pathname, navItems],
  );

  useEffect(() => {
    if (collapsed || !isMarketplaceSelected || sidebarCatalogSections.length === 0) return;

    setExpandedSectionId((prev) => {
      if (prev != null) {
        const sectionStillExists = sidebarCatalogSections.some((section) => section.catalogId === prev);
        return sectionStillExists ? prev : sidebarCatalogSections[0].catalogId;
      }
      return sidebarCatalogSections[0].catalogId;
    });
  }, [collapsed, isMarketplaceSelected, sidebarCatalogSections]);

  const handleSidebarCatalogClick = (section, item) => {
    onCatalogSelect?.({
      category: section.catalogId,
      value: item.catalogDataName,
      catalogDataId: item.catalogDataId,
    });
  };

  const handleToggleSection = (section) => {
    setExpandedSectionId((prev) => (prev === section.catalogId ? null : section.catalogId));
    onCatalogSelect?.({
      category: section.catalogId,
      value: null,
      catalogDataId: null,
    });
  };

  const handleLogout = () => {
    dispatch(setUser(null));

    // Session is owned by the Canvas shell — prefer shared AuthContext.logout.
    if (typeof shellAuth?.logout === "function") {
      void shellAuth.logout();
      return;
    }
    try {
      emitCanvasEvent("auth:required", { reason: "logout" });
    } catch {
      /* ignore */
    }
  };

  return (
    <aside
      className={`${embedded ? "relative top-0 z-0 h-full" : "fixed left-0 top-[54px] z-40 h-[calc(100vh-54px)]"} flex flex-shrink-0 flex-col justify-between border-r border-b px-2 py-4 transition-all duration-300 ${dark ? "border-[hsl(183_26%_18%)] bg-[hsl(183_32%_10%)] shadow-[0_12px_26px_rgba(4,16,18,0.34)]" : "border-[#e6ebef] bg-white shadow-[0_8px_18px_rgba(185,203,214,0.08)]"} ${collapsed ? "w-[60px]" : "w-[210px]"}`}
      style={{paddingBottom:"0.5rem"}}
    >
      <div className="flex min-h-0 w-full flex-1 flex-col gap-3">
        {/* <div className={`flex items-center ${collapsed ? "justify-center" : "px-2"}`}>
          <div className="flex items-center gap-3 min-w-0">
            <div className={`flex h-11 w-11 items-center justify-center rounded-[18px] ${dark ? "bg-[hsl(183_30%_14%)] shadow-[0_12px_28px_rgba(3,15,18,0.32)]" : "bg-white shadow-[0_10px_24px_rgba(200,216,222,0.22)]"}`}>
              <span className={`flex h-8 w-8 items-center justify-center rounded-full ${dark ? "bg-[hsl(183_28%_18%)] shadow-[0_8px_18px_rgba(2,12,15,0.34)]" : "bg-white shadow-[0_8px_18px_rgba(214,224,230,0.28)]"}`}>
                <AccentureMark />
              </span>
            </div>
            {!collapsed && <span className={`truncate text-lg font-medium ${dark ? "text-[hsl(0_0%_96%)]" : "text-[hsl(205_24%_18%)]"}`}>RIAI</span>}
          </div>
        </div> */}

        <nav className={`mt-2 flex w-full flex-col gap-2 ${collapsed ? "items-center" : "items-stretch"}`}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const selected = item.active(location.pathname);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={item.label}
                className={`flex items-center transition-all ${collapsed ? "h-8 w-8 justify-center rounded-xl" : "h-9 w-full gap-3 rounded-xl px-3"} ${selected ? (dark ? "text-[hsl(0_0%_96%)]" : hasBrandColors ? "" : "text-[hsl(183_43%_18%)]") : dark ? "text-[hsl(174_12%_64%)] hover:bg-[hsl(183_30%_16%)] hover:text-[hsl(0_0%_96%)]" : "text-[hsl(205_11%_58%)] hover:bg-[hsl(180_27%_96%)] hover:text-[hsl(183_43%_18%)]"}`}
                style={(selected && !dark && hasBrandColors) ? { color: brandPrimary } : undefined}
              >
                {selected ? (
                  <span
                    className="flex items-center justify-center h-8 w-8 rounded-full"
                    style={{ background: grad(135) || "linear-gradient(135deg,#53c0c8 0%,#d7aa4b 100%)" }}
                  >
                    <Icon className="h-4 w-4 text-white" />
                  </span>
                ) : (
                  <Icon className="h-4 w-4" style={!dark && hasBrandColors ? { color: `${brandPrimary}D9` } : undefined} />
                )}
                {!collapsed && <span className="truncate text-sm font-medium">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {collapsed && isMarketplaceSelected && collapsedCatalogItems.length > 0 && (
          <div className="flex min-h-0 flex-1 flex-col items-center overflow-hidden pt-1">
            <span
              aria-hidden="true"
              className={`mb-2 h-px w-7 shrink-0 ${dark ? "bg-[hsl(183_24%_18%)]" : "bg-[hsl(205_18%_88%)]"}`}
            />
            <div className="flex w-full flex-1 flex-col items-center gap-1 overflow-y-auto pb-2 pt-1 mb-2">
              {collapsedCatalogItems.map((item) => {
                const isActive = effectiveFilters.some(
                  (filter) =>
                    Number(filter?.category) === Number(item.category) &&
                    Number(filter?.catalogDataId) === Number(item.catalogDataId),
                );
                const Icon = getCatalogIcon(item.icon);

                return (
                  <button
                    key={`collapsed-${item.category}-${item.catalogDataId}`}
                    type="button"
                    onClick={() => handleSidebarCatalogClick({ catalogId: item.category }, item)}
                    title={item.catalogDataName}
                    aria-label={item.catalogDataName}
                    className={[
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors",
                      isActive
                        ? dark
                          ? "bg-[hsl(183_30%_16%)] text-[hsl(174_34%_82%)]"
                          : "bg-[hsl(180_27%_94%)] text-[hsl(183_43%_18%)]"
                        : dark
                          ? "text-[hsl(174_12%_68%)] hover:bg-[hsl(183_30%_16%)]"
                          : "text-[hsl(183_24%_44%)] hover:bg-[hsl(180_27%_96%)]",
                    ].join(" ")}
                    style={!dark && hasBrandColors ? { color: `${brandPrimary}D9` } : undefined}
                  >
                    {Icon ? (
                      <Icon className="h-4 w-4" />
                    ) : (
                      <span
                        className={`h-3 w-3 rounded-full ${isActive ? "" : dark ? "bg-[hsl(183_26%_28%)]" : "bg-[hsl(180_18%_78%)]"}`}
                        style={isActive ? { background: grad(135) || "linear-gradient(135deg,#53c0c8 0%,#d7aa4b 100%)" } : undefined}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {!collapsed && isMarketplaceSelected && sidebarCatalogSections.length > 0 && (
          <div className="flex min-h-0 flex-1 flex-col">
            <span
              aria-hidden="true"
              className={`mb-2 h-px shrink-0 ${dark ? "bg-[hsl(183_24%_18%)]" : "bg-[hsl(205_18%_88%)]"}`}
            />
            <div
              className={`px-2 pb-3 pt-3 text-sm font-medium ${dark ? "text-[hsl(0_0%_96%)]" : "text-[hsl(205_24%_18%)]"}`}
            >
              {tr("ppl.sidebar.browseByCategories", { defaultValue: "Browse by Categories" })}
            </div>
            <div className="min-h-0 flex-1 overflow-hidden px-2 pt-2">
              <div className="h-full overflow-y-auto pr-1">
                <div className="space-y-3 pb-3">
                  {sidebarCatalogSections.map((section) => {
                    const isExpanded = expandedSectionId === section.catalogId;
                    const isSectionActive = effectiveFilters.some(
                      (filter) => Number(filter?.category) === Number(section.catalogId) && filter?.catalogDataId == null,
                    );
                    return (
                      <div key={section.catalogId || section.catalogName} className="space-y-2">
                        <button
                          type="button"
                          onClick={() => handleToggleSection(section)}
                          className={[
                            "flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] transition-colors",
                            isSectionActive
                              ? dark
                                ? "bg-[hsl(183_30%_16%)] text-[hsl(0_0%_96%)]"
                                : "bg-[hsl(180_27%_94%)] text-[hsl(183_43%_18%)]"
                              : dark
                                ? "text-[hsl(174_12%_60%)] hover:bg-[hsl(183_30%_16%)]"
                                : "text-[hsl(205_10%_63%)] hover:bg-[hsl(180_27%_96%)]",
                          ].join(" ")}
                        >
                          <span className="truncate text-left">{section.catalogName}</span>
                          <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                        </button>

                        {isExpanded && (
                          <div className="space-y-1">
                            {section.catalogData.map((item) => {
                              const isActive = effectiveFilters.some(
                                (filter) =>
                                  Number(filter?.category) === Number(section.catalogId) &&
                                  Number(filter?.catalogDataId) === Number(item.catalogDataId),
                              );
                              const Icon = getCatalogIcon(item.icon);

                              return (
                                <button
                                  key={`${section.catalogId}-${item.catalogDataId}`}
                                  type="button"
                                  onClick={() => handleSidebarCatalogClick(section, item)}
                                  className={[
                                    "flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left text-[12px] transition-colors",
                                    isActive
                                      ? dark
                                        ? "bg-[hsl(183_30%_16%)] text-[hsl(174_34%_82%)]"
                                        : hasBrandColors ? "bg-[hsl(180_27%_94%)]" : "bg-[hsl(180_27%_94%)] text-[hsl(183_43%_18%)]"
                                      : dark
                                        ? "text-[hsl(174_12%_74%)] hover:bg-[hsl(183_30%_16%)]"
                                        : hasBrandColors ? "hover:bg-[hsl(180_27%_96%)]" : "text-[hsl(183_34%_36%)] hover:bg-[hsl(180_27%_96%)]",
                                  ].join(" ")}
                                  style={!dark && hasBrandColors ? { color: `${brandPrimary}D9` } : undefined}
                                  title={item.catalogDataName}
                                >
                                  {Icon ? (
                                    <Icon
                                      className={[
                                        "h-4 w-4 shrink-0",
                                        isActive
                                          ? dark
                                            ? "text-[hsl(174_34%_82%)]"
                                            : hasBrandColors ? "" : "text-[hsl(183_43%_18%)]"
                                          : dark
                                            ? "text-[hsl(174_12%_64%)]"
                                            : hasBrandColors ? "" : "text-[hsl(183_24%_58%)]",
                                      ].join(" ")}
                                    />
                                  ) : (
                                    <span
                                      className={`mt-[1px] h-2.5 w-2.5 shrink-0 rounded-full ${isActive ? "" : dark ? "bg-[hsl(183_26%_28%)]" : "bg-[hsl(180_18%_78%)]"}`}
                                      style={isActive ? { background: grad(135) || "linear-gradient(135deg,#53c0c8 0%,#d7aa4b 100%)" } : undefined}
                                    />
                                  )}
                                  <span className="truncate">{item.catalogDataName}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex w-full flex-col gap-2">
        {!embedded && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              title={tr("ppl.persona.label", { defaultValue: "Persona" })}
              className={`flex items-center transition-all ${dark ? "border border-[hsl(183_26%_20%)] bg-[hsl(183_30%_13%)] text-[hsl(0_0%_96%)] shadow-[0_10px_22px_rgba(4,16,18,0.26)]" : "border border-[hsl(200_20%_90%)] bg-white text-[hsl(183_43%_18%)] shadow-[0_6px_16px_rgba(184,204,212,0.12)]"} ${collapsed ? "mx-auto h-8 w-8 justify-center rounded-full text-[10px] font-medium" : "w-full gap-3 rounded-xl px-3 py-2 text-left"}`}
            >
              <span className={`flex shrink-0 items-center justify-center rounded-full font-medium ${dark ? "bg-[hsl(183_24%_18%)] text-[hsl(174_30%_86%)]" : hasBrandColors ? "" : "bg-[hsl(180_27%_96%)] text-[hsl(183_43%_18%)]"} ${collapsed ? "h-8 w-8 text-[10px]" : "h-9 w-9 text-[10px]"}`}
                style={!dark && hasBrandColors ? { background: `${brandPrimary}1a`, color: brandPrimary } : undefined}
              >{initials}</span>
              {!collapsed && (
                <span className="min-w-0 flex-1">
                  <span className={`block truncate text-xs ${dark ? "text-[hsl(174_12%_62%)]" : "text-[hsl(205_11%_58%)]"}`}>{tr("ppl.persona.label", { defaultValue: "Persona" })}</span>
                  <span className={`block truncate text-sm font-medium ${dark ? "text-[hsl(0_0%_96%)]" : "text-[hsl(205_24%_18%)]"}`}>{tr(`ppl.persona.${persona}`, { defaultValue: persona })}</span>
                </span>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side="right"
            align="end"
            className={`ml-2 w-48 rounded-2xl p-0 overflow-hidden ${dark ? "border-[hsl(183_26%_20%)] bg-[hsl(183_31%_12%)] text-[hsl(0_0%_96%)] shadow-[0_16px_36px_rgba(4,16,18,0.42)]" : ""}`}
          >
            {username && (
              <DropdownMenuLabel className={`px-4 pt-3 pb-2 ${dark ? "" : ""}`}>
                <div className={`text-sm font-medium ${dark ? "text-[hsl(0_0%_96%)]" : "text-gray-900"}`}>{username}</div>
                <div className={`text-xs font-normal ${dark ? "text-[hsl(174_12%_62%)]" : "text-gray-500"}`}>{tr("common.signedIn", { defaultValue: "Signed in" })}</div>
              </DropdownMenuLabel>
            )}
            <DropdownMenuLabel className={`px-4 pt-2 text-[12px] font-semibold uppercase tracking-wide ${dark ? "text-[hsl(174_12%_64%)]" : "text-gray-400"}`}>
              {tr("ppl.persona.label", { defaultValue: "Persona" })}
            </DropdownMenuLabel>
            <DropdownMenuSeparator className={dark ? "bg-[hsl(183_26%_18%)]" : ""} />
            {personaOptions.map((option) => (
              <DropdownMenuItem
                key={option.id}
                onClick={() => navigate(option.route)}
                className={[
                  "cursor-pointer px-4 py-1.5 text-sm",
                  persona === option.id ? "font-medium" : "font-normal",
                  dark ? "text-[hsl(0_0%_96%)] focus:bg-[hsl(183_30%_16%)] focus:text-[hsl(0_0%_100%)]" : "hover:bg-[#53c0c8] hover:text-white focus:bg-[#53c0c8] focus:text-white",
                ].join(" ")}
              >
                <option.icon className="mr-2 h-4 w-4" />
                <span>{tr(option.labelKey, { defaultValue: option.defaultLabel })}</span>
                {persona === option.id && <CheckCircle2 className="ml-auto h-3.5 w-3.5" style={{ color: hasBrandColors ? brandPrimary : tokens.color }} />}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator className={dark ? "bg-[hsl(183_26%_18%)]" : ""} />
            <DropdownMenuItem
              onClick={handleLogout}
              className={`cursor-pointer px-4 py-1.5 text-sm ${dark ? "text-[hsl(0_0%_96%)] focus:bg-[hsl(183_30%_16%)] focus:text-[hsl(0_0%_100%)]" : "hover:bg-[#53c0c8] hover:text-white focus:bg-[#53c0c8] focus:text-white"}`}
            >
              <LogOut className="mr-2 h-4 w-4" />
              {tr("common.logout", { defaultValue: "Logout" })}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        )}

        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          className={`flex items-center justify-center transition-colors ${dark ? "text-[hsl(174_12%_62%)] hover:bg-[hsl(183_30%_16%)] hover:text-[hsl(0_0%_96%)]" : "text-[hsl(205_11%_58%)] hover:bg-[hsl(180_27%_96%)] hover:text-[hsl(183_43%_18%)]"} ${collapsed ? "mx-auto h-8 w-8 rounded-xl" : "h-9 w-full gap-3 rounded-xl px-3 py-2"}`}
          title={collapsed ? tr("common.expand", { defaultValue: "Expand" }) : tr("common.collapse", { defaultValue: "Collapse" })}
        >
          <ChevronLeft className={`h-4 w-4 ${collapsed ? "rotate-180" : ""}`} />
          {!collapsed && <span className="text-sm font-medium">{tr("common.collapse", { defaultValue: "Collapse" })}</span>}
        </button>
      </div>
    </aside>
  );
}
