import React from "react";
import { Navigate, useLocation, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { useSelector } from "react-redux";

import AgentDetailPanel from "@/components/ppl/AgentDetailPanel";
import { handleAgentRunNavigation } from "@/helpers/agentEndpointUrl";

export default function PPLReInventedAssetDetails() {
  const { assetsId } = useParams();
  const { t, light, setRunningAgent } = useOutletContext();
  const navigate = useNavigate();
  const location = useLocation();
  const pplAgentsData = useSelector((state) => state?.commonReducer?.allAssetsDetails) ?? [];
  const mcpsData = useSelector((state) => state?.commonReducer?.allMcpDetails) ?? [];
  const agent = pplAgentsData.find((a) => a.asset_id === assetsId)
    || mcpsData.find((m) => m.asset_id  === assetsId);
  console.log(agent)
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

