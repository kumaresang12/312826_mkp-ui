/** Deployed-agent manifest (flat schema) → UI shapes and endpoint extraction. */

const PLACEHOLDER_PATH = /^(readiness path|liveness path|health endpoint|execution route|method|payload type|chosen runtime)\.?$/i;

export function isPlaceholderManifestPath(value) {
  const s = String(value ?? "").trim();
  if (!s) return true;
  return PLACEHOLDER_PATH.test(s);
}

function parseMoney(value) {
  const n = Number.parseFloat(String(value ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function parseTimeToMinutes(value) {
  const str = String(value ?? "").trim().toLowerCase();
  const n = Number.parseFloat(str.replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(n)) return 0;
  if (str.includes("hour")) return n * 60;
  return n;
}

function readInputPromptMap(manifest) {
  if (!manifest || typeof manifest !== "object") return null;
  const rootIo = manifest.input_output && typeof manifest.input_output === "object" ? manifest.input_output : null;
  const fromRoot = rootIo?.input?.input_prompt;
  if (fromRoot && typeof fromRoot === "object") return fromRoot;
  const usage = manifest.usage && typeof manifest.usage === "object" ? manifest.usage : null;
  const usageIo = usage && (usage.input_output || usage.inputOutput);
  const usageIoObj = usageIo && typeof usageIo === "object" ? usageIo : null;
  const fromUsage = usageIoObj?.input?.input_prompt;
  if (fromUsage && typeof fromUsage === "object") return fromUsage;
  return null;
}

export function extractFirstInputPromptEndpoint(manifest) {
  const prompts = readInputPromptMap(manifest);
  if (!prompts || typeof prompts !== "object") return "";
  for (const key of Object.keys(prompts)) {
    const block = prompts[key];
    if (block && typeof block === "object" && typeof block.endpoint === "string") {
      const e = block.endpoint.trim();
      if (e && !isPlaceholderManifestPath(e)) return e;
    }
  }
  return "";
}

function readinessPathFromHealthBlock(health) {
  if (!health || typeof health !== "object") return "";
  const readiness = health.readiness && typeof health.readiness === "object" ? health.readiness : {};
  const fromReadiness = String(readiness.path ?? "").trim();
  if (fromReadiness && !isPlaceholderManifestPath(fromReadiness)) return fromReadiness;
  const legacy = String(health.readiness_path ?? "").trim();
  if (legacy && !isPlaceholderManifestPath(legacy)) return legacy;
  return "";
}

export function getDeployedHealthReadinessPath(manifest) {
  if (!manifest || typeof manifest !== "object") return "";
  const fromRoot = readinessPathFromHealthBlock(manifest.health);
  if (fromRoot) return fromRoot;

  const dep = manifest.deployment && typeof manifest.deployment === "object" ? manifest.deployment : {};
  const fromDep = readinessPathFromHealthBlock(dep.health);
  if (fromDep) return fromDep;

  const pkg = manifest.packaging && typeof manifest.packaging === "object" ? manifest.packaging : {};
  const entry = pkg.entrypoint && typeof pkg.entrypoint === "object" ? pkg.entrypoint : {};
  const hr = String(entry.health_route ?? entry.healthRoute ?? "").trim();
  if (hr && !isPlaceholderManifestPath(hr)) return hr;

  return "";
}

const readServiceEndpointBlock = (obj) =>
  obj && typeof obj === "object" ? obj.serviceEndpoint || obj.service_endpoint : null;

const readInvocationEndpointBlock = (obj) => {
  if (!obj || typeof obj !== "object") return null;
  const raw = obj.invocationEndpoint ?? obj.invocation_endpoint;
  if (raw == null) return null;
  if (Array.isArray(raw)) return null;
  return raw;
};

/**
 * Base URL + invocation path for deployed agents.
 * Primary source: deployment.service_endpoint.base_url (+ baseUrl) + deployment.invocation_endpoint.route.
 * deployment is preferred over root-level legacy fields. input_output / packaging paths are used only when
 * the invocation route is missing or a template placeholder — not when it is a single path segment (e.g. "PipelineMigration").
 *
 * @param {{ skipInputPromptRouteFallback?: boolean, skipPackagingRouteFallback?: boolean }} [options] —
 *   If `skipInputPromptRouteFallback`, never substitute `input_prompt` / chat_test paths for the invocation route.
 *   If `skipPackagingRouteFallback`, never substitute `packaging.entrypoint.route` (Deployed Agent A2A validation).
 */
export function getDeployedManifestEndpoints(manifestData, options = {}) {
  if (!manifestData || typeof manifestData !== "object") return { baseUrl: "", route: "" };
  const root = manifestData;
  const dep = root.deployment && typeof root.deployment === "object" ? root.deployment : {};

  const se = readServiceEndpointBlock(dep) || readServiceEndpointBlock(root);
  const ie = readInvocationEndpointBlock(dep) || readInvocationEndpointBlock(root);

  let baseUrl = se && typeof se === "object" && !Array.isArray(se) ? String(se.baseUrl ?? se.base_url ?? "").trim() : "";
  let route =
    ie && typeof ie === "object" && !Array.isArray(ie) ? String(ie.route ?? ie.path ?? "").trim() : "";

  const skipInputPromptRouteFallback = Boolean(options.skipInputPromptRouteFallback);
  const ioPath = skipInputPromptRouteFallback ? "" : extractFirstInputPromptEndpoint(root);
  const routeNeedsFallback = !route || isPlaceholderManifestPath(route);
  if (routeNeedsFallback && ioPath && !isPlaceholderManifestPath(ioPath)) {
    route = ioPath.startsWith("/") ? ioPath : `/${ioPath}`;
  }

  const skipPackagingRouteFallback = Boolean(options.skipPackagingRouteFallback);
  const pkg = root.packaging && typeof root.packaging === "object" ? root.packaging : {};
  const entry = pkg.entrypoint && typeof pkg.entrypoint === "object" ? pkg.entrypoint : {};
  const pkgRoute = String(entry.route ?? "").trim();
  const pkgRouteOk = pkgRoute && !isPlaceholderManifestPath(pkgRoute);
  if (
    !skipPackagingRouteFallback &&
    (!route || isPlaceholderManifestPath(route)) &&
    pkgRouteOk
  ) {
    route = pkgRoute.startsWith("/") ? pkgRoute : `/${pkgRoute}`;
  }

  return { baseUrl, route };
}

/**
 * Maps flat deployed manifest → AgentDetailPanel `staticdata` field names (legacy static_manifest row shape).
 */
export function mapDeployedManifestToAgentDetailStatic(manifest) {
  if (!manifest || typeof manifest !== "object") return {};
  const roi = manifest.roiAndValue && typeof manifest.roiAndValue === "object" ? manifest.roiAndValue : {};
  const pricing = roi.pricing && typeof roi.pricing === "object" ? roi.pricing : {};
  const roiBlock = roi.roi && typeof roi.roi === "object" ? roi.roi : {};
  const baseline = roi.currentBaseline && typeof roi.currentBaseline === "object" ? roi.currentBaseline : {};
  const usage = manifest.usage && typeof manifest.usage === "object" ? manifest.usage : {};

  const useCasesRaw = Array.isArray(manifest.usecases)
    ? manifest.usecases
    : Array.isArray(manifest.useCases)
      ? manifest.useCases
      : [];

  const integrations = Array.isArray(manifest.integration)
    ? manifest.integration.map((x) => String(x).trim()).filter(Boolean)
    : [];

  let categoryLabel = "";
  if (Array.isArray(manifest.category) && manifest.category.length > 0) {
    const first = manifest.category[0];
    if (first && typeof first === "object") {
      const vals = Array.isArray(first.values) ? first.values.map((v) => String(v).trim()).filter(Boolean) : [];
      const name = String(first.name || "").trim();
      categoryLabel = [name, vals.join(", ")].filter(Boolean).join(": ");
    }
  }

  let monthlySavings = String(roiBlock.monthlyCostSaved ?? "").trim();
  if (!monthlySavings) {
    const m = parseMoney(baseline.monthlyManualCost);
    const p = parseMoney(pricing.estimatedMonthlyPrice);
    if (m > 0 && p >= 0) monthlySavings = `$${Math.round(m - p)}`;
  }

  let hoursSaved = roiBlock.hoursSavedPerMonth;
  if (hoursSaved === "" || hoursSaved == null) {
    const perRunMin = parseTimeToMinutes(pricing.timeSavedPerRun);
    const runs = Number(pricing.estimatedRunsPerMonth);
    if (perRunMin > 0 && Number.isFinite(runs) && runs > 0) {
      hoursSaved = Math.round((perRunMin * runs) / 60);
    }
  }

  const complianceChecks = manifest.validations?.complianceChecks;
  const complianceObj = {};
  if (Array.isArray(complianceChecks)) {
    complianceChecks.forEach((c, idx) => {
      if (!c || typeof c !== "object") return;
      const key = String(c.name || `check_${idx}`)
        .trim()
        .replace(/\s+/g, "_");
      const safeKey = key || `check_${idx}`;
      const st = String(c.status || "").trim().toLowerCase();
      let status = "not_applicable";
      if (["pass", "passed", "compliant", "true"].includes(st)) status = "passed";
      else if (["warn", "warning"].includes(st)) status = "warning";
      else if (["fail", "failed", "non-compliant", "non_compliant"].includes(st)) status = "failed";
      else if (st === "na" || st === "n/a" || st === "not_applicable" || st === "not needed") status = "not_applicable";

      complianceObj[safeKey] = {
        status,
        version: String(c.version || ""),
        last_audit: String(c.last_audit ?? c.lastAudit ?? ""),
      };
    });
  }

  const ratingRaw = String(usage.rating || "")
    .replace(/[\s\)\.]+$/g, "")
    .trim();

  const totalRuns = usage.total_runs != null ? usage.total_runs : usage.totalRuns;

  const benefits = pricing.benefits && typeof pricing.benefits === "object" ? pricing.benefits : {};
  const enterpriseTier = Array.isArray(benefits.value)
    ? benefits.value.map((x) => String(x).trim()).filter(Boolean)
    : [];

  const roiRow = {
    ...(monthlySavings ? { monthlySavings } : {}),
    ...(hoursSaved !== "" && hoursSaved != null ? { hoursSavedPerMonth: hoursSaved } : {}),
    ...(roiBlock.errorReduction ? { errorReduction: roiBlock.errorReduction } : {}),
    ...(roiBlock.paybackPeriod ? { paybackPeriod: roiBlock.paybackPeriod } : {}),
    ...(roiBlock.adoptionRate ? { adoptionRate: roiBlock.adoptionRate } : {}),
    ...(roiBlock.satisfaction ? { satisfaction: roiBlock.satisfaction } : {}),
    ...(roiBlock.roiImpactSummary ? { roiImpactSummary: roiBlock.roiImpactSummary } : {}),
  };
  const hasRoiBlock = Object.keys(roiRow).length > 0;

  return {
    description: manifest.description,
    stepName: manifest.stepName,
    capabilities: Array.isArray(manifest.capabilities) ? manifest.capabilities : [],
    ...(categoryLabel ? { category: categoryLabel } : {}),
    ...(manifest.department ? { department: manifest.department } : {}),
    integrations,
    ...(ratingRaw ? { rating: ratingRaw } : {}),
    ...(totalRuns != null && totalRuns !== "" ? { totalRuns } : {}),
    ...(manifest.lastUpdated ? { lastUpdated: manifest.lastUpdated } : {}),
    ...(manifest.version ? { currentVersion: manifest.version } : {}),
    ...(manifest.publisher ? { owner: manifest.publisher } : {}),
    useCases: useCasesRaw.map((u) => ({
      title: u.title,
      description: u.description,
    })),
    ...(pricing.pricingModel ? { pricingModel: pricing.pricingModel } : {}),
    ...(pricing.basePrice != null && String(pricing.basePrice).trim() !== ""
      ? { basePrice: pricing.basePrice }
      : {}),
    ...(pricing.pricePerRun != null && String(pricing.pricePerRun).trim() !== "" ? { perRun: pricing.pricePerRun } : {}),
    ...(pricing.estimatedMonthlyPrice != null && String(pricing.estimatedMonthlyPrice).trim() !== ""
      ? { estimatedMonthlyCost: pricing.estimatedMonthlyPrice }
      : {}),
    ...(enterpriseTier.length > 0 ? { enterpriseTier } : {}),
    costBreakdown:
      pricing.costBreakdown && typeof pricing.costBreakdown === "object" ? pricing.costBreakdown : {},
    ...(hasRoiBlock ? { "roi_&_value": roiRow } : {}),
    compliance: complianceObj,
  };
}

/** Normalize contribution / agent type labels for comparison ("Deployed", "deployed_agent", etc.). */
export function normalizeAgentContributionKind(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[-_\s]/g, "");
}

/**
 * True when the catalog row or loaded manifest explicitly marks the asset as a deployed agent
 * (external endpoint / new tab). Other types should use in-app chat via onRun.
 */
export function isDeployedAgentContributionType(agent, manifest) {
  const manifestObj = manifest && typeof manifest === "object" ? manifest : null;
  if (manifestObj) {
    const ctRaw =
      manifestObj.contributionType != null && String(manifestObj.contributionType).trim() !== ""
        ? manifestObj.contributionType
        : manifestObj.contribution_type != null && String(manifestObj.contribution_type).trim() !== ""
          ? manifestObj.contribution_type
          : null;
    if (ctRaw != null) {
      const n = normalizeAgentContributionKind(ctRaw);
      return n === "deployed" || n === "deployedagent";
    }
  }
  const fromAgent = [
    agent?.agentType,
    agent?.agent_type,
    agent?.contributionType,
    agent?.contribution_type,
  ];
  return fromAgent.some((v) => {
    const n = normalizeAgentContributionKind(v);
    return n === "deployed" || n === "deployedagent";
  });
}
