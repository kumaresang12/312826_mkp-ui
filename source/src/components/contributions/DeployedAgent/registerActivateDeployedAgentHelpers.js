import { getDeployedManifestEndpoints } from "../../../helpers/deployedManifestMap";
import {
  combineDeployedAgentEndpoint,
  deployedMoneyToNumber,
  deployedTimeSavedToMinutes,
  roundToOneDecimal,
} from "./deployedAgentRegistrationUtils";
import { parseDeployedManifestFileContent } from "./deployedAgentManifestParse";

export const DEPLOYED_AGENT_MODE_ID = "deployed";

export const DEPLOYED_AGENT_FORM_TAB_ORDER = ["technical", "basic", "roi", "validation"];

export const DEPLOYED_AGENT_BASIC_INFO_INITIAL_FIELDS = {
  deployedAgentEndpoint: "",
  isMcpAgent: "",
  mcpAgentJsonFileName: "",
  mcpAgentJsonData: null,
};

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

export function parseManifestJsonForAgentMode(manifestFileContent, selectedMode, tr) {
  if (!manifestFileContent) {
    return {
      ok: false,
      errors: [
        tr("ppl.registerActivate.manifest.errors.noFileSelected", {
          defaultValue: "Please browse a manifest file before loading.",
        }),
      ],
    };
  }
  let parsedManifest = null;
  if (isDeployedAgentMode(selectedMode)) {
    try {
      parsedManifest = JSON.parse(manifestFileContent);
    } catch {
      try {
        parsedManifest = parseDeployedManifestFileContent(manifestFileContent);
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
    }
  } else {
    try {
      parsedManifest = JSON.parse(manifestFileContent);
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
  }
  if (isDeployedAgentMode(selectedMode)) {
    if (!parsedManifest || typeof parsedManifest !== "object") {
      return {
        ok: false,
        errors: [
          tr("ppl.registerActivate.manifest.errors.invalidDeployed", {
            defaultValue: "Invalid manifest file.",
          }),
        ],
      };
    }
  }
  return { ok: true, parsed: parsedManifest };
}

export function applyDeployedAgentBasicTabValidation(errors, { selectedMode, basicInfo, tr }) {
  if (!isDeployedAgentMode(selectedMode)) return;
  if (!basicInfo.hasUI) {
    errors.hasUI = tr("ppl.registerActivate.basic.errors.hasUIRequired", { defaultValue: "Has UI is required." });
  }
  if (basicInfo.hasUI === "yes" && !basicInfo.deployedAgentEndpoint.trim()) {
    errors.deployedAgentEndpoint = tr("ppl.registerActivate.basic.errors.deployedEndpointRequired", {
      defaultValue: "Agent endpoint is required.",
    });
  }
  if (basicInfo.hasUI === "no") {
    if (!basicInfo.isMcpAgent) {
      errors.isMcpAgent = tr("ppl.registerActivate.basic.errors.isMcpRequired", {
        defaultValue: "Please indicate whether the agent is an MCP.",
      });
    }
    if (basicInfo.isMcpAgent === "yes" && basicInfo.mcpAgentJsonData == null) {
      errors.mcpAgentJson = tr("ppl.registerActivate.basic.errors.mcpJsonRequired", {
        defaultValue: "Upload a valid MCP agent JSON file.",
      });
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

export function applyDeployedAgentSaveManifestPatch(manifestPayload, { baseManifest, basicInfo, roiValue }) {
  manifestPayload.deployment = {
    ...(baseManifest.deployment || {}),
    hasUI: {
      ...(baseManifest.deployment?.hasUI || {}),
      enabled: basicInfo.hasUI === "yes",
    },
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
