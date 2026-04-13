import { useEffect } from "react";
import { getDeployedManifestEndpoints } from "../../../helpers/deployedManifestMap";
import {
  combineDeployedAgentEndpoint,
  deployedMoneyToNumber,
  deployedTimeSavedToMinutes,
  roundToOneDecimal,
} from "./deployedAgentRegistrationUtils";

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

export const DEPLOYED_AGENT_FORM_TAB_ORDER = ["technical", "basic", "roi", "validation", "runtime"];

/** DB `authentication_type` values for MCP when Has UI = No */
export const DEPLOYED_AGENT_MCP_AUTH_TYPES = {
  OAUTH: "oauth",
  API_KEY: "api_key",
  /** HTTP Bearer scheme; distinct from API_KEY for APIs expecting `authenticationType: "bearer"`. */
  BEARER: "bearer",
  JWT: "jwt",
  BASIC: "basic",
};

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
  mcpOAuthTokenUrl: "",
};

/** True when Has UI = No, Communication Protocol = A2A, and A2A compliance = No (invalid). */
export function isDeployedAgentInvalidNoUiNoMcp(basicInfo) {
  return (
    basicInfo?.hasUI === "no" &&
    isDeployedAgentA2aProtocol(basicInfo) &&
    getDeployedIsA2aCompliant(basicInfo) === "no"
  );
}

/** True when Protocol = A2A but compliance is not chosen (Yes/No). */
export function isDeployedAgentRequiresA2aSelection(basicInfo) {
  if (basicInfo?.hasUI !== "no" || !isDeployedAgentA2aProtocol(basicInfo)) return false;
  const a = getDeployedIsA2aCompliant(basicInfo);
  return a !== "yes" && a !== "no";
}

/** Blocks Basic tab "Next" when the no-UI path is invalid or A2A must be selected. */
export function isDeployedAgentBasicInfoNextBlocked(basicInfo) {
  return isDeployedAgentInvalidNoUiNoMcp(basicInfo) || isDeployedAgentRequiresA2aSelection(basicInfo);
}

/** True when deployed Basic Info (MCP branch) is incomplete for validate/submit. */
export function isDeployedAgentMcpBasicConfigIncomplete(basicInfo) {
  if (basicInfo?.hasUI !== "no" || !isDeployedAgentMcpProtocol(basicInfo)) return false;
  if (basicInfo.mcpAgentJsonData == null) return true;
  const t = basicInfo.mcpAuthenticationType;
  if (!t) return true;
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.API_KEY) return !String(basicInfo.mcpBearerToken ?? "").trim();
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.BEARER) return !String(basicInfo.mcpBearerToken ?? "").trim();
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.JWT) return !String(basicInfo.mcpJwtToken ?? "").trim();
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.OAUTH) {
    return (
      !String(basicInfo.mcpOAuthClientId ?? "").trim() ||
      !String(basicInfo.mcpOAuthClientSecret ?? "").trim() ||
      !String(basicInfo.mcpOAuthTokenUrl ?? "").trim()
    );
  }
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.BASIC) {
    return !String(basicInfo.mcpUsername ?? "").trim() || !String(basicInfo.mcpPassword ?? "").trim();
  }
  return true;
}

/**
 * Structured payload for validate/submit APIs (MCP + auth). Secrets included only for selected type.
 */
/**
 * Builds `mcpConfig` for validateAgent (Deployed, Has UI = No, MCP).
 * Clones uploaded MCP JSON and merges JWT into authentication.headers.Authorization when auth type is JWT.
 */
export function buildDeployedValidationMcpConfig(basicInfo) {
  if (basicInfo?.hasUI !== "no" || !isDeployedAgentMcpProtocol(basicInfo)) {
    return { ok: false, reason: "skip" };
  }

  const raw = basicInfo.mcpAgentJsonData;
  if (raw == null || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, reason: "missing_mcp_json" };
  }

  let mcpConfig;
  try {
    mcpConfig = JSON.parse(JSON.stringify(raw));
  } catch {
    return { ok: false, reason: "invalid_mcp_json" };
  }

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

  if (authType === DEPLOYED_AGENT_MCP_AUTH_TYPES.JWT) {
    const token = String(basicInfo.mcpJwtToken ?? "").trim();
    if (!token) {
      return { ok: false, reason: "missing_jwt" };
    }

    authentication.type = "jwt";
    authentication.auth_ref_id = 6;
    delete authentication.headers;
  }

  if (authType === DEPLOYED_AGENT_MCP_AUTH_TYPES.BEARER) {
    const token = String(basicInfo.mcpBearerToken ?? "").trim();
    if (!token) {
      return { ok: false, reason: "missing_bearer" };
    }

    authentication.type = "bearer";
    authentication.auth_ref_id = 6;
    delete authentication.headers;
  }

  return { ok: true, mcpConfig };
}

export function buildDeployedAgentMcpConfigurationPayload(basicInfo) {
  if (basicInfo?.hasUI !== "no" || !isDeployedAgentMcpProtocol(basicInfo)) {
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
      tokenUrl: String(basicInfo.mcpOAuthTokenUrl ?? "").trim(),
    };
  } else if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.BASIC) {
    payload.credentials = {
      username: String(basicInfo.mcpUsername ?? "").trim(),
      password: String(basicInfo.mcpPassword ?? "").trim(),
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
  if (!basicInfo.hasUI) {
    errors.hasUI = tr("ppl.registerActivate.basic.errors.hasUIRequired", { defaultValue: "Has UI is required." });
  }
  if (basicInfo.hasUI === "yes" && !basicInfo.deployedAgentEndpoint.trim()) {
    errors.deployedAgentEndpoint = tr("ppl.registerActivate.basic.errors.deployedEndpointRequired", {
      defaultValue: "Agent endpoint is required.",
    });
  }
  if (basicInfo.hasUI === "no") {
    const isPackaged = isPackagedAgentMode(selectedMode);
    if (!isPackaged) {
      if (isDeployedAgentInvalidNoUiNoMcp(basicInfo)) {
        const msg = tr("ppl.registerActivate.basic.errors.deployedNoUiNoMcpInvalid", {
          defaultValue:
            'If Has UI is set to No, then the agent must either use MCP or be compliant with A2A. Select "MCP" as the Communication Protocol, or set "Is the Agent compliant with A2A" to "Yes", or change Has UI to "Yes".',
        });
        errors.deployedAgentNoUiNoMcp = msg;
      } else if (!getDeployedCommunicationProtocol(basicInfo)) {
        errors.communicationProtocol = tr("ppl.registerActivate.basic.errors.communicationProtocolRequired", {
          defaultValue: "Please select a communication protocol.",
        });
      } else if (isDeployedAgentRequiresA2aSelection(basicInfo)) {
        errors.isA2ACompliant = tr("ppl.registerActivate.basic.errors.a2aSelectionRequired", {
          defaultValue: "Please select whether the agent is compliant with A2A.",
        });
      }
    }
    const requireMcpAgentJson = !isPackaged && isDeployedAgentMcpProtocol(basicInfo);
    const requireNoUiAuth = isPackaged || isDeployedAgentMcpProtocol(basicInfo);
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
      } else if (basicInfo.mcpAuthenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.BASIC) {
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
      }
    }
  }
}

export function getDeployedAgentRoiFieldErrors(roiValue, tr) {
  const errors = {};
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
                  oauth_token_url: mcpConfig.credentials.tokenUrl,
                }
              : {}),
            ...(mcpConfig.authenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.BASIC
              ? {
                  username: mcpConfig.credentials.username,
                  password: mcpConfig.credentials.password,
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
