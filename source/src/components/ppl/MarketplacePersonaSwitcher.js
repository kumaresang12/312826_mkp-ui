import React, { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { CheckCircle2, HardHat, Shield, Users, UserRound } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const PERSONA_STORAGE_KEY = "canvas.marketplace.persona";

const PERSONA_OPTIONS = [
  { id: "employee", labelKey: "ppl.persona.employee", defaultLabel: "Employee", icon: Users, route: "/ppl-reinv" },
  { id: "consumer", labelKey: "ppl.persona.consumer", defaultLabel: "Consumer", icon: UserRound, route: "/ppl-reinv-consumer" },
  { id: "engineering", labelKey: "ppl.persona.engineering", defaultLabel: "Engineering", icon: HardHat, route: "/ppl-reinv-engineering" },
  { id: "orgadmin", labelKey: "ppl.persona.orgadmin", defaultLabel: "Org Admin", icon: Shield, route: "/ppl-reinv-orgadmin" },
];

function normalizeRoles(roles) {
  if (!Array.isArray(roles)) return [];
  return roles
    .map((role) => {
      if (typeof role === "string") return role;
      if (role && typeof role === "object") return String(role.role || role.name || role.authority || "");
      return "";
    })
    .map((role) => role.trim().toLowerCase().replace(/^\//, ""))
    .filter(Boolean);
}

/**
 * Marketplace-owned persona switcher (beside language in embedded Canvas mode).
 * Renders in the bar above the hero/banner.
 */
export default function MarketplacePersonaSwitcher({
  persona = "employee",
  className = "",
}) {
  const { t: tr } = useTranslation();
  const navigate = useNavigate();
  const { roles = [] } = useSelector((state) => state.UserReducer || {});

  const normalizedRoles = useMemo(() => normalizeRoles(roles), [roles]);
  const hasAdmin = normalizedRoles.includes("admin");
  const hasContributor = normalizedRoles.includes("contributor");
  const hasReviewer = normalizedRoles.includes("reviewer");

  const availablePersonas = useMemo(
    () =>
      PERSONA_OPTIONS.filter((option) => {
        if (hasAdmin) return option.id !== "engineering" || hasContributor || hasReviewer;
        if (hasContributor || hasReviewer) return option.id === "employee" || option.id === "engineering";
        if (normalizedRoles.includes("user")) return option.id === "employee";
        return option.id === "employee";
      }),
    [hasAdmin, hasContributor, hasReviewer, normalizedRoles],
  );

  const current =
    availablePersonas.find((p) => p.id === persona) ||
    availablePersonas[0] ||
    PERSONA_OPTIONS[0];

  const onSelect = (option) => {
    try {
      localStorage.setItem(PERSONA_STORAGE_KEY, option.id);
    } catch {
      /* ignore */
    }
    if (option.id !== persona) {
      navigate(option.route);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={`flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-[hsl(183_43%_18%)] transition-colors hover:bg-black/5 dark:text-[hsl(174_15%_72%)] dark:hover:bg-white/10 ${className}`}
          title={tr("ppl.persona.label", { defaultValue: "Persona" })}
          aria-label={tr("ppl.persona.label", { defaultValue: "Persona" })}
        >
          <current.icon className="h-4 w-4 shrink-0" />
          <span>{tr(current.labelKey, { defaultValue: current.defaultLabel })}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="z-[9999] w-52 rounded-2xl border border-[hsl(200_20%_88%)] bg-white p-0 text-[#232946] shadow-[0_12px_28px_rgba(15,23,42,0.12)] overflow-hidden"
        style={{ backgroundColor: "#fff", color: "#232946" }}
      >
        <DropdownMenuLabel className="px-4 py-3 text-sm font-medium text-gray-500">
          {tr("ppl.persona.label", { defaultValue: "Persona" })}
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-gray-100" />
        {availablePersonas.map((option) => (
          <DropdownMenuItem
            key={option.id}
            onClick={() => onSelect(option)}
            className={`cursor-pointer px-4 py-2.5 text-[#232946] hover:bg-[#53c0c8] hover:text-white focus:bg-[#53c0c8] focus:text-white ${
              persona === option.id ? "font-medium" : "font-normal"
            }`}
          >
            <option.icon className="mr-2 h-4 w-4" />
            <span>{tr(option.labelKey, { defaultValue: option.defaultLabel })}</span>
            {persona === option.id && (
              <CheckCircle2 className="ml-auto h-4 w-4 text-[#53c0c8]" />
            )}
          </DropdownMenuItem>
        ))}
        {availablePersonas.length === 0 && (
          <div className="px-4 py-2 text-xs text-gray-400">
            {tr("ppl.persona.none", { defaultValue: "No personas for current roles" })}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
