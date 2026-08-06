import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { Button } from "@/components/ui/button";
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
  isUuidString,
  newUuid,
  resolveDeployedPublisherFromUser,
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
} from "./registerActivateDeployedAgentHelpers";
import { FETCH_RUNTIMES } from "../../../helpers/GraphQL/Queries";
import { buildHostedManifestJsonForObjectStore } from "../hostedAgentManifestForObjectStore";
import { useSelector } from "react-redux";
import { audienceUiSelectionToApi } from "../agentAudienceTypes";
import { PACKAGED_AGENT_UPDATE_AGENT_AUTHENTICATION } from "../../../helpers/GraphQL/Mutations";

export const DeployedAgentRegistrationContext = createContext(null);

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
        ...empty,
        authType: "oauth",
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
  // TODO: Demo-only change. Runtime validation is temporarily skipped.
  /** From successful `createAgentAuthentication` (No-UI MCP/A2A); used to link auth after `addAgent`. */
  const deployedStoredAgentAuthenticationIdRef = useRef(null);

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

  // Kept as no-op so RegisterActivateTab callers remain compatible.
  const clearDeployedValidatePassed = useCallback(() => {}, []);

  const resetDeployedAgentGraphqlState = useCallback(() => {
    deployedStoredAgentAuthenticationIdRef.current = null;
  }, []);

  const runDeployedBasicNextStep = useCallback(async () => {
    const ctx = getContext();
    if (ctx.selectedMode !== "deployed") return;
    if (!validateBasicTab()) return;
    const { basicInfo, setActiveFormTab, agentId, manifestData, a2aConfigData } = ctx;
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
      // TODO: Demo-only change. Auth success popup temporarily suppressed.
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
  }, [createAgentAuthentication, getContext, tr, toast, validateBasicTab]);

  // TODO: Demo-only change. Runtime validation is temporarily skipped.

  const handleDeployedSubmitContribution = useCallback(async () => {
      if (addAgentLoading || addManifestToObjectStoreLoading || updateAgentAuthenticationLoading) return;
      const ctx0 = getContext();
      if (ctx0.selectedMode !== "deployed") return;
      // TODO: Demo-only change. Runtime validation is temporarily skipped — Submit no longer waits for validatePassed.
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
        departmentName,
        catalogCategories,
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
        hasUi: addAgentBooleanFromBasicInfo(basicInfo?.hasUI),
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
              const updateAgentAuth = await updateAgentAuthentication({
                variables: {
                  agentAuthenticationId: storedAuthId,
                  input: {
                    agentId: parsedAgentId,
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
          const publisherForStore = resolveDeployedPublisherFromUser(user, userEmail, userUsername);
          const finalManifestForStore = buildDeployedFinalManifest(
            manifestData,
            {
              basicInfo,
              roiValue,
              additionalInfo,
              catalogPolicy,
              validationForm,
              departmentName,
              category: catalogCategories,
              publisher: publisherForStore,
            },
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
          const hostedResult = buildHostedManifestJsonForObjectStore(finalManifestForStore, { assetType: "Agent", contributionType: "Deployed" });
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

  return {
    addAgentLoading,
    addManifestToObjectStoreLoading,
    createAgentAuthenticationLoading,
    updateAgentAuthenticationLoading,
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
      addAgentLoading: gql.addAgentLoading,
      addManifestToObjectStoreLoading: gql.addManifestToObjectStoreLoading,
      createAgentAuthenticationLoading: gql.createAgentAuthenticationLoading,
      updateAgentAuthenticationLoading: gql.updateAgentAuthenticationLoading,
      handleDeployedSubmitContribution: gql.handleDeployedSubmitContribution,
      runDeployedBasicNextStep: gql.runDeployedBasicNextStep,
      deployedRuntimesResolved: gql.deployedRuntimesResolved,
      fetchRuntimesLoading: gql.fetchRuntimesLoading,
      // Expose latest A2A config from parent getContext for footer incomplete checks.
      a2aConfigData: typeof getContext === "function" ? getContext()?.a2aConfigData : undefined,
    }),
    [
      gql.addAgentLoading,
      gql.addManifestToObjectStoreLoading,
      gql.createAgentAuthenticationLoading,
      gql.updateAgentAuthenticationLoading,
      gql.handleDeployedSubmitContribution,
      gql.runDeployedBasicNextStep,
      gql.deployedRuntimesResolved,
      gql.fetchRuntimesLoading,
      getContext,
    ]
  );

  return (
    <DeployedAgentRegistrationContext.Provider value={contextValue}>
      {children}
    </DeployedAgentRegistrationContext.Provider>
  );
}

export function RegisterActivateDeployedAgentValidationFooterButton({
  tr,
  activeFormTab,
  selectedMode,
  basicInfo,
  a2aConfigData,
  fallback,
  runtimeComplianceReady = true,
}) {
  const ctx = useContext(DeployedAgentRegistrationContext);
  const resolvedA2aConfigData =
    a2aConfigData !== undefined ? a2aConfigData : ctx?.a2aConfigData;
  const validationTabBlocked =
    Boolean(basicInfo) &&
    (isDeployedAgentMcpBasicConfigIncomplete(basicInfo) ||
      isDeployedAgentA2aBasicConfigIncomplete(basicInfo, resolvedA2aConfigData));
  if (isDeployedAgentMode(selectedMode) && activeFormTab === "basic" && ctx?.runDeployedBasicNextStep) {
    if (React.isValidElement(fallback) && typeof fallback.props.onClick === "function") {
      return React.cloneElement(fallback, {
        onClick: () => {
          void ctx.runDeployedBasicNextStep();
        },
        disabled: Boolean(fallback.props.disabled) || Boolean(ctx.createAgentAuthenticationLoading),
      });
    }
  }
  if (!isDeployedAgentMode(selectedMode) || activeFormTab !== "runtime" || !ctx) {
    return fallback;
  }
  // TODO: Demo-only change. Runtime validation is temporarily skipped — show Submit directly.
  const submitting =
    ctx.addAgentLoading || ctx.addManifestToObjectStoreLoading || ctx.updateAgentAuthenticationLoading;
  return (
    <Button
      type="button"
      onClick={ctx.handleDeployedSubmitContribution}
      disabled={
        validationTabBlocked ||
        submitting ||
        !runtimeComplianceReady
      }
    >
      {submitting
        ? tr("ppl.registerActivate.deployedAddAgent.submitting", { defaultValue: "Submitting..." })
        : tr("ppl.registerActivate.buttons.submit", { defaultValue: "Submit" })}
    </Button>
  );
}
