import React, { useMemo } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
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
} from "lucide-react";

import { accent, usePPLTheme } from "@/components/ppl/PPLThemeContext";
import { getTwoInitials } from "@/helpers/util-common";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** @typedef {'employee'|'consumer'|'orgadmin'|'engineering'} Persona */

function AccentureMark() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className="h-[18px] w-[22px]">
      <defs>
        <linearGradient id="accenture-mark-top" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#c100ff" />
          <stop offset="55%" stopColor="#a400ff" />
          <stop offset="100%" stopColor="#8b1eff" />
        </linearGradient>
        <linearGradient id="accenture-mark-bottom" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ad00ff" />
          <stop offset="60%" stopColor="#8200d8" />
          <stop offset="100%" stopColor="#5e0fa9" />
        </linearGradient>
      </defs>
      <polygon points="8,6 8,20 56,39 56,25" fill="url(#accenture-mark-top)" />
      <polygon points="8,58 8,44 56,25 56,39" fill="url(#accenture-mark-bottom)" />
    </svg>
  );
}

export default function ReInventedSidebar({ persona = "employee", collapsed = true, setCollapsed = () => {} }) {
  const { theme } = usePPLTheme();
  const tokens = accent(theme);
  const dark = theme === "dark";
  const navigate = useNavigate();
  const location = useLocation();
  const { t: tr } = useTranslation();
  const { username, roles = [] } = useSelector((state) => state.UserReducer);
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
      if (roles.includes("312826-RIAI-marketplace-N-admin")) return true;
      if (roles.includes("312826-RIAI-marketplace-N-contributor")) return option.id === "employee" || option.id === "engineering";
      if (roles.includes("312826-RIAI-marketplace-N-user")) return option.id === "employee";
      return option.id === "employee";
    }),
    [roles],
  );

  return (
    <aside className={`fixed left-0 top-0 z-40 flex h-screen flex-col justify-between px-1.5 py-2 backdrop-blur-md transition-all duration-300 ${dark ? "border-r border-[hsl(183_30%_18%)] bg-[hsl(183_35%_10%/0.9)] shadow-[0_8px_24px_rgba(4,16,18,0.32)]" : "border-r border-[#e7edf0] bg-white/88 shadow-[0_4px_18px_rgba(196,214,222,0.10)]"} ${collapsed ? "w-[52px]" : "w-48"}`}>
      <div className="flex w-full flex-col gap-3">
        <div className={`flex items-center ${collapsed ? "justify-center" : "px-2"}`}>
          <div className="flex items-center gap-3 min-w-0">
            <div className={`flex h-11 w-11 items-center justify-center rounded-[18px] ${dark ? "bg-[hsl(183_30%_14%)] shadow-[0_12px_28px_rgba(3,15,18,0.32)]" : "bg-white shadow-[0_10px_24px_rgba(200,216,222,0.22)]"}`}>
              <span className={`flex h-8 w-8 items-center justify-center rounded-full ${dark ? "bg-[hsl(183_28%_18%)] shadow-[0_8px_18px_rgba(2,12,15,0.34)]" : "bg-white shadow-[0_8px_18px_rgba(214,224,230,0.28)]"}`}>
                <AccentureMark />
              </span>
            </div>
            {!collapsed && <span className={`truncate text-lg font-semibold ${dark ? "text-[hsl(0_0%_96%)]" : "text-[hsl(205_24%_18%)]"}`}>RIAI</span>}
          </div>
        </div>

        <nav className={`mt-2 flex w-full flex-col gap-2 ${collapsed ? "items-center" : "items-stretch"}`}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const selected = item.active(location.pathname);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={item.label}
                className={`flex items-center transition-all ${collapsed ? "h-8 w-8 justify-center rounded-xl" : "h-9 w-full gap-3 rounded-xl px-3"} ${selected ? `${tokens.softBg} ${tokens.softText}` : dark ? "text-[hsl(174_12%_62%)] hover:bg-[hsl(183_30%_16%)] hover:text-[hsl(0_0%_96%)]" : "text-[hsl(205_11%_58%)] hover:bg-[hsl(180_27%_96%)] hover:text-[hsl(183_43%_18%)]"}`}
              >
                <Icon className="h-4 w-4" />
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
              className={`flex items-center transition-all ${dark ? "border border-[hsl(183_26%_20%)] bg-[hsl(183_30%_13%)] text-[hsl(0_0%_96%)] shadow-[0_10px_22px_rgba(4,16,18,0.26)]" : "border border-[hsl(200_20%_90%)] bg-white text-[hsl(183_43%_18%)] shadow-[0_6px_16px_rgba(184,204,212,0.12)]"} ${collapsed ? "mx-auto h-8 w-8 justify-center rounded-full text-[10px] font-semibold" : "w-full gap-3 rounded-xl px-3 py-2 text-left"}`}
            >
              <span className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${dark ? "bg-[hsl(183_24%_18%)] text-[hsl(174_30%_86%)]" : "bg-[hsl(180_27%_96%)] text-[hsl(183_43%_18%)]"} ${collapsed ? "h-8 w-8 text-[10px]" : "h-9 w-9 text-[10px]"}`}>{initials}</span>
              {!collapsed && (
                <span className="min-w-0 flex-1">
                  <span className={`block truncate text-xs ${dark ? "text-[hsl(174_12%_62%)]" : "text-[hsl(205_11%_58%)]"}`}>{tr("ppl.persona.label", { defaultValue: "Persona" })}</span>
                  <span className={`block truncate text-sm font-semibold ${dark ? "text-[hsl(0_0%_96%)]" : "text-[hsl(205_24%_18%)]"}`}>{tr(`ppl.persona.${persona}`, { defaultValue: persona })}</span>
                </span>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="end" className="ml-2 w-48 rounded-2xl">
            <DropdownMenuLabel className="text-xs">
              {tr("ppl.persona.label", { defaultValue: "Persona" })}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {personaOptions.map((option) => (
              <DropdownMenuItem
                key={option.id}
                onClick={() => navigate(option.route)}
                className={`cursor-pointer ${persona === option.id ? "font-semibold" : "font-normal"}`}
              >
                <option.icon className="mr-2 h-4 w-4" />
                <span>{tr(option.labelKey, { defaultValue: option.defaultLabel })}</span>
                {persona === option.id && <CheckCircle2 className="ml-auto h-3.5 w-3.5" style={{ color: tokens.color }} />}
              </DropdownMenuItem>
            ))}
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
