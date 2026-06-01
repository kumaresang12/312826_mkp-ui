import { useEffect } from "react";
import {
  deployedMoneyToNumber,
  deployedTimeSavedToMinutes,
  roundToOneDecimal,
  tryParsePackagedPortInput,
} from "./packagedAgentRegistrationUtils";

export const PACKAGED_AGENT_MODE_ID = "packagedagent";

/** DB `authentication_type` values for MCP when Has UI = No */
export const PACKAGED_MCP_AUTH_TYPES = {
  OAUTH: "oauth",
  API_KEY: "api_key",
  BEARER: "bearer",
  JWT: "jwt",
  BASIC: "basic",
};

export function addAgentBooleanFromBasicInfo(value) {
  if (value === true) return true;
  if (value === false) return false;
  if (value == null) return false;
  const s = String(value).trim().toLowerCase();
  return s === "yes" || s === "true" || s === "1";
}

export const PACKAGED_BASIC_INFO_EXTRA_FIELDS = {
  /** Service port for `deployment.service_endpoint.port` (string in UI; validated 1–65535 or empty) */
  port: "",
  deployedAgentEndpoint: "",
  isMcpAgent: "",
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
};

export function isPackagedInvalidNoUiNoMcp(basicInfo) {
  return basicInfo?.hasUI === "no" && basicInfo?.isMcpAgent === "no";
}

export function isPackagedMcpBasicConfigIncomplete(basicInfo) {
  if (basicInfo?.hasUI !== "no" || basicInfo?.isMcpAgent !== "yes") return false;
  if (basicInfo.mcpAgentJsonData == null) return true;
  const t = basicInfo.mcpAuthenticationType;
  if (!t) return true;
  if (t === PACKAGED_MCP_AUTH_TYPES.API_KEY) return !String(basicInfo.mcpBearerToken ?? "").trim();
  if (t === PACKAGED_MCP_AUTH_TYPES.BEARER) return !String(basicInfo.mcpBearerToken ?? "").trim();
  if (t === PACKAGED_MCP_AUTH_TYPES.JWT) return !String(basicInfo.mcpJwtToken ?? "").trim();
  if (t === PACKAGED_MCP_AUTH_TYPES.OAUTH) {
    return (
      !String(basicInfo.mcpOAuthClientId ?? "").trim() ||
      !String(basicInfo.mcpOAuthClientSecret ?? "").trim() ||
      !String(basicInfo.mcpOAuthTokenUrl ?? "").trim()
    );
  }
  if (t === PACKAGED_MCP_AUTH_TYPES.BASIC) {
    return !String(basicInfo.mcpUsername ?? "").trim() || !String(basicInfo.mcpPassword ?? "").trim();
  }
  return true;
}

/** Mirrors deployed helper behavior when `selectedMode` is Packaged (see `applyDeployedAgentBasicTabValidation`). */
export function applyPackagedBasicTabValidation(errors, { basicInfo, tr }) {
  const portCheck = tryParsePackagedPortInput(basicInfo?.port);
  if (!portCheck.ok) {
    errors.port = tr("ppl.registerActivate.packagedAgent.errors.portInvalid", {
      defaultValue: "Enter a valid port from 1 to 65535, or leave empty.",
    });
  }
  if (!basicInfo.hasUI) {
    errors.hasUI = tr("ppl.registerActivate.basic.errors.hasUIRequired", { defaultValue: "Has UI is required." });
  }
  if (basicInfo.hasUI === "yes" && !basicInfo.deployedAgentEndpoint.trim()) {
    errors.deployedAgentEndpoint = tr("ppl.registerActivate.basic.errors.deployedEndpointRequired", {
      defaultValue: "Agent endpoint is required.",
    });
  }
  if (basicInfo.hasUI === "no") {
    const isPackaged = true;
    if (!isPackaged) {
      if (isPackagedInvalidNoUiNoMcp(basicInfo)) {
        errors.deployedAgentNoUiNoMcp = tr("ppl.registerActivate.basic.errors.deployedNoUiNoMcpInvalid", {
          defaultValue:
            "This configuration is not valid: without a UI you must register as an MCP agent, or enable Has UI. Choose “Yes” for “Is the agent an MCP?” or change Has UI.",
        });
        errors.isMcpAgent = tr("ppl.registerActivate.basic.errors.deployedNoUiNoMcpInvalidShort", {
          defaultValue: "Select “Yes” for MCP or enable Has UI.",
        });
      } else if (!basicInfo.isMcpAgent) {
        errors.isMcpAgent = tr("ppl.registerActivate.basic.errors.isMcpRequired", {
          defaultValue: "Please indicate whether the agent is an MCP.",
        });
      }
    }
    const requireMcpAgentJson = !isPackaged && basicInfo.isMcpAgent === "yes";
    const requireNoUiAuth = isPackaged || basicInfo.isMcpAgent === "yes";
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
      } else if (basicInfo.mcpAuthenticationType === PACKAGED_MCP_AUTH_TYPES.API_KEY) {
        if (!String(basicInfo.mcpBearerToken ?? "").trim()) {
          errors.mcpBearerToken = tr("ppl.registerActivate.basic.errors.mcpBearerTokenRequired", {
            defaultValue: "Bearer token is required.",
          });
        }
      } else if (basicInfo.mcpAuthenticationType === PACKAGED_MCP_AUTH_TYPES.BEARER) {
        if (!String(basicInfo.mcpBearerToken ?? "").trim()) {
          errors.mcpBearerToken = tr("ppl.registerActivate.basic.errors.mcpBearerTokenRequired", {
            defaultValue: "Bearer token is required.",
          });
        }
      } else if (basicInfo.mcpAuthenticationType === PACKAGED_MCP_AUTH_TYPES.JWT) {
        if (!String(basicInfo.mcpJwtToken ?? "").trim()) {
          errors.mcpJwtToken = tr("ppl.registerActivate.basic.errors.mcpJwtTokenRequired", {
            defaultValue: "JWT is required.",
          });
        }
      } else if (basicInfo.mcpAuthenticationType === PACKAGED_MCP_AUTH_TYPES.OAUTH) {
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
      } else if (basicInfo.mcpAuthenticationType === PACKAGED_MCP_AUTH_TYPES.BASIC) {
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

export function getPackagedRoiFieldErrors(roiValue, tr) {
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

export function computePackagedRoiEstimates(roiValue) {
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

export function useRegisterActivatePackagedRoiEstimates(roiValue, setRoiEstimates) {
  useEffect(() => {
    setRoiEstimates(computePackagedRoiEstimates(roiValue));
  }, [setRoiEstimates, roiValue]);
}
