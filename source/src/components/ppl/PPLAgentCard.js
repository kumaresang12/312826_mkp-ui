import React from "react";
import { Activity, Star, ShieldCheck, FileCheck, Eye, Play, Cpu, DollarSign, Heart } from "lucide-react";
import { motion } from "framer-motion";
import { enrichAgent } from "@/data/accenturePplAgents";
import { usePPLTheme, p, accent } from "./PPLThemeContext";
import { useMutation } from "@apollo/client/react";
import { useDispatch, useSelector } from 'react-redux';
import { addFavoriteAssetMutation, removeFavoriteAssetMutation, CheckSessionId } from "../../helpers/GraphQL/Mutations";
import { useTranslation } from "react-i18next";
import { setSessionId } from "../../store/actions/common.action"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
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

const semanticBadgeColors = {
  primary: "bg-primary/12 text-primary",
  info: "bg-info/12 text-info",
  success: "bg-success/12 text-success",
  warning: "bg-warning/12 text-warning",
  danger: "bg-destructive/12 text-destructive",
  muted: "bg-muted text-muted-foreground",
};

const departmentColors = {
  "Grid Operations": semanticBadgeColors.warning,
  "Customer Service": semanticBadgeColors.info,
  "Field Services": semanticBadgeColors.success,
  "Engineering": semanticBadgeColors.primary,
  "Safety & Compliance": semanticBadgeColors.danger,
  "IT": semanticBadgeColors.primary,
  "Finance": semanticBadgeColors.warning,
  "HR": semanticBadgeColors.info,
  "Strategy & Consulting": semanticBadgeColors.primary,
  "Experience Design": semanticBadgeColors.info,
  "Technology & Engineering": semanticBadgeColors.primary,
  "Delivery & Operations": semanticBadgeColors.success,
  "Change & Transformation": semanticBadgeColors.warning,
};

const statusColors = {
  installed: semanticBadgeColors.success,
  available: semanticBadgeColors.info,
  beta: semanticBadgeColors.warning,
  certified: semanticBadgeColors.primary,
};

const headerDepartmentColors = {
  light: "border border-warning/20 bg-warning/16 text-warning shadow-[inset_0_1px_0_hsl(var(--warning)/0.08)]",
  dark: "border border-warning/20 bg-warning/16 text-warning shadow-[inset_0_1px_0_hsl(var(--warning)/0.08)]",
};

const headerRatingColors = {
  light: "border border-warning/20 bg-warning/16 shadow-[inset_0_1px_0_hsl(var(--warning)/0.08)]",
  dark: "border border-warning/20 bg-warning/16 shadow-[inset_0_1px_0_hsl(var(--warning)/0.08)]",
};

const headerStatusColors = {
  installed: { light: semanticBadgeColors.success, dark: semanticBadgeColors.success },
  available: { light: semanticBadgeColors.info, dark: semanticBadgeColors.info },
  beta: { light: semanticBadgeColors.warning, dark: semanticBadgeColors.warning },
  certified: { light: semanticBadgeColors.primary, dark: semanticBadgeColors.primary },
};

function isAccPPLAgent(agent) {
  return "category" in agent;
}

const PPLAgentCard = ({ agent, index, onRun, onDetails, hideRun, fetchFavorite,filterLabel }) => {
  const { t: tr } = useTranslation();
  const dispatch = useDispatch();
  const { theme } = usePPLTheme();
  const tk = p(theme);
  const a = accent(theme);
  const visualMode = theme === "dark" ? "dark" : "light";
  const comingSoonLabel = tr("ppl.registerActivate.modes.comingSoon", { defaultValue: "Coming soon..." }).replace(/\.\.\.$/, "");
  const titleColorClass = tk.textPrimary;
  const deptColor = departmentColors[agent?.catalog_data_name] || semanticBadgeColors.muted;

  const accAgent = isAccPPLAgent(agent) ? agent : { ...agent, catalog_id: 1 };
  const enriched = enrichAgent(accAgent, index);
  const stColor = statusColors[enriched.status || "available"] || statusColors.available;
  const headerStatus = headerStatusColors[enriched.status || "available"]?.[visualMode] || headerStatusColors.available[visualMode];
  const selectedFavorite = useSelector((state) => state?.commonReducer?.selectedFavorite);
  const { enterpriseId } = useSelector((state) => state?.UserReducer);
  const isFavorite = Boolean(selectedFavorite.filter(items => items.asset_id === agent.asset_id).length);
  const favoriteLabel = isFavorite
    ? tr("common.removeFromFavorites", { defaultValue: "Remove from favorites" })
    : tr("common.addToFavorites", { defaultValue: "Add to favorites" });

  const [addFavoriteAsset] = useMutation(addFavoriteAssetMutation);
  const [removeFavoriteAsset] = useMutation(removeFavoriteAssetMutation);
  const [runcheckSessionId, { data, loading, error }] = useMutation(CheckSessionId);
  const usageData = agent?.usage ? JSON.parse(agent.usage) : null;

  const handleRunAgent = async () => {
    try {
      const response = await runcheckSessionId({
        variables: {
          username: enterpriseId,
          agentName: agent.name,
          assetId: agent.asset_id
        }
      });

      if (response?.data?.checkSessionId?.statusCode === 200) {
        const sessionId = response.data.checkSessionId.data.sessionId;
        dispatch(setSessionId(sessionId));

        if (agent.has_ui) {
          window.open(agent.agent_endpoint, "_blank", "noopener,noreferrer");
        } else {
          onRun?.(agent);
        }

      }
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
          className={`inline-block max-w-full px-3.5 py-1.5 rounded-[18px] text-[11px] font-semibold tracking-[0.08em] uppercase truncate whitespace-nowrap overflow-hidden ${
            headerDepartmentColors[visualMode]
          }`}
        >
          {catalogLabel}
        </span>
          <div>
            {/*<span className={`inline-flex px-3 py-1 rounded-full text-[10px] font-semibold uppercase tracking-[0.12em] ${headerStatus}`}>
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
            className={`h-8 w-8 rounded-full flex items-center justify-center transition-colors ${tk.detailBtnHover}`}
          >
            <Heart
              className={`h-[18px] w-[18px] flex-shrink-0 ${isFavorite ? "fill-[hsl(var(--destructive))] text-destructive" : tk.textMuted
                }`}
            />
          </button>

          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full ${headerRatingColors[visualMode]}`}>
            <Star className="h-3 w-3 text-warning fill-[hsl(var(--warning))]" />
            <span className="text-sm font-semibold text-foreground">{usageData?.rating}</span>
          </div>
        </div>
      </div>

      {/* Title & Description */}
      <div className="relative mb-3 flex-1">
        <h3 className={`text-[15px] font-bold ${tk.textPrimary} mb-1.5 leading-snug tracking-tight ${titleColorClass} transition-colors duration-300 group-hover:opacity-90`}>{agent.name}</h3>
        <p className={`text-[13px] ${tk.textSecondary} leading-relaxed line-clamp-2`}>{agent.description}</p>
      </div>

      {/* Provider / Model / Cost row 
      <div className={`relative flex items-center gap-3 text-[11px] ${tk.textMuted} mb-3`}>
        <span className="flex items-center gap-1"><Cpu className="h-3 w-3" />{enriched.provider} · {enriched.model}</span>
        <span className={tk.textMuted}>|</span>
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
      <div className={`relative flex items-center gap-1.5 text-xs ${tk.textMuted} mb-3`}>
        <Activity className="h-3.5 w-3.5" />
        <span className="font-medium">{usageData?.total_runs}</span>
        <span className="text-border">•</span>
        <span className="truncate">
           {Array.isArray(agent?.integration)
    ? agent.integration
        .map(i => i.charAt(0).toUpperCase() + i.slice(1))
        .join(" · ")
    : ""}
        </span>
      </div>

      {/* Badges */}

      <div className="relative flex items-center gap-1.5 mb-4 min-w-0">
        {agent?.capabilities?.slice(0, 2).map((badge) => {
          const Icon = badgeIcons[badge] || ShieldCheck;
          return (
            <span
              key={badge}
              title={badge}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-[16px] text-[11px] font-medium max-w-[120px] whitespace-nowrap overflow-hidden truncate ${a.metadataBadgeBg} ${a.metadataBadgeText}`}
            >
              <Icon className="h-3 w-3 shrink-0" />
              <span className="truncate">{badge}</span>
            </span>
          );
        })}

        {/* Remaining count */}
        {agent?.capabilities?.length > 2 && (
          <span
            className={`flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-medium shrink-0 ${a.metadataBadgeBg} ${a.metadataBadgeText}`}
          >
            +{agent.capabilities.length - 2}
          </span>
        )}
      </div>

      {/* Actions */}
      <div className={`relative flex flex-nowrap items-center justify-start gap-3 pt-4 border-t ${tk.border}`}>
        {!hideRun && (
          <button type="button" onClick={handleRunAgent}
            className={`flex-1 h-9 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 text-primary-foreground active:scale-[0.98] transition-all duration-200 ${a.solidBg} ${a.solidHover} ${a.runAgentShadow}`}>
            <Play className="h-3.5 w-3.5" />{tr("common.runAgent", { defaultValue: "Run Agent" })}
          </button>
        )}
        <button onClick={() => onDetails?.(agent)}
          className={`${hideRun ? "flex-1" : "shrink-0"} h-9 px-4 rounded-xl text-sm font-medium ${tk.detailBtnText} ${tk.detailBtnHover} transition-all duration-200`}>
          {tr("common.details", { defaultValue: "Details" })}
        </button>
      </div>
    </motion.div>
  );
};

export default PPLAgentCard;
