import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useLazyQuery, useMutation, useQuery } from "@apollo/client/react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  ADD_AGENT_MUTATION,
  AGENT_ADD_MANIFEST_TO_OBJECT_STORE,
  PACKAGED_AGENT_CREATE_AGENT_AUTHENTICATION,
} from "@/helpers/GraphQL/Mutations";
import { getDeployedManifestEndpoints } from "../../../helpers/deployedManifestMap";
import {
  buildDeployedFinalManifest,
  combineDeployedAgentEndpoint,
  deployedMoneyToNumber,
  deployedTimeSavedToMinutes,
  getDeployedUploadedMainManifestInvocationRoute,
  isUuidString,
  newUuid,
  roundToOneDecimal,
} from "./deployedAgentRegistrationUtils";
import {
  addAgentBooleanFromBasicInfo,
  DEPLOYED_AGENT_COMMUNICATION_PROTOCOL,
  DEPLOYED_AGENT_MCP_AUTH_TYPES,
  extractDeployedA2aConfigFromManifest,
  getDeployedCommunicationProtocol,
  isDeployedAgentA2aBasicConfigIncomplete,
  isDeployedAgentA2aProtocol,
  isDeployedAgentMcpBasicConfigIncomplete,
  isDeployedAgentMcpProtocol,
  isDeployedAgentMode,
  parseDeployedManifestFileContent,
} from "./registerActivateDeployedAgentHelpers";
import { FETCH_RUNTIMES, LOGIN_URL_GENERATION, USER_TOKEN_GENERATION, VALIDATE_A2A_AGENT, VALIDATE_MCP_AGENT } from "../../../helpers/GraphQL/Queries";
// Popup-based OAuth (User Token) flow for the external Agent Keycloak. This is fully separate
// from the Marketplace Keycloak session; the Agent token is never stored or assigned to keycloak.
import {
  AGENT_AUTH_CHANNEL_NAME,
  AGENT_AUTH_MESSAGE_TYPE,
  AGENT_AUTH_POPUP_NAME,
  AGENT_AUTH_POPUP_TIMEOUT_MS,
  AGENT_AUTH_STORAGE_KEY,
  buildAgentAuthRedirectUri,
  isDeployedAgentOAuthUserTokenSelected,
  isTrustedAgentAuthOrigin,
  isValidHttpUrl,
  openCenteredPopup,
  validateUserTokenCallbackFields,
  validateUserTokenOAuthFields,
} from "./oauthPopupUtils";
// sessionStorage snapshot helpers: save Deployed Agent state before popup login so the no-opener
// fallback can restore it, and read the popup callback code on the Next step.
import {
  clearDeployedAgentOAuthCallbackResult,
  clearDeployedAgentOAuthSession,
  extractUserTokenCallbackApiVariables,
  getOAuthRedirectParts,
  isDeployedAgentUserTokenCallbackStep,
  prepareUserTokenOAuthSession,
} from "./DeployedAgentSessionStorageHelper";
import { buildHostedManifestJsonForObjectStore } from "../hostedAgentManifestForObjectStore";
import { useSelector } from "react-redux";
import { audienceUiSelectionToApi } from "../agentAudienceTypes";
import { PACKAGED_AGENT_UPDATE_AGENT_AUTHENTICATION } from "../../../helpers/GraphQL/Mutations";

export const DeployedAgentRegistrationContext = createContext(null);

function strTrimLoose(v) {
  return String(v ?? "").trim();
}

/**
 * Maps UI/legacy OAuth token type values to API tokenType values.
 * Defaults to service-account-token for empty/unknown values.
 */
function mapDeployedOAuthTokenTypeForApi(oauthTokenTypeValue) {
  const raw = String(oauthTokenTypeValue ?? "").trim().toLowerCase();
  if (!raw) return "service-account-token";
  const compact = raw.replace(/[^a-z0-9]+/g, "");

  if (
    raw === "user token" ||
    raw === "user-token" ||
    compact === "usertoken" ||
    compact === "user"
  ) {
    return "user-token";
  }

  if (
    raw === "service account token" ||
    raw === "service-account-token" ||
    raw === "service token" ||
    raw === "service-token" ||
    compact === "serviceaccounttoken" ||
    compact === "servicetoken" ||
    compact === "serviceaccount" ||
    compact === "service"
  ) {
    return "service-account-token";
  }

  // Legacy / loose values from older saved state.
  if (compact === "token" || compact === "authorization") {
    return "service-account-token";
  }

  if (compact.includes("user")) return "user-token";
  if (compact.includes("service")) return "service-account-token";
  return "service-account-token";
}

/**
 * Validate payload must use uploaded manifest/config as-is.
 */
function getDeployedUploadedManifestMissingFields(manifest) {
  const missing = [];
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    missing.push("manifest");
    return missing;
  }
  const dep = manifest?.deployment && typeof manifest.deployment === "object" ? manifest.deployment : {};
  const se = dep?.service_endpoint ?? dep?.serviceEndpoint ?? {};
  const ie = dep?.invocation_endpoint ?? dep?.invocationEndpoint ?? {};
  const baseUrl = strTrimLoose(se?.base_url ?? se?.baseUrl);
  const route = strTrimLoose(ie?.route ?? ie?.path ?? ie?.Route ?? ie?.Path);
  if (!baseUrl) {
    missing.push("deployment.service_endpoint.base_url");
  }
  if (!route) {
    missing.push("deployment.invocation_endpoint.route");
  }
  return missing;
}

function getUploadedA2aConfigForValidate(manifestData) {
  if (!manifestData || typeof manifestData !== "object" || Array.isArray(manifestData)) {
    return { ok: false, reason: "missing_manifest" };
  }
  const uploadedAgentAsA2A = manifestData?.deployment?.agentAsA2A;
  if (!uploadedAgentAsA2A || typeof uploadedAgentAsA2A !== "object" || Array.isArray(uploadedAgentAsA2A)) {
    return { ok: false, reason: "invalid_a2a_structure" };
  }
  const uploadedServer = uploadedAgentAsA2A?.server;
  if (!uploadedServer || typeof uploadedServer !== "object" || Array.isArray(uploadedServer)) {
    return { ok: false, reason: "invalid_a2a_structure" };
  }
  return {
    ok: true,
    a2aConfig: {
      deployment: {
        agentAsA2A: uploadedAgentAsA2A,
      },
    },
  };
}

/**
 * MCP validate guard:
 * Some uploaded manifests can carry `deployment` / `input_output` under `usage`.
 * For MCP validate payload only, surface those blocks at root if root keys are missing.
 */
function normalizeManifestForMcpValidate(manifest) {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) return manifest;
  const depRoot = manifest?.deployment;
  const ioRoot = manifest?.input_output;
  const usage = manifest?.usage;
  const depFromUsage =
    usage && typeof usage === "object" && !Array.isArray(usage) ? usage?.deployment : null;
  const ioFromUsage =
    usage && typeof usage === "object" && !Array.isArray(usage) ? usage?.input_output : null;

  const hasRootDep = depRoot && typeof depRoot === "object" && !Array.isArray(depRoot);
  const hasRootIo = ioRoot && typeof ioRoot === "object" && !Array.isArray(ioRoot);
  const hasUsageDep = depFromUsage && typeof depFromUsage === "object" && !Array.isArray(depFromUsage);
  const hasUsageIo = ioFromUsage && typeof ioFromUsage === "object" && !Array.isArray(ioFromUsage);

  if ((hasRootDep || !hasUsageDep) && (hasRootIo || !hasUsageIo)) {
    return manifest;
  }

  try {
    const out = JSON.parse(JSON.stringify(manifest));
    if (!hasRootDep && hasUsageDep) out.deployment = depFromUsage;
    if (!hasRootIo && hasUsageIo) out.input_output = ioFromUsage;
    return out;
  } catch {
    const out = { ...manifest };
    if (!hasRootDep && hasUsageDep) out.deployment = depFromUsage;
    if (!hasRootIo && hasUsageIo) out.input_output = ioFromUsage;
    return out;
  }
}

/**
 * JWT + MCP `validateAgent`: `includeMcpClientConfig` applies `mcp_client_config` onto `manifest.deployment`.
 * When root `deployment` is missing or has no `service_endpoint.base_url` but `usage.deployment` exists,
 * that merge can collapse to `{ mcp_client_config }` only and `normalizeManifestForMcpValidate` will not
 * hoist usage (it treats any object at `deployment` as complete). Hoist/merge before UI edits for JWT only.
 */
function prepareDeployedManifestSourceForJwtMcpValidate(manifest) {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) return manifest;
  let cloned;
  try {
    cloned = JSON.parse(JSON.stringify(manifest));
  } catch {
    return manifest;
  }
  const working = normalizeManifestForMcpValidate(cloned) ?? cloned;
  const usage = working.usage && typeof working.usage === "object" && !Array.isArray(working.usage) ? working.usage : null;
  const usageDep =
    usage && usage.deployment && typeof usage.deployment === "object" && !Array.isArray(usage.deployment)
      ? usage.deployment
      : null;
  if (!usageDep) return working;

  const dep =
    working.deployment && typeof working.deployment === "object" && !Array.isArray(working.deployment)
      ? working.deployment
      : {};
  const se = dep.service_endpoint ?? dep.serviceEndpoint ?? {};
  const baseUrl = strTrimLoose(se.base_url ?? se.baseUrl);
  if (baseUrl) return working;

  let usageDepClone;
  try {
    usageDepClone = JSON.parse(JSON.stringify(usageDep));
  } catch {
    usageDepClone = { ...usageDep };
  }
  working.deployment = { ...usageDepClone, ...dep };
  return working;
}

const INITIAL_DIALOG = {
  variant: "default",
  title: "",
  description: "",
  bullets: [],
  sections: [],
  tokenValue: "",
  tokenCopyEnabled: false,
  closeLabel: "",
};

function deployedAgentApiToastSuccess(toast, statusMessage, genericDescription) {
  toast({
    title: "Success",
    description: String(statusMessage ?? "").trim() || genericDescription,
  });
}

function deployedAgentApiToastFailed(toast, statusMessage, genericDescription) {
  toast({
    title: "Failed",
    description: String(statusMessage ?? "").trim() || genericDescription,
    variant: "destructive",
  });
}

function getGraphQlErrorMessage(errors) {
  if (!Array.isArray(errors) || errors.length === 0) return "";
  const first = errors.find((err) => err != null);
  if (!first) return "";
  const msg = String(first?.message ?? first ?? "").trim();
  return msg;
}

/** Parses numeric agent id from addAgent payload (`data` object, string, or `statusMessage`). */
function parseDeployedAddAgentNumericIdFromResponse(addPayload) {
  if (!addPayload || typeof addPayload !== "object") return null;
  const d = addPayload.data;
  if (d != null && typeof d === "object" && !Array.isArray(d)) {
    const raw = d.agentId ?? d.agent_id ?? d.id;
    if (raw != null && raw !== "") {
      const n = Number.parseInt(String(raw).trim(), 10);
      if (Number.isFinite(n)) return n;
    }
  }
  const fromData = typeof addPayload.data === "string" ? addPayload.data : "";
  const fromMessage = String(addPayload.statusMessage ?? "").trim();
  const text = `${fromData} ${fromMessage}`.trim();
  const m = text.match(/Agent\s+created\s+with\s+ID\s+(\d+)/i);
  if (!m) return null;
  const n = Number.parseInt(m[1], 10);
  return Number.isFinite(n) ? n : null;
}

/** Parses auth id from status strings (aligned with Packaged `parseAuthId`). */
function parseDeployedAuthIdFromMessage(message) {
  if (typeof message !== "string") return null;
  const match =
    message.match(/agent\s+authentication\s+created\s+with\s+id\s+(\d+)/i) ||
    message.match(/\bid\b[^0-9]*(\d+)/i);
  if (!match) return null;
  const value = Number.parseInt(match[1], 10);
  return Number.isFinite(value) ? value : null;
}

/** Parses `agentAuthenticationId` from createAgentAuthentication payload (`data` object or message strings). */
function parseDeployedAgentAuthenticationIdFromResponse(authPayload) {
  if (!authPayload || typeof authPayload !== "object") return null;
  const data = authPayload.data;
  if (data != null && typeof data === "object" && !Array.isArray(data)) {
    const raw =
      data.agentAuthenticationId ??
      data.agent_authentication_id ??
      data.authenticationId ??
      data.id;
    if (raw != null && raw !== "") {
      const n = Number.parseInt(String(raw).trim(), 10);
      if (Number.isFinite(n)) return n;
    }
  }
  if (typeof data === "string") {
    const fromStr = parseDeployedAuthIdFromMessage(data);
    if (fromStr != null) return fromStr;
  }
  const sm = String(authPayload.statusMessage ?? "").trim();
  if (sm) {
    const fromSm = parseDeployedAuthIdFromMessage(sm);
    if (fromSm != null) return fromSm;
  }
  return null;
}

function deployedValidationMcpPrecheckDialog(reason, tr) {
  switch (reason) {
    case "missing_mcp_json":
      return {
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.deployedNoUiValidate.missingMcpJson", {
          defaultValue: "Upload an MCP agent JSON file in Basic Info (Has UI = No).",
        }),
        bullets: [],
      };
    case "invalid_mcp_json":
      return {
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.deployedNoUiValidate.invalidMcpJson", {
          defaultValue: "MCP JSON could not be processed. Re-upload a valid file.",
        }),
        bullets: [],
      };
    case "invalid_mcp_structure":
      return {
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.deployedNoUiValidate.invalidMcpStructure", {
          defaultValue:
            "MCP JSON must include deployment.agentAsMCP.server.authentication and deployment.agentAsMCP.server.timeout (see download template).",
        }),
        bullets: [],
      };
    case "missing_jwt":
      return {
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.deployedNoUiValidate.missingJwt", {
          defaultValue: "Enter the JWT token under Authentication when JWT is selected.",
        }),
        bullets: [],
      };
    case "missing_api_key":
      return {
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.deployedNoUiValidate.missingApiKey", {
          defaultValue: "Enter the API key when API Key authentication is selected.",
        }),
        bullets: [],
      };
    case "missing_oauth":
      return {
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.deployedNoUiValidate.missingOauth", {
          defaultValue: "Complete OAuth client ID, secret, and token URL.",
        }),
        bullets: [],
      };
    case "unsupported_auth":
      return {
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.deployedNoUiValidate.unsupportedAuth", {
          defaultValue: "Select a supported authentication type in Basic Info.",
        }),
        bullets: [],
      };
    case "missing_mcp_auth_type_manifest":
      return {
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.deployedNoUiValidate.missingMcpAuthTypeInManifest", {
          defaultValue:
            "Set server.authentication.type in the uploaded MCP JSON (apikey, jwt, bearer, or oauth) so validation can run.",
        }),
        bullets: [],
      };
    case "missing_input_output":
    case "invalid_input_output":
      return {
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.deployedNoUiValidate.mcpMinimalMissingInputOutput", {
          defaultValue: "Manifest must include a valid input_output section for MCP validation.",
        }),
        bullets: [],
      };
    case "missing_base_url":
      return {
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.deployedNoUiValidate.mcpMinimalMissingBaseUrl", {
          defaultValue: "Service base URL is required (manifest or MCP server URL).",
        }),
        bullets: [],
      };
    case "missing_route":
      return {
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.deployedNoUiValidate.mcpMinimalMissingRoute", {
          defaultValue: "Invocation route is required for MCP validation.",
        }),
        bullets: [],
      };
    case "missing_step_name":
      return {
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.deployedNoUiValidate.mcpMinimalMissingStepName", {
          defaultValue: "Agent name (stepName) is required.",
        }),
        bullets: [],
      };
    default:
      return {
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.deployedNoUiValidate.genericPrecheck", {
          defaultValue: "Cannot build MCP validation payload. Check Basic Info and try again.",
        }),
        bullets: [],
      };
  }
}

function deployedValidationA2aPrecheckDescription(reason, tr) {
  switch (reason) {
    case "missing_manifest":
      return tr("ppl.registerActivate.deployedNoUiValidate.a2aMissingManifest", {
        defaultValue: "Upload a2a_config_template.json from the Technical or Basic Info step.",
      });
    case "invalid_a2a_structure":
      return tr("ppl.registerActivate.deployedNoUiValidate.a2aInvalidStructure", {
        defaultValue:
          "Invalid A2A config: expected deployment.agentAsA2A.server (base_url, rpc_path, agent_card_path).",
      });
    case "missing_base_url":
      return tr("ppl.registerActivate.deployedNoUiValidate.a2aMissingBaseUrl", {
        defaultValue: "A2A config: base_url is required in deployment.agentAsA2A.server.",
      });
    case "missing_rpc_path":
      return tr("ppl.registerActivate.deployedNoUiValidate.a2aMissingRpcPath", {
        defaultValue: "A2A config: rpc_path is required in deployment.agentAsA2A.server.",
      });
    default:
      return tr("ppl.registerActivate.deployedNoUiValidate.a2aGenericPrecheck", {
        defaultValue: "Cannot validate A2A configuration. Check your uploaded JSON and try again.",
      });
  }
}

/**
 * @returns {{ mode: "skip" } | { mode: "call" } | { mode: "error", description: string }}
 * @param {object} [manifestData] — Resolved main manifest (service_endpoint, etc.)
 * @param {object} [a2aConfigData] — Basic Info A2A config upload (separate from the main manifest)
 */
function deployedCreateAgentAuthenticationPrecheck(basicInfo, tr, manifestData, a2aConfigData) {
  if (isDeployedAgentA2aProtocol(basicInfo)) {
    let ext = extractDeployedA2aConfigFromManifest(a2aConfigData);
    if (!ext.ok) ext = extractDeployedA2aConfigFromManifest(manifestData);
    if (!ext.ok) {
      return {
        mode: "error",
        description: deployedValidationA2aPrecheckDescription(ext.reason, tr),
      };
    }
  }
  const t = String(basicInfo.mcpAuthenticationType ?? "").trim();
  if (!t) return { mode: "skip" };
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.JWT) {
    if (!String(basicInfo.mcpJwtToken ?? "").trim()) {
      return {
        mode: "error",
        description: tr("ppl.registerActivate.basic.errors.mcpJwtTokenRequired", { defaultValue: "JWT is required." }),
      };
    }
    return { mode: "call" };
  }
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.API_KEY || t === DEPLOYED_AGENT_MCP_AUTH_TYPES.BEARER) {
    if (!String(basicInfo.mcpBearerToken ?? "").trim()) {
      return {
        mode: "error",
        description: tr("ppl.registerActivate.basic.errors.mcpBearerTokenRequired", {
          defaultValue: "Bearer token is required.",
        }),
      };
    }
    return { mode: "call" };
  }
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.OAUTH) {
    if (!String(basicInfo.mcpOAuthClientId ?? "").trim()) {
      return {
        mode: "error",
        description: tr("ppl.registerActivate.basic.errors.mcpOAuthClientIdRequired", { defaultValue: "Client ID is required." }),
      };
    }
    if (!String(basicInfo.mcpOAuthClientSecret ?? "").trim()) {
      return {
        mode: "error",
        description: tr("ppl.registerActivate.basic.errors.mcpOAuthClientSecretRequired", {
          defaultValue: "Client secret is required.",
        }),
      };
    }
    if (!String(basicInfo.mcpOAuthClientScope ?? "").trim()) {
      return {
        mode: "error",
        description: tr("ppl.registerActivate.basic.errors.mcpOAuthClientScopeRequired", {
          defaultValue: "Scope is required.",
        }),
      };
    }
    if (!String(basicInfo.mcpOAuthTokenUrl ?? "").trim()) {
      return {
        mode: "error",
        description: tr("ppl.registerActivate.basic.errors.mcpOAuthTokenUrlRequired", { defaultValue: "Token URL is required." }),
      };
    }
    return { mode: "call" };
  }
  if (t === "basic") {
    return {
      mode: "error",
      description: tr("ppl.registerActivate.basic.errors.mcpAuthenticationTypeUnsupported", {
        defaultValue: "Select a supported authentication type.",
      }),
    };
  }
  return {
    mode: "error",
    description: tr("ppl.registerActivate.packagedAgent.authUnknownType", {
      defaultValue: "Unsupported authentication type.",
    }),
  };
}

/** Non-empty credential check for Deployed Agent `createAgentAuthentication` (plain UI values, no encoding). */
function requireDeployedAuthCredentialRaw(value, tr, emptyMessageKey, emptyDefault) {
  const raw = String(value ?? "");
  if (!raw.trim()) {
    return { ok: false, message: tr(emptyMessageKey, { defaultValue: emptyDefault }) };
  }
  return { ok: true, value: raw };
}

function strTrimDeployedAuth(v) {
  return String(v ?? "").trim();
}

/** `deployment.agentAsA2A.server` from a manifest-like object (no mutation). */
function pickDeployedA2aServerObject(manifestMaybe) {
  if (!manifestMaybe || typeof manifestMaybe !== "object" || Array.isArray(manifestMaybe)) return null;
  const dep = manifestMaybe.deployment && typeof manifestMaybe.deployment === "object" ? manifestMaybe.deployment : null;
  const agentAsA2A = dep?.agentAsA2A && typeof dep.agentAsA2A === "object" && !Array.isArray(dep.agentAsA2A) ? dep.agentAsA2A : null;
  const server = agentAsA2A?.server && typeof agentAsA2A.server === "object" && !Array.isArray(agentAsA2A.server) ? agentAsA2A.server : null;
  return server;
}

/**
 * Deployed Agent + A2A only: `agentcardEndpoint` for PACKAGED_AGENT_CREATE_AGENT_AUTHENTICATION.
 * Reads `agent_card_path_url` (full URL) from the A2A config server object.
 */
function getDeployedAgentcardEndpointForAuthInput(basicInfo, mainManifestData, a2aConfigData) {
  if (!isDeployedAgentA2aProtocol(basicInfo)) return "";
  const serverFromUpload = pickDeployedA2aServerObject(a2aConfigData);
  const serverFromMain = pickDeployedA2aServerObject(mainManifestData);
  const server = serverFromUpload || serverFromMain;
  if (!server) return "";
  // Official template uses agent_card_path_url (full URL) — use it directly
  const agentCardPathUrl = strTrimDeployedAuth(server?.agent_card_path_url);
  if (agentCardPathUrl) return agentCardPathUrl;
  // Fallback: combine base_url + agent_card_path for older manifest formats
  const dep = mainManifestData?.deployment && typeof mainManifestData.deployment === "object" ? mainManifestData.deployment : null;
  const se = dep?.service_endpoint ?? dep?.serviceEndpoint;
  const baseUrl = se ? strTrimDeployedAuth(se.base_url ?? se.baseUrl) : "";
  const agentCardPath = strTrimDeployedAuth(server?.agent_card_path);
  if (!baseUrl || !agentCardPath) return "";
  return combineDeployedAgentEndpoint(baseUrl, agentCardPath);
}

/**
 * @returns {{ ok: true, input: object } | { ok: false, message: string }}
 */
function buildDeployedCreateAgentAuthenticationInput(basicInfo, agentId, tr, mainManifestData, a2aConfigData) {
  const agentName = String(basicInfo.name ?? "").trim();
  const idNum = agentId != null && Number.isFinite(Number(agentId)) ? Number(agentId) : null;
  const t = String(basicInfo.mcpAuthenticationType ?? "").trim();
  const agentcardEndpoint = getDeployedAgentcardEndpointForAuthInput(
    basicInfo,
    mainManifestData,
    a2aConfigData ?? mainManifestData
  );
  const empty = {
    agentType: "deployed",
    agentId: idNum,
    agentName: agentName || "",
    authType: t,
    token: "",
    username: "",
    password: "",
    clientId: "",
    clientSecret: "",
    clientScope: "",
    tokenEndpoint: "",
    agentcardEndpoint,
  };
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.JWT) {
    const cred = requireDeployedAuthCredentialRaw(
      basicInfo?.mcpJwtToken,
      tr,
      "ppl.registerActivate.basic.errors.mcpJwtTokenRequired",
      "JWT is required."
    );
    if (!cred.ok) return { ok: false, message: cred.message };
    return {
      ok: true,
      input: {
        ...empty,
        authType: "jwt",
        token: cred.value,
      },
    };
  }
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.API_KEY) {
    const cred = requireDeployedAuthCredentialRaw(
      basicInfo?.mcpBearerToken,
      tr,
      "ppl.registerActivate.basic.errors.mcpBearerTokenRequired",
      "Bearer token is required."
    );
    if (!cred.ok) return { ok: false, message: cred.message };
    return {
      ok: true,
      input: {
        ...empty,
        authType: "api_key",
        token: cred.value,
      },
    };
  }
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.BEARER) {
    const cred = requireDeployedAuthCredentialRaw(
      basicInfo?.mcpBearerToken,
      tr,
      "ppl.registerActivate.basic.errors.mcpBearerTokenRequired",
      "Bearer token is required."
    );
    if (!cred.ok) return { ok: false, message: cred.message };
    return {
      ok: true,
      input: {
        ...empty,
        authType: "bearer",
        token: cred.value,
      },
    };
  }
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.OAUTH) {
    const clientId = String(basicInfo?.mcpOAuthClientId ?? "");
    const clientSecret = String(basicInfo?.mcpOAuthClientSecret ?? "");
    const clientScope = String(basicInfo?.mcpOAuthClientScope ?? "");
    const tokenEndpoint = String(basicInfo?.mcpOAuthTokenUrl ?? "");
    const tokenType = mapDeployedOAuthTokenTypeForApi(basicInfo?.oauthTokenType);
    if (!clientId.trim()) {
      return {
        ok: false,
        message: tr("ppl.registerActivate.basic.errors.mcpOAuthClientIdRequired", { defaultValue: "Client ID is required." }),
      };
    }
    if (!clientSecret.trim()) {
      return {
        ok: false,
        message: tr("ppl.registerActivate.basic.errors.mcpOAuthClientSecretRequired", {
          defaultValue: "Client secret is required.",
        }),
      };
    }
    if (!clientScope.trim()) {
      return {
        ok: false,
        message: tr("ppl.registerActivate.basic.errors.mcpOAuthClientScopeRequired", {
          defaultValue: "Scope is required.",
        }),
      };
    }
    if (!tokenEndpoint.trim()) {
      return {
        ok: false,
        message: tr("ppl.registerActivate.basic.errors.mcpOAuthTokenUrlRequired", { defaultValue: "Token URL is required." }),
      };
    }
    return {
      ok: true,
      input: {
        ...((() => {
          const { token: _omitToken, ...oauthBase } = empty;
          return oauthBase;
        })()),
        authType: "oauth",
        tokenType,
        clientId,
        clientSecret,
        clientScope,
        tokenEndpoint,
      },
    };
  }
  return {
    ok: false,
    message: tr("ppl.registerActivate.packagedAgent.authUnknownType", {
      defaultValue: "Unsupported authentication type.",
    }),
  };
}


export function useDeployedAgentRegistration({
  tr,
  toast,
  navigate,
  contributeBasePath,
  validateValidationTab,
  validateBasicTab,
  validateRoiTab,
  getContext,
}) {
  /** Deployed validation passed when protocol-specific MCP/A2A validation succeeds. */
  const [deployedAgentValidatePassed, setDeployedAgentValidatePassed] = useState(false);
  const [deployedValidateDialogOpen, setDeployedValidateDialogOpen] = useState(false);
  const [deployedValidateDialog, setDeployedValidateDialog] = useState(INITIAL_DIALOG);
  /** From successful `createAgentAuthentication` (No-UI MCP/A2A); used to link auth after `addAgent`. */
  const deployedStoredAgentAuthenticationIdRef = useRef(null);

  // ---- Agent OAuth (User Token) popup flow state ----
  // True for the whole popup authentication lifecycle (login-URL generation -> popup open ->
  // waiting for the postMessage -> token callback). Used to disable the Authenticate button
  // and prevent duplicate clicks. Only a boolean STATUS is tracked here; no token is stored.
  const [agentAuthInProgress, setAgentAuthInProgress] = useState(false);
  // Synchronous guard (state updates are async) to reject duplicate Authenticate clicks.
  const agentAuthInProgressRef = useRef(false);
  // Holds the current popup window handle so it can be closed on unmount.
  const agentAuthPopupRef = useRef(null);
  // Holds the current cleanup function (message listener + timers) for unmount safety.
  const agentAuthCleanupRef = useRef(null);

  const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);

  const [createAgentAuthentication, { loading: createAgentAuthenticationLoading }] = useMutation(
    PACKAGED_AGENT_CREATE_AGENT_AUTHENTICATION
  );
  const [runAddAgent, { loading: addAgentLoading }] = useMutation(ADD_AGENT_MUTATION);
  const [addManifestToObjectStore, { loading: addManifestToObjectStoreLoading }] = useMutation(
    AGENT_ADD_MANIFEST_TO_OBJECT_STORE
  );
  const [updateAgentAuthentication, { loading: updateAgentAuthenticationLoading }] = useMutation(
    PACKAGED_AGENT_UPDATE_AGENT_AUTHENTICATION
  );
  const {
    data: fetchRuntimesQueryData,
    loading: fetchRuntimesLoading,
    error: fetchRuntimesError,
  } = useQuery(FETCH_RUNTIMES, {
    variables: { lang: selectedLanguage ?? "" },
    fetchPolicy: "network-only",
  });

  const [validateMCPAgent, {loading: validateMCPAgentLoading }] = useLazyQuery(VALIDATE_MCP_AGENT, {
    fetchPolicy: "no-cache",
  });

  const [validateA2aAgent, { loading: validateA2aAgentLoading }] = useLazyQuery(VALIDATE_A2A_AGENT, {
    fetchPolicy: "no-cache",
  });

  // Agent OAuth (User Token) popup flow: LOGIN_URL_GENERATION returns the external Agent
  // Keycloak login URL that is opened in the popup.
  const [userTokenGeneration, { loading: userTokenGenerationLoading }] = useLazyQuery(LOGIN_URL_GENERATION, {
    fetchPolicy: "no-cache",
  });

  // Agent OAuth (User Token) popup flow: USER_TOKEN_GENERATION exchanges the authorization code
  // (received via postMessage from the popup) for a token. Uses the existing Marketplace-
  // authenticated Apollo client. The returned token is never stored or assigned to keycloak.
  const [userTokenCallback, { loading: userTokenCallbackLoading }] = useLazyQuery(USER_TOKEN_GENERATION, {
    fetchPolicy: "no-cache",
  });

  const deployedRuntimesResolved = useMemo(() => {
    if (fetchRuntimesLoading) {
      return { options: [], fetchError: "", listEmpty: false };
    }
    if (fetchRuntimesError) {
      return {
        options: [],
        fetchError:
          fetchRuntimesError.message ||
          tr("ppl.registerActivate.runtime.errors.runtimesNetwork", {
            defaultValue: "Could not load runtimes.",
          }),
        listEmpty: false,
      };
    }
    const { fetchRuntimes: fr } = fetchRuntimesQueryData ?? {};
    if (fr == null || typeof fr !== "object") {
      return {
        options: [],
        fetchError: tr("ppl.registerActivate.runtime.errors.runtimesMalformed", {
          defaultValue: "Invalid or incomplete runtimes response.",
        }),
        listEmpty: false,
      };
    }
    const { statusCode, statusMessage, data: frData } = fr;
    const code = Number(statusCode);
    if (code !== 200) {
      return {
        options: [],
        fetchError:
          String(statusMessage ?? "").trim() ||
          tr("ppl.registerActivate.runtime.errors.runtimesFailed", {
            defaultValue: "Unable to load runtimes.",
          }),
        listEmpty: false,
      };
    }
    if (!Array.isArray(frData)) {
      return {
        options: [],
        fetchError: tr("ppl.registerActivate.runtime.errors.runtimesMalformed", {
          defaultValue: "Invalid or incomplete runtimes response.",
        }),
        listEmpty: false,
      };
    }
    const seenIds = new Set();
    const options = [];
    for (const row of frData) {
      if (row == null || typeof row !== "object") continue;
      const runtimeName = String(row.runtimeName ?? "").trim();
      if (!runtimeName) continue;
      const idRaw = row.runtimeId;
      const value = idRaw != null && String(idRaw).trim() !== "" ? String(idRaw) : runtimeName;
      if (seenIds.has(value)) continue;
      seenIds.add(value);
      options.push({ value, label: runtimeName, runtimeName });
    }
    return {
      options,
      fetchError: "",
      listEmpty: options.length === 0,
    };
  }, [fetchRuntimesQueryData, fetchRuntimesLoading, fetchRuntimesError, tr]);

  const clearDeployedValidatePassed = useCallback(() => {
    setDeployedAgentValidatePassed(false);
  }, []);

  const resetDeployedAgentGraphqlState = useCallback(() => {
    setDeployedAgentValidatePassed(false);
    setDeployedValidateDialogOpen(false);
    setDeployedValidateDialog(INITIAL_DIALOG);
    deployedStoredAgentAuthenticationIdRef.current = null;
  }, []);

  /**
   * Step 1 of the popup OAuth (User Token) flow: authenticate the external Agent Keycloak.
   *
   *   1. Validate ONLY the visible User Token fields (Client ID, Client Scope, Authorize URL,
   *      Client Secret, Token URL). No full Basic Info validation.
   *   2. Open the popup SYNCHRONOUSLY on the click (before any await) so the browser treats it as
   *      a user-initiated popup instead of a background tab, then navigate it to the login URL
   *      returned by LOGIN_URL_GENERATION.
   *   3. Receive the authorization code back on the SAME page via postMessage AND BroadcastChannel
   *      AND a localStorage `storage` event, so it works even if window.opener is lost.
   *   4. On receiving the code, store it in React state + mark the callback step (button -> Next).
   *      The token exchange happens later, on Next (runUserTokenCallbackExchange). This never
   *      touches the Marketplace Keycloak token/session and does not reload the main app.
   *
   * Robustness: prevents duplicate clicks, detects popup blocked/closed-early, times out, and
   * always removes the listeners + timers (also on component unmount).
   */
  const startAgentAuthentication = useCallback(async () => {
    const ctx = getContext();
    if (ctx.selectedMode !== "deployed") return;
    const { basicInfo, setBasicInfo, setActiveFormTab } = ctx;
    if (!isDeployedAgentOAuthUserTokenSelected(basicInfo)) return;

    // Prevent duplicate Authenticate clicks while a popup/auth is already running.
    if (agentAuthInProgressRef.current) return;

    // 1) Validate ONLY the User Token fields (before opening anything).
    const fieldCheck = validateUserTokenOAuthFields(basicInfo);
    if (!fieldCheck.ok) {
      const description =
        fieldCheck.reason === "clientId_missing"
          ? tr("ppl.registerActivate.basic.errors.oauthClientIdRequired", { defaultValue: "Client ID is required." })
          : fieldCheck.reason === "clientScope_missing"
            ? tr("ppl.registerActivate.basic.errors.oauthClientScopeRequired", { defaultValue: "Client Scope is required." })
            : fieldCheck.reason === "authorizeUrl_missing"
              ? tr("ppl.registerActivate.basic.errors.oauthAuthorizeUrlRequired", { defaultValue: "Authorize URL is required." })
              : fieldCheck.reason === "authorizeUrl_invalid"
                ? tr("ppl.registerActivate.basic.errors.oauthAuthorizeUrlInvalid", { defaultValue: "Authorize URL is not a valid URL." })
                : fieldCheck.reason === "clientSecret_missing"
                  ? tr("ppl.registerActivate.basic.errors.mcpOAuthClientSecretRequired", { defaultValue: "Client secret is required." })
                  : fieldCheck.reason === "tokenUrl_missing"
                    ? tr("ppl.registerActivate.basic.errors.mcpOAuthTokenUrlRequired", { defaultValue: "Token URL is required." })
                    : tr("ppl.registerActivate.basic.errors.userTokenTokenUrlInvalid", { defaultValue: "Token URL is not a valid URL." });
      toast({
        title: tr("ppl.registerActivate.packagedAgent.createAgentAuthFailed", { defaultValue: "Authentication could not be saved" }),
        description,
        variant: "destructive",
      });
      return;
    }

    // 2) Build the redirect URI (the popup callback route; contains no "#"). The SAME value is
    // reused for the token exchange on Next.
    const redirectUri = buildAgentAuthRedirectUri();
    if (!redirectUri) {
      deployedAgentApiToastFailed(
        toast,
        "",
        tr("ppl.registerActivate.basic.errors.userTokenRedirectUriMissing", {
          defaultValue: "Could not determine the redirect URL. Please reload and try again.",
        })
      );
      return;
    }

    const clientId = String(basicInfo?.mcpOAuthClientId ?? "").trim();

    // Clear any stale cross-tab signal from a previous attempt so the poll/listener below only
    // reacts to THIS authentication.
    try {
      window.localStorage.removeItem(AGENT_AUTH_STORAGE_KEY);
    } catch {
      // ignore
    }

    // Save the FULL Deployed Agent state to sessionStorage BEFORE opening the popup. window.open
    // copies the opener's sessionStorage into the new window at creation time, so saving first
    // lets the no-close fallback (the popup returning to Basic Info in its own tab) restore the
    // form and show "Next". Best-effort; the cross-tab path does not depend on it.
    try {
      const { internalHashRoute } = getOAuthRedirectParts();
      prepareUserTokenOAuthSession({
        basicInfo,
        manifestData: ctx.manifestData,
        uploadedManifestData: ctx.uploadedManifestData,
        manifestFileContent: ctx.manifestFileContent,
        additionalInfo: ctx.additionalInfo,
        catalogPolicy: ctx.catalogPolicy,
        validationForm: ctx.validationForm,
        returnToTab: "basic",
        postRestoreTab: "basic",
        redirectUri,
        internalHashRoute,
      });
    } catch {
      // Best-effort snapshot; the flow continues regardless.
    }

    // 3) Open the popup SYNCHRONOUSLY (blank) to preserve the click's user gesture, so the browser
    // opens a real popup (not a background tab) and keeps window.opener. It is navigated to the
    // login URL once LOGIN_URL_GENERATION resolves. If the browser blocked it, bail out now.
    const popup = openCenteredPopup("", AGENT_AUTH_POPUP_NAME);
    if (!popup) {
      clearDeployedAgentOAuthSession();
      deployedAgentApiToastFailed(
        toast,
        "",
        tr("ppl.registerActivate.basic.errors.userTokenPopupBlocked", {
          defaultValue: "The authentication popup was blocked. Please allow popups and try again.",
        })
      );
      return;
    }
    agentAuthPopupRef.current = popup;

    // Mark in-progress (synchronous ref + state for the button) to block duplicate clicks.
    agentAuthInProgressRef.current = true;
    setAgentAuthInProgress(true);
    const releaseInProgress = () => {
      agentAuthInProgressRef.current = false;
      setAgentAuthInProgress(false);
    };
    const closePopupSafely = () => {
      try {
        if (agentAuthPopupRef.current && !agentAuthPopupRef.current.closed) agentAuthPopupRef.current.close();
      } catch {
        // ignore
      }
    };

    // 4) Generate the Agent Keycloak login URL.
    let loginUrl = "";
    try {
      const result = await userTokenGeneration({
        variables: {
          authorizeUrl: String(basicInfo?.mcpOAuthAuthorizeUrl ?? "").trim(),
          clientId,
          redirectUri,
          scope: String(basicInfo?.mcpOAuthClientScope ?? "").trim() || undefined,
        },
      });
      if (result?.error) {
        releaseInProgress();
        closePopupSafely();
        deployedAgentApiToastFailed(
          toast,
          "",
          tr("ppl.registerActivate.basic.errors.userTokenGenerationFailed", { defaultValue: "Could not start authentication. Please try again." })
        );
        return;
      }
      loginUrl = result?.data?.tokenGeneration?.data || result?.data?.tokenGeneration;
    } catch {
      releaseInProgress();
      closePopupSafely();
      deployedAgentApiToastFailed(
        toast,
        "",
        tr("ppl.registerActivate.basic.errors.userTokenGenerationFailed", { defaultValue: "Could not start authentication. Please try again." })
      );
      return;
    }
    if (typeof loginUrl !== "string" || !isValidHttpUrl(loginUrl)) {
      releaseInProgress();
      closePopupSafely();
      deployedAgentApiToastFailed(
        toast,
        "",
        tr("ppl.registerActivate.basic.errors.userTokenLoginUrlMissing", { defaultValue: "Authentication URL was not returned. Please try again." })
      );
      return;
    }

    // 5) Navigate the already-open popup to the Agent Keycloak login URL.
    try {
      popup.location.href = loginUrl;
    } catch {
      // Some browsers disallow setting location on the popup once it is cross-origin; re-open by
      // the same window name as a fallback so the login still loads in that popup.
      try {
        window.open(loginUrl, AGENT_AUTH_POPUP_NAME);
      } catch {
        // ignore
      }
    }

    // 6) Listen for the result on the SAME page through every same-origin channel, so it works
    // whether or not window.opener survived: postMessage, BroadcastChannel, and storage event.
    let settled = false;
    let closedPoll = null;
    let closedGraceTimer = null;
    let timeoutId = null;
    let channel = null;
    let lsPoll = null;

    const cleanup = () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener("storage", onStorage);
      if (channel) {
        try {
          channel.close();
        } catch {
          // ignore
        }
        channel = null;
      }
      if (closedPoll) {
        clearInterval(closedPoll);
        closedPoll = null;
      }
      if (lsPoll) {
        clearInterval(lsPoll);
        lsPoll = null;
      }
      if (closedGraceTimer) {
        clearTimeout(closedGraceTimer);
        closedGraceTimer = null;
      }
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      try {
        window.localStorage.removeItem(AGENT_AUTH_STORAGE_KEY);
      } catch {
        // ignore
      }
      agentAuthCleanupRef.current = null;
      agentAuthPopupRef.current = null;
      agentAuthInProgressRef.current = false;
      setAgentAuthInProgress(false);
    };

    const finish = () => {
      settled = true;
      cleanup();
    };

    // Single place that consumes the { code | error } result, regardless of the channel it
    // arrived on. Guarded by `settled` so duplicate deliveries are ignored.
    const handleResult = ({ code, error }) => {
      if (settled) return;
      finish();
      closePopupSafely();
      // Snapshot / callback-result were only needed for a reload; clear them now.
      clearDeployedAgentOAuthSession();
      clearDeployedAgentOAuthCallbackResult();
      const errorText = String(error ?? "").trim();
      const authCode = String(code ?? "").trim();
      if (errorText) {
        if (typeof setBasicInfo === "function") {
          setBasicInfo((prev) => ({
            ...prev,
            agentAuthenticated: false,
          }));
        }
        deployedAgentApiToastFailed(
          toast,
          "",
          tr("ppl.registerActivate.basic.errors.userTokenCallbackFailed", { defaultValue: "Could not complete authentication. Please try again." })
        );
        return;
      }
      if (!authCode) {
        if (typeof setBasicInfo === "function") {
          setBasicInfo((prev) => ({
            ...prev,
            agentAuthenticated: false,
          }));
        }
        deployedAgentApiToastFailed(
          toast,
          "",
          tr("ppl.registerActivate.basic.errors.userTokenCodeMissing", { defaultValue: "Authorization code is missing. Please authenticate again." })
        );
        return;
      }
      // Store ONLY the code + mark the callback step so the button becomes "Next" on the SAME
      // page. The token exchange (USER_TOKEN_GENERATION) runs on Next.
      if (typeof setBasicInfo === "function") {
        setBasicInfo((prev) => ({
          ...prev,
          agentAuthenticated: false,
          userTokenAwaitingCallback: true,
          userTokenAuthCode: authCode,
          userTokenLoginRedirectUri: redirectUri,
        }));
      }
      if (typeof setActiveFormTab === "function") setActiveFormTab("basic");
    };

    function onMessage(event) {
      // Validate the origin BEFORE trusting a postMessage.
      if (!isTrustedAgentAuthOrigin(event.origin)) return;
      const data = event?.data;
      if (!data || data.type !== AGENT_AUTH_MESSAGE_TYPE) return;
      handleResult({ code: data.code, error: data.error });
    }

    function onStorage(event) {
      // Same-origin `storage` events fire in the opener tab when the callback writes the signal.
      if (event.key !== AGENT_AUTH_STORAGE_KEY || !event.newValue) return;
      let parsed = null;
      try {
        parsed = JSON.parse(event.newValue);
      } catch {
        parsed = null;
      }
      if (!parsed || parsed.type !== AGENT_AUTH_MESSAGE_TYPE) return;
      handleResult({ code: parsed.code, error: parsed.error });
    }

    window.addEventListener("message", onMessage);
    window.addEventListener("storage", onStorage);
    try {
      channel = new BroadcastChannel(AGENT_AUTH_CHANNEL_NAME);
      channel.onmessage = (ev) => {
        const d = ev?.data;
        if (d && d.type === AGENT_AUTH_MESSAGE_TYPE) handleResult({ code: d.code, error: d.error });
      };
    } catch {
      channel = null;
    }
    // Bulletproof cross-tab fallback: POLL localStorage in case the `storage` event and
    // BroadcastChannel message are both missed (some browsers under strict COOP). The callback
    // page writes AGENT_AUTH_STORAGE_KEY; this delivers the result to the ORIGINAL tab.
    lsPoll = setInterval(() => {
      if (settled) return;
      let raw = null;
      try {
        raw = window.localStorage.getItem(AGENT_AUTH_STORAGE_KEY);
      } catch {
        raw = null;
      }
      if (!raw) return;
      let parsed = null;
      try {
        parsed = JSON.parse(raw);
      } catch {
        parsed = null;
      }
      if (!parsed || parsed.type !== AGENT_AUTH_MESSAGE_TYPE) return;
      handleResult({ code: parsed.code, error: parsed.error });
    }, 500);
    agentAuthCleanupRef.current = cleanup;

    // Detect the popup being closed by the user before authentication completes. A short grace
    // delay avoids a false "closed" when the popup closes itself right after posting the result.
    closedPoll = setInterval(() => {
      if (settled || closedGraceTimer) return;
      if (popup.closed) {
        closedGraceTimer = setTimeout(() => {
          if (settled) return;
          finish();
          clearDeployedAgentOAuthSession();
          deployedAgentApiToastFailed(
            toast,
            "",
            tr("ppl.registerActivate.basic.errors.userTokenPopupClosed", {
              defaultValue: "Authentication window was closed before completing. Please try again.",
            })
          );
        }, 800);
      }
    }, 600);

    // Timeout handling: give up after AGENT_AUTH_POPUP_TIMEOUT_MS.
    timeoutId = setTimeout(() => {
      if (settled) return;
      finish();
      closePopupSafely();
      clearDeployedAgentOAuthSession();
      deployedAgentApiToastFailed(
        toast,
        "",
        tr("ppl.registerActivate.basic.errors.userTokenTimeout", {
          defaultValue: "Authentication timed out. Please try again.",
        })
      );
    }, AGENT_AUTH_POPUP_TIMEOUT_MS);
  }, [getContext, toast, tr, userTokenGeneration]);

  // Clean up any in-flight popup auth (listener/timers + popup) if the component unmounts.
  useEffect(() => {
    return () => {
      if (agentAuthCleanupRef.current) {
        agentAuthCleanupRef.current();
      }
      const popup = agentAuthPopupRef.current;
      if (popup && !popup.closed) {
        try {
          popup.close();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  /**
   * Step 2 of the popup OAuth (User Token) flow: exchange the authorization code for a token,
   * then persist authentication via createAgentAuthentication (OAuth + tokenType=user-token).
   * Runs when the button is "Next" (userTokenAwaitingCallback). Uses the SAME redirectUri that
   * LOGIN_URL_GENERATION used. The access token is only used as callback success confirmation and
   * is never stored in browser storage or assigned to the Marketplace keycloak instance.
   */
  const runUserTokenCallbackExchange = useCallback(async () => {
    const ctx = getContext();
    if (ctx.selectedMode !== "deployed") return;
    const { basicInfo, setBasicInfo, setActiveFormTab, agentId, manifestData, uploadedManifestData } = ctx;
    const code = String(basicInfo?.userTokenAuthCode ?? "").trim();
    const callbackVars = extractUserTokenCallbackApiVariables(basicInfo, code);
    const callbackCheck = validateUserTokenCallbackFields(callbackVars);
    if (!callbackCheck.ok) {
      const reason = callbackCheck.reason;
      const description =
        reason === "code_missing"
          ? tr("ppl.registerActivate.basic.errors.userTokenCodeMissing", { defaultValue: "Authorization code is missing. Please authenticate again." })
          : reason === "tokenUrl_missing"
            ? tr("ppl.registerActivate.basic.errors.mcpOAuthTokenUrlRequired", { defaultValue: "Token URL is required." })
            : reason === "tokenUrl_invalid"
              ? tr("ppl.registerActivate.basic.errors.userTokenTokenUrlInvalid", { defaultValue: "Token URL is not a valid URL." })
              : reason === "clientId_missing"
                ? tr("ppl.registerActivate.basic.errors.oauthClientIdRequired", { defaultValue: "Client ID is required." })
                : reason === "clientSecret_missing"
                  ? tr("ppl.registerActivate.basic.errors.mcpOAuthClientSecretRequired", { defaultValue: "Client secret is required." })
                  : tr("ppl.registerActivate.basic.errors.userTokenRedirectUriMissing", { defaultValue: "Could not determine the redirect URL. Please reload and try again." });
      deployedAgentApiToastFailed(toast, "", description);
      return;
    }
    try {
      const callbackResult = await userTokenCallback({ variables: callbackVars });
      if (callbackResult?.error) {
        if (typeof setBasicInfo === "function") setBasicInfo((prev) => ({ ...prev, agentAuthenticated: false, userTokenAccessToken: "" }));
        deployedAgentApiToastFailed(
          toast,
          "",
          tr("ppl.registerActivate.basic.errors.userTokenCallbackFailed", { defaultValue: "Could not complete authentication. Please try again." })
        );
        return;
      }
      // Success ONLY when an access token is present. The token is never displayed, stored in
      // browser storage, or assigned to the Marketplace keycloak instance.
      const accessToken = String(callbackResult?.data?.tokenCallback?.accessToken ?? "").trim();
      if (!accessToken) {
        if (typeof setBasicInfo === "function") setBasicInfo((prev) => ({ ...prev, agentAuthenticated: false, userTokenAccessToken: "" }));
        deployedAgentApiToastFailed(
          toast,
          "",
          tr("ppl.registerActivate.basic.errors.userTokenAccessTokenMissing", { defaultValue: "Access token was not received." })
        );
        return;
      }

      const pre = deployedCreateAgentAuthenticationPrecheck(basicInfo, tr, manifestData, uploadedManifestData);
      if (pre.mode === "error") {
        toast({
          title: tr("ppl.registerActivate.packagedAgent.createAgentAuthFailed", {
            defaultValue: "Authentication could not be saved",
          }),
          description: pre.description,
          variant: "destructive",
        });
        return;
      }

      if (pre.mode === "skip") {
        toast({
          title: tr("ppl.registerActivate.packagedAgent.createAgentAuthFailed", {
            defaultValue: "Authentication could not be saved",
          }),
          description: tr("ppl.registerActivate.basic.errors.mcpAuthenticationTypeRequired", {
            defaultValue: "Authentication type is required.",
          }),
          variant: "destructive",
        });
        return;
      }

      const built = buildDeployedCreateAgentAuthenticationInput(
        basicInfo,
        agentId,
        tr,
        manifestData,
        uploadedManifestData
      );
      if (!built.ok) {
        toast({
          title: tr("ppl.registerActivate.packagedAgent.createAgentAuthFailed", {
            defaultValue: "Authentication could not be saved",
          }),
          description: built.message,
          variant: "destructive",
        });
        return;
      }

      const { data: authData, errors: authErrors } = await createAgentAuthentication({
        variables: { input: built.input },
      });
      if (authErrors?.length) {
        deployedAgentApiToastFailed(
          toast,
          "",
          tr("ppl.registerActivate.packagedAgent.createAgentAuthNoResponse", {
            defaultValue: "No response from server.",
          })
        );
        return;
      }
      const authPayload = authData?.createAgentAuthentication;
      if (authPayload == null || typeof authPayload !== "object") {
        deployedAgentApiToastFailed(
          toast,
          "",
          tr("ppl.registerActivate.packagedAgent.createAgentAuthNoResponse", {
            defaultValue: "No response from server.",
          })
        );
        return;
      }
      const authCode = Number(authPayload.statusCode);
      if (authCode !== 200) {
        deployedAgentApiToastFailed(
          toast,
          authPayload.statusMessage,
          tr("ppl.registerActivate.packagedAgent.createAgentAuthRejected", {
            defaultValue: "Authentication was not accepted.",
          })
        );
        return;
      }

      const parsedAuthenticationId = parseDeployedAgentAuthenticationIdFromResponse(authPayload);
      deployedStoredAgentAuthenticationIdRef.current =
        parsedAuthenticationId != null && Number.isFinite(Number(parsedAuthenticationId))
          ? parsedAuthenticationId
          : null;

      if (typeof setBasicInfo === "function") {
        setBasicInfo((prev) => ({
          ...prev,
          agentAuthenticated: true,
          userTokenAwaitingCallback: false,
          userTokenAuthCode: "",
          userTokenAccessToken: accessToken,
        }));
      }

      clearDeployedAgentOAuthCallbackResult();
      setDeployedValidateDialog({
        variant: "success",
        title: tr("ppl.registerActivate.basic.userToken.authSuccessTitle", { defaultValue: "Authentication successful" }),
        description: tr("ppl.registerActivate.basic.userToken.authSuccessDesc", {
          defaultValue: "Agent authentication completed successfully.",
        }),
        bullets: [],
        sections: [],
        tokenValue: "",
        tokenCopyEnabled: false,
        closeLabel: tr("common.ok", { defaultValue: "Ok" }),
      });
      setDeployedValidateDialogOpen(true);
      if (typeof setActiveFormTab === "function") setActiveFormTab("additional-info");
    } catch {
      if (typeof setBasicInfo === "function") setBasicInfo((prev) => ({ ...prev, agentAuthenticated: false, userTokenAccessToken: "" }));
      deployedAgentApiToastFailed(
        toast,
        "",
        tr("ppl.registerActivate.basic.errors.userTokenCallbackFailed", { defaultValue: "Could not complete authentication. Please try again." })
      );
    }
  }, [createAgentAuthentication, getContext, toast, tr, userTokenCallback]);

  const runDeployedBasicNextStep = useCallback(async () => {
    const ctx = getContext();
    if (ctx.selectedMode !== "deployed") return;
    const { basicInfo, setActiveFormTab, agentId, manifestData, a2aConfigData } = ctx;
    // OAuth -> User Token: two-step popup flow. Does NOT run full Basic Info validation and does
    // NOT call the Service Account Token save API. Never touches the Marketplace Keycloak token.
    if (isDeployedAgentOAuthUserTokenSelected(basicInfo)) {
      // Callback step: code already received via the popup message (or restored from the no-opener
      // fallback). Exchange it for a token, then create auth with tokenType=user-token.
      if (basicInfo?.userTokenAwaitingCallback === true) {
        await runUserTokenCallbackExchange();
        return;
      }
      // Login step: open the popup and authenticate.
      await startAgentAuthentication();
      return;
    }
    if (!validateBasicTab()) return;
    const needsAuthSave =
      isDeployedAgentMcpProtocol(basicInfo) || isDeployedAgentA2aProtocol(basicInfo);
    if (!needsAuthSave) {
      setActiveFormTab("additional-info");
      return;
    }
    const pre = deployedCreateAgentAuthenticationPrecheck(basicInfo, tr, manifestData, a2aConfigData);
    if (pre.mode === "error") {
      toast({
        title: tr("ppl.registerActivate.packagedAgent.createAgentAuthFailed", {
          defaultValue: "Authentication could not be saved",
        }),
        description: pre.description,
        variant: "destructive",
      });
      return;
    }
    if (pre.mode === "skip") {
      toast({
        title: tr("ppl.registerActivate.packagedAgent.createAgentAuthFailed", {
          defaultValue: "Authentication could not be saved",
        }),
        description: tr("ppl.registerActivate.basic.errors.mcpAuthenticationTypeRequired", {
          defaultValue: "Authentication type is required.",
        }),
        variant: "destructive",
      });
      return;
    }
    const built = buildDeployedCreateAgentAuthenticationInput(basicInfo, agentId, tr, manifestData, a2aConfigData);
    if (!built.ok) {
      toast({
        title: tr("ppl.registerActivate.packagedAgent.createAgentAuthFailed", {
          defaultValue: "Authentication could not be saved",
        }),
        description: built.message,
        variant: "destructive",
      });
      return;
    }
    try {
      const { data: authData, errors: authErrors } = await createAgentAuthentication({
        variables: { input: built.input },
      });
      if (authErrors?.length) {
        deployedAgentApiToastFailed(
          toast,
          "",
          tr("ppl.registerActivate.packagedAgent.createAgentAuthNoResponse", {
            defaultValue: "No response from server.",
          })
        );
        return;
      }
      const authPayload = authData?.createAgentAuthentication;
      if (authPayload == null || typeof authPayload !== "object") {
        deployedAgentApiToastFailed(
          toast,
          "",
          tr("ppl.registerActivate.packagedAgent.createAgentAuthNoResponse", {
            defaultValue: "No response from server.",
          })
        );
        return;
      }
      const authCode = Number(authPayload.statusCode);
      if (authCode !== 200) {
        deployedAgentApiToastFailed(
          toast,
          authPayload.statusMessage,
          tr("ppl.registerActivate.packagedAgent.createAgentAuthRejected", {
            defaultValue: "Authentication was not accepted.",
          })
        );
        return;
      }
      const parsedAuthenticationId = parseDeployedAgentAuthenticationIdFromResponse(authPayload);
      deployedStoredAgentAuthenticationIdRef.current =
        parsedAuthenticationId != null && Number.isFinite(Number(parsedAuthenticationId))
          ? parsedAuthenticationId
          : null;
      deployedAgentApiToastSuccess(
        toast,
        authPayload.statusMessage,
        tr("ppl.registerActivate.packagedAgent.createAgentAuthSavedGeneric", {
          defaultValue: "Authentication saved successfully.",
        })
      );
      setActiveFormTab("additional-info");
    } catch (authErr) {
      deployedAgentApiToastFailed(
        toast,
        "",
        tr("ppl.registerActivate.packagedAgent.createAgentAuthRejected", {
          defaultValue: "Authentication was not accepted.",
        })
      );
    }
  }, [createAgentAuthentication, getContext, tr, toast, validateBasicTab, startAgentAuthentication, runUserTokenCallbackExchange]);

  const handleDeployedMcpValidate = useCallback(async () => {
    const ctxPre = getContext();
    if (ctxPre.selectedMode !== "deployed") return;
    if (!isDeployedAgentMcpProtocol(ctxPre.basicInfo)) return;
    if (!validateBasicTab()) return;
    if (!validateValidationTab()) return;

    const { manifestData, uploadedManifestData, manifestFileContent, basicInfo, roiValue, additionalInfo, catalogPolicy, validationForm } = ctxPre;
    let uploadedManifest = manifestData;
    if ((!uploadedManifest || typeof uploadedManifest !== "object" || Array.isArray(uploadedManifest)) &&
      uploadedManifestData &&
      typeof uploadedManifestData === "object" &&
      !Array.isArray(uploadedManifestData)) {
      uploadedManifest = uploadedManifestData;
    }
    if (
      (!uploadedManifest || typeof uploadedManifest !== "object" || Array.isArray(uploadedManifest)) &&
      String(manifestFileContent || "").trim()
    ) {
      try {
        const parsedFromFile = parseDeployedManifestFileContent(manifestFileContent);
        if (parsedFromFile && typeof parsedFromFile === "object" && !Array.isArray(parsedFromFile)) {
          uploadedManifest = parsedFromFile;
        }
      } catch {
        // keep current manifest selection; manifest null check below will handle errors
      }
    }
    if (!uploadedManifest || typeof uploadedManifest !== "object" || Array.isArray(uploadedManifest)) {
      setDeployedAgentValidatePassed(false);
      const desc = tr("ppl.registerActivate.deployedUiValidate.noManifest", {
        defaultValue: "Manifest data is missing or invalid. Load a manifest from the Technical tab.",
      });
      setDeployedValidateDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        bullets: [],
      });
      setDeployedValidateDialogOpen(true);
      toast({
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        variant: "destructive",
      });
      return;
    }

    const uploadedMcpConfig = basicInfo?.mcpAgentJsonData;
    if (!uploadedMcpConfig || typeof uploadedMcpConfig !== "object" || Array.isArray(uploadedMcpConfig)) {
      setDeployedAgentValidatePassed(false);
      const pre = deployedValidationMcpPrecheckDialog("missing_mcp_json", tr);
      setDeployedValidateDialog({
        variant: "destructive",
        title: pre.title,
        description: pre.description,
        bullets: pre.bullets,
      });
      setDeployedValidateDialogOpen(true);
      toast({
        title: pre.title,
        description: pre.description,
        variant: "destructive",
      });
      return;
    }

    const manifestSourceForUiEdits =
      basicInfo?.mcpAuthenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.JWT
        ? prepareDeployedManifestSourceForJwtMcpValidate(uploadedManifest)
        : uploadedManifest;
    const mergedForValidate = buildDeployedFinalManifest(
      manifestSourceForUiEdits,
      { basicInfo, roiValue, additionalInfo, catalogPolicy, validationForm },
      { includeMcpClientConfig: true }
    );
    if (!mergedForValidate) {
      setDeployedAgentValidatePassed(false);
      const desc = tr("ppl.registerActivate.deployedUiValidate.noManifest", {
        defaultValue: "Manifest data is missing or invalid. Load a manifest from the Technical tab.",
      });
      setDeployedValidateDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        bullets: [],
      });
      setDeployedValidateDialogOpen(true);
      toast({
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        variant: "destructive",
      });
      return;
    }
    const manifestForApi = normalizeManifestForMcpValidate(mergedForValidate);

    if (typeof process !== "undefined" && process.env && process.env.NODE_ENV === "development") {
      console.debug("[validateDeployedAgent] MCP uploaded manifest + mcpConfig", {
        manifest: manifestForApi,
        mcpConfig: uploadedMcpConfig,
      });
    }
    const hostedResultMcp = buildHostedManifestJsonForObjectStore(manifestForApi, { assetType: "deployed", contributionType: "Deployed" });
    if (!hostedResultMcp.ok) {
      setDeployedAgentValidatePassed(false);
      const desc = tr("ppl.registerActivate.deployedNoUiValidate.badPayload", {
        defaultValue: "Could not serialize manifest or MCP config for validation.",
      });
      setDeployedValidateDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        bullets: [],
      });
      setDeployedValidateDialogOpen(true);
      toast({
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        variant: "destructive",
      });
      return;
    }
    let manifestFile;
    let mcpManifestFile;
    try {
      const mcpConfigForApi = JSON.parse(JSON.stringify(uploadedMcpConfig));
      if (mcpConfigForApi?.deployment?.agentAsMCP != null) {
        const rawEnabled = mcpConfigForApi.deployment.agentAsMCP.enabled;
        if (typeof rawEnabled !== "boolean") {
          const s = String(rawEnabled ?? "").trim().toLowerCase();
          mcpConfigForApi.deployment.agentAsMCP.enabled =
            s === "" || s === "true" || s === "1" || s === "yes";
        }
      }
      manifestFile = new File(
        [hostedResultMcp.manifestJson],
        "hostedagentmanifesttemplate.json",
        { type: "application/json" }
      );
      mcpManifestFile = new File(
        [JSON.stringify(mcpConfigForApi, null, 2)],
        "mcp-manifest.json",
        { type: "application/json" }
      );
    } catch {
      setDeployedAgentValidatePassed(false);
      const desc = tr("ppl.registerActivate.deployedNoUiValidate.badPayload", {
        defaultValue: "Could not serialize manifest or MCP config for validation.",
      });
      setDeployedValidateDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        bullets: [],
      });
      setDeployedValidateDialogOpen(true);
      toast({
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        variant: "destructive",
      });
      return;
    }
    try {
      const { data, error: gqlErr } = await validateMCPAgent({
        variables: { manifestFile, mcpManifestFile },
      });
      if (gqlErr) {
        setDeployedAgentValidatePassed(false);
        const genericNetwork = tr("ppl.registerActivate.deployedUiValidate.networkError", { defaultValue: "Request failed." });
        setDeployedValidateDialog({
          variant: "destructive",
          title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
          description: genericNetwork,
          bullets: [],
        });
        setDeployedValidateDialogOpen(true);
        deployedAgentApiToastFailed(toast, "", genericNetwork);
        return;
      }
      const result = data?.validateMcpAgent;
      if (!result || typeof result !== "object") {
        setDeployedAgentValidatePassed(false);
        setDeployedValidateDialog({
          variant: "destructive",
          title: tr("ppl.registerActivate.deployedMcpValidate.failTitle", { defaultValue: "MCP Validation Failed" }),
          description: tr("ppl.registerActivate.deployedUiValidate.emptyResponse", {
            defaultValue: "No response from validation service.",
          }),
          bullets: [],
          sections: [],
        });
        setDeployedValidateDialogOpen(true);
        toast({
          title: tr("ppl.registerActivate.deployedMcpValidate.failTitle", { defaultValue: "MCP Validation Failed" }),
          description: tr("ppl.registerActivate.deployedUiValidate.emptyResponse", {
            defaultValue: "No response from validation service.",
          }),
          variant: "destructive",
        });
        return;
      }
      const statusCode = result?.statusCode;
      const statusMessage = String(result?.statusMessage || "").trim();
      const httpOk = Number(statusCode) === 200;
      const success = httpOk;
      setDeployedAgentValidatePassed(success);
      if (success) {
        const desc = statusMessage || tr("ppl.registerActivate.deployedMcpValidate.noStatusMsg", { defaultValue: "MCP validation completed." });
        setDeployedValidateDialog({
          variant: "success",
          title: tr("ppl.registerActivate.deployedMcpValidate.successTitle", { defaultValue: "MCP Validation Successful" }),
          description: desc,
          bullets: [],
          sections: [],
        });
        setDeployedValidateDialogOpen(true);
        deployedAgentApiToastSuccess(toast, statusMessage, desc);
        return;
      }
      const failDesc = statusMessage || tr("ppl.registerActivate.deployedMcpValidate.noStatusMsg", { defaultValue: "MCP validation completed." });
      let mcpResponseData = result?.data;
      if (typeof mcpResponseData === "string") {
        try { mcpResponseData = JSON.parse(mcpResponseData); } catch { mcpResponseData = null; }
      }
      const mcpErrors = Array.isArray(mcpResponseData?.errors) ? mcpResponseData.errors.map(String).filter(Boolean) : [];
      const mcpWarnings = Array.isArray(mcpResponseData?.warnings) ? mcpResponseData.warnings.map(String).filter(Boolean) : [];
      const mcpSuggestions = Array.isArray(mcpResponseData?.suggestions) ? mcpResponseData.suggestions.map(String).filter(Boolean) : [];
      const mcpSections = [];
      if (mcpErrors.length > 0) mcpSections.push({ label: tr("ppl.registerActivate.deployedMcpValidate.errorsLabel", { defaultValue: "Errors" }), items: mcpErrors });
      if (mcpWarnings.length > 0) mcpSections.push({ label: tr("ppl.registerActivate.deployedMcpValidate.warningsLabel", { defaultValue: "Warnings" }), items: mcpWarnings });
      if (mcpSuggestions.length > 0) mcpSections.push({ label: tr("ppl.registerActivate.deployedMcpValidate.suggestionsLabel", { defaultValue: "Recommended Actions" }), items: mcpSuggestions });
      setDeployedValidateDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployedMcpValidate.failTitle", { defaultValue: "MCP Validation Failed" }),
        description: failDesc,
        bullets: [],
        sections: mcpSections,
      });
      setDeployedValidateDialogOpen(true);
      deployedAgentApiToastFailed(toast, statusMessage, failDesc);
    } catch (e) {
      setDeployedAgentValidatePassed(false);
      const msg = tr("ppl.registerActivate.deployedUiValidate.unexpectedError", { defaultValue: "Something went wrong." });
      setDeployedValidateDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployedMcpValidate.failTitle", { defaultValue: "MCP Validation Failed" }),
        description: msg,
        bullets: [],
        sections: [],
      });
      setDeployedValidateDialogOpen(true);
      deployedAgentApiToastFailed(toast, "", msg);
    }
  }, [getContext, validateBasicTab, validateValidationTab, validateMCPAgent, tr, toast]);

  const handleDeployedA2aValidate = useCallback(async () => {
    const ctxPre = getContext();
    if (ctxPre.selectedMode !== "deployed") return;
    if (!isDeployedAgentA2aProtocol(ctxPre.basicInfo)) return;
    if (!validateBasicTab()) return;
    if (!validateValidationTab()) return;

    const { manifestData, a2aConfigData, basicInfo, roiValue, additionalInfo, catalogPolicy, validationForm } = ctxPre;
    const uploadedManifest = manifestData;
    if (!uploadedManifest || typeof uploadedManifest !== "object" || Array.isArray(uploadedManifest)) {
      setDeployedAgentValidatePassed(false);
      const desc = tr("ppl.registerActivate.deployedUiValidate.noManifest", {
        defaultValue: "Manifest data is missing or invalid. Load a manifest from the Technical tab.",
      });
      setDeployedValidateDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        bullets: [],
      });
      setDeployedValidateDialogOpen(true);
      toast({
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        variant: "destructive",
      });
      return;
    }

    const uploadedA2a = getUploadedA2aConfigForValidate(a2aConfigData);
    if (!uploadedA2a.ok) {
      setDeployedAgentValidatePassed(false);
      const description = deployedValidationA2aPrecheckDescription(uploadedA2a.reason, tr);
      const title = tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" });
      setDeployedValidateDialog({
        variant: "destructive",
        title,
        description,
        bullets: [],
      });
      setDeployedValidateDialogOpen(true);
      toast({ title, description, variant: "destructive" });
      return;
    }

    const mergedForValidate = buildDeployedFinalManifest(
      uploadedManifest,
      { basicInfo, roiValue, additionalInfo, catalogPolicy, validationForm }
    );
    if (!mergedForValidate) {
      setDeployedAgentValidatePassed(false);
      const desc = tr("ppl.registerActivate.deployedUiValidate.noManifest", {
        defaultValue: "Manifest data is missing or invalid. Load a manifest from the Technical tab.",
      });
      setDeployedValidateDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        bullets: [],
      });
      setDeployedValidateDialogOpen(true);
      toast({
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        variant: "destructive",
      });
      return;
    }
    const missing = getDeployedUploadedManifestMissingFields(mergedForValidate);
    if (missing?.length) {
      setDeployedAgentValidatePassed(false);
      const detail = missing.join("; ");
      const desc = tr("ppl.registerActivate.deployedUiValidate.incompleteManifestDetail", {
        defaultValue: "Manifest is missing required fields for validation: {{fields}}",
        fields: detail,
      });
      setDeployedValidateDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        bullets: missing.map((m) => String(m)),
      });
      setDeployedValidateDialogOpen(true);
      toast({
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        variant: "destructive",
      });
      return;
    }
    const uploadedA2aConfig = uploadedA2a.a2aConfig;
    const hostedResultA2a = buildHostedManifestJsonForObjectStore(mergedForValidate, { assetType: "deployed", contributionType: "Deployed" });
    if (!hostedResultA2a.ok) {
      setDeployedAgentValidatePassed(false);
      const desc = tr("ppl.registerActivate.deployedNoUiValidate.badPayload", {
        defaultValue: "Could not serialize manifest or A2A config for validation.",
      });
      setDeployedValidateDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        bullets: [],
      });
      setDeployedValidateDialogOpen(true);
      toast({
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        variant: "destructive",
      });
      return;
    }
    let manifestFile;
    let a2aManifestFile;
    try {
      const a2aConfigForApi = JSON.parse(JSON.stringify(uploadedA2aConfig));
      if (a2aConfigForApi?.deployment?.agentAsA2A != null) {
        const rawEnabled = a2aConfigForApi.deployment.agentAsA2A.enabled;
        if (typeof rawEnabled !== "boolean") {
          const s = String(rawEnabled ?? "").trim().toLowerCase();
          a2aConfigForApi.deployment.agentAsA2A.enabled =
            s === "" || s === "true" || s === "1" || s === "yes";
        }
      }
      manifestFile = new File(
        [hostedResultA2a.manifestJson],
        "hostedagentmanifesttemplate.json",
        { type: "application/json" }
      );
      a2aManifestFile = new File(
        [JSON.stringify(a2aConfigForApi, null, 2)],
        "a2a-manifest.json",
        { type: "application/json" }
      );
    } catch {
      setDeployedAgentValidatePassed(false);
      const desc = tr("ppl.registerActivate.deployedNoUiValidate.badPayload", {
        defaultValue: "Could not serialize manifest or A2A config for validation.",
      });
      setDeployedValidateDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        bullets: [],
      });
      setDeployedValidateDialogOpen(true);
      toast({
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        variant: "destructive",
      });
      return;
    }
    if (typeof process !== "undefined" && process.env && process.env.NODE_ENV === "development") {
      console.debug("[validateDeployedAgent][A2A] invocation route", {
        uploadedMainManifestRoute: getDeployedUploadedMainManifestInvocationRoute(mergedForValidate),
        finalPayloadInvocationRoute: String(mergedForValidate?.deployment?.invocation_endpoint?.route ?? "").trim(),
      });
    }

    // OAuth User Token runtime validation requires the exchanged access token. Block the A2A
    // validation call when the User Token has not been authenticated yet.
    const isUserTokenA2aFlow = isDeployedAgentOAuthUserTokenSelected(basicInfo);
    const userTokenAccessToken = String(basicInfo?.userTokenAccessToken ?? "").trim();
    if (isUserTokenA2aFlow && !userTokenAccessToken) {
      setDeployedAgentValidatePassed(false);
      const title = tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" });
      const description = tr("ppl.registerActivate.basic.errors.userTokenAuthenticateBeforeValidate", {
        defaultValue: "Please authenticate the user token before validating the A2A agent.",
      });
      setDeployedValidateDialog({
        variant: "destructive",
        title,
        description,
        bullets: [],
      });
      setDeployedValidateDialogOpen(true);
      toast({ title, description, variant: "destructive" });
      return;
    }

    try {
      // Pass the exchanged access token ONLY for the OAuth User Token A2A flow. Other flows
      // (Service Account Token, non-OAuth) omit token entirely; the query variable is nullable.
      const a2aValidationToken = isUserTokenA2aFlow ? userTokenAccessToken : undefined;
      const { data, error: gqlErr } = await validateA2aAgent({
        variables: {
          a2aConfig: a2aManifestFile,
          manifestFile,
          ...(a2aValidationToken ? { token: a2aValidationToken } : {}),
        },
      });
      if (gqlErr) {
        setDeployedAgentValidatePassed(false);
        const genericNetwork = tr("ppl.registerActivate.deployedUiValidate.networkError", { defaultValue: "Request failed." });
        setDeployedValidateDialog({
          variant: "destructive",
          title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
          description: genericNetwork,
          bullets: [],
        });
        setDeployedValidateDialogOpen(true);
        deployedAgentApiToastFailed(toast, "", genericNetwork);
        return;
      }
      const result = data?.validateA2AAgent;
      if (!result || typeof result !== "object") {
        setDeployedAgentValidatePassed(false);
        setDeployedValidateDialog({
          variant: "destructive",
          title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
          description: tr("ppl.registerActivate.deployedUiValidate.emptyResponse", {
            defaultValue: "No response from validation service.",
          }),
          bullets: [],
        });
        setDeployedValidateDialogOpen(true);
        toast({
          title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
          description: tr("ppl.registerActivate.deployedUiValidate.emptyResponse", {
            defaultValue: "No response from validation service.",
          }),
          variant: "destructive",
        });
        return;
      }
      const statusCode = result?.statusCode;
      const statusMessage = String(result?.statusMessage || "").trim();
      const httpOk = Number(statusCode) === 200;
      const success = httpOk;
      setDeployedAgentValidatePassed(success);
      if (success) {
        const desc =
          statusMessage ||
          tr("ppl.registerActivate.deployedUiValidate.successDesc", {
            defaultValue: "You can submit to register the deployed agent.",
          });
        setDeployedValidateDialog({
          variant: "success",
          title: tr("ppl.registerActivate.deployedNoUiValidate.successTitle", { defaultValue: "Agent validated successfully" }),
          description: desc,
          bullets: [],
          sections: [],
        });
        setDeployedValidateDialogOpen(true);
        deployedAgentApiToastSuccess(
          toast,
          statusMessage,
          tr("ppl.registerActivate.deployedUiValidate.successDesc", {
            defaultValue: "You can submit to register the deployed agent.",
          })
        );
        return;
      }
      const failDesc =
        statusMessage ||
        tr("ppl.registerActivate.deployedUiValidate.errorDesc", {
          defaultValue: "Validation did not succeed.",
        });
      let a2aResponseData = result?.data;
      if (typeof a2aResponseData === "string") {
        try { a2aResponseData = JSON.parse(a2aResponseData); } catch { a2aResponseData = null; }
      }
      const a2aErrors = Array.isArray(a2aResponseData?.errors) ? a2aResponseData.errors.map(String).filter(Boolean) : [];
      const a2aWarnings = Array.isArray(a2aResponseData?.warnings) ? a2aResponseData.warnings.map(String).filter(Boolean) : [];
      const a2aSuggestions = Array.isArray(a2aResponseData?.suggestions) ? a2aResponseData.suggestions.map(String).filter(Boolean) : [];
      const a2aSections = [];
      if (a2aErrors.length > 0) a2aSections.push({ label: tr("ppl.registerActivate.deployedA2aValidate.errorsLabel", { defaultValue: "Errors" }), items: a2aErrors });
      if (a2aWarnings.length > 0) a2aSections.push({ label: tr("ppl.registerActivate.deployedA2aValidate.warningsLabel", { defaultValue: "Warnings" }), items: a2aWarnings });
      if (a2aSuggestions.length > 0) a2aSections.push({ label: tr("ppl.registerActivate.deployedA2aValidate.suggestionsLabel", { defaultValue: "Recommended Actions" }), items: a2aSuggestions });
      setDeployedValidateDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: failDesc,
        bullets: [],
        sections: a2aSections,
      });
      setDeployedValidateDialogOpen(true);
      deployedAgentApiToastFailed(
        toast,
        statusMessage,
        tr("ppl.registerActivate.deployedUiValidate.errorDesc", {
          defaultValue: "Validation did not succeed.",
        })
      );
    } catch (e) {
      setDeployedAgentValidatePassed(false);
      const msg = tr("ppl.registerActivate.deployedUiValidate.unexpectedError", { defaultValue: "Something went wrong." });
      setDeployedValidateDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: msg,
        bullets: [],
        sections: [],
      });
      setDeployedValidateDialogOpen(true);
      deployedAgentApiToastFailed(toast, "", msg);
    }
  }, [getContext, validateBasicTab, validateValidationTab, validateA2aAgent, tr, toast]);

  const handleDeployedSubmitContribution = useCallback(async () => {
      if (addAgentLoading || addManifestToObjectStoreLoading || updateAgentAuthenticationLoading) return;
      const ctx0 = getContext();
      if (ctx0.selectedMode !== "deployed") return;
      if (
        (isDeployedAgentMcpProtocol(ctx0.basicInfo) || isDeployedAgentA2aProtocol(ctx0.basicInfo)) &&
        !deployedAgentValidatePassed
      )
        return;
      if (!validateBasicTab()) return;
      if (!validateRoiTab()) return;
      if (!validateValidationTab()) return;
      const ctx = ctx0;
      const {
        manifestData,
        basicInfo,
        roiValue,
        additionalInfo,
        catalogPolicy,
        validationForm,
        selectedDepartmentApiId,
        contributionId,
        agentId,
        roiEstimates,
        userEmail,
        userUsername,
        user,
        setActiveFormTab,
        catalogId: catalogIdFromContext,
        catalogDataId: catalogDataIdFromContext,
      } = ctx;
      const catalogId = Array.isArray(catalogIdFromContext) ? catalogIdFromContext : [];
      const catalogDataId = Array.isArray(catalogDataIdFromContext) ? catalogDataIdFromContext : [];
      if (!manifestData) {
        toast({
          title: tr("ppl.registerActivate.deployedAddAgent.noManifestTitle", { defaultValue: "Manifest required" }),
          description: tr("ppl.registerActivate.deployedAddAgent.noManifestDesc", {
            defaultValue: "Manifest data is missing. Reload from the Technical tab.",
          }),
          variant: "destructive",
        });
        return;
      }
      const ep = getDeployedManifestEndpoints(manifestData);
      const manifestCombined = combineDeployedAgentEndpoint(ep.baseUrl, ep.route);
      const agentEndpoint =
        String(basicInfo.deployedAgentEndpoint || "").trim() || manifestCombined;
      if (!agentEndpoint) {
        toast({
          title: tr("ppl.registerActivate.deployedAddAgent.noEndpointTitle", { defaultValue: "Agent endpoint missing" }),
          description: tr("ppl.registerActivate.deployedAddAgent.noEndpointDesc", {
            defaultValue: "Enter an agent endpoint or load a manifest with service base URL and invocation route.",
          }),
          variant: "destructive",
        });
        return;
      }
      const departmentIdNum =
        selectedDepartmentApiId != null && Number.isFinite(Number(selectedDepartmentApiId))
          ? Number(selectedDepartmentApiId)
          : null;
      if (departmentIdNum == null) {
        toast({
          title: tr("ppl.registerActivate.deployedAddAgent.noDepartmentTitle", { defaultValue: "Department required" }),
          description: tr("ppl.registerActivate.deployedAddAgent.noDepartmentDesc", {
            defaultValue: "Choose a department in Catalog Destination before continuing.",
          }),
          variant: "destructive",
        });
        return;
      }
      const domainIds = basicInfo.domains
        .map((domainId) => Number.parseInt(domainId, 10))
        .filter((id) => Number.isFinite(id));
      const createdBy = String(userUsername || userEmail || user || "").trim() || "unknown";
      const contributionIdStr = contributionId != null ? String(contributionId).trim() : "";
      const contributionIdForInput = isUuidString(contributionIdStr) ? contributionIdStr : newUuid();
      if (!String(contributionIdForInput ?? "").trim()) {
        toast({
          title: tr("ppl.registerActivate.deployedAddAgent.failedTitle", { defaultValue: "Add agent failed" }),
          description: tr("ppl.registerActivate.deployedAgent.missingContributionId", {
            defaultValue: "Could not generate contribution id. Try again.",
          }),
          variant: "destructive",
        });
        return;
      }
      const assetIdStr = agentId != null ? String(agentId).trim() : "";
      const assetIdForInput = assetIdStr && isUuidString(assetIdStr) ? assetIdStr : newUuid();
      const roundedEstimatedTimeSaved = roundToOneDecimal(roiEstimates.estimatedTimeSaved);
      const roundedEstimatedNetValue = roundToOneDecimal(roiEstimates.estimatedNetValue);
      const roundedEstimatedRoi = roundToOneDecimal(roiEstimates.estimatedRoi);
      const capsFromManifestAdd = [
        ...(Array.isArray(manifestData?.capabilities)
          ? manifestData.capabilities.map((c) => String(c).trim()).filter(Boolean)
          : []),
        ...(Array.isArray(manifestData?.basic_info?.capabilities)
          ? manifestData.basic_info.capabilities.map((c) => String(c).trim()).filter(Boolean)
          : []),
      ];
      const capabilitiesForAdd =
        basicInfo.capabilities.length > 0 ? [...basicInfo.capabilities] : capsFromManifestAdd;
      if (!capabilitiesForAdd.length) {
        toast({
          title: tr("ppl.registerActivate.deployedAddAgent.noCapabilitiesTitle", { defaultValue: "Capabilities required" }),
          description: tr("ppl.registerActivate.deployedAddAgent.noCapabilitiesDesc", {
            defaultValue: "Add at least one capability in Basic Info or include capabilities in the manifest.",
          }),
          variant: "destructive",
        });
        return;
      }
      const selectedRt = String(validationForm.selectedRuntime || "").trim();
      const matchedRt = deployedRuntimesResolved.options.find((o) => o && String(o.value) === selectedRt);
      const runtimeForAddAgent = String(
        matchedRt?.runtimeName ?? matchedRt?.label ?? validationForm.packagedRuntimeName ?? ""
      ).trim();
      if (!runtimeForAddAgent) {
        toast({
          title: tr("ppl.registerActivate.runtime.errors.toastTitle", { defaultValue: "Runtime required" }),
          description: tr("ppl.registerActivate.runtime.errors.required", { defaultValue: "Select a runtime." }),
          variant: "destructive",
        });
        setActiveFormTab("runtime");
        return;
      }
      const commProtocol = getDeployedCommunicationProtocol(basicInfo);
      let a2aCompliantFlag = validationForm.a2aCompliant === "compliant";
      let mcpCompliantFlag = validationForm.mcpCompliant === "compliant";
      if (commProtocol === DEPLOYED_AGENT_COMMUNICATION_PROTOCOL.MCP) {
        mcpCompliantFlag = true;
        a2aCompliantFlag = false;
      } else if (commProtocol === DEPLOYED_AGENT_COMMUNICATION_PROTOCOL.A2A) {
        a2aCompliantFlag = true;
        mcpCompliantFlag = false;
      }
      const input = {
        agentType: "deployed",
        contributionId: contributionIdForInput,
        name: String(basicInfo.name || "").trim() || "Untitled",
        description: String(basicInfo.description || "").trim(),
        audience: audienceUiSelectionToApi(validationForm.audience),
        version: String(basicInfo.version || "1.0.0").trim(),
        capabilities: capabilitiesForAdd,
        domainIds,
        departmentId: departmentIdNum,
        repoUrl: "",
        ecrUrl: "",
        branch: "",
        agentEndpoint,
        validationStatus: "in_review",
        isPublish: false,
        isActive: true,
        a2aCompliant: a2aCompliantFlag,
        mcpCompliant: mcpCompliantFlag,
        timeSavedPerExec: deployedTimeSavedToMinutes(roiValue.timeSavedPerRun),
        costPerExec: deployedMoneyToNumber(roiValue.pricePerRun),
        estRoi: roundedEstimatedRoi,
        estTimePerMonth: roundedEstimatedTimeSaved,
        estNetValPerMonth: roundedEstimatedNetValue,
        createdBy,
        assetId: assetIdForInput,
        runtime: runtimeForAddAgent,
        deployed: false,
        hasUi: false,
        agentasmcp: addAgentBooleanFromBasicInfo(isDeployedAgentMcpProtocol(basicInfo) ? "yes" : "no"),
        catalogId,
        catalogDataId,
      };
      try {
        const response = await runAddAgent({ variables: { input } });
        const graphErrors = response?.errors;
        if (Array.isArray(graphErrors) && graphErrors.length > 0) {
          deployedAgentApiToastFailed(
            toast,
            getGraphQlErrorMessage(graphErrors),
            tr("ppl.registerActivate.deployedAddAgent.failedDesc", { defaultValue: "Unable to add agent." })
          );
          return;
        }
        const payload = response?.data?.addAgent;
        if (payload == null) {
          deployedAgentApiToastFailed(
            toast,
            "",
            tr("ppl.registerActivate.deployedAddAgent.emptyResponse", {
              defaultValue: "No response payload from server.",
            })
          );
          return;
        }
        const ok = Number(payload?.statusCode) === 200;
        if (ok) {
          const parsedAgentId = parseDeployedAddAgentNumericIdFromResponse(payload);
          if (parsedAgentId == null) {
            deployedAgentApiToastFailed(
              toast,
              "",
              tr("ppl.registerActivate.deployedAgent.addAgentIdParseFailed", {
                defaultValue:
                  "Agent was created but the server response did not include a valid agent ID. Manifest was not saved to object storage.",
              })
            );
            return;
          }
          const storedAuthId = deployedStoredAgentAuthenticationIdRef.current;
          if (
            storedAuthId != null &&
            Number.isFinite(Number(storedAuthId)) &&
            Number.isFinite(Number(parsedAgentId))
          ) {
            try {
              const isOAuthAuthType =
                String(basicInfo?.mcpAuthenticationType ?? "").trim().toLowerCase() === DEPLOYED_AGENT_MCP_AUTH_TYPES.OAUTH;
              const oauthTokenType = mapDeployedOAuthTokenTypeForApi(basicInfo?.oauthTokenType);
              const updateAgentAuth = await updateAgentAuthentication({
                variables: {
                  agentAuthenticationId: storedAuthId,
                  input: {
                    agentId: parsedAgentId,
                    ...(isOAuthAuthType ? { tokenType: oauthTokenType } : {}),
                  },
                },
              });
              const updateErrors = updateAgentAuth?.errors;
              if (Array.isArray(updateErrors) && updateErrors.length > 0) {
                toast({
                  title: tr("ppl.registerActivate.packagedAgent.updateAuthFailed", {
                    defaultValue: "Agent was created, but failed to update agent authentication.",
                  }),
                  description: tr("ppl.registerActivate.deployedAgent.updateAuthContinueDesc", {
                    defaultValue: "Registration will continue; you may need to link authentication separately.",
                  }),
                  variant: "default",
                });
              } else {
                const updatePayload = updateAgentAuth?.data?.updateAgentAuthentication;
                if (updatePayload == null || typeof updatePayload !== "object") {
                  toast({
                    title: tr("ppl.registerActivate.packagedAgent.updateAuthFailed", {
                      defaultValue: "Agent was created, but failed to update agent authentication.",
                    }),
                    description: tr("ppl.registerActivate.deployedAgent.updateAuthContinueDesc", {
                      defaultValue: "Registration will continue; you may need to link authentication separately.",
                    }),
                    variant: "default",
                  });
                } else if (Number(updatePayload.statusCode) !== 200) {
                  toast({
                    title: tr("ppl.registerActivate.packagedAgent.updateAuthFailed", {
                      defaultValue: "Agent was created, but failed to update agent authentication.",
                    }),
                    description: String(updatePayload.statusMessage ?? "").trim() ||
                      tr("ppl.registerActivate.deployedAgent.updateAuthContinueDesc", {
                        defaultValue: "Registration will continue; you may need to link authentication separately.",
                      }),
                    variant: "default",
                  });
                } else {
                  deployedStoredAgentAuthenticationIdRef.current = null;
                }
              }
            } catch {
              toast({
                title: tr("ppl.registerActivate.packagedAgent.updateAuthFailed", {
                  defaultValue: "Agent was created, but failed to update agent authentication.",
                }),
                description: tr("ppl.registerActivate.deployedAgent.updateAuthContinueDesc", {
                  defaultValue: "Registration will continue; you may need to link authentication separately.",
                }),
                variant: "default",
              });
            }
          }
          const includeMcpClientForStore = isDeployedAgentMcpProtocol(basicInfo);
          const finalManifestForStore = buildDeployedFinalManifest(
            manifestData,
            { basicInfo, roiValue, additionalInfo, catalogPolicy, validationForm },
            { includeMcpClientConfig: includeMcpClientForStore, preserveEndpointFields: true }
          );
          if (!finalManifestForStore) {
            toast({
              title: tr("ppl.registerActivate.deployedAgent.objectStoreFailedTitle", {
                defaultValue: "Manifest storage failed",
              }),
              description: tr("ppl.registerActivate.deployedAgent.manifestMergeFailed", {
                defaultValue: "Could not merge manifest data for storage.",
              }),
              variant: "destructive",
            });
            return;
          }
          const hostedResult = buildHostedManifestJsonForObjectStore(finalManifestForStore, { assetType: "deployed", contributionType: "Deployed" });
          if (!hostedResult.ok) {
            toast({
              title: tr("ppl.registerActivate.deployedAgent.objectStoreFailedTitle", {
                defaultValue: "Manifest storage failed",
              }),
              description: tr("ppl.registerActivate.deployedAgent.manifestSerializeFailed", {
                defaultValue: "Could not serialize final manifest for storage.",
              }),
              variant: "destructive",
            });
            return;
          }
          try {
            const osResponse = await addManifestToObjectStore({
              variables: {
                agentId: parsedAgentId,
                contributionId: contributionIdForInput,
                manifest: hostedResult.manifestJson,
              },
            });
            const osGraphErrors = osResponse?.errors;
            if (Array.isArray(osGraphErrors) && osGraphErrors.length > 0) {
              deployedAgentApiToastFailed(
                toast,
                getGraphQlErrorMessage(osGraphErrors),
                tr("ppl.registerActivate.deployedAgent.objectStoreFailed", {
                  defaultValue: "Could not save manifest to object storage.",
                })
              );
              return;
            }
            const osPayload = osResponse?.data?.addManifestToObjectStore;
            if (osPayload == null || typeof osPayload !== "object") {
              deployedAgentApiToastFailed(
                toast,
                "",
                tr("ppl.registerActivate.deployedAgent.objectStoreNoResponse", {
                  defaultValue: "Unexpected or incomplete response from manifest storage.",
                })
              );
              return;
            }
            const osCode = Number(osPayload.statusCode);
            if (!Number.isFinite(osCode) || osCode !== 200) {
              deployedAgentApiToastFailed(
                toast,
                osPayload.statusMessage,
                tr("ppl.registerActivate.deployedAgent.objectStoreRejected", {
                  defaultValue: "Manifest was not saved to object storage.",
                })
              );
              return;
            }
            setDeployedAgentValidatePassed(false);
            toast({
              title: "Success",
              description:
                String(osPayload.statusMessage ?? "").trim() ||
                tr("ppl.registerActivate.deployedAddAgent.successDesc", {
                  defaultValue: "Deployed agent was registered successfully.",
                }),
            });
            navigate(`${contributeBasePath}/dashboard`);
          } catch (osErr) {
            deployedAgentApiToastFailed(
              toast,
              String(osErr?.message ?? "").trim(),
              tr("ppl.registerActivate.deployedAgent.objectStoreFailed", {
                defaultValue: "Could not save manifest to object storage.",
              })
            );
          }
          return;
        }
        deployedAgentApiToastFailed(
          toast,
          payload?.statusMessage,
          tr("ppl.registerActivate.deployedAddAgent.failedDesc", { defaultValue: "Unable to add agent." })
        );
      } catch (e) {
        deployedAgentApiToastFailed(
          toast,
          String(e?.message ?? "").trim(),
          tr("ppl.registerActivate.deployedAddAgent.failedDesc", { defaultValue: "Unable to add agent." })
        );
      }
  },
  [
    addAgentLoading,
    addManifestToObjectStore,
    addManifestToObjectStoreLoading,
    deployedAgentValidatePassed,
    getContext,
    runAddAgent,
    tr,
    toast,
    navigate,
    contributeBasePath,
    validateBasicTab,
    validateRoiTab,
    validateValidationTab,
    updateAgentAuthentication,
    updateAgentAuthenticationLoading,
    deployedRuntimesResolved,
  ]
);

  const handleDeployedValidateButtonClick = useCallback(() => {
    const ctx = getContext();
    if (ctx.selectedMode !== "deployed") return;
    if (!validateBasicTab()) return;
    if (!validateValidationTab()) return;
    if (isDeployedAgentMcpProtocol(ctx.basicInfo)) {
      void handleDeployedMcpValidate();
      return;
    }
    if (isDeployedAgentA2aProtocol(ctx.basicInfo)) {
      void handleDeployedA2aValidate();
    }
  }, [
    getContext,
    handleDeployedA2aValidate,
    handleDeployedMcpValidate,
    validateBasicTab,
    validateValidationTab,
  ]);

  return {
    deployedAgentValidatePassed,
    validateDeployedAgentLoading: validateMCPAgentLoading || validateA2aAgentLoading,
    addAgentLoading,
    addManifestToObjectStoreLoading,
    createAgentAuthenticationLoading,
    updateAgentAuthenticationLoading,
    userTokenGenerationLoading,
    userTokenCallbackLoading,
    agentAuthInProgress,
    deployedValidateDialogOpen,
    setDeployedValidateDialogOpen,
    deployedValidateDialog,
    handleDeployedValidateButtonClick,
    handleDeployedSubmitContribution,
    runDeployedBasicNextStep,
    clearDeployedValidatePassed,
    resetDeployedAgentGraphqlState,
    deployedRuntimesResolved,
    fetchRuntimesLoading,
  };
}

export function RegisterActivateDeployedAgentProvider({
  children,
  tr,
  toast,
  navigate,
  contributeBasePath,
  validateBasicTabRef,
  validateRoiTabRef,
  validateValidationTabRef,
  getContext,
  apiRef,
}) {
  const gql = useDeployedAgentRegistration({
    tr,
    toast,
    navigate,
    contributeBasePath,
    validateValidationTab: () => validateValidationTabRef.current?.(),
    validateBasicTab: () => validateBasicTabRef.current?.(),
    validateRoiTab: () => validateRoiTabRef.current?.(),
    getContext,
  });

  useEffect(() => {
    if (!apiRef) return;
    apiRef.current = {
      clearDeployedValidatePassed: gql.clearDeployedValidatePassed,
      resetDeployedAgentGraphqlState: gql.resetDeployedAgentGraphqlState,
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, gql.clearDeployedValidatePassed, gql.resetDeployedAgentGraphqlState]);

  const contextValue = useMemo(
    () => ({
      deployedAgentValidatePassed: gql.deployedAgentValidatePassed,
      validateDeployedAgentLoading: gql.validateDeployedAgentLoading,
      addAgentLoading: gql.addAgentLoading,
      addManifestToObjectStoreLoading: gql.addManifestToObjectStoreLoading,
      createAgentAuthenticationLoading: gql.createAgentAuthenticationLoading,
      updateAgentAuthenticationLoading: gql.updateAgentAuthenticationLoading,
      userTokenGenerationLoading: gql.userTokenGenerationLoading,
      userTokenCallbackLoading: gql.userTokenCallbackLoading,
      agentAuthInProgress: gql.agentAuthInProgress,
      handleDeployedValidateButtonClick: gql.handleDeployedValidateButtonClick,
      handleDeployedSubmitContribution: gql.handleDeployedSubmitContribution,
      runDeployedBasicNextStep: gql.runDeployedBasicNextStep,
      deployedRuntimesResolved: gql.deployedRuntimesResolved,
      fetchRuntimesLoading: gql.fetchRuntimesLoading,
    }),
    [
      gql.deployedAgentValidatePassed,
      gql.validateDeployedAgentLoading,
      gql.addAgentLoading,
      gql.addManifestToObjectStoreLoading,
      gql.createAgentAuthenticationLoading,
      gql.updateAgentAuthenticationLoading,
      gql.userTokenGenerationLoading,
      gql.userTokenCallbackLoading,
      gql.agentAuthInProgress,
      gql.handleDeployedValidateButtonClick,
      gql.handleDeployedSubmitContribution,
      gql.runDeployedBasicNextStep,
      gql.deployedRuntimesResolved,
      gql.fetchRuntimesLoading,
    ]
  );

  return (
    <DeployedAgentRegistrationContext.Provider value={contextValue}>
      {children}
      <RegisterActivateDeployedAgentValidationDialog
        open={gql.deployedValidateDialogOpen}
        onOpenChange={gql.setDeployedValidateDialogOpen}
        dialog={gql.deployedValidateDialog}
        tr={tr}
      />
    </DeployedAgentRegistrationContext.Provider>
  );
}

export function RegisterActivateDeployedAgentValidationFooterButton({
  tr,
  activeFormTab,
  selectedMode,
  basicInfo,
  fallback,
  runtimeComplianceReady = true,
}) {
  const ctx = useContext(DeployedAgentRegistrationContext);
  const validationTabBlocked =
    Boolean(basicInfo) &&
    (isDeployedAgentMcpBasicConfigIncomplete(basicInfo) || isDeployedAgentA2aBasicConfigIncomplete(basicInfo));
  const isMcpProtocol = isDeployedAgentMcpProtocol(basicInfo);
  const isA2aProtocol = isDeployedAgentA2aProtocol(basicInfo);
  if (isDeployedAgentMode(selectedMode) && activeFormTab === "basic" && ctx?.runDeployedBasicNextStep) {
    if (React.isValidElement(fallback) && typeof fallback.props.onClick === "function") {
      // OAuth -> User Token two-step popup flow: the button starts the popup login ("Authenticate"),
      // and after the code is received it switches to "Next" which runs the token exchange. It is
      // disabled for the whole popup lifecycle to prevent duplicate clicks.
      const isUserTokenFlow = isDeployedAgentOAuthUserTokenSelected(basicInfo);
      const isUserTokenCallbackStep = isDeployedAgentUserTokenCallbackStep(basicInfo);
      const agentAuthBusy =
        Boolean(ctx.agentAuthInProgress) ||
        Boolean(ctx.userTokenGenerationLoading) ||
        Boolean(ctx.userTokenCallbackLoading);
      const cloneProps = {
        onClick: () => {
          void ctx.runDeployedBasicNextStep();
        },
        disabled:
          Boolean(fallback.props.disabled) ||
          Boolean(ctx.createAgentAuthenticationLoading) ||
          (isUserTokenFlow && agentAuthBusy),
      };
      if (isUserTokenCallbackStep) {
        cloneProps.children = ctx.userTokenCallbackLoading
          ? tr("ppl.registerActivate.basic.submitting", { defaultValue: "Submitting..." })
          : tr("ppl.registerActivate.basic.next", { defaultValue: "Next" });
      } else if (isUserTokenFlow) {
        cloneProps.children = agentAuthBusy
          ? tr("ppl.registerActivate.basic.authenticating", { defaultValue: "Authenticating..." })
          : tr("ppl.registerActivate.basic.authenticate", { defaultValue: "Authenticate" });
      }
      return React.cloneElement(fallback, cloneProps);
    }
  }
  if (!isDeployedAgentMode(selectedMode) || activeFormTab !== "runtime" || !ctx) {
    return fallback;
  }
  const showValidateFirst = (isMcpProtocol || isA2aProtocol) && !ctx.deployedAgentValidatePassed;
  const validating = showValidateFirst && ctx.validateDeployedAgentLoading;
  return (
    <Button
      type="button"
      onClick={showValidateFirst ? ctx.handleDeployedValidateButtonClick : ctx.handleDeployedSubmitContribution}
      disabled={
        validationTabBlocked ||
        ctx.validateDeployedAgentLoading ||
        ctx.addAgentLoading ||
        ctx.addManifestToObjectStoreLoading ||
        ctx.updateAgentAuthenticationLoading ||
        !runtimeComplianceReady
      }
    >
      {showValidateFirst
        ? validating
          ? tr("ppl.registerActivate.deployedValidate.validating", { defaultValue: "Validating..." })
          : tr("ppl.registerActivate.buttons.validate", { defaultValue: "Validate" })
        : ctx.addAgentLoading || ctx.addManifestToObjectStoreLoading || ctx.updateAgentAuthenticationLoading
          ? tr("ppl.registerActivate.deployedAddAgent.submitting", { defaultValue: "Submitting..." })
          : tr("ppl.registerActivate.buttons.submit", { defaultValue: "Submit" })}
    </Button>
  );
}

export function RegisterActivateDeployedAgentValidationDialog({ open, onOpenChange, dialog, tr }) {
  const [copyState, setCopyState] = useState("idle");
  const [copyInProgress, setCopyInProgress] = useState(false);

  useEffect(() => {
    if (!open) {
      setCopyState("idle");
      setCopyInProgress(false);
    }
  }, [open, dialog?.tokenValue]);

  const handleCopyToken = useCallback(async () => {
    const tokenText = String(dialog?.tokenValue ?? "");
    if (!tokenText) {
      setCopyState("failed");
      return;
    }
    setCopyInProgress(true);
    try {
      if (typeof navigator !== "undefined" && navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(tokenText);
        setCopyState("copied");
        return;
      }
      if (typeof document !== "undefined") {
        const textArea = document.createElement("textarea");
        textArea.value = tokenText;
        textArea.setAttribute("readonly", "");
        textArea.style.position = "fixed";
        textArea.style.left = "-9999px";
        textArea.style.top = "0";
        document.body.appendChild(textArea);
        textArea.select();
        textArea.setSelectionRange(0, textArea.value.length);
        const copied = document.execCommand("copy");
        document.body.removeChild(textArea);
        setCopyState(copied ? "copied" : "failed");
        return;
      }
      setCopyState("failed");
    } catch {
      setCopyState("failed");
    } finally {
      setCopyInProgress(false);
    }
  }, [dialog?.tokenValue]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={dialog?.tokenCopyEnabled ? "max-w-2xl" : "max-w-lg"}>
        <DialogHeader>
          <DialogTitle className={dialog.variant === "destructive" ? "text-destructive" : ""}>{dialog.title}</DialogTitle>
          <DialogDescription className="text-foreground/90">{dialog.description}</DialogDescription>
        </DialogHeader>
        {dialog?.tokenCopyEnabled && String(dialog?.tokenValue ?? "") && (
          <div className="space-y-2">
            <div className="max-h-48 overflow-y-auto rounded-md border bg-muted/30 p-3 font-mono text-xs text-foreground whitespace-pre-wrap break-all">
              {String(dialog.tokenValue)}
            </div>
            <div className="flex items-center justify-between gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  void handleCopyToken();
                }}
                disabled={copyInProgress}
              >
                {copyInProgress
                  ? tr("common.copying", { defaultValue: "Copying..." })
                  : tr("common.copy", { defaultValue: "Copy" })}
              </Button>
              {copyState === "copied" && (
                <p className="text-xs text-emerald-600">{tr("common.copied", { defaultValue: "Copied" })}</p>
              )}
              {copyState === "failed" && (
                <p className="text-xs text-destructive">{tr("common.copyFailed", { defaultValue: "Unable to copy token." })}</p>
              )}
            </div>
          </div>
        )}
        {dialog.bullets?.length > 0 && (
          <ul className="max-h-40 list-disc space-y-1 overflow-y-auto pl-4 text-sm text-muted-foreground">
            {dialog.bullets.map((line, idx) => (
              <li key={idx}>{line}</li>
            ))}
          </ul>
        )}
        {dialog.sections?.length > 0 && (
          <div className="space-y-3">
            {dialog.sections.map((section, sIdx) =>
              section.items?.length > 0 ? (
                <div key={sIdx}>
                  <p className="text-sm font-semibold text-foreground">{section.label}</p>
                  <ul className="mt-1 max-h-32 list-disc space-y-1 overflow-y-auto pl-4 text-sm text-muted-foreground">
                    {section.items.map((item, iIdx) => (
                      <li key={iIdx}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null
            )}
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {dialog?.closeLabel || tr("common.close", { defaultValue: "Close" })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
