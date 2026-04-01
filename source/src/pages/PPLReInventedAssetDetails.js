import React from "react";
import { Navigate, useLocation, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { useQuery } from "@apollo/client/react";

import AgentDetailPanel from "@/components/ppl/AgentDetailPanel";
import { handleAgentRunNavigation } from "@/helpers/agentEndpointUrl";
import { fetchAgentsWithAssetIdQuery } from "@/helpers/GraphQL/Queries";
import { normalizeAgentsData } from "@/components/ppl/PPLReInventedUtils";

export default function PPLReInventedAssetDetails() {
  const { assetsId } = useParams();
  const { t, light, setRunningAgent } = useOutletContext();
  const navigate = useNavigate();
  const location = useLocation();
  const pplAgentsData = useSelector((state) => state?.commonReducer?.allAssetsDetails) ?? [];
  const mcpsData = useSelector((state) => state?.commonReducer?.allMcpDetails) ?? [];
  const selectedLanguage = useSelector((state) => state?.commonReducer?.currentLang);

  const agentFromStore = pplAgentsData.find((a) => a.asset_id === assetsId)
    || mcpsData.find((m) => m.asset_id === assetsId);

  const { data: fetchedAgentData, loading: fetchedAgentLoading } = useQuery(fetchAgentsWithAssetIdQuery, {
    variables: { assetId: assetsId, lang: selectedLanguage },
    skip: Boolean(agentFromStore) || !assetsId || !selectedLanguage,
  });

  const fetchedAgent = normalizeAgentsData(fetchedAgentData?.fetchAgents?.data)[0];
  const agent = agentFromStore || fetchedAgent;

  if (!agent && fetchedAgentLoading) {
    return (
      <div className={`p-6 text-sm ${t.textMuted}`}>
        Loading...
      </div>
    );
  }

  if (!agent) return <Navigate to="../marketplace" replace />;

  const hasFrom = Boolean(location.state?.from);
  const view = location.state?.view || "agents";

  return (
    <AgentDetailPanel
      agent={agent}
      light={light}
      t={t}
      onBack={() => navigate("../marketplace", { replace: true, state: { view } })}
      onRun={(a) => handleAgentRunNavigation(a, null, setRunningAgent)}
    />
  );
}

