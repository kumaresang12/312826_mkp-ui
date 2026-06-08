import { openAgentEndpointInNewTab } from "@/helpers/agentEndpointUrl";

const isUiEnabled = (value) => value === true || String(value ?? "").trim().toLowerCase() === "true";

/**
 * Executes the common Run Agent UI flow:
 * 1) open external UI (if enabled) or fallback to in-app chat
 *
 * Session creation is no longer handled here — AgentChatCanvas1 manages its
 * own sessions via fetchsessions / createSessionId on mount.
 *
 * @param {object} options
 * @param {object} options.agent - Agent asset object (must have asset_id, name, has_ui, agent_endpoint)
 * @param {string} options.enterpriseId - The current user's enterprise ID
 * @param {Function} options.dispatch - Redux dispatch (kept for API compatibility; no longer used internally)
 * @param {Function} [options.onRunNoUi] - Callback when the agent has no external UI
 * @returns {Promise<boolean>} true if the flow succeeded, false otherwise
 */

export async function runAgentFlow({
  agent,
  enterpriseId,
  dispatch,
  onRunNoUi,
}) {
  if (!agent?.asset_id || !enterpriseId) {
    return false;
  }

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
