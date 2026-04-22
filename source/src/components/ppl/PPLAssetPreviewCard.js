import React, { useState } from "react";
import { motion } from "framer-motion";
import { Heart, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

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

export default function PPLAssetPreviewCard({ asset, type, light, emphasized = false, isFavorite = false, onToggleFavorite, onPrimary, onDetails }) {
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
  const shellClass = highlighted
    ? "bg-[linear-gradient(90deg,#53c0c8_0%,#d5a84d_100%)]"
    : light
      ? "bg-[#dde6eb]"
      : "bg-[rgba(116,153,160,0.34)]";
  const surfaceClass = light ? "bg-white" : "bg-[hsl(183_30%_12%)]";
  const typeBadgeClass = light
    ? "bg-[hsl(34_85%_94%)] text-[hsl(30_67%_52%)]"
    : "bg-[hsl(39_55%_18%)] text-[hsl(39_88%_70%)]";
  const titleClass = light ? "text-[#111827]" : "text-[hsl(0_0%_96%)]";
  const ratingBadgeClass = light
    ? "bg-[hsl(35_100%_96%)] text-[hsl(25_22%_22%)]"
    : "bg-[hsl(39_42%_20%)] text-[hsl(39_82%_82%)]";
  const descriptionClass = light ? "text-[#4b5563]" : "text-[hsl(174_12%_66%)]";
  const labelClass = light
    ? "bg-[hsl(31_82%_94%)] text-[hsl(28_58%_52%)]"
    : "bg-[hsl(183_24%_18%)] text-[hsl(174_26%_73%)]";
  const fallbackLabelClass = light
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
  const favoriteLabel = isFavorite
    ? tr("common.removeFromFavorites", { defaultValue: "Remove from favorites" })
    : tr("common.addToFavorites", { defaultValue: "Add to favorites" });

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={[
        "h-full rounded-[20px] p-[1px] shadow-[0_10px_28px_rgba(215,225,231,0.12)] transition-all duration-300 hover:-translate-y-[2px] hover:shadow-[0_14px_34px_rgba(210,222,229,0.18)]",
        shellClass,
      ].join(" ")}
    >
      <div className={`flex h-full flex-col rounded-[19px] border border-transparent px-6 pb-7 pt-6 ${surfaceClass}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className={`inline-flex rounded-full px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.12em] ${typeBadgeClass}`}>
              {typeLabel}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {typeof onToggleFavorite === "function" && type === "agents" && (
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
            <div className={`inline-flex h-7 items-center gap-2 rounded-full px-4 text-[12px] font-medium ${ratingBadgeClass}`}>
              <Star className="h-3.5 w-3.5 fill-[#d8a63c] text-[#d8a63c]" />
              <span>{rating}</span>
            </div>
          </div>
        </div>

        <Tooltip>
          <TooltipTrigger asChild>
            <h3 className={`mt-4 w-full truncate text-[15px] font-semibold leading-[1.2] md:text-[17px] ${titleClass}`}>
              {title}
            </h3>
          </TooltipTrigger>
          <TooltipContent side="top" align="start" className="max-w-xs text-xs">
            {title}
          </TooltipContent>
        </Tooltip>

        <p className={`mt-4 line-clamp-3 min-h-[58px] text-[12px] leading-[1.5] ${descriptionClass}`}>
          {description}
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          {labels.length > 0 ? labels.map((label) => (
            <span key={label} className={`rounded-full px-2.5 py-1 text-[9px] font-medium ${labelClass}`}>
              {label}
            </span>
          )) : (
            <span className={`rounded-full px-2.5 py-1 text-[9px] font-medium ${fallbackLabelClass}`}>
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
