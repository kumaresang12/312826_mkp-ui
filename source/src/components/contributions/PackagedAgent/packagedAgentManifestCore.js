/**
 * Packaged Agent: manifest parse/validate, template shape cache, and apply-to-form.
 * Single module to keep the Packaged flow compact and independent of Deployed Agent code.
 */

import {
  deployedMoneyToNumber,
  getPackagedManifestInvocationRoute,
  getPackagedManifestServicePort,
  joinAppUrlAndInvocationRoute,
} from "./packagedAgentRegistrationUtils";
import { normalizeAudienceToInternalExternal } from "../agentAudienceTypes";
import { PACKAGED_MCP_AUTH_TYPES } from "./packagedAgentFormHelpers";

/** Bundled template (comments preserved); used for download + structural reference. */
export const PACKAGED_MANIFEST_TEMPLATE_TXT_URL = new URL(
  "../../../helpers/asset/files/packagedagentmanifesttemplate.txt",
  import.meta.url
);

export const PACKAGED_MANIFEST_DOWNLOAD_FILENAME = "packagedagentmanifesttemplate.json";

let cachedPackagedTemplateShape = null;

export function removeManifestCommentKeys(value) {
  if (Array.isArray(value)) {
    return value.map(removeManifestCommentKeys);
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => {
          const normalized = String(key || "").trim().toLowerCase();
          return !(normalized === "__comments" || normalized.startsWith("__comment"));
        })
        .map(([key, inner]) => [key, removeManifestCommentKeys(inner)])
    );
  }
  return value;
}

function isSubsetOfTemplate(templateObj, dataObj) {
  if (Array.isArray(dataObj)) {
    return Array.isArray(templateObj);
  }
  if (dataObj && typeof dataObj === "object") {
    if (!templateObj || typeof templateObj !== "object" || Array.isArray(templateObj)) return false;
    return Object.keys(dataObj).every((key) => isSubsetOfTemplate(templateObj[key], dataObj[key]));
  }
  return templateObj !== undefined;
}

export function isManifestStructurallyCompatible(templateObj, manifestObj) {
  if (!manifestObj || typeof manifestObj !== "object" || Array.isArray(manifestObj)) return false;
  const uploadFitsTemplate = isSubsetOfTemplate(templateObj, manifestObj);
  const templateFitsUpload = isSubsetOfTemplate(manifestObj, templateObj);
  return uploadFitsTemplate || templateFitsUpload;
}

function stripBom(input) {
  if (typeof input !== "string") return input;
  return input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
}

function normalizeJsonDoubleQuotes(input) {
  if (typeof input !== "string") return input;
  return input
    .replace(/\uFEFF/g, "")
    .replace(/\u201c/g, '"')
    .replace(/\u201d/g, '"')
    .replace(/\u00ab/g, '"')
    .replace(/\u00bb/g, '"');
}

export function stripJsonComments(input) {
  if (typeof input !== "string") return input;
  const out = [];
  let i = 0;
  let inString = false;
  let escape = false;
  while (i < input.length) {
    const c = input[i];
    if (escape) {
      out.push(c);
      escape = false;
      i++;
      continue;
    }
    if (c === "\\" && inString) {
      out.push(c);
      escape = true;
      i++;
      continue;
    }
    if (c === '"') {
      inString = !inString;
      out.push(c);
      i++;
      continue;
    }
    if (!inString && c === "/" && input[i + 1] === "*") {
      const end = input.indexOf("*/", i + 2);
      if (end === -1) {
        out.push(c);
        i++;
        continue;
      }
      i = end + 2;
      continue;
    }
    if (!inString && c === "/" && input[i + 1] === "/") {
      while (i < input.length && input[i] !== "\n" && input[i] !== "\r") i++;
      continue;
    }
    out.push(c);
    i++;
  }
  return out.join("");
}

function removeTrailingCommas(json) {
  const out = [];
  let inString = false;
  let escape = false;
  for (let i = 0; i < json.length; i++) {
    const c = json[i];
    if (escape) {
      out.push(c);
      escape = false;
      continue;
    }
    if (c === "\\" && inString) {
      out.push(c);
      escape = true;
      continue;
    }
    if (c === '"') {
      inString = !inString;
      out.push(c);
      continue;
    }
    if (inString) {
      out.push(c);
      continue;
    }
    if (c === ",") {
      let j = i + 1;
      while (j < json.length && /\s/u.test(json[j])) j++;
      if (j < json.length && (json[j] === "}" || json[j] === "]")) {
        continue;
      }
    }
    out.push(c);
  }
  return out.join("");
}

function tryParseJsonWithRecovery(raw) {
  let lastError = "";
  const attempt = (text) => {
    try {
      return { ok: true, parsed: JSON.parse(text) };
    } catch (e) {
      lastError = e instanceof Error ? e.message : String(e);
      return null;
    }
  };

  let s = stripBom(String(raw)).trim();
  let r = attempt(s);
  if (r) return r;

  s = normalizeJsonDoubleQuotes(s);
  r = attempt(s);
  if (r) return r;

  s = stripJsonComments(s);
  r = attempt(s);
  if (r) return r;

  s = removeTrailingCommas(s);
  r = attempt(s);
  if (r) return r;

  return { ok: false, parseError: lastError };
}

export function parsePackagedManifestJsonString(content, tr) {
  if (!content || !String(content).trim()) {
    return {
      ok: false,
      errors: [
        tr("ppl.registerActivate.manifest.errors.noFileSelected", {
          defaultValue: "Please browse a manifest file before loading.",
        }),
      ],
    };
  }

  const result = tryParseJsonWithRecovery(content);
  if (result.ok) {
    return { ok: true, parsed: removeManifestCommentKeys(result.parsed) };
  }

  const parseError = result.parseError || "";
  const base = tr("ppl.registerActivate.manifest.errors.parseFailed", {
    defaultValue: "Unable to parse JSON manifest file.",
  });
  const message = parseError ? `${base} ${parseError}` : base;

  return {
    ok: false,
    errors: [message],
  };
}

/**
 * Parses `packagedagentmanifesttemplate.txt` once and caches the shape for structural checks.
 */
export async function loadPackagedManifestTemplateShapeCached(tr) {
  if (cachedPackagedTemplateShape) return cachedPackagedTemplateShape;
  try {
    const res = await fetch(PACKAGED_MANIFEST_TEMPLATE_TXT_URL, { cache: "no-cache" });
    if (!res.ok) throw new Error(String(res.status));
    const text = await res.text();
    if (!String(text).trim()) throw new Error("empty");
    const r = parsePackagedManifestJsonString(text, tr);
    if (!r.ok) throw new Error("parse");
    cachedPackagedTemplateShape = r.parsed;
    return cachedPackagedTemplateShape;
  } catch {
    return null;
  }
}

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

function normalizeManifestHasUIEnabled(value) {
  if (value == null || value === "") return null;
  if (typeof value === "boolean") return value;
  const s = String(value).trim().toLowerCase();
  if (["true", "yes", "1"].includes(s)) return true;
  if (["false", "no", "0"].includes(s)) return false;
  if (["na", "n/a"].includes(s)) return null;
  return null;
}

function normalizeManifestAuthRequired(value) {
  if (value == null || value === "") return null;
  if (typeof value === "boolean") return value;
  const s = String(value).trim().toLowerCase();
  if (["true", "yes", "1"].includes(s)) return true;
  if (["false", "no", "0", "na", "n/a"].includes(s)) return false;
  return null;
}

function mapManifestAuthTypeToMcpDropdown(typeRaw) {
  if (typeRaw == null || typeRaw === "") return "";
  const s = String(typeRaw).trim().toLowerCase();
  if (["na", "n/a", "-", "none"].includes(s)) return "";
  if (s === "oauth" || s === "oauth2") return PACKAGED_MCP_AUTH_TYPES.OAUTH;
  if (["bearer", "bearer_token"].includes(s)) return PACKAGED_MCP_AUTH_TYPES.BEARER;
  if (["api_key", "apikey", "api key"].includes(s)) return PACKAGED_MCP_AUTH_TYPES.API_KEY;
  if (s === "jwt") return PACKAGED_MCP_AUTH_TYPES.JWT;
  if (s === "basic") return PACKAGED_MCP_AUTH_TYPES.BASIC;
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
    selectedDepartmentApiId,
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

  const catalogDeptNum =
    selectedDepartmentApiId != null && selectedDepartmentApiId !== ""
      ? Number(selectedDepartmentApiId)
      : NaN;
  const catalogDepartmentIdStr =
    Number.isFinite(catalogDeptNum) && catalogDeptNum > 0 ? String(catalogDeptNum) : "";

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

    const manifestPort = getPackagedManifestServicePort(parsedManifest);
    const nextPort = manifestPort !== "" ? manifestPort : prev.port;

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
      departmentId: catalogDepartmentIdStr || prev.departmentId,
      capabilities: manifestCapabilities != null ? manifestCapabilities : prev.capabilities,
      packagedInvocationRoute: nextPackagedRoute,
      port: nextPort,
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
        const v = normalizeAudienceToInternalExternal(a);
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
        ? parsedManifest.audience.target_audience.map(normalizeAudienceToInternalExternal).filter(Boolean)
        : prev.audience,
    a2aCompliant: a2aFromChecks || complianceStatusFromField(parsedManifest?.compliance?.a2a_protocol_compliance) || prev.a2aCompliant,
    mcpCompliant: mcpFromChecks || complianceStatusFromField(parsedManifest?.compliance?.mcp_compliance) || prev.mcpCompliant,
  }));
}
