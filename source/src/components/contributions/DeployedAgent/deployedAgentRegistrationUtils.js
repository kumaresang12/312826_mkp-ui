import {
  getDeployedManifestEndpoints,
  getDeployedHealthReadinessPath,
  isPlaceholderManifestPath,
} from "../../../helpers/deployedManifestMap";

export const combineDeployedAgentEndpoint = (baseUrl, route) => {
  const base = String(baseUrl || "").replace(/\/+$/, "");
  const path = String(route || "").trim();
  if (!base && !path) return "";
  if (!base) return path.startsWith("/") ? path : `/${path}`;
  if (!path) return base;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
};

/**
 * Join base URL with an invocation route (shared shape with packaged flow; duplicated here so Deployed Agent UI does not depend on Packaged modules).
 */
export function joinAppUrlAndInvocationRoute(appUrlRaw, routeRaw) {
  const base = String(appUrlRaw ?? "").trim().replace(/\/+$/, "");
  let r = String(routeRaw ?? "").trim();
  if (!base) {
    if (!r) return "";
    return r.startsWith("/") ? r : `/${r.replace(/^\/+/, "")}`;
  }
  if (!r) return base;
  const path = r.startsWith("/") ? r : `/${r.replace(/^\/+/, "")}`;
  return `${base}${path}`;
}

/** Split a full agent URL from the Basic Info field into baseUrl + route for validateAgent payload. */
export const parseDeployedEditableEndpoint = (combined) => {
  const s = String(combined || "").trim();
  if (!s) return { baseUrl: "", route: "" };
  const withProto = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(withProto);
    const seg = u.pathname.replace(/\/+$/, "").split("/").filter(Boolean);
    if (seg.length === 0) return { baseUrl: u.origin.replace(/\/+$/, ""), route: "" };
    const route = seg[seg.length - 1];
    const basePath = seg.length > 1 ? `/${seg.slice(0, -1).join("/")}` : "";
    const baseUrl = `${u.origin}${basePath}`.replace(/\/+$/, "") || u.origin;
    return { baseUrl, route };
  } catch {
    return { baseUrl: s, route: "" };
  }
};

export const deployedMoneyToNumber = (value) => {
  const n = Number.parseFloat(String(value ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
};

export const deployedTimeSavedToMinutes = (value) => {
  const str = String(value ?? "").trim().toLowerCase();
  const n = Number.parseFloat(str.replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(n)) return 0;
  if (str.includes("hour")) return n * 60;
  return n;
};

export const roundToOneDecimal = (value) => {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return 0;
  return Math.round((numericValue + Number.EPSILON) * 10) / 10;
};

export const isUuidString = (value) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.trim());

export const newUuid = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

const cloneJsonDeep = (value) => {
  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return null;
  }
};

/**
 * Deep-merge preferring non-empty overlay values (empty string / null do not wipe manifest data).
 * Used for merging MCP deployment extras into the validate manifest. Kept here to avoid circular imports with helpers.
 */
function deepMergeDeployedPreferNonEmpty(base, overlay) {
  if (overlay == null) return base;
  if (base == null) return cloneJsonDeep(overlay);
  if (Array.isArray(base) || Array.isArray(overlay)) return cloneJsonDeep(overlay);
  if (typeof base !== "object" || typeof overlay !== "object") return cloneJsonDeep(overlay);
  const out = { ...base };
  for (const key of Object.keys(overlay)) {
    const ov = overlay[key];
    if (ov === undefined) continue;
    if (ov === null) continue;
    if (ov === "") continue;
    const bv = out[key];
    if (ov !== null && typeof ov === "object" && !Array.isArray(ov) && bv !== null && typeof bv === "object" && !Array.isArray(bv)) {
      out[key] = deepMergeDeployedPreferNonEmpty(bv, ov);
    } else {
      out[key] = ov;
    }
  }
  return out;
}

/**
 * Merges non-agentAsMCP keys from `mcpConfig.deployment` into `manifest.deployment` for validateAgent.
 */
export function mergeDeployedValidationManifestWithMcpConfig(manifest, mcpConfig) {
  if (!manifest || typeof manifest !== "object" || !mcpConfig?.deployment || typeof mcpConfig.deployment !== "object") {
    return manifest;
  }
  const depRest = { ...mcpConfig.deployment };
  delete depRest.agentAsMCP;
  if (!depRest || Object.keys(depRest).length === 0) return manifest;
  let out;
  try {
    out = JSON.parse(JSON.stringify(manifest));
  } catch {
    return manifest;
  }
  out.deployment = deepMergeDeployedPreferNonEmpty(
    out.deployment && typeof out.deployment === "object" ? out.deployment : {},
    depRest
  );
  return out;
}

function readServiceBaseUrlFromDep(dep) {
  if (!dep || typeof dep !== "object") return "";
  const se = dep.service_endpoint || dep.serviceEndpoint;
  if (!se || typeof se !== "object") return "";
  return String(se.base_url ?? se.baseUrl ?? "").trim();
}

function readInvocationRouteFromDep(dep) {
  if (!dep || typeof dep !== "object") return "";
  if (typeof dep.invocation_endpoint === "string") {
    return String(dep.invocation_endpoint).trim();
  }
  if (typeof dep.invocationEndpoint === "string") {
    return String(dep.invocationEndpoint).trim();
  }
  const ie = dep.invocation_endpoint || dep.invocationEndpoint;
  if (!ie || typeof ie !== "object") return "";
  return String(ie.route ?? ie.path ?? "").trim();
}

/** When Basic Info does not force hasUI, coerce string booleans on the manifest (e.g. "false" → false). */
function coerceHasUiEnabledStringBooleans(dep, basicInfo) {
  if (basicInfo?.hasUI === "yes" || basicInfo?.hasUI === "no") return;
  const hasUI = dep.hasUI && typeof dep.hasUI === "object" ? dep.hasUI : null;
  if (!hasUI) return;
  const v = hasUI.enabled;
  if (typeof v === "string") {
    const s = v.trim().toLowerCase();
    if (s === "true" || s === "1" || s === "yes") hasUI.enabled = true;
    else if (s === "false" || s === "0" || s === "no") hasUI.enabled = false;
  }
}

/** MCP client block in validate manifest; mirrors Deployed helpers without circular imports. */
function isDeployedValidateManifestMcpPath(basicInfo) {
  if (basicInfo?.hasUI !== "no") return false;
  const p = String(basicInfo?.communicationProtocol ?? "").trim().toLowerCase();
  if (p === "mcp") return true;
  if (p === "a2a") return false;
  return String(basicInfo?.isMcpAgent ?? "").trim().toLowerCase() === "yes";
}

function isDeployedValidateManifestA2aPath(basicInfo) {
  if (basicInfo?.hasUI !== "no") return false;
  const p = String(basicInfo?.communicationProtocol ?? "").trim().toLowerCase();
  return p === "a2a";
}

/**
 * When Has UI = No + A2A, hydrate `service_endpoint` / `invocation_endpoint` from `deployment.agentAsA2A.server`
 * (`base_url`, `rpc_path`) when the technical manifest omits the standard deployment endpoints.
 */
function hydrateDeployedValidateManifestDeploymentFromA2a(dep, manifestData) {
  if (!dep || typeof dep !== "object" || !manifestData || typeof manifestData !== "object") return;
  const a2a =
    manifestData.deployment?.agentAsA2A && typeof manifestData.deployment.agentAsA2A === "object"
      ? manifestData.deployment.agentAsA2A
      : null;
  const server = a2a?.server && typeof a2a.server === "object" ? a2a.server : null;
  if (!server) return;
  const bu = String(server.base_url ?? "").trim();
  const rpc = String(server.rpc_path ?? "").trim();
  if (!bu || !rpc) return;
  const se =
    dep.service_endpoint && typeof dep.service_endpoint === "object"
      ? dep.service_endpoint
      : (dep.service_endpoint = {});
  let ie;
  if (typeof dep.invocation_endpoint === "string") {
    ie = { route: String(dep.invocation_endpoint).trim() };
    dep.invocation_endpoint = ie;
  } else if (dep.invocation_endpoint && typeof dep.invocation_endpoint === "object") {
    ie = dep.invocation_endpoint;
  } else {
    ie = dep.invocation_endpoint = {};
  }
  if (!String(se.base_url || "").trim()) se.base_url = bu;
  const routeVal = rpc.startsWith("/") ? rpc : `/${rpc.replace(/^\/+/, "")}`;
  if (!String(ie.route || "").trim()) ie.route = routeVal;
}

/**
 * Split `deployment.agentAsMCP.server.url` (full URL) into service base URL + invocation route
 * for `deployment.service_endpoint.base_url` and `deployment.invocation_endpoint.route`.
 * Uses URL origin as base and pathname (incl. multi-segment) as route.
 */
export function splitMcpServerUrlForValidate(fullUrl) {
  const s = String(fullUrl ?? "").trim();
  if (!s) return { baseUrl: "", route: "" };
  const withProto = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(withProto);
    let path = u.pathname || "";
    if (path.length > 1 && path.endsWith("/")) path = path.replace(/\/+$/, "");
    const route = path && path !== "/" ? (path.startsWith("/") ? path : `/${path}`) : "";
    return { baseUrl: u.origin, route };
  } catch {
    return { baseUrl: "", route: "" };
  }
}

function isNonEmptyString(v) {
  return String(v ?? "").trim() !== "";
}

/**
 * When Has UI = No + MCP, fill manifest deployment endpoints from merged MCP config if the technical
 * manifest did not supply `service_endpoint` / `invocation_endpoint` (common when URLs live only in MCP JSON).
 */
function hydrateDeployedValidateManifestDeploymentFromMcp(dep, mcpConfig) {
  if (!dep || typeof dep !== "object" || !mcpConfig || typeof mcpConfig !== "object") return;
  const mcpDep = mcpConfig.deployment && typeof mcpConfig.deployment === "object" ? mcpConfig.deployment : null;
  if (!mcpDep) return;

  const se =
    dep.service_endpoint && typeof dep.service_endpoint === "object"
      ? dep.service_endpoint
      : (dep.service_endpoint = {});
  const ie =
    dep.invocation_endpoint && typeof dep.invocation_endpoint === "object"
      ? dep.invocation_endpoint
      : (dep.invocation_endpoint = {});

  const server = mcpDep.agentAsMCP?.server;
  const serverUrl = server && typeof server === "object" ? String(server.url ?? server.base_url ?? "").trim() : "";

  if (serverUrl && (!isNonEmptyString(se.base_url) || !isNonEmptyString(ie.route))) {
    const { baseUrl, route } = splitMcpServerUrlForValidate(serverUrl);
    if (baseUrl && !isNonEmptyString(se.base_url)) se.base_url = baseUrl;
    if (route && !isNonEmptyString(ie.route)) ie.route = route;
  }

  const extSe = mcpDep.service_endpoint;
  if (extSe && typeof extSe === "object") {
    const bu = String(extSe.base_url ?? extSe.baseUrl ?? "").trim();
    if (bu && !isNonEmptyString(se.base_url)) se.base_url = bu;
  }
  const extIe = mcpDep.invocation_endpoint;
  if (extIe && typeof extIe === "object") {
    const r = String(extIe.route ?? extIe.path ?? "").trim();
    if (r && !isNonEmptyString(ie.route)) ie.route = r.startsWith("/") ? r : `/${r}`;
  }
}

/**
 * Full contribution manifest for validateAgent (deployed flow only).
 * Matches backend shape: assetType, contributionType "Deployed", flat agent fields + deployment (snake_case).
 *
 * @param {object} [options]
 * @param {object} [options.mcpConfig] — merged MCP template + upload; used to hydrate deployment URLs when Has UI = No + MCP.
 */
export const buildDeployedValidateAgentManifest = (manifestData, basicInfo, options = {}) => {
  if (!manifestData || typeof manifestData !== "object") {
    return { manifest: null, missing: ["manifest"] };
  }
  const root = cloneJsonDeep(manifestData);
  if (!root || typeof root !== "object") {
    return { manifest: null, missing: ["manifest"] };
  }
  root.assetType = String(root.assetType || "Agent").trim() || "Agent";
  root.contributionType = "Deployed";

  const nameFromForm = String(basicInfo?.name || "").trim();
  if (nameFromForm) root.stepName = nameFromForm;
  const descFromForm = String(basicInfo?.description || "").trim();
  if (descFromForm) root.description = descFromForm;
  const verFromForm = String(basicInfo?.version || "").trim();
  if (verFromForm) root.version = verFromForm;
  if (Array.isArray(basicInfo?.capabilities) && basicInfo.capabilities.length > 0) {
    const caps = basicInfo.capabilities.map((c) => String(c).trim()).filter(Boolean);
    if (caps.length) root.capabilities = caps;
  }

  const dep =
    root.deployment && typeof root.deployment === "object"
      ? root.deployment
      : (root.deployment = {});

  const se =
    dep.service_endpoint && typeof dep.service_endpoint === "object"
      ? dep.service_endpoint
      : (dep.service_endpoint = {});
  if (!se.base_url && dep.serviceEndpoint && typeof dep.serviceEndpoint === "object") {
    const c = dep.serviceEndpoint;
    se.base_url = String(c.base_url ?? c.baseUrl ?? "").trim() || se.base_url;
  }

  let ie;
  if (typeof dep.invocation_endpoint === "string") {
    ie = { route: String(dep.invocation_endpoint).trim() };
    dep.invocation_endpoint = ie;
  } else if (dep.invocation_endpoint && typeof dep.invocation_endpoint === "object") {
    ie = dep.invocation_endpoint;
  } else {
    ie = dep.invocation_endpoint = {};
  }
  if (typeof dep.invocationEndpoint === "string" && !String(ie.route || "").trim()) {
    ie.route = String(dep.invocationEndpoint).trim();
  } else if (!String(ie.route || "").trim() && dep.invocationEndpoint && typeof dep.invocationEndpoint === "object") {
    ie.route = String(dep.invocationEndpoint.route ?? dep.invocationEndpoint.path ?? "").trim() || ie.route;
  }

  const combinedOverride =
    basicInfo?.hasUI === "yes" ? String(basicInfo?.deployedAgentEndpoint ?? "").trim() : "";
  if (combinedOverride) {
    const parsed = parseDeployedEditableEndpoint(combinedOverride);
    if (parsed.baseUrl) se.base_url = parsed.baseUrl;
    if (parsed.route) ie.route = parsed.route;
  } else {
    const ep = getDeployedManifestEndpoints(root);
    if (ep.baseUrl && !String(se.base_url || "").trim()) se.base_url = ep.baseUrl;
    const r = String(ep.route || "").trim();
    if (r && !String(ie.route || "").trim()) ie.route = r;
  }

  if (options.mcpConfig && isDeployedValidateManifestMcpPath(basicInfo)) {
    hydrateDeployedValidateManifestDeploymentFromMcp(dep, options.mcpConfig);
  }

  /** Final manifest for validateAgent: merged MCP deployment extras before required-field checks (Has UI = No + MCP only). */
  let working = root;
  if (options.mcpConfig && isDeployedValidateManifestMcpPath(basicInfo)) {
    const merged = mergeDeployedValidationManifestWithMcpConfig(root, options.mcpConfig);
    if (merged && typeof merged === "object") {
      working = merged;
    }
  }

  const depFinal =
    working.deployment && typeof working.deployment === "object"
      ? working.deployment
      : (working.deployment = {});
  const seFinal =
    depFinal.service_endpoint && typeof depFinal.service_endpoint === "object"
      ? depFinal.service_endpoint
      : (depFinal.service_endpoint = {});
  if (!String(seFinal.base_url || "").trim() && depFinal.serviceEndpoint && typeof depFinal.serviceEndpoint === "object") {
    const c = depFinal.serviceEndpoint;
    seFinal.base_url = String(c.base_url ?? c.baseUrl ?? "").trim() || seFinal.base_url;
  }
  let ieFinal;
  if (typeof depFinal.invocation_endpoint === "string") {
    ieFinal = { route: String(depFinal.invocation_endpoint).trim() };
    depFinal.invocation_endpoint = ieFinal;
  } else if (depFinal.invocation_endpoint && typeof depFinal.invocation_endpoint === "object") {
    ieFinal = depFinal.invocation_endpoint;
  } else {
    ieFinal = depFinal.invocation_endpoint = {};
  }
  if (typeof depFinal.invocationEndpoint === "string" && !String(ieFinal.route || "").trim()) {
    ieFinal.route = String(depFinal.invocationEndpoint).trim();
  } else if (
    !String(ieFinal.route || "").trim() &&
    depFinal.invocationEndpoint &&
    typeof depFinal.invocationEndpoint === "object"
  ) {
    ieFinal.route =
      String(depFinal.invocationEndpoint.route ?? depFinal.invocationEndpoint.path ?? "").trim() || ieFinal.route;
  }

  const combinedOverrideFinal =
    basicInfo?.hasUI === "yes" ? String(basicInfo?.deployedAgentEndpoint ?? "").trim() : "";
  if (combinedOverrideFinal) {
    const parsed = parseDeployedEditableEndpoint(combinedOverrideFinal);
    if (parsed.baseUrl) seFinal.base_url = parsed.baseUrl;
    if (parsed.route) ieFinal.route = parsed.route;
  } else {
    const ep = getDeployedManifestEndpoints(working);
    if (ep.baseUrl && !String(seFinal.base_url || "").trim()) seFinal.base_url = ep.baseUrl;
    const r = String(ep.route || "").trim();
    if (r && !String(ieFinal.route || "").trim()) ieFinal.route = r;
  }

  if (options.mcpConfig && isDeployedValidateManifestMcpPath(basicInfo)) {
    hydrateDeployedValidateManifestDeploymentFromMcp(depFinal, options.mcpConfig);
  }

  if (isDeployedValidateManifestA2aPath(basicInfo)) {
    hydrateDeployedValidateManifestDeploymentFromA2a(depFinal, manifestData);
  }

  const baseUrlEff = readServiceBaseUrlFromDep(depFinal) || String(seFinal.base_url || "").trim();
  const routeEff = readInvocationRouteFromDep(depFinal) || String(ieFinal.route || "").trim();

  const health = depFinal.health && typeof depFinal.health === "object" ? depFinal.health : (depFinal.health = {});
  const readiness =
    health.readiness && typeof health.readiness === "object"
      ? health.readiness
      : (health.readiness = {});
  const pathRaw = String(readiness.path ?? "").trim();
  let effectiveReadinessPath =
    pathRaw && !isPlaceholderManifestPath(pathRaw) ? pathRaw : getDeployedHealthReadinessPath(working);
  /** Default readiness when manifest only has placeholders (e.g. "Readiness path") but service URL is known. */
  if (!effectiveReadinessPath && baseUrlEff) {
    effectiveReadinessPath = "/health";
  }
  if (effectiveReadinessPath) {
    readiness.path = effectiveReadinessPath;
  }

  const hasUI = depFinal.hasUI && typeof depFinal.hasUI === "object" ? depFinal.hasUI : (depFinal.hasUI = {});
  if (basicInfo?.hasUI === "yes") {
    hasUI.enabled = "True";
  } else if (basicInfo?.hasUI === "no") {
    hasUI.enabled = false;
  } else {
    coerceHasUiEnabledStringBooleans(depFinal, basicInfo);
  }

  if (isDeployedValidateManifestMcpPath(basicInfo)) {
    const authType = String(basicInfo.mcpAuthenticationType || "").trim();
    if (authType) {
      const mcpClient =
        depFinal.mcp_client_config && typeof depFinal.mcp_client_config === "object"
          ? depFinal.mcp_client_config
          : (depFinal.mcp_client_config = {});
      mcpClient.authentication_type = authType;
      delete mcpClient.authorization_type;
      delete mcpClient.bearer_token;
      delete mcpClient.api_key;
      delete mcpClient.jwt_token;
      delete mcpClient.username;
      delete mcpClient.password;
      delete mcpClient.oauth_client_id;
      delete mcpClient.oauth_client_secret;
      delete mcpClient.oauth_scope;
      delete mcpClient.oauth_authorization_url;
      delete mcpClient.oauth_token_url;
      if (authType === "api_key") {
        mcpClient.api_key = String(basicInfo.mcpBearerToken ?? "").trim();
      } else if (authType === "bearer") {
        mcpClient.bearer_token = String(basicInfo.mcpBearerToken ?? "").trim();
      } else if (authType === "jwt") {
        mcpClient.jwt_token = String(basicInfo.mcpJwtToken ?? "").trim();
      } else if (authType === "oauth") {
        mcpClient.oauth_client_id = String(basicInfo.mcpOAuthClientId ?? "").trim();
        mcpClient.oauth_client_secret = String(basicInfo.mcpOAuthClientSecret ?? "").trim();
        mcpClient.oauth_scope = String(basicInfo.mcpOAuthScope ?? "").trim();
        mcpClient.oauth_token_url = String(basicInfo.mcpOAuthTokenUrl ?? "").trim();
      }
    }
  }

  const stepName = String(working.stepName || "").trim();
  const missing = [];
  if (!stepName) missing.push("stepName");
  if (!baseUrlEff) missing.push("deployment.service_endpoint.base_url");
  if (!routeEff) missing.push("deployment.invocation_endpoint.route");
  if (!String(readiness.path || "").trim()) missing.push("deployment.health.readiness.path");

  return { manifest: working, missing };
};

export const deployedValidateAsStringList = (arr) => {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((item) => {
      if (item == null) return "";
      if (typeof item === "string") return item;
      if (typeof item === "object") return item.message || item.msg || JSON.stringify(item);
      return String(item);
    })
    .filter(Boolean);
};

export const formatDeployedChatResponseSnippet = (chatResponse) => {
  if (chatResponse == null) return "";
  if (typeof chatResponse === "string") return chatResponse;
  if (typeof chatResponse === "object" && chatResponse.response != null) {
    return String(chatResponse.response);
  }
  try {
    return JSON.stringify(chatResponse, null, 2);
  } catch {
    return String(chatResponse);
  }
};
