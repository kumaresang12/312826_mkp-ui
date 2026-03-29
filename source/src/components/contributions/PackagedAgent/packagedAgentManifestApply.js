import { deployedMoneyToNumber } from "../DeployedAgent/deployedAgentRegistrationUtils";
import { DEPLOYED_AGENT_MCP_AUTH_TYPES } from "../DeployedAgent/registerActivateDeployedAgentHelpers";
import { getPackagedManifestInvocationRoute, joinAppUrlAndInvocationRoute } from "./packagedAgentEndpointUtils";

function normalizeComplianceValue(value) {
  const normalized = String(value || "").trim().toLowerCase();
  if (["true", "yes", "compliant", "pass", "passed"].includes(normalized)) return "compliant";
  if (["false", "no", "non-compliant", "not compliant", "non compliant", "non_compliant", "failed"].includes(normalized)) {
    return "non_compliant";
  }
  return "";
}

function complianceStatusFromField(field) {
  if (field == null || field === "") return "";
  if (typeof field === "object" && !Array.isArray(field) && field.status != null) {
    return normalizeComplianceValue(field.status);
  }
  return normalizeComplianceValue(typeof field === "string" ? field : "");
}

function normalizeAudienceValue(value) {
  const normalized = String(value || "").trim().toLowerCase();
  if (["internal"].includes(normalized)) return "Internal";
  if (["consumer-facing", "consumer_facing", "consumer", "consumer facing", "external"].includes(normalized)) {
    return "Consumer-Facing";
  }
  return "";
}

/** @returns {boolean|null} true / false / null when unknown or not applicable */
function normalizeManifestHasUIEnabled(value) {
  if (value == null || value === "") return null;
  if (typeof value === "boolean") return value;
  const s = String(value).trim().toLowerCase();
  if (["true", "yes", "1"].includes(s)) return true;
  if (["false", "no", "0"].includes(s)) return false;
  if (["na", "n/a"].includes(s)) return null;
  return null;
}

/** @returns {boolean|null} */
function normalizeManifestAuthRequired(value) {
  if (value == null || value === "") return null;
  if (typeof value === "boolean") return value;
  const s = String(value).trim().toLowerCase();
  if (["true", "yes", "1"].includes(s)) return true;
  if (["false", "no", "0", "na", "n/a"].includes(s)) return false;
  return null;
}

/** Maps manifest authentication.type to DEPLOYED_AGENT_MCP_AUTH_TYPES values; "" if N/A or unknown. */
function mapManifestAuthTypeToMcpDropdown(typeRaw) {
  if (typeRaw == null || typeRaw === "") return "";
  const s = String(typeRaw).trim().toLowerCase();
  if (["na", "n/a", "-", "none"].includes(s)) return "";
  if (s === "oauth" || s === "oauth2") return DEPLOYED_AGENT_MCP_AUTH_TYPES.OAUTH;
  if (["bearer", "bearer_token"].includes(s)) return DEPLOYED_AGENT_MCP_AUTH_TYPES.BEARER;
  if (["api_key", "apikey", "api key"].includes(s)) return DEPLOYED_AGENT_MCP_AUTH_TYPES.API_KEY;
  if (s === "jwt") return DEPLOYED_AGENT_MCP_AUTH_TYPES.JWT;
  if (s === "basic") return DEPLOYED_AGENT_MCP_AUTH_TYPES.BASIC;
  return "";
}

function getPackagedManifestHasUIBlock(parsedManifest) {
  const dep = parsedManifest.deployment && typeof parsedManifest.deployment === "object" ? parsedManifest.deployment : null;
  if (dep?.hasUI && typeof dep.hasUI === "object") return dep.hasUI;
  if (parsedManifest.hasUI && typeof parsedManifest.hasUI === "object") return parsedManifest.hasUI;
  return null;
}

/**
 * Maps manifest.json into Packaged Agent form state.
 */
export function applyPackagedManifestToFormState(parsedManifest, ctx) {
  const {
    domainApiOptions,
    departmentApiOptions,
    departmentOptions,
    setBasicInfo,
    setRoiValue,
    setValidationForm,
  } = ctx;

  const basic = parsedManifest.basic_info || {};
  const roiLegacy = parsedManifest.roi_and_value || parsedManifest["roi_&_value"] || {};
  const roiNew = parsedManifest.roiAndValue && typeof parsedManifest.roiAndValue === "object" ? parsedManifest.roiAndValue : null;
  const useNewRoi = Boolean(roiNew);
  const valueMetrics = roiLegacy.value_metrics || {};
  const baselineLegacy = roiLegacy.current_baseline || {};
  const businessLegacy = roiLegacy.business_outcome || {};
  const pricingNew = roiNew?.pricing && typeof roiNew.pricing === "object" ? roiNew.pricing : {};
  const baselineNew = roiNew?.currentBaseline && typeof roiNew.currentBaseline === "object" ? roiNew.currentBaseline : {};
  const businessNew = roiNew?.businessOutcomes && typeof roiNew.businessOutcomes === "object" ? roiNew.businessOutcomes : {};
  const roiBlockNew = roiNew?.roi && typeof roiNew.roi === "object" ? roiNew.roi : {};
  const usageBlock = parsedManifest.usage && typeof parsedManifest.usage === "object" ? parsedManifest.usage : {};
  const runsFromUsage = usageBlock.total_runs != null ? usageBlock.total_runs : usageBlock.totalRuns;

  const rawDomain = Array.isArray(parsedManifest.domain) ? parsedManifest.domain : basic.domain;
  const manifestDomains = Array.isArray(rawDomain)
    ? rawDomain.map((domain) => String(domain).replace(/\//g, " ").trim()).filter(Boolean)
    : rawDomain
      ? [String(rawDomain).replace(/\//g, " ").trim()].filter(Boolean)
      : [];
  const matchedDomains = manifestDomains
    .map((domain) =>
      domainApiOptions.find((option) => {
        const optionName = String(option?.domainName || "").toLowerCase();
        const domainName = domain.toLowerCase();
        return optionName === domainName || optionName.includes(domainName) || domainName.includes(optionName);
      })
    )
    .map((domain) => (domain ? String(domain.domainId) : ""))
    .filter(Boolean);

  const manifestDepartment = String(parsedManifest.department || basic.department || "").trim();
  const normalizedDept = manifestDepartment.replace(/\//g, " ").trim();
  const matchedDeptApi = departmentApiOptions.find((option) => {
    const optionName = String(option?.departmentName || "").replace(/\//g, " ").trim().toLowerCase();
    const dep = normalizedDept.toLowerCase();
    return optionName === dep || optionName.includes(dep) || dep.includes(optionName);
  });
  const matchedDepartment = !matchedDeptApi
    ? departmentOptions.find((department) => {
        const name = String(department || "").replace(/\//g, " ").toLowerCase();
        const dep = normalizedDept.toLowerCase();
        return name === dep || name.includes(dep) || dep.includes(name);
      })
    : null;

  const capList = Array.isArray(parsedManifest.capabilities)
    ? parsedManifest.capabilities
    : Array.isArray(basic.capabilities)
      ? basic.capabilities
      : null;
  const manifestCapabilities = Array.isArray(capList) ? capList.map((c) => String(c).trim()).filter(Boolean) : null;

  const invRoute = getPackagedManifestInvocationRoute(parsedManifest);
  const appUrl =
    typeof process !== "undefined" && process.env && process.env.APP_URL ? String(process.env.APP_URL) : "";
  const fullEndpointFromManifest = joinAppUrlAndInvocationRoute(appUrl, invRoute);

  setBasicInfo((prev) => {
    const hasUiBlock = getPackagedManifestHasUIBlock(parsedManifest);
    const enabledNorm = hasUiBlock != null ? normalizeManifestHasUIEnabled(hasUiBlock.enabled) : null;
    const nextHasUI = enabledNorm === true ? "yes" : enabledNorm === false ? "no" : prev.hasUI;

    const rawAuth =
      hasUiBlock?.config && typeof hasUiBlock.config === "object" && hasUiBlock.config.authentication != null
        ? hasUiBlock.config.authentication
        : null;
    const auth = rawAuth && typeof rawAuth === "object" && !Array.isArray(rawAuth) ? rawAuth : null;
    const reqNorm = auth ? normalizeManifestAuthRequired(auth.required) : null;
    const mappedAuthType = auth ? mapManifestAuthTypeToMcpDropdown(auth.type) : "";
    let nextMcpAuthType = prev.mcpAuthenticationType;
    if (reqNorm === true && mappedAuthType) {
      nextMcpAuthType = mappedAuthType;
    }

    const nextPackagedRoute = invRoute !== "" ? invRoute : prev.packagedInvocationRoute;

    let nextDeployed = prev.deployedAgentEndpoint;
    if (nextHasUI === "yes") {
      nextDeployed =
        invRoute !== "" ? fullEndpointFromManifest : joinAppUrlAndInvocationRoute(appUrl, String(nextPackagedRoute ?? ""));
    } else if (nextHasUI === "no") {
      nextDeployed = "";
    }

    return {
      ...prev,
      name: String(parsedManifest.stepName || basic.name || prev.name || "").trim() || prev.name,
      version: String(parsedManifest.version || basic.version || prev.version || "").trim() || prev.version,
      description: String(parsedManifest.description || basic.description || prev.description || "").trim() || prev.description,
      domains: matchedDomains.length > 0 ? matchedDomains : prev.domains,
      departmentId: matchedDeptApi
        ? String(matchedDeptApi.departmentId)
        : matchedDepartment
          ? String(matchedDepartment)
          : prev.departmentId,
      capabilities: manifestCapabilities != null ? manifestCapabilities : prev.capabilities,
      packagedInvocationRoute: nextPackagedRoute,
      hasUI: nextHasUI,
      mcpAuthenticationType: nextMcpAuthType,
      deployedAgentEndpoint: nextDeployed,
    };
  });

  setRoiValue((prev) => {
    const businessOutcome = useNewRoi
      ? businessNew.expectedBusinessOutcome || prev.expectedBusinessOutcome
      : businessLegacy.expected_business_outcome || prev.expectedBusinessOutcome;
    const problem = useNewRoi
      ? businessNew.problemBeingSolved || prev.problemBeingSolved
      : businessLegacy.problem_being_solved || prev.problemBeingSolved;
    if (useNewRoi) {
      let monthlySavingsStr =
        roiBlockNew.monthlyCostSaved != null && String(roiBlockNew.monthlyCostSaved).trim() !== ""
          ? String(roiBlockNew.monthlyCostSaved).trim()
          : prev.monthlySavings;
      if (!String(monthlySavingsStr || "").trim()) {
        const m = deployedMoneyToNumber(baselineNew.monthlyManualCost);
        const p = deployedMoneyToNumber(pricingNew.estimatedMonthlyPrice);
        if (m > 0 && p >= 0) monthlySavingsStr = `$${Math.round(m - p)}`;
      }
      const estRuns =
        pricingNew.estimatedRunsPerMonth != null && String(pricingNew.estimatedRunsPerMonth).trim() !== ""
          ? String(pricingNew.estimatedRunsPerMonth)
          : runsFromUsage != null && String(runsFromUsage).trim() !== ""
            ? String(runsFromUsage)
            : prev.estimatedRunsPerMonth;
      return {
        ...prev,
        expectedBusinessOutcome: businessOutcome,
        problemBeingSolved: problem,
        pricePerRun: pricingNew.pricePerRun != null ? String(pricingNew.pricePerRun) : prev.pricePerRun,
        timeSavedPerRun: pricingNew.timeSavedPerRun != null ? String(pricingNew.timeSavedPerRun) : prev.timeSavedPerRun,
        estimatedRunsPerMonth: estRuns,
        estimatedMonthlyPrice:
          pricingNew.estimatedMonthlyPrice != null ? String(pricingNew.estimatedMonthlyPrice) : prev.estimatedMonthlyPrice,
        monthlyManualCost: baselineNew.monthlyManualCost != null ? String(baselineNew.monthlyManualCost) : prev.monthlyManualCost,
        monthlyManualHours: baselineNew.monthlyManualHours != null ? String(baselineNew.monthlyManualHours) : prev.monthlyManualHours,
        monthlySavings: monthlySavingsStr || prev.monthlySavings,
      };
    }
    return {
      ...prev,
      expectedBusinessOutcome: businessOutcome,
      problemBeingSolved: problem,
      timeSavedPerExecution:
        valueMetrics.time_saved_per_execution != null ? String(valueMetrics.time_saved_per_execution) : prev.timeSavedPerExecution,
      costPerExecution: valueMetrics.cost_per_execution != null ? String(valueMetrics.cost_per_execution) : prev.costPerExecution,
      executionsPerMonth:
        valueMetrics.executions_per_month != null ? String(valueMetrics.executions_per_month) : prev.executionsPerMonth,
      monthlySavings:
        valueMetrics.monthly_savings != null && String(valueMetrics.monthly_savings).trim() !== ""
          ? String(valueMetrics.monthly_savings)
          : prev.monthlySavings,
      monthlyManualEffort:
        baselineLegacy.monthly_manual_effort != null ? String(baselineLegacy.monthly_manual_effort) : prev.monthlyManualEffort,
      monthlyManualCost:
        baselineLegacy.monthly_manual_cost != null ? String(baselineLegacy.monthly_manual_cost) : prev.monthlyManualCost,
    };
  });

  const mapValidationsAudience = (arr) => {
    if (!Array.isArray(arr)) return null;
    const out = [];
    arr.forEach((a) => {
      const n = String(a || "").trim().toLowerCase();
      if (n === "both") {
        out.push("Internal", "Consumer-Facing");
      } else {
        const v = normalizeAudienceValue(a);
        if (v) out.push(v);
      }
    });
    return [...new Set(out)];
  };
  const audienceFromValidations = mapValidationsAudience(parsedManifest.validations?.audience);
  const complianceChecks = parsedManifest.validations?.complianceChecks;
  let a2aFromChecks = "";
  let mcpFromChecks = "";
  if (Array.isArray(complianceChecks)) {
    complianceChecks.forEach((c) => {
      if (!c || typeof c !== "object") return;
      const n = String(c.name || "").toLowerCase();
      const st = complianceStatusFromField(c);
      if (!st) return;
      if (n.includes("a2a")) a2aFromChecks = st;
      if (n.includes("mcp")) mcpFromChecks = st;
    });
  }
  setValidationForm((prev) => ({
    ...prev,
    audience: audienceFromValidations?.length
      ? audienceFromValidations
      : Array.isArray(parsedManifest?.audience?.target_audience)
        ? parsedManifest.audience.target_audience.map(normalizeAudienceValue).filter(Boolean)
        : prev.audience,
    a2aCompliant: a2aFromChecks || complianceStatusFromField(parsedManifest?.compliance?.a2a_protocol_compliance) || prev.a2aCompliant,
    mcpCompliant: mcpFromChecks || complianceStatusFromField(parsedManifest?.compliance?.mcp_compliance) || prev.mcpCompliant,
  }));
}
