import { useEffect } from "react";
import mcpAgentTemplate from "../../../helpers/asset/files/mcp_agent_template.json";
import { extractFirstInputPromptEndpoint, getDeployedManifestEndpoints } from "../../../helpers/deployedManifestMap";
import {
  combineDeployedAgentEndpoint,
  deployedMoneyToNumber,
  deployedTimeSavedToMinutes,
  joinAppUrlAndInvocationRoute,
  roundToOneDecimal,
} from "./deployedAgentRegistrationUtils";
import { validateManifestAgainstTemplate } from "./validateDeployedManifestSchema";

/** Remove trailing commas before } or ] (respects JSON double-quoted strings). */
function removeTrailingCommasFromJsonLike(str) {
  let out = "";
  let i = 0;
  const len = str.length;
  let inString = false;
  let escape = false;
  while (i < len) {
    const c = str[i];
    if (escape) {
      out += c;
      escape = false;
      i += 1;
      continue;
    }
    if (inString) {
      if (c === "\\") {
        escape = true;
        out += c;
      } else if (c === '"') {
        inString = false;
        out += c;
      } else {
        out += c;
      }
      i += 1;
      continue;
    }
    if (c === '"') {
      inString = true;
      out += c;
      i += 1;
      continue;
    }
    if (c === ",") {
      let j = i + 1;
      while (j < len && /[\s\r\n\t]/.test(str[j])) j += 1;
      if (j < len && (str[j] === "}" || str[j] === "]")) {
        i += 1;
        continue;
      }
    }
    out += c;
    i += 1;
  }
  return out;
}

/**
 * Deployed manifest templates include // comments and trailing commas.
 * Strips block/line comments outside of strings, then trailing commas, then JSON.parse.
 */
export function parseDeployedManifestFileContent(text) {
  const input = String(text ?? "");
  let out = "";
  let i = 0;
  const len = input.length;
  let inString = false;
  let escape = false;
  while (i < len) {
    const c = input[i];
    const next = input[i + 1];
    if (escape) {
      out += c;
      escape = false;
      i += 1;
      continue;
    }
    if (inString) {
      if (c === "\\") {
        escape = true;
        out += c;
      } else if (c === '"') {
        inString = false;
        out += c;
      } else {
        out += c;
      }
      i += 1;
      continue;
    }
    if (c === '"') {
      inString = true;
      out += c;
      i += 1;
      continue;
    }
    if (c === "/" && next === "*") {
      i += 2;
      while (i < len - 1 && !(input[i] === "*" && input[i + 1] === "/")) i += 1;
      i += 2;
      continue;
    }
    if (c === "/" && next === "/") {
      i += 2;
      while (i < len && input[i] !== "\n" && input[i] !== "\r") i += 1;
      continue;
    }
    out += c;
    i += 1;
  }
  const normalized = removeTrailingCommasFromJsonLike(out);
  return JSON.parse(normalized);
}

export const DEPLOYED_AGENT_MODE_ID = "deployed";

export const PACKAGED_AGENT_MODE_ID = "packagedagent";

export function isPackagedAgentMode(selectedMode) {
  return selectedMode === PACKAGED_AGENT_MODE_ID;
}

/** Deployed and Packaged agent flows share the same ROI field model and preview math. */
export function usesDeployedStyleRoiEstimates(selectedMode) {
  return isDeployedAgentMode(selectedMode) || isPackagedAgentMode(selectedMode);
}

export const DEPLOYED_AGENT_FORM_TAB_ORDER = [
  "technical",
  "basic",
  "additional-info",
  "roi",
  "catalog-policy",
  "validation",
  "runtime",
];

/** Initial state for the Additional Info tab (Deployed Agent only). */
export const DEPLOYED_AGENT_ADDITIONAL_INFO_INITIAL_STATE = {
  // Health – Readiness
  readinessPath: "",
  readinessMethod: "",
  readinessInitialDelaySeconds: "0.0",
  readinessTimeoutSeconds: "0.0",
  readinessExpectedStatusCode: "200",
  // Health – Liveness
  livenessPath: "",
  livenessMethod: "",
  livenessPeriodSeconds: "0.0",
  livenessTimeoutSeconds: "0.0",
  livenessFailureThreshold: "0.0",
  // Observability – Logging
  loggingLevel: "0",
  loggingFramework: "",
  loggingMetrics: "false",
  loggingTracing: "false",
  // Monitoring
  monitoringMetricsEndpoint: "",
  monitoringLogsEndpoint: "",
  monitoringTracingEnabled: "false",
  monitoringAlerting: "false",
  // Alerting sub-fields (shown only when monitoringAlerting === "true")
  alertingErrorRate: "0",
  alertingResponseTime: "0.0",
  alertingAvailability: "0",
  // Permissions – Network
  networkDefaultDenyNetwork: "",
  networkDataRetentionDays: "0",
  networkAllowNetwork: [],
  // Permissions – Data
  dataClassification: [],
  logRedaction: [],
  dataEncryptionInTransit: "false",
  dataEncryptionAtRest: "false",
  // Rate Limit
  rate_limit: {
    requests_per_minute: "60",
    requests_per_hour: "1000",
    requests_per_day: "10000",
    burst_limit: "5",
    throttle_on_exceed: "false",
  },
  // Error Handling
  error_handling: {
    retryable_status_codes: [],
    non_retryable_status_codes: [],
    error_mapping: {},
  },
};

/** Initial state for the Catalog-Policy tab (Deployed Agent only). */
export const DEPLOYED_AGENT_CATALOG_POLICY_INITIAL_STATE = {
  // Media
  mediaCoverImages: "",
  mediaDemoVideo: "",
  mediaGalleryImages: [],
  // Documentation
  documentationWiki: "",
  documentationUserGuide: "",
  documentationApiDocumentation: "",
  // Metrics And Analytics
  metricsRoiMetrics: "",
  metricsUsageMetrics: "",
  metricsSlaDefinitions: "",
  metricsCostModel: "",
  // Meta Data
  metaOwnerContact: "",
  metaSupportChannel: "",
  metaTagsAndKeywords: [],
};

/** DB `authentication_type` values for MCP when Has UI = No (Deployed Agent; Basic auth removed from UI). */
export const DEPLOYED_AGENT_MCP_AUTH_TYPES = {
  OAUTH: "oauth",
  API_KEY: "api_key",
  /** HTTP Bearer scheme; distinct from API_KEY for APIs expecting `authenticationType: "bearer"`. */
  BEARER: "bearer",
  JWT: "jwt",
};

/** Deployed Agent OAuth: token-type sub-options shown when Authentication Type = OAuth. */
export const OAUTH_TOKEN_TYPES = {
  SERVICE_ACCOUNT: "serviceAccountToken",
  USER: "userToken",
};

/** Returns a safe OAuth token type, defaulting to Service Account Token when empty/null/unknown. */
export function resolveOAuthTokenType(value) {
  return value === OAUTH_TOKEN_TYPES.USER ? OAUTH_TOKEN_TYPES.USER : OAUTH_TOKEN_TYPES.SERVICE_ACCOUNT;
}

/** Deployed Agent Basic Info: `Communication Protocol` select values */
export const DEPLOYED_AGENT_COMMUNICATION_PROTOCOL = {
  A2A: "a2a",
  MCP: "mcp",
};

/**
 * Resolves protocol from `communicationProtocol`, with legacy `isMcpAgent` yes/no fallback.
 */
export function getDeployedCommunicationProtocol(basicInfo) {
  const p = String(basicInfo?.communicationProtocol ?? "").trim().toLowerCase();
  if (p === DEPLOYED_AGENT_COMMUNICATION_PROTOCOL.A2A || p === DEPLOYED_AGENT_COMMUNICATION_PROTOCOL.MCP) {
    return p;
  }
  const legacy = String(basicInfo?.isMcpAgent ?? "").trim().toLowerCase();
  if (legacy === "yes") return DEPLOYED_AGENT_COMMUNICATION_PROTOCOL.MCP;
  if (legacy === "no") return DEPLOYED_AGENT_COMMUNICATION_PROTOCOL.A2A;
  return "";
}

export function isDeployedAgentMcpProtocol(basicInfo) {
  return getDeployedCommunicationProtocol(basicInfo) === DEPLOYED_AGENT_COMMUNICATION_PROTOCOL.MCP;
}

export function isDeployedAgentA2aProtocol(basicInfo) {
  return getDeployedCommunicationProtocol(basicInfo) === DEPLOYED_AGENT_COMMUNICATION_PROTOCOL.A2A;
}

/**
 * Parses uploaded manifest / `a2a_config_template.json` shape for A2A validation and authentication.
 * @returns {{ ok: true, server: Record<string, string>, a2aConfig: object } | { ok: false, reason: string }}
 */
/**
 * When `deployment.agentAsA2A.server` is absent, build A2A server fields from
 * `deployment.service_endpoint` + `getDeployedManifestEndpoints` / `input_prompt` (same uploaded manifest).
 */
function deriveA2aServerFromManifestEndpoints(manifestData) {
  const ep = getDeployedManifestEndpoints(manifestData, {
    skipInputPromptRouteFallback: false,
    skipPackagingRouteFallback: false,
  });
  /** Prefer `input_prompt` chat endpoint (full RPC path); matches ValidateAgent `a2aConfig` reference. */
  let rpcPath = String(extractFirstInputPromptEndpoint(manifestData) ?? "").trim();
  if (!rpcPath) rpcPath = String(ep.route ?? "").trim();

  const dep = manifestData.deployment && typeof manifestData.deployment === "object" ? manifestData.deployment : null;
  const se = dep?.service_endpoint ?? dep?.serviceEndpoint;
  let baseUrl = String(ep.baseUrl ?? "").trim();
  if (!baseUrl) {
    baseUrl = String(se?.base_url ?? se?.baseUrl ?? "").trim();
  }
  if (!baseUrl || !rpcPath) return null;

  let originOnly = baseUrl;
  try {
    const u = new URL(/^https?:\/\//i.test(baseUrl) ? baseUrl : `https://${baseUrl}`);
    originOnly = u.origin.replace(/\/+$/, "");
  } catch {
    // keep baseUrl as-is
  }

  const rpcNorm = rpcPath.startsWith("/") ? rpcPath : `/${rpcPath}`;
  const agentCard = rpcNorm.endsWith("/agent-card")
    ? rpcNorm
    : `${rpcNorm.replace(/\/+$/, "")}/agent-card`;

  return {
    server: {
      base_url: originOnly,
      rpc_path: rpcNorm,
      agent_card_path: agentCard,
    },
  };
}

export function extractDeployedA2aConfigFromManifest(manifestData) {
  if (!manifestData || typeof manifestData !== "object") {
    return { ok: false, reason: "missing_manifest" };
  }
  const deployment = manifestData.deployment && typeof manifestData.deployment === "object" ? manifestData.deployment : null;
  const agentAsA2A =
    deployment?.agentAsA2A && typeof deployment.agentAsA2A === "object" ? deployment.agentAsA2A : null;
  let server = agentAsA2A?.server && typeof agentAsA2A.server === "object" ? agentAsA2A.server : null;
  if (!server) {
    const derived = deriveA2aServerFromManifestEndpoints(manifestData);
    if (derived) server = derived.server;
  }
  if (!server) {
    return { ok: false, reason: "invalid_a2a_structure" };
  }
  const base_url = String(server.base_url ?? "").trim();
  const rpc_path = String(server.rpc_path ?? "").trim();
  const agent_card_path = String(server.agent_card_path ?? "").trim();
  const manifestSe = deployment?.service_endpoint ?? deployment?.serviceEndpoint;
  const manifestBaseRaw = String(manifestSe?.base_url ?? manifestSe?.baseUrl ?? "").trim();

  if (!rpc_path) return { ok: false, reason: "missing_rpc_path" };
  if (!base_url && !manifestBaseRaw) return { ok: false, reason: "missing_base_url" };

  let outAgentCard = agent_card_path;
  if (!outAgentCard && rpc_path) {
    const rpcNorm = rpc_path.startsWith("/") ? rpc_path : `/${rpc_path}`;
    outAgentCard = rpcNorm.endsWith("/agent-card")
      ? rpcNorm
      : `${rpcNorm.replace(/\/+$/, "")}/agent-card`;
  }

  const normalizedServer = { base_url, rpc_path, agent_card_path: outAgentCard };
  return {
    ok: true,
    server: normalizedServer,
    a2aConfig: {
      deployment: {
        agentAsA2A: {
          server: { ...normalizedServer },
        },
      },
    },
  };
}

function resolveA2aServerBaseUrlForJoin(server, manifestData) {
  const fromServer = String(server?.base_url ?? "").trim();
  if (fromServer) return fromServer;
  if (!manifestData || typeof manifestData !== "object") return "";
  const dep = manifestData.deployment && typeof manifestData.deployment === "object" ? manifestData.deployment : null;
  const se = dep?.service_endpoint ?? dep?.serviceEndpoint;
  const raw = String(se?.base_url ?? se?.baseUrl ?? "").trim();
  if (!raw) return "";
  try {
    const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return u.origin.replace(/\/+$/, "");
  } catch {
    return raw.replace(/\/+$/, "");
  }
}

/** Combines `deployment.agentAsA2A.server.base_url` and `rpc_path` for `agentcard_endpoint` (host may come from manifest when server.base_url is empty). */
export function buildDeployedAgentcardEndpointFromA2aServer(server, manifestData) {
  if (!server || typeof server !== "object") return "";
  const base = resolveA2aServerBaseUrlForJoin(server, manifestData);
  return joinAppUrlAndInvocationRoute(base, server.agent_card_path);
}

/** Yes/No for A2A compliance (`isA2ACompliant` or legacy `isAgentCompliantWithA2A`). */
export function getDeployedIsA2aCompliant(basicInfo) {
  const v = basicInfo?.isA2ACompliant ?? basicInfo?.isAgentCompliantWithA2A;
  return String(v ?? "").trim().toLowerCase();
}

/**
 * Maps Basic Info yes/no (or loose boolean/string) to a boolean for addAgent payloads.
 * Missing or unknown values default to false.
 */
export function addAgentBooleanFromBasicInfo(value) {
  if (value === true) return true;
  if (value === false) return false;
  if (value == null) return false;
  const s = String(value).trim().toLowerCase();
  return s === "yes" || s === "true" || s === "1";
}

export const DEPLOYED_AGENT_BASIC_INFO_INITIAL_FIELDS = {
  deployedAgentEndpoint: "",
  /** Deployed: `a2a` | `mcp` when Has UI = No */
  communicationProtocol: "",
  /** Deployed: `yes` | `no` when Communication Protocol = A2A */
  isA2ACompliant: "",
  mcpAgentJsonFileName: "",
  mcpAgentJsonData: null,
  mcpAuthenticationType: "",
  mcpBearerToken: "",
  mcpJwtToken: "",
  mcpUsername: "",
  mcpPassword: "",
  mcpOAuthClientId: "",
  mcpOAuthClientSecret: "",
  mcpOAuthScope: "",
  mcpOAuthTokenUrl: "",
  oauthTokenType: "serviceAccountToken",
  mcpOAuthAuthorizeUrl: "",
  mcpOAuthTokenIntrospectionUrl: "",
  mcpOAuthIssuerUrl: "",
};

/** Legacy helper; Deployed Agent now uses Communication Protocol + Authentication Type instead of this rule. */
export function isDeployedAgentInvalidNoUiNoMcp() {
  return false;
}

/** Legacy helper; compliance dropdown removed when A2A is selected as protocol. */
export function isDeployedAgentRequiresA2aSelection() {
  return false;
}

/** True when OAuth fields are incomplete for the selected OAuth Token Type (only visible fields are required). */
export function isDeployedAgentOAuthConfigIncomplete(basicInfo) {
  const clientId = String(basicInfo?.mcpOAuthClientId ?? "").trim();
  const scope = String(basicInfo?.mcpOAuthClientScope ?? basicInfo?.mcpOAuthScope ?? "").trim();
  if (!clientId || !scope) return true;
  if (resolveOAuthTokenType(basicInfo?.oauthTokenType) === OAUTH_TOKEN_TYPES.USER) {
    return !String(basicInfo?.mcpOAuthAuthorizeUrl ?? "").trim();
  }
  return (
    !String(basicInfo?.mcpOAuthClientSecret ?? "").trim() ||
    !String(basicInfo?.mcpOAuthTokenUrl ?? "").trim()
  );
}

/** True when Communication Protocol = A2A and auth fields are incomplete (Deployed only). */
export function isDeployedAgentA2aBasicConfigIncomplete(basicInfo) {
  if (!isDeployedAgentA2aProtocol(basicInfo)) return false;
  if (!isDeployedAgentA2aProtocol(basicInfo)) return false;
  const t = String(basicInfo.mcpAuthenticationType ?? "").trim();
  if (t === "basic") return true;
  if (!t) return true;
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.API_KEY) return !String(basicInfo.mcpBearerToken ?? "").trim();
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.BEARER) return !String(basicInfo.mcpBearerToken ?? "").trim();
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.JWT) return !String(basicInfo.mcpJwtToken ?? "").trim();
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.OAUTH) {
    return isDeployedAgentOAuthConfigIncomplete(basicInfo);
  }
  return true;
}

/** Blocks Basic tab "Next" when the no-UI path is invalid or auth is incomplete. */
export function isDeployedAgentBasicInfoNextBlocked(basicInfo) {
  return isDeployedAgentMcpBasicConfigIncomplete(basicInfo) || isDeployedAgentA2aBasicConfigIncomplete(basicInfo);
}

/** True when deployed Basic Info (MCP branch) is incomplete for validate/submit. */
export function isDeployedAgentMcpBasicConfigIncomplete(basicInfo) {
  if (!isDeployedAgentMcpProtocol(basicInfo)) return false;
  if (!isDeployedAgentMcpProtocol(basicInfo)) return false;
  if (basicInfo.mcpAgentJsonData == null) return true;
  const t = basicInfo.mcpAuthenticationType;
  if (!t) return true;
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.API_KEY) return !String(basicInfo.mcpBearerToken ?? "").trim();
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.BEARER) return !String(basicInfo.mcpBearerToken ?? "").trim();
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.JWT) return !String(basicInfo.mcpJwtToken ?? "").trim();
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.OAUTH) {
    return isDeployedAgentOAuthConfigIncomplete(basicInfo);
  }
  if (t === "basic") return true;
  return true;
}

function cloneJsonDeep(value) {
  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return null;
  }
}

/** Deep-merge JSON-like objects; arrays and primitives from `overlay` replace. */
function deepMergeDeployed(base, overlay) {
  if (overlay == null) return base;
  if (base == null) return cloneJsonDeep(overlay);
  if (Array.isArray(base) || Array.isArray(overlay)) return cloneJsonDeep(overlay);
  if (typeof base !== "object" || typeof overlay !== "object") return cloneJsonDeep(overlay);
  const out = { ...base };
  for (const key of Object.keys(overlay)) {
    const ov = overlay[key];
    if (ov === undefined) continue;
    const bv = out[key];
    if (ov !== null && typeof ov === "object" && !Array.isArray(ov) && bv !== null && typeof bv === "object" && !Array.isArray(bv)) {
      out[key] = deepMergeDeployed(bv, ov);
    } else {
      out[key] = ov;
    }
  }
  return out;
}

/**
 * Builds `mcpConfig` for validateAgent (Deployed, Has UI = No, MCP).
 * Merges the MCP template with uploaded JSON, then applies Authentication Type + credentials from Basic Info.
 */
export function buildDeployedValidationMcpConfig(basicInfo) {
  if (!isDeployedAgentMcpProtocol(basicInfo)) {
  if (!isDeployedAgentMcpProtocol(basicInfo)) {
    return { ok: false, reason: "skip" };
  }

  const raw = basicInfo.mcpAgentJsonData;
  if (raw == null || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, reason: "missing_mcp_json" };
  }

  let templateRoot;
  try {
    templateRoot = cloneJsonDeep(mcpAgentTemplate);
  } catch {
    return { ok: false, reason: "invalid_mcp_json" };
  }
  if (!templateRoot || typeof templateRoot !== "object") {
    return { ok: false, reason: "invalid_mcp_json" };
  }

  let uploadedRoot;
  try {
    uploadedRoot = JSON.parse(JSON.stringify(raw));
  } catch {
    return { ok: false, reason: "invalid_mcp_json" };
  }

  const mcpConfig = deepMergeDeployed(templateRoot, uploadedRoot);

  const dep = mcpConfig.deployment;
  if (!dep || typeof dep !== "object" || Array.isArray(dep)) {
    return { ok: false, reason: "invalid_mcp_structure" };
  }

  const agentAsMCP = dep.agentAsMCP;
  if (!agentAsMCP || typeof agentAsMCP !== "object" || Array.isArray(agentAsMCP)) {
    return { ok: false, reason: "invalid_mcp_structure" };
  }

  const server = agentAsMCP.server;
  if (!server || typeof server !== "object" || Array.isArray(server)) {
    return { ok: false, reason: "invalid_mcp_structure" };
  }

  const authentication = server.authentication;
  if (!authentication || typeof authentication !== "object" || Array.isArray(authentication)) {
    return { ok: false, reason: "invalid_mcp_structure" };
  }

  const timeout = server.timeout;
  if (!timeout || typeof timeout !== "object" || Array.isArray(timeout)) {
    return { ok: false, reason: "invalid_mcp_structure" };
  }

  const authType = String(basicInfo.mcpAuthenticationType || "").trim();
  if (authType === "basic") {
    return { ok: false, reason: "unsupported_auth" };
  }

  if (authType === DEPLOYED_AGENT_MCP_AUTH_TYPES.JWT) {
    const token = String(basicInfo.mcpJwtToken ?? "").trim();
    if (!token) {
      return { ok: false, reason: "missing_jwt" };
    }
    authentication.enabled = true;
    authentication.type = "jwt";
    authentication.auth_ref_id = "";
    delete authentication.headers;
  } else if (authType === DEPLOYED_AGENT_MCP_AUTH_TYPES.BEARER) {
    const token = String(basicInfo.mcpBearerToken ?? "").trim();
    if (!token) {
      return { ok: false, reason: "missing_bearer" };
    }
    authentication.enabled = true;
    authentication.type = "bearer";
    authentication.auth_ref_id = 6;
    delete authentication.headers;
  } else if (authType === DEPLOYED_AGENT_MCP_AUTH_TYPES.API_KEY) {
    const token = String(basicInfo.mcpBearerToken ?? "").trim();
    if (!token) {
      return { ok: false, reason: "missing_api_key" };
    }
    authentication.enabled = true;
    authentication.type = "api_key";
    authentication.auth_ref_id = 6;
    delete authentication.headers;
  } else if (authType === DEPLOYED_AGENT_MCP_AUTH_TYPES.OAUTH) {
    if (
      !String(basicInfo.mcpOAuthClientId ?? "").trim() ||
      !String(basicInfo.mcpOAuthClientSecret ?? "").trim() ||
      !String(basicInfo.mcpOAuthTokenUrl ?? "").trim()
    ) {
      return { ok: false, reason: "missing_oauth" };
    }
    authentication.enabled = true;
    authentication.type = "oauth";
    authentication.auth_ref_id = 6;
    delete authentication.headers;
  } else {
    return { ok: false, reason: "invalid_mcp_structure" };
  }

  if (agentAsMCP.enabled === "" || agentAsMCP.enabled == null) {
    agentAsMCP.enabled = true;
  } else if (typeof agentAsMCP.enabled === "string") {
    const lc = agentAsMCP.enabled.trim().toLowerCase();
    agentAsMCP.enabled = lc === "true" || lc === "1" || lc === "yes";
  }

  const cs = Number(timeout.connect_seconds);
  const rs = Number(timeout.read_seconds);
  if (!Number.isFinite(cs) || cs <= 0) timeout.connect_seconds = 5;
  if (!Number.isFinite(rs) || rs <= 0) timeout.read_seconds = 30;

  return { ok: true, mcpConfig };
}

/** Manifest-compatible auth `type` values for MCP validation. */
const MCP_VALIDATE_AUTH_VALUES = new Set(["apikey", "jwt", "bearer", "oauth"]);

/**
 * Normalize raw auth type strings from manifest / uploaded MCP JSON to apikey | jwt | bearer | oauth.
 * Maps legacy UI `api_key` → `apikey`. Does not use Basic Info dropdown values directly.
 */
export function normalizeMcpAuthTypeForValidate(raw) {
  const s = String(raw ?? "").trim();
  if (!s) return "";
  const lower = s.toLowerCase();
  const compact = lower.replace(/\s+/g, "");
  if (compact === "apikey" || lower === "api_key" || lower === "api-key") return "apikey";
  if (lower === "jwt") return "jwt";
  if (lower === "bearer") return "bearer";
  if (lower === "bearer token" || compact === "bearertoken") return "bearer";
  if (lower === "oauth") return "oauth";
  if (lower.includes("api") && lower.includes("key")) return "apikey";
  if (MCP_VALIDATE_AUTH_VALUES.has(lower)) return lower;
  return "";
}

/**
 * Reads authentication `type` from uploaded MCP JSON or main manifest (manifest-first).
 * If absent, normalizes `type` from merged MCP config (set after template + UI validation) so `api_key` → `apikey`.
 */
export function extractMcpAuthenticationTypeFromUploadedMcp(manifestData, uploadedMcp, mcpConfigMerged) {
  const candidates = [
    uploadedMcp?.deployment?.agentAsMCP?.server?.authentication?.type,
    manifestData?.deployment?.agentAsMCP?.server?.authentication?.type,
  ];
  for (const c of candidates) {
    const n = normalizeMcpAuthTypeForValidate(c);
    if (n) return n;
  }
  return normalizeMcpAuthTypeForValidate(mcpConfigMerged?.deployment?.agentAsMCP?.server?.authentication?.type);
}

/** Normalize snake_case / camelCase and `usage` nesting for input/output blocks (aligned with deployedManifestMap). */
function pickInputOutputBlock(root) {
  if (!root || typeof root !== "object" || Array.isArray(root)) return null;
  const direct = root.input_output ?? root.inputOutput;
  if (direct && typeof direct === "object" && !Array.isArray(direct)) return direct;
  const usage = root.usage && typeof root.usage === "object" ? root.usage : null;
  if (!usage) return null;
  const u = usage.input_output ?? usage.inputOutput;
  if (u && typeof u === "object" && !Array.isArray(u)) return u;
  return null;
}

/**
 * When the technical manifest has no `input_output` block (common for MCP-only uploads), build a minimal
 * structure so validateAgent receives the shape described in the MCP validation contract.
 */
function buildFallbackMcpValidateInputOutput(manifest, manifestData) {
  const routeFromManifest = String(manifest?.deployment?.invocation_endpoint?.route ?? "").trim();
  let endpoint = routeFromManifest;
  if (!endpoint && manifestData && typeof manifestData === "object") {
    endpoint = String(extractFirstInputPromptEndpoint(manifestData) ?? "").trim();
  }
  if (!endpoint) return null;
  const normalized = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  return {
    input: {
      methods: ["POST"],
      content_type: "application/json",
      input_prompt: {
        chat_test: {
          endpoint: normalized,
          method: "POST",
          request_body: {},
        },
      },
      input_parameters: {
        required: [],
        optional: [],
      },
    },
    output: {
      output_schema: {
        type: "object",
        properties: {},
        required: [],
      },
    },
  };
}

/**
 * Resolves `input_output` for MCP validateAgent: prefers manifest, then raw `manifestData`, then a minimal fallback.
 */
export function resolveMcpValidateInputOutput(manifest, manifestData) {
  const fromMerged = pickInputOutputBlock(manifest);
  if (fromMerged) {
    try {
      return { ok: true, input_output: JSON.parse(JSON.stringify(fromMerged)) };
    } catch {
      return { ok: false, reason: "invalid_input_output" };
    }
  }
  const fromUpload = pickInputOutputBlock(manifestData);
  if (fromUpload) {
    try {
      return { ok: true, input_output: JSON.parse(JSON.stringify(fromUpload)) };
    } catch {
      return { ok: false, reason: "invalid_input_output" };
    }
  }
  const fallback = buildFallbackMcpValidateInputOutput(manifest, manifestData);
  if (fallback) {
    return { ok: true, input_output: fallback };
  }
  return { ok: false, reason: "missing_input_output" };
}

/**
 * Builds the minimal `{ manifest, mcpConfig }` for MCP-only `validateAgent` — no `auth_ref_id`, no UI credential fields.
 */
export function buildMinimalMcpValidateAgentPayload(manifest, manifestData, basicInfo, mcpConfigMerged) {
  const authType = extractMcpAuthenticationTypeFromUploadedMcp(
    manifestData,
    basicInfo?.mcpAgentJsonData,
    mcpConfigMerged
  );
  if (!authType) {
    return { ok: false, reason: "missing_mcp_auth_type_manifest" };
  }

  const resolvedIo = resolveMcpValidateInputOutput(manifest, manifestData);
  if (!resolvedIo.ok) {
    return { ok: false, reason: resolvedIo.reason };
  }
  const inputOutput = resolvedIo.input_output;

  const baseUrl = String(manifest?.deployment?.service_endpoint?.base_url ?? "").trim();
  let route = String(manifest?.deployment?.invocation_endpoint?.route ?? "").trim();
  if (!route && inputOutput?.input?.input_prompt && typeof inputOutput.input.input_prompt === "object") {
    const prompts = inputOutput.input.input_prompt;
    for (const key of Object.keys(prompts)) {
      const ep = prompts[key] && typeof prompts[key] === "object" ? prompts[key].endpoint : null;
      const s = ep != null ? String(ep).trim() : "";
      if (s) {
        route = s.startsWith("/") ? s : `/${s}`;
        break;
      }
    }
  }
  if (!route && manifestData && typeof manifestData === "object") {
    const fromPrompt = String(extractFirstInputPromptEndpoint(manifestData) ?? "").trim();
    if (fromPrompt) {
      route = fromPrompt.startsWith("/") ? fromPrompt : `/${fromPrompt}`;
    }
  }
  if (!baseUrl) return { ok: false, reason: "missing_base_url" };
  if (!route) return { ok: false, reason: "missing_route" };

  const stepName = String(manifest?.stepName ?? "").trim();
  if (!stepName) return { ok: false, reason: "missing_step_name" };

  const agentAsMCP = mcpConfigMerged?.deployment?.agentAsMCP;
  const server =
    agentAsMCP?.server && typeof agentAsMCP.server === "object" && !Array.isArray(agentAsMCP.server)
      ? agentAsMCP.server
      : {};
  const timeout =
    server.timeout && typeof server.timeout === "object" && !Array.isArray(server.timeout) ? server.timeout : {};
  const cs = Number(timeout.connect_seconds);
  const rs = Number(timeout.read_seconds);

  let enabled = agentAsMCP?.enabled;
  if (enabled === "" || enabled === undefined || enabled === null) {
    enabled = true;
  } else if (typeof enabled === "string") {
    const lc = enabled.trim().toLowerCase();
    enabled = lc === "true" || lc === "1" || lc === "yes";
  } else {
    enabled = Boolean(enabled);
  }

  const minimalManifest = {
    contributionType: "Deployed",
    stepName,
    input_output: inputOutput,
    deployment: {
      service_endpoint: { base_url: baseUrl },
      invocation_endpoint: { route },
      hasUI: { enabled: false },
    },
  };

  const minimalMcpConfig = {
    deployment: {
      agentAsMCP: {
        enabled,
        server: {
          authentication: {
            enabled: true,
            type: authType,
          },
          timeout: {
            connect_seconds: Number.isFinite(cs) && cs > 0 ? cs : 5,
            read_seconds: Number.isFinite(rs) && rs > 0 ? rs : 30,
          },
        },
      },
    },
  };

  return { ok: true, manifest: minimalManifest, mcpConfig: minimalMcpConfig };
}

export { mergeDeployedValidationManifestWithMcpConfig } from "./deployedAgentRegistrationUtils";

export function buildDeployedAgentMcpConfigurationPayload(basicInfo) {
  if (!isDeployedAgentMcpProtocol(basicInfo)) {
    return null;
  }
  const t = basicInfo.mcpAuthenticationType;
  const payload = {
    hasUi: false,
    isAgentMcp: true,
    authenticationType: t || null,
    mcpAgentJson: basicInfo.mcpAgentJsonData,
    credentials: {},
  };
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.API_KEY) {
    payload.credentials = { apiKey: String(basicInfo.mcpBearerToken ?? "").trim() };
  } else if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.BEARER) {
    payload.credentials = { bearerToken: String(basicInfo.mcpBearerToken ?? "").trim() };
  } else if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.JWT) {
    payload.credentials = { jwtToken: String(basicInfo.mcpJwtToken ?? "").trim() };
  } else if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.OAUTH) {
    payload.credentials = {
      clientId: String(basicInfo.mcpOAuthClientId ?? "").trim(),
      clientSecret: String(basicInfo.mcpOAuthClientSecret ?? "").trim(),
      clientScope: String(basicInfo.mcpOAuthClientScope ?? "").trim(),
      tokenUrl: String(basicInfo.mcpOAuthTokenUrl ?? "").trim(),
    };
  }
  return payload;
}

export function isDeployedAgentMode(selectedMode) {
  return selectedMode === DEPLOYED_AGENT_MODE_ID;
}

export function getDeployedAgentEndpointFromManifest(parsedManifest) {
  const { baseUrl, route } = getDeployedManifestEndpoints(parsedManifest);
  return combineDeployedAgentEndpoint(baseUrl, route);
}

export function getDeployedAgentEndpointFieldForManifestForm(parsedManifest, prevEndpoint) {
  const combined = getDeployedAgentEndpointFromManifest(parsedManifest);
  return combined || prevEndpoint;
}

/**
 * Validates that a parsed Deployed Agent main manifest contains all required top-level
 * keys and essential nested structures per the new manifest template.
 * Returns true if valid, false otherwise.
 */
/** Splits a full deployment URL into base_url (origin) + route (path). */
function splitDeployedUrl(url) {
  const s = String(url ?? "").trim();
  if (!s) return { baseUrl: "", route: "" };
  const withProto = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(withProto);
    const path = u.pathname.replace(/\/+$/, "");
    return { baseUrl: u.origin, route: path && path !== "/" ? path : "" };
  } catch {
    return { baseUrl: s, route: "" };
  }
}

/**
 * Normalizes a new-format uploaded manifest (agentName, deployment.url) to the internal
 * representation used by all downstream code. Old-format manifests are passed through unchanged.
 */
function normalizeUploadedDeployedManifest(parsed) {
  if (!parsed || typeof parsed !== "object" || !("agentName" in parsed)) return parsed;
  const out = { ...parsed };

  // agentName → stepName (internal field used by final manifest generation)
  if (!out.stepName) out.stepName = String(out.agentName ?? "").trim();

  // Defaults for fields not present in new format
  if (!String(out.version ?? "").trim()) out.version = "1.0.0";
  if (!("domain" in out)) out.domain = [];
  if (!("department" in out)) out.department = "";
  if (!("category" in out)) out.category = [];
  if (!("validations" in out)) out.validations = { audience: [], complianceChecks: [] };

  // Split deployment.url → service_endpoint.base_url + invocation_endpoint.route
  const dep = out.deployment && typeof out.deployment === "object" && !Array.isArray(out.deployment)
    ? { ...out.deployment }
    : {};
  const urlRaw = String(dep.url ?? "").trim();
  if (urlRaw) {
    const { baseUrl, route } = splitDeployedUrl(urlRaw);
    dep.service_endpoint = { base_url: baseUrl };
    dep.invocation_endpoint = { type: "http", route: route || "" };
    out.deployment = dep;
  }

  // Map sample_request → input_prompt.chat_test (for downstream input_prompt readers)
  const io = out.input_output;
  if (io && typeof io === "object" && io.input && typeof io.input === "object" && !Array.isArray(io.input)) {
    const inputBlock = { ...io.input };
    const sample = inputBlock.sample_request;
    if (sample && typeof sample === "object" && !Array.isArray(sample) && !inputBlock.input_prompt) {
      const route = out.deployment?.invocation_endpoint?.route ?? "";
      inputBlock.input_prompt = {
        chat_test: {
          endpoint: route,
          method: String(sample.method ?? "").trim(),
          request_body: sample.request_body && typeof sample.request_body === "object"
            ? { ...sample.request_body }
            : { message: "" },
        },
      };
      out.input_output = { ...io, input: inputBlock };
    }
  }

  return out;
}

function validateMainManifestShape(parsed) {
  if (!parsed.input_output || typeof parsed.input_output !== "object" || Array.isArray(parsed.input_output)) return false;
  if (!parsed.input_output.input || typeof parsed.input_output.input !== "object") return false;
  if (!parsed.input_output.output || typeof parsed.input_output.output !== "object") return false;
  if (!parsed.deployment || typeof parsed.deployment !== "object" || Array.isArray(parsed.deployment)) return false;
  if (!("hasUI" in parsed.deployment)) return false;

  // New format: agentName + deployment.url
  if ("agentName" in parsed) {
    return ["description", "capabilities", "integration", "usecases", "input_output", "deployment"]
      .every((key) => key in parsed);
  }

  // Old format: stepName + service_endpoint + invocation_endpoint + validations + category
  return (
    ["assetType", "contributionType", "stepName", "description", "version",
     "publisher", "license", "lastUpdated", "capabilities", "integration",
     "category", "usecases", "validations", "input_output", "deployment"].every((key) => key in parsed) &&
    parsed.validations && typeof parsed.validations === "object" && !Array.isArray(parsed.validations) &&
    "audience" in parsed.validations && "complianceChecks" in parsed.validations &&
    parsed.deployment.service_endpoint && typeof parsed.deployment.service_endpoint === "object" &&
    parsed.deployment.invocation_endpoint && typeof parsed.deployment.invocation_endpoint === "object"
  );
}

function stripJsonComments(jsonLike) {
  const input = String(jsonLike || "");
  let output = "";
  let i = 0;
  let inString = false;
  let escape = false;
  while (i < input.length) {
    const ch = input[i];
    const next = input[i + 1];
    if (inString) {
      output += ch;
      if (escape) {
        escape = false;
      } else if (ch === "\\") {
        escape = true;
      } else if (ch === "\"") {
        inString = false;
      }
      i += 1;
      continue;
    }
    if (ch === "\"") {
      inString = true;
      output += ch;
      i += 1;
      continue;
    }
    if (ch === "/" && next === "/") {
      i += 2;
      while (i < input.length && input[i] !== "\n" && input[i] !== "\r") i += 1;
      continue;
    }
    if (ch === "/" && next === "*") {
      i += 2;
      while (i < input.length && !(input[i] === "*" && input[i + 1] === "/")) i += 1;
      i += 2;
      continue;
    }
    output += ch;
    i += 1;
  }
  return output;
}

export function removeManifestCommentKeys(value) {
  if (Array.isArray(value)) {
    return value.map(removeManifestCommentKeys);
  }
  if (value && typeof value === "object") {
    const entries = Object.entries(value)
      .filter(([key]) => {
        const normalized = String(key || "").trim().toLowerCase();
        return !(normalized === "__comments" || normalized.startsWith("__comment"));
      })
      .map(([key, inner]) => [key, removeManifestCommentKeys(inner)]);
    return Object.fromEntries(entries);
  }
  return value;
}

/**
 * Parses uploaded Deployed Agent manifest text (JSON with optional // and block comments, trailing commas).
 * Strips comments from source text, parses, then removes `__comment*` keys from the resulting object.
 */
export function parseDeployedManifestUploadText(manifestFileContent, tr) {
  const raw = String(manifestFileContent ?? "");
  if (!raw.trim()) {
    return {
      ok: false,
      errors: [
        tr("ppl.registerActivate.manifest.errors.emptyFile", {
          defaultValue: "The manifest file is empty.",
        }),
      ],
    };
  }
  let parsedManifest;
  try {
    parsedManifest = parseDeployedManifestFileContent(raw);
  } catch {
    return {
      ok: false,
      errors: [
        tr("ppl.registerActivate.manifest.errors.parseFailed", {
          defaultValue: "Unable to parse JSON manifest file. Remove invalid syntax or fix the structure after comments.",
        }),
      ],
    };
  }
  parsedManifest = removeManifestCommentKeys(parsedManifest);
  if (!parsedManifest || typeof parsedManifest !== "object" || Array.isArray(parsedManifest)) {
    return {
      ok: false,
      errors: [
        tr("ppl.registerActivate.manifest.errors.invalidDeployed", {
          defaultValue: "Invalid manifest file.",
        }),
      ],
    };
  }

  // Strict schema validation — always enforce for Deployed Agent Technical section uploads.
  // This ensures any file that does not match the downloadable template is rejected with
  // a structured popup listing all missing / extra / type-error fields.
  // Old-format manifests (stepName/assetType) and any other JSON that deviates from the
  // template will now be caught here rather than silently falling through to the shape check.
  const schemaResult = validateManifestAgainstTemplate(parsedManifest);
  if (!schemaResult.isValid) {
    // Pass the raw result back so the caller can display it as a structured popup toast.
    return { ok: false, errors: [], schemaValidationResult: schemaResult };
  }

  parsedManifest = normalizeUploadedDeployedManifest(parsedManifest);
  if (!validateMainManifestShape(parsedManifest)) {
    return {
      ok: false,
      errors: [
        tr("ppl.registerActivate.manifest.errors.invalidDeployedShape", {
          defaultValue:
            "Manifest is missing required sections. Ensure it matches the downloadable template.",
        }),
      ],
    };
  }
  return { ok: true, parsed: parsedManifest };
}

export function parseManifestJsonForAgentMode(manifestFileContent, selectedMode, tr) {
  if (!manifestFileContent || !String(manifestFileContent).trim()) {
    return {
      ok: false,
      errors: [
        tr("ppl.registerActivate.manifest.errors.noFileSelected", {
          defaultValue: "Please browse a manifest file before loading.",
        }),
      ],
    };
  }
  if (isDeployedAgentMode(selectedMode)) {
    return parseDeployedManifestUploadText(manifestFileContent, tr);
  }
  let parsedManifest = null;
  const sanitizedManifestText = stripJsonComments(manifestFileContent);
  try {
    parsedManifest = JSON.parse(sanitizedManifestText);
  } catch {
    return {
      ok: false,
      errors: [
        tr("ppl.registerActivate.manifest.errors.parseFailed", {
          defaultValue: "Unable to parse JSON manifest file.",
        }),
      ],
    };
  }
  parsedManifest = removeManifestCommentKeys(parsedManifest);
  return { ok: true, parsed: parsedManifest };
}

export function applyDeployedAgentBasicTabValidation(errors, { selectedMode, basicInfo, tr }) {
  if (!isDeployedAgentMode(selectedMode) && !isPackagedAgentMode(selectedMode)) return;
  const isPackaged = isPackagedAgentMode(selectedMode);
  if (!isPackaged) {
    if (!getDeployedCommunicationProtocol(basicInfo)) {
      errors.communicationProtocol = tr("ppl.registerActivate.basic.errors.communicationProtocolRequired", {
        defaultValue: "Please select a communication protocol.",
      });
    }
  }
  const requireMcpAgentJson = !isPackaged && isDeployedAgentMcpProtocol(basicInfo);
  const requireProtocolAuth =
    isPackaged || isDeployedAgentMcpProtocol(basicInfo) || (!isPackaged && isDeployedAgentA2aProtocol(basicInfo));
  if (!requireProtocolAuth) return;

  if (requireMcpAgentJson && basicInfo.mcpAgentJsonData == null) {
    errors.mcpAgentJson = tr("ppl.registerActivate.basic.errors.mcpJsonRequired", {
      defaultValue: "Upload a valid MCP agent JSON file.",
    });
  }
  if (!basicInfo.mcpAuthenticationType) {
    errors.mcpAuthenticationType = tr("ppl.registerActivate.basic.errors.mcpAuthenticationTypeRequired", {
      defaultValue: "Authentication type is required.",
    });
  } else if (!isPackaged && basicInfo.mcpAuthenticationType === "basic") {
    errors.mcpAuthenticationType = tr("ppl.registerActivate.basic.errors.mcpAuthenticationTypeUnsupported", {
      defaultValue: "Select a supported authentication type.",
    });
  } else if (basicInfo.mcpAuthenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.API_KEY) {
    if (!String(basicInfo.mcpBearerToken ?? "").trim()) {
      errors.mcpBearerToken = tr("ppl.registerActivate.basic.errors.mcpBearerTokenRequired", {
        defaultValue: "Bearer token is required.",
      });
    }
  } else if (basicInfo.mcpAuthenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.BEARER) {
    if (!String(basicInfo.mcpBearerToken ?? "").trim()) {
      errors.mcpBearerToken = tr("ppl.registerActivate.basic.errors.mcpBearerTokenRequired", {
        defaultValue: "Bearer token is required.",
      });
    }
  } else if (basicInfo.mcpAuthenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.JWT) {
    if (!String(basicInfo.mcpJwtToken ?? "").trim()) {
      errors.mcpJwtToken = tr("ppl.registerActivate.basic.errors.mcpJwtTokenRequired", {
        defaultValue: "JWT is required.",
      });
    }
  } else if (basicInfo.mcpAuthenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.OAUTH) {
    if (!String(basicInfo.mcpOAuthClientId ?? "").trim()) {
      errors.mcpOAuthClientId = tr("ppl.registerActivate.basic.errors.mcpOAuthClientIdRequired", {
        defaultValue: "Client ID is required.",
      });
    }
    // OAuth Token Type = User Token only shows Client ID / Client Scope / Authorize URL.
    // Service Account Token shows Client ID / Client Scope / Client Secret / Token Endpoint.
    if (resolveOAuthTokenType(basicInfo.oauthTokenType) === OAUTH_TOKEN_TYPES.USER) {
      if (!String(basicInfo.mcpOAuthAuthorizeUrl ?? "").trim()) {
        errors.mcpOAuthAuthorizeUrl = tr("ppl.registerActivate.basic.errors.mcpOAuthAuthorizeUrlRequired", {
          defaultValue: "Authorize URL is required.",
        });
      }
    } else {
      if (!String(basicInfo.mcpOAuthClientSecret ?? "").trim()) {
        errors.mcpOAuthClientSecret = tr("ppl.registerActivate.basic.errors.mcpOAuthClientSecretRequired", {
          defaultValue: "Client secret is required.",
        });
      }
      if (!String(basicInfo.mcpOAuthTokenUrl ?? "").trim()) {
        errors.mcpOAuthTokenUrl = tr("ppl.registerActivate.basic.errors.mcpOAuthTokenUrlRequired", {
          defaultValue: "Token URL is required.",
        });
      }
    }
  } else if (isPackaged && basicInfo.mcpAuthenticationType === "basic") {
    if (!String(basicInfo.mcpUsername ?? "").trim()) {
      errors.mcpUsername = tr("ppl.registerActivate.basic.errors.mcpUsernameRequired", {
        defaultValue: "Username is required.",
      });
    }
    if (!String(basicInfo.mcpPassword ?? "").trim()) {
      errors.mcpPassword = tr("ppl.registerActivate.basic.errors.mcpPasswordRequired", {
        defaultValue: "Password is required.",
      });
    }
  } else if (!isPackaged) {
    errors.mcpAuthenticationType = tr("ppl.registerActivate.basic.errors.mcpAuthenticationTypeUnsupported", {
      defaultValue: "Select a supported authentication type.",
    });
  const isPackaged = isPackagedAgentMode(selectedMode);
  const isDeployed = isDeployedAgentMode(selectedMode);
  if (!isDeployed && !isPackaged) return;

  // Packaged Agent still uses the Has UI flow; Deployed Agent is protocol-based only (Has UI removed).
  if (isPackaged) {
    if (!basicInfo.hasUI) {
      errors.hasUI = tr("ppl.registerActivate.basic.errors.hasUIRequired", { defaultValue: "Has UI is required." });
    }
    if (basicInfo.hasUI === "yes" && !basicInfo.deployedAgentEndpoint.trim()) {
      errors.deployedAgentEndpoint = tr("ppl.registerActivate.basic.errors.deployedEndpointRequired", {
        defaultValue: "Agent endpoint is required.",
      });
    }
  }

  const runProtocolValidations = isDeployed || basicInfo.hasUI === "no";
  if (runProtocolValidations) {
    if (!isPackaged) {
      if (!getDeployedCommunicationProtocol(basicInfo)) {
        errors.communicationProtocol = tr("ppl.registerActivate.basic.errors.communicationProtocolRequired", {
          defaultValue: "Please select a communication protocol.",
        });
      }
    }
    const requireMcpAgentJson = !isPackaged && isDeployedAgentMcpProtocol(basicInfo);
    const requireNoUiAuth =
      isPackaged || isDeployedAgentMcpProtocol(basicInfo) || (!isPackaged && isDeployedAgentA2aProtocol(basicInfo));
    if (requireNoUiAuth) {
      if (requireMcpAgentJson && basicInfo.mcpAgentJsonData == null) {
        errors.mcpAgentJson = tr("ppl.registerActivate.basic.errors.mcpJsonRequired", {
          defaultValue: "Upload a valid MCP agent JSON file.",
        });
      }
      if (!basicInfo.mcpAuthenticationType) {
        errors.mcpAuthenticationType = tr("ppl.registerActivate.basic.errors.mcpAuthenticationTypeRequired", {
          defaultValue: "Authentication type is required.",
        });
      } else if (!isPackaged && basicInfo.mcpAuthenticationType === "basic") {
        errors.mcpAuthenticationType = tr("ppl.registerActivate.basic.errors.mcpAuthenticationTypeUnsupported", {
          defaultValue: "Select a supported authentication type.",
        });
      } else if (basicInfo.mcpAuthenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.API_KEY) {
        if (!String(basicInfo.mcpBearerToken ?? "").trim()) {
          errors.mcpBearerToken = tr("ppl.registerActivate.basic.errors.mcpBearerTokenRequired", {
            defaultValue: "Bearer token is required.",
          });
        }
      } else if (basicInfo.mcpAuthenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.BEARER) {
        if (!String(basicInfo.mcpBearerToken ?? "").trim()) {
          errors.mcpBearerToken = tr("ppl.registerActivate.basic.errors.mcpBearerTokenRequired", {
            defaultValue: "Bearer token is required.",
          });
        }
      } else if (basicInfo.mcpAuthenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.JWT) {
        if (!String(basicInfo.mcpJwtToken ?? "").trim()) {
          errors.mcpJwtToken = tr("ppl.registerActivate.basic.errors.mcpJwtTokenRequired", {
            defaultValue: "JWT is required.",
          });
        }
      } else if (basicInfo.mcpAuthenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.OAUTH) {
        if (!String(basicInfo.mcpOAuthClientId ?? "").trim()) {
          errors.mcpOAuthClientId = tr("ppl.registerActivate.basic.errors.mcpOAuthClientIdRequired", {
            defaultValue: "Client ID is required.",
          });
        }
        if (!String(basicInfo.mcpOAuthClientSecret ?? "").trim()) {
          errors.mcpOAuthClientSecret = tr("ppl.registerActivate.basic.errors.mcpOAuthClientSecretRequired", {
            defaultValue: "Client secret is required.",
          });
        }
        if (!String(basicInfo.mcpOAuthTokenUrl ?? "").trim()) {
          errors.mcpOAuthTokenUrl = tr("ppl.registerActivate.basic.errors.mcpOAuthTokenUrlRequired", {
            defaultValue: "Token URL is required.",
          });
        }
      } else if (isPackaged && basicInfo.mcpAuthenticationType === "basic") {
        if (!String(basicInfo.mcpUsername ?? "").trim()) {
          errors.mcpUsername = tr("ppl.registerActivate.basic.errors.mcpUsernameRequired", {
            defaultValue: "Username is required.",
          });
        }
        if (!String(basicInfo.mcpPassword ?? "").trim()) {
          errors.mcpPassword = tr("ppl.registerActivate.basic.errors.mcpPasswordRequired", {
            defaultValue: "Password is required.",
          });
        }
      } else if (!isPackaged) {
        errors.mcpAuthenticationType = tr("ppl.registerActivate.basic.errors.mcpAuthenticationTypeUnsupported", {
          defaultValue: "Select a supported authentication type.",
        });
      }
    }
  }
}

export function getDeployedAgentRoiFieldErrors(roiValue, tr) {
  const errors = {};
  if (!String(roiValue.basePrice ?? "").trim()) {
    errors.basePrice = tr("ppl.registerActivate.roi.errors.deployed.basePrice", { defaultValue: "Base price is required." });
  }
  if (!String(roiValue.pricePerRun ?? "").trim()) {
    errors.pricePerRun = tr("ppl.registerActivate.roi.errors.deployed.pricePerRun", { defaultValue: "Price per run is required." });
  }
  if (!String(roiValue.timeSavedPerRun ?? "").trim()) {
    errors.timeSavedPerRun = tr("ppl.registerActivate.roi.errors.deployed.timeSavedPerRun", {
      defaultValue: "Time saved per run is required.",
    });
  }
  if (!String(roiValue.estimatedRunsPerMonth ?? "").trim()) {
    errors.estimatedRunsPerMonth = tr("ppl.registerActivate.roi.errors.deployed.estimatedRunsPerMonth", {
      defaultValue: "Estimated runs per month is required.",
    });
  }
  if (!String(roiValue.estimatedMonthlyPrice ?? "").trim()) {
    errors.estimatedMonthlyPrice = tr("ppl.registerActivate.roi.errors.deployed.estimatedMonthlyPrice", {
      defaultValue: "Estimated monthly price is required.",
    });
  }
  if (!String(roiValue.monthlyManualCost ?? "").trim()) {
    errors.monthlyManualCost = tr("ppl.registerActivate.roi.errors.deployed.monthlyManualCost", {
      defaultValue: "Monthly manual cost is required.",
    });
  }
  if (!String(roiValue.monthlyManualHours ?? "").trim()) {
    errors.monthlyManualHours = tr("ppl.registerActivate.roi.errors.deployed.monthlyManualHours", {
      defaultValue: "Monthly manual hours is required.",
    });
  }
  return errors;
}

export function computeDeployedAgentRoiEstimates(roiValue) {
  const perRunMin = deployedTimeSavedToMinutes(roiValue.timeSavedPerRun);
  const runs = deployedMoneyToNumber(roiValue.estimatedRunsPerMonth);
  const manual = deployedMoneyToNumber(roiValue.monthlyManualCost);
  const price = deployedMoneyToNumber(roiValue.estimatedMonthlyPrice);
  const costPerRunTotal = deployedMoneyToNumber(roiValue.pricePerRun) * runs;
  const hoursSavedPerMo = (perRunMin * runs) / 60;
  const estimatedNetValue = manual - price;
  const estimatedRoi = costPerRunTotal > 0 ? (estimatedNetValue / costPerRunTotal) * 100 : 0;
  return {
    estimatedTimeSaved: roundToOneDecimal(hoursSavedPerMo),
    estimatedNetValue: roundToOneDecimal(estimatedNetValue),
    estimatedRoi: roundToOneDecimal(estimatedRoi),
  };
}

/**
 * Keeps `roiEstimates` in sync with `roiValue` for deployed/packaged (same ROI model) vs other contribution modes.
 */
export function useRegisterActivateRoiEstimates(selectedMode, roiValue, setRoiEstimates) {
  useEffect(() => {
    if (usesDeployedStyleRoiEstimates(selectedMode)) {
      setRoiEstimates(computeDeployedAgentRoiEstimates(roiValue));
      return;
    }
    const toNumber = (value) => {
      const parsed = Number.parseFloat(value);
      return Number.isFinite(parsed) ? parsed : 0;
    };
    const timeSavedPerExecution = toNumber(roiValue.timeSavedPerExecution);
    const costPerExecution = toNumber(roiValue.costPerExecution);
    const executionsPerMonth = toNumber(roiValue.executionsPerMonth);
    const monthlyManualEffort = toNumber(roiValue.monthlyManualEffort);
    const monthlyManualCost = toNumber(roiValue.monthlyManualCost);
    const executionHoursPerMonth = (timeSavedPerExecution * executionsPerMonth) / 60;
    const estimatedTimeSaved = monthlyManualEffort - executionHoursPerMonth;
    const costSavedPerMonth = costPerExecution * executionsPerMonth;
    const estimatedNetValue = monthlyManualCost - costSavedPerMonth;
    const estimatedRoi = costSavedPerMonth > 0 ? (estimatedNetValue / costSavedPerMonth) * 100 : 0;
    setRoiEstimates({
      estimatedTimeSaved: roundToOneDecimal(estimatedTimeSaved),
      estimatedNetValue: roundToOneDecimal(estimatedNetValue),
      estimatedRoi: roundToOneDecimal(estimatedRoi),
    });
  }, [selectedMode, setRoiEstimates, roiValue]);
}

export function applyDeployedAgentSaveManifestPatch(manifestPayload, { baseManifest, basicInfo, roiValue }) {
  const mcpConfig = buildDeployedAgentMcpConfigurationPayload(basicInfo);
  manifestPayload.deployment = {
    ...(baseManifest.deployment || {}),
    hasUI: {
      ...(baseManifest.deployment?.hasUI || {}),
      enabled: basicInfo.hasUI === "yes",
    },
    ...(mcpConfig
      ? {
          mcp_registration: {
            is_mcp_agent: true,
            authentication_type: mcpConfig.authenticationType,
            ...(mcpConfig.authenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.API_KEY
              ? { api_key: mcpConfig.credentials.apiKey }
              : {}),
            ...(mcpConfig.authenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.BEARER
              ? { bearer_token: mcpConfig.credentials.bearerToken }
              : {}),
            ...(mcpConfig.authenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.JWT
              ? { jwt_token: mcpConfig.credentials.jwtToken }
              : {}),
            ...(mcpConfig.authenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.OAUTH
              ? {
                  oauth_client_id: mcpConfig.credentials.clientId,
                  oauth_client_secret: mcpConfig.credentials.clientSecret,
                  oauth_scope: mcpConfig.credentials.scope,
                  oauth_token_url: mcpConfig.credentials.tokenUrl,
                }
              : {}),
          },
        }
      : basicInfo.hasUI === "no" && !isDeployedAgentMcpProtocol(basicInfo)
        ? { mcp_registration: { is_mcp_agent: false } }
        : {}),
  };
  const roiKey =
    baseManifest["roi_&_value"] != null && baseManifest.roi_and_value == null ? "roi_&_value" : "roi_and_value";
  const prevRoi = baseManifest.roi_and_value || baseManifest["roi_&_value"] || {};
  const savingsTrimmed = String(roiValue.monthlySavings || "").trim();
  if (savingsTrimmed || Object.keys(prevRoi).length > 0) {
    manifestPayload[roiKey] = {
      ...prevRoi,
      value_metrics: {
        ...(prevRoi.value_metrics || {}),
        ...(savingsTrimmed ? { monthly_savings: roiValue.monthlySavings } : {}),
      },
      pricing: {
        ...(prevRoi.pricing || {}),
        pricingModel: roiValue.pricingModel,
        basePrice: roiValue.basePrice,
      },
    };
  }
}

export function runDeployedAgentSaveSuccessHandlers({
  toast,
  tr,
  payload,
  setActiveFormTab,
  clearDeployedValidatePassed,
}) {
  clearDeployedValidatePassed();
  toast({
    title: tr("ppl.registerActivate.save.deployedSuccessTitle", { defaultValue: "Contribution saved" }),
    description:
      payload?.statusMessage ||
      tr("ppl.registerActivate.save.deployedSuccessDesc", {
        defaultValue: "Deployed agent contribution has been saved.",
      }),
  });
  setActiveFormTab("technical");
}
