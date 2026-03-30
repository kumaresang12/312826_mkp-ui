import React, { useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { Clock, Heart, Star, TrendingUp } from "lucide-react";
import { useLocation, useNavigate, useOutletContext } from "react-router-dom";
import { useDispatch, useSelector } from 'react-redux';
import { useQuery } from "@apollo/client/react";
import { fetchAgentQuery, fetchFavoriteAgentsQuery, recommendAgentsQuery } from "../helpers/GraphQL/Queries.js"
import { useTranslation } from "react-i18next";
import { accent, usePPLTheme } from "@/components/ppl/PPLThemeContext";

import PPLAgentCard from "@/components/ppl/PPLAgentCard";
import { accPplActiveAgents } from "@/data/accenturePplAgents";
import { setAllAssetsDetails, setSelectedFavorite } from "../store/actions/common.action";
import { handleAgentRunNavigation } from "@/helpers/agentEndpointUrl";

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

/**
 * @param {unknown} raw
 * @returns {any[]}
 */
function normalizeAgentsData(raw) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

export default function PPLReInventedMyAgents() {
  const { t, setRunningAgent, persona = "employee" } = useOutletContext();
  const { t: tr } = useTranslation();
  const { theme } = usePPLTheme();
  const a = accent(theme);
  const { enterpriseId } = useSelector((state) => state?.UserReducer);
  const selectedFavorite = useSelector((state) => state?.commonReducer?.selectedFavorite);
  const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);
  const isConsumerPersona = persona === "consumer";

  const { data: FetchAgentData, loading: FetchAgentLoading, error: FetchAgentError } = useQuery(fetchAgentQuery, {
    variables: { lang: selectedLanguage },
    skip: isConsumerPersona,
  });
  const { data: fetchFavoriteAgentsData, loading: favoriteAgentsLoading, refetch: refetchFavoriteAgents } = useQuery(fetchFavoriteAgentsQuery, {
    variables: { enterpriseId: enterpriseId },
    skip: isConsumerPersona || !enterpriseId,
  });
  const { data: recommendedData, loading: recommendedLoading } = useQuery(recommendAgentsQuery, {
    variables: {
      name: enterpriseId,
      departmentId: 1,
      domainIds: [1],
      lang: selectedLanguage
    },
    skip: isConsumerPersona || !enterpriseId,
  });
  const favoriteAssetsData = fetchFavoriteAgentsData?.fetchFavoriteAgents?.data ?? [];
  const pplAgentsData = useSelector((state) => state?.commonReducer?.allAssetsDetails);
  const myAgentRecentIds = ["agent_1", "agent_12", "agent_3"];

  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const audience = useMemo(() => {
    if (persona === "consumer") return ["external"];
    return ["internal", "external"];
  }, [persona]);

  useEffect(() => {
    if (FetchAgentData?.fetchAgents?.statusCode === 200) {
      const assetsData = normalizeAgentsData(FetchAgentData?.fetchAgents?.data);
      dispatch(setAllAssetsDetails(assetsData));
    }

    if (fetchFavoriteAgentsData?.fetchFavoriteAgents?.statusCode === 200) {
      dispatch(setSelectedFavorite(fetchFavoriteAgentsData?.fetchFavoriteAgents?.data?.favoriteAssets))
    }
  }, [FetchAgentData, dispatch, fetchFavoriteAgentsData]);

  const onOpenDetails = (agent) => {
    navigate(`../details/${agent.asset_id}`, { state: { from: location.pathname } });
  };

  // const {favorites, recent, recommended} = useMemo(() => {
  //   return {
  //     favorites: [],
  //     recent: [],
  //     recommended: []
  //   }
  // },[])

  const allAgents = useMemo(() => {
    if (isConsumerPersona) return [];
    const fetchedAgents = normalizeAgentsData(FetchAgentData?.fetchAgents?.data);
    if (fetchedAgents.length > 0) return fetchedAgents;
    return Array.isArray(pplAgentsData) ? pplAgentsData : [];
  }, [FetchAgentData, isConsumerPersona, pplAgentsData]);

  const visibleAgents = useMemo(() => {
    return allAgents.filter((agent) => (
      Array.isArray(agent.audience) &&
      agent.audience.some((value) => audience.includes(value))
    ));
  }, [allAgents, audience]);

  const myAgentFavoriteIds = useMemo(() => {
    return selectedFavorite?.length ? selectedFavorite : (favoriteAssetsData?.favoriteAssets ?? []);
  }, [favoriteAssetsData?.favoriteAssets, selectedFavorite]);

  const favorites = useMemo(() => {
    return visibleAgents.filter((agent) => myAgentFavoriteIds.includes(agent.asset_id));
  }, [visibleAgents, myAgentFavoriteIds]);

  const recent = useMemo(() => {
    return visibleAgents.filter((agent) => myAgentRecentIds.includes(agent.asset_id));
  }, [visibleAgents]);

  const showFavoritesLoader = (FetchAgentLoading || favoriteAgentsLoading) && visibleAgents.length === 0;
  const showRecentLoader = FetchAgentLoading && visibleAgents.length === 0;

  const recommended = useMemo(() => {
    if (recommendedData?.recommendAgents?.data?.length > 0) {
      return recommendedData.recommendAgents.data.map((ag) => ({
        id: ag.assetId || ag.contributionId || Math.random().toString(),
        asset_id: ag.assetId || Math.random().toString(),
        name: ag.name || tr("common.unknownAgent", { defaultValue: "Unknown Agent" }),
        description: ag.description || tr("common.noDescriptionProvided", { defaultValue: "No description provided." }),
        catalog_data_name: "Grid Operations", // Used by PPLAgentCard for department colors
        rating: 4.8,
        usageCount: 15200,
        integrations: ["API"],
        badges: ag.capabilities && ag.capabilities.length > 0 ? ag.capabilities : ["IT Verified"],
        category: "function",
        agentType: ag.agentType,
        agentEndpoint: ag.agentEndpoint,
      }));
    }
    return visibleAgents.filter((agent) => ["agent_2", "agent_12"].includes(agent.asset_id));
  }, [recommendedData, visibleAgents, tr]);
  const showRecommendedLoader = (recommendedLoading || FetchAgentLoading) && recommended.length === 0;

  const sectionLoadingText = (
    <div className={`min-h-[64px] ${t.textMuted} flex items-start text-sm`}>
      {tr("common.loading", { defaultValue: "Loading..." })}
    </div>
  );


  return (
    <div className="space-y-8">
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: tr("common.favorites", { defaultValue: "Favorites" }), value: String(favorites.length), icon: Heart, color: "text-[hsl(0_72%_55%)]" },
          { label: tr("common.recentlyUsed", { defaultValue: "Recently Used" }), value: String(recent.length), icon: Clock, color: a.softText },
          { label: tr("common.totalRuns", { defaultValue: "Total Runs" }), value: "3,247", icon: TrendingUp, color: "text-[hsl(152_60%_45%)]" },
          { label: tr("common.avgRating", { defaultValue: "Avg Rating" }), value: "4.86", icon: Star, color: "text-[hsl(25_95%_53%)]" },
        ].map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.05 }}
            className={`${t.cardBg} rounded-2xl border ${t.border} p-5`}
          >
            <s.icon className={`h-5 w-5 ${s.color} ${s.icon === Heart ? "fill-[hsl(0_72%_55%)]" : ""} mb-2`} />
            <p className={`text-2xl font-bold ${t.textPrimary}`}>{s.value}</p>
            <p className={`text-xs ${t.textMuted} mt-1`}>{s.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Favorites */}
      <section>
        <div className="flex items-center gap-2 mb-5">
          <Heart className="h-5 w-5 fill-[hsl(0_72%_55%)] text-[hsl(0_72%_55%)]" />
          <h2 className={`text-lg font-semibold ${t.textPrimary}`}>{tr("common.favorites", { defaultValue: "Favorites" })}</h2>
        </div>
        {showFavoritesLoader ? (
          sectionLoadingText
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-3 gap-5">
            {favorites && favorites.length > 0 ? favorites.map((agent, i) => (
              <PPLAgentCard key={agent.id} agent={agent} index={i} onRun={() => handleAgentRunNavigation(agent, null, setRunningAgent)} onDetails={() => onOpenDetails(agent)} fetchFavorite={() => refetchFavoriteAgents()} />
            )) : tr("common.noDataFound", { defaultValue: "No data found" })}
          </div>
        )}
      </section>

      {/* Recently Used */}
      <section>
        <div className="flex items-center gap-2 mb-5">
          <Clock className={`h-5 w-5 ${a.softText}`} />
          <h2 className={`text-lg font-semibold ${t.textPrimary}`}>{tr("common.recentlyUsed", { defaultValue: "Recently Used" })}</h2>
        </div>
        {showRecentLoader ? (
          sectionLoadingText
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-3 gap-5">
            {recent && recent.length > 0 ? recent.map((agent, i) => (
              <PPLAgentCard key={agent.id} agent={agent} index={i} onRun={() => handleAgentRunNavigation(agent, null, setRunningAgent)} onDetails={() => onOpenDetails(agent)} fetchFavorite={() => refetchFavoriteAgents()} />
            )) : tr("common.noDataFound", { defaultValue: "No data found" })}
          </div>
        )}
      </section>

      {/* Active Runs */}
      {/*<section>
        <div className="flex items-center gap-2 mb-5">
          <Clock className={`h-5 w-5 ${a.softText}`} />
          <h2 className={`text-lg font-semibold ${t.textPrimary}`}>{tr("common.activeRuns", { defaultValue: "Active Runs" })}</h2>
        </div>
        <div className={`${t.cardBg} rounded-2xl border ${t.border} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className={`border-b ${t.border}`}>
                  {[
                    { key: "common.agent", dv: "Agent" },
                    { key: "common.department", dv: "Department" },
                    { key: "common.status", dv: "Status" },
                    { key: "common.lastRun", dv: "Last Run" },
                    { key: "common.risk", dv: "Risk" },
                  ].map((h) => (
                    <th key={h.key} className={`text-left font-medium ${t.textMuted} px-5 py-3.5`}>
                      {tr(h.key, { defaultValue: h.dv })}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {accPplActiveAgents.map((a, i) => (
                  <tr key={i} className={`border-b ${t.borderSubtle} last:border-0 ${t.tableRowHover} transition-colors`}>
                    <td className={`px-5 py-4 font-medium ${t.textPrimary}`}>{a.agent}</td>
                    <td className={`px-5 py-4 ${t.textSecondary}`}>{a.department}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${a.status === "Running"
                          ? "bg-[hsl(0_72%_55%/0.18)] text-white"
                          : a.status === "Completed"
                            ? "bg-[hsl(152_50%_40%/0.12)] text-[hsl(152_60%_45%)]"
                            : "bg-[hsl(25_95%_53%/0.12)] text-[hsl(25_95%_50%)]"
                          }`}
                      >
                        {a.status}
                      </span>
                    </td>
                    <td className={`px-5 py-4 ${t.textSecondary}`}>{a.lastRun}</td>
                    <td
                      className={`px-5 py-4 font-medium ${a.riskLevel === "Low"
                        ? "text-[hsl(152_60%_45%)]"
                        : a.riskLevel === "Medium"
                          ? "text-[hsl(25_95%_53%)]"
                          : "text-[hsl(0_72%_55%)]"
                        }`}
                    >
                      {a.riskLevel}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>*/}

      {/* Recommended */}
      <section>
        <div className="flex items-center gap-2 mb-5">
          <TrendingUp className="h-5 w-5 text-[hsl(152_60%_45%)]" />
          <h2 className={`text-lg font-semibold ${t.textPrimary}`}>{tr("common.recommendedForYou", { defaultValue: "Recommended for You" })}</h2>
          <span className={`text-xs ${t.textMuted} ml-2`}>{tr("ppl.myAgents.recommendedSubtitle", { defaultValue: "Based on your role & usage patterns" })}</span>
        </div>
        {showRecommendedLoader ? (
          sectionLoadingText
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-3 gap-5">
            {recommended && recommended.length > 0 ? recommended.map((agent, i) => (
              <PPLAgentCard key={agent.id} agent={agent} index={i} onRun={() => handleAgentRunNavigation(agent, null, setRunningAgent)} onDetails={() => onOpenDetails(agent)} fetchFavorite={() => refetchFavoriteAgents()} />
            )) : tr("common.noDataFound", { defaultValue: "No data found" })}
          </div>
        )}
      </section>
    </div>
  );
}