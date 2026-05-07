import React, { useMemo } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import {
  Activity,
  ChevronLeft,
  CheckCircle2,
  Globe,
  HardHat,
  Heart,
  LayoutDashboard,
  Settings2,
  Shield,
  Sparkles,
  Users,
  LogOut,
} from "lucide-react";

import { accent, usePPLTheme } from "@/components/ppl/PPLThemeContext";
import { getTwoInitials } from "@/helpers/util-common";
import AccentureMark from "@/components/ppl/AccentureMark";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { setUser } from "../../store/actions/common.action";
import keycloak from "@/helpers/auth/keycloak";

/** @typedef {'employee'|'consumer'|'orgadmin'|'engineering'} Persona */

export default function ReInventedSidebar({ persona = "employee", collapsed = true, setCollapsed = () => {} }) {
  const { theme } = usePPLTheme();
  const tokens = accent(theme);
  const dark = theme === "dark";
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { t: tr } = useTranslation();
  const { username, userDisplayName, roles = [] } = useSelector((state) => state.UserReducer);
  const initials = username ? getTwoInitials(username) : "MK";
  const isOrgAdmin = persona === "orgadmin";
  const isEngineering = persona === "engineering";
  const isDetailsRoute = location.pathname.includes("/details/");

  const navItems = useMemo(() => {
    const items = [
      {
        to: "marketplace",
        label: tr("ppl.sidebar.marketplace", { defaultValue: "Marketplace" }),
        icon: LayoutDashboard,
        active: (pathname) => pathname.includes("/marketplace") || pathname.endsWith("/ppl-reinv") || pathname.endsWith("/ppl-reinv-orgadmin") || pathname.endsWith("/ppl-reinv-engineering") || isDetailsRoute,
      },
      {
        to: "myagents",
        label: tr("common.favorites", { defaultValue: "Favorites" }),
        icon: Heart,
        active: (pathname) => pathname.includes("/myagents"),
      },
    ];

    if (isEngineering) {
      items.push(
        {
          to: "register",
          label: tr("ppl.sidebar.registerActivate", { defaultValue: "Register" }),
          icon: Sparkles,
          active: (pathname) => pathname.includes("/register"),
        },
        {
          to: "review",
          label: tr("ppl.sidebar.reviewActivate", { defaultValue: "Review" }),
          icon: Shield,
          active: (pathname) => pathname.includes("/review"),
        },
      );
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
  }, [isDetailsRoute, isEngineering, isOrgAdmin, tr]);

  const personaOptions = useMemo(
    () => ([
      { id: "consumer", labelKey: "ppl.persona.consumer", defaultLabel: "Consumer", icon: Globe, route: "/ppl-reinv-consumer" },
      { id: "employee", labelKey: "ppl.persona.employee", defaultLabel: "Employee", icon: Users, route: "/ppl-reinv" },
      { id: "engineering", labelKey: "ppl.persona.engineering", defaultLabel: "Engineering", icon: HardHat, route: "/ppl-reinv-engineering" },
      { id: "orgadmin", labelKey: "ppl.persona.orgadmin", defaultLabel: "Org Admin", icon: Shield, route: "/ppl-reinv-orgadmin" },
    ]).filter((option) => {
      if (roles.includes("admin")) return true;
      if (roles.includes("contributor")) return option.id === "employee" || option.id === "engineering";
      if (roles.includes("user")) return option.id === "employee";
      return option.id === "employee";
    }),
    [roles],
  );

  const handleLogout = () => {
      dispatch(setUser(null));
  
      // Trigger SSO logout via Keycloak
      keycloak?.logout?.({
        redirectUri: `${window.location.origin}${window.location.pathname}#/ppl-reinv/login?expired=true`,
        idpHint: process.env.KEYCLOAK_IP_ALIAS,
      });
    };

  return (
    <aside className={`fixed left-0 top-[54px] z-40 flex h-[calc(100vh-54px)] flex-col justify-between border-r border-b px-2 py-4 transition-all duration-300 ${dark ? "border-[hsl(183_26%_18%)] bg-[hsl(183_32%_10%)] shadow-[0_12px_26px_rgba(4,16,18,0.34)]" : "border-[#e6ebef] bg-white shadow-[0_8px_18px_rgba(185,203,214,0.08)]"} ${collapsed ? "w-[60px]" : "w-[210px]"}`}>
      <div className="flex w-full flex-col gap-3">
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
                className={`flex items-center transition-all ${collapsed ? "h-8 w-8 justify-center rounded-xl" : "h-9 w-full gap-3 rounded-xl px-3"} ${selected ? (dark ? "text-[hsl(0_0%_96%)]" : "text-[hsl(183_43%_18%)]") : dark ? "text-[hsl(174_12%_64%)] hover:bg-[hsl(183_30%_16%)] hover:text-[hsl(0_0%_96%)]" : "text-[hsl(205_11%_58%)] hover:bg-[hsl(180_27%_96%)] hover:text-[hsl(183_43%_18%)]"}`}
              >
                {selected ? (
                  <span className="flex items-center justify-center h-8 w-8 rounded-full bg-[linear-gradient(135deg,#53c0c8_0%,#d7aa4b_100%)]">
                    <Icon className="h-4 w-4 text-white" />
                  </span>
                ) : (
                  <Icon className="h-4 w-4" />
                )}
                {!collapsed && <span className="truncate text-sm font-medium">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="flex w-full flex-col gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              title={tr("ppl.persona.label", { defaultValue: "Persona" })}
              className={`flex items-center transition-all ${dark ? "border border-[hsl(183_26%_20%)] bg-[hsl(183_30%_13%)] text-[hsl(0_0%_96%)] shadow-[0_10px_22px_rgba(4,16,18,0.26)]" : "border border-[hsl(200_20%_90%)] bg-white text-[hsl(183_43%_18%)] shadow-[0_6px_16px_rgba(184,204,212,0.12)]"} ${collapsed ? "mx-auto h-8 w-8 justify-center rounded-full text-[10px] font-medium" : "w-full gap-3 rounded-xl px-3 py-2 text-left"}`}
            >
              <span className={`flex shrink-0 items-center justify-center rounded-full font-medium ${dark ? "bg-[hsl(183_24%_18%)] text-[hsl(174_30%_86%)]" : "bg-[hsl(180_27%_96%)] text-[hsl(183_43%_18%)]"} ${collapsed ? "h-8 w-8 text-[10px]" : "h-9 w-9 text-[10px]"}`}>{initials}</span>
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
            {userDisplayName && (
              <DropdownMenuLabel className={`px-4 pt-3 pb-2 ${dark ? "" : ""}`}>
                <div className={`text-sm font-medium ${dark ? "text-[hsl(0_0%_96%)]" : "text-gray-900"}`}>{userDisplayName}</div>
                <div className={`text-xs font-normal ${dark ? "text-[hsl(174_12%_62%)]" : "text-gray-500"}`}>Signed in</div>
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
                {persona === option.id && <CheckCircle2 className="ml-auto h-3.5 w-3.5" style={{ color: tokens.color }} />}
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
