import React, { useState } from "react";
import { motion } from "framer-motion";
import { Activity, Eye, FileCheck, Heart, Play, Server, ShieldCheck, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import appConfig from "@/config/runtimeBranding";

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.article />)
const _motion = motion;

const readUsage = (rawUsage) => {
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
};

const getAssetLabels = (asset) => {
  if (Array.isArray(asset?.catalog_data_names)) return asset.catalog_data_names.filter(Boolean);
  if (asset?.catalog_data_name) return [asset.catalog_data_name];
  if (asset?.catalogDataName) return [asset.catalogDataName];
  return [];
};

const badgeIcons = {
  "IT Verified": ShieldCheck,
  "NERC Compliant": FileCheck,
  "Audit Enabled": Eye,
  "PUC Approved": ShieldCheck,
  "Safety Certified": ShieldCheck,
  "OSHA Compliant": ShieldCheck,
};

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

function darkenHslColor(color, amount = 12) {
  if (typeof color !== "string") return color;

  const match = color.trim().match(/^hsl\(\s*([\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%\s*\)$/i);
  if (!match) return color;

  const [, hue, saturation, lightness] = match;
  const darkerLightness = Math.max(0, Number(lightness) - amount);
  return `hsl(${hue}, ${saturation}%, ${darkerLightness}%)`;
}

export default function PPLAssetPreviewCard({ asset, type, light, emphasized = false, isFavorite = false, onToggleFavorite, onPrimary, onDetails }) {
  const { t: tr } = useTranslation();
  const [hovered, setHovered] = useState(false);
  const [runAgentHovered, setRunAgentHovered] = useState(false);
  const primaryColor = appConfig?.theme?.colors?.primary || "hsl(184, 53%, 54%)";
  const runAgentHoverColor = darkenHslColor(primaryColor);
  const runAgentTextColor = appConfig?.theme?.cta?.primaryText || appConfig?.theme?.colors?.text || "hsl(0, 0%, 100%)";
  const usage = readUsage(asset?.usage);
  const title = asset?.name || asset?.title || asset?.serverName || asset?.mcpName || tr("ppl.reinventedLanding.tiles.untitled", { defaultValue: "Untitled" });
  const description = asset?.description || asset?.summary || tr("common.noDescriptionProvided", { defaultValue: "No description provided." });
  const ratingValue = Number(usage?.rating || asset?.rating || 4.8);
  const rating = Number.isFinite(ratingValue) ? ratingValue.toFixed(1) : "4.8";
  const labels = getAssetLabels(asset).slice(0, 2);
  const runStatus= asset?.run_status
  const catalogLabel = labels.join(", ") || (type === "agents"
    ? tr("common.agent", { defaultValue: "Agent" })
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
  const primaryLabel = type === "agents"
    ? tr("common.runAgent", { defaultValue: "Run Agent" })
    : tr("ppl.reinventedLanding.tiles.viewMcp", { defaultValue: "View MCP" });
  const hasPrimaryAction = type === "agents";
  const highlighted = emphasized || hovered;
  const shellClass = light
    ? highlighted
      ? "bg-[image:var(--brand-gradient)]"
      : "bg-[var(--brand-surface-soft)]"
    : "bg-[hsl(183_30%_12%)] border-[hsl(183_30%_18%)] hover:border-[hsl(174_33%_49%/0.4)]";
  const surfaceClass = light ? "bg-white" : "bg-[hsl(183_30%_12%)]";
  const wrapperClass = light
    ? "rounded-[20px] p-[1px]"
    : "group relative overflow-hidden rounded-2xl border p-6 transition-all duration-300";
  const containerClass = light
    ? "rounded-[19px] border border-transparent px-6 pb-7 pt-6"
    : "px-0 pb-0 pt-0";
  const shadowClass = light
    ? "shadow-[0_10px_28px_rgba(215,225,231,0.12)] hover:shadow-[0_14px_34px_rgba(210,222,229,0.18)]"
    : "shadow-[0_8px_24px_hsl(183_43%_4%/0.45),0_2px_8px_hsl(183_43%_4%/0.28)] hover:shadow-[0_16px_48px_hsl(183_43%_3%/0.55),0_6px_18px_hsl(183_43%_4%/0.35)]";
  const typeBadgeClass = light
    ? "bg-[hsl(34_85%_94%)] text-[hsl(30_67%_52%)]"
    : "bg-[hsl(39_55%_18%)] text-[hsl(39_88%_70%)]";
  const titleClass = light ? "text-[var(--brand-foreground)]" : "text-[hsl(0_0%_96%)]";
  const ratingBadgeClass = light
    ? "bg-[hsl(35_100%_96%)] text-[hsl(25_22%_22%)]"
    : "bg-[hsl(39_42%_20%)] text-[hsl(39_82%_82%)]";
  const metaDividerClass = light ? "text-[hsl(216_12%_84%)]" : "text-[hsl(183_30%_20%)]";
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
  const favoriteLabel = isFavorite
    ? tr("common.removeFromFavorites", { defaultValue: "Remove from favorites" })
    : tr("common.addToFavorites", { defaultValue: "Add to favorites" });
  const primaryButtonClass = "inline-flex h-9 w-full max-w-[200px] rounded-[8px] px-5 text-white text-[11px] font-semibold items-center justify-center active:scale-[0.97]";
  const secondaryButtonClass = light
    ? "inline-flex h-9 w-full max-w-[160px] rounded-[8px] border border-[var(--brand-primary)] bg-white px-5 text-[11px] font-medium text-[var(--brand-primary)] items-center justify-center transition-all duration-200 hover:bg-[hsl(var(--muted))]"
    : "inline-flex h-9 w-full max-w-[160px] rounded-[8px] border border-[var(--brand-primary)] bg-[hsl(var(--secondary)_/0.2)] px-5 text-[11px] font-medium text-[var(--brand-primary)] items-center justify-center transition-all duration-200 hover:bg-[hsl(var(--secondary)_/0.4)]";

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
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
              style={{ ...singleLineClampStyle }}
            >
              {catalogLabel}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {typeof onToggleFavorite === "function" && (
              <button
                type="button"
                onClick={() => onToggleFavorite(asset)}
                title={favoriteLabel}
                aria-label={favoriteLabel}
                className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${favoriteButtonClass}`}
              >
                <Heart className={`h-[18px] w-[18px] ${favoriteIconClass}`} />
              </button>
            )}
            <div className={`flex items-center gap-1.5 rounded-full px-3 py-1 ${ratingBadgeClass}`}>
              <Star className="h-3 w-3 fill-[var(--brand-icon-accent)] text-[var(--brand-icon-accent)]" />
              <span className="text-[12px]">{rating}</span>
            </div>
          </div>
        </div>

        <div className="relative mb-3 flex-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <h3 className={`w-full text-[15px] font-medium leading-[1.2] md:text-[17px] ${titleClass}`} style={singleLineClampStyle}>
                {title}
              </h3>
            </TooltipTrigger>
            <TooltipContent side="top" align="start" className="max-w-xs text-xs">
              {title}
            </TooltipContent>
          </Tooltip>

          <p className={`mt-4 min-h-[58px] text-[12px] leading-[1.5] ${descriptionClass}`} style={descriptionClampStyle} title={description}>
            {description}
          </p>
        </div>

        <div className={`relative mb-3 flex items-center gap-1.5 text-[11px] ${light ? "text-[#98a2b3]" : "text-[hsl(174_12%_60%)]"}`}>
          <Activity className="h-3.5 w-3.5" />
          <span className="font-medium">{runCount}</span>
          <span className={metaDividerClass}>•</span>
          <span className="truncate">{integrationsLabel}</span>
        </div>

        <div className="relative mb-4 flex items-center gap-1.5 min-w-0">
          {(badges.length > 0 ? badges.slice(0, 2) : labels).map((badge) => {
            const Icon = badgeIcons[badge] || ShieldCheck;
            return (
              <span
                key={badge}
                title={badge}
                className={`flex max-w-[120px] items-center gap-1 rounded-[16px] px-3 py-1.5 text-[9px] font-medium whitespace-nowrap overflow-hidden truncate ${chipClass}`}
              >
                {badges.length > 0 && <Icon className="h-3 w-3 shrink-0" />}
                <span className="truncate">{badge}</span>
              </span>
            );
          })}
          {badges.length > 2 && (
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[9px] font-medium ${chipClass}`}>
              +{badges.length - 2}
            </span>
          )}
        </div>

        <div className={`relative mt-auto flex flex-nowrap items-center justify-center gap-3 border-t pt-4 ${light ? "border-[#d9e3e8]" : "border-[hsl(183_26%_18%)]"}`}>
          {(hasPrimaryAction && runStatus) && (
            <button
              type="button"
              onClick={onPrimary}
              className={primaryButtonClass}
              style={{
                backgroundColor: runAgentHovered ? runAgentHoverColor : primaryColor,
                color: runAgentTextColor,
                boxShadow: runAgentHovered ? `0 4px 14px ${primaryColor}66` : "none",
                transition: "background-color 0.15s ease, box-shadow 0.15s ease",
              }}
              onMouseEnter={() => setRunAgentHovered(true)}
              onMouseLeave={() => setRunAgentHovered(false)}
            >
              {primaryLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onDetails}
            className={secondaryButtonClass}
          >
            {tr("common.details", { defaultValue: "Details" })}
          </button>
        </div>
      </div>
    </motion.article>
  );
}
