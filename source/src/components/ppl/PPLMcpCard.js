import React, { useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import { Activity, Star, ShieldCheck, FileCheck, Eye, Server, Heart } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSelector } from 'react-redux';
import { useMutation } from "@apollo/client/react";
import { addFavoriteAssetMutation, removeFavoriteAssetMutation } from "../../helpers/GraphQL/Mutations";
import { usePPLTheme, p, accent } from "./PPLThemeContext";

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

const badgeIcons = {
  "IT Verified": ShieldCheck,
  "Audit Enabled": Eye,
  "SOC 2": ShieldCheck,
  "MCP Certified": FileCheck,
  "ITIL Aligned": FileCheck,
};

const PPLMcpCard = ({ mcp, index = 0, onDetails, filterLabel, fetchFavorite }) => {
  const { t: tr } = useTranslation();
  const { theme } = usePPLTheme();
  const tk = p(theme);
  const a = accent(theme);
  const light = theme === "light";
  const selectedFavorite = useSelector((state) => state?.commonReducer?.selectedFavorite);
  const { enterpriseId } = useSelector((state) => state?.UserReducer);
  const isFavorite = Boolean(selectedFavorite.filter(items => items.asset_id === mcp.asset_id).length);
  const favoriteLabel = isFavorite
    ? tr("common.removeFromFavorites", { defaultValue: "Remove from favorites" })
    : tr("common.addToFavorites", { defaultValue: "Add to favorites" });
  const [addFavoriteAsset] = useMutation(addFavoriteAssetMutation);
  const [removeFavoriteAsset] = useMutation(removeFavoriteAssetMutation);

  const handleAddAndRemoveFavorite = (asset_id) => {
    if (selectedFavorite.filter(items => items.asset_id === mcp.asset_id).length) {
      removeFavoriteAsset({ variables: { assetId: asset_id, enterpriseId: enterpriseId } }).then(
        response => {
          if (response?.data?.removeFavoriteAsset?.statusCode === 200) {
            fetchFavorite?.();
          }
        }
      );
    } else {
      addFavoriteAsset({ variables: { assetId: asset_id, enterpriseId: enterpriseId } }).then(
        response => {
          if (response?.data?.addFavoriteAsset?.statusCode === 200) {
            fetchFavorite?.();
          }
        }
      );
    }
  };

  const title = useMemo(
    () => mcp?.name || mcp?.title || mcp?.serverName || mcp?.mcpName || tr("common.unnamed", { defaultValue: "Unnamed" }),
    [mcp, tr]
  );
  const description = useMemo(() => mcp?.description || mcp?.subtitle || mcp?.summary || "", [mcp]);
  const department = useMemo(
    () =>
      mcp?.catalog_data_names ||
      tr("common.mcps", { defaultValue: "MCP Servers" }),
    [mcp, tr]
  );

  const normalizedFilter = filterLabel?.includes(":")
    ? filterLabel.split(":")[1].trim().toLowerCase()
    : filterLabel?.trim().toLowerCase();

  const names = Array.isArray(mcp?.catalog_data_names)
    ? mcp.catalog_data_names
    : mcp?.catalog_data_names
    ? [mcp.catalog_data_names]
    : [];

  const sortedNames = normalizedFilter
    ? names.slice().sort((a, b) => {
        const aMatch =
          a?.toLowerCase().trim() === normalizedFilter.toLowerCase();
        const bMatch =
          b?.toLowerCase().trim() === normalizedFilter.toLowerCase();

        return bMatch - aMatch;
      })
    : names;

  const catalogLabel = sortedNames.join(", ");
  const usageData = mcp?.usage ? JSON.parse(mcp?.usage) : null;
  const ratingRaw = usageData?.rating;
  const ratingValue = Number(ratingRaw);
  const rating = Number.isFinite(ratingValue) ? ratingValue : 4.9;
  const usageCount = usageData?.total_runs;

  const integrationsRaw =
    mcp?.integrations ??
    mcp?.clients ??
    mcp?.supportedClients ??
    mcp?.supported_clients ??
    mcp?.clientConfigurations;
  const integrations = useMemo(() => {
    if (Array.isArray(integrationsRaw)) return integrationsRaw.filter(Boolean);
    if (typeof integrationsRaw === "string") {
      return integrationsRaw.split(",").map((s) => String(s).trim()).filter(Boolean);
    }
    return [];
  }, [integrationsRaw]);
  const integrationsLabel = integrations.length ? integrations.join(" · ") : tr("common.na", { defaultValue: "N/A" });

  const badges = useMemo(() => {
    const raw = mcp?.capabilities ?? mcp?.badges ?? mcp?.tags ?? mcp?.certifications;
    return Array.isArray(raw) ? raw.filter(Boolean) : [];
  }, [mcp]);

  const handleDetails = useCallback(() => onDetails?.(mcp), [mcp, onDetails]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: index * 0.05, ease: [0.25, 0.46, 0.45, 0.94] }}
      whileHover={{ y: -4, transition: { duration: 0.25, ease: "easeOut" } }}
      className={`group relative ${tk.cardBg} rounded-2xl border ${tk.border} p-6 ${tk.cardHoverBorder} transition-all duration-300 overflow-hidden flex flex-col`}
    >
      <div className={`absolute top-0 left-6 right-6 h-[1px] bg-gradient-to-r from-transparent ${tk.glowLine} to-transparent ${tk.glowLineHover} transition-all duration-500`} />
      <div className={`absolute -top-20 -right-20 w-40 h-40 rounded-full ${tk.glowOrb} ${tk.glowOrbHover} blur-3xl transition-all duration-700 pointer-events-none`} />

      <div className="relative flex items-start justify-between mb-3 gap-3">
        <div className="min-w-0 space-y-2">
          <span title={catalogLabel} className={`inline-block max-w-full px-3.5 py-1.5 rounded-[18px] text-[11px] font-medium tracking-[0.08em] uppercase truncate ${a.softBg} ${a.softText}`}>
            {catalogLabel}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            title={favoriteLabel}
            aria-label={favoriteLabel}
            onClick={(event) => {
              event.stopPropagation();
              handleAddAndRemoveFavorite(mcp.asset_id);
            }}
            className={`h-8 w-8 rounded-full flex items-center justify-center transition-colors ${light ? "hover:bg-[hsl(0_80%_97%)]" : tk.detailBtnHover}`}
          >
            <Heart
              className={`h-[18px] w-[18px] flex-shrink-0 ${isFavorite ? "fill-[hsl(0_72%_55%)] text-[hsl(0_72%_55%)]" : tk.textMuted}`}
            />
          </button>
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full ${theme === "light" ? "bg-[hsl(35_100%_96%)]" : "bg-[hsl(42_40%_18%)]"}`}>
            <Star className="h-3 w-3 text-[hsl(42_70%_57%)] fill-[hsl(42_70%_57%)]" />
            <span className={`text-sm font-medium ${theme === "light" ? "text-[hsl(25_22%_22%)]" : tk.textPrimary}`}>{rating.toFixed(1)}</span>
          </div>
        </div>
      </div>

      <div className="relative mb-3 flex-1">
  <h3
    title={title}
    className={`
      text-[15px] font-bold ${tk.textPrimary} mb-1.5 leading-snug tracking-tight 
      transition-colors duration-300 group-hover:opacity-90
      whitespace-nowrap overflow-hidden text-ellipsis
    `}
  >
    {title}
  </h3>

  {description ? (
    <p
      title={description}
      className={`
        text-[13px] ${tk.textSecondary} leading-relaxed 
        line-clamp-2 overflow-hidden
      `}
    >
      {description}
    </p>
  ) : (
    <p
      className={`text-[13px] ${tk.textMuted} leading-relaxed`}
    >
      {tr("common.noDescription", { defaultValue: "No description available." })}
    </p>
  )}
</div>

      <div className={`relative flex items-center gap-1.5 text-xs ${tk.textMuted} mb-3`}>
        <Activity className="h-3.5 w-3.5" />
        <span className="font-medium">{usageCount == null ? "—" : Number(usageCount).toLocaleString()}</span>
        <span className={theme === "light" ? "text-[hsl(216_12%_84%)]" : "text-[hsl(183_30%_20%)]"}>•</span>
        <span className="truncate">{integrationsLabel}</span>
      </div>

     <div className="relative flex items-center gap-1.5 mb-4 min-w-0 overflow-hidden">
  {(badges || []).slice(0, 2).map((badge) => {
    const Icon = badgeIcons[badge] || Server;

    return (
      <span
        key={badge}
        title={badge}
        className={`
          flex items-center gap-1 px-3 py-1.5 rounded-[16px] text-[11px] font-medium
          max-w-[120px] whitespace-nowrap overflow-hidden truncate shrink-0
          ${a.metadataBadgeBg} ${a.metadataBadgeText}
        `}
      >
        <Icon className="h-3 w-3 shrink-0" />
        <span className="truncate">{badge}</span>
      </span>
    );
  })}

  {/* +N Count */}
  {badges?.length > 2 && (
    <span
      title={badges.slice(2).join(", ")}
      className={`
        flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-medium shrink-0
        ${a.metadataBadgeBg} ${a.metadataBadgeText}
      `}
    >
      +{badges.length - 2}
    </span>
  )}
</div>
      <div className={`relative flex flex-nowrap items-center justify-start gap-3 pt-4 border-t ${tk.border}`}>
        <button
          type="button"
          onClick={handleDetails}
          className={`flex-1 h-9 px-4 rounded-xl text-sm font-medium ${tk.detailBtnText} ${tk.detailBtnHover} transition-all duration-200`}
        >
          {tr("common.details", { defaultValue: "Details" })}
        </button>
      </div>
    </motion.div>
  );
};

export default PPLMcpCard;

