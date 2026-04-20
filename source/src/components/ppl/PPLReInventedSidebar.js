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

export default function ReInventedSidebar({ persona = "employee", collapsed = true, setCollapsed = () => {} }) {
  const { theme } = usePPLTheme();
  const tokens = accent(theme);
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
    <aside className={`fixed left-0 top-[54px] z-40 flex h-[calc(100vh-54px)] flex-col justify-between rounded-tr-[18px] rounded-br-[18px] border-r border-b border-[#e6ebef] bg-[#f4f6f7] px-2 py-4 shadow-[0_8px_18px_rgba(185,203,214,0.08)] transition-all duration-300 ${collapsed ? "w-[60px]" : "w-[210px]"}`}>
      <div className="flex w-full flex-col gap-3">
        <nav className={`mt-1 flex w-full flex-col gap-3 ${collapsed ? "items-center" : "items-stretch"}`}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const selected = item.active(location.pathname);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={item.label}
                className={`flex items-center transition-all ${collapsed ? "h-10 w-10 justify-center rounded-full" : "h-10 w-full gap-3 rounded-xl px-3"} ${selected ? (collapsed ? "bg-[linear-gradient(135deg,#57bec5_0%,#d3aa4f_100%)] text-white shadow-[0_8px_18px_rgba(179,195,203,0.24)]" : `${tokens.softBg} ${tokens.softText}`) : "text-[hsl(205_11%_58%)] hover:bg-[hsl(180_27%_96%)] hover:text-[hsl(183_43%_18%)]"}`}
              >
                <Icon className="h-4 w-4" />
                {!collapsed && <span className="truncate text-sm font-medium">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="flex w-full flex-col gap-2">
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          className={`flex items-center justify-center text-[hsl(205_11%_58%)] transition-colors hover:bg-[hsl(180_27%_96%)] hover:text-[hsl(183_43%_18%)] ${collapsed ? "mx-auto h-10 w-10 rounded-full" : "h-9 w-full gap-3 rounded-xl px-3 py-2"}`}
          title={collapsed ? tr("common.expand", { defaultValue: "Expand" }) : tr("common.collapse", { defaultValue: "Collapse" })}
        >
          <ChevronLeft className={`h-4 w-4 ${collapsed ? "rotate-180" : ""}`} />
          {!collapsed && <span className="text-sm font-medium">{tr("common.collapse", { defaultValue: "Collapse" })}</span>}
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              title={tr("ppl.persona.label", { defaultValue: "Persona" })}
              className={`flex items-center border border-[hsl(200_20%_90%)] bg-white text-[hsl(183_43%_18%)] shadow-[0_6px_16px_rgba(184,204,212,0.12)] transition-all ${collapsed ? "mx-auto h-8 w-8 justify-center rounded-full text-[10px] font-semibold" : "w-full gap-3 rounded-xl px-3 py-2 text-left"}`}
            >
              <span className={`flex shrink-0 items-center justify-center rounded-full bg-[hsl(180_27%_96%)] font-semibold text-[hsl(183_43%_18%)] ${collapsed ? "h-8 w-8 text-[10px]" : "h-9 w-9 text-[10px]"}`}>{initials}</span>
              {!collapsed && (
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs text-[hsl(205_11%_58%)]">{tr("ppl.persona.label", { defaultValue: "Persona" })}</span>
                  <span className="block truncate text-sm font-semibold text-[hsl(205_24%_18%)]">{tr(`ppl.persona.${persona}`, { defaultValue: persona })}</span>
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
      </div>
    </aside>
  );
}
