import { setSessionId } from "@/store/actions/common.action";
import { openAgentEndpointInNewTab } from "@/helpers/agentEndpointUrl";

const isUiEnabled = (value) => value === true || String(value ?? "").trim().toLowerCase() === "true";

/**
 * Executes the common Run Agent UI flow:
 * 1) create/get session id
 * 2) persist session id in redux
 * 3) open external UI (if enabled) or fallback to in-app chat
 */
export async function runAgentFlow({
  agent,
  enterpriseId,
  runcheckSessionId,
  dispatch,
  onRunNoUi,
}) {
  if (!agent?.asset_id || !enterpriseId || typeof runcheckSessionId !== "function") {
    return false;
  }

  const response = await runcheckSessionId({
    variables: {
      username: enterpriseId,
      agentName: agent?.name,
      assetId: agent?.asset_id,
    },
  });

  if (response?.data?.checkSessionId?.statusCode !== 200) {
    return false;
  }

  const sessionId = response?.data?.checkSessionId?.data?.sessionId;
  if (!sessionId) {
    return false;
  }

  dispatch(setSessionId(sessionId));

  if (isUiEnabled(agent?.has_ui)) {
    const opened = openAgentEndpointInNewTab(agent?.agent_endpoint);
    if (!opened && typeof onRunNoUi === "function") {
      onRunNoUi(agent);
    }
    return opened;
  }

  if (typeof onRunNoUi === "function") {
    onRunNoUi(agent);
    return true;
  }

  return false;
}
