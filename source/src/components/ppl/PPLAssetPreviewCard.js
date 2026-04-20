import React, { useState } from "react";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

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

export default function PPLAssetPreviewCard({ asset, type, light, emphasized = false, onPrimary, onDetails }) {
  const [hovered, setHovered] = useState(false);
  const usage = readUsage(asset?.usage);
  const title = asset?.name || asset?.title || asset?.serverName || asset?.mcpName || "Untitled";
  const description = asset?.description || asset?.summary || "No description available.";
  const ratingValue = Number(usage?.rating || asset?.rating || 4.8);
  const rating = Number.isFinite(ratingValue) ? ratingValue.toFixed(1) : "4.8";
  const labels = getAssetLabels(asset).slice(0, 2);
  const primaryLabel = type === "agents" ? "Run Agent" : "View MCP";
  const typeLabel = type === "agents" ? "Agent" : "MCP";
  const highlighted = emphasized || hovered;

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={[
        "rounded-[20px] p-[1px] shadow-[0_10px_28px_rgba(215,225,231,0.12)] transition-all duration-300 hover:-translate-y-[2px] hover:shadow-[0_14px_34px_rgba(210,222,229,0.18)]",
        highlighted
          ? "bg-[linear-gradient(90deg,#53c0c8_0%,#d5a84d_100%)]"
          : "bg-[#dde6eb]",
      ].join(" ")}
    >
      <div className="rounded-[19px] border border-transparent bg-white px-6 pb-7 pt-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-flex rounded-full bg-[hsl(34_85%_94%)] px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.12em] text-[hsl(30_67%_52%)]">
              {typeLabel}
            </span>
            <Tooltip>
              <TooltipTrigger asChild>
                <h3 className="mt-4 min-h-[44px] line-clamp-2 text-[15px] font-semibold leading-[1.2] text-[#111827] md:min-h-[48px] md:text-[17px]">
                  {title}
                </h3>
              </TooltipTrigger>
              <TooltipContent side="top" align="start" className="max-w-xs text-xs">
                {title}
              </TooltipContent>
            </Tooltip>
          </div>
          <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#6b7280]">
            <Sparkles className="h-3.5 w-3.5 text-[#f1b24e]" />
            {rating}
          </div>
        </div>

        <p className="mt-4 line-clamp-3 min-h-[58px] text-[12px] leading-[1.5] text-[#4b5563]">
          {description}
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          {labels.length > 0 ? labels.map((label) => (
            <span key={label} className="rounded-full bg-[hsl(31_82%_94%)] px-2.5 py-1 text-[9px] font-medium text-[hsl(28_58%_52%)]">
              {label}
            </span>
          )) : (
            <span className="rounded-full bg-[hsl(191_56%_94%)] px-2.5 py-1 text-[9px] font-medium text-[hsl(189_58%_39%)]">
              {light ? "Featured" : "Catalog"}
            </span>
          )}
        </div>

        <div className="mt-8 flex items-center gap-3">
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
            className="inline-flex h-[32px] min-w-[88px] items-center justify-center rounded-[6px] border border-[#53bec7] px-4 text-[11px] font-medium text-[#53bec7] transition-colors hover:bg-[#f8fcfc]"
          >
            Details
          </button>
        </div>
      </div>
    </motion.article>
  );
}
