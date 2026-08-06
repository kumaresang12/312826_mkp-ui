/** Serializes non-empty custom headers to a JSON string; returns null if none exist. */
function serializeHeaders(customHeaders) {
  if (!Array.isArray(customHeaders)) return null;
  const obj = {};
  for (const h of customHeaders) {
    const k = String(h.key ?? "").trim();
    const v = String(h.value ?? "").trim();
    if (k) obj[k] = v;
  }
  return Object.keys(obj).length > 0 ? JSON.stringify(obj) : null;
}

/**
 * Builds the `input` payload for PACKAGED_AGENT_CREATE_AGENT_AUTHENTICATION.
 * Each auth type returns ONLY its required fields.
 * Optional fields (agentcardEndpoint, headers) are omitted when empty.
 */
export function buildAgentBetaAuthInput({
  agentDetails,
  authType,
  oauthOption,
  authDetails,
  agentType,
  customHeaders,
}) {
  const agentName = String(agentDetails?.agentName ?? "").trim();
  const agentcardEndpoint =
    agentType === "a2a" ? String(agentDetails?.agentCardUrl ?? "").trim() : null;
  const headers = serializeHeaders(customHeaders);

  // Only include optional fields when they carry actual values
  const optional = {
    ...(agentcardEndpoint ? { agentcardEndpoint } : {}),
    ...(headers ? { headers } : {}),
  };

  if (authType === "apiKey") {
    return {
      agentType: "deployed",
      agentName,
      authType: "api_key",
      token: String(authDetails.apiKey ?? "").trim(),
      ...optional,
    };
  }

  if (authType === "bearer") {
    return {
      agentType: "deployed",
      agentName,
      authType: "bearer",
      token: String(authDetails.bearerEnvKey ?? "").trim(),
      ...optional,
    };
  }

  if (authType === "jwt") {
    return {
      agentType: "deployed",
      agentName,
      authType: "jwt",
      token: String(authDetails.jwtEnvKey ?? "").trim(),
      ...optional,
    };
  }

  if (authType === "oauth") {
    let clientId = "";
    let clientSecret = "";
    let clientScope = "";
    let tokenEndpoint = "";

    if (oauthOption === "userToken") {
      clientId = String(authDetails.userTokenClientId ?? "").trim();
      clientSecret = String(authDetails.userTokenClientSecret ?? "").trim();
      clientScope = String(authDetails.userTokenClientScope ?? "").trim();
      tokenEndpoint = String(authDetails.userTokenTokenUrl ?? "").trim();
    } else if (oauthOption === "both") {
      clientId = String(authDetails.bothClientId ?? "").trim();
      clientSecret = String(authDetails.bothClientSecret ?? "").trim();
      clientScope = String(authDetails.bothClientScope ?? "").trim();
      tokenEndpoint = String(authDetails.bothTokenUrl ?? "").trim();
    } else {
      // serviceAccount
      clientId = String(authDetails.serviceClientId ?? "").trim();
      clientSecret = String(authDetails.serviceClientSecret ?? "").trim();
      clientScope = String(authDetails.serviceClientScope ?? "").trim();
      tokenEndpoint = String(authDetails.serviceTokenUrl ?? "").trim();
    }

    return {
      agentType: "deployed",
      agentName,
      authType: "oauth",
      clientId,
      clientSecret,
      clientScope,
      tokenEndpoint,
      ...optional,
    };
  }

  return {
    agentType: "deployed",
    agentName,
    authType: String(authType ?? ""),
    ...optional,
  };
}
