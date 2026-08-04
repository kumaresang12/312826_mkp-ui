import React, { useEffect, useMemo, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { Clock, Heart, Star, TrendingUp } from "lucide-react";
import { useLocation, useNavigate, useOutletContext } from "react-router-dom";
import { useDispatch, useSelector } from 'react-redux';
import { useQuery, useMutation } from "@apollo/client/react";
import { fetchFavoriteAgentsQuery, recommendAgentsQuery } from "../helpers/GraphQL/Queries.js";
import { CLONE_AND_DOWNLOAD_REPO, incrementDownloadCountMutation } from "../helpers/GraphQL/Mutations";
import { toast } from "@/components/ui/sonner";
import { useTranslation } from "react-i18next";
import { accent, usePPLTheme } from "@/components/ppl/PPLThemeContext";

import PPLAgentCard from "@/components/ppl/PPLAgentCard";
import { setSelectedFavorite } from "../store/actions/common.action";
import { savePluginZipToUserLocation } from "@/components/ppl/PPLReInventedUtils";

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

export default function PPLReInventedMyAgents() {
  const { t, setRunningAgent, persona = "employee" } = useOutletContext();
  const { t: tr } = useTranslation();
  const { theme } = usePPLTheme();
  const a = accent(theme);
  const { enterpriseId } = useSelector((state) => state?.UserReducer);
  const selectedFavorite = useSelector((state) => state?.commonReducer?.selectedFavorite);
  const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);
  const isConsumerPersona = persona === "consumer";

  const { data: fetchFavoriteAgentsData, loading: favoriteAgentsLoading, refetch: refetchFavoriteAgents } = useQuery(fetchFavoriteAgentsQuery, {
    variables: { enterpriseId: enterpriseId, lang: selectedLanguage },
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
  const favoriteAssetsData = useMemo(
    () => fetchFavoriteAgentsData?.fetchFavoriteAgents?.data ?? [],
    [fetchFavoriteAgentsData],
  );

  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const [cloneAndDownload] = useMutation(CLONE_AND_DOWNLOAD_REPO);
  const [incrementDownloadCount] = useMutation(incrementDownloadCountMutation);
  const [downloadCounts, setDownloadCounts] = useState({});

  const handleDownloadCountChange = useCallback((assetId, newCount) => {
    setDownloadCounts((prev) => ({ ...prev, [assetId]: newCount }));
  }, []);

  const handleSkillDownload = async (asset) => {
    const skillName = asset?.name || asset?.asset_name;
    const branch = asset?.branch || "main";
    if (!skillName) {
      toast.error("Download failed", { description: "Asset name is missing." });
      return;
    }
    try {
      const { data } = await cloneAndDownload({ variables: { skillName, branch } });
      const result = data?.cloneAndDownloadRepo;
      if (!result?.success) throw new Error(result?.error || "Download failed");
      const bytes = Uint8Array.from(atob(result.fileContent), (c) => c.charCodeAt(0));
      const blob = new Blob([bytes], { type: "application/zip" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const downloadName = (asset?.name || asset?.asset_name || "repository").replace(/[<>:"/\\|?*\x00-\x1F]/g, "_").trim();
      link.download = downloadName.endsWith(".zip") ? downloadName : `${downloadName}.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      incrementDownloadCount({ variables: { assetId: asset.asset_id, assetType: "skill" } })
        .then((response) => {
          const res = response?.data?.incrementDownloadCount;
          const updatedCount = res?.data?.download_count;
          if (res?.statusCode === 200 && updatedCount != null) {
            handleDownloadCountChange(asset.asset_id, updatedCount);
          } else {
            handleDownloadCountChange(asset.asset_id, (downloadCounts[asset.asset_id] ?? asset.download_count ?? 0) + 1);
          }
        })
        .catch(() => handleDownloadCountChange(asset.asset_id, (downloadCounts[asset.asset_id] ?? asset.download_count ?? 0) + 1));
    } catch (err) {
      toast.error("Download failed", { description: err?.message || "Could not download repository" });
    }
  };

  // Plugin-only download: prompts the user to choose a save location via the OS file picker.
  const handlePluginDownload = async (asset) => {
    const pluginName = asset?.name || asset?.asset_name;
    const branch = asset?.branch || "main";
    if (!pluginName) {
      toast.error("Download failed", { description: "Asset name is missing." });
      return;
    }
    try {
      const { data } = await cloneAndDownload({ variables: { skillName: pluginName, branch, assetType: "plugin" } });
      const result = data?.cloneAndDownloadRepo;
      if (!result?.success) throw new Error(result?.error || "Download failed");
      await savePluginZipToUserLocation(result.fileContent, pluginName);

      incrementDownloadCount({ variables: { assetId: asset.asset_id, assetType: "plugin" } })
        .then((response) => {
          const res = response?.data?.incrementDownloadCount;
          const updatedCount = res?.data?.download_count;
          if (res?.statusCode === 200 && updatedCount != null) {
            handleDownloadCountChange(asset.asset_id, updatedCount);
          } else {
            handleDownloadCountChange(asset.asset_id, (downloadCounts[asset.asset_id] ?? asset.download_count ?? 0) + 1);
          }
        })
        .catch(() => handleDownloadCountChange(asset.asset_id, (downloadCounts[asset.asset_id] ?? asset.download_count ?? 0) + 1));
    } catch (err) {
      toast.error("Download failed", { description: err?.message || "Could not download repository" });
    }
  };

  useEffect(() => {
    if (fetchFavoriteAgentsData?.fetchFavoriteAgents?.statusCode === 200) {
      dispatch(setSelectedFavorite(fetchFavoriteAgentsData?.fetchFavoriteAgents?.data?.favoriteAssets))
    }
  }, [dispatch, fetchFavoriteAgentsData]);

  const getAssetView = (asset) => {
    if (asset?.asset_id?.startsWith("mcp_")) return "mcps";
    if (String(asset?.category || asset?.assetType || "").trim().toLowerCase() === "skill") return "skills";
    if (asset?.asset_id?.startsWith("skill_")) return "skills";
    if (asset?.asset_id?.startsWith("dataproduct_")) return "data_products";
    if (asset?.asset_id?.startsWith("plugin_")) return "plugins";
    return "agents";
  };

  const onOpenDetails = (agent) => {
    navigate(`../details/${agent.asset_id}`, { state: { from: location.pathname, view: getAssetView(agent) } });
  };

  const renderAssetCard = (asset, index) => {
    const assetView = getAssetView(asset);

    const isDownloadable = (assetView === "plugins") || (assetView === "skills" && String(asset?.type || "").trim().toLowerCase().replace(/[\s-]+/g, "_") === "source_code");

    return (
      <PPLAgentCard
        key={asset.id || asset.asset_id}
        agent={asset}
        index={index}
        onRun={() => setRunningAgent(asset)}
        onDetails={() => onOpenDetails(asset)}
        hideRun={assetView !== "agents"}
        showDownload={isDownloadable}
        onDownload={() => (assetView==="plugins" ? handlePluginDownload(asset):handleSkillDownload(asset))}
        fetchFavorite={() => refetchFavoriteAgents()}
        downloadCount={downloadCounts[asset.asset_id] ?? asset.download_count ?? 0}
      />
    );
  };

  const favorites = useMemo(() => {
    return selectedFavorite?.length ? selectedFavorite : (favoriteAssetsData?.favoriteAssets ?? []);
  }, [favoriteAssetsData?.favoriteAssets, selectedFavorite]);

  const recent = useMemo(() => {
    return favoriteAssetsData?.recentlyusedAssets ?? [];
  }, [favoriteAssetsData]);

  const recommended = useMemo(() => {
    if (recommendedData?.recommendAgents?.data?.length > 0) {
      return recommendedData.recommendAgents.data;
    }
    return [];
  }, [recommendedData]);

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
            <p className={`text-2xl font-medium ${t.textPrimary}`}>{s.value}</p>
            <p className={`text-xs ${t.textMuted} mt-1`}>{s.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Favorites */}
      <section>
        <div className="flex items-center gap-2 mb-5">
          <Heart className="h-5 w-5 fill-[hsl(0_72%_55%)] text-[hsl(0_72%_55%)]" />
          <h2 className={`text-lg font-medium ${t.textPrimary}`}>{tr("common.favorites", { defaultValue: "Favorites" })}</h2>
        </div>
        {favoriteAgentsLoading ? (
          sectionLoadingText
        ) : (
          <div className={`grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-3 gap-5 ${t.textMuted}`}>
            {favorites && favorites.length > 0 ? favorites.map((asset, i) => renderAssetCard(asset, i)) : tr("common.noDataFound", { defaultValue: "No data found" })}
          </div>
        )}
      </section>

      {/* Recently Used */}
      <section style={{display: !favoriteAgentsLoading && recent && recent.length === 0 ? "none" : "default"}}>
        <div className="flex items-center gap-2 mb-5">
          <Clock className={`h-5 w-5 ${a.softText}`} />
          <h2 className={`text-lg font-medium ${t.textPrimary}`}>{tr("common.recentlyUsed", { defaultValue: "Recently Used" })}</h2>
        </div>
        {favoriteAgentsLoading ? (
          sectionLoadingText
        ) : (
          <div className={`grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-3 gap-5 ${t.textMuted}`}>
            {recent && recent.length > 0 ? recent.map((asset, i) => renderAssetCard(asset, i)) : tr("common.noDataFound", { defaultValue: "No data found" })}
          </div>
        )}
      </section>

      {/* Active Runs */}
      {/*<section>
        <div className="flex items-center gap-2 mb-5">
          <Clock className={`h-5 w-5 ${a.softText}`} />
          <h2 className={`text-lg font-medium ${t.textPrimary}`}>{tr("common.activeRuns", { defaultValue: "Active Runs" })}</h2>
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
          <h2 className={`text-lg font-medium ${t.textPrimary}`}>{tr("common.recommendedForYou", { defaultValue: "Recommended for You" })}</h2>
          <span className={`text-xs ${t.textMuted} ml-2`}>{tr("ppl.myAgents.recommendedSubtitle", { defaultValue: "Based on your role & usage patterns" })}</span>
        </div>
        {recommendedLoading ? (
          sectionLoadingText
        ) : (
          <div className={`grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-3 gap-5 ${t.textMuted}`}>
            {recommended && recommended.length > 0 ? recommended.map((agent, i) => (
              <PPLAgentCard key={agent.id} agent={agent} index={i} onRun={() => setRunningAgent(agent)} onDetails={() => onOpenDetails(agent)} fetchFavorite={() => refetchFavoriteAgents()} />
            )) : tr("common.noDataFound", { defaultValue: "No data found" })}
          </div>
        )}
      </section>
    </div>
  );
}