import {
  getDeployedManifestEndpoints,
  getDeployedHealthReadinessPath,
  isPlaceholderManifestPath,
} from "../../../helpers/deployedManifestMap";

/**
 * Parses Basic Info port for Packaged Agent. Empty input clears (null). Valid range 1–65535.
 * @returns {{ ok: true, port: number | null } | { ok: false }}
 */
export function tryParsePackagedPortInput(value) {
  const s = String(value ?? "").trim();
  if (s === "") return { ok: true, port: null };
  if (!/^\d{1,5}$/.test(s)) return { ok: false };
  const n = Number.parseInt(s, 10);
  if (!Number.isFinite(n) || n < 1 || n > 65535) return { ok: false };
  return { ok: true, port: n };
}

/**
 * Writes `deployment.service_endpoint.port` from Basic Info, or removes it when port is cleared.
 * Does not change `dep` when input is invalid (validate before merge).
 */
/** Reads `deployment.service_endpoint.port` (snake or camel) as a display string, or "". */
export function getPackagedManifestServicePort(manifestData) {
  if (!manifestData || typeof manifestData !== "object") return "";
  const dep = manifestData.deployment && typeof manifestData.deployment === "object" ? manifestData.deployment : {};
  const se = dep.service_endpoint || dep.serviceEndpoint;
  if (!se || typeof se !== "object" || Array.isArray(se)) return "";
  const p = se.port;
  if (p == null || p === "") return "";
  const n = typeof p === "number" ? p : Number.parseInt(String(p).trim(), 10);
  if (!Number.isFinite(n) || n < 1 || n > 65535) return "";
  return String(n);
}

export function applyPackagedDeploymentServiceEndpointPort(dep, basicInfoPortRaw) {
  if (!dep || typeof dep !== "object" || Array.isArray(dep)) return;
  const parsed = tryParsePackagedPortInput(basicInfoPortRaw);
  if (!parsed.ok) return;
  if (!dep.service_endpoint || typeof dep.service_endpoint !== "object" || Array.isArray(dep.service_endpoint)) {
    dep.service_endpoint = {};
  }
  const se = dep.service_endpoint;
  if (parsed.port != null) {
    se.port = parsed.port;
  } else {
    delete se.port;
  }
  if (dep.serviceEndpoint && typeof dep.serviceEndpoint === "object" && !Array.isArray(dep.serviceEndpoint)) {
    if (parsed.port != null) dep.serviceEndpoint.port = parsed.port;
    else delete dep.serviceEndpoint.port;
  }
}

/** Reads `deployment.invocation_endpoint.route` (snake or camel). */
export function getPackagedManifestInvocationRoute(manifestData) {
  if (!manifestData || typeof manifestData !== "object") return "";
  const dep = manifestData.deployment && typeof manifestData.deployment === "object" ? manifestData.deployment : {};
  const ie = dep.invocation_endpoint || dep.invocationEndpoint;
  if (!ie || typeof ie !== "object") return "";
  return String(ie.route ?? ie.path ?? "").trim();
}

export const combineDeployedAgentEndpoint = (baseUrl, route) => {
  const base = String(baseUrl || "").replace(/\/+$/, "");
  const path = String(route || "").trim();
  if (!base && !path) return "";
  if (!base) return path.startsWith("/") ? path : `/${path}`;
  if (!path) return base;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
};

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

export function formatAppUrlPrefixDisplay(appUrlRaw) {
  const s = String(appUrlRaw ?? "").trim();
  if (!s) return "";
  return s.replace(/\/+$/, "") + "/";
}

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
 * Full contribution manifest for validateAgent (Packaged flow uses same backend shape as deployed validation).
 */
export const buildPackagedValidateAgentManifest = (manifestData, basicInfo) => {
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

  const portRes = tryParsePackagedPortInput(basicInfo?.port);
  if (portRes.ok) {
    if (portRes.port != null) {
      se.port = portRes.port;
      if (dep.serviceEndpoint && typeof dep.serviceEndpoint === "object") dep.serviceEndpoint.port = portRes.port;
    } else {
      delete se.port;
      if (dep.serviceEndpoint && typeof dep.serviceEndpoint === "object") delete dep.serviceEndpoint.port;
    }
  }

  const ie =
    dep.invocation_endpoint && typeof dep.invocation_endpoint === "object"
      ? dep.invocation_endpoint
      : (dep.invocation_endpoint = {});
  if (!ie.route && dep.invocationEndpoint && typeof dep.invocationEndpoint === "object") {
    ie.route = String(dep.invocationEndpoint.route ?? dep.invocationEndpoint.path ?? "").trim() || ie.route;
  }

  const combinedOverride =
    basicInfo?.hasUI === "yes" ? String(basicInfo?.deployedAgentEndpoint ?? "").trim() : "";
  if (combinedOverride) {
    const parsed = parseDeployedEditableEndpoint(combinedOverride);
    if (parsed.baseUrl) se.base_url = parsed.baseUrl;
    if (parsed.route) ie.route = parsed.route;
  } else {
    const ep = getDeployedManifestEndpoints(manifestData);
    if (ep.baseUrl && !String(se.base_url || "").trim()) se.base_url = ep.baseUrl;
    const r = String(ep.route || "").trim();
    if (r && !String(ie.route || "").trim()) ie.route = r;
  }

  const health = dep.health && typeof dep.health === "object" ? dep.health : (dep.health = {});
  const readiness =
    health.readiness && typeof health.readiness === "object"
      ? health.readiness
      : (health.readiness = {});
  const pathRaw = String(readiness.path ?? "").trim();
  let effectiveReadinessPath =
    pathRaw && !isPlaceholderManifestPath(pathRaw) ? pathRaw : getDeployedHealthReadinessPath(root);
  const baseUrlEff = String(se.base_url || "").trim();
  const routeEff = String(ie.route || "").trim();
  if (!effectiveReadinessPath && baseUrlEff && routeEff) {
    effectiveReadinessPath = "/health";
  }
  if (effectiveReadinessPath) {
    readiness.path = effectiveReadinessPath;
  }

  const hasUI = dep.hasUI && typeof dep.hasUI === "object" ? dep.hasUI : (dep.hasUI = {});
  if (basicInfo?.hasUI === "yes") {
    hasUI.enabled = "True";
  } else if (basicInfo?.hasUI === "no") {
    hasUI.enabled = false;
  }

  if (basicInfo?.hasUI === "no" && basicInfo?.isMcpAgent === "yes") {
    const authType = String(basicInfo.mcpAuthenticationType || "").trim();
    if (authType) {
      const mcpClient =
        dep.mcp_client_config && typeof dep.mcp_client_config === "object"
          ? dep.mcp_client_config
          : (dep.mcp_client_config = {});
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
      } else if (authType === "basic") {
        mcpClient.username = String(basicInfo.mcpUsername ?? "").trim();
        mcpClient.password = String(basicInfo.mcpPassword ?? "").trim();
      }
    }
  }

  const stepName = String(root.stepName || "").trim();
  const missing = [];
  if (!stepName) missing.push("stepName");
  if (!baseUrlEff) missing.push("deployment.service_endpoint.base_url");
  if (!routeEff) missing.push("deployment.invocation_endpoint.route");
  if (!String(readiness.path || "").trim()) missing.push("deployment.health.readiness.path");

  return { manifest: root, missing };
};
