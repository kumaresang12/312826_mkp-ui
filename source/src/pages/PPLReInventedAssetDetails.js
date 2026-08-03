import React, { useRef } from "react";
import { Navigate, useLocation, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { useQuery } from "@apollo/client/react";

import AgentDetailPanel from "@/components/ppl/AgentDetailPanel";
import { fetchAgentsWithAssetIdQuery, fetchDataProductsQuery, fetchAgentRunCountsQuery } from "@/helpers/GraphQL/Queries";
import { normalizeAgentsData, normalizeDataProductsData } from "@/components/ppl/PPLReInventedUtils";

export default function PPLReInventedAssetDetails() {
  const { assetsId } = useParams();
  const { t, light, setRunningAgent, allSkillsData = [], fetchAgentLoading: parentLoading } = useOutletContext();
  const navigate = useNavigate();
  const location = useLocation();
  const view = location.state?.view || "agents";
  const pplAgentsData = useSelector((state) => state?.commonReducer?.allAssetsDetails) ?? [];
  const mcpsData = useSelector((state) => state?.commonReducer?.allMcpDetails) ?? [];
  const dataProductsData = useSelector((state) => state?.commonReducer?.allDataProductDetails) ?? [];
  const pluginsData = useSelector((state) => state?.commonReducer?.allPluginsDetails) ?? [];
  const selectedLanguage = useSelector((state) => state?.commonReducer?.currentLang);
  
  // Track if we've found the agent before (to prevent navigation on language change)
  const hasFoundAgentRef = useRef(false);

  const agentFromStore = pplAgentsData.find((a) => a.asset_id === assetsId)
    || mcpsData.find((m) => m.asset_id === assetsId)
    || (view === "skills" ? allSkillsData.find((skill) => skill.asset_id === assetsId) : null)
    || (view === "plugins" ? pluginsData.find((plugin) => plugin.asset_id === assetsId) : null)
    || dataProductsData.find((dp) => dp.asset_id === assetsId);

  const isDataProductView = view === "data_products";

  const { data: fetchedAgentData, loading: fetchedAgentLoading } = useQuery(fetchAgentsWithAssetIdQuery, {
    variables: { assetId: assetsId, lang: selectedLanguage },
    skip: Boolean(agentFromStore) || !assetsId || !selectedLanguage || isDataProductView,
  });

  const { data: fetchedDataProductData, loading: fetchedDataProductLoading } = useQuery(fetchDataProductsQuery, {
    variables: { assetId: assetsId, lang: selectedLanguage },
    skip: Boolean(agentFromStore) || !assetsId || !selectedLanguage || !isDataProductView,
  });

  const fetchedAgent = normalizeAgentsData(fetchedAgentData?.fetchAgents?.data)[0];
  const fetchedDataProduct = normalizeDataProductsData(fetchedDataProductData?.fetchDataProducts?.data)[0];
  const agent = agentFromStore || fetchedAgent || fetchedDataProduct;
  
  // Update ref when we find the agent
  if (agent) {
    hasFoundAgentRef.current = true;
  }

  // ── Agent run count ("Total Runs") for the Quick Facts / header badge ──
  // network-only: the count changes outside Apollo's cache (raw JSON blob,
  // no normalized ids), so cache-first would keep serving a stale value
  // from a previous visit to this same agent's details page.
  const { data: fetchAgentRunCountsData } = useQuery(fetchAgentRunCountsQuery, {
    variables: { assetIds: [assetsId] },
    skip: !assetsId || isDataProductView,
    fetchPolicy: "network-only",
  });
  const runCountRow = fetchAgentRunCountsData?.fetchAgentRunCounts?.data?.find((row) => row?.asset_id === assetsId);
  const runCount = runCountRow?.runagent_count ?? 0;

  // Show loading if:
  // - Query is loading
  // - Parent data is loading
  // - We previously found the agent but currently don't have it (language change transition)
  const isLoading = fetchedAgentLoading || fetchedDataProductLoading || parentLoading || (hasFoundAgentRef.current && !agent);

  if (!agent && isLoading) {
    return (
      <div className={`p-6 text-sm ${t.textMuted}`}>
        Loading...
      </div>
    );
  }

  // Only navigate away if we never found the agent and we're not loading
  if (!agent && !hasFoundAgentRef.current) return <Navigate to="../marketplace" replace />;
  
  // If agent is still null after all checks, show loading (safety fallback)
  if (!agent) {
    return (
      <div className={`p-6 text-sm ${t.textMuted}`}>
        Loading...
      </div>
    );
  }

  const returnPath = location.state?.from || "../marketplace";

  return (
    <AgentDetailPanel
      agent={agent}
      runCount={runCount}
      light={light}
      t={t}
      onBack={() => {
        navigate(returnPath, {
          replace: true,
          state: { view }
        });
      }}
      onRun={() => setRunningAgent(agent)}
    />
  );
}

