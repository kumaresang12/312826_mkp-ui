import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { useQuery } from "@apollo/client/react";
import {
  ArrowRight,
  BarChart3,
  Bell,
  Bot,
  CheckCircle2,
  Globe,
  HardHat,
  LayoutDashboard,
  Moon,
  Palette,
  Search,
  Shield,
  Sparkles,
  Star,
  Sun,
  Users,
  XCircle,
} from "lucide-react";

import { PPLThemeProvider, usePPLTheme, p, accent } from "@/components/ppl/PPLThemeContext";
import { useBranding } from "@/branding/BrandingProvider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { fetchAgentQuery } from "@/helpers/GraphQL/Queries";
import { normalizeAgentsData } from "@/components/ppl/PPLReInventedUtils";
import { accPplAgents } from "@/data/accenturePplAgents";
import { getTwoInitials } from "@/helpers/util-common";
import { normalizeLanguage } from "@/i18n";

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

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.55, delay, ease: [0.16, 1, 0.3, 1] },
});

const featureCards = [
  {
    icon: LayoutDashboard,
    titleKey: "ppl.landing.features.catalog.title",
    titleDefault: "Curated AI marketplace",
    descriptionKey: "ppl.landing.features.catalog.description",
    descriptionDefault: "Browse enterprise-ready agents with clear ownership, metadata, and deployment context.",
  },
  {
    icon: Shield,
    titleKey: "ppl.landing.features.governance.title",
    titleDefault: "Governance built in",
    descriptionKey: "ppl.landing.features.governance.description",
    descriptionDefault: "Compliance, validation, and persona-aware access are part of the catalog experience by default.",
  },
  {
    icon: BarChart3,
    titleKey: "ppl.landing.features.visibility.title",
    titleDefault: "Operational visibility",
    descriptionKey: "ppl.landing.features.visibility.description",
    descriptionDefault: "Review usage, ratings, integrations, and value signals before teams adopt an agent.",
  },
];

/**
 * Redirects to an internal persona route.
 * @param {{ route?: string } | string} destination
 * @param {(path: string) => void} navigateFn
 * @returns {void}
 */
function navigateToPersonaDestination(destination, navigateFn) {
  if (typeof destination === "string" && destination) {
    navigateFn(destination);
    return;
  }

  if (typeof destination.route === "string" && destination.route) {
    navigateFn(destination.route);
  }
}

/**
 * Controls which personas are visible in the UI based on assigned roles.
 * @param {{ id: string }} option
 * @param {string[]} roles
 * @returns {boolean}
 */
function isPersonaVisible(option, roles) {
  if (roles.includes("312826-RIAI-marketplace-N-admin")) return true;
  if (roles.includes("312826-RIAI-marketplace-N-contributor")) return option.id === "employee" || option.id === "engineering";
  if (roles.includes("312826-RIAI-marketplace-N-user")) return option.id === "employee";
  return option.id === "employee";
}

function LandingInner() {
  const navigate = useNavigate();
  const { theme, setTheme } = usePPLTheme();
  const { branding } = useBranding();
  const tokens = p(theme);
  const themeAccent = accent(theme);
  const { t: tr, i18n } = useTranslation();
  const { username, roles = [] } = useSelector((state) => state.UserReducer);
  const initials = username ? getTwoInitials(username) : "MK";
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("All");
  const [hasLogoLoadError, setHasLogoLoadError] = useState(false);
  const { data: fetchAgentData } = useQuery(fetchAgentQuery);
  const currentLanguage = normalizeLanguage(i18n.resolvedLanguage || i18n.language) || "en";
  const currentLanguageOption = languageOptions.find((option) => option.id === currentLanguage) || languageOptions[0];

  useEffect(() => {
    setHasLogoLoadError(false);
  }, [branding.logoImageUrl]);

  const catalogAgents = useMemo(() => {
    if (fetchAgentData?.fetchAgents?.statusCode === 200) {
      const normalized = normalizeAgentsData(fetchAgentData.fetchAgents.data);
      if (normalized.length > 0) {
        return normalized.map((agent, index) => ({
          id: agent.asset_id || `api-agent-${index}`,
          name: agent.name || agent.asset_name || `Agent ${index + 1}`,
          description: agent.description || "Enterprise AI agent",
          department: agent.catalog_data_name || agent.department || "General",
          rating: Number(agent.rating || 4.8),
          usageCount: Number(agent.usageCount || 0),
          integrations: Array.isArray(agent.integrations) ? agent.integrations : [],
        }));
      }
    }

    return accPplAgents;
  }, [fetchAgentData]);

  const totalAgentCount = catalogAgents.length;
  const departmentGroups = useMemo(() => {
    const grouped = new Map();
    catalogAgents.forEach((agent) => {
      const department = agent.department || "General";
      if (!grouped.has(department)) grouped.set(department, []);
      grouped.get(department).push(agent);
    });
    return Array.from(grouped.entries());
  }, [catalogAgents]);

  const departmentTabs = useMemo(
    () => ["All", ...departmentGroups.slice(0, 6).map(([department]) => department)],
    [departmentGroups],
  );

  const previewAgents = useMemo(() => {
    if (selectedDepartment === "All") {
      return departmentGroups.flatMap(([, agents]) => agents.slice(0, 1)).slice(0, 6);
    }
    const match = departmentGroups.find(([department]) => department === selectedDepartment);
    return match ? match[1].slice(0, 6) : [];
  }, [departmentGroups, selectedDepartment]);

  const stats = [
    { label: tr("common.agents", { defaultValue: "Agents" }), value: totalAgentCount, icon: Bot },
    { label: tr("ppl.landing.stats.departments", { defaultValue: "Departments" }), value: departmentGroups.length, icon: Users },
    { label: tr("ppl.landing.stats.personas", { defaultValue: "Personas" }), value: 4, icon: Globe },
    { label: tr("ppl.landing.stats.governance", { defaultValue: "Governance" }), value: "24/7", icon: Shield },
  ];

  const handleExplore = (destination = { route: "/ppl-reinv" }) => navigateToPersonaDestination(destination, navigate);

  return (
    <div className={`min-h-screen ${tokens.pageBg} transition-colors duration-300`}>
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute left-[-10%] top-[-5%] h-[28rem] w-[28rem] rounded-full bg-[radial-gradient(circle,rgba(58,166,149,0.18)_0%,rgba(58,166,149,0.06)_40%,transparent_72%)]" />
        <div className="absolute right-[-12%] top-[18%] h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle,rgba(224,176,72,0.16)_0%,rgba(224,176,72,0.05)_42%,transparent_74%)]" />
      </div>

      <header className={`sticky top-0 z-50 ${tokens.headerBg} backdrop-blur-xl border-b ${tokens.border}`}>
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between px-6 md:px-12 lg:px-16">
          <div className="flex items-center gap-3">
            <div className={`flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg border shadow-sm ${tokens.cardBg} ${tokens.border} ${tokens.pillBg}`}>
              {branding.logoImageUrl && !hasLogoLoadError ? (
                <img
                  src={branding.logoImageUrl}
                  alt=""
                  className="h-5 w-5 object-contain"
                  onError={() => setHasLogoLoadError(true)}
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="relative inline-flex h-6 w-6 items-center justify-center overflow-hidden rounded-[0.95rem] bg-[linear-gradient(135deg,#b45cff_0%,#8b7dff_62%,#88a3ff_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]"
                >
                  <span className="absolute right-[-1px] top-[-1px] h-2.5 w-2.5 rounded-full bg-[radial-gradient(circle,rgba(110,231,183,0.42)_0%,rgba(110,231,183,0.18)_48%,rgba(110,231,183,0)_78%)] blur-[0.5px]" />
                  <span className="text-[1rem] font-extrabold leading-none text-white drop-shadow-[0_1px_1px_rgba(67,56,202,0.18)]">
                    {branding.logoGlyph || ">"}
                  </span>
                </span>
              )}
            </div>
            <div className="flex flex-col leading-none">
              <span className={`text-sm font-bold ${tokens.textPrimary}`}>{tr("ppl.landing.header.title", { defaultValue: "Reinvention" })}</span>
              <span className={`text-[10px] ${tokens.textMuted}`}>{tr("ppl.landing.header.subtitle", { defaultValue: "Marketplace" })}</span>
            </div>
          </div>

          <div className="hidden md:flex flex-1 max-w-md mx-8">
            <div className="relative w-full">
              <Search className={`absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${tokens.textMuted}`} />
              <input
                type="text"
                placeholder={tr("ppl.searchPlaceholder", { defaultValue: "Search agents by name, department, integration..." })}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    navigate("/ppl-reinv");
                  }
                }}
                className={`h-9 w-full rounded-full border pl-10 pr-4 text-sm ${tokens.inputBg} ${tokens.inputBorder} ${tokens.inputText} ${tokens.inputPlaceholder} ${themeAccent.focusRing} focus:outline-none focus:ring-2 transition-all`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className={`absolute right-3 top-1/2 -translate-y-1/2 ${tokens.textMuted} hover:opacity-70`}
                >
                  <XCircle className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${tokens.textSecondary} transition-colors hover:opacity-80`}
                  title={tr("ppl.theme.label", { defaultValue: "Theme" })}
                  type="button"
                >
                  {theme === "dark" ? <Moon className="h-[18px] w-[18px]" /> : theme === "light" ? <Sun className="h-[18px] w-[18px]" /> : <Palette className="h-[18px] w-[18px]" />}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-36">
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
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className={`flex h-9 items-center gap-2 rounded-xl px-3 ${tokens.textSecondary} transition-colors hover:opacity-80`}
                  title={tr("changeLanguage", { defaultValue: "Change language" })}
                  aria-label={tr("changeLanguage", { defaultValue: "Change language" })}
                  type="button"
                >
                  <Globe className="h-4 w-4" />
                  <span className="text-sm font-semibold uppercase">{currentLanguageOption.shortLabel}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64 p-0 overflow-hidden">
                <DropdownMenuLabel className="px-5 py-4 text-[15px] font-semibold">
                  {tr("changeLanguage", { defaultValue: "Language" })}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {languageOptions.map((option) => (
                  <DropdownMenuItem
                    key={option.id}
                    onClick={() => i18n.changeLanguage(option.id)}
                    className={`cursor-pointer px-5 py-3 text-[15px] ${currentLanguage === option.id ? "font-semibold" : "font-normal"}`}
                  >
                    <span className={currentLanguage === option.id ? themeAccent.softText : ""}>{option.label}</span>
                    {currentLanguage === option.id && <CheckCircle2 className="ml-auto h-4 w-4" style={{ color: themeAccent.color }} />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <button
              className={`relative flex h-9 w-9 items-center justify-center rounded-full transition-colors ${tokens.textSecondary} ${tokens.filterInactiveHover}`}
              style={{ pointerEvents: "none" }}
              title={tr("common.notifications", { defaultValue: "Notifications" })}
              aria-label={tr("common.notifications", { defaultValue: "Notifications" })}
              type="button"
            >
              <Bell className="h-[18px] w-[18px]" />
              <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-destructive" />
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className={`h-9 w-9 rounded-full ${themeAccent.solidBg} ${themeAccent.solidShadow} ml-1 flex items-center justify-center text-xs font-semibold text-white transition-all hover:scale-[1.02]`}
                  type="button"
                >
                  {initials}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel className="text-xs">{tr("ppl.persona.label", { defaultValue: "Persona" })}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {[
                  { id: "employee", label: tr("ppl.persona.employee", { defaultValue: "Employee" }), icon: Users, route: "/ppl-reinv" },
                  { id: "consumer", label: tr("ppl.persona.consumer", { defaultValue: "Consumer" }), icon: Globe, route: "/ppl-reinv-consumer" },
                  { id: "orgadmin", label: tr("ppl.persona.orgadmin", { defaultValue: "Org Admin" }), icon: Shield, route: "/ppl-reinv-orgadmin" },
                  { id: "engineering", label: tr("ppl.persona.engineering", { defaultValue: "Engineering" }), icon: HardHat, route: "/ppl-reinv-engineering" },
                ].filter((option) => isPersonaVisible(option, roles)).map((option) => (
                  <DropdownMenuItem key={option.id} onClick={() => handleExplore(option)} className="cursor-pointer">
                    <option.icon className="mr-2 h-4 w-4" />
                    {option.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        <section className="px-6 pb-16 pt-20 md:px-12 lg:px-16">
          <div className="mx-auto max-w-[1200px]">
            <motion.div {...fadeUp(0)} className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${tokens.pillBg} ${tokens.pillBorder} ${themeAccent.softText}`}>
              <Sparkles className="h-3.5 w-3.5" />
              {branding.heroBadge}
            </motion.div>

            <motion.h1
              {...fadeUp(0.05)}
              className={`mt-6 max-w-4xl text-[2.8rem] font-extrabold leading-[1.05] tracking-tight md:text-[4.25rem] ${tokens.textPrimary}`}
            >
              {tr("ppl.landing.hero.title", { defaultValue: "Discover, compare, and launch enterprise AI agents from one curated marketplace." })}
            </motion.h1>

            <motion.p {...fadeUp(0.1)} className={`mt-5 max-w-2xl text-lg leading-relaxed ${tokens.heroSubtext}`}>
              {tr("ppl.landing.hero.subtitle", { defaultValue: "Take reference-driven access to the Reinvention catalog with persona-aware entry points, validated agents, and a cleaner path into the full marketplace experience." })}
            </motion.p>

            <motion.div {...fadeUp(0.15)} className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleExplore({ route: "/ppl-reinv" })}
                className={`inline-flex h-11 items-center gap-2 rounded-xl px-6 text-sm font-semibold text-white transition-all active:scale-[0.97] ${themeAccent.solidBg} ${themeAccent.solidHover} ${themeAccent.solidShadow}`}
              >
                {tr("ppl.landing.hero.primaryCta", { defaultValue: "Explore Full Catalog" })}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => document.getElementById("landing-catalog")?.scrollIntoView({ behavior: "smooth" })}
                className={`inline-flex h-11 items-center rounded-xl border px-6 text-sm font-semibold transition-all active:scale-[0.97] ${tokens.filterInactiveBg} ${tokens.filterInactiveBorder} ${tokens.filterInactiveText} ${tokens.filterInactiveHover}`}
              >
                {tr("ppl.landing.hero.secondaryCta", { defaultValue: "Browse Preview" })}
              </button>
            </motion.div>

            <motion.div {...fadeUp(0.2)} className="mt-14 grid grid-cols-2 gap-4 md:grid-cols-4">
              {stats.map((stat) => (
                <div key={stat.label} className={`rounded-2xl border p-5 shadow-sm ${tokens.cardBg} ${tokens.border}`}>
                  <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${tokens.pillBg}`}>
                    <stat.icon className={`h-5 w-5 ${themeAccent.softText}`} />
                  </div>
                  <div className={`text-3xl font-bold ${tokens.textPrimary}`}>{stat.value}</div>
                  <div className={`mt-1 text-xs ${tokens.textMuted}`}>{stat.label}</div>
                </div>
              ))}
            </motion.div>
          </div>
        </section>

        <section className="px-6 py-16 md:px-12 lg:px-16">
          <div className="mx-auto grid max-w-[1200px] gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <motion.div {...fadeUp(0.05)}>
              <h2 className={`text-3xl font-bold ${tokens.textPrimary}`}>{tr("ppl.landing.overview.title", { defaultValue: "Why start from the landing page" })}</h2>
              <p className={`mt-4 max-w-2xl text-base leading-relaxed ${tokens.textMuted}`}>
                {tr("ppl.landing.overview.subtitle", { defaultValue: "This page is the guided entry into the same Reinvention experience. It gives teams a fast overview of what is available, which persona to choose, and where to go next before entering the main workspace." })}
              </p>
              <div className="mt-8 space-y-4">
                {featureCards.map((feature, index) => (
                  <motion.div key={feature.titleKey} {...fadeUp(0.1 + index * 0.05)} className="flex items-start gap-4">
                    <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${tokens.pillBg} ${tokens.pillBorder}`}>
                      <feature.icon className={`h-4 w-4 ${themeAccent.softText}`} />
                    </div>
                    <div>
                      <h3 className={`text-sm font-semibold ${tokens.textPrimary}`}>{tr(feature.titleKey, { defaultValue: feature.titleDefault })}</h3>
                      <p className={`mt-1 text-sm leading-relaxed ${tokens.textMuted}`}>{tr(feature.descriptionKey, { defaultValue: feature.descriptionDefault })}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            <motion.div {...fadeUp(0.15)}>
              <div className={`overflow-hidden rounded-[28px] border shadow-lg ${tokens.cardBg} ${tokens.border}`}>
                <div className={`flex items-center gap-2 border-b px-5 py-4 ${tokens.border} ${tokens.headerBg}`}>
                  <div className="flex gap-1.5">
                    <span className="h-3 w-3 rounded-full bg-destructive" />
                    <span className="h-3 w-3 rounded-full bg-warning" />
                    <span className="h-3 w-3 rounded-full bg-success" />
                  </div>
                  <div className={`ml-3 rounded-full px-3 py-1 text-[11px] ${tokens.pillBg} ${tokens.textMuted}`}>
                    /ppl-reinv
                  </div>
                </div>
                <div className="space-y-3 p-5">
                  {catalogAgents.slice(0, 4).map((agent) => (
                    <div key={agent.id} className={`flex items-center gap-3 rounded-2xl border p-3 ${tokens.cardBg} ${tokens.border}`}>
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${tokens.pillBg}`}>
                        <Bot className={`h-4 w-4 ${themeAccent.softText}`} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className={`truncate text-sm font-semibold ${tokens.textPrimary}`}>{agent.name}</div>
                        <div className={`truncate text-xs ${tokens.textMuted}`}>{agent.department}</div>
                      </div>
                      <div className="flex items-center gap-1 text-warning">
                        <Star className="h-3.5 w-3.5 fill-current" />
                        <span className="text-xs font-semibold">{Number(agent.rating || 4.8).toFixed(1)}</span>
                      </div>
                      <CheckCircle2 className="h-4 w-4 text-success" />
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        <section id="landing-catalog" className="px-6 py-16 md:px-12 lg:px-16">
          <div className="mx-auto max-w-[1200px]">
            <motion.div {...fadeUp(0)}>
              <h2 className={`text-3xl font-bold ${tokens.textPrimary}`}>{tr("ppl.landing.preview.title", { defaultValue: "Marketplace preview" })}</h2>
              <p className={`mt-3 max-w-2xl text-sm leading-relaxed ${tokens.textMuted}`}>
                {tr("ppl.landing.preview.subtitle", { defaultValue: "Review a compact preview of departments and sample agents, then move into the full catalog at `/ppl-reinv`." })}
              </p>
            </motion.div>

            <div className="mt-8 flex flex-wrap gap-2">
              {departmentTabs.map((department) => (
                <button
                  key={department}
                  type="button"
                  onClick={() => setSelectedDepartment(department)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition-all ${selectedDepartment === department ? `${themeAccent.solidBg} text-white ${themeAccent.solidShadow}` : `${tokens.filterInactiveBg} ${tokens.filterInactiveBorder} ${tokens.filterInactiveText} border ${tokens.filterInactiveHover}`}`}
                >
                  {department}
                </button>
              ))}
            </div>

            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {previewAgents.map((agent, index) => (
                <motion.button
                  key={agent.id}
                  {...fadeUp(index * 0.05)}
                  type="button"
                  onClick={() => handleExplore("/ppl-reinv")}
                  className={`group rounded-[24px] border p-5 text-left transition-all ${tokens.cardBg} ${tokens.border} ${tokens.cardHoverBorder}`}
                >
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <span className="rounded-full border border-warning/20 bg-warning/16 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-warning shadow-[inset_0_1px_0_hsl(var(--warning)/0.08)]">
                      {agent.department}
                    </span>
                    <div className="flex items-center gap-1 rounded-full border border-warning/20 bg-warning/16 px-2.5 py-1 text-warning shadow-[inset_0_1px_0_hsl(var(--warning)/0.08)]">
                      <Star className="h-3.5 w-3.5 fill-current" />
                      <span className={`text-xs font-semibold ${tokens.textPrimary}`}>{Number(agent.rating || 4.8).toFixed(1)}</span>
                    </div>
                  </div>
                  <h3 className={`text-base font-semibold ${tokens.textPrimary}`}>{agent.name}</h3>
                  <p className={`mt-2 line-clamp-3 text-sm leading-relaxed ${tokens.textMuted}`}>{agent.description}</p>
                  <div className={`mt-5 flex items-center justify-between text-xs ${tokens.textMuted}`}>
                    <span>{Array.isArray(agent.integrations) ? agent.integrations.slice(0, 2).join(", ") || "Enterprise" : "Enterprise"}</span>
                    <span className={`inline-flex items-center gap-1 font-semibold ${themeAccent.softText}`}>
                      {tr("ppl.landing.preview.open", { defaultValue: "Open" })}
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </section>

        <section className="px-6 py-16 md:px-12 lg:px-16">
          <div className="mx-auto max-w-[1200px]">
            <motion.div {...fadeUp(0)} className={`rounded-[32px] border px-6 py-10 md:px-10 ${tokens.cardBg} ${tokens.border}`}>
              <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
                <div>
                  <h2 className={`text-3xl font-bold ${tokens.textPrimary}`}>{tr("ppl.landing.routes.title", { defaultValue: "Choose where you want to go next" })}</h2>
                  <p className={`mt-3 max-w-2xl text-sm leading-relaxed ${tokens.textMuted}`}>
                    {tr("ppl.landing.routes.subtitle", { defaultValue: "Every entry below redirects into the corresponding destination. Employee view opens `/ppl-reinv` directly, and the other personas land on their dedicated routes." })}
                  </p>
                </div>
                <div className="flex flex-wrap gap-3 lg:justify-end">
                  {[
                    { id: "employee", label: tr("ppl.persona.employee", { defaultValue: "Employee" }), route: "/ppl-reinv", icon: Users },
                    { id: "consumer", label: tr("ppl.persona.consumer", { defaultValue: "Consumer" }), route: "/ppl-reinv-consumer", icon: Globe },
                    { id: "orgadmin", label: tr("ppl.persona.orgadmin", { defaultValue: "Org Admin" }), route: "/ppl-reinv-orgadmin", icon: Shield },
                    { id: "engineering", label: tr("ppl.persona.engineering", { defaultValue: "Engineering" }), route: "/ppl-reinv-engineering", icon: HardHat },
                  ].filter((option) => isPersonaVisible(option, roles)).map((option) => (
                    <button
                      key={option.label}
                      type="button"
                      onClick={() => handleExplore(option)}
                      className={`inline-flex h-11 items-center gap-2 rounded-xl border px-5 text-sm font-semibold transition-all ${tokens.filterInactiveBg} ${tokens.filterInactiveBorder} ${tokens.filterInactiveText} ${tokens.filterInactiveHover}`}
                    >
                      <option.icon className="h-4 w-4" />
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        <section className="px-6 pb-20 pt-4 md:px-12 lg:px-16">
          <div className="mx-auto max-w-[1200px] text-center">
            <motion.div {...fadeUp(0)}>
              <h2 className={`text-2xl font-bold ${tokens.textPrimary}`}>{tr("ppl.landing.finalCta.title", { defaultValue: "Ready to enter the marketplace?" })}</h2>
              <p className={`mt-3 ${tokens.textMuted}`}>{tr("ppl.landing.finalCta.subtitle", { defaultValue: "Start from the landing page and continue into the full employee marketplace experience." })}</p>
              <button
                type="button"
                onClick={() => handleExplore("/ppl-reinv")}
                className={`mt-6 inline-flex h-12 items-center gap-2 rounded-xl px-8 text-sm font-semibold text-white transition-all active:scale-[0.97] ${themeAccent.solidBg} ${themeAccent.solidHover} ${themeAccent.solidShadow}`}
              >
                {tr("ppl.landing.finalCta.button", { defaultValue: "Open Marketplace" })}
                <ArrowRight className="h-4 w-4" />
              </button>
            </motion.div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default function PPLReInventedLanding() {
  return (
    <PPLThemeProvider>
      <LandingInner />
    </PPLThemeProvider>
  );
}