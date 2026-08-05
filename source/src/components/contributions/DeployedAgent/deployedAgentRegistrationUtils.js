import {
  getDeployedHealthReadinessPath,
  getDeployedManifestEndpoints,
  isPlaceholderManifestPath,
} from "../../../helpers/deployedManifestMap";
import { audienceUiSelectionToApi } from "../agentAudienceTypes";

/**
 * Simple string helper.
 */
const str = (value) => String(value ?? "").trim();

/**
 * Ensure a route starts with "/".
 */
const normalizeRoute = (value) => {
  const s = str(value).replace(/^\/+/, "");
  return s ? `/${s}` : "";
};

/**
 * Convert common string/boolean values to "true" / "false" strings.
 * API examples show enabled as string.
 */
const normalizeBooleanString = (value, fallback = "false") => {
  if (typeof value === "boolean") return value ? "true" : "false";
  const s = str(value).toLowerCase();
  if (["true", "1", "yes"].includes(s)) return "true";
  if (["false", "0", "no"].includes(s)) return "false";
  return fallback;
};

/**
 * Safe deep clone for plain JSON data.
 */
const cloneJson = (value) => {
  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return null;
  }
};

/**
 * Combine base URL and route safely.
 */
export const combineDeployedAgentEndpoint = (baseUrl, route) => {
  const base = str(baseUrl).replace(/\/+$/, "");
  const path = normalizeRoute(route);
  if (!base && !path) return "";
  if (!base) return path;
  if (!path) return base;
  return `${base}${path}`;
};

/**
 * Join app URL and invocation route.
 */
export function joinAppUrlAndInvocationRoute(appUrlRaw, routeRaw) {
  return combineDeployedAgentEndpoint(appUrlRaw, routeRaw);
}

/**
 * Parse a combined URL into { baseUrl, route }.
 *
 * Example:
 * https://synops-dev.api.accenture.com/o2c-a2a
 * =>
 * { baseUrl: "https://synops-dev.api.accenture.com", route: "/o2c-a2a" }
 */
export const parseDeployedEditableEndpoint = (combined) => {
  const s = str(combined);
  if (!s) return { baseUrl: "", route: "" };

  const withProto = /^https?:\/\//i.test(s) ? s : `https://${s}`;

  try {
    const u = new URL(withProto);
    const pathname = str(u.pathname).replace(/\/+$/, "");
    return {
      baseUrl: u.origin.replace(/\/+$/, ""),
      route: pathname && pathname !== "/" ? normalizeRoute(pathname) : "",
    };
  } catch {
    return { baseUrl: s, route: "" };
  }
};

/**
 * If a manifest base_url wrongly contains the route,
 * split it into API-friendly shape:
 *
 * base_url: "https://host/app"
 * route: "/invoke"
 *
 * becomes
 *
 * base_url: "https://host"
 * route: "/invoke"  (if route already exists, keep it)
 *
 * or if route is empty:
 * route: "/app"
 */
function splitServiceBaseUrlAndRoute(baseUrlRaw, routeRaw) {
  const baseUrl = str(baseUrlRaw);
  const route = normalizeRoute(routeRaw);

  if (!baseUrl) {
    return { baseUrl: "", route };
  }

  const withProto = /^https?:\/\//i.test(baseUrl) ? baseUrl : `https://${baseUrl}`;

  try {
    const u = new URL(withProto);
    const pathFromBase = str(u.pathname).replace(/\/+$/, "");
    return {
      baseUrl: u.origin.replace(/\/+$/, ""),
      route: route || (pathFromBase && pathFromBase !== "/" ? normalizeRoute(pathFromBase) : ""),
    };
  } catch {
    return {
      baseUrl: baseUrl.replace(/\/+$/, ""),
      route,
    };
  }
}

/**
 * Read deployment.service_endpoint.base_url from manifest.
 */
function getManifestServiceBaseUrl(manifest) {
  return str(
    manifest?.deployment?.service_endpoint?.base_url ??
      manifest?.deployment?.service_endpoint?.baseUrl ??
      manifest?.deployment?.serviceEndpoint?.base_url ??
      manifest?.deployment?.serviceEndpoint?.baseUrl
  );
}

/**
 * Read deployment.invocation_endpoint.route from manifest (never pass a raw object into normalizeRoute).
 */
function getManifestInvocationRoute(manifest) {
  const d = manifest?.deployment;
  if (!d || typeof d !== "object" || Array.isArray(d)) return "";

  const pickFromIe = (ie) => {
    if (typeof ie === "string") return str(ie);
    if (!ie || typeof ie !== "object" || Array.isArray(ie)) return "";
    return str(
      ie.route ??
        ie.Route ??
        ie.path ??
        ie.Path ??
        ie.execution_route ??
        ie.executionRoute ??
        ie.uri ??
        ""
    );
  };

  const direct = pickFromIe(d.invocation_endpoint) || pickFromIe(d.invocationEndpoint);
  return normalizeRoute(direct);
}

/**
 * Public helper retained from your original file.
 * Only uses uploaded manifest's deployment.invocation_endpoint.
 */
export function getDeployedUploadedMainManifestInvocationRoute(manifestData) {
  return getManifestInvocationRoute(manifestData);
}

/**
 * Placeholder-safe readiness path.
 */
function getNormalizedReadinessPath(manifestData) {
  const explicit = str(manifestData?.deployment?.health?.readiness?.path);
  if (explicit && !isPlaceholderManifestPath(explicit)) {
    return normalizeRoute(explicit);
  }

  const derived = str(getDeployedHealthReadinessPath(manifestData));
  if (derived && !isPlaceholderManifestPath(derived)) {
    return normalizeRoute(derived);
  }

  return "/health";
}

/**
 * Basic shape detector.
 */
function isDeployedValidateManifestMcpPath(basicInfo) {
  if (str(basicInfo?.hasUI).toLowerCase() !== "no") return false;
  const protocol = str(basicInfo?.communicationProtocol).toLowerCase();
  if (protocol === "mcp") return true;
  if (protocol === "a2a") return false;
  return str(basicInfo?.isMcpAgent).toLowerCase() === "yes";
}

function isDeployedValidateManifestA2aPath(basicInfo) {
  if (str(basicInfo?.hasUI).toLowerCase() !== "no") return false;
  return str(basicInfo?.communicationProtocol).toLowerCase() === "a2a";
}

/**
 * Parse MCP server URL into baseUrl + route.
 */
export function splitMcpServerUrlForValidate(fullUrl) {
  const s = str(fullUrl);
  if (!s) return { baseUrl: "", route: "" };

  const withProto = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(withProto);
    const path = str(u.pathname).replace(/\/+$/, "");
    return {
      baseUrl: u.origin.replace(/\/+$/, ""),
      route: path && path !== "/" ? normalizeRoute(path) : "",
    };
  } catch {
    return { baseUrl: "", route: "" };
  }
}

/**
 * Keep this helper from your original file.
 */
export const deployedMoneyToNumber = (value) => {
  const n = Number.parseFloat(String(value ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
};

export const deployedTimeSavedToMinutes = (value) => {
  const s = str(value).toLowerCase();
  const n = Number.parseFloat(s.replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(n)) return 0;
  return s.includes("hour") ? n * 60 : n;
};

export const roundToOneDecimal = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.round((n + Number.EPSILON) * 10) / 10;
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

/**
 * Deep merge where null/empty-string do not erase existing values.
 */
function deepMergePreferNonEmpty(base, overlay) {
  if (overlay == null) return cloneJson(base);
  if (base == null) return cloneJson(overlay);

  if (Array.isArray(base) || Array.isArray(overlay)) {
    return cloneJson(overlay);
  }

  if (typeof base !== "object" || typeof overlay !== "object") {
    return cloneJson(overlay);
  }

  const out = { ...base };

  for (const key of Object.keys(overlay)) {
    const ov = overlay[key];
    const bv = out[key];

    if (ov === undefined || ov === null || ov === "") continue;

    if (
      typeof ov === "object" &&
      !Array.isArray(ov) &&
      typeof bv === "object" &&
      bv !== null &&
      !Array.isArray(bv)
    ) {
      out[key] = deepMergePreferNonEmpty(bv, ov);
    } else {
      out[key] = cloneJson(ov);
    }
  }

  return out;
}

/**
 * Merge MCP deployment extras into manifest.deployment.
 */
export function mergeDeployedValidationManifestWithMcpConfig(manifest, mcpConfig) {
  if (!manifest || typeof manifest !== "object") return manifest;
  if (!mcpConfig?.deployment || typeof mcpConfig.deployment !== "object") return manifest;

  const depRest = { ...mcpConfig.deployment };
  delete depRest.agentAsMCP;

  if (Object.keys(depRest).length === 0) return manifest;

  const out = cloneJson(manifest);
  if (!out) return manifest;

  out.deployment = deepMergePreferNonEmpty(
    out.deployment && typeof out.deployment === "object" ? out.deployment : {},
    depRest
  );

  return out;
}

function deployedCapabilitiesSignature(list) {
  if (!Array.isArray(list)) return "";
  return JSON.stringify(
    [...list].map((c) => str(c)).filter(Boolean).sort((a, b) => a.localeCompare(b))
  );
}

function getCapabilitiesFromManifestLike(manifest) {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) return [];
  const root = Array.isArray(manifest.capabilities)
    ? manifest.capabilities.map((c) => str(c)).filter(Boolean)
    : [];
  if (root.length) return root;
  const bi = manifest.basic_info;
  if (bi && typeof bi === "object" && !Array.isArray(bi) && Array.isArray(bi.capabilities)) {
    return bi.capabilities.map((c) => str(c)).filter(Boolean);
  }
  return [];
}

function applyDeployedMcpClientConfigToManifest(manifest, basicInfo) {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) return;
  if (!isDeployedValidateManifestMcpPath(basicInfo)) return;
  const authType = str(basicInfo?.mcpAuthenticationType);
  if (!authType) return;
  const dep =
    manifest.deployment && typeof manifest.deployment === "object" && !Array.isArray(manifest.deployment)
      ? { ...manifest.deployment }
      : {};
  const mcp_client_config = {
    authentication_type: authType,
  };
  if (authType === "api_key") {
    mcp_client_config.api_key = str(basicInfo?.mcpBearerToken);
  } else if (authType === "bearer") {
    mcp_client_config.bearer_token = str(basicInfo?.mcpBearerToken);
  } else if (authType === "jwt") {
    mcp_client_config.jwt_token = str(basicInfo?.mcpJwtToken);
  } else if (authType === "oauth") {
    mcp_client_config.oauth_client_id = str(basicInfo?.mcpOAuthClientId);
    mcp_client_config.oauth_client_secret = str(basicInfo?.mcpOAuthClientSecret);
    mcp_client_config.oauth_scope = str(basicInfo?.mcpOAuthClientScope ?? basicInfo?.mcpOAuthScope);
    mcp_client_config.oauth_token_url = str(basicInfo?.mcpOAuthTokenUrl);
  }
  manifest.deployment = {
    ...dep,
    mcp_client_config,
  };
}

/**
 * Clone the uploaded manifest and apply only values edited in Basic Info / validation UI.
 * Does not rebuild deployment URLs, normalize routes, or merge endpoint overrides via URL parsing.
 *
 * @param {object} baseManifest — uploaded / resolved manifest (source of truth)
 * @param {object} basicInfo
 * @param {{ validationForm?: object, includeMcpClientConfig?: boolean, preserveEndpointFields?: boolean }} [options]
 * @returns {object|null}
 */
export function buildDeployedManifestWithUiEdits(baseManifest, basicInfo = {}, options = {}) {
  if (!baseManifest || typeof baseManifest !== "object" || Array.isArray(baseManifest)) return null;
  const out = cloneJson(baseManifest);
  if (!out || typeof out !== "object") return null;

  const biName = str(basicInfo?.name);
  const biDesc = str(basicInfo?.description);
  const biVer = str(basicInfo?.version);
  const bi = out.basic_info && typeof out.basic_info === "object" && !Array.isArray(out.basic_info) ? out.basic_info : null;
  const baseStep = str(out.stepName ?? bi?.name ?? "");
  const baseDesc = str(out.description ?? bi?.description ?? "");
  const baseVer = str(out.version ?? bi?.version ?? "");

  if (biName !== baseStep) {
    out.stepName = biName;
    if (bi) {
      out.basic_info = { ...out.basic_info, name: biName };
    }
  }
  if (str(basicInfo?.description) !== baseDesc) {
    const nextDesc = str(basicInfo?.description);
    out.description = nextDesc;
    if (bi) {
      out.basic_info = { ...out.basic_info, description: nextDesc };
    }
  }
  if (biVer !== baseVer) {
    const nextVer = biVer || str(basicInfo?.version);
    out.version = nextVer;
    if (bi) {
      out.basic_info = { ...out.basic_info, version: nextVer };
    }
  }

  const biCaps =
    Array.isArray(basicInfo?.capabilities) && basicInfo.capabilities.length > 0
      ? basicInfo.capabilities.map((c) => str(c)).filter(Boolean)
      : [];
  const baseCapsSig = deployedCapabilitiesSignature(getCapabilitiesFromManifestLike(out));
  const biCapsSig = deployedCapabilitiesSignature(biCaps);
  if (biCaps.length > 0 && biCapsSig !== baseCapsSig) {
    out.capabilities = [...biCaps];
    if (out.basic_info && typeof out.basic_info === "object" && !Array.isArray(out.basic_info)) {
      out.basic_info = { ...out.basic_info, capabilities: [...biCaps] };
    }
  }

  const hasSel = str(basicInfo?.hasUI).toLowerCase();
  if (hasSel === "yes" || hasSel === "no") {
    const dep =
      out.deployment && typeof out.deployment === "object" && !Array.isArray(out.deployment)
        ? { ...out.deployment }
        : {};
    const prevHas = dep.hasUI && typeof dep.hasUI === "object" && !Array.isArray(dep.hasUI) ? { ...dep.hasUI } : {};
    dep.hasUI = {
      ...prevHas,
      enabled: hasSel === "yes",
    };
    out.deployment = dep;
  }

  if (hasSel === "yes" && !options.preserveEndpointFields) {
    const uiEp = str(basicInfo?.deployedAgentEndpoint);
    const epUploaded = getDeployedManifestEndpoints(baseManifest);
    const combinedFromUploaded = str(combineDeployedAgentEndpoint(epUploaded.baseUrl, epUploaded.route));
    if (uiEp && uiEp !== combinedFromUploaded) {
      const dep =
        out.deployment && typeof out.deployment === "object" && !Array.isArray(out.deployment)
          ? { ...out.deployment }
          : {};
      const se =
        dep.service_endpoint && typeof dep.service_endpoint === "object" && !Array.isArray(dep.service_endpoint)
          ? { ...dep.service_endpoint }
          : {};
      const ie =
        dep.invocation_endpoint && typeof dep.invocation_endpoint === "object" && !Array.isArray(dep.invocation_endpoint)
          ? { ...dep.invocation_endpoint }
          : {};
      se.base_url = uiEp;
      se.baseUrl = uiEp;
      ie.route = "";
      if (Object.prototype.hasOwnProperty.call(ie, "path")) ie.path = "";
      dep.service_endpoint = se;
      dep.invocation_endpoint = ie;
      out.deployment = dep;
    }
  }

  const vf = options.validationForm;
  if (vf && Array.isArray(vf.audience) && vf.audience.length > 0) {
    const apiAud = audienceUiSelectionToApi(vf.audience);
    if (apiAud.length) {
      out.validations =
        out.validations && typeof out.validations === "object" && !Array.isArray(out.validations)
          ? { ...out.validations, audience: apiAud }
          : { audience: apiAud };
    }
  }

  if (options.includeMcpClientConfig) {
    applyDeployedMcpClientConfigToManifest(out, basicInfo);
  }

  return out;
}

function hasNonEmptyUiValue(value) {
  if (value == null) return false;
  if (typeof value === "string") return value !== "";
  return String(value) !== "";
}

function applyUiValueIfPresent(targetObj, targetKey, sourceObj, sourceKey) {
  if (!targetObj || typeof targetObj !== "object") return;
  if (!sourceObj || typeof sourceObj !== "object") return;
  if (!Object.prototype.hasOwnProperty.call(sourceObj, sourceKey)) return;
  const nextValue = sourceObj[sourceKey];
  if (!hasNonEmptyUiValue(nextValue)) return;
  targetObj[targetKey] = nextValue;
}

/**
 * Build final manifest for deployed object-store submission by preserving uploaded values
 * and applying only explicit non-empty ROI/validation updates from UI.
 */
export function mergeDeployedRoiValidationForObjectStore(baseManifest, roiValue = {}, validationForm = {}) {
  if (!baseManifest || typeof baseManifest !== "object" || Array.isArray(baseManifest)) return null;
  const out = cloneJson(baseManifest);
  if (!out || typeof out !== "object") return null;

  const hasBusinessUpdates =
    hasNonEmptyUiValue(roiValue?.expectedBusinessOutcome) || hasNonEmptyUiValue(roiValue?.problemBeingSolved);
  const hasPricingUpdates =
    hasNonEmptyUiValue(roiValue?.pricePerRun) ||
    hasNonEmptyUiValue(roiValue?.timeSavedPerRun) ||
    hasNonEmptyUiValue(roiValue?.estimatedRunsPerMonth) ||
    hasNonEmptyUiValue(roiValue?.estimatedMonthlyPrice);
  const hasBaselineUpdates =
    hasNonEmptyUiValue(roiValue?.monthlyManualCost) || hasNonEmptyUiValue(roiValue?.monthlyManualHours);
  const hasRoiUpdates = hasNonEmptyUiValue(roiValue?.monthlySavings);
  const needsRoiRoot = hasBusinessUpdates || hasPricingUpdates || hasBaselineUpdates || hasRoiUpdates;

  if (needsRoiRoot || (out.roiAndValue && typeof out.roiAndValue === "object" && !Array.isArray(out.roiAndValue))) {
    if (!out.roiAndValue || typeof out.roiAndValue !== "object" || Array.isArray(out.roiAndValue)) out.roiAndValue = {};
    const rv = out.roiAndValue;

    if (hasBusinessUpdates || (rv.businessOutcomes && typeof rv.businessOutcomes === "object" && !Array.isArray(rv.businessOutcomes))) {
      if (!rv.businessOutcomes || typeof rv.businessOutcomes !== "object" || Array.isArray(rv.businessOutcomes)) {
        rv.businessOutcomes = {};
      }
      applyUiValueIfPresent(rv.businessOutcomes, "expectedBusinessOutcome", roiValue, "expectedBusinessOutcome");
      applyUiValueIfPresent(rv.businessOutcomes, "problemBeingSolved", roiValue, "problemBeingSolved");
    }

    if (hasPricingUpdates || (rv.pricing && typeof rv.pricing === "object" && !Array.isArray(rv.pricing))) {
      if (!rv.pricing || typeof rv.pricing !== "object" || Array.isArray(rv.pricing)) rv.pricing = {};
      applyUiValueIfPresent(rv.pricing, "pricePerRun", roiValue, "pricePerRun");
      applyUiValueIfPresent(rv.pricing, "timeSavedPerRun", roiValue, "timeSavedPerRun");
      applyUiValueIfPresent(rv.pricing, "estimatedRunsPerMonth", roiValue, "estimatedRunsPerMonth");
      applyUiValueIfPresent(rv.pricing, "estimatedMonthlyPrice", roiValue, "estimatedMonthlyPrice");
    }

    if (hasBaselineUpdates || (rv.currentBaseline && typeof rv.currentBaseline === "object" && !Array.isArray(rv.currentBaseline))) {
      if (!rv.currentBaseline || typeof rv.currentBaseline !== "object" || Array.isArray(rv.currentBaseline)) {
        rv.currentBaseline = {};
      }
      applyUiValueIfPresent(rv.currentBaseline, "monthlyManualCost", roiValue, "monthlyManualCost");
      applyUiValueIfPresent(rv.currentBaseline, "monthlyManualHours", roiValue, "monthlyManualHours");
    }

    if (hasRoiUpdates || (rv.roi && typeof rv.roi === "object" && !Array.isArray(rv.roi))) {
      if (!rv.roi || typeof rv.roi !== "object" || Array.isArray(rv.roi)) rv.roi = {};
      applyUiValueIfPresent(rv.roi, "monthlyCostSaved", roiValue, "monthlySavings");
    }
  }

  if (Array.isArray(validationForm?.audience) && validationForm.audience.length > 0) {
    const apiAud = audienceUiSelectionToApi(validationForm.audience);
    if (apiAud.length) {
      out.validations =
        out.validations && typeof out.validations === "object" && !Array.isArray(out.validations)
          ? { ...out.validations, audience: apiAud }
          : { audience: apiAud };
    }
  }

  return out;
}

/**
 * Extract normalized deployment endpoints from:
 * 1. Basic Info combined URL override
 * 2. uploaded manifest deployment
 * 3. MCP config
 * 4. A2A config
 */
function resolveDeploymentEndpoints(manifestData, basicInfo, options = {}) {
  const overrideCombined = str(
    str(basicInfo?.hasUI).toLowerCase() === "yes" ? basicInfo?.deployedAgentEndpoint : ""
  );

  if (overrideCombined) {
    const parsed = parseDeployedEditableEndpoint(overrideCombined);
    return {
      baseUrl: parsed.baseUrl,
      route: normalizeRoute(parsed.route || getManifestInvocationRoute(manifestData)),
    };
  }

  const manifestBaseUrl = getManifestServiceBaseUrl(manifestData);
  const manifestRoute = getManifestInvocationRoute(manifestData);

  if (manifestBaseUrl || manifestRoute) {
    const split = splitServiceBaseUrlAndRoute(manifestBaseUrl, manifestRoute);
    return {
      baseUrl: split.baseUrl,
      route: normalizeRoute(split.route),
    };
  }

  if (isDeployedValidateManifestMcpPath(basicInfo)) {
    const mcpDep = options?.mcpConfig?.deployment;
    const serverUrl = str(mcpDep?.agentAsMCP?.server?.url ?? mcpDep?.agentAsMCP?.server?.base_url);
    const extBase = str(mcpDep?.service_endpoint?.base_url ?? mcpDep?.service_endpoint?.baseUrl);
    const extRoute = normalizeRoute(mcpDep?.invocation_endpoint?.route ?? mcpDep?.invocation_endpoint?.path);

    if (serverUrl) {
      const split = splitMcpServerUrlForValidate(serverUrl);
      return {
        baseUrl: split.baseUrl || extBase,
        route: normalizeRoute(extRoute || split.route),
      };
    }

    return {
      baseUrl: extBase,
      route: extRoute,
    };
  }

  if (isDeployedValidateManifestA2aPath(basicInfo)) {
    const a2aServer = manifestData?.deployment?.agentAsA2A?.server;
    const a2aBase = str(a2aServer?.base_url);
    const currentRoute = getManifestInvocationRoute(manifestData);
    const split = splitServiceBaseUrlAndRoute(a2aBase, currentRoute);
    const routeOut = normalizeRoute(split.route);
    if (str(routeOut)) {
      return { baseUrl: split.baseUrl, route: routeOut };
    }
  }

  const a2aSkips = isDeployedValidateManifestA2aPath(basicInfo);
  const ep = getDeployedManifestEndpoints(manifestData, {
    skipInputPromptRouteFallback: a2aSkips,
    skipPackagingRouteFallback: a2aSkips,
  });
  const epRoute = str(ep.route);
  const epBase = str(ep.baseUrl);
  if (epRoute || epBase) {
    const split = splitServiceBaseUrlAndRoute(epBase, epRoute);
    return {
      baseUrl: split.baseUrl,
      route: normalizeRoute(split.route),
    };
  }

  return { baseUrl: "", route: "" };
}

/**
 * A2A validate only: fill `service_endpoint` / `invocation_endpoint` from `getDeployedManifestEndpoints`,
 * `deployment.agentAsA2A.server`, or split a combined `base_url` — without dropping other deployment keys.
 */
function hydrateDeploymentForA2aValidation(sourceManifest, depIn) {
  const out =
    depIn && typeof depIn === "object" && !Array.isArray(depIn) ? cloneJson(depIn) : {};

  out.service_endpoint =
    out.service_endpoint && typeof out.service_endpoint === "object" && !Array.isArray(out.service_endpoint)
      ? cloneJson(out.service_endpoint)
      : {};
  out.invocation_endpoint =
    out.invocation_endpoint && typeof out.invocation_endpoint === "object" && !Array.isArray(out.invocation_endpoint)
      ? cloneJson(out.invocation_endpoint)
      : {};

  const ep = getDeployedManifestEndpoints(sourceManifest, {
    skipInputPromptRouteFallback: false,
    skipPackagingRouteFallback: false,
  });

  if (ep.baseUrl && !str(out.service_endpoint.base_url ?? out.service_endpoint.baseUrl)) {
    out.service_endpoint.base_url = ep.baseUrl;
  }
  if (
    ep.route &&
    !str(
      out.invocation_endpoint.route ??
        out.invocation_endpoint.path ??
        out.invocation_endpoint.Route ??
        out.invocation_endpoint.Path ??
        ""
    )
  ) {
    out.invocation_endpoint.route = normalizeRoute(ep.route);
  }

  const srv = sourceManifest.deployment?.agentAsA2A?.server;
  const probe = () => ({ deployment: out });
  if (srv && typeof srv === "object" && !Array.isArray(srv)) {
    const sb = str(srv.base_url ?? "");
    const rpc = str(srv.rpc_path ?? "");
    if (!getManifestServiceBaseUrl(probe()) && sb) {
      out.service_endpoint = { ...out.service_endpoint, base_url: sb };
    }
    if (!getManifestInvocationRoute(probe())) {
      const first = rpc.split("/").filter(Boolean)[0];
      if (first) {
        out.invocation_endpoint = { ...out.invocation_endpoint, route: normalizeRoute(first) };
      }
    }
  }

  const bu = getManifestServiceBaseUrl(probe());
  const rt = getManifestInvocationRoute(probe());
  if (bu && !rt) {
    const split = splitServiceBaseUrlAndRoute(bu, "");
    if (split.baseUrl) out.service_endpoint = { ...out.service_endpoint, base_url: split.baseUrl };
    if (split.route) out.invocation_endpoint = { ...out.invocation_endpoint, route: normalizeRoute(split.route) };
  }

  return out;
}

/**
 * Ensure `service_endpoint.base_url` is host-only and `invocation_endpoint.route` holds the app path
 * (e.g. base `https://host` + route `/o2c-a2a`), matching ValidateAgent reference payloads.
 */
function applySplitServiceBaseUrlAndRouteOnDeployment(dep) {
  if (!dep || typeof dep !== "object" || Array.isArray(dep)) return dep;
  const se =
    dep.service_endpoint && typeof dep.service_endpoint === "object" && !Array.isArray(dep.service_endpoint)
      ? cloneJson(dep.service_endpoint)
      : {};
  const ie =
    dep.invocation_endpoint && typeof dep.invocation_endpoint === "object" && !Array.isArray(dep.invocation_endpoint)
      ? cloneJson(dep.invocation_endpoint)
      : {};
  const bu = str(se.base_url ?? se.baseUrl ?? "");
  const rt = str(ie.route ?? ie.path ?? "");
  if (!bu) return dep;
  const split = splitServiceBaseUrlAndRoute(bu, rt);
  const nextIe = { ...ie };
  if (split.route) {
    nextIe.route = normalizeRoute(split.route);
  } else if (rt) {
    nextIe.route = normalizeRoute(rt);
  }
  return {
    ...dep,
    service_endpoint: { ...se, base_url: split.baseUrl },
    invocation_endpoint: nextIe,
  };
}

/**
 * Deployed Agent + A2A validate: deep-clone the uploaded manifest and apply only Basic Info field overrides.
 * Does not run `resolveDeploymentEndpoints` (that path could set `endpoints.route` to "" and wipe `invocation_endpoint.route`).
 */
function buildDeployedA2aValidateManifestFromUpload(manifestData, basicInfo) {
  const source = cloneJson(manifestData);
  if (!source || typeof source !== "object") {
    return { manifest: null, missing: ["manifest"] };
  }

  let depIn =
    source.deployment && typeof source.deployment === "object" && !Array.isArray(source.deployment)
      ? cloneJson(source.deployment)
      : {};
  depIn = hydrateDeploymentForA2aValidation(source, depIn);

  const manifestProbe = { ...source, deployment: depIn };
  const readinessPath = getNormalizedReadinessPath(manifestProbe);

  const depOut = {
    ...depIn,
    hasUI: {
      ...(depIn.hasUI && typeof depIn.hasUI === "object" ? depIn.hasUI : {}),
      enabled:
        str(basicInfo?.hasUI).toLowerCase() === "yes"
          ? true
          : str(basicInfo?.hasUI).toLowerCase() === "no"
            ? false
            : (function(v) {
                if (typeof v === "boolean") return v;
                const s = str(v).toLowerCase();
                if (["true", "1", "yes"].includes(s)) return true;
                return false;
              })(depIn?.hasUI?.enabled),
    },
    health: {
      ...(depIn.health && typeof depIn.health === "object" ? cloneJson(depIn.health) : {}),
      readiness: {
        ...((depIn.health?.readiness && typeof depIn.health.readiness === "object")
          ? cloneJson(depIn.health.readiness)
          : {}),
        path: readinessPath,
      },
    },
  };

  const depOutNormalized = applySplitServiceBaseUrlAndRouteOnDeployment(depOut);

  /**
   * ValidateAgent A2A contract: `manifest.deployment` must only carry service/invocation/hasUI.
   * A2A server fields belong in `variables.input.a2aConfig`, not under `manifest.deployment`.
   * `input_output` and other manifest roots stay as uploaded (clone).
   */
  const deploymentForA2aValidateApi = {
    service_endpoint:
      depOutNormalized.service_endpoint && typeof depOutNormalized.service_endpoint === "object"
        ? cloneJson(depOutNormalized.service_endpoint)
        : {},
    invocation_endpoint:
      depOutNormalized.invocation_endpoint && typeof depOutNormalized.invocation_endpoint === "object"
        ? cloneJson(depOutNormalized.invocation_endpoint)
        : {},
    hasUI:
      depOutNormalized.hasUI && typeof depOutNormalized.hasUI === "object"
        ? cloneJson(depOutNormalized.hasUI)
        : { enabled: false },
  };

  const { deployment: _dropUploadedDeployment, ...manifestRootRest } = source;
  const manifest = {
    ...manifestRootRest,
    assetType: str(source.assetType) || "Agent",
    contributionType: "Deployed",
    stepName: str(basicInfo?.name) || str(source.stepName),
    description: str(basicInfo?.description) || str(source.description),
    version: str(basicInfo?.version) || str(source.version),
    capabilities:
      Array.isArray(basicInfo?.capabilities) && basicInfo.capabilities.length > 0
        ? basicInfo.capabilities.map(str).filter(Boolean)
        : Array.isArray(source.capabilities)
          ? source.capabilities.map(str).filter(Boolean)
          : [],
    deployment: deploymentForA2aValidateApi,
  };

  const missing = [];
  if (!str(manifest.stepName)) missing.push("stepName");
  if (!getManifestServiceBaseUrl(manifest)) missing.push("deployment.service_endpoint.base_url");
  if (!getManifestInvocationRoute(manifest)) missing.push("deployment.invocation_endpoint.route");

  return { manifest, missing };
}

/**
 * Build the exact manifest shape expected by validateAgent API.
 * This is the main cleaned-up function.
 */
export const buildDeployedValidateAgentManifest = (manifestData, basicInfo = {}, options = {}) => {
  if (!manifestData || typeof manifestData !== "object") {
    return { manifest: null, missing: ["manifest"] };
  }

  if (isDeployedValidateManifestA2aPath(basicInfo) && !options?.mcpConfig) {
    return buildDeployedA2aValidateManifestFromUpload(manifestData, basicInfo);
  }

  const source = cloneJson(manifestData);
  if (!source || typeof source !== "object") {
    return { manifest: null, missing: ["manifest"] };
  }

  let working = source;

  if (options.mcpConfig && isDeployedValidateManifestMcpPath(basicInfo)) {
    working = mergeDeployedValidationManifestWithMcpConfig(working, options.mcpConfig) || working;
  }

  const endpoints = resolveDeploymentEndpoints(working, basicInfo, options);

  const manifest = {
    ...working,
    assetType: str(working.assetType) || "Agent",
    contributionType: "Deployed",
    stepName: str(basicInfo?.name) || str(working.stepName),
    description: str(basicInfo?.description) || str(working.description),
    version: str(basicInfo?.version) || str(working.version),
    capabilities:
      Array.isArray(basicInfo?.capabilities) && basicInfo.capabilities.length > 0
        ? basicInfo.capabilities.map(str).filter(Boolean)
        : Array.isArray(working.capabilities)
          ? working.capabilities.map(str).filter(Boolean)
          : [],
    deployment: {
      ...(working.deployment && typeof working.deployment === "object" ? working.deployment : {}),
      service_endpoint: {
        ...(working.deployment?.service_endpoint && typeof working.deployment.service_endpoint === "object"
          ? working.deployment.service_endpoint
          : {}),
        base_url: endpoints.baseUrl,
      },
      invocation_endpoint: {
        ...(working.deployment?.invocation_endpoint && typeof working.deployment.invocation_endpoint === "object"
          ? working.deployment.invocation_endpoint
          : {}),
        route: normalizeRoute(endpoints.route),
      },
      health: {
        ...(working.deployment?.health && typeof working.deployment.health === "object"
          ? working.deployment.health
          : {}),
        readiness: {
          ...(working.deployment?.health?.readiness &&
          typeof working.deployment.health.readiness === "object"
            ? working.deployment.health.readiness
            : {}),
          path: getNormalizedReadinessPath(working),
        },
      },
      hasUI: {
        ...(working.deployment?.hasUI && typeof working.deployment.hasUI === "object"
          ? working.deployment.hasUI
          : {}),
        enabled:
          str(basicInfo?.hasUI).toLowerCase() === "yes"
            ? true
            : str(basicInfo?.hasUI).toLowerCase() === "no"
              ? false
              : (function(v) {
                  if (typeof v === "boolean") return v;
                  const s = str(v).toLowerCase();
                  if (["true", "1", "yes"].includes(s)) return true;
                  return false;
                })(working?.deployment?.hasUI?.enabled),
      },
    },
  };

  if (isDeployedValidateManifestMcpPath(basicInfo) && !options?.mcpValidateAgentQuery) {
    const authType = str(basicInfo?.mcpAuthenticationType);
    if (authType) {
      manifest.deployment.mcp_client_config = {
        authentication_type: authType,
      };

      if (authType === "api_key") {
        manifest.deployment.mcp_client_config.api_key = str(basicInfo?.mcpBearerToken);
      } else if (authType === "bearer") {
        manifest.deployment.mcp_client_config.bearer_token = str(basicInfo?.mcpBearerToken);
      } else if (authType === "jwt") {
        manifest.deployment.mcp_client_config.jwt_token = str(basicInfo?.mcpJwtToken);
      } else if (authType === "oauth") {
        manifest.deployment.mcp_client_config.oauth_client_id = str(basicInfo?.mcpOAuthClientId);
        manifest.deployment.mcp_client_config.oauth_client_secret = str(basicInfo?.mcpOAuthClientSecret);
        manifest.deployment.mcp_client_config.oauth_scope = str(basicInfo?.mcpOAuthScope);
        manifest.deployment.mcp_client_config.oauth_token_url = str(basicInfo?.mcpOAuthTokenUrl);
      }
    }
  }

  const missing = [];
  if (!str(manifest.stepName)) missing.push("stepName");
  if (!str(manifest?.deployment?.service_endpoint?.base_url)) {
    missing.push("deployment.service_endpoint.base_url");
  }
  if (!str(manifest?.deployment?.invocation_endpoint?.route)) {
    missing.push("deployment.invocation_endpoint.route");
  }
  if (!options?.mcpValidateAgentQuery && !str(manifest?.deployment?.health?.readiness?.path)) {
    missing.push("deployment.health.readiness.path");
  }

  return { manifest, missing };
};

/**
 * Helper to build the full GraphQL payload.
 */
export const buildValidateAgentRequestPayload = ({
  manifestData,
  basicInfo = {},
  a2aConfig = null,
  mcpConfig = null,
}) => {
  const { manifest, missing } = buildDeployedValidateAgentManifest(manifestData, basicInfo, {
    a2aConfig,
    mcpConfig,
  });

  return {
    query: `
      query ValidateAgent($input: ValidateAgentInput!) {
        validateAgent(input: $input) {
          statusCode
          statusMessage
          data {
            validManifest
            agentName
            agentMode
            chatStatus
            chatResponse
            a2aDetails
          }
        }
      }
    `,
    variables: {
      input: {
        manifest,
        ...(a2aConfig ? { a2aConfig } : {}),
      },
    },
    missing,
  };
};

// ─── Final Manifest Builder ────────────────────────────────────────────────────

/**
 * Safe coerce helpers for UI state → manifest field conversions.
 * These respect falsy values (0, false, "", [], {}) per the manifest priority spec.
 */
function uiToStr(value) {
  if (value === undefined || value === null) return undefined;
  return String(value);
}

function uiToNum(value) {
  if (value === undefined || value === null || String(value).trim() === "") return undefined;
  const n = Number(String(value).replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : undefined;
}

function uiToBool(value) {
  if (value === undefined || value === null) return undefined;
  if (typeof value === "boolean") return value;
  const s = String(value).trim().toLowerCase();
  if (s === "true") return true;
  if (s === "false") return false;
  return undefined;
}

function safeSetStr(obj, key, value) {
  const v = uiToStr(value);
  if (v !== undefined) obj[key] = v;
}

function safeSetNum(obj, key, value) {
  const v = uiToNum(value);
  if (v !== undefined) obj[key] = v;
}

function safeSetBool(obj, key, value) {
  const v = uiToBool(value);
  if (v !== undefined) obj[key] = v;
}

function safeSetArr(obj, key, value) {
  if (Array.isArray(value)) obj[key] = value;
}

function ensureNestedObj(target, key) {
  if (!target[key] || typeof target[key] !== "object" || Array.isArray(target[key])) {
    target[key] = {};
  }
  return target[key];
}

/**
 * Apply roiValue UI state to manifest.roiAndValue in-place.
 */
function applyRoiToManifest(manifest, roiValue) {
  if (!roiValue || typeof roiValue !== "object") return;
  const rv = ensureNestedObj(manifest, "roiAndValue");

  const bo = ensureNestedObj(rv, "businessOutcomes");
  safeSetStr(bo, "expectedBusinessOutcome", roiValue.expectedBusinessOutcome);
  safeSetStr(bo, "problemBeingSolved", roiValue.problemBeingSolved);

  const pricing = ensureNestedObj(rv, "pricing");
  safeSetStr(pricing, "pricingModel", roiValue.pricingModel);
  safeSetStr(pricing, "basePrice", roiValue.basePrice);
  safeSetStr(pricing, "pricePerRun", roiValue.pricePerRun);
  safeSetStr(pricing, "timeSavedPerRun", roiValue.timeSavedPerRun);
  safeSetStr(pricing, "estimatedRunsPerMonth", roiValue.estimatedRunsPerMonth);
  safeSetStr(pricing, "estimatedMonthlyPrice", roiValue.estimatedMonthlyPrice);

  const baseline = ensureNestedObj(rv, "currentBaseline");
  safeSetStr(baseline, "monthlyManualCost", roiValue.monthlyManualCost);
  safeSetStr(baseline, "monthlyManualHours", roiValue.monthlyManualHours);

  const roi = ensureNestedObj(rv, "roi");
  safeSetStr(roi, "monthlyCostSaved", roiValue.monthlySavings);
}

/**
 * Apply additionalInfo UI state to manifest in-place.
 * Maps to: deployment.health, deployment.rate_limit, deployment.error_handling,
 * observability, monitoring, permissions.
 */
function applyAdditionalInfoToManifest(manifest, additionalInfo) {
  if (!additionalInfo || typeof additionalInfo !== "object") return;

  const dep = ensureNestedObj(manifest, "deployment");

  // ── Health ────────────────────────────────────────────────────────────────
  const health = ensureNestedObj(dep, "health");
  const readiness = ensureNestedObj(health, "readiness");
  safeSetStr(readiness, "path", additionalInfo.readinessPath);
  safeSetStr(readiness, "method", additionalInfo.readinessMethod);
  safeSetNum(readiness, "initial_delay_seconds", additionalInfo.readinessInitialDelaySeconds);
  safeSetNum(readiness, "timeout_seconds", additionalInfo.readinessTimeoutSeconds);
  safeSetNum(readiness, "expected_status_code", additionalInfo.readinessExpectedStatusCode);

  const liveness = ensureNestedObj(health, "liveness");
  safeSetStr(liveness, "path", additionalInfo.livenessPath);
  safeSetStr(liveness, "method", additionalInfo.livenessMethod);
  safeSetNum(liveness, "period_seconds", additionalInfo.livenessPeriodSeconds);
  safeSetNum(liveness, "timeout_seconds", additionalInfo.livenessTimeoutSeconds);
  safeSetNum(liveness, "failure_threshold", additionalInfo.livenessFailureThreshold);

  // ── Rate Limit ────────────────────────────────────────────────────────────
  if (additionalInfo.rate_limit && typeof additionalInfo.rate_limit === "object") {
    const rl = ensureNestedObj(dep, "rate_limit");
    safeSetNum(rl, "requests_per_minute", additionalInfo.rate_limit.requests_per_minute);
    safeSetNum(rl, "requests_per_hour", additionalInfo.rate_limit.requests_per_hour);
    safeSetNum(rl, "requests_per_day", additionalInfo.rate_limit.requests_per_day);
    safeSetNum(rl, "burst_limit", additionalInfo.rate_limit.burst_limit);
    safeSetBool(rl, "throttle_on_exceed", additionalInfo.rate_limit.throttle_on_exceed);
  }

  // ── Error Handling ────────────────────────────────────────────────────────
  if (additionalInfo.error_handling && typeof additionalInfo.error_handling === "object") {
    const eh = ensureNestedObj(dep, "error_handling");
    safeSetArr(eh, "retryable_status_codes", additionalInfo.error_handling.retryable_status_codes);
    safeSetArr(eh, "non_retryable_status_codes", additionalInfo.error_handling.non_retryable_status_codes);
    if (
      additionalInfo.error_handling.error_mapping !== undefined &&
      additionalInfo.error_handling.error_mapping !== null &&
      typeof additionalInfo.error_handling.error_mapping === "object" &&
      !Array.isArray(additionalInfo.error_handling.error_mapping)
    ) {
      eh.error_mapping = additionalInfo.error_handling.error_mapping;
    }
  }

  // ── Observability ─────────────────────────────────────────────────────────
  const obs = ensureNestedObj(manifest, "observability");
  const logging = ensureNestedObj(obs, "logging");
  safeSetStr(logging, "level", additionalInfo.loggingLevel);
  safeSetStr(logging, "framework", additionalInfo.loggingFramework);
  safeSetBool(ensureNestedObj(obs, "metrics"), "enabled", additionalInfo.loggingMetrics);
  safeSetBool(ensureNestedObj(obs, "tracing"), "enabled", additionalInfo.loggingTracing);

  // ── Monitoring ────────────────────────────────────────────────────────────
  const mon = ensureNestedObj(manifest, "monitoring");
  safeSetStr(mon, "metrics_endpoint", additionalInfo.monitoringMetricsEndpoint);
  safeSetStr(mon, "logs_endpoint", additionalInfo.monitoringLogsEndpoint);
  safeSetBool(mon, "tracing_enabled", additionalInfo.monitoringTracingEnabled);
  const alerting = ensureNestedObj(mon, "alerting");
  safeSetBool(alerting, "enabled", additionalInfo.monitoringAlerting);
  const thresholds = ensureNestedObj(alerting, "thresholds");
  safeSetStr(thresholds, "error_rate", additionalInfo.alertingErrorRate);
  safeSetStr(thresholds, "response_time", additionalInfo.alertingResponseTime);
  safeSetStr(thresholds, "availability", additionalInfo.alertingAvailability);

  // ── Permissions ───────────────────────────────────────────────────────────
  const perms = ensureNestedObj(manifest, "permissions");
  const network = ensureNestedObj(perms, "network");
  safeSetStr(network, "default_deny", additionalInfo.networkDefaultDenyNetwork);
  safeSetArr(network, "allow", additionalInfo.networkAllowNetwork);
  const dataPerms = ensureNestedObj(perms, "data");
  safeSetArr(dataPerms, "classification", additionalInfo.dataClassification);
  safeSetNum(dataPerms, "retention_days", additionalInfo.networkDataRetentionDays);
  safeSetArr(dataPerms, "log_redaction", additionalInfo.logRedaction);
  const encryption = ensureNestedObj(dataPerms, "encryption");
  safeSetBool(encryption, "in_transit", additionalInfo.dataEncryptionInTransit);
  safeSetBool(encryption, "at_rest", additionalInfo.dataEncryptionAtRest);
}

/**
 * Apply catalogPolicy UI state to manifest.catalogPolicies in-place.
 */
function applyCatalogPolicyToManifest(manifest, catalogPolicy) {
  if (!catalogPolicy || typeof catalogPolicy !== "object") return;
  const cp = ensureNestedObj(manifest, "catalogPolicies");

  const media = ensureNestedObj(cp, "media");
  safeSetStr(media, "coverImage", catalogPolicy.mediaCoverImages);
  safeSetStr(media, "demoVideo", catalogPolicy.mediaDemoVideo);
  safeSetArr(media, "galleryImages", catalogPolicy.mediaGalleryImages);

  const docs = ensureNestedObj(cp, "documentation");
  safeSetStr(docs, "wiki", catalogPolicy.documentationWiki);
  safeSetStr(docs, "userGuide", catalogPolicy.documentationUserGuide);
  safeSetStr(docs, "apiDocumentation", catalogPolicy.documentationApiDocumentation);

  const maa = ensureNestedObj(cp, "metricsandAnalytics");
  safeSetStr(maa, "roiMetrics", catalogPolicy.metricsRoiMetrics);
  safeSetStr(maa, "usageMetrics", catalogPolicy.metricsUsageMetrics);
  safeSetStr(maa, "slaDefinitions", catalogPolicy.metricsSlaDefinitions);
  safeSetStr(maa, "costModel", catalogPolicy.metricsCostModel);

  const meta = ensureNestedObj(cp, "metaData");
  safeSetStr(meta, "ownerContact", catalogPolicy.metaOwnerContact);
  safeSetStr(meta, "supportChannel", catalogPolicy.metaSupportChannel);
  // Template key is "tagsAndkeywords" (lowercase k in keywords)
  safeSetArr(meta, "tagsAndkeywords", catalogPolicy.metaTagsAndKeywords);
}

/**
 * Normalize category to hosted template shape: [{ name, values }].
 * Returns null when input cannot be used (caller should keep existing structure).
 */
function normalizeDeployedManifestCategory(categories) {
  if (categories === undefined || categories === null) return null;
  if (!Array.isArray(categories) || categories.length === 0) return null;
  const normalized = categories
    .map((entry) => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) return null;
      return {
        name: String(entry.name ?? "").trim(),
        values: Array.isArray(entry.values)
          ? entry.values.map((value) => String(value ?? "").trim()).filter((v) => v !== "")
          : [],
      };
    })
    .filter(Boolean);
  if (normalized.length === 0) return null;
  const hasUseful = normalized.some(
    (entry) => entry.name !== "" || (Array.isArray(entry.values) && entry.values.length > 0)
  );
  return hasUseful ? normalized : null;
}

/**
 * Apply department / category / publisher from UI (priority) then uploaded values.
 * Uses !== undefined && !== null checks so valid falsy values are not dropped incorrectly.
 */
function applyDepartmentCategoryPublisherToManifest(manifest, uiState = {}) {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) return;

  const { departmentName, category, publisher } = uiState;

  // Department: UI selection overrides uploaded
  if (departmentName !== undefined && departmentName !== null) {
    const nextDepartment = String(departmentName).replace(/\//g, " ").trim();
    if (nextDepartment !== "") {
      manifest.department = nextDepartment;
    } else if (manifest.department === undefined || manifest.department === null) {
      manifest.department = "";
    }
  } else if (manifest.department === undefined || manifest.department === null) {
    manifest.department = "";
  }

  // Publisher: logged-in contributor/user overrides uploaded; keep uploaded if UI publisher empty
  if (publisher !== undefined && publisher !== null) {
    const nextPublisher = String(publisher).trim();
    if (nextPublisher !== "") {
      manifest.publisher = nextPublisher;
    } else if (manifest.publisher === undefined || manifest.publisher === null) {
      manifest.publisher = "";
    }
  } else if (manifest.publisher === undefined || manifest.publisher === null) {
    const uploadedPublisher = manifest?.basic_info?.publisher;
    if (uploadedPublisher !== undefined && uploadedPublisher !== null && String(uploadedPublisher).trim() !== "") {
      manifest.publisher = String(uploadedPublisher).trim();
    } else {
      manifest.publisher = "";
    }
  }

  // Category: UI catalog/sub-department selection overrides uploaded; keep structure if unresolved
  const uiCategory = normalizeDeployedManifestCategory(category);
  if (uiCategory !== null) {
    manifest.category = uiCategory;
  } else if (manifest.category === undefined || manifest.category === null) {
    const uploadedCategory = normalizeDeployedManifestCategory(manifest?.basic_info?.category);
    manifest.category = uploadedCategory !== null ? uploadedCategory : [{ name: "", values: [] }];
  } else if (!Array.isArray(manifest.category)) {
    manifest.category = [{ name: "", values: [] }];
  }

  // Keep basic_info aliases in sync when present (hosted lift may read them)
  if (manifest.basic_info && typeof manifest.basic_info === "object" && !Array.isArray(manifest.basic_info)) {
    const bi = { ...manifest.basic_info };
    if (manifest.department !== undefined && manifest.department !== null) {
      bi.department = manifest.department;
    }
    if (manifest.publisher !== undefined && manifest.publisher !== null) {
      bi.publisher = manifest.publisher;
    }
    manifest.basic_info = bi;
  }
}

/**
 * Resolve publisher from contributor / logged-in user fields (first non-empty).
 */
export function resolveDeployedPublisherFromUser(user, userEmail, userUsername) {
  const candidates = [user, userEmail, userUsername];
  for (let i = 0; i < candidates.length; i += 1) {
    const value = candidates[i];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      return String(value).trim();
    }
  }
  return "";
}

/**
 * Build the final manifest by applying all UI section states on top of the uploaded manifest.
 *
 * Priority: default < uploaded manifest < UI state (UI always wins for defined non-null values).
 *
 * @param {object} uploadedManifest - the uploaded/resolved manifest (base)
 * @param {object} uiState - { basicInfo, roiValue, additionalInfo, catalogPolicy, validationForm, departmentName, category, publisher }
 * @param {object} [options] - options forwarded to buildDeployedManifestWithUiEdits
 *   - includeMcpClientConfig: boolean
 *   - preserveEndpointFields: boolean
 * @returns {object|null}
 */
export function buildDeployedFinalManifest(uploadedManifest, uiState = {}, options = {}) {
  const {
    basicInfo = {},
    roiValue = {},
    additionalInfo = {},
    catalogPolicy = {},
    validationForm = {},
  } = uiState;

  // Step 1: Apply basicInfo + validationForm (name, desc, version, capabilities, hasUI, endpoint, audience)
  const base = buildDeployedManifestWithUiEdits(uploadedManifest, basicInfo, { ...options, validationForm });
  if (!base) return null;

  // Step 2: Apply ROI values (roiAndValue section)
  applyRoiToManifest(base, roiValue);

  // Step 3: Apply additional info (health, rate_limit, error_handling, observability, monitoring, permissions)
  applyAdditionalInfoToManifest(base, additionalInfo);

  // Step 4: Apply catalog policy (catalogPolicies section)
  applyCatalogPolicyToManifest(base, catalogPolicy);

  // Step 5: Apply department / category / publisher (UI overrides uploaded)
  applyDepartmentCategoryPublisherToManifest(base, uiState);

  return base;
}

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