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

const departmentColors = {
  "Grid Operations": { dark: "bg-[hsl(25_60%_20%)] text-[hsl(25_80%_75%)]", light: "bg-[hsl(25_70%_93%)] text-[hsl(25_80%_40%)]" },
  "Customer Service": { dark: "bg-[hsl(187_50%_15%)] text-[hsl(187_70%_72%)]", light: "bg-[hsl(187_50%_92%)] text-[hsl(187_70%_30%)]" },
  "Field Services": { dark: "bg-[hsl(152_40%_15%)] text-[hsl(152_60%_72%)]", light: "bg-[hsl(152_40%_92%)] text-[hsl(152_60%_30%)]" },
  "Engineering": { dark: "bg-[hsl(210_40%_18%)] text-[hsl(210_60%_78%)]", light: "bg-[hsl(210_40%_93%)] text-[hsl(210_60%_35%)]" },
  "Safety & Compliance": { dark: "bg-[hsl(0_50%_18%)] text-[hsl(0_60%_78%)]", light: "bg-[hsl(0_50%_93%)] text-[hsl(0_60%_35%)]" },
  "IT": { dark: "bg-[hsl(260_40%_18%)] text-[hsl(260_60%_78%)]", light: "bg-[hsl(260_40%_93%)] text-[hsl(260_60%_35%)]" },
  "Finance": { dark: "bg-[hsl(38_50%_18%)] text-[hsl(38_70%_78%)]", light: "bg-[hsl(38_50%_92%)] text-[hsl(38_70%_35%)]" },
  "HR": { dark: "bg-[hsl(320_40%_18%)] text-[hsl(320_60%_78%)]", light: "bg-[hsl(320_40%_93%)] text-[hsl(320_60%_35%)]" },
  "Strategy & Consulting": { dark: "bg-[hsl(270_40%_18%)] text-[hsl(270_60%_78%)]", light: "bg-[hsl(270_40%_93%)] text-[hsl(270_60%_35%)]" },
  "Experience Design": { dark: "bg-[hsl(340_40%_18%)] text-[hsl(340_60%_78%)]", light: "bg-[hsl(340_40%_93%)] text-[hsl(340_60%_35%)]" },
  "Technology & Engineering": { dark: "bg-[hsl(200_40%_18%)] text-[hsl(200_60%_78%)]", light: "bg-[hsl(200_40%_93%)] text-[hsl(200_60%_35%)]" },
  "Delivery & Operations": { dark: "bg-[hsl(170_40%_18%)] text-[hsl(170_60%_78%)]", light: "bg-[hsl(170_40%_93%)] text-[hsl(170_60%_35%)]" },
  "Change & Transformation": { dark: "bg-[hsl(50_40%_18%)] text-[hsl(50_60%_78%)]", light: "bg-[hsl(50_40%_93%)] text-[hsl(50_60%_35%)]" },
};

const statusColors = {
  installed: { dark: "bg-[hsl(152_50%_15%)] text-[hsl(152_60%_70%)]", light: "bg-[hsl(152_50%_92%)] text-[hsl(152_60%_30%)]" },
  available: { dark: "bg-[hsl(210_50%_15%)] text-[hsl(210_60%_75%)]", light: "bg-[hsl(210_50%_92%)] text-[hsl(210_60%_35%)]" },
  beta: { dark: "bg-[hsl(38_50%_15%)] text-[hsl(38_70%_75%)]", light: "bg-[hsl(38_50%_92%)] text-[hsl(38_70%_35%)]" },
  certified: { dark: "bg-[hsl(187_50%_15%)] text-[hsl(187_70%_70%)]", light: "bg-[hsl(187_50%_92%)] text-[hsl(187_70%_30%)]" },
};

const headerDepartmentColors = {
  light: "bg-[hsl(28_53%_90%)] text-[hsl(25_74%_39%)]",
  dark: "bg-[hsl(25_32%_18%)] text-[hsl(28_80%_76%)]",
};

const headerStatusColors = {
  installed: { light: "bg-[hsl(145_37%_89%)] text-[hsl(151_54%_33%)]", dark: "bg-[hsl(151_34%_18%)] text-[hsl(145_50%_74%)]" },
  available: { light: "bg-[hsl(206_45%_92%)] text-[hsl(210_60%_38%)]", dark: "bg-[hsl(210_40%_18%)] text-[hsl(210_60%_75%)]" },
  beta: { light: "bg-[hsl(42_72%_90%)] text-[hsl(42_78%_34%)]", dark: "bg-[hsl(42_44%_18%)] text-[hsl(42_70%_72%)]" },
  certified: { light: "bg-[hsl(187_50%_92%)] text-[hsl(187_70%_30%)]", dark: "bg-[hsl(187_50%_15%)] text-[hsl(187_70%_70%)]" },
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
  const light = visualMode === "light";
  const comingSoonLabel = tr("ppl.registerActivate.modes.comingSoon", { defaultValue: "Coming soon..." }).replace(/\.\.\.$/, "");
  const titleColorClass = tk.textPrimary;
  const deptColor = departmentColors[agent?.catalog_data_name]?.[visualMode] || (light ? "bg-[hsl(200_30%_93%)] text-[hsl(200_40%_35%)]" : "bg-[hsl(200_30%_16%)] text-[hsl(200_40%_65%)]");

  const accAgent = isAccPPLAgent(agent) ? agent : { ...agent, catalog_id: 1 };
  const enriched = enrichAgent(accAgent, index);
  const stColor = statusColors[enriched.status || "available"]?.[visualMode] || statusColors.available[visualMode];
  const headerStatus = headerStatusColors[enriched.status || "available"]?.[visualMode] || headerStatusColors.available[visualMode];
  const selectedFavorite = useSelector((state) => state?.commonReducer?.selectedFavorite);
  const { enterpriseId } = useSelector((state) => state?.UserReducer);
  const isFavorite = Boolean(selectedFavorite?.includes(agent.asset_id));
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
    if (selectedFavorite?.includes(asset_id)) {
      removeFavoriteAsset({ variables: { assetId: asset_id, enterpriseId: enterpriseId } }).then(
        response => {
          if (response?.data?.removeFavoriteAsset?.statusCode === 200) {
            /*const nextFavorites = (selectedFavorite || []).filter((favoriteId) => favoriteId !== asset_id);
            dispatch(setSelectedFavorite(nextFavorites));
            fetchFavorite?.();*/
            fetchFavorite();
          }
        }
      )
    }
    else {
      addFavoriteAsset({ variables: { assetId: asset_id, enterpriseId: enterpriseId } }).then(
        response => {
          if (response?.data?.addFavoriteAsset?.statusCode === 200) {
            /*const nextFavorites = Array.from(new Set([...(selectedFavorite || []), asset_id]));
            dispatch(setSelectedFavorite(nextFavorites));
            fetchFavorite?.();*/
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
            light ? headerDepartmentColors.light : headerDepartmentColors.dark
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
            className={`h-8 w-8 rounded-full flex items-center justify-center transition-colors ${light ? "hover:bg-[hsl(0_80%_97%)]" : tk.detailBtnHover}`}
          >
            <Heart
              className={`h-[18px] w-[18px] flex-shrink-0 ${isFavorite ? "fill-[hsl(0_72%_55%)] text-[hsl(0_72%_55%)]" : tk.textMuted
                }`}
            />
          </button>

          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full ${light ? "bg-[hsl(35_100%_96%)]" : "bg-[hsl(42_40%_18%)]"}`}>
            <Star className="h-3 w-3 text-[hsl(42_70%_57%)] fill-[hsl(42_70%_57%)]" />
            <span className={`text-sm font-semibold ${light ? "text-[hsl(25_22%_22%)]" : tk.textPrimary}`}>{usageData?.rating}</span>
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
      <div className={`relative flex items-center gap-1.5 text-xs ${tk.textMuted} mb-3`}>
        <Activity className="h-3.5 w-3.5" />
        <span className="font-medium">{usageData?.total_runs}</span>
        <span className={light ? "text-[hsl(216_12%_84%)]" : "text-[hsl(183_30%_20%)]"}>•</span>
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
            className="flex-1 h-9 rounded-xl bg-[hsl(187_100%_27%)] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[hsl(187_100%_32%)] active:scale-[0.98] transition-all duration-200 shadow-[0_1px_8px_hsl(187_100%_27%/0.3)]">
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
