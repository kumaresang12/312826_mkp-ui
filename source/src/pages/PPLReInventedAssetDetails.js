import React, { useRef } from "react";
import { Navigate, useLocation, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { useQuery } from "@apollo/client/react";

import AgentDetailPanel from "@/components/ppl/AgentDetailPanel";
import { fetchAgentsWithAssetIdQuery } from "@/helpers/GraphQL/Queries";
import { normalizeAgentsData } from "@/components/ppl/PPLReInventedUtils";

export default function PPLReInventedAssetDetails() {
  const { assetsId } = useParams();
  const { t, light, setRunningAgent, allSkillsData = [], fetchAgentLoading: parentLoading, fetchSkillsLoading = false } = useOutletContext();
  const navigate = useNavigate();
  const location = useLocation();
  const view = location.state?.view || "agents";
  const pplAgentsData = useSelector((state) => state?.commonReducer?.allAssetsDetails) ?? [];
  const mcpsData = useSelector((state) => state?.commonReducer?.allMcpDetails) ?? [];
  const selectedLanguage = useSelector((state) => state?.commonReducer?.currentLang);
  
  // Track if we've found the agent before (to prevent navigation on language change)
  const hasFoundAgentRef = useRef(false);

  const agentFromStore = pplAgentsData.find((a) => a.asset_id === assetsId)
    || mcpsData.find((m) => m.asset_id === assetsId)
    || (view === "skills" ? allSkillsData.find((skill) => skill.asset_id === assetsId) : null);

  const { data: fetchedAgentData, loading: fetchedAgentLoading } = useQuery(fetchAgentsWithAssetIdQuery, {
    variables: { assetId: assetsId, lang: selectedLanguage },
    // Skills always come from allSkillsData (outlet context), never from fetchAgentsWithAssetIdQuery.
    // Allowing the query for skills creates a race condition: fetchedAgent arrives first (triggering
    // AgentDetailPanel mount + manifest fetch), then agentFromStore arrives and Apollo clears
    // fetchedAgentData, causing an unmount/remount and a second manifest fetch.
    skip: Boolean(agentFromStore) || !assetsId || !selectedLanguage || view === "skills",
  });

  const fetchedAgent = normalizeAgentsData(fetchedAgentData?.fetchAgents?.data)[0];
  const agent = agentFromStore || fetchedAgent;
  
  // Update ref when we find the agent
  if (agent) {
    hasFoundAgentRef.current = true;
  }

  // Show loading if:
  // - Query is loading
  // - Parent data is loading
  // - Skills are still being fetched (prevents premature redirect before allSkillsData is ready)
  // - We previously found the agent but currently don't have it (language change transition)
  const isLoading = fetchedAgentLoading || parentLoading || (view === "skills" && fetchSkillsLoading) || (hasFoundAgentRef.current && !agent);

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

