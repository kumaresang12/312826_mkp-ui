/**
 * Build `addManifestToObjectStore` payloads: start from `hostedagentmanifesttemplate.json`,
 * merge the flow-specific manifest (Packaged / Deployed) so the stored JSON matches the hosted shape.
 */

import hostedAgentManifestTemplate from "@/helpers/asset/files/hostedagentmanifesttemplate.json";
import { audienceUiSelectionToApi } from "./agentAudienceTypes";

function cloneDeep(value) {
  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return null;
  }
}

function isPrimitiveArray(arr) {
  if (!Array.isArray(arr)) return false;
  return arr.every((x) => x === null || ["string", "number", "boolean"].includes(typeof x));
}

/**
 * Recursively merge `source` into `base` where keys exist on `base` (hosted template shape wins).
 * Arrays of primitives are replaced wholesale when `source` is non-empty.
 */
export function mergeSourceIntoHostedTemplate(base, source) {
  if (source === undefined || source === null) return base;
  if (Array.isArray(base) && Array.isArray(source)) {
    if (source.length === 0) return base;
    if (isPrimitiveArray(base) && isPrimitiveArray(source)) {
      return [...source];
    }
    return source.map((item, index) => {
      const templateItem = index < base.length ? base[index] : undefined;
      if (
        templateItem !== undefined &&
        typeof templateItem === "object" &&
        templateItem !== null &&
        !Array.isArray(templateItem) &&
        typeof item === "object" &&
        item !== null &&
        !Array.isArray(item)
      ) {
        return mergeSourceIntoHostedTemplate(cloneDeep(templateItem) ?? {}, item);
      }
      return item;
    });
  }
  if (typeof base === "object" && base !== null && !Array.isArray(base)) {
    if (typeof source !== "object" || source === null || Array.isArray(source)) return base;
    const out = { ...base };
    for (const key of Object.keys(base)) {
      if (Object.prototype.hasOwnProperty.call(source, key)) {
        out[key] = mergeSourceIntoHostedTemplate(base[key], source[key]);
      }
    }
    return out;
  }
  return source;
}

/** Map `basic_info` and similar aliases so top-level hosted keys receive values from packaged-style manifests. */
export function liftManifestAliasesForHostedMerge(source) {
  if (!source || typeof source !== "object") return {};
  const out = { ...source };
  const bi = source.basic_info;
  if (bi && typeof bi === "object") {
    if (out.stepName == null || String(out.stepName).trim() === "") {
      const n = bi.name != null ? String(bi.name).trim() : "";
      if (n) out.stepName = n;
    }
    if (out.version == null || String(out.version).trim() === "") {
      const v = bi.version != null ? String(bi.version).trim() : "";
      if (v) out.version = v;
    }
    if (out.description == null || String(out.description).trim() === "") {
      const d = bi.description != null ? String(bi.description).trim() : "";
      if (d) out.description = d;
    }
    if ((!Array.isArray(out.domain) || out.domain.length === 0) && bi.domain != null) {
      out.domain = Array.isArray(bi.domain) ? [...bi.domain] : [bi.domain];
    }
    if ((out.department == null || String(out.department).trim() === "") && bi.department != null) {
      const dep = String(bi.department).trim();
      if (dep) out.department = dep;
    }
    if (Array.isArray(bi.capabilities) && bi.capabilities.length) {
      out.capabilities = bi.capabilities.map((c) => String(c).trim()).filter(Boolean);
    }
  }
  return out;
}

/**
 * Deployed flow: merge latest ROI / validation form into manifest before hosted shaping.
 */
export function enrichDeployedManifestWithRoiValidation(manifest, roiValue, validationForm) {
  const root = cloneDeep(manifest);
  if (!root || typeof root !== "object") return null;

  if (!root.roiAndValue || typeof root.roiAndValue !== "object") root.roiAndValue = {};
  const rv = root.roiAndValue;
  if (!rv.businessOutcomes || typeof rv.businessOutcomes !== "object") rv.businessOutcomes = {};
  rv.businessOutcomes.expectedBusinessOutcome = String(
    roiValue?.expectedBusinessOutcome ?? rv.businessOutcomes.expectedBusinessOutcome ?? ""
  ).trim();
  rv.businessOutcomes.problemBeingSolved = String(
    roiValue?.problemBeingSolved ?? rv.businessOutcomes.problemBeingSolved ?? ""
  ).trim();

  if (!rv.pricing || typeof rv.pricing !== "object") rv.pricing = {};
  rv.pricing.pricePerRun = String(roiValue?.pricePerRun ?? rv.pricing.pricePerRun ?? "").trim();
  rv.pricing.timeSavedPerRun = String(roiValue?.timeSavedPerRun ?? rv.pricing.timeSavedPerRun ?? "").trim();
  rv.pricing.estimatedRunsPerMonth = String(
    roiValue?.estimatedRunsPerMonth ?? rv.pricing.estimatedRunsPerMonth ?? ""
  ).trim();
  rv.pricing.estimatedMonthlyPrice = String(
    roiValue?.estimatedMonthlyPrice ?? rv.pricing.estimatedMonthlyPrice ?? ""
  ).trim();

  if (!rv.currentBaseline || typeof rv.currentBaseline !== "object") rv.currentBaseline = {};
  rv.currentBaseline.monthlyManualCost = String(
    roiValue?.monthlyManualCost ?? rv.currentBaseline.monthlyManualCost ?? ""
  ).trim();
  rv.currentBaseline.monthlyManualHours = String(
    roiValue?.monthlyManualHours ?? rv.currentBaseline.monthlyManualHours ?? ""
  ).trim();

  if (!rv.roi || typeof rv.roi !== "object") rv.roi = {};
  rv.roi.monthlyCostSaved = String(roiValue?.monthlySavings ?? rv.roi.monthlyCostSaved ?? "").trim();

  if (!root.validations || typeof root.validations !== "object") root.validations = {};
  const aud = audienceUiSelectionToApi(Array.isArray(validationForm?.audience) ? validationForm.audience : []);
  if (aud.length) root.validations.audience = aud;

  return root;
}

/**
 * @param {object} sourceManifest — merged manifest (UI + upload) for the flow
 * @param {{ assetType?: string, contributionType?: string }} [options]
 * @returns {{ ok: boolean, reason?: string, manifestJson: string, manifest?: object }}
 */
export function buildHostedManifestJsonForObjectStore(sourceManifest, options = {}) {
  if (!hostedAgentManifestTemplate || typeof hostedAgentManifestTemplate !== "object") {
    return { ok: false, reason: "missing_hosted_template", manifestJson: "" };
  }
  if (!sourceManifest || typeof sourceManifest !== "object") {
    return { ok: false, reason: "missing_source_manifest", manifestJson: "" };
  }

  const base = cloneDeep(hostedAgentManifestTemplate);
  if (!base) {
    return { ok: false, reason: "template_clone_failed", manifestJson: "" };
  }

  const lifted = liftManifestAliasesForHostedMerge(sourceManifest);
  let merged;
  try {
    merged = mergeSourceIntoHostedTemplate(base, lifted);
  } catch {
    return { ok: false, reason: "merge_failed", manifestJson: "" };
  }

  merged.lastUpdated = new Date().toISOString();
  if (options.assetType != null && String(options.assetType).trim()) {
    merged.assetType = String(options.assetType).trim();
  }
  if (options.contributionType != null && String(options.contributionType).trim()) {
    merged.contributionType = String(options.contributionType).trim();
  }

  let manifestJson = "";
  try {
    manifestJson = JSON.stringify(merged);
  } catch {
    return { ok: false, reason: "serialize_failed", manifestJson: "" };
  }
  if (!String(manifestJson).trim()) {
    return { ok: false, reason: "empty_json", manifestJson: "" };
  }
  return { ok: true, manifestJson, manifest: merged };
}
