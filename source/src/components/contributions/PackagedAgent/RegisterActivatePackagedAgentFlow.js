import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useLazyQuery, useMutation, useQuery } from "@apollo/client/react";
import { Copy, FileUp, Lightbulb, Loader2, Target, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AudienceSelector } from "../AudienceSelector";
import { RegisterActivateDeployedAgentFields } from "../DeployedAgent/RegisterActivateDeployedAgentFields";
import {
  deployedMoneyToNumber,
  deployedTimeSavedToMinutes,
  newUuid,
  roundToOneDecimal,
} from "../DeployedAgent/deployedAgentRegistrationUtils";
import {
  addAgentBooleanFromBasicInfo,
  applyDeployedAgentBasicTabValidation,
  DEPLOYED_AGENT_BASIC_INFO_INITIAL_FIELDS,
  DEPLOYED_AGENT_MCP_AUTH_TYPES,
  getDeployedAgentRoiFieldErrors,
  PACKAGED_AGENT_MODE_ID,
} from "../DeployedAgent/registerActivateDeployedAgentHelpers";
import { RegisterActivateDeployedAgentRuntimeStep } from "../DeployedAgent/RegisterActivateDeployedAgentRuntimeStep";
import { useRegisterActivateRoiEstimates } from "../DeployedAgent/useRegisterActivateRoiEstimates";
import manifestTemplate from "@/helpers/asset/files/manifest-template.json";
import hostedAgentManifestTemplate from "@/helpers/asset/files/hostedagentmanifesttemplate.json";
import { getDeployedManifestEndpoints } from "@/helpers/deployedManifestMap";
import { fetchActiveValidationsQuery, getSCMConfiguration } from "@/helpers/GraphQL/Queries";
import { applyPackagedManifestToFormState } from "./packagedAgentManifestApply";
import { formatAppUrlPrefixDisplay, joinAppUrlAndInvocationRoute } from "./packagedAgentEndpointUtils";
import { isManifestStructurallyCompatible, parsePackagedManifestJsonString } from "./packagedAgentManifestValidation";
import {
  ADD_AGENT_MUTATION,
  AGENT_ADD_MANIFEST_TO_OBJECT_STORE,
  PACKAGED_AGENT_CREATE_AGENT_AUTHENTICATION,
  PACKAGED_AGENT_CREATE_REPO_MUTATION,
  PACKAGED_AGENT_GENERATE_MANIFEST,
  PACKAGED_AGENT_TEST_DEPLOYMENT,
  PACKAGED_AGENT_UPLOAD_MANIFEST_MUTATION,
} from "../../../helpers/GraphQL/Mutations";
import { FETCH_RUNTIMES, PACKAGED_AGENT_CHECK_IMAGE_EXISTS } from "../../../helpers/GraphQL/Queries";
import { Buffer } from "buffer";

const PACKAGED_FORM_TABS = ["technical", "basic", "upload-image", "roi", "validation", "runtime"];

const INITIAL_BASIC = {
  name: "",
  version: "",
  description: "",
  domains: [],
  departmentId: "",
  hasUI: "",
  capabilities: [],
  ...DEPLOYED_AGENT_BASIC_INFO_INITIAL_FIELDS,
  /** Editable invocation path segment; full URL = join(APP_URL, this). Packaged Agent only. */
  packagedInvocationRoute: "",
};

const INITIAL_ROI = {
  expectedBusinessOutcome: "",
  problemBeingSolved: "",
  timeSavedPerExecution: "",
  costPerExecution: "",
  executionsPerMonth: "",
  monthlySavings: "",
  monthlyManualEffort: "",
  monthlyManualCost: "",
  pricePerRun: "",
  timeSavedPerRun: "",
  estimatedRunsPerMonth: "",
  estimatedMonthlyPrice: "",
  monthlyManualHours: "",
};

const INITIAL_VALIDATION = {
  audience: [],
  a2aCompliant: "",
  mcpCompliant: "",
  /** Packaged Agent Runtime: `fetchRuntimes` row id (`runtimeId` as string). */
  selectedRuntime: "",
  /** Same selection: `runtimeName` from API (for future Add Agent). */
  packagedRuntimeName: "",
};

/** When the runtimes API omits an Internal row, form state still uses this value so the flow stays usable. */
const PACKAGED_INTERNAL_RUNTIME_SENTINEL = "__packaged_internal_default__";

const AUDIENCE_OPTIONS = ["Internal", "Consumer-Facing"];

function normalizeAudienceValue(value) {
  const normalized = String(value || "").trim().toLowerCase();
  if (["internal"].includes(normalized)) return "Internal";
  if (["consumer-facing", "consumer_facing", "consumer", "consumer facing", "external"].includes(normalized)) {
    return "Consumer-Facing";
  }
  return "";
}

function formatPackagedRepoErrorDescription(statusMessage, statusDetails) {
  const parts = [statusMessage, statusDetails].map((s) => String(s ?? "").trim()).filter(Boolean);
  return parts.join(" — ");
}

/** Parses numeric agent id from addAgent payload (`data` or `statusMessage`), e.g. "Agent created with ID 123". */
function parsePackagedAddAgentNumericIdFromResponse(addPayload) {
  if (!addPayload || typeof addPayload !== "object") return null;
  const fromData = typeof addPayload.data === "string" ? addPayload.data : "";
  const fromMessage = String(addPayload.statusMessage ?? "").trim();
  const text = `${fromData} ${fromMessage}`.trim();
  const m = text.match(/Agent\s+created\s+with\s+ID\s+(\d+)/i);
  if (!m) return null;
  const n = Number.parseInt(m[1], 10);
  return Number.isFinite(n) ? n : null;
}

/**
 * Deep-clones manifest JSON for upload. Returns null if cloning fails (e.g. non-serializable values).
 */
function deepCloneManifestForUpload(manifestData) {
  try {
    return JSON.parse(JSON.stringify(manifestData));
  } catch {
    return null;
  }
}

function ensureNestedObject(root, pathSegments) {
  let cur = root;
  for (const key of pathSegments) {
    if (cur[key] == null || typeof cur[key] !== "object" || Array.isArray(cur[key])) {
      cur[key] = {};
    }
    cur = cur[key];
  }
  return cur;
}

function applyPackagedHasUiBlockFromBasicInfo(hasUIBlock, basicInfo) {
  if (!hasUIBlock || typeof hasUIBlock !== "object") return;
  const hi = basicInfo.hasUI;
  if (hi === "yes") {
    hasUIBlock.enabled = true;
    const auth = ensureNestedObject(hasUIBlock, ["config", "authentication"]);
    if (String(basicInfo.mcpAuthenticationType ?? "").trim()) {
      auth.type = String(basicInfo.mcpAuthenticationType).trim();
      auth.required = true;
    }
  } else if (hi === "no") {
    hasUIBlock.enabled = false;
    const auth = hasUIBlock.config?.authentication;
    if (auth && typeof auth === "object" && !Array.isArray(auth)) {
      auth.type = "NA";
      auth.required = "NA";
    }
  }
}

function applyComplianceChecksFromValidationForm(complianceChecks, validationForm) {
  const a2a = String(validationForm.a2aCompliant ?? "").trim();
  const mcp = String(validationForm.mcpCompliant ?? "").trim();
  if (!Array.isArray(complianceChecks) || (!a2a && !mcp)) return;
  complianceChecks.forEach((c) => {
    if (!c || typeof c !== "object") return;
    const n = String(c.name || "").toLowerCase();
    if (a2a && n.includes("a2a")) c.status = a2a;
    if (mcp && n.includes("mcp")) c.status = mcp;
  });
}

/**
 * Merges current Packaged Agent UI state into the loaded manifest so upload/generate use the same structure
 * the user edited (basic_info / hosted top-level, deployment, ROI, validations, legacy compliance).
 * @returns {{ ok: true, manifest: object } | { ok: false, reason: string }}
 */
function mergePackagedManifestWithUiState(manifestData, basicInfo, roiValue, validationForm, domainApiOptions, departmentApiOptions, departmentOptions) {
  if (manifestData == null || typeof manifestData !== "object") {
    return { ok: false, reason: "missing_manifest" };
  }
  const out = deepCloneManifestForUpload(manifestData);
  if (!out) {
    return { ok: false, reason: "clone_failed" };
  }

  const name = String(basicInfo.name ?? "").trim();
  const version = String(basicInfo.version ?? "").trim();
  const description = String(basicInfo.description ?? "").trim();
  const caps = Array.isArray(basicInfo.capabilities)
    ? basicInfo.capabilities.map((c) => String(c).trim()).filter(Boolean)
    : [];

  const domainNames = (Array.isArray(basicInfo.domains) ? basicInfo.domains : [])
    .map((id) => {
      const opt = domainApiOptions.find((o) => String(o?.domainId) === String(id));
      return opt ? String(opt.domainName ?? "").trim() : String(id).trim();
    })
    .filter(Boolean);

  let deptName = "";
  const deptId = String(basicInfo.departmentId ?? "").trim();
  if (deptId) {
    const matchedApi = departmentApiOptions.find((o) => String(o?.departmentId) === deptId);
    if (matchedApi) {
      deptName = String(matchedApi.departmentName ?? "").trim();
    } else {
      const fromOptions = departmentOptions.find((d) => String(d) === deptId);
      if (fromOptions != null) deptName = String(fromOptions).trim();
      else deptName = deptId;
    }
  }

  if (out.basic_info && typeof out.basic_info === "object") {
    if (name) out.basic_info.name = name;
    if (version) out.basic_info.version = version;
    if (description) out.basic_info.description = description;
    if (domainNames.length) out.basic_info.domain = domainNames;
    if (deptName) out.basic_info.department = deptName;
    out.basic_info.capabilities = caps;
  }

  if (Object.prototype.hasOwnProperty.call(out, "stepName") && name) out.stepName = name;
  if (Object.prototype.hasOwnProperty.call(out, "version") && version) out.version = version;
  if (Object.prototype.hasOwnProperty.call(out, "description") && description) out.description = description;
  if (Array.isArray(out.domain) && domainNames.length) {
    out.domain = domainNames;
  } else if (domainNames.length && !out.basic_info) {
    out.domain = domainNames;
  }
  if (Object.prototype.hasOwnProperty.call(out, "department") && deptName) out.department = deptName;
  if (Array.isArray(out.capabilities)) {
    out.capabilities = caps;
  }

  const route = String(basicInfo.packagedInvocationRoute ?? "").trim();
  const needsDeployment =
    route !== "" ||
    basicInfo.hasUI === "yes" ||
    basicInfo.hasUI === "no" ||
    (out.deployment && typeof out.deployment === "object");
  if (needsDeployment) {
    if (!out.deployment || typeof out.deployment !== "object") {
      out.deployment = {};
    }
    const dep = out.deployment;
    if (route || (dep.invocation_endpoint && typeof dep.invocation_endpoint === "object")) {
      if (!dep.invocation_endpoint || typeof dep.invocation_endpoint !== "object") {
        dep.invocation_endpoint = {};
      }
      if (route) dep.invocation_endpoint.route = route;
    }

    if (dep.hasUI && typeof dep.hasUI === "object") {
      applyPackagedHasUiBlockFromBasicInfo(dep.hasUI, basicInfo);
    } else if (basicInfo.hasUI === "yes" || basicInfo.hasUI === "no") {
      dep.hasUI = { enabled: basicInfo.hasUI === "yes", config: { authentication: { type: "NA", required: "NA" } } };
      applyPackagedHasUiBlockFromBasicInfo(dep.hasUI, basicInfo);
    }
  }

  if (out.hasUI && typeof out.hasUI === "object") {
    applyPackagedHasUiBlockFromBasicInfo(out.hasUI, basicInfo);
  }

  const roiNew = out.roiAndValue && typeof out.roiAndValue === "object" ? out.roiAndValue : null;
  const useNewRoi = Boolean(roiNew);
  if (useNewRoi) {
    if (!roiNew.businessOutcomes || typeof roiNew.businessOutcomes !== "object") roiNew.businessOutcomes = {};
    if (!roiNew.currentBaseline || typeof roiNew.currentBaseline !== "object") roiNew.currentBaseline = {};
    if (!roiNew.pricing || typeof roiNew.pricing !== "object") roiNew.pricing = {};
    if (!roiNew.roi || typeof roiNew.roi !== "object") roiNew.roi = {};
    roiNew.businessOutcomes.expectedBusinessOutcome = String(roiValue.expectedBusinessOutcome ?? "").trim();
    roiNew.businessOutcomes.problemBeingSolved = String(roiValue.problemBeingSolved ?? "").trim();
    roiNew.pricing.pricePerRun = String(roiValue.pricePerRun ?? "").trim();
    roiNew.pricing.timeSavedPerRun = String(roiValue.timeSavedPerRun ?? "").trim();
    roiNew.pricing.estimatedRunsPerMonth = String(roiValue.estimatedRunsPerMonth ?? "").trim();
    roiNew.pricing.estimatedMonthlyPrice = String(roiValue.estimatedMonthlyPrice ?? "").trim();
    roiNew.currentBaseline.monthlyManualCost = String(roiValue.monthlyManualCost ?? "").trim();
    roiNew.currentBaseline.monthlyManualHours = String(roiValue.monthlyManualHours ?? "").trim();
    roiNew.roi.monthlyCostSaved = String(roiValue.monthlySavings ?? "").trim();
    if (!out.usage || typeof out.usage !== "object") out.usage = {};
    const runs = String(roiValue.estimatedRunsPerMonth ?? "").trim();
    if (runs) {
      if (Object.prototype.hasOwnProperty.call(out.usage, "total_runs")) out.usage.total_runs = runs;
      if (Object.prototype.hasOwnProperty.call(out.usage, "totalRuns")) out.usage.totalRuns = runs;
    }
  } else {
    const legacyKey = out["roi_&_value"] != null ? "roi_&_value" : out.roi_and_value != null ? "roi_and_value" : null;
    if (legacyKey && out[legacyKey] && typeof out[legacyKey] === "object") {
      const leg = out[legacyKey];
      if (!leg.business_outcome || typeof leg.business_outcome !== "object") leg.business_outcome = {};
      if (!leg.value_metrics || typeof leg.value_metrics !== "object") leg.value_metrics = {};
      if (!leg.current_baseline || typeof leg.current_baseline !== "object") leg.current_baseline = {};
      leg.business_outcome.expected_business_outcome = String(roiValue.expectedBusinessOutcome ?? "").trim();
      leg.business_outcome.problem_being_solved = String(roiValue.problemBeingSolved ?? "").trim();
      leg.value_metrics.time_saved_per_execution = String(roiValue.timeSavedPerExecution ?? "").trim();
      leg.value_metrics.cost_per_execution = String(roiValue.costPerExecution ?? "").trim();
      leg.value_metrics.executions_per_month = String(roiValue.executionsPerMonth ?? "").trim();
      leg.value_metrics.monthly_savings = String(roiValue.monthlySavings ?? "").trim();
      leg.current_baseline.monthly_manual_effort = String(roiValue.monthlyManualEffort ?? "").trim();
      leg.current_baseline.monthly_manual_cost = String(roiValue.monthlyManualCost ?? "").trim();
    }
  }

  const aud = Array.isArray(validationForm.audience) ? validationForm.audience.map((a) => String(a).trim()).filter(Boolean) : [];
  if (aud.length) {
    if (out.validations && typeof out.validations === "object") {
      out.validations.audience = aud;
      applyComplianceChecksFromValidationForm(out.validations.complianceChecks, validationForm);
    }
    if (out.audience && typeof out.audience === "object") {
      out.audience.target_audience = aud;
    }
  } else if (out.validations && typeof out.validations === "object") {
    applyComplianceChecksFromValidationForm(out.validations.complianceChecks, validationForm);
  }

  if (out.compliance && typeof out.compliance === "object") {
    const a2a = String(validationForm.a2aCompliant ?? "").trim();
    const mcp = String(validationForm.mcpCompliant ?? "").trim();
    if (a2a) out.compliance.a2a_protocol_compliance = a2a;
    if (mcp) out.compliance.mcp_compliance = mcp;
  }

  return { ok: true, manifest: out };
}

function packagedAuthTypeSuccessLabel(mcpType) {
  switch (mcpType) {
    case DEPLOYED_AGENT_MCP_AUTH_TYPES.JWT:
      return "JWT";
    case DEPLOYED_AGENT_MCP_AUTH_TYPES.API_KEY:
      return "API Key";
    case DEPLOYED_AGENT_MCP_AUTH_TYPES.BEARER:
      return "Bearer Token";
    case DEPLOYED_AGENT_MCP_AUTH_TYPES.BASIC:
      return "Basic";
    case DEPLOYED_AGENT_MCP_AUTH_TYPES.OAUTH:
      return "OAuth";
    default:
      return "Authentication";
  }
}

/**
 * @returns {{ mode: "skip" } | { mode: "call" } | { mode: "error", description: string }}
 */
function packagedCreateAgentAuthenticationPrecheck(basicInfo, tr) {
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
    if (!String(basicInfo.mcpOAuthTokenUrl ?? "").trim()) {
      return {
        mode: "error",
        description: tr("ppl.registerActivate.basic.errors.mcpOAuthTokenUrlRequired", { defaultValue: "Token URL is required." }),
      };
    }
    return { mode: "call" };
  }
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.BASIC) {
    if (!String(basicInfo.mcpUsername ?? "").trim()) {
      return {
        mode: "error",
        description: tr("ppl.registerActivate.basic.errors.mcpUsernameRequired", { defaultValue: "Username is required." }),
      };
    }
    if (!String(basicInfo.mcpPassword ?? "").trim()) {
      return {
        mode: "error",
        description: tr("ppl.registerActivate.basic.errors.mcpPasswordRequired", { defaultValue: "Password is required." }),
      };
    }
    return { mode: "call" };
  }
  return {
    mode: "error",
    description: tr("ppl.registerActivate.packagedAgent.authUnknownType", {
      defaultValue: "Unsupported authentication type.",
    }),
  };
}

function encryptPackagedAuthSecret(plain, tr) {
  try {
    const raw = String(plain ?? "");
    if (!raw.trim()) {
      return {
        ok: false,
        message: tr("ppl.registerActivate.packagedAgent.authEncryptEmpty", {
          defaultValue: "Credential value is empty and cannot be encoded.",
        }),
      };
    }
    return { ok: true, value: Buffer.from(raw, "utf8").toString("base64") };
  } catch {
    return {
      ok: false,
      message: tr("ppl.registerActivate.packagedAgent.authEncryptFailed", {
        defaultValue: "Could not encode credential. Try again.",
      }),
    };
  }
}

/**
 * @returns {{ ok: true, input: object } | { ok: false, message: string }}
 */
function buildPackagedCreateAgentAuthenticationInput(basicInfo, tr) {
  const agentName = String(basicInfo.name ?? "").trim();
  const t = String(basicInfo.mcpAuthenticationType ?? "").trim();
  const empty = {
    agentType: "packagedagent",
    agentId: null,
    agentName: agentName || "",
    authType: t,
    token: "",
    username: "",
    password: "",
    clientId: "",
    clientSecret: "",
    tokenEndpoint: "",
  };
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.JWT) {
    const enc = encryptPackagedAuthSecret(basicInfo.mcpJwtToken, tr);
    if (!enc.ok) return { ok: false, message: enc.message };
    return {
      ok: true,
      input: {
        ...empty,
        authType: "jwt",
        token: enc.value,
      },
    };
  }
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.API_KEY) {
    const enc = encryptPackagedAuthSecret(basicInfo.mcpBearerToken, tr);
    if (!enc.ok) return { ok: false, message: enc.message };
    return {
      ok: true,
      input: {
        ...empty,
        authType: "api_key",
        token: enc.value,
      },
    };
  }
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.BEARER) {
    const enc = encryptPackagedAuthSecret(basicInfo.mcpBearerToken, tr);
    if (!enc.ok) return { ok: false, message: enc.message };
    return {
      ok: true,
      input: {
        ...empty,
        authType: "bearer",
        token: enc.value,
      },
    };
  }
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.BASIC) {
    const enc = encryptPackagedAuthSecret(basicInfo.mcpPassword, tr);
    if (!enc.ok) return { ok: false, message: enc.message };
    return {
      ok: true,
      input: {
        ...empty,
        authType: "basic",
        username: String(basicInfo.mcpUsername ?? "").trim(),
        password: enc.value,
      },
    };
  }
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.OAUTH) {
    return {
      ok: true,
      input: {
        ...empty,
        authType: "oauth",
        clientId: String(basicInfo.mcpOAuthClientId ?? "").trim(),
        clientSecret: String(basicInfo.mcpOAuthClientSecret ?? "").trim(),
        tokenEndpoint: String(basicInfo.mcpOAuthTokenUrl ?? "").trim(),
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

/** GraphQL may return `data` as one object or an array of SCM rows; normalize to a single row. */
function scmConfigRowFromFetchData(data) {
  if (data == null) return null;
  if (Array.isArray(data)) {
    const first = data.find((item) => item && typeof item === "object") ?? data[0];
    return first && typeof first === "object" ? first : null;
  }
  if (typeof data === "object") return data;
  return null;
}

function CopyReadonlyField({ label, value, tr, toast, testId }) {
  const display = value != null && String(value).trim() !== "" ? String(value) : "—";
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex gap-2">
        <Input readOnly className="font-mono text-xs" value={display} data-testid={testId} />
        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={display === "—"}
          onClick={async () => {
            if (display === "—") return;
            try {
              await navigator.clipboard.writeText(String(value));
              toast({
                title: tr("ppl.registerActivate.packagedAgent.copied", { defaultValue: "Copied" }),
                description: tr("ppl.registerActivate.packagedAgent.copiedDesc", {
                  defaultValue: "Value copied to clipboard.",
                }),
              });
            } catch {
              toast({
                title: tr("ppl.registerActivate.packagedAgent.copyFailed", { defaultValue: "Copy failed" }),
                variant: "destructive",
              });
            }
          }}
          aria-label={tr("common.copy", { defaultValue: "Copy" })}
        >
          <Copy className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

/**
 * Self-contained Packaged Agent registration flow (Technical → Basic → Upload Image → ROI → Audience → Runtime).
 * Kept isolated from RegisterActivateTab to reduce merge conflicts.
 */
export function RegisterActivatePackagedAgentFlow({
  tr,
  toast,
  navigate,
  contributeBasePath,
  domainApiOptions,
  departmentApiOptions,
  departmentOptions,
}) {
  const [activeTab, setActiveTab] = useState("technical");
  const [tabErrorMessage, setTabErrorMessage] = useState("");

  const [manifestFileName, setManifestFileName] = useState("");
  const [manifestFileContent, setManifestFileContent] = useState("");
  /** Set when user picks a file on Technical; cleared after merge so upload uses UI-updated JSON only. */
  const [manifestFile, setManifestFile] = useState(null);
  const [manifestData, setManifestData] = useState(null);
  const [manifestErrors, setManifestErrors] = useState([]);
  const manifestInputRef = useRef(null);

  const [basicInfo, setBasicInfo] = useState(INITIAL_BASIC);
  const [basicErrors, setBasicErrors] = useState({});

  const [roiValue, setRoiValue] = useState(INITIAL_ROI);
  const [roiErrors, setRoiErrors] = useState({});
  const [roiEstimates, setRoiEstimates] = useState({
    estimatedTimeSaved: 0,
    estimatedNetValue: 0,
    estimatedRoi: 0,
  });

  const [validationForm, setValidationForm] = useState(INITIAL_VALIDATION);
  const [validationErrors, setValidationErrors] = useState({});

  const [isCapabilityInputOpen, setIsCapabilityInputOpen] = useState(false);
  const [capabilityInput, setCapabilityInput] = useState("");

  const [imageUploadConfirmed, setImageUploadConfirmed] = useState(false);
  /** From CreateRepoForImageSubmission after Basic Info → Next (success). */
  const [imageSubmissionRepoUrl, setImageSubmissionRepoUrl] = useState("");
  const [imageSubmissionRepoBranch, setImageSubmissionRepoBranch] = useState("");

  const { username: reduxUsername } = useSelector((state) => state.UserReducer || {});

  useRegisterActivateRoiEstimates(PACKAGED_AGENT_MODE_ID, roiValue, setRoiEstimates);

  const [createAgentAuthentication, { loading: createAgentAuthenticationLoading }] = useMutation(
    PACKAGED_AGENT_CREATE_AGENT_AUTHENTICATION
  );

  const [uploadManifest, { loading: uploadManifestLoading }] = useMutation(PACKAGED_AGENT_UPLOAD_MANIFEST_MUTATION);
  const [CreateRepoForImageSubmission, { loading: CreateRepoForImageSubmissionLoading }] = useMutation(PACKAGED_AGENT_CREATE_REPO_MUTATION);
  const { data: scmConfigData, loading: scmConfigLoading, error: scmConfigError } = useQuery(getSCMConfiguration);
  const [checkImageExists, { loading: checkImageExistsLoading }] = useLazyQuery(PACKAGED_AGENT_CHECK_IMAGE_EXISTS, {
		fetchPolicy: 'no-cache',
		notifyOnNetworkStatusChange: true,
		errorPolicy: 'all',
	});
  const [generateManifest, { loading: generateManifestLoading }] = useMutation(PACKAGED_AGENT_GENERATE_MANIFEST);
  const [createKubernetesDeployment, { loading: createKubernetesDeploymentLoading }] = useMutation(PACKAGED_AGENT_TEST_DEPLOYMENT);
  const [runPackagedAddAgent, { loading: packagedAddAgentLoading }] = useMutation(ADD_AGENT_MUTATION);
  const [addManifestToObjectStore, { loading: addManifestToObjectStoreLoading }] = useMutation(
    AGENT_ADD_MANIFEST_TO_OBJECT_STORE
  );

  const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);

  const {
    data: fetchRuntimesQueryData,
    loading: fetchRuntimesLoading,
    error: fetchRuntimesError,
  } = useQuery(FETCH_RUNTIMES, {
    variables: { lang: selectedLanguage ?? "" },
    fetchPolicy: "network-only",
  });

  /** Validated API runtimes: only when statusCode === 200 and `data` is a non-malformed array. */
  const packagedRuntimesResolved = useMemo(() => {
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

  /** Internal first (selectable); all other API rows remain visible for Packaged Agent but are disabled via `lockInternalSelection`. */
  const packagedRuntimeLockInternalOptions = useMemo(() => {
    const opts = packagedRuntimesResolved.options;
    const internalIdx = opts.findIndex(
      (o) => String(o.runtimeName ?? o.label ?? "").trim().toLowerCase() === "internal"
    );
    if (internalIdx >= 0) {
      const rest = opts.filter((_, i) => i !== internalIdx);
      return [opts[internalIdx], ...rest];
    }
    return [
      { value: PACKAGED_INTERNAL_RUNTIME_SENTINEL, label: "Internal", runtimeName: "Internal" },
      ...opts,
    ];
  }, [packagedRuntimesResolved.options]);

  useEffect(() => {
    if (fetchRuntimesLoading) return;
    const opts = packagedRuntimesResolved.options;
    const internalRow = opts.find(
      (o) => String(o.runtimeName ?? o.label ?? "").trim().toLowerCase() === "internal"
    );
    const desiredValue = internalRow?.value ?? PACKAGED_INTERNAL_RUNTIME_SENTINEL;
    const desiredName = internalRow
      ? String(internalRow.runtimeName ?? "Internal").trim() || "Internal"
      : "Internal";
    setValidationForm((prev) => {
      if (prev.selectedRuntime === desiredValue && prev.packagedRuntimeName === desiredName) return prev;
      return { ...prev, selectedRuntime: desiredValue, packagedRuntimeName: desiredName };
    });
  }, [fetchRuntimesLoading, packagedRuntimesResolved]);

  const basicStepMutationsLoading =
    createAgentAuthenticationLoading || uploadManifestLoading || CreateRepoForImageSubmissionLoading;

  const packagedScmFetch = useMemo(() => {
    const root = scmConfigData?.fetchscmconfig;
    if (!root || typeof root !== "object") {
      return {
        valid: false,
        statusMessage: "",
        tokenName: "",
      };
    }
    const { statusCode, statusMessage, data } = root;
    const code = Number(statusCode);
    const row = scmConfigRowFromFetchData(data);
    const valid = code === 200 && row != null;
    const tokenName = row?.tokenName != null ? String(row.tokenName).replace(/\r?\n/g, "").trim() : "";
    return {
      valid,
      statusMessage: String(statusMessage ?? "").trim(),
      tokenName,
    };
  }, [scmConfigData]);

  const packagedAppUrl = process.env.APP_URL || "";
  const packagedEndpointSplit = useMemo(
    () => ({
      appUrlForJoin: packagedAppUrl,
      appUrlDisplayPrefix: formatAppUrlPrefixDisplay(packagedAppUrl),
      onInvocationRouteChange: (next) => {
        setBasicInfo((prev) => ({
          ...prev,
          packagedInvocationRoute: next,
          deployedAgentEndpoint: joinAppUrlAndInvocationRoute(packagedAppUrl, next),
        }));
        setBasicErrors((prev) => ({ ...prev, deployedAgentEndpoint: "" }));
      },
    }),
    [packagedAppUrl]
  );

  const selectedDepartmentApiId = useMemo(() => {
    const raw = String(basicInfo.departmentId || "").trim();
    if (!raw) return null;
    const asNum = Number.parseInt(raw, 10);
    if (Number.isFinite(asNum) && asNum > 0) {
      const exists = departmentApiOptions.some((d) => Number(d.departmentId) === asNum);
      if (exists) return asNum;
    }
    const selected = raw.replace(/\//g, " ").trim().toLowerCase();
    const matched = departmentApiOptions.find((department) => {
      const apiName = String(department?.departmentName || "").trim().toLowerCase();
      return apiName === selected || apiName.includes(selected) || selected.includes(apiName);
    });
    return matched?.departmentId != null ? Number(matched.departmentId) : null;
  }, [basicInfo.departmentId, departmentApiOptions]);

  useEffect(() => {
    if (!departmentApiOptions.length) return;
    const raw = String(basicInfo.departmentId || "").trim();
    if (!raw) return;
    const parsedId = Number.parseInt(raw, 10);
    if (
      Number.isFinite(parsedId) &&
      parsedId > 0 &&
      departmentApiOptions.some((d) => Number(d.departmentId) === parsedId)
    ) {
      return;
    }
    const norm = raw.replace(/\//g, " ").trim().toLowerCase();
    const matched = departmentApiOptions.find((d) => {
      const n = String(d?.departmentName || "").trim().toLowerCase();
      return n === norm || n.includes(norm) || norm.includes(n);
    });
    if (!matched) return;
    setBasicInfo((prev) => {
      if (String(prev.departmentId || "").trim() !== raw) return prev;
      return { ...prev, departmentId: String(matched.departmentId) };
    });
  }, [departmentApiOptions, basicInfo.departmentId]);

  const [fetchComplianceChecks, { data: checksResponse, loading: complianceChecksLoading }] = useLazyQuery(
    fetchActiveValidationsQuery,
    {
      fetchPolicy: "no-cache",
    }
  );
  const complianceChecks = checksResponse?.fetchActiveValidations?.data || [];
  const [packagedRuntimeComplianceLoaded, setPackagedRuntimeComplianceLoaded] = useState(false);
  const [packagedRuntimeLoadError, setPackagedRuntimeLoadError] = useState("");
  /** After user completes a test deployment attempt for the current runtime (Submit enabled either way). */
  const [packagedRuntimeK8sValidated, setPackagedRuntimeK8sValidated] = useState(false);
  /** True only when `PACKAGED_AGENT_TEST_DEPLOYMENT` returned statusCode 200. Drives ADD_AGENT_MUTATION validationStatus. */
  const [packagedK8sTestDeploymentSucceeded, setPackagedK8sTestDeploymentSucceeded] = useState(false);

  const handlePackagedRuntimeLoadCompliance = useCallback(async () => {
    if (complianceChecksLoading) return;
    setPackagedRuntimeLoadError("");
    if (!String(validationForm.selectedRuntime || "").trim()) {
      setValidationErrors((prev) => ({
        ...prev,
        runtime: tr("ppl.registerActivate.runtime.errors.required", { defaultValue: "Select a runtime." }),
      }));
      toast({
        title: tr("ppl.registerActivate.runtime.errors.toastTitle", { defaultValue: "Runtime required" }),
        description: tr("ppl.registerActivate.runtime.errors.required", { defaultValue: "Select a runtime." }),
        variant: "destructive",
      });
      return;
    }
    const departmentId = Number(selectedDepartmentApiId);
    if (!Number.isFinite(departmentId) || departmentId <= 0) {
      toast({
        title: tr("ppl.registerActivate.runtime.errors.noDepartment", { defaultValue: "Department required" }),
        description: tr("ppl.registerActivate.runtime.errors.noDepartmentDesc", {
          defaultValue: "Select a department on Basic Info before loading compliance checks.",
        }),
        variant: "destructive",
      });
      return;
    }
    try {
      const result = await fetchComplianceChecks({
        variables: {
          departmentId,
          assetType: "Agent",
          contributionType: "source_code",
        },
      });
      if (result?.error) {
        setPackagedRuntimeComplianceLoaded(false);
        const msg =
          result.error.message ||
          tr("ppl.registerActivate.runtime.errors.loadFailed", { defaultValue: "Could not load compliance checks." });
        setPackagedRuntimeLoadError(msg);
        toast({
          title: tr("ppl.registerActivate.runtime.errors.loadFailedTitle", { defaultValue: "Load failed" }),
          description: msg,
          variant: "destructive",
        });
        return;
      }
      setPackagedRuntimeComplianceLoaded(true);
      setValidationErrors((prev) => ({ ...prev, runtime: "" }));
      toast({
        title: tr("ppl.registerActivate.runtime.loadSuccessTitle", { defaultValue: "Compliance checks loaded" }),
        description: tr("ppl.registerActivate.runtime.loadSuccessDesc", {
          defaultValue: "Compliance data is ready for this department.",
        }),
      });
    } catch (e) {
      setPackagedRuntimeComplianceLoaded(false);
      const msg =
        e?.message || tr("ppl.registerActivate.runtime.errors.loadFailed", { defaultValue: "Could not load compliance checks." });
      setPackagedRuntimeLoadError(msg);
      toast({
        title: tr("ppl.registerActivate.runtime.errors.loadFailedTitle", { defaultValue: "Load failed" }),
        description: msg,
        variant: "destructive",
      });
    }
  }, [
    complianceChecksLoading,
    fetchComplianceChecks,
    selectedDepartmentApiId,
    setValidationErrors,
    toast,
    tr,
    validationForm.selectedRuntime,
  ]);

  useEffect(() => {
    if (!String(validationForm.selectedRuntime || "").trim()) {
      setPackagedRuntimeComplianceLoaded(false);
      setPackagedRuntimeLoadError("");
      return;
    }
    const departmentId = Number(selectedDepartmentApiId);
    if (!Number.isFinite(departmentId) || departmentId <= 0) {
      setPackagedRuntimeComplianceLoaded(false);
      setPackagedRuntimeLoadError("");
      return;
    }
    void handlePackagedRuntimeLoadCompliance();
  }, [validationForm.selectedRuntime, selectedDepartmentApiId, handlePackagedRuntimeLoadCompliance]);

  useEffect(() => {
    setPackagedRuntimeK8sValidated(false);
    setPackagedK8sTestDeploymentSucceeded(false);
  }, [validationForm.selectedRuntime]);

  const normalizedChecks = useMemo(() => {
    return complianceChecks.map((check) => {
      const audiences = Array.isArray(check.audience)
        ? check.audience
        : String(check.audience || "")
            .split(",")
            .map((value) => value.trim())
            .filter(Boolean);
      const appliesTo =
        audiences.length > 0 ? audiences.map(normalizeAudienceValue).filter(Boolean) : AUDIENCE_OPTIONS;
      return {
        id: String(check.validationId ?? check.complianceCheckId ?? ""),
        name: check.validationName || check.complianceCheckName || "",
        description: check.description,
        mandatory: Boolean(check.isMandatory),
        appliesTo,
      };
    });
  }, [complianceChecks]);

  const mandatoryCountsByAudience = useMemo(() => {
    return AUDIENCE_OPTIONS.reduce((acc, audience) => {
      acc[audience] = normalizedChecks.filter((check) => check.mandatory && check.appliesTo.includes(audience)).length;
      return acc;
    }, {});
  }, [normalizedChecks]);

  const applyManifest = useCallback(
    (parsedManifest) => {
      applyPackagedManifestToFormState(parsedManifest, {
        domainApiOptions,
        departmentApiOptions,
        departmentOptions,
        setBasicInfo,
        setRoiValue,
        setValidationForm,
      });
    },
    [domainApiOptions, departmentApiOptions, departmentOptions]
  );

  const loadFromManifest = () => {
    if (!manifestFileContent) {
      setManifestErrors([
        tr("ppl.registerActivate.manifest.errors.noFileSelected", {
          defaultValue: "Please browse a manifest file before loading.",
        }),
      ]);
      return false;
    }
    const parsedResult = parsePackagedManifestJsonString(manifestFileContent, tr);
    if (!parsedResult.ok) {
      setManifestErrors(parsedResult.errors);
      return false;
    }
    const parsedManifest = parsedResult.parsed;
    const validHosted = isManifestStructurallyCompatible(hostedAgentManifestTemplate, parsedManifest);
    const validLegacy = isManifestStructurallyCompatible(manifestTemplate, parsedManifest);
    if (!validHosted && !validLegacy) {
      setManifestErrors([
        tr("ppl.registerActivate.manifest.errors.invalidSubset", {
          defaultValue:
            "Manifest shape does not match the hosted or legacy template. Ensure fields align with the downloadable template.",
        }),
      ]);
      return false;
    }
    setManifestErrors([]);
    setManifestData(parsedManifest);
    applyManifest(parsedManifest);
    return true;
  };

  const handleManifestBrowse = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setManifestFileName(file.name);
    setManifestFile(file);
    setManifestErrors([]);
    try {
      const text = await file.text();
      setManifestFileContent(text);
      setManifestData(null);
    } catch {
      setManifestFileContent("");
      setManifestFile(null);
      setManifestData(null);
    }
  };

  const clearManifestFile = () => {
    setManifestFileName("");
    setManifestFileContent("");
    setManifestFile(null);
    setManifestData(null);
    setManifestErrors([]);
    if (manifestInputRef.current) {
      manifestInputRef.current.value = "";
    }
    setBasicInfo((prev) => ({
      ...prev,
      packagedInvocationRoute: "",
      deployedAgentEndpoint:
        prev.hasUI === "yes" ? joinAppUrlAndInvocationRoute(packagedAppUrl, "") : prev.deployedAgentEndpoint,
    }));
  };

  const validateBasicTab = () => {
    const errors = {};
    if (!basicInfo.name.trim()) {
      errors.name = tr("ppl.registerActivate.basic.errors.nameRequired", { defaultValue: "Agent Name is required." });
    }
    if (!basicInfo.version.trim()) {
      errors.version = tr("ppl.registerActivate.basic.errors.versionRequired", { defaultValue: "Version is required." });
    } else if (!/^\d+\.\d+\.\d+$/.test(basicInfo.version.trim())) {
      errors.version = tr("ppl.registerActivate.basic.errors.versionFormat", { defaultValue: "Version must be in format 1.0.0." });
    }
    if (!basicInfo.description.trim()) {
      errors.description = tr("ppl.registerActivate.basic.errors.descriptionRequired", { defaultValue: "Description is required." });
    }
    if (!basicInfo.domains.length) {
      errors.domains = tr("ppl.registerActivate.basic.errors.domainRequired", { defaultValue: "Select at least one domain." });
    }
    if (!basicInfo.departmentId) {
      errors.departmentId = tr("ppl.registerActivate.basic.errors.departmentRequired", { defaultValue: "Department is required." });
    }
    if (!basicInfo.capabilities.length) {
      errors.capabilities = tr("ppl.registerActivate.basic.errors.capabilitiesRequired", { defaultValue: "Add at least one capability." });
    }
    applyDeployedAgentBasicTabValidation(errors, { selectedMode: PACKAGED_AGENT_MODE_ID, basicInfo, tr });
    setBasicErrors(errors);
    if (Object.keys(errors).length > 0) {
      setTabErrorMessage(
        tr("ppl.registerActivate.basic.errors.tabError", { defaultValue: "Please fix the highlighted errors in Basic Info." })
      );
      toast({
        title: tr("ppl.registerActivate.basic.errors.toastTitle", { defaultValue: "Basic Info has validation errors" }),
        description: tr("ppl.registerActivate.common.validationToastDesc", {
          defaultValue: "Please review field-level messages and try again.",
        }),
        variant: "destructive",
      });
      return false;
    }
    setTabErrorMessage("");
    return true;
  };

  const validateRoiTab = () => {
    const errors = {};
    if (!roiValue.expectedBusinessOutcome.trim()) {
      errors.expectedBusinessOutcome = tr("ppl.registerActivate.roi.errors.expectedOutcomeRequired", {
        defaultValue: "Expected Business Outcome is required.",
      });
    } else if (roiValue.expectedBusinessOutcome.trim().length < 10) {
      errors.expectedBusinessOutcome = tr("ppl.registerActivate.roi.errors.expectedOutcomeMin", {
        defaultValue: "Expected Business Outcome must be at least 10 characters.",
      });
    }
    if (!roiValue.problemBeingSolved.trim()) {
      errors.problemBeingSolved = tr("ppl.registerActivate.roi.errors.problemRequired", {
        defaultValue: "Problem Being Solved is required.",
      });
    } else if (roiValue.problemBeingSolved.trim().length < 10) {
      errors.problemBeingSolved = tr("ppl.registerActivate.roi.errors.problemMin", {
        defaultValue: "Problem Being Solved must be at least 10 characters.",
      });
    }
    Object.assign(errors, getDeployedAgentRoiFieldErrors(roiValue, tr));
    setRoiErrors(errors);
    if (Object.keys(errors).length > 0) {
      setTabErrorMessage(
        tr("ppl.registerActivate.roi.errors.tabError", { defaultValue: "Please fix the highlighted errors in ROI & Value." })
      );
      toast({
        title: tr("ppl.registerActivate.roi.errors.toastTitle", { defaultValue: "ROI & Value has validation errors" }),
        description: tr("ppl.registerActivate.common.validationToastDesc", {
          defaultValue: "Please review field-level messages and try again.",
        }),
        variant: "destructive",
      });
      return false;
    }
    setTabErrorMessage("");
    return true;
  };

  const validateValidationTab = () => {
    const errors = {};
    if (!validationForm.audience.length) {
      errors.audience = tr("ppl.registerActivate.validation.errors.audienceRequired", {
        defaultValue: "Select at least one audience.",
      });
    }
    setValidationErrors(errors);
    if (Object.keys(errors).length > 0) {
      setTabErrorMessage(
        tr("ppl.registerActivate.validation.errors.tabError", { defaultValue: "Please fix the highlighted errors in Validation." })
      );
      toast({
        title: tr("ppl.registerActivate.validation.errors.toastTitle", { defaultValue: "Validation tab has validation errors" }),
        description: tr("ppl.registerActivate.common.validationToastDesc", {
          defaultValue: "Please review field-level messages and try again.",
        }),
        variant: "destructive",
      });
      return false;
    }
    setTabErrorMessage("");
    return true;
  };

  const validateRuntimeTab = () => {
    const errors = {};
    if (!String(validationForm.selectedRuntime || "").trim()) {
      errors.runtime = tr("ppl.registerActivate.runtime.errors.required", { defaultValue: "Select a runtime." });
    } else if (!packagedRuntimeComplianceLoaded) {
      errors.runtime = tr("ppl.registerActivate.runtime.errors.loadRequired", {
        defaultValue: "Load compliance checks using the button on this step.",
      });
    }
    setValidationErrors((prev) => ({ ...prev, ...errors }));
    if (Object.keys(errors).length > 0) {
      setTabErrorMessage(
        tr("ppl.registerActivate.runtime.errors.tabError", { defaultValue: "Please complete the Runtime step." })
      );
      toast({
        title: tr("ppl.registerActivate.runtime.errors.toastTitle", { defaultValue: "Runtime step incomplete" }),
        description: tr("ppl.registerActivate.runtime.errors.toastDesc", {
          defaultValue: "Select a runtime and load compliance checks before continuing.",
        }),
        variant: "destructive",
      });
      return false;
    }
    setTabErrorMessage("");
    return true;
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([JSON.stringify(hostedAgentManifestTemplate, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "hostedagentmanifesttemplate.json";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleBack = () => {
    setTabErrorMessage("");
    if (activeTab === "technical") {
      navigate(`${contributeBasePath}/asset/agent/catalog`);
      return;
    }
    const idx = PACKAGED_FORM_TABS.indexOf(activeTab);
    if (idx > 0) {
      setActiveTab(PACKAGED_FORM_TABS[idx - 1]);
    }
  };

  const handleNext = async () => {
    setTabErrorMessage("");
    if (activeTab === "technical") {
      if (!loadFromManifest()) return;
      setActiveTab("basic");
      return;
    }
    if (activeTab === "basic") {
      if (!validateBasicTab()) return;
      const hadManifestSource = Boolean(manifestFile) || Boolean(String(manifestFileContent ?? "").trim());
      if (!hadManifestSource) {
        toast({
          title: tr("ppl.registerActivate.packagedAgent.uploadManifestMissing", { defaultValue: "Manifest file required" }),
          description: tr("ppl.registerActivate.packagedAgent.uploadManifestMissingDesc", {
            defaultValue: "Upload a manifest on the Technical step before continuing.",
          }),
          variant: "destructive",
        });
        return;
      }
      if (manifestData == null || typeof manifestData !== "object") {
        toast({
          title: tr("ppl.registerActivate.packagedAgent.uploadManifestFailed", { defaultValue: "Manifest upload failed" }),
          description: tr("ppl.registerActivate.packagedAgent.uploadManifestStaleOrMissing", {
            defaultValue: "Manifest data is missing. Return to Technical and load your manifest again.",
          }),
          variant: "destructive",
        });
        return;
      }
      const mergeResult = mergePackagedManifestWithUiState(
        manifestData,
        basicInfo,
        roiValue,
        validationForm,
        domainApiOptions,
        departmentApiOptions,
        departmentOptions
      );
      if (!mergeResult.ok) {
        toast({
          title: tr("ppl.registerActivate.packagedAgent.uploadManifestFailed", { defaultValue: "Manifest upload failed" }),
          description:
            mergeResult.reason === "clone_failed"
              ? tr("ppl.registerActivate.packagedAgent.uploadManifestCloneFailed", {
                  defaultValue: "Could not prepare manifest for upload. The manifest may contain values that cannot be serialized.",
                })
              : tr("ppl.registerActivate.packagedAgent.uploadManifestStaleOrMissing", {
                  defaultValue: "Manifest data is missing. Return to Technical and load your manifest again.",
                }),
          variant: "destructive",
        });
        return;
      }
      let jsonString;
      try {
        jsonString = JSON.stringify(mergeResult.manifest);
      } catch {
        toast({
          title: tr("ppl.registerActivate.packagedAgent.uploadManifestFailed", { defaultValue: "Manifest upload failed" }),
          description: tr("ppl.registerActivate.packagedAgent.manifestSerializeFailed", {
            defaultValue: "Could not serialize manifest data.",
          }),
          variant: "destructive",
        });
        return;
      }
      if (!String(jsonString ?? "").trim()) {
        toast({
          title: tr("ppl.registerActivate.packagedAgent.uploadManifestFailed", { defaultValue: "Manifest upload failed" }),
          description: tr("ppl.registerActivate.packagedAgent.manifestDataEmpty", {
            defaultValue: "Manifest data is empty.",
          }),
          variant: "destructive",
        });
        return;
      }
      const uploadFileName = (manifestFileName && String(manifestFileName).trim()) || "manifest.json";
      const fileToUpload = new File([jsonString], uploadFileName, { type: "application/json" });
      const content = await fileToUpload.text();
      console.log("File content:", content);

      const authPrecheck = packagedCreateAgentAuthenticationPrecheck(basicInfo, tr);
      if (authPrecheck.mode === "error") {
        toast({
          title: tr("ppl.registerActivate.packagedAgent.createAgentAuthFailed", {
            defaultValue: "Authentication could not be saved",
          }),
          description: authPrecheck.description,
          variant: "destructive",
        });
        return;
      }
      if (authPrecheck.mode === "call") {
        const built = buildPackagedCreateAgentAuthenticationInput(basicInfo, tr);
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
            toast({
              title: tr("ppl.registerActivate.packagedAgent.createAgentAuthFailed", {
                defaultValue: "Authentication could not be saved",
              }),
              description: authErrors.map((e) => e.message).filter(Boolean).join(", "),
              variant: "destructive",
            });
            return;
          }
          const authPayload = authData?.createAgentAuthentication;
          if (authPayload == null || typeof authPayload !== "object") {
            toast({
              title: tr("ppl.registerActivate.packagedAgent.createAgentAuthFailed", {
                defaultValue: "Authentication could not be saved",
              }),
              description: tr("ppl.registerActivate.packagedAgent.createAgentAuthNoResponse", {
                defaultValue: "No response from server.",
              }),
              variant: "destructive",
            });
            return;
          }
          const authCode = Number(authPayload.statusCode);
          if (authCode !== 200) {
            toast({
              title: tr("ppl.registerActivate.packagedAgent.createAgentAuthFailed", {
                defaultValue: "Authentication could not be saved",
              }),
              description:
                String(authPayload.statusMessage ?? "").trim() ||
                tr("ppl.registerActivate.packagedAgent.createAgentAuthRejected", {
                  defaultValue: "Authentication was not accepted.",
                }),
              variant: "destructive",
            });
            return;
          }
          const typeLabel = packagedAuthTypeSuccessLabel(basicInfo.mcpAuthenticationType);
          toast({
            title: `${typeLabel} Saved successfully`,
            description: String(authPayload.statusMessage ?? "").trim() || undefined,
          });
        } catch (authErr) {
          const message = authErr?.networkError?.message || authErr?.message || String(authErr);
          toast({
            title: tr("ppl.registerActivate.packagedAgent.createAgentAuthFailed", {
              defaultValue: "Authentication could not be saved",
            }),
            description: message,
            variant: "destructive",
          });
          return;
        }
      }

      setManifestData(mergeResult.manifest);
      setManifestFileContent(jsonString);
      setManifestFile(null);

      const agentName = String(basicInfo.name ?? "").trim();
      if (!agentName) {
        toast({
          title: tr("ppl.registerActivate.packagedAgent.createRepoFailed", { defaultValue: "Repository creation failed" }),
          description: tr("ppl.registerActivate.packagedAgent.agentNameMissing", {
            defaultValue: "Agent name is required to create the image repository.",
          }),
          variant: "destructive",
        });
        return;
      }
      const createdBy = String(reduxUsername ?? "").trim();
      if (!createdBy) {
        toast({
          title: tr("ppl.registerActivate.packagedAgent.createRepoFailed", { defaultValue: "Repository creation failed" }),
          description: tr("ppl.registerActivate.packagedAgent.usernameMissing", {
            defaultValue: "Signed-in user could not be determined. Please sign in again.",
          }),
          variant: "destructive",
        });
        return;
      }

      let repoUrlForManifestUpload = "";
      let branchFromCreateRepo = "";
      try {
        const { data: repoData, errors: repoErrors } = await CreateRepoForImageSubmission({
          variables: { name: agentName, createdBy },
        });
        if (repoErrors?.length) {
          toast({
            title: tr("ppl.registerActivate.packagedAgent.createRepoFailed", { defaultValue: "Repository creation failed" }),
            description: repoErrors.map((e) => e.message).filter(Boolean).join(", "),
            variant: "destructive",
          });
          return;
        }
        const repoPayload = repoData?.CreateRepoForImageSubmission;
        if (!repoPayload || typeof repoPayload !== "object") {
          toast({
            title: tr("ppl.registerActivate.packagedAgent.createRepoFailed", { defaultValue: "Repository creation failed" }),
            description: tr("ppl.registerActivate.packagedAgent.createRepoNoResponse", {
              defaultValue: "No response from server.",
            }),
            variant: "destructive",
          });
          return;
        }
        const {
          statusCode: repoStatusCode,
          statusMessage: repoStatusMessage,
          statusDetails,
          repoUrl,
          branch,
        } = repoPayload;
        const repoCode = Number(repoStatusCode);
        if (repoCode !== 200) {
          const desc =
            formatPackagedRepoErrorDescription(repoStatusMessage, statusDetails) ||
            tr("ppl.registerActivate.packagedAgent.createRepoRejected", {
              defaultValue: "Repository creation was not accepted.",
            });
          toast({
            title: tr("ppl.registerActivate.packagedAgent.createRepoFailed", { defaultValue: "Repository creation failed" }),
            description: desc,
            variant: "destructive",
          });
          return;
        }
        const resolvedRepoUrl = String(repoUrl ?? repoPayload.repo_url ?? "").trim();
        if (!resolvedRepoUrl) {
          toast({
            title: tr("ppl.registerActivate.packagedAgent.createRepoFailed", { defaultValue: "Repository creation failed" }),
            description: tr("ppl.registerActivate.packagedAgent.createRepoNoResponse", {
              defaultValue: "No response from server.",
            }),
            variant: "destructive",
          });
          return;
        }
        repoUrlForManifestUpload = resolvedRepoUrl;
        branchFromCreateRepo = branch != null ? String(branch).trim() : "";
      } catch (repoErr) {
        const message = repoErr?.networkError?.message || repoErr?.message || String(repoErr);
        toast({
          title: tr("ppl.registerActivate.packagedAgent.createRepoFailed", { defaultValue: "Repository creation failed" }),
          description: message,
          variant: "destructive",
        });
        return;
      }

      try {
        const { data, errors } = await uploadManifest({
          variables: { file: fileToUpload, repoUrl: repoUrlForManifestUpload },
        });
        if (errors?.length) {
          toast({
            title: tr("ppl.registerActivate.packagedAgent.uploadManifestFailed", { defaultValue: "Manifest upload failed" }),
            description: errors.map((e) => e.message).filter(Boolean).join(", "),
            variant: "destructive",
          });
          return;
        }
        const payload = data?.uploadManifest;
        if (!payload) {
          toast({
            title: tr("ppl.registerActivate.packagedAgent.uploadManifestFailed", { defaultValue: "Manifest upload failed" }),
            description: tr("ppl.registerActivate.packagedAgent.uploadManifestNoResponse", {
              defaultValue: "No response from server.",
            }),
            variant: "destructive",
          });
          return;
        }
        const { statusCode, statusMessage } = payload;
        const code = Number(statusCode);
        if (code !== 200) {
          toast({
            title: tr("ppl.registerActivate.packagedAgent.uploadManifestFailed", { defaultValue: "Manifest upload failed" }),
            description: String(statusMessage ?? "").trim() || tr("ppl.registerActivate.packagedAgent.uploadManifestRejected", {
              defaultValue: "Upload was not accepted.",
            }),
            variant: "destructive",
          });
          return;
        }
        setImageSubmissionRepoUrl(repoUrlForManifestUpload);
        setImageSubmissionRepoBranch(branchFromCreateRepo);
        setActiveTab("upload-image");
      } catch (err) {
        const message = err?.networkError?.message || err?.message || String(err);
        toast({
          title: tr("ppl.registerActivate.packagedAgent.uploadManifestFailed", { defaultValue: "Manifest upload failed" }),
          description: message,
          variant: "destructive",
        });
      }
      return;
    }
    if (activeTab === "upload-image") {
      if (!imageUploadConfirmed) return;
      const registryUrl = String(imageSubmissionRepoUrl ?? "").trim();
      const projectPath = registryUrl.split("/gitlab/")[1] || "";
      if (!projectPath) {
        toast({
          title: tr("ppl.registerActivate.packagedAgent.imageCheckFailed", { defaultValue: "Image verification failed" }),
          description: tr("ppl.registerActivate.packagedAgent.invalidRegistryUrl", {
            defaultValue:
              "Registry URL is missing or invalid. Ensure the previous step completed and the URL contains /gitlab/.",
          }),
          variant: "destructive",
        });
        return;
      }
      try {
        const { data, error: gqlError } = await checkImageExists({
          variables: { projectPath },
        });
        if (gqlError) {
          const gqlMsg =
            gqlError.graphQLErrors?.map((e) => e.message).filter(Boolean).join(", ") ||
            gqlError.message ||
            tr("ppl.registerActivate.packagedAgent.imageCheckNetworkError", {
              defaultValue: "Could not verify the image.",
            });
          toast({
            title: tr("ppl.registerActivate.packagedAgent.imageCheckFailed", { defaultValue: "Image verification failed" }),
            description: gqlMsg,
            variant: "destructive",
          });
          return;
        }
        const payload = data?.checkImageExists;
        if (payload == null || typeof payload !== "object") {
          toast({
            title: tr("ppl.registerActivate.packagedAgent.imageCheckFailed", { defaultValue: "Image verification failed" }),
            description: tr("ppl.registerActivate.packagedAgent.imageCheckNoResponse", {
              defaultValue: "Unexpected or incomplete response from server.",
            }),
            variant: "destructive",
          });
          return;
        }
        const { statusCode, statusMessage, data: imageCheckData } = payload;
        void imageCheckData;
        const code = Number(statusCode);
        if (code !== 200) {
          const failMsg =
            String(statusMessage ?? "").trim() ||
            tr("ppl.registerActivate.packagedAgent.imageCheckRejected", {
              defaultValue: "The image could not be verified in the registry.",
            });
          toast({
            title: tr("ppl.registerActivate.packagedAgent.imageCheckFailed", { defaultValue: "Image verification failed" }),
            description: failMsg,
            variant: "destructive",
          });
          return;
        }

        if (manifestData == null || typeof manifestData !== "object") {
          toast({
            title: tr("ppl.registerActivate.packagedAgent.generateManifestFailed", { defaultValue: "Manifest generation failed" }),
            description: tr("ppl.registerActivate.packagedAgent.manifestDataMissing", {
              defaultValue: "Manifest data is missing. Go back to Technical and load your manifest again.",
            }),
            variant: "destructive",
          });
          return;
        }
        let manifestJson;
        try {
          manifestJson = JSON.stringify(manifestData);
        } catch {
          toast({
            title: tr("ppl.registerActivate.packagedAgent.generateManifestFailed", { defaultValue: "Manifest generation failed" }),
            description: tr("ppl.registerActivate.packagedAgent.manifestSerializeFailed", {
              defaultValue: "Could not serialize manifest data.",
            }),
            variant: "destructive",
          });
          return;
        }
        if (!String(manifestJson).trim()) {
          toast({
            title: tr("ppl.registerActivate.packagedAgent.generateManifestFailed", { defaultValue: "Manifest generation failed" }),
            description: tr("ppl.registerActivate.packagedAgent.manifestDataEmpty", {
              defaultValue: "Manifest data is empty.",
            }),
            variant: "destructive",
          });
          return;
        }

        const branchName = String(imageSubmissionRepoBranch ?? "").trim() || "main";

        try {
          const { data: genData, errors: genMutationErrors } = await generateManifest({
            variables: {
              input: {
                manifest: manifestJson,
                format: "JSON",
                k8sVersion: "1.30",
                replacePlaceholders: false,
                repourl: registryUrl,
                branchName,
              },
            },
          });
          if (genMutationErrors?.length) {
            toast({
              title: tr("ppl.registerActivate.packagedAgent.generateManifestFailed", { defaultValue: "Manifest generation failed" }),
              description: genMutationErrors.map((e) => e.message).filter(Boolean).join(", "),
              variant: "destructive",
            });
            return;
          }
          const genPayload = genData?.generateManifest;
          if (genPayload == null || typeof genPayload !== "object") {
            toast({
              title: tr("ppl.registerActivate.packagedAgent.generateManifestFailed", { defaultValue: "Manifest generation failed" }),
              description: tr("ppl.registerActivate.packagedAgent.generateManifestNoResponse", {
                defaultValue: "Unexpected or incomplete response from server.",
              }),
              variant: "destructive",
            });
            return;
          }
          // const {
          //   isValid,
          //   validationErrors,
          //   warnings,
          //   analysis,
          //   recommendations,
          //   crdGenerated,
          //   kubernetesVersion,
          //   kubernetesManifests,
          //   generatedFiles,
          //   k8sValidation,
          //   generationMethod,
          // } = genPayload;
          // void analysis;
          // void recommendations;
          // void crdGenerated;
          // void kubernetesVersion;
          // void kubernetesManifests;
          // void generatedFiles;
          // void k8sValidation;
          // void generationMethod;
          console.log("the gen payload is", genPayload);
          const isValid = genPayload?.isValid;
          console.log("the generate manifest is valid ", isValid)
          if (isValid === true) {
            setActiveTab("roi");
            toast({
            title: tr("Manifest generation Successful."),
            description: "Successfully generated the manifests.",
            variant: "success",
          })
            return;
          }

          // const formatErrList = (v) => {
          //   if (v == null) return "";
          //   if (Array.isArray(v)) return v.map((x) => String(x)).filter(Boolean).join("; ");
          //   if (typeof v === "object") {
          //     try {
          //       return JSON.stringify(v);
          //     } catch {
          //       return String(v);
          //     }
          //   }
          //   return String(v).trim();
          // };
          // const errFromValidation = formatErrList(validationErrors);
          // const warnFrom = formatErrList(warnings);
          // const detail =
          //   errFromValidation ||
          //   warnFrom ||
          //   tr("ppl.registerActivate.packagedAgent.generateManifestInvalid", {
          //     defaultValue: "Manifest validation did not pass. Review configuration and try again.",
          //   });
          // toast({
          //   title: tr("ppl.registerActivate.packagedAgent.generateManifestFailed", { defaultValue: "Manifest generation failed" }),
          //   description: detail,
          //   variant: "destructive",
          // });
          return;
        } catch (genErr) {
          const message = genErr?.networkError?.message || genErr?.message || String(genErr);
          toast({
            title: tr("ppl.registerActivate.packagedAgent.generateManifestFailed", { defaultValue: "Manifest generation failed" }),
            description: message,
            variant: "destructive",
          });
          return;
        }
      } catch (err) {
        const message = err?.networkError?.message || err?.message || String(err);
        toast({
          title: tr("ppl.registerActivate.packagedAgent.imageCheckFailed", { defaultValue: "Image verification failed" }),
          description: message,
          variant: "destructive",
        });
      }
      return;
    }
    if (activeTab === "roi") {
      if (!validateRoiTab()) return;
      setActiveTab("validation");
      return;
    }
    if (activeTab === "validation") {
      if (!validateValidationTab()) return;
      setActiveTab("runtime");
    }
  };

  const handlePackagedRuntimeKubernetesValidate = async () => {
    if (createKubernetesDeploymentLoading) return;
    if (!validateRuntimeTab()) return;

    const registryUrl = String(imageSubmissionRepoUrl ?? "").trim();
    if (!registryUrl) {
      toast({
        title: tr("ppl.registerActivate.packagedAgent.k8sDeploy.failedTitle", { defaultValue: "Deployment validation failed" }),
        description: tr("ppl.registerActivate.packagedAgent.k8sDeploy.missingRegistryUrl", {
          defaultValue: "Registry URL is missing. Complete the Upload Image step first.",
        }),
        variant: "destructive",
      });
      return;
    }
    const projectPath = registryUrl.split("/gitlab/")[1] || "";
    if (!projectPath) {
      toast({
        title: tr("ppl.registerActivate.packagedAgent.k8sDeploy.failedTitle", { defaultValue: "Deployment validation failed" }),
        description: tr("ppl.registerActivate.packagedAgent.k8sDeploy.invalidRegistryUrl", {
          defaultValue:
            "Registry URL is invalid. The value from the Upload Image step must include /gitlab/ in the path.",
        }),
        variant: "destructive",
      });
      return;
    }

    const agentName = String(basicInfo.name ?? "").trim();
    if (!agentName) {
      toast({
        title: tr("ppl.registerActivate.packagedAgent.k8sDeploy.failedTitle", { defaultValue: "Deployment validation failed" }),
        description: tr("ppl.registerActivate.packagedAgent.k8sDeploy.missingAgentName", {
          defaultValue: "Agent name is required from Basic Info.",
        }),
        variant: "destructive",
      });
      return;
    }

    const branchName = String(imageSubmissionRepoBranch ?? "").trim() || "main";
    const repoUrlForDeploy = registryUrl.endsWith(".git") ? registryUrl : `${registryUrl}.git`;
    const deployInput = {
      repoUrl: repoUrlForDeploy,
      branch: branchName,
      namespace: agentName,
      agentName: agentName,
      authType: String(basicInfo.mcpAuthenticationType ?? "").trim().toLowerCase() || "bearer",
    };

    try {
      const deployRes = await createKubernetesDeployment({
        variables: { input: deployInput },
      });
      const graphErrors = deployRes?.errors;
      if (Array.isArray(graphErrors) && graphErrors.length > 0) {
        const msg =
          graphErrors.map((e) => e?.message).filter(Boolean).join("; ") ||
          tr("ppl.registerActivate.packagedAgent.k8sDeploy.genericError", {
            defaultValue: "Unable to validate deployment.",
          });
        toast({
          title: tr("ppl.registerActivate.packagedAgent.k8sDeploy.failedTitle", { defaultValue: "Deployment validation failed" }),
          description: msg,
          variant: "destructive",
        });
        setPackagedRuntimeK8sValidated(true);
        setPackagedK8sTestDeploymentSucceeded(false);
        return;
      }
      const payload = deployRes?.data?.kubernetesDeployment;
      if (payload == null || typeof payload !== "object") {
        toast({
          title: tr("ppl.registerActivate.packagedAgent.k8sDeploy.failedTitle", { defaultValue: "Deployment validation failed" }),
          description: tr("ppl.registerActivate.packagedAgent.k8sDeploy.noResponse", {
            defaultValue: "Unexpected or incomplete response from server.",
          }),
          variant: "destructive",
        });
        setPackagedRuntimeK8sValidated(true);
        setPackagedK8sTestDeploymentSucceeded(false);
        return;
      }
      const { statusCode, statusMessage, data: deployData } = payload;
      void deployData;
      const code = Number(statusCode);
      if (code !== 200) {
        const failMsg =
          String(statusMessage ?? "").trim() ||
          tr("ppl.registerActivate.packagedAgent.k8sDeploy.rejected", {
            defaultValue: "Kubernetes deployment validation was not accepted.",
          });
        toast({
          title: tr("ppl.registerActivate.packagedAgent.k8sDeploy.failedTitle", { defaultValue: "Deployment validation failed" }),
          description: failMsg,
          variant: "destructive",
        });
        setPackagedRuntimeK8sValidated(true);
        setPackagedK8sTestDeploymentSucceeded(false);
        return;
      }
      setPackagedRuntimeK8sValidated(true);
      setPackagedK8sTestDeploymentSucceeded(true);
    } catch (e) {
      const message =
        e?.networkError?.message ||
        e?.message ||
        tr("ppl.registerActivate.packagedAgent.k8sDeploy.genericError", {
          defaultValue: "Unable to validate deployment.",
        });
      toast({
        title: tr("ppl.registerActivate.packagedAgent.k8sDeploy.failedTitle", { defaultValue: "Deployment validation failed" }),
        description: message,
        variant: "destructive",
      });
      setPackagedRuntimeK8sValidated(true);
      setPackagedK8sTestDeploymentSucceeded(false);
    }
  };

  const handlePackagedRuntimeSubmitAddAgent = async () => {
    if (packagedAddAgentLoading || addManifestToObjectStoreLoading) return;
    if (!packagedRuntimeK8sValidated) return;
    if (!validateRuntimeTab()) return;

    const ep = getDeployedManifestEndpoints(manifestData);
    const baseForEndpoint = String(packagedAppUrl || "").trim() || String(ep.baseUrl || "").trim();
    const routeForEndpoint =
      String(basicInfo.packagedInvocationRoute || "").trim() || String(ep.route || "").trim();
    const manifestCombinedEndpoint = joinAppUrlAndInvocationRoute(baseForEndpoint, routeForEndpoint);
    const agentEndpoint =
      String(basicInfo.deployedAgentEndpoint || "").trim() || manifestCombinedEndpoint;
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
          defaultValue: "Select a department that matches an entry from the directory.",
        }),
        variant: "destructive",
      });
      return;
    }
    const domainIds = basicInfo.domains
      .map((domainId) => Number.parseInt(domainId, 10))
      .filter((id) => Number.isFinite(id));
    if (!domainIds.length) {
      toast({
        title: tr("ppl.registerActivate.deployedAddAgent.noDomainsTitle", { defaultValue: "Domain required" }),
        description: tr("ppl.registerActivate.deployedAddAgent.noDomainsDesc", {
          defaultValue: "Select at least one domain.",
        }),
        variant: "destructive",
      });
      return;
    }
    const createdBy = String(reduxUsername ?? "").trim() || "unknown";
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

    const roundedEstimatedTimeSaved = roundToOneDecimal(roiEstimates.estimatedTimeSaved);
    const roundedEstimatedNetValue = roundToOneDecimal(roiEstimates.estimatedNetValue);
    const roundedEstimatedRoi = roundToOneDecimal(roiEstimates.estimatedRoi);
    const selectedRuntimeId = String(validationForm.selectedRuntime || "").trim();
    const runtimeNameFromState = String(validationForm.packagedRuntimeName || "").trim();
    const runtimeNameFromOptions =
      selectedRuntimeId && Array.isArray(packagedRuntimesResolved.options)
        ? String(
            packagedRuntimesResolved.options.find((o) => o && o.value === selectedRuntimeId)?.runtimeName ?? ""
          ).trim()
        : "";
    const packagedAddAgentRuntime =
      runtimeNameFromState || runtimeNameFromOptions || selectedRuntimeId || "";
    const contributionId = newUuid();
    if (!String(contributionId ?? "").trim()) {
      toast({
        title: tr("ppl.registerActivate.deployedAddAgent.failedTitle", { defaultValue: "Add agent failed" }),
        description: tr("ppl.registerActivate.packagedAgent.missingContributionId", {
          defaultValue: "Could not generate contribution id. Try again.",
        }),
        variant: "destructive",
      });
      return;
    }
    const input = {
      agentType: "packaged",
      contributionId,
      name: String(basicInfo.name || "").trim() || "Untitled",
      description: String(basicInfo.description || "").trim(),
      audience: [...validationForm.audience],
      version: String(basicInfo.version || "1.0.0").trim(),
      capabilities: capabilitiesForAdd,
      domainIds,
      departmentId: departmentIdNum,
      repoUrl: String(imageSubmissionRepoUrl || "").trim(),
      ecrUrl: "",
      branch: String(imageSubmissionRepoBranch || "").trim() || "main",
      agentEndpoint,
      validationStatus: packagedK8sTestDeploymentSucceeded ? "in_review" : "failed",
      isPublish: false,
      isActive: true,
      a2aCompliant: validationForm.a2aCompliant === "compliant",
      mcpCompliant: validationForm.mcpCompliant === "compliant",
      timeSavedPerExec: deployedTimeSavedToMinutes(roiValue.timeSavedPerRun),
      costPerExec: deployedMoneyToNumber(roiValue.pricePerRun),
      estRoi: roundedEstimatedRoi,
      estTimePerMonth: roundedEstimatedTimeSaved,
      estNetValPerMonth: roundedEstimatedNetValue,
      createdBy,
      assetId: newUuid(),
      runtime: "Internal Agent",
      deployed: false,
      hasUi: addAgentBooleanFromBasicInfo(basicInfo?.hasUI),
      agentasmcp: false,
    };
    try {
      const response = await runPackagedAddAgent({ variables: { input } });
      // const graphErrors = response?.errors;
      // if (Array.isArray(graphErrors) && graphErrors.length > 0) {
      //   const msg =
      //     graphErrors.map((e) => e?.message).filter(Boolean).join("; ") ||
      //     tr("ppl.registerActivate.deployedAddAgent.failedDesc", { defaultValue: "Unable to add agent." });
      //   toast({
      //     title: tr("ppl.registerActivate.deployedAddAgent.failedTitle", { defaultValue: "Add agent failed" }),
      //     description: msg,
      //     variant: "destructive",
      //   });
      //   return;
      // }
      const addPayload = response?.data?.addAgent;
      if (addPayload == null) {
        toast({
          title: tr("ppl.registerActivate.deployedAddAgent.failedTitle", { defaultValue: "Add agent failed" }),
          description: tr("ppl.registerActivate.deployedAddAgent.emptyResponse", {
            defaultValue: "No response payload from server.",
          }),
          variant: "destructive",
        });
        return;
      }
      const ok = Number(addPayload?.statusCode) === 200;
      if (ok) {
        const parsedAgentId = parsePackagedAddAgentNumericIdFromResponse(addPayload);
        if (parsedAgentId == null) {
          toast({
            title: tr("ppl.registerActivate.deployedAddAgent.failedTitle", { defaultValue: "Add agent failed" }),
            description: tr("ppl.registerActivate.packagedAgent.addAgentIdParseFailed", {
              defaultValue:
                "Agent was created but the server response did not include a valid agent ID. Manifest was not saved to object storage.",
            }),
            variant: "destructive",
          });
          return;
        }
        const mergeResult = mergePackagedManifestWithUiState(
          manifestData,
          basicInfo,
          roiValue,
          validationForm,
          domainApiOptions,
          departmentApiOptions,
          departmentOptions
        );
        if (!mergeResult.ok) {
          toast({
            title: tr("ppl.registerActivate.packagedAgent.uploadManifestFailed", { defaultValue: "Manifest upload failed" }),
            description:
              mergeResult.reason === "clone_failed"
                ? tr("ppl.registerActivate.packagedAgent.uploadManifestCloneFailed", {
                    defaultValue:
                      "Could not prepare manifest for upload. The manifest may contain values that cannot be serialized.",
                  })
                : tr("ppl.registerActivate.packagedAgent.uploadManifestStaleOrMissing", {
                    defaultValue: "Manifest data is missing. Return to Technical and load your manifest again.",
                  }),
            variant: "destructive",
          });
          return;
        }
        let manifestJsonString;
        try {
          manifestJsonString = JSON.stringify(mergeResult.manifest);
        } catch {
          toast({
            title: tr("ppl.registerActivate.packagedAgent.uploadManifestFailed", { defaultValue: "Manifest upload failed" }),
            description: tr("ppl.registerActivate.packagedAgent.manifestSerializeFailed", {
              defaultValue: "Could not serialize manifest data.",
            }),
            variant: "destructive",
          });
          return;
        }
        if (!String(manifestJsonString ?? "").trim()) {
          toast({
            title: tr("ppl.registerActivate.packagedAgent.uploadManifestFailed", { defaultValue: "Manifest upload failed" }),
            description: tr("ppl.registerActivate.packagedAgent.manifestDataEmpty", {
              defaultValue: "Manifest data is empty.",
            }),
            variant: "destructive",
          });
          return;
        }
        try {
          const osResponse = await addManifestToObjectStore({
            variables: {
              agentId: parsedAgentId,
              contributionId,
              manifest: manifestJsonString,
            },
          });
          const osGraphErrors = osResponse?.errors;
          if (Array.isArray(osGraphErrors) && osGraphErrors.length > 0) {
            const msg =
              osGraphErrors.map((e) => e?.message).filter(Boolean).join("; ") ||
              tr("ppl.registerActivate.packagedAgent.objectStoreFailed", {
                defaultValue: "Could not save manifest to object storage.",
              });
            toast({
              title: tr("ppl.registerActivate.packagedAgent.objectStoreFailedTitle", {
                defaultValue: "Manifest storage failed",
              }),
              description: msg,
              variant: "destructive",
            });
            return;
          }
          const osPayload = osResponse?.data?.addManifestToObjectStore;
          if (osPayload == null || typeof osPayload !== "object") {
            toast({
              title: tr("ppl.registerActivate.packagedAgent.objectStoreFailedTitle", {
                defaultValue: "Manifest storage failed",
              }),
              description: tr("ppl.registerActivate.packagedAgent.objectStoreNoResponse", {
                defaultValue: "Unexpected or incomplete response from manifest storage.",
              }),
              variant: "destructive",
            });
            return;
          }
          const osCode = Number(osPayload.statusCode);
          if (!Number.isFinite(osCode) || osCode !== 200) {
            toast({
              title: tr("ppl.registerActivate.packagedAgent.objectStoreFailedTitle", {
                defaultValue: "Manifest storage failed",
              }),
              description:
                String(osPayload.statusMessage ?? "").trim() ||
                tr("ppl.registerActivate.packagedAgent.objectStoreRejected", {
                  defaultValue: "Manifest was not saved to object storage.",
                }),
              variant: "destructive",
            });
            return;
          }
          const toastRef = toast({
            title: tr("ppl.registerActivate.deployedAddAgent.successTitle", { defaultValue: "Agent added" }),
            description:
              String(osPayload.statusMessage ?? "").trim() ||
              tr("ppl.registerActivate.deployedAddAgent.successDesc", {
                defaultValue: "Agent was registered successfully.",
              }),
            duration: 2000,
          });
          setTimeout(() => {
            toastRef.dismiss();
            navigate(`${contributeBasePath}/dashboard`);
          }, 2100);
        } catch (osErr) {
          toast({
            title: tr("ppl.registerActivate.packagedAgent.objectStoreFailedTitle", {
              defaultValue: "Manifest storage failed",
            }),
            description:
              osErr?.networkError?.message ||
              osErr?.message ||
              tr("ppl.registerActivate.packagedAgent.objectStoreFailed", {
                defaultValue: "Could not save manifest to object storage.",
              }),
            variant: "destructive",
          });
        }
        return;
      }
      toast({
        title: tr("ppl.registerActivate.deployedAddAgent.failedTitle", { defaultValue: "Add agent failed" }),
        description:
          String(addPayload?.statusMessage || "").trim() ||
          tr("ppl.registerActivate.deployedAddAgent.failedDesc", { defaultValue: "Unable to add agent." }),
        variant: "destructive",
      });
    } catch (e) {
      toast({
        title: tr("ppl.registerActivate.deployedAddAgent.failedTitle", { defaultValue: "Add agent failed" }),
        description:
          e?.message || tr("ppl.registerActivate.deployedAddAgent.failedDesc", { defaultValue: "Unable to add agent." }),
        variant: "destructive",
      });
    }
  };

  const formatOneDecimal = (value) => roundToOneDecimal(value).toFixed(1);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {tr("ppl.registerActivate.step4.title.packagedagent", { defaultValue: "Packaged Agent" })}
        </CardTitle>
        <CardDescription>
          {tr("ppl.registerActivate.packagedAgent.subtitle", {
            defaultValue: "Register your packaged agent: manifest, details, container image, ROI, and validation.",
          })}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {tabErrorMessage && (
          <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {tabErrorMessage}
          </div>
        )}

        <Tabs value={activeTab} onValueChange={() => {}} className="w-full">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="technical" disabled={activeTab !== "technical"} className="text-xs sm:text-sm">
              {tr("ppl.registerActivate.formTabs.technical", { defaultValue: "Technical" })}
            </TabsTrigger>
            <TabsTrigger value="basic" disabled={activeTab !== "basic"} className="text-xs sm:text-sm">
              {tr("ppl.registerActivate.formTabs.basic", { defaultValue: "Basic Info" })}
            </TabsTrigger>
            <TabsTrigger value="upload-image" disabled={activeTab !== "upload-image"} className="text-xs sm:text-sm">
              {tr("ppl.registerActivate.packagedAgent.uploadImageTab", { defaultValue: "Upload Image" })}
            </TabsTrigger>
            <TabsTrigger value="roi" disabled={activeTab !== "roi"} className="text-xs sm:text-sm">
              {tr("ppl.registerActivate.formTabs.roi", { defaultValue: "ROI & Value" })}
            </TabsTrigger>
            <TabsTrigger value="validation" disabled={activeTab !== "validation"} className="text-xs sm:text-sm">
              {tr("ppl.registerActivate.formTabs.validation", { defaultValue: "Audience" })}
            </TabsTrigger>
            <TabsTrigger value="runtime" disabled={activeTab !== "runtime"} className="text-xs sm:text-sm">
              {tr("ppl.registerActivate.formTabs.runtime", { defaultValue: "Runtime" })}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="technical" className="mt-6 space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>{tr("ppl.registerActivate.technical.uploadManifest", { defaultValue: "Upload Manifest File" })}</Label>
                <Button variant="outline" size="sm" type="button" onClick={handleDownloadTemplate}>
                  {tr("ppl.registerActivate.technical.downloadTemplate", { defaultValue: "Download Manifest Template" })}
                </Button>
              </div>
              <div className="flex items-center justify-center rounded-lg border-2 border-dashed border-border bg-muted/30 p-8">
                <div className="text-center">
                  <FileUp className="mx-auto h-10 w-10 text-muted-foreground" />
                  <p className="mt-2 text-sm font-medium text-foreground">
                    {tr("ppl.registerActivate.technical.dropHere", { defaultValue: "Drop your manifest.json here" })}
                  </p>
                  <div className="mt-4 flex items-center justify-center gap-2">
                    <input
                      id="packaged-manifest-upload"
                      ref={manifestInputRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={handleManifestBrowse}
                      className="hidden"
                    />
                    {!manifestFileName && (
                      <Button
                        variant="outline"
                        size="sm"
                        type="button"
                        onClick={() => document.getElementById("packaged-manifest-upload")?.click()}
                      >
                        {tr("ppl.registerActivate.technical.browseFile", { defaultValue: "Browse File" })}
                      </Button>
                    )}
                    {manifestFileName && (
                      <Button variant="outline" size="sm" type="button" onClick={clearManifestFile}>
                        {tr("ppl.registerActivate.technical.removeFile", { defaultValue: "Remove File" })}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
              {manifestFileName && (
                <p className="text-xs text-muted-foreground">
                  {tr("ppl.registerActivate.technical.loadedFile", {
                    defaultValue: "Loaded file: {{file}}",
                    file: manifestFileName,
                  })}
                </p>
              )}
              {manifestErrors.map((error) => (
                <p key={error} className="text-xs text-destructive">
                  {error}
                </p>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="basic" className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>{tr("ppl.registerActivate.basic.agentName", { defaultValue: "Agent Name *" })}</Label>
                <Input
                  placeholder={tr("ppl.registerActivate.basic.agentNamePlaceholder", { defaultValue: "e.g., Customer Insights Analyzer" })}
                  value={basicInfo.name}
                  onChange={(e) => {
                    setBasicInfo((prev) => ({ ...prev, name: e.target.value }));
                    setBasicErrors((prev) => ({ ...prev, name: "" }));
                  }}
                />
                {basicErrors.name && <p className="text-xs text-destructive">{basicErrors.name}</p>}
              </div>
              <div className="space-y-2">
                <Label>{tr("ppl.registerActivate.basic.version", { defaultValue: "Version *" })}</Label>
                <Input
                  placeholder={tr("ppl.registerActivate.basic.versionPlaceholder", { defaultValue: "e.g., 1.0.0" })}
                  value={basicInfo.version}
                  onChange={(e) => {
                    setBasicInfo((prev) => ({ ...prev, version: e.target.value }));
                    setBasicErrors((prev) => ({ ...prev, version: "" }));
                  }}
                />
                {basicErrors.version && <p className="text-xs text-destructive">{basicErrors.version}</p>}
              </div>
            </div>
            <div className="space-y-2">
              <Label>{tr("common.description", { defaultValue: "Description" })} *</Label>
              <Textarea
                placeholder={tr("ppl.registerActivate.basic.descriptionPlaceholder", { defaultValue: "Describe what your agent does..." })}
                rows={3}
                value={basicInfo.description}
                onChange={(e) => {
                  setBasicInfo((prev) => ({ ...prev, description: e.target.value }));
                  setBasicErrors((prev) => ({ ...prev, description: "" }));
                }}
              />
              {basicErrors.description && <p className="text-xs text-destructive">{basicErrors.description}</p>}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>{tr("ppl.registerActivate.basic.domain", { defaultValue: "Domain *" })}</Label>
                <Select
                  value={basicInfo.domains[0] || ""}
                  onValueChange={(value) => {
                    setBasicInfo((prev) => ({ ...prev, domains: [value] }));
                    setBasicErrors((prev) => ({ ...prev, domains: "" }));
                  }}
                >
                  <SelectTrigger className="bg-background w-full">
                    <SelectValue placeholder={tr("ppl.registerActivate.basic.domainPlaceholder", { defaultValue: "Select domain" })} />
                  </SelectTrigger>
                  <SelectContent className="bg-card">
                    {domainApiOptions.map((domain) => (
                      <SelectItem key={String(domain.domainId)} value={String(domain.domainId)}>
                        {domain.domainName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {basicErrors.domains && <p className="text-xs text-destructive">{basicErrors.domains}</p>}
              </div>
              <div className="space-y-2">
                <Label>{tr("common.department", { defaultValue: "Department" })} *</Label>
                <Select
                  value={basicInfo.departmentId}
                  onValueChange={(value) => {
                    setBasicInfo((prev) => ({ ...prev, departmentId: value }));
                    setBasicErrors((prev) => ({ ...prev, departmentId: "" }));
                  }}
                >
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder={tr("ppl.registerActivate.basic.departmentPlaceholder", { defaultValue: "Select department" })} />
                  </SelectTrigger>
                  <SelectContent className="bg-card">
                    {departmentApiOptions.map((department) => (
                      <SelectItem key={String(department.departmentId)} value={String(department.departmentId)}>
                        {String(department.departmentName || "").replace(/\//g, " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {basicErrors.departmentId && <p className="text-xs text-destructive">{basicErrors.departmentId}</p>}
              </div>
            </div>
            <RegisterActivateDeployedAgentFields
              variant="basic"
              tr={tr}
              packagedEndpointSplit={packagedEndpointSplit}
              basicInfo={basicInfo}
              setBasicInfo={setBasicInfo}
              basicErrors={basicErrors}
              setBasicErrors={setBasicErrors}
              isCapabilityInputOpen={isCapabilityInputOpen}
              setIsCapabilityInputOpen={setIsCapabilityInputOpen}
              capabilityInput={capabilityInput}
              setCapabilityInput={setCapabilityInput}
            />
          </TabsContent>

          <TabsContent value="upload-image" className="mt-6 space-y-6">
            <CopyReadonlyField
              label={tr("ppl.registerActivate.packagedAgent.registryUrl", { defaultValue: "Registry URL" })}
              value={imageSubmissionRepoUrl}
              tr={tr}
              toast={toast}
              testId="packaged-registry-url"
            />
            <CopyReadonlyField
              label={tr("ppl.registerActivate.packagedAgent.registryToken", { defaultValue: "Registry Token" })}
              value={scmConfigLoading ? "" : packagedScmFetch.tokenName}
              tr={tr}
              toast={toast}
              testId="packaged-registry-token"
            />
            {scmConfigLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                {tr("ppl.registerActivate.packagedAgent.loadingScmConfig", { defaultValue: "Loading SCM configuration..." })}
              </div>
            ) : null}
            {!scmConfigLoading && scmConfigError ? (
              <p className="text-sm text-destructive">
                {tr("ppl.registerActivate.packagedAgent.scmConfigQueryFailed", { defaultValue: "Could not load SCM configuration." })}
                {scmConfigError.message ? ` ${scmConfigError.message}` : ""}
              </p>
            ) : null}
            {!scmConfigLoading && !scmConfigError && !packagedScmFetch.valid ? (
              <p className="text-sm text-destructive">
                {packagedScmFetch.statusMessage ||
                  tr("ppl.registerActivate.packagedAgent.scmConfigUnavailable", {
                    defaultValue: "SCM configuration is not available or did not return successfully.",
                  })}
              </p>
            ) : null}
            <div className="flex items-center space-x-2">
              <Checkbox
                id="packaged-image-confirm"
                checked={imageUploadConfirmed}
                onCheckedChange={(v) => setImageUploadConfirmed(Boolean(v))}
              />
              <label htmlFor="packaged-image-confirm" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                {tr("ppl.registerActivate.packagedAgent.imageUploadConfirm", {
                  defaultValue: "I uploaded the image successfully.",
                })}
              </label>
            </div>
          </TabsContent>

          <TabsContent value="roi" className="mt-6 space-y-6">
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
              <div className="flex gap-3">
                <Lightbulb className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-foreground">
                    {tr("ppl.registerActivate.roi.bannerTitle", { defaultValue: "Why ROI Metrics Matter" })}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {tr("ppl.registerActivate.roi.bannerSubtitle", {
                      defaultValue: "Providing accurate ROI metrics helps calculate expected vs actual return on investment.",
                    })}
                  </p>
                </div>
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Target className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-foreground">
                  {tr("ppl.registerActivate.roi.businessOutcomeTitle", { defaultValue: "Business Outcome" })}
                </h3>
              </div>
              <div className="space-y-2">
                <Label>{tr("ppl.registerActivate.roi.expectedOutcome", { defaultValue: "Expected Business Outcome *" })}</Label>
                <Textarea
                  placeholder={tr("ppl.registerActivate.roi.expectedOutcomePlaceholder", {
                    defaultValue: "e.g., Reduce time-to-insight from days to minutes",
                  })}
                  rows={2}
                  value={roiValue.expectedBusinessOutcome}
                  onChange={(e) => {
                    setRoiValue((prev) => ({ ...prev, expectedBusinessOutcome: e.target.value }));
                    setRoiErrors((prev) => ({ ...prev, expectedBusinessOutcome: "" }));
                  }}
                />
                {roiErrors.expectedBusinessOutcome && <p className="text-xs text-destructive">{roiErrors.expectedBusinessOutcome}</p>}
              </div>
              <div className="space-y-2">
                <Label>{tr("ppl.registerActivate.roi.problemBeingSolved", { defaultValue: "Problem Being Solved *" })}</Label>
                <Textarea
                  placeholder={tr("ppl.registerActivate.roi.problemBeingSolvedPlaceholder", {
                    defaultValue: "e.g., Marketing teams spend 2+ days manually analyzing customer data",
                  })}
                  rows={2}
                  value={roiValue.problemBeingSolved}
                  onChange={(e) => {
                    setRoiValue((prev) => ({ ...prev, problemBeingSolved: e.target.value }));
                    setRoiErrors((prev) => ({ ...prev, problemBeingSolved: "" }));
                  }}
                />
                {roiErrors.problemBeingSolved && <p className="text-xs text-destructive">{roiErrors.problemBeingSolved}</p>}
              </div>
            </div>
            <Separator />
            <RegisterActivateDeployedAgentFields
              variant="roi"
              tr={tr}
              roiValue={roiValue}
              setRoiValue={setRoiValue}
              roiErrors={roiErrors}
              setRoiErrors={setRoiErrors}
            />
            <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  {tr("ppl.registerActivate.roi.preview.title", { defaultValue: "Estimated ROI Preview" })}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-lg bg-background/50 p-3 text-center">
                    <p className="text-2xl font-bold text-emerald-600">{formatOneDecimal(roiEstimates.estimatedRoi)}%</p>
                    <p className="text-xs text-muted-foreground">
                      {tr("ppl.registerActivate.roi.preview.estimatedRoi", { defaultValue: "Estimated ROI" })}
                    </p>
                  </div>
                  <div className="rounded-lg bg-background/50 p-3 text-center">
                    <p className="text-2xl font-bold text-foreground">{formatOneDecimal(roiEstimates.estimatedTimeSaved)}h</p>
                    <p className="text-xs text-muted-foreground">
                      {tr("ppl.registerActivate.roi.preview.estimatedTimeSaved", { defaultValue: "Est. Time Saved/mo" })}
                    </p>
                  </div>
                  <div className="rounded-lg bg-background/50 p-3 text-center">
                    <p className="text-2xl font-bold text-foreground">${formatOneDecimal(roiEstimates.estimatedNetValue)}</p>
                    <p className="text-xs text-muted-foreground">
                      {tr("ppl.registerActivate.roi.preview.estimatedNetValue", { defaultValue: "Est. Net Value/mo" })}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-xs text-muted-foreground text-center">
                  {tr("ppl.registerActivate.roi.preview.footnote", {
                    defaultValue: "* Estimates based on provided metrics. Actual ROI will be calculated from real usage data.",
                  })}
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="validation" className="mt-6 space-y-4">
            <div className="rounded-lg border border-border bg-muted/20 p-4 text-sm text-muted-foreground">
              {tr("ppl.registerActivate.packagedAgent.validationInfo", {
                defaultValue: "Review target audience. Load compliance checks on the next step (Runtime).",
              })}
            </div>
            <AudienceSelector
              audience={validationForm.audience}
              mandatoryCounts={mandatoryCountsByAudience}
              onAudienceChange={(nextAudience) => {
                setValidationForm((prev) => ({ ...prev, audience: nextAudience }));
                setValidationErrors((prev) => ({ ...prev, audience: "" }));
              }}
            />
            {validationErrors.audience && <p className="text-xs text-destructive">{validationErrors.audience}</p>}
          </TabsContent>

          <TabsContent value="runtime" className="mt-6 space-y-4">
            <RegisterActivateDeployedAgentRuntimeStep
              tr={tr}
              selectedRuntime={validationForm.selectedRuntime}
              lockInternalSelection
              onRuntimeChange={(runtimeId) => {
                const found = packagedRuntimeLockInternalOptions.find((o) => o.value === runtimeId);
                const name = String(found?.runtimeName ?? found?.label ?? "").trim();
                setValidationForm((prev) => ({
                  ...prev,
                  selectedRuntime: runtimeId || "",
                  packagedRuntimeName:
                    runtimeId === PACKAGED_INTERNAL_RUNTIME_SENTINEL ? "Internal" : name || prev.packagedRuntimeName,
                }));
                setValidationErrors((prev) => ({ ...prev, runtime: "" }));
              }}
              runtimeError={validationErrors.runtime}
              loadLoading={complianceChecksLoading}
              loadErrorMessage={packagedRuntimeLoadError}
              complianceLoaded={packagedRuntimeComplianceLoaded}
              apiRuntimeOptions={packagedRuntimeLockInternalOptions}
              apiRuntimeOptionsLoading={fetchRuntimesLoading}
              apiRuntimeFetchError={packagedRuntimesResolved.fetchError}
              apiRuntimeListEmpty={packagedRuntimesResolved.listEmpty}
            />
          </TabsContent>
        </Tabs>

        <div className="flex justify-between pt-4">
          <Button variant="outline" type="button" onClick={handleBack}>
            {tr("common.back", { defaultValue: "Back" })}
          </Button>
          <div className="flex gap-2">
            {activeTab === "runtime" ? (
              <Button
                type="button"
                disabled={
                  !String(validationForm.selectedRuntime || "").trim() ||
                  !packagedRuntimeComplianceLoaded ||
                  (packagedRuntimeK8sValidated
                    ? packagedAddAgentLoading || addManifestToObjectStoreLoading
                    : createKubernetesDeploymentLoading)
                }
                onClick={() => {
                  if (packagedRuntimeK8sValidated) {
                    void handlePackagedRuntimeSubmitAddAgent();
                  } else {
                    void handlePackagedRuntimeKubernetesValidate();
                  }
                }}
              >
                {packagedRuntimeK8sValidated ? (
                  packagedAddAgentLoading || addManifestToObjectStoreLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {tr("ppl.registerActivate.packagedAgent.runtimeSubmit", { defaultValue: "Submit" })}
                    </>
                  ) : (
                    tr("ppl.registerActivate.packagedAgent.runtimeSubmit", { defaultValue: "Submit" })
                  )
                ) : createKubernetesDeploymentLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {tr("ppl.registerActivate.packagedAgent.runtimeValidate", { defaultValue: "Validate" })}
                  </>
                ) : (
                  tr("ppl.registerActivate.packagedAgent.runtimeValidate", { defaultValue: "Validate" })
                )}
              </Button>
            ) : activeTab === "validation" ? (
              <Button type="button" onClick={handleNext}>
                {tr("common.next", { defaultValue: "Next" })}
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleNext}
                disabled={
                  (activeTab === "technical" && !manifestFileName) ||
                  (activeTab === "upload-image" &&
                    (!imageUploadConfirmed || checkImageExistsLoading || generateManifestLoading)) ||
                  (activeTab === "basic" && basicStepMutationsLoading)
                }
              >
                {(activeTab === "basic" && basicStepMutationsLoading) ||
                (activeTab === "upload-image" && (checkImageExistsLoading || generateManifestLoading)) ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {tr("common.next", { defaultValue: "Next" })}
                  </>
                ) : (
                  tr("common.next", { defaultValue: "Next" })
                )}
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
