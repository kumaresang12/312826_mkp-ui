import React from "react";
import { Activity, Star, ShieldCheck, FileCheck, Eye, Play, Heart, Download } from "lucide-react";
import { motion } from "framer-motion";
import { usePPLTheme, p, accent } from "./PPLThemeContext";
import { useMutation } from "@apollo/client/react";
import { useDispatch, useSelector } from 'react-redux';
import { addFavoriteAssetMutation, removeFavoriteAssetMutation, incrementAgentRunCountMutation } from "../../helpers/GraphQL/Mutations";
import { useTranslation } from "react-i18next";
import { runAgentFlow } from "../../helpers/runAgentFlow";
import { canIncrementAgentRunCount } from "../../helpers/agentRunCountThrottle";
import brandConfig from "../../../config.json";
// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

const badgeIcons = {
  "IT Verified": ShieldCheck,
  "NERC Compliant": FileCheck,
  "Audit Enabled": Eye,
  "PUC Approved": ShieldCheck,
  "Safety Certified": ShieldCheck,
  "OSHA Compliant": ShieldCheck,
};

const headerDepartmentColors = {
  light: "bg-[hsl(28_53%_90%)] text-[hsl(25_74%_39%)]",
  dark: "bg-[hsl(25_32%_18%)] text-[hsl(28_80%_76%)]",
};

const PPLAgentCard = ({ agent, index, onRun, onDetails, hideRun, showDownload, onDownload, fetchFavorite,  filterLabel, runCount, onRunCountChange, hideRating = false }) => {
  const { t: tr } = useTranslation();
  const dispatch = useDispatch();
  const { theme } = usePPLTheme();
  const tk = p(theme);
  const a = accent(theme);
  const visualMode = theme === "dark" ? "dark" : "light";
  const light = visualMode === "light";
  const titleColorClass = tk.textPrimary;
  const selectedFavorite = useSelector((state) => state?.commonReducer?.selectedFavorite);
  const { enterpriseId } = useSelector((state) => state?.UserReducer);
  const isFavorite = Boolean(selectedFavorite.filter(items => items.asset_id === agent.asset_id).length);
  const favoriteLabel = isFavorite
    ? tr("common.removeFromFavorites", { defaultValue: "Remove from favorites" })
    : tr("common.addToFavorites", { defaultValue: "Add to favorites" });

  const [addFavoriteAsset] = useMutation(addFavoriteAssetMutation);
  const [removeFavoriteAsset] = useMutation(removeFavoriteAssetMutation);
  const [incrementAgentRunCount] = useMutation(incrementAgentRunCountMutation);
  const usageData = (() => {
    if (!agent?.usage) return {};
    if (typeof agent.usage === "object") return agent.usage;
    if (typeof agent.usage === "string") {
      try {
        return JSON.parse(agent.usage);
      } catch {
        return {};
      }
    }
  })();
  const ratingValue = typeof usageData?.rating === "string" ? Number(usageData?.rating.split("/")[0] || 4.8) : 4.8;
  const rating = Number.isFinite(ratingValue) ? ratingValue.toFixed(1) : "4.8";
  const title = agent?.name || agent?.title || agent?.serverName || agent?.mcpName || agent?.skillName || agent?.displayName || tr("common.unnamed", { defaultValue: "Unnamed" });
  const description = agent?.description || agent?.summary || agent?.subtitle || agent?.shortDescription || tr("common.noDescription", { defaultValue: "No description available." });
  const integrations = Array.isArray(agent?.integration)
    ? agent.integration
    : Array.isArray(agent?.integrations)
      ? agent.integrations
      : typeof agent?.integrations === "string"
        ? agent.integrations.split(",").map((value) => String(value).trim()).filter(Boolean)
        : [];
  const singleLineClampStyle = {
    display: "-webkit-box",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: 1,
    overflow: "hidden",
  };
  const hasPrimaryAction = !hideRun;
  const isRunDisabled = agent?.run_status === false;
  const btnColor = brandConfig.button?.color || "";
  const primaryButtonClass = light
    ? "inline-flex h-9 w-full max-w-[200px] rounded-[8px] bg-[#53c0c8] px-5 text-white text-[11px] font-medium items-center justify-center transition-all duration-200 hover:bg-[#40aeb6] active:scale-[0.98] shadow-[0_1px_8px_rgba(83,192,200,0.3)] riai-button-color"
    : "inline-flex h-9 w-full max-w-[200px] rounded-[8px] bg-[#53c0c8] px-5 text-[hsl(183_43%_8%)] text-[11px] font-medium items-center justify-center transition-all duration-200 hover:bg-[#40aeb6] active:scale-[0.98] shadow-[0_1px_8px_rgba(83,192,200,0.3)] riai-button-color";
  const primaryButtonStyle = btnColor ? { backgroundColor: btnColor, color: "#ffffff", boxShadow: `0 1px 8px ${btnColor}4d` } : undefined;
  const secondaryButtonClass = light
    ? "inline-flex h-9 w-full max-w-[160px] rounded-[8px] border border-[#53c0c8] bg-white px-5 text-[11px] font-medium text-[#53c0c8] items-center justify-center transition-all duration-200 hover:bg-[#f4fcfd]"
    : "inline-flex h-9 w-full max-w-[160px] rounded-[8px] border border-[#53c0c8] bg-[hsl(183_30%_12%)] px-5 text-[11px] font-medium text-[#7ad4da] items-center justify-center transition-all duration-200 hover:bg-[hsl(183_26%_16%)]";
  const secondaryButtonStyle = btnColor ? { borderColor: btnColor, color: btnColor, backgroundColor: light ? "#ffffff" : undefined } : undefined;

  const handleRunAgent = async () => {
    if (isRunDisabled) return;
    try {
      // Fire-and-forget: bump runagent_count in the DB (throttled to once per
      // 5s per agent) and reflect the new value on the card without blocking
      // the actual run-agent flow. Only applies to real agents, not data products.
      if (!agent?.asset_id?.startsWith("dataproduct_") && canIncrementAgentRunCount(agent.asset_id)) {
        incrementAgentRunCount({ variables: { assetId: agent.asset_id } })
          .then((response) => {
            const result = response?.data?.incrementAgentRunCount;
            const updatedCount = result?.data?.runagent_count;
            if (result?.statusCode === 200 && updatedCount != null && typeof onRunCountChange === "function") {
              onRunCountChange(agent.asset_id, updatedCount);
            }
          })
          .catch((err) => console.error("Failed to increment agent run count", err));
      }

      await runAgentFlow({
        agent,
        enterpriseId,
        dispatch,
        onRunNoUi: onRun,
      });
    } catch (err) {
      console.error("Session error", err);
    }
  };

  const handleAddAndRemoveFavorite = (asset_id) => {
    if (selectedFavorite.filter(items => items.asset_id === agent.asset_id).length) {
      removeFavoriteAsset({ variables: { assetId: asset_id, enterpriseId: enterpriseId } }).then(
        response => {
          if (response?.data?.removeFavoriteAsset?.statusCode === 200) {
            fetchFavorite();
          }
        }
      )
    }
    else {
      addFavoriteAsset({ variables: { assetId: asset_id, enterpriseId: enterpriseId } }).then(
        response => {
          if (response?.data?.addFavoriteAsset?.statusCode === 200) {
            fetchFavorite();
          }
        }
      )
    }
  }

 const normalizedFilter = filterLabel?.includes(":")
  ? filterLabel.split(":")[1].trim().toLowerCase()
  : filterLabel?.trim().toLowerCase();
  
 const names = Array.isArray(agent?.catalog_data_names)
  ? agent.catalog_data_names
  : agent?.catalog_data_names
  ? [agent.catalog_data_names]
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

      {/* Top Row: Department + Status + Rating */}
      <div className="relative flex items-start justify-between mb-3 gap-3">
        <div className="min-w-0 space-y-2">
          <span
          title={catalogLabel}
          className={`inline-block max-w-full px-3.5 py-1.5 rounded-[18px] text-[9px] font-medium tracking-[0.12em] uppercase truncate whitespace-nowrap overflow-hidden ${
            light ? headerDepartmentColors.light : headerDepartmentColors.dark
          }`}
        >
          {catalogLabel}
        </span>
          <div>
            {/*<span className={`inline-flex px-3 py-1 rounded-full text-[10px] font-medium uppercase tracking-[0.12em] ${headerStatus}`}>
              {enriched.status}
            </span>*/}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            title={favoriteLabel}
            aria-label={favoriteLabel}
            onClick={(event) => {
              event.stopPropagation();
              handleAddAndRemoveFavorite(agent.asset_id);
            }}
            className={`h-8 w-8 rounded-full flex items-center justify-center transition-colors ${light ? "hover:bg-[hsl(0_80%_97%)]" : tk.detailBtnHover}`}
          >
            <Heart
              className={`h-[18px] w-[18px] flex-shrink-0 ${isFavorite ? "fill-[hsl(0_72%_55%)] text-[hsl(0_72%_55%)]" : tk.textMuted
                }`}
            />
          </button>

          {!hideRating && !agent?.asset_id?.startsWith("plugin_") && (
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full ${light ? "bg-[hsl(35_100%_96%)]" : "bg-[hsl(42_40%_18%)]"}`}>
            <Star className="h-3 w-3 text-[hsl(42_70%_57%)] fill-[hsl(42_70%_57%)]" />
            <span className={`text-[12px] font-medium ${light ? "text-[hsl(25_22%_22%)]" : tk.textPrimary}`}>{rating}</span>
          </div>
          )}
        </div>
      </div>

      {/* Title & Description */}
      <div className="relative mb-3 flex-1">
        <h3 className={`text-[15px] font-medium leading-[1.2] md:text-[17px] ${tk.textPrimary} ${titleColorClass} transition-colors duration-300 group-hover:opacity-90`} title={title} style={{ ...singleLineClampStyle, width: "17rem" }}>{title}</h3>
        <p className={`mt-4 text-[12px] ${tk.textSecondary} leading-[1.5] line-clamp-2`} title={description}>{description}</p>
      </div>

      {/* Provider / Model / Cost row 
      <div className={`relative flex items-center gap-3 text-[11px] ${tk.textMuted} mb-3`}>
        <span className="flex items-center gap-1"><Cpu className="h-3 w-3" />{enriched.provider} · {enriched.model}</span>
        <span className={light ? "text-[hsl(216_12%_84%)]" : "text-[hsl(183_30%_20%)]"}>|</span>
        <span className="flex items-center gap-1">
          <DollarSign className="h-3 w-3" />
          {`${agent.est_net_val_per_month || 0} ${tr("common.perMonth", { defaultValue: "per month" })}`}
        </span>
      </div>*/}

      {/* Performance Stats 
      <div className={`relative grid grid-cols-3 gap-2 mb-3 p-2 rounded-lg ${tk.inputBg}`}>
        {enriched.performanceStats.map((stat) => (
          <div key={stat.label} className="text-center">
            <div className={`text-[13px] font-bold ${tk.textPrimary}`}>{stat.value}</div>
            <div className={`text-[10px] ${tk.textMuted}`}>{stat.label}</div>
          </div>
        ))}
      </div> */}

      {/* Meta: Usage + Integrations */}
      {!agent?.asset_id?.startsWith("dataproduct_") && (
      <div className={`relative flex items-center gap-1.5 text-[11px] ${tk.textMuted} mb-3`}>
        <Activity className="h-3.5 w-3.5" />
        <span className="font-medium">{runCount ?? 0}</span>
        <span className={light ? "text-[hsl(216_12%_84%)]" : "text-[hsl(183_30%_20%)]"}>•</span>
        <span className="truncate">
           {Array.isArray(integrations)
    ? integrations
        .map(i => i.charAt(0).toUpperCase() + i.slice(1))
        .join(" · ")
    : ""}
        </span>
      </div>
      )}

      {/* Badges */}

      <div className="relative flex items-center gap-1.5 mb-4 min-w-0">
        {agent?.capabilities?.slice(0, 2).map((badge) => {
          const Icon = badgeIcons[badge] || ShieldCheck;
          return (
            <span
              key={badge}
              title={badge}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-[16px] text-[9px] font-medium max-w-[120px] whitespace-nowrap overflow-hidden truncate ${a.metadataBadgeBg} ${a.metadataBadgeText}`}
              style={{ ...a.metadataBadgeBgStyle, ...a.metadataBadgeTextStyle }}
            >
              <Icon className="h-3 w-3 shrink-0" />
              <span className="truncate">{badge}</span>
            </span>
          );
        })}

        {/* Remaining count */}
        {agent?.capabilities?.length > 2 && (
          <span
            className={`flex items-center justify-center w-6 h-6 rounded-full text-[9px] font-medium shrink-0 ${a.metadataBadgeBg} ${a.metadataBadgeText}`}
            style={{ ...a.metadataBadgeBgStyle, ...a.metadataBadgeTextStyle }}
          >
            +{agent.capabilities.length - 2}
          </span>
        )}
      </div>

      {/* Actions */}
      <div className={`relative flex flex-nowrap items-center justify-center gap-3 pt-4 border-t ${tk.border}`}>
        {hasPrimaryAction && (
          <span
            className="inline-flex"
            title={isRunDisabled ? tr("common.agentUnavailable", { defaultValue: "This agent is currently unavailable." }) : undefined}
          >
            <button type="button" onClick={handleRunAgent}
              disabled={isRunDisabled}
              className={`${primaryButtonClass} disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-[#53c0c8]`}
              style={primaryButtonStyle}>
              {tr("common.runAgent", { defaultValue: "Run Agent" })}
            </button>
          </span>
        )}
        {showDownload && (
          <button
            type="button"
            onClick={() => onDownload?.(agent)}
            className={`${primaryButtonClass} gap-1.5`}
            style={primaryButtonStyle}
          >
            <Download className="h-3.5 w-3.5" />
            {tr("common.download", { defaultValue: "Download" })}
          </button>
        )}
        <button onClick={() => onDetails?.(agent)}
          className={secondaryButtonClass}
          style={secondaryButtonStyle}>
          {tr("common.details", { defaultValue: "Details" })}
        </button>
      </div>
    </motion.div>
  );
};

export default PPLAgentCard;