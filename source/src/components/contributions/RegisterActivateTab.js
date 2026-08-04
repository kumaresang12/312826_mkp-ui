import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLazyQuery, useMutation, useQuery } from "@apollo/client/react";
import ReactMarkdown from "react-markdown";
import { Upload, ChevronRight, CheckCircle2, XCircle, AlertCircle, Circle, Loader2, FileUp, Plus, Trash2, Target, Clock, DollarSign, Lightbulb, TrendingUp, LayoutDashboard, Lock, Bot, Sparkles, Image, Video, BookOpen, BarChart3, Tag, FileText, MessageSquare, Shield, Download, ExternalLink, FileJson, Server, Code } from 'lucide-react';
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { useToast } from '@/hooks/use-toast';
import { DEFAULT_CATALOG_POLICY, POLICY_CATEGORIES } from '@/data/catalogPolicy';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { AssetTypeSelector } from './AssetTypeSelector';
import { AudienceSelector } from './AudienceSelector';
import {
  AGENT_AUDIENCE_UI_OPTIONS,
  audienceUiSelectionToApi,
  normalizeAudienceToInternalExternal,
} from "./agentAudienceTypes";
import { ComplianceCheckList } from './ComplianceCheckList';
import { ContributionDashboard } from './ContributionDashboard';
import { CatalogDestinationSelector } from './CatalogDestinationSelector';
import { McpDeployedFlow } from './McpDeployedFlow';
import { SkillDeployedFlow } from './SkillDeployedFlow';
import {
  RegisterActivateDeployedAgentFields
} from "./DeployedAgent/RegisterActivateDeployedAgentFields";
import { deployedMoneyToNumber, roundToOneDecimal } from "./DeployedAgent/deployedAgentRegistrationUtils";
import {
  DEPLOYED_AGENT_ADDITIONAL_INFO_INITIAL_STATE,
  DEPLOYED_AGENT_BASIC_INFO_INITIAL_FIELDS,
  DEPLOYED_AGENT_CATALOG_POLICY_INITIAL_STATE,
  DEPLOYED_AGENT_FORM_TAB_ORDER,
  applyDeployedAgentBasicTabValidation,
  applyDeployedAgentSaveManifestPatch,
  getDeployedAgentEndpointFieldForManifestForm,
  getDeployedAgentRoiFieldErrors,
  extractDeployedA2aConfigFromManifest,
  isDeployedAgentA2aProtocol,
  isDeployedAgentBasicInfoNextBlocked,
  isDeployedAgentMode,
  parseDeployedManifestFileContent,
  parseManifestJsonForAgentMode,
  removeManifestCommentKeys,
  runDeployedAgentSaveSuccessHandlers,
  useRegisterActivateRoiEstimates,
} from "./DeployedAgent/registerActivateDeployedAgentHelpers";
import {
  buildA2aTemplateValidationPopup,
  buildManifestValidationPopup,
  formatA2aTemplateErrors,
  formatManifestSchemaErrors,
  validateA2aConfigTemplate,
} from "./DeployedAgent/validateDeployedManifestSchema";
import { DeployedAgentAdditionalInfoSection } from "./DeployedAgent/sections/DeployedAgentAdditionalInfoSection";
import { DeployedAgentCatalogPolicySection } from "./DeployedAgent/sections/DeployedAgentCatalogPolicySection";
import { DeployedAgentTechnicalManifestPanel } from "./DeployedAgent/DeployedAgentTechnicalManifestPanel";
import {
  DeployedAgentRegistrationContext,
  RegisterActivateDeployedAgentProvider,
  RegisterActivateDeployedAgentValidationFooterButton,
} from "./DeployedAgent/RegisterActivateDeployedAgentIntegration";
import { RegisterActivateDeployedAgentRuntimeStep } from "./DeployedAgent/RegisterActivateDeployedAgentRuntimeStep";
import { useDeployedAgentRuntimeCompliance } from "./DeployedAgent/useDeployedAgentRuntimeCompliance";
import { RegisterActivatePackagedAgentFlow } from "./PackagedAgent/RegisterActivatePackagedAgentFlow";
import manifestTemplate from "@/helpers/asset/files/manifest-template.clean.json";
import skillManifestTemplate from "@/helpers/asset/files/sourcecodeskill-manifest-template.clean.json";
import pluginManifestTemplate from "@/helpers/asset/files/platformspecific-plugin-manifest-template.clean.json";
import skillSourceValidationGuide from "@/helpers/asset/files/skill-source-validation-guide.json";
import {
  fetchActiveValidationsQuery,
  fetchAssetTypesQuery,
  fetchDepartmentCatalogQuery,
  fetchDataHubFileContent,
  fetchDepartmentsQuery,
  fetchDomainsQuery,
  fetchRuntimesQuery,
  fetchValidatorStatusQuery,
  VALIDATE_DATA_SKILL_MANIFEST,
} from "@/helpers/GraphQL/Queries";
import { reviewContribution, reviewSkillContribution, reviewPluginContribution, saveContribution, saveSkillContribution, savePluginContribution, uploadPluginWiki, validateContribution, validateSkillContribution, validatePluginContribution, uploadCatalogPolicies, imageGenContribution, deploySourceCodeContribution, saveCustomRuntimeContribution,SAVE_DATA_PRODUCT_CONTRIBUTION, ADD_DATA_PRODUCT_MANIFEST_TO_OBJECT_STORE } from "@/helpers/GraphQL/Mutations";
import { decryptWithKeyIvAES, encryptWithKeyIvAES } from "@/helpers/util-common";
import { Package } from "lucide-react";
import { downloadDataProductManifest } from "./DataProduct/dataProductDownload";
import dataproductManifestTemplate from "../../helpers/asset/files/dataproduct-manifest-template.json";
import {
  validateDataProductTemplate,
  formatDataProductTemplateErrors,
} from "./DataProduct/validateDataProductManifestSchema";
import { FORM_DATA_TAB_ORDERS } from "./DataProduct/RegisterDataProductHelpers";
import RegisterDataProductAgentFields from "./DataProduct/RegisterDataProductAgentFields";
import RegisterDataProductSchema from "./DataProduct/RegisterDataProductSchema";
import RegisterDataProductLineage from "./DataProduct/RegisterDataProductLineage";
import RegisterDataProductAudience from "./DataProduct/RegisterDataProductAudience";
import RegisterDataProductUseCase from "./DataProduct/RegisterDataProductUseCase";
import RegisterDataProductGovernance from "./DataProduct/RegisterDataProductGoverence";

const agentContributionModeMeta = [
  {
    id: 'packagedagent',
    titleKey: 'ppl.registerActivate.modes.packagedagent.title',
    defaultTitle: 'Packaged Agent',
    descKey: 'ppl.registerActivate.modes.packagedagent.description',
    defaultDesc: 'Upload packaged agent artifact for registration',
    icon: FileJson,
    enabled: false,
  },
  {
    id: 'deployed',
    titleKey: 'ppl.registerActivate.modes.deployed.title',
    defaultTitle: 'Deployed Agent',
    descKey: 'ppl.registerActivate.modes.deployed.description',
    defaultDesc: 'Register an existing deployed agent with endpoint validation',
    icon: Server,
    enabled: true,
  },
  {
    id: 'sourcecode',
    titleKey: 'ppl.registerActivate.modes.sourcecode.title',
    defaultTitle: 'Source Code',
    descKey: 'ppl.registerActivate.modes.sourcecode.description',
    defaultDesc: 'Upload source code for platform-managed build and deployment',
    icon: Code,
    enabled: false,
  },
];
const mcpContributionModeMeta = [
  {
    id: "packagedmcp",
    titleKey: "ppl.registerActivate.mcpModes.packagedmcp.title",
    defaultTitle: "Packaged MCP",
    descKey: "ppl.registerActivate.mcpModes.packagedmcp.description",
    defaultDesc: "Upload packaged MCP artifact for registration",
    icon: FileJson,
    enabled: false,
  },
  {
    id: "deployedmcp",
    titleKey: "ppl.registerActivate.mcpModes.deployedmcp.title",
    defaultTitle: "Deployed MCP",
    descKey: "ppl.registerActivate.mcpModes.deployedmcp.description",
    defaultDesc: "Register an existing deployed MCP with manifest and connection checks",
    icon: Server,
    enabled: true,
  },
  {
    id: "sourcecodemcp",
    titleKey: "ppl.registerActivate.mcpModes.sourcecodemcp.title",
    defaultTitle: "Source Code",
    descKey: "ppl.registerActivate.mcpModes.sourcecodemcp.description",
    defaultDesc: "Upload MCP source code for platform-managed build and deployment",
    icon: Code,
    enabled: false,
  },
];
const pluginContributionModeMeta = [
  {
    id: "generic",
    titleKey: "ppl.registerActivate.pluginModes.generic.title",
    defaultTitle: "Generic",
    descKey: "ppl.registerActivate.pluginModes.generic.description",
    defaultDesc: "Generic plugin contribution flow",
    icon: Package,
    enabled: false,
  },
  {
    id: "sourcecode",
    titleKey: "ppl.registerActivate.pluginModes.platformSpecific.title",
    defaultTitle: "Platform-Specific",
    descKey: "ppl.registerActivate.pluginModes.platformSpecific.description",
    defaultDesc: "Contribute a platform-specific plugin implementation",
    icon: Code,
    enabled: true,
  },
];

const FORM_TABS = ['technical', 'basic', 'roi', 'validation', 'catalog-policy', 'source', 'runtime'];
const SKILL_FORM_TABS = ["technical", "basic", "source"];
const PLUGIN_FORM_TABS = ["technical", "basic", "source", "catalog-policy", "validation"];
const AUDIENCE_OPTIONS = ["Internal", "Consumer-Facing"];
const CAPABILITY_MAX_LENGTH = 50;
const INITIAL_BASIC_INFO = {
  name: "",
  version: "",
  description: "",
  platform: "",
  domains: [],
  departmentId: "",
  executable: "no",
  hasUI: "",
  capabilities: [],
  ...DEPLOYED_AGENT_BASIC_INFO_INITIAL_FIELDS,
};
const INITIAL_ROI_VALUE = {
  expectedBusinessOutcome: "",
  problemBeingSolved: "",
  pricingModel: "usage",
  basePrice: "0.0",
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
const INITIAL_VALIDATION_FORM = {
  audience: [],
  a2aCompliant: "",
  mcpCompliant: "",
  /** Deployed Agent Runtime: `fetchRuntimes` value (`runtimeId` or name as string). */
  selectedRuntime: "",
  packagedRuntimeName: "",
};
const getCapabilityLengthError = (capabilities, tr) => {
  const hasTooLong = Array.isArray(capabilities) && capabilities.some(
    (capability) => String(capability || "").trim().length > CAPABILITY_MAX_LENGTH
  );
  if (!hasTooLong) return "";
  return tr("ppl.registerActivate.basic.errors.capabilityMaxLength", {
    defaultValue: "Each capability must be 50 characters or less.",
  });
};
const withRequiredAsterisk = (label, required = true) => {
  const text = String(label || "").trimEnd();
  if (!required) return text;
  return text.endsWith("*") ? text : `${text} *`;
};
const formatOneDecimal = (value) => roundToOneDecimal(value).toFixed(1);

const combineDeployedAgentEndpoint = (baseUrl, route) => {
  const base = String(baseUrl || "").replace(/\/+$/, "");
  const path = String(route || "").trim();
  if (!base && !path) return "";
  if (!base) return path.startsWith("/") ? path : `/${path}`;
  if (!path) return base;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
};

const hasDeployedManifestValidationEndpoints = (manifest) => {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) return false;
  const baseUrl = String(manifest?.deployment?.service_endpoint?.base_url ?? "").trim();
  const route = String(manifest?.deployment?.invocation_endpoint?.route ?? "").trim();
  return Boolean(baseUrl && route);
};

/** Split a full agent URL from the Basic Info field into baseUrl + route for validateAgent payload. */
const parseDeployedEditableEndpoint = (combined) => {
  const s = String(combined || "").trim();
  if (!s) return { baseUrl: "", route: "" };
  const withProto = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(withProto);
    const seg = u.pathname.replace(/\/+$/, "").split("/").filter(Boolean);
    if (seg.length === 0) return { baseUrl: u.origin.replace(/\/+$/, ""), route: "" };
    const route = seg[seg.length - 1];
    const basePath = seg.length > 1 ? `/${seg.slice(0, -1).join("/")}` : "";
    const baseUrl = `${u.origin}${basePath}`.replace(/\/+$/, "") || u.origin;
    return { baseUrl, route };
  } catch {
    return { baseUrl: s, route: "" };
  }
};

const deployedTimeSavedToMinutes = (value) => {
  const str = String(value ?? "").trim().toLowerCase();
  const n = Number.parseFloat(str.replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(n)) return 0;
  if (str.includes("hour")) return n * 60;
  return n;
};

const isUuidString = (value) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.trim());

const newUuid = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};
const DOCUMENTATION_UPLOAD_KEYS = new Set(["wiki"]);
const hasManifestCatalogPolicyWikiPath = (manifest) => {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) return false;
  const catalogPolicyRoot =
    (manifest?.catalogPolicies && typeof manifest.catalogPolicies === "object" && !Array.isArray(manifest.catalogPolicies)
      ? manifest.catalogPolicies
      : null) ||
    (manifest?.catalog_policies && typeof manifest.catalog_policies === "object" && !Array.isArray(manifest.catalog_policies)
      ? manifest.catalog_policies
      : null) ||
    (manifest?.catalogPolicy && typeof manifest.catalogPolicy === "object" && !Array.isArray(manifest.catalogPolicy)
      ? manifest.catalogPolicy
      : null);
  if (!catalogPolicyRoot) return false;
  const documentationRoot =
    (catalogPolicyRoot?.documentation &&
      typeof catalogPolicyRoot.documentation === "object" &&
      !Array.isArray(catalogPolicyRoot.documentation))
      ? catalogPolicyRoot.documentation
      : null;
  if (!documentationRoot) return false;
  const wikiPath = String(
    documentationRoot?.wiki ??
    documentationRoot?.wikiPath ??
    documentationRoot?.wiki_path ??
    ""
  ).trim();
  return Boolean(wikiPath);
};
const REGISTER_ACTIVATE_CATALOG_SELECTION_KEY = "registerActivate.catalogSelection";
const REGISTER_ACTIVATE_CATALOG_SELECTION_BY_ASSET_KEY = "__byAssetType";
const REGISTER_ACTIVATE_CATALOG_DEPARTMENT_BY_ASSET_KEY = "__departmentByAssetType";
const REGISTER_ACTIVATE_RUNTIME_DEPLOY_STATE_KEY = "registerActivate.runtimeDeployStateByContribution";
const RUNNING_IMAGE_BUILD_STATUSES = new Set(["running", "in_progress", "queued", "pending", "started"]);
const SUCCESS_IMAGE_BUILD_STATUSES = new Set(["succeeded", "success", "completed"]);
const FAILED_IMAGE_BUILD_STATUSES = new Set(["failed", "error"]);
const normalizeDeepJson = (value, depth = 0) => {
  if (depth > 25) return value;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return value;
    try {
      const parsed = JSON.parse(trimmed);
      return normalizeDeepJson(parsed, depth + 1);
    } catch {
      return value;
    }
  }
  if (Array.isArray(value)) {
    return value.map((item) => normalizeDeepJson(item, depth + 1));
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, normalizeDeepJson(item, depth + 1)])
    );
  }
  return value;
};
const isManifestLikeObject = (value) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  if (keys.length === 0) return false;
  const hasObj = (k) => {
    const v = value?.[k];
    return v && typeof v === "object" && !Array.isArray(v);
  };
  // Strong manifest anchors first.
  if (hasObj("deployment") || hasObj("input_output") || hasObj("basic_info") || hasObj("basicInfo")) {
    return true;
  }
  const hasIdentity = Boolean(
    String(value?.stepName || "").trim() ||
    String(value?.agentName || "").trim() ||
    String(value?.pluginName || "").trim()
  );
  const hasContent = Boolean(
    String(value?.version || "").trim() ||
    String(value?.description || "").trim() ||
    (Array.isArray(value?.capabilities) && value.capabilities.length > 0)
  );
  return hasIdentity && hasContent;
};
const findManifestLikeObjectDeep = (value, depth = 0, visited = new Set()) => {
  if (depth > 20) return null;
  if (!value || typeof value !== "object") return null;
  if (visited.has(value)) return null;
  visited.add(value);
  if (isManifestLikeObject(value)) return value;
  if (Array.isArray(value)) {
    for (const item of value) {
      const resolved = findManifestLikeObjectDeep(item, depth + 1, visited);
      if (resolved) return resolved;
    }
    return null;
  }
  for (const nestedValue of Object.values(value)) {
    const normalizedNested = normalizeDeepJson(nestedValue);
    const resolved = findManifestLikeObjectDeep(normalizedNested, depth + 1, visited);
    if (resolved) return resolved;
  }
  return null;
};
const resolveManifestFromFetchedContent = (rawData) => {
  const normalized = normalizeDeepJson(rawData);
  const direct = findManifestLikeObjectDeep(normalized);
  if (direct) return direct;
  return null;
};
const isCapabilitiesPunctuationOnly = (value) => /^[\[\]\{\}\(\),;]+$/.test(String(value || "").trim());
const normalizeCapabilitiesFromManifest = (rawCapabilities) => {
  if (rawCapabilities == null) return null;
  let sourceList = [];
  if (Array.isArray(rawCapabilities)) {
    sourceList = rawCapabilities;
  } else if (typeof rawCapabilities === "string") {
    const trimmed = rawCapabilities.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      sourceList = Array.isArray(parsed) ? parsed : [trimmed];
    } catch {
      sourceList = trimmed.split(/[,\n]/g);
    }
  } else {
    return null;
  }
  const seen = new Set();
  const out = [];
  sourceList.forEach((item) => {
    const normalized = String(item ?? "").trim();
    if (!normalized || isCapabilitiesPunctuationOnly(normalized)) return;
    const key = normalized.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push(normalized);
  });
  return out;
};
const hasManifestContent = (value) =>
  Boolean(value && typeof value === "object" && !Array.isArray(value) && Object.keys(value).length > 0);
const deriveServiceEndpointFields = (baseUrlValue) => {
  const raw = String(baseUrlValue || "").trim();
  if (!raw) {
    return { dns: "", ingressPath: "", invokePath: "" };
  }
  let parsedUrl;
  try {
    parsedUrl = new URL(raw);
  } catch {
    try {
      parsedUrl = new URL(`https://${raw}`);
    } catch {
      return { dns: "", ingressPath: "", invokePath: "" };
    }
  }
  const pathSegments = String(parsedUrl.pathname || "")
    .split("/")
    .map((segment) => segment.trim())
    .filter(Boolean);
  const [ingressPath = "", ...invokeSegments] = pathSegments;
  return {
    dns: String(parsedUrl.host || "").trim(),
    ingressPath,
    invokePath: invokeSegments.join("/"),
  };
};
const getSafeExternalHttpUrl = (value) => {
  const raw = String(value || "").trim();
  if (!raw) return "";
  let parsedUrl;
  try {
    parsedUrl = new URL(raw);
  } catch {
    try {
      parsedUrl = new URL(`https://${raw}`);
    } catch {
      return "";
    }
  }
  const protocol = String(parsedUrl.protocol || "").toLowerCase();
  if (protocol !== "http:" && protocol !== "https:") return "";
  return parsedUrl.toString();
};
const readRuntimeDeployStateByContribution = () => {
  try {
    const raw = window?.sessionStorage?.getItem(REGISTER_ACTIVATE_RUNTIME_DEPLOY_STATE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
};
const writeRuntimeDeployStateByContribution = (nextState) => {
  try {
    window?.sessionStorage?.setItem(
      REGISTER_ACTIVATE_RUNTIME_DEPLOY_STATE_KEY,
      JSON.stringify(nextState && typeof nextState === "object" ? nextState : {})
    );
  } catch {
    // no-op
  }
};
const parseRuntimeInputRegistrationDetails = (rawValue, depth = 0) => {
  if (depth > 20) return null;
  if (rawValue == null) return null;
  if (typeof rawValue === "string") {
    const trimmed = rawValue.trim();
    if (!trimmed) return null;
    try {
      return parseRuntimeInputRegistrationDetails(JSON.parse(trimmed), depth + 1);
    } catch {
      return null;
    }
  }
  if (typeof rawValue === "object" && !Array.isArray(rawValue)) {
    return rawValue;
  }
  return null;
};
const extractRuntimeImageSecret = (runtimeOption) => {
  const parsed = parseRuntimeInputRegistrationDetails(runtimeOption?.runtimeInputRegistrationDetails);
  return String(
    parsed?.imagesecret ??
    parsed?.imageSecret ??
    parsed?.image_secret ??
    ""
  ).trim();
};
const resolveDnsFromAppUrl = (appUrlValue) => {
  const raw = String(appUrlValue || "").trim();
  if (!raw) return "";
  const withoutProtocol = raw.replace(/^https?:\/\//i, "").trim();
  if (!withoutProtocol) return "";
  return withoutProtocol.split("/")[0].trim();
};
const decodeBase64ConfigmapValue = (value) => {
  const raw = String(value ?? "").trim();
  if (!raw) return "{}";
  if (raw.startsWith("{") || raw.startsWith("[")) return raw;
  try {
    const normalized = raw.replace(/-/g, "+").replace(/_/g, "/");
    const padLength = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + "=".repeat(padLength);
    const decoded = atob(padded);
    const decodedTrimmed = String(decoded || "").trim();
    if (decodedTrimmed.startsWith("{") || decodedTrimmed.startsWith("[")) {
      return decodedTrimmed;
    }
  } catch {
    // no-op: keep original value if not base64
  }
  return raw;
};

const deployedValidateAsStringList = (arr) => {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((item) => {
      if (item == null) return "";
      if (typeof item === "string") return item;
      if (typeof item === "object") return item.message || item.msg || JSON.stringify(item);
      return String(item);
    })
    .filter(Boolean);
};

const formatDeployedChatResponseSnippet = (chatResponse) => {
  if (chatResponse == null) return "";
  if (typeof chatResponse === "string") return chatResponse;
  if (typeof chatResponse === "object" && chatResponse.response != null) {
    return String(chatResponse.response);
  }
  try {
    return JSON.stringify(chatResponse, null, 2);
  } catch {
    return String(chatResponse);
  }
};
const SKILL_VALIDATION_GUIDE_MARKDOWN = String(skillSourceValidationGuide?.markdown || "").trim();

/** Deployed Agent: Runtime tab (select only); must render under `RegisterActivateDeployedAgentProvider`. */
function DeployedAgentRuntimeTabContent({
  tr,
  validationForm,
  setValidationForm,
  validationErrors,
  setValidationErrors,
}) {
  const ctx = useContext(DeployedAgentRegistrationContext);
  const apiOptions = ctx?.deployedRuntimesResolved?.options ?? [];
  const optionsForUi = useMemo(() => {
    const hasExternal = apiOptions.some(
      (o) => String(o?.runtimeName ?? o?.label ?? "").trim().toLowerCase() === "external"
    );
    if (hasExternal) return apiOptions;
    return [{ value: "External", label: "External", runtimeName: "External" }, ...apiOptions];
  }, [apiOptions]);

  useEffect(() => {
    if (!ctx) return;
    setValidationForm((prev) => {
      const sel = String(prev.selectedRuntime || "").trim();
      if (!sel) return prev;
      // "External Agent" is a fixed option not in the API list — never clear it.
      if (sel === "external_agent") {
        if (String(prev.packagedRuntimeName || "").trim() === "External Agent") return prev;
        return { ...prev, packagedRuntimeName: "External Agent" };
      }
      const found = apiOptions.find((o) => o && String(o.value) === sel);
      if (found) {
        const name = String(found.runtimeName ?? found.label ?? "").trim();
        if (String(prev.packagedRuntimeName || "").trim() === name) return prev;
        return { ...prev, packagedRuntimeName: name };
      }
      return { ...prev, selectedRuntime: "", packagedRuntimeName: "" };
    });
  }, [apiOptions, ctx, setValidationForm]);

  return (
    <RegisterActivateDeployedAgentRuntimeStep
      tr={tr}
      selectedRuntime={validationForm.selectedRuntime}
      onRuntimeChange={(runtimeId) => {
        const isExternalAgent = runtimeId === "external_agent";
        const found = isExternalAgent ? null : apiOptions.find((o) => o && o.value === runtimeId);
        setValidationForm((prev) => ({
          ...prev,
          selectedRuntime: runtimeId || "",
          packagedRuntimeName: isExternalAgent
            ? "External Agent"
            : (found?.runtimeName ?? found?.label ?? ""),
        }));
        setValidationErrors((prev) => ({ ...prev, runtime: "" }));
      }}
      runtimeError={validationErrors.runtime}
      loadLoading={false}
      loadErrorMessage=""
      complianceLoaded={false}
      apiRuntimeOptions={apiOptions}
      apiRuntimeOptionsLoading={Boolean(ctx?.fetchRuntimesLoading)}
      apiRuntimeFetchError={ctx?.deployedRuntimesResolved?.fetchError ?? ""}
      apiRuntimeListEmpty={Boolean(ctx?.deployedRuntimesResolved?.listEmpty)}
      dropdownOnly
    />
  );
}

export function RegisterActivateTab({ baseRoute = "/reinv-engineering", user = "" }) {
  const { t: tr, i18n } = useTranslation();
  const { groups = [], email: userEmail, username: userUsername } = useSelector((state) => state.UserReducer || {});
  const validatorStatusMap = useSelector((state) => state.commonReducer?.validatorStatusMap || {});
  const imageGenerationStatusMap = useSelector((state) => state.commonReducer?.imageGenerationStatusMap || {});
  const usergroups = groups
  const navigate = useNavigate();
  const location = useLocation();
  const [fileInputKey, setFileInputKey] = useState(0);
  const clearDataProductManifest = useCallback(() => {
    setManifestFileName("");
    setManifestFileContent("");
    setManifestData(null);
    setManifestSchemaResult(null);
    setManifestErrors([]);
    setShowManifestErrors(false);

    if (manifestInputRef.current) {
      manifestInputRef.current.value = "";
    }

    setFileInputKey((prev) => prev + 1);
  }, []);
  const [showManifestErrors, setShowManifestErrors] = useState(false);
  const [selectedCatalogMap, setSelectedCatalogMap] = useState(() => {
    try {
      const raw = window?.sessionStorage?.getItem(REGISTER_ACTIVATE_CATALOG_SELECTION_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  });
  const [selectedMode, setSelectedMode] = useState(null);
  // Data Product shares the single /asset/dataproduct URL for both the department
  // selection and the Upload Data Product form. This flag toggles between them.
  const [isDataProductUploadReady, setIsDataProductUploadReady] = useState(false);
  const [activeFormTab, setActiveFormTab] = useState("technical");
  const [isCapabilityInputOpen, setIsCapabilityInputOpen] = useState(false);
  const [capabilityInput, setCapabilityInput] = useState("");
  const [manifestFileName, setManifestFileName] = useState("");
  const [manifestFileContent, setManifestFileContent] = useState("");
  const [manifestData, setManifestData] = useState(null);
  const [manifestErrors, setManifestErrors] = useState([]);
  const [manifestSchemaResult, setManifestSchemaResult] = useState(null);
  // Basic Info → A2A config upload (Deployed Agent only). Kept fully separate from the
  // Technical section's main manifest state above so uploads never overwrite each other.
  const [a2aConfigFileName, setA2aConfigFileName] = useState("");
  const [a2aConfigData, setA2aConfigData] = useState(null);
  const [a2aConfigErrors, setA2aConfigErrors] = useState([]);
  const [a2aConfigSchemaResult, setA2aConfigSchemaResult] = useState(null);
  const a2aConfigInputRef = useRef(null);
  const [mcpJsonSchemaResult, setMcpJsonSchemaResult] = useState(null);
  const [catalogDepartmentId, setCatalogDepartmentId] = useState("");
  const manifestInputRef = useRef(null);
  const [isFinalManifestOpen, setIsFinalManifestOpen] = useState(false);
  const [showManifestDownloadDialog, setShowManifestDownloadDialog] = useState(false);
  const [isSkillValidationGuideOpen, setIsSkillValidationGuideOpen] = useState(false);
  const [isValidationResponseOpen, setIsValidationResponseOpen] = useState(false);
  const [validationResponseData, setValidationResponseData] = useState({
    outcome: "",
    summary: "",
    riskLevel: "",
    findings: [],
  });
  const documentationInputRefs = useRef({});
  const [documentationUploadMap, setDocumentationUploadMap] = useState({});
  const [documentationUploadLoadingMap, setDocumentationUploadLoadingMap] = useState({});
  const [isSourceContributionSaved, setIsSourceContributionSaved] = useState(false);
  const [isDashboardValidateResume, setIsDashboardValidateResume] = useState(false);
  const [isDeployedUpdateFlow, setIsDeployedUpdateFlow] = useState(false);
  const [deployedUpdatePreviousVersion, setDeployedUpdatePreviousVersion] = useState("");
  const [deployedUpdatePreviousLastUpdated, setDeployedUpdatePreviousLastUpdated] = useState("");
  const [deployedUpdateType, setDeployedUpdateType] = useState("");
  const [deployedUpdateItem, setDeployedUpdateItem] = useState("");
  const [deployedUpdateAutoVersion, setDeployedUpdateAutoVersion] = useState("");
  const [isDeployedUpdateManifestHydrating, setIsDeployedUpdateManifestHydrating] = useState(false);
  const [isRuntimePackageMode, setIsRuntimePackageMode] = useState(false);
  const [runtimeEnvironment, setRuntimeEnvironment] = useState("");
  const [buildImageLoading, setBuildImageLoading] = useState(false);
  const [buildImageSuccess, setBuildImageSuccess] = useState(false);
  const [buildImageInProgress, setBuildImageInProgress] = useState(false);
  const [buildImageRequestStartedAt, setBuildImageRequestStartedAt] = useState(null);
  const [buildImageError, setBuildImageError] = useState("");
  const [buildImageResult, setBuildImageResult] = useState({ imageName: "" });
  const [deployValues, setDeployValues] = useState({
    configmapValues: "{}",
    dns: "",
    namespace: "",
    regcredName: "",
    invokePath: "",
    hasUi: "false",
    port: "",
  });
  const [testDeployLoading, setTestDeployLoading] = useState(false);
  const [testDeploySuccess, setTestDeploySuccess] = useState(false);
  const [testDeployRoute, setTestDeployRoute] = useState("");
  const [runtimeSaveSuccess, setRuntimeSaveSuccess] = useState(false);
  const [runtimeManifestPrefill, setRuntimeManifestPrefill] = useState({ runtimeName: "", runtimeType: "" });
  const [isRuntimeManifestReadOnly, setIsRuntimeManifestReadOnly] = useState(false);
  const [contributionId, setContributionId] = useState(null);
  const [pluginContributionId, setPluginContributionId] = useState(null);
  const [pluginId, setPluginId] = useState(null);
  const [agentId, setAgentId] = useState(null);
  const [savedSource, setSavedSource] = useState({ repoUrl: "", branch: "" });
  const [finalManifest, setFinalManifest] = useState("");
  const [skillValidationResult, setSkillValidationResult] = useState({
    status: "not_started",
    message: "",
    result: "",
    violations: [],
  });
  const [pluginValidationResult, setPluginValidationResult] = useState({
    statusCode: null,
    result: "",
    platform: "",
    platformCompatible: null,
    validationReport: "",
    manifest: "",
    components: [],
    warnings: [],
    failures: [],
    status: "",
    statusMessage: "",
    errorLines: [],
  });
  const [isPluginValidationLocked, setIsPluginValidationLocked] = useState(false);
  const [isPluginFinalManifestLoading, setIsPluginFinalManifestLoading] = useState(false);
  const [pluginFinalManifestFetchError, setPluginFinalManifestFetchError] = useState("");
  const [basicInfo, setBasicInfo] = useState(INITIAL_BASIC_INFO);
  const [roiValue, setRoiValue] = useState(INITIAL_ROI_VALUE);
  /** Deployed Agent only — Additional Info tab state */
  const [additionalInfo, setAdditionalInfo] = useState(DEPLOYED_AGENT_ADDITIONAL_INFO_INITIAL_STATE);
  /** Deployed Agent only — Catalog-Policy tab state */
  const [catalogPolicy, setCatalogPolicy] = useState(DEPLOYED_AGENT_CATALOG_POLICY_INITIAL_STATE);
  const [roiEstimates, setRoiEstimates] = useState({
    estimatedTimeSaved: 0,
    estimatedNetValue: 0,
    estimatedRoi: 0,
  });
  const [validationForm, setValidationForm] = useState(INITIAL_VALIDATION_FORM);
  const [tabErrorMessage, setTabErrorMessage] = useState("");
  const [basicErrors, setBasicErrors] = useState({});
  const [roiErrors, setRoiErrors] = useState({});
  const [validationErrors, setValidationErrors] = useState({});
  const contributeBasePath = `${baseRoute}/register`;
  const normalizedPath = location.pathname.replace(/\/+$/, "");
  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const validationRouteMatch = normalizedPath.match(/\/asset\/(agent|skill|plugin)\/catalog\/sourcecode\/validation:(.+)$/);
  const packageRouteMatch = normalizedPath.match(/\/asset\/(agent|skill|plugin)\/catalog\/sourcecode\/package:(.+)$/);
  const encodedResumeValidateStateFromPath = String(searchParams.get("resumeValidate") || "").trim();
  const encodedResumeDeployedUpdateStateFromPath = String(searchParams.get("resumeDeployedUpdate") || "").trim();
  const encryptedContributionIdFromPath = validationRouteMatch?.[2] ? decodeURIComponent(validationRouteMatch[2]) : "";
  const encryptedContributionIdFromPackagePath = packageRouteMatch?.[2] ? decodeURIComponent(packageRouteMatch[2]) : "";
  const routeAssetTypeFromSourceFlow = String(validationRouteMatch?.[1] || packageRouteMatch?.[1] || "").trim().toLowerCase();
  const currentStep = normalizedPath.endsWith("/asset/dataproduct")
    ? (isDataProductUploadReady ? 4 : 2)
    : validationRouteMatch
    ? 5
    : packageRouteMatch
      ? 4
      : normalizedPath.endsWith("/asset/agent/catalog/sourcecode") ||
        normalizedPath.endsWith("/asset/skill/catalog/sourcecode") ||
        normalizedPath.endsWith("/asset/plugin/catalog/sourcecode") ||
        normalizedPath.endsWith("/asset/agent/catalog/packagedagent") ||
        normalizedPath.endsWith("/asset/agent/catalog/deployed") ||
        normalizedPath.endsWith("/asset/skill/catalog/deployed") ||
        normalizedPath.endsWith("/asset/mcp/catalog/deployedmcp")
        ? 4
        : normalizedPath.endsWith("/asset/agent/catalog") || normalizedPath.endsWith("/asset/mcp/catalog") ||normalizedPath.endsWith("/asset/skill/catalog") || normalizedPath.endsWith("/asset/plugin/catalog")
          ? 3
          : normalizedPath.endsWith("/asset/agent") || normalizedPath.endsWith("/asset/mcp") || normalizedPath.endsWith("/asset/skill") || normalizedPath.endsWith("/asset/plugin")
            ? 2
            : 1;
  const selectedAssetType = useMemo(() => {
    if (routeAssetTypeFromSourceFlow === "skill") return "skill";
    if (routeAssetTypeFromSourceFlow === "agent") return "agent";
    if (routeAssetTypeFromSourceFlow === "plugin") return "plugin";
    if (normalizedPath.includes("/asset/mcp")) return "mcp";
    if (normalizedPath.includes("/asset/dataproduct") || normalizedPath.includes("/asset/product")) return "dataproduct";
    if (normalizedPath.includes("/asset/plugin")) return "plugin";
    if (normalizedPath.includes("/asset/skill")) return "skill";
    if (normalizedPath.includes("/asset/agent")) return "agent";
    return null;
  }, [normalizedPath, routeAssetTypeFromSourceFlow]);
  const sourceLikeAssetType = selectedAssetType === "skill" ? "skill" : selectedAssetType === "plugin" ? "plugin" : "agent";
  const isSkillSourceFlow = selectedAssetType === "skill" && selectedMode === "sourcecode";
  const isPluginSourceFlow = selectedAssetType === "plugin" && selectedMode === "sourcecode";
  const selectedSourceManifestTemplate = selectedAssetType === "dataproduct"
    ? dataproductManifestTemplate
    : selectedAssetType === "skill"
      ? skillManifestTemplate
      : selectedAssetType === "plugin"
        ? pluginManifestTemplate
      : manifestTemplate;

  // const selectedSourceManifestTemplate = selectedAssetType === "skill" ? skillManifestTemplate : manifestTemplate;
  const safeSavedSourceRepoUrl = useMemo(
    () => getSafeExternalHttpUrl(savedSource.repoUrl),
    [savedSource.repoUrl]
  );
  //Data Product flows tab order
  const isDataProductFlow = selectedAssetType === "dataproduct";
  const areJsonEqual = useCallback((left, right) => {
    try {
      return JSON.stringify(left ?? null) === JSON.stringify(right ?? null);
    } catch {
      return false;
    }
  }, []);
  const updateDataProductManifestSection = useCallback(
    (section, nextValue) => {
      if (!isDataProductFlow || !nextValue || typeof nextValue !== "object" || Array.isArray(nextValue)) {
        return;
      }
      setManifestData((prev) => {
        if (!prev || typeof prev !== "object" || Array.isArray(prev)) {
          return prev;
        }
        if (section === "basic") {
          const currentBasic = {
            name: String(prev?.name ?? ""),
            description: String(prev?.description ?? ""),
            dataProductType: String(prev?.dataProductType ?? prev?.data_product_type ?? ""),
            valueProposition: String(prev?.valueProposition ?? ""),
            refresh:
              prev?.refresh && typeof prev.refresh === "object" && !Array.isArray(prev.refresh)
                ? prev.refresh
                : { frequency: "", customFrequency: "" },
            version: String(prev?.version ?? ""),
            publisher: String(prev?.publisher ?? ""),
            license: String(prev?.license ?? ""),
            lastUpdated: String(prev?.lastUpdated ?? ""),
            domain: Array.isArray(prev?.domain) ? prev.domain : [],
            department: String(prev?.department ?? ""),
            classification:
              prev?.classification && typeof prev.classification === "object" && !Array.isArray(prev.classification)
                ? prev.classification
                : { industry: [], function: "", dataType: [], reinventionPartner: "" },
          };
          if (areJsonEqual(currentBasic, nextValue)) {
            return prev;
          }
          return {
            ...prev,
            ...nextValue,
            refresh: {
              ...(prev?.refresh && typeof prev.refresh === "object" && !Array.isArray(prev.refresh) ? prev.refresh : {}),
              ...(nextValue?.refresh && typeof nextValue.refresh === "object" && !Array.isArray(nextValue.refresh) ? nextValue.refresh : {}),
            },
            classification: {
              ...(prev?.classification && typeof prev.classification === "object" && !Array.isArray(prev.classification) ? prev.classification : {}),
              ...(nextValue?.classification && typeof nextValue.classification === "object" && !Array.isArray(nextValue.classification)
                ? nextValue.classification
                : {}),
            },
          };
        }
        const currentSection = prev?.[section];
        if (areJsonEqual(currentSection, nextValue)) {
          return prev;
        }
        return {
          ...prev,
          [section]: nextValue,
        };
      });
    },
    [areJsonEqual, isDataProductFlow]
  );
  const formTabOrder = useMemo(
    () => {
      if (isDataProductFlow)
        return ["technical", "basic", "schema", "lineage", "usecase", "governance", "audience"];
      if (isDeployedAgentMode(selectedMode)) return DEPLOYED_AGENT_FORM_TAB_ORDER;
      if (isRuntimePackageMode) return ["source", "runtime"];
      if (isSkillSourceFlow) return SKILL_FORM_TABS;
      if (isPluginSourceFlow) return PLUGIN_FORM_TABS;
      return FORM_TABS;
    },
    [isRuntimePackageMode, isSkillSourceFlow, isPluginSourceFlow, selectedMode, isDataProductFlow]
  );
  //Data Product flow:
  useEffect(() => {
    if (!formTabOrder.includes(activeFormTab)) {
      setActiveFormTab(formTabOrder[0] || "technical");
    }
  }, [formTabOrder, activeFormTab]);

  const [isValidating, setIsValidating] = useState(false);
  const [validationComplete, setValidationComplete] = useState(false);
  const activeTab = normalizedPath === `${contributeBasePath}/dashboard` ? 'dashboard' : 'contribute';
  const { toast } = useToast();
  const hasEncryptionConfig = Boolean(window?._env_?.MYWD_IV && window?._env_?.MYWD_KEY);
  const encodeContributionIdForUrl = (value) => {
    const raw = String(value || "");
    if (!raw) return "";
    if (hasEncryptionConfig) return encryptWithKeyIvAES(raw);
    try {
      return btoa(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    } catch {
      return raw;
    }
  };
  const decodeContributionIdFromUrl = (value) => {
    const raw = String(value || "");
    if (!raw) return "";
    if (hasEncryptionConfig) {
      const decrypted = decryptWithKeyIvAES(raw);
      if (decrypted) return decrypted;
    }
    try {
      const normalized = raw.replace(/-/g, "+").replace(/_/g, "/");
      const padLength = (4 - (normalized.length % 4)) % 4;
      const padded = normalized + "=".repeat(padLength);
      return atob(padded);
    } catch {
      return raw;
    }
  };
  const parsePackageRoutePayload = (value) => {
    const decoded = decodeContributionIdFromUrl(value);
    const payload = String(decoded || "").trim();
    if (!payload) return { contributionId: "", agentId: null };
    if (!payload.includes("::")) {
      return { contributionId: payload, agentId: null };
    }
    const [contributionRaw, agentRaw] = payload.split("::");
    const normalizedContributionId = String(contributionRaw || "").trim();
    const parsedAgentId = Number.parseInt(String(agentRaw || "").trim(), 10);
    return {
      contributionId: normalizedContributionId,
      agentId: Number.isFinite(parsedAgentId) ? parsedAgentId : null,
    };
  };
  const parseResumeValidatePayload = (value) => {
    if (!value) return null;
    const decoded = decodeContributionIdFromUrl(value);
    const payloadText = String(decoded || "").trim();
    if (!payloadText) return null;
    try {
      const parsed = JSON.parse(payloadText);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  };
  const parseSemverTriplet = (value) => {
    const text = String(value || "").trim();
    const match = text.match(/^(\d+)\.(\d+)\.(\d+)$/);
    if (!match) return null;
    const major = Number.parseInt(match[1], 10);
    const minor = Number.parseInt(match[2], 10);
    const patch = Number.parseInt(match[3], 10);
    if (!Number.isFinite(major) || !Number.isFinite(minor) || !Number.isFinite(patch)) return null;
    return [major, minor, patch];
  };
  const isSemverGreater = (nextVersion, previousVersion) => {
    const next = parseSemverTriplet(nextVersion);
    const prev = parseSemverTriplet(previousVersion);
    if (!next || !prev) return false;
    for (let i = 0; i < 3; i += 1) {
      if (next[i] > prev[i]) return true;
      if (next[i] < prev[i]) return false;
    }
    return false;
  };
  const pickHighestSemver = (versions) => {
    if (!Array.isArray(versions)) return "";
    return versions.reduce((best, candidate) => {
      const normalized = String(candidate || "").trim();
      if (!parseSemverTriplet(normalized)) return best;
      if (!best) return normalized;
      return isSemverGreater(normalized, best) ? normalized : best;
    }, "");
  };
  const extractManifestVersionHistoryEntries = (manifest) => {
    const rawHistory = manifest?.versionHistory;
    if (!Array.isArray(rawHistory)) return [];
    return rawHistory
      .map((entry) => {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) return null;
        const version = String(entry.version || "").trim();
        const lastUpdated = String(entry.lastUpdated || "").trim();
        if (!version || !lastUpdated) return null;
        return { version, lastUpdated };
      })
      .filter(Boolean);
  };
  const resolveLatestVersionFromManifest = (manifest, fallbackVersion = "") => {
    const currentVersion = String(manifest?.version || "").trim();
    const historyVersions = extractManifestVersionHistoryEntries(manifest).map((entry) => entry.version);
    const highest = pickHighestSemver([currentVersion, ...historyVersions, String(fallbackVersion || "").trim()]);
    return highest || currentVersion || String(fallbackVersion || "").trim();
  };
  const resolveLastUpdatedForVersion = (manifest, version) => {
    const normalizedVersion = String(version || "").trim();
    if (!normalizedVersion) return "";
    const historyEntries = extractManifestVersionHistoryEntries(manifest);
    for (let i = historyEntries.length - 1; i >= 0; i -= 1) {
      const entry = historyEntries[i];
      if (String(entry?.version || "").trim() === normalizedVersion) {
        return String(entry?.lastUpdated || "").trim();
      }
    }
    const currentVersion = String(manifest?.version || "").trim();
    if (currentVersion && currentVersion === normalizedVersion) {
      return String(manifest?.lastUpdated || "").trim();
    }
    return "";
  };
  const bumpSemverByUpdateType = (version, updateType) => {
    const parts = parseSemverTriplet(version);
    if (!parts) return "";
    const [major, minor, patch] = parts;
    if (updateType === "major") return `${major + 1}.0.0`;
    if (updateType === "minor") return `${major}.${minor + 1}.0`;
    if (updateType === "patch") return `${major}.${minor}.${patch + 1}`;
    return "";
  };
  const extractSourceLocationFromManifest = (manifest) => {
    const source = manifest?.source && typeof manifest.source === "object" ? manifest.source : {};
    const repoUrl = String(
      source?.repoUrl ??
      source?.repo_url ??
      manifest?.repoUrl ??
      manifest?.repo_url ??
      manifest?.scm?.repoUrl ??
      ""
    ).trim();
    const branch = String(
      source?.branch ??
      manifest?.branch ??
      manifest?.scm?.branch ??
      ""
    ).trim();
    return { repoUrl, branch };
  };
  const extractValidationPayloadFromManifest = (manifest, departmentOptions = []) => {
    const source = extractSourceLocationFromManifest(manifest);
    const domainsRaw = Array.isArray(manifest?.domain)
      ? manifest.domain
      : Array.isArray(manifest?.basic_info?.domain)
        ? manifest.basic_info.domain
        : [];
    const domains = domainsRaw
      .map((value) => String(value || "").replace(/\//g, " ").trim())
      .filter(Boolean);
    const deptName = String(manifest?.department || manifest?.basic_info?.department || "").replace(/\//g, " ").trim();
    const normalizedDept = deptName.toLowerCase();
    const departmentMatch = normalizedDept
      ? departmentOptions.find((department) => {
        const optionName = String(department?.departmentName || "").replace(/\//g, " ").trim().toLowerCase();
        return optionName === normalizedDept || optionName.includes(normalizedDept) || normalizedDept.includes(optionName);
      })
      : null;
    const departmentId = departmentMatch?.departmentId != null ? Number(departmentMatch.departmentId) : null;
    const validationsRoot =
      manifest?.validations && typeof manifest.validations === "object" && !Array.isArray(manifest.validations)
        ? manifest.validations
        : {};
    const checksRaw = Array.isArray(validationsRoot?.complianceChecks)
      ? validationsRoot.complianceChecks
      : [];
    const validators = [...new Set(
      checksRaw
        .map((check) => String(check?.name || check?.validationName || check?.complianceCheckName || "").trim())
        .filter(Boolean)
    )];
    return {
      repoUrl: source.repoUrl,
      branch: source.branch,
      domains,
      departmentId,
      validators,
    };
  };
  const resumeValidateState = useMemo(
    () => parseResumeValidatePayload(encodedResumeValidateStateFromPath),
    [encodedResumeValidateStateFromPath]
  );
  const resumeDeployedUpdateState = useMemo(
    () => parseResumeValidatePayload(encodedResumeDeployedUpdateStateFromPath),
    [encodedResumeDeployedUpdateStateFromPath]
  );
  const shouldFetchAssetTypes = normalizedPath === `${contributeBasePath}/asset`;
  const parsedCatalogDepartmentId = Number.parseInt(String(catalogDepartmentId || "").trim(), 10);
  const shouldFetchCatalogData =
    currentStep === 2 &&
    (selectedAssetType === "agent" || selectedAssetType === "mcp" ||selectedAssetType === "dataproduct"|| selectedAssetType === "skill" || selectedAssetType === "plugin") &&
    Number.isFinite(parsedCatalogDepartmentId) &&
    parsedCatalogDepartmentId > 0;
  const { data: assetTypeData, loading: assetTypesLoading, error: assetTypesError } = useQuery(fetchAssetTypesQuery, {
    fetchPolicy: "no-cache",
    skip: !shouldFetchAssetTypes,
  });
  const assetTypesResponse = assetTypeData?.fetchAssetTypes;
  const isAssetTypesStatusOk = String(assetTypesResponse?.statusCode ?? "") === "200";
  const isAssetTypesFetchError = Boolean(
    assetTypesError ||
    (assetTypeData && assetTypesResponse == null) ||
    (assetTypesResponse != null && !isAssetTypesStatusOk)
  );
  const fetchedAssetTypes = useMemo(() => {
    if (!isAssetTypesStatusOk) return [];
    const payload = assetTypesResponse?.data;
    if (Array.isArray(payload)) return payload;
    if (payload && typeof payload === "object") return Object.values(payload);
    return [];
  }, [assetTypesResponse, isAssetTypesStatusOk]);
  useEffect(() => {
    if (!shouldFetchAssetTypes || assetTypesLoading) return;
    if (assetTypesError) {
      toast({
        title: tr("ppl.registerActivate.assetTypeSelector.error", { defaultValue: "Unable to fetch asset types." }),
        description: String(assetTypesError?.message || "").trim() || undefined,
        variant: "destructive",
      });
      return;
    }
    if (!assetTypeData) return;
    if (assetTypesResponse == null) {
      toast({
        title: tr("ppl.registerActivate.assetTypeSelector.error", { defaultValue: "Unable to fetch asset types." }),
        variant: "destructive",
      });
      return;
    }
    if (!isAssetTypesStatusOk) {
      toast({
        title: tr("ppl.registerActivate.assetTypeSelector.error", { defaultValue: "Unable to fetch asset types." }),
        description: String(assetTypesResponse?.statusMessage || "").trim() || undefined,
        variant: "destructive",
      });
    }
  }, [
    shouldFetchAssetTypes,
    assetTypesLoading,
    assetTypesError,
    assetTypeData,
    assetTypesResponse,
    isAssetTypesStatusOk,
    toast,
    tr,
  ]);
  const { data: catalogDataResponse, loading: catalogDataLoading, error: catalogDataError } = useQuery(fetchDepartmentCatalogQuery, {
    fetchPolicy: "no-cache",
    skip: !shouldFetchCatalogData,
    variables: { departmentId: parsedCatalogDepartmentId },
  });
  const fetchedCatalogData = useMemo(() => {
    const payload = catalogDataResponse?.fetchDepartmentCatalog?.data;
    if (!payload) return [];
    if (Array.isArray(payload)) {
      return payload.flatMap((department) => (Array.isArray(department?.catalogs) ? department.catalogs : []));
    }
    if (Array.isArray(payload?.catalogs)) return payload.catalogs;
    return [];
  }, [catalogDataResponse]);
  const { data: domainsResponse } = useQuery(fetchDomainsQuery, {
    fetchPolicy: "no-cache",
    skip: !(currentStep === 4),
  });
  const { data: departmentsResponse } = useQuery(fetchDepartmentsQuery, {
    fetchPolicy: "no-cache",
    skip: !(currentStep === 2 || currentStep === 4),
    variables: { lang: i18n?.language || "en" },
  });
  const { data: runtimesResponse } = useQuery(fetchRuntimesQuery, {
    fetchPolicy: "no-cache",
    skip: !(currentStep === 4 && activeFormTab === "runtime" && selectedMode !== "deployed"),
    variables: { lang: i18n?.language || "en" },
  });
  const domainApiOptions = (domainsResponse?.fetchDomains?.data || []).filter((domain) => domain?.isActive !== false);
  const departmentApiOptions = useMemo(
    () =>
      (departmentsResponse?.fetchDepartments?.data || [])
        .map((department) => ({
          ...department,
          departmentId: department?.departmentId ?? department?.id ?? department?.deptId ?? department?.value,
          departmentName: department?.departmentName ?? department?.name ?? department?.label ?? "",
        }))
        .filter(
          (department) =>
            department?.isActive !== false &&
            String(department?.departmentId ?? "").trim() &&
            String(department?.departmentName ?? "").trim()
        ),
    [departmentsResponse]
  );
  const runtimeApiOptions = useMemo(
    () =>
      (runtimesResponse?.fetchRuntimes?.data || []).filter(
        (runtime) => runtime?.isActive !== false
      ),
    [runtimesResponse]
  );
  const selectedRuntimeOption = useMemo(
    () =>
      runtimeApiOptions.find(
        (runtime) => String(runtime?.runtimeId ?? runtime?.runtimeName ?? "") === String(runtimeEnvironment)
      ) || null,
    [runtimeApiOptions, runtimeEnvironment]
  );
  const appUrlDnsValue = useMemo(
    () => resolveDnsFromAppUrl(process.env.APP_URL),
    []
  );
  const isCommonRuntimeSelected = useMemo(() => {
    if (!selectedRuntimeOption) return false;
    const runtimeTypeNormalized = String(selectedRuntimeOption?.runtimeType || "").trim().toLowerCase();
    return runtimeTypeNormalized === "common";
  }, [selectedRuntimeOption]);
  const isAutoDnsRuntime = useMemo(() => {
    if (!selectedRuntimeOption) return false;
    const runtimeTypeNormalized = String(selectedRuntimeOption?.runtimeType || "").trim().toLowerCase();
    const runtimeServiceNormalized = String(selectedRuntimeOption?.runtimeService || "").trim().toLowerCase();
    return runtimeTypeNormalized === "common" && runtimeServiceNormalized === "internal";
  }, [selectedRuntimeOption]);
  const isDeployHasUiEnabled = useMemo(
    () => String(deployValues?.hasUi || "false").trim().toLowerCase() === "true",
    [deployValues?.hasUi]
  );
  useEffect(() => {
    if (!isDeployHasUiEnabled) {
      setDeployValues((prev) => (String(prev?.dns || "").trim() ? { ...prev, dns: "" } : prev));
      return;
    }
    if (!isAutoDnsRuntime || !appUrlDnsValue) return;
    setDeployValues((prev) => ({
      ...prev,
      dns: appUrlDnsValue,
    }));
  }, [appUrlDnsValue, isAutoDnsRuntime, isDeployHasUiEnabled]);
  useEffect(() => {
    if (!selectedRuntimeOption) return;
    const selectedNamespace = String(selectedRuntimeOption?.namespace || "").trim();
    const selectedRegcredName = extractRuntimeImageSecret(selectedRuntimeOption);
    if (!selectedNamespace && !selectedRegcredName) return;
    setDeployValues((prev) => ({
      ...prev,
      namespace: selectedNamespace || prev.namespace,
      regcredName: selectedRegcredName || prev.regcredName,
    }));
  }, [selectedRuntimeOption]);
  const liveImageGenerationEvent = useMemo(() => {
    const contributionKey = String(contributionId || "").trim();
    const agentKey = String(agentId || "").trim();
    if (contributionKey && imageGenerationStatusMap?.byContribution?.[contributionKey]) {
      return imageGenerationStatusMap.byContribution[contributionKey];
    }
    if (agentKey && imageGenerationStatusMap?.byAgent?.[agentKey]) {
      return imageGenerationStatusMap.byAgent[agentKey];
    }
    return imageGenerationStatusMap?.latest || null;
  }, [imageGenerationStatusMap, contributionId, agentId]);
  const liveImageGenerationStatus = String(liveImageGenerationEvent?.status || "").trim().toLowerCase();
  const effectiveBuildStatus = useMemo(() => {
    if (buildImageInProgress) return "in-progress";
    if (buildImageSuccess) return "succeeded";
    if (buildImageError) return "failed";
    return "";
  }, [buildImageInProgress, buildImageSuccess, buildImageError]);
  const departmentOptions = useMemo(() => {
    const blockedGroups = new Set(["defaultproject", "cloveui-group"]);
    const fromGroups = (Array.isArray(usergroups) ? usergroups : [])
      .map((group) => {
        if (typeof group === "string") return group;
        if (group && typeof group === "object") return group.groupName || group.name || group.value || "";
        return "";
      })
      .filter((group) => {
        const normalized = String(group || "").replace(/^\/+/, "").trim().toLowerCase();
        if (!normalized) return false;
        return !blockedGroups.has(normalized);
      });
    return fromGroups;
  }, [usergroups]);
  const catalogDepartmentApiOptions = useMemo(() => {
    if (!Array.isArray(departmentApiOptions) || departmentApiOptions.length === 0) return [];
    if (!Array.isArray(departmentOptions) || departmentOptions.length === 0) return departmentApiOptions;
    const normalize = (value) => String(value || "").replace(/\//g, " ").trim().toLowerCase();
    const groupValues = departmentOptions.map(normalize).filter(Boolean);
    const filtered = departmentApiOptions.filter((department) => {
      const departmentName = normalize(department?.departmentName);
      return groupValues.some(
        (groupName) =>
          departmentName === groupName ||
          departmentName.includes(groupName) ||
          groupName.includes(departmentName)
      );
    });
    return filtered.length > 0 ? filtered : departmentApiOptions;
  }, [departmentApiOptions, departmentOptions]);
  const selectedDomainNames = useMemo(
    () => basicInfo.domains
      .map((domainId) => domainApiOptions.find((option) => String(option.domainId) === String(domainId))?.domainName)
      .filter(Boolean),
    [basicInfo.domains, domainApiOptions]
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

  const [fetchComplianceChecks, { data: checksResponse }] = useLazyQuery(fetchActiveValidationsQuery, {
    fetchPolicy: "no-cache",
  });
  const [fetchRuntimeManifestContent] = useLazyQuery(fetchDataHubFileContent, {
    fetchPolicy: "no-cache",
  });
  const [fetchContributionManifestContent] = useLazyQuery(fetchDataHubFileContent, {
    fetchPolicy: "no-cache",
  });
  const complianceChecks = checksResponse?.fetchActiveValidations?.data || [];
  // Compliance API is not used for the Deployed Agent flow; selectedRuntime is "" so the hook never fires.
  useDeployedAgentRuntimeCompliance({
    tr,
    toast,
    fetchComplianceChecks,
    selectedDepartmentApiId,
    selectedRuntime: "",
    setValidationErrors,
  });
  const normalizedContributionId = String(contributionId || "").trim();
  const shouldFetchValidatorStatus =
    currentStep === 5 &&
    selectedAssetType === "agent" &&
    selectedMode === "sourcecode" &&
    !!normalizedContributionId;
  const { data: validatorStatusResponse, error: validatorStatusError, loading: validatorStatusLoading, refetch: refetchValidatorStatus } = useQuery(fetchValidatorStatusQuery, {
    variables: { contributionId: normalizedContributionId },
    fetchPolicy: "no-cache",
    notifyOnNetworkStatusChange: true,
    skip: !shouldFetchValidatorStatus,
  });
  const [runSaveContribution, { loading: saveLoading }] = useMutation(saveContribution);
  const [runSaveSkillContribution, { loading: saveSkillLoading }] = useMutation(saveSkillContribution);
  const [runSavePluginContribution, { loading: savePluginLoading }] = useMutation(savePluginContribution);
  const [runValidateContribution, { loading: validateLoading }] = useMutation(validateContribution);
  const [runValidateSkillContribution, { loading: validateSkillLoading }] = useMutation(validateSkillContribution);
  const [runValidatePluginContribution, { loading: validatePluginLoading }] = useMutation(validatePluginContribution);
  const [runReviewContribution, { loading: reviewLoading }] = useMutation(reviewContribution);
  const [runReviewSkillContribution, { loading: reviewSkillLoading }] = useMutation(reviewSkillContribution);
  const [runReviewPluginContribution, { loading: reviewPluginLoading }] = useMutation(reviewPluginContribution);
  const [runValidateDataProductManifest, { loading: validateDataProductManifestLoading }] = useLazyQuery(
    VALIDATE_DATA_SKILL_MANIFEST,
    {
      fetchPolicy: "no-cache",
    }
  );
  const [runUploadCatalogPolicies] = useMutation(uploadCatalogPolicies);
  const [runUploadPluginWiki] = useMutation(uploadPluginWiki);
  const [runImageGenContribution] = useMutation(imageGenContribution);
  const [runDeploySourceCodeContribution] = useMutation(deploySourceCodeContribution);
  const [runSaveCustomRuntimeContribution, { loading: saveCustomRuntimeLoading }] = useMutation(saveCustomRuntimeContribution);
  const [saveDataProductContribution, { loading: saveDataProductContributionLoading }] =
    useMutation(SAVE_DATA_PRODUCT_CONTRIBUTION);
  const [addDataProductManifestToObjectStore, { loading: addDataProductManifestToObjectStoreLoading }] =
    useMutation(ADD_DATA_PRODUCT_MANIFEST_TO_OBJECT_STORE);
  // Full-page loader shows while any Data Product contribution API is running.
  const isDataProductApiLoading =
    validateDataProductManifestLoading ||
    saveDataProductContributionLoading ||
    addDataProductManifestToObjectStoreLoading;
  const validateBasicTabRef = useRef(() => false);
  const validateRoiTabRef = useRef(() => false);
  const validateValidationTabRef = useRef(() => false);
  const dataProductBasicValidationRef = useRef({ isValid: false });
  const dataProductBasicFormRef = useRef(null);
  const audienceValidationRef = useRef(null);
  const governanceValidationRef = useRef(null);
  const useCaseRef = useRef(null);
  const deployedAgentApiRef = useRef(null);
  const deployedMainManifestRef = useRef(null);
  const hydratedRuntimeManifestContributionIdsRef = useRef(new Set());
  const hydratingRuntimeManifestContributionIdsRef = useRef(new Set());
  const hydratedRuntimeDeployStateContributionIdsRef = useRef(new Set());
  const appliedResumeValidateStateRef = useRef(new Set());
  const appliedDeployedUpdateStateRef = useRef(new Set());
  const hydratedCatalogPolicyManifestContributionIdsRef = useRef(new Set());
  const hydratingCatalogPolicyManifestContributionIdsRef = useRef(new Set());
  const [isDataProductValidated, setIsDataProductValidated] = useState(false);
  const [isDataProductSaveDialogOpen, setIsDataProductSaveDialogOpen] = useState(false);
  const [dataProductSaveDialog, setDataProductSaveDialog] = useState({
    title: "",
    message: "",
    isError: false,
  });
  const handleCloseDataProductValidationResponse = () => {
    setIsValidationResponseOpen(false);
    setIsDataProductValidated(true); // button becomes Submit only after closing popup
  };
  const getDeployedAgentContext = useCallback(
    () => {
      const currentHasEndpoints = hasDeployedManifestValidationEndpoints(manifestData);
      const storedHasEndpoints = hasDeployedManifestValidationEndpoints(deployedMainManifestRef.current);
      let fallbackManifestFromFile = null;
      if (
        isDeployedAgentMode(selectedMode) &&
        !currentHasEndpoints &&
        !storedHasEndpoints &&
        String(manifestFileContent || "").trim()
      ) {
        const parsedFallback = parseManifestJsonForAgentMode(manifestFileContent, selectedMode, tr);
        if (parsedFallback?.ok && hasDeployedManifestValidationEndpoints(parsedFallback.parsed)) {
          fallbackManifestFromFile = parsedFallback.parsed;
          deployedMainManifestRef.current = parsedFallback.parsed;
        }
      }
      const useStoredMainManifestForA2a =
        isDeployedAgentMode(selectedMode) &&
        isDeployedAgentA2aProtocol(basicInfo) &&
        !currentHasEndpoints &&
        (storedHasEndpoints || hasDeployedManifestValidationEndpoints(fallbackManifestFromFile));
      const useStoredMainManifestForMcp =
        isDeployedAgentMode(selectedMode) &&
        !isDeployedAgentA2aProtocol(basicInfo) &&
        !currentHasEndpoints &&
        (storedHasEndpoints || hasDeployedManifestValidationEndpoints(fallbackManifestFromFile));
      const resolvedMainManifest =
        useStoredMainManifestForA2a || useStoredMainManifestForMcp
          ? (deployedMainManifestRef.current || fallbackManifestFromFile || manifestData)
          : manifestData;

      const { catalogIds, catalogDataIds, catalogCategories } = resolveCatalogFromSelectedMap();
      const catalogId = Array.isArray(catalogIds) ? catalogIds : [];
      const catalogDataId = Array.isArray(catalogDataIds) ? catalogDataIds : [];

      // Resolve department display name from Catalog Destination dropdown (same rules as basicInfoDepartmentName).
      const selectedDepartmentId = String(basicInfo?.departmentId || "").trim();
      let resolvedDepartmentName = "";
      if (selectedDepartmentId) {
        const matchedById = (departmentApiOptions || []).find(
          (department) => String(department?.departmentId ?? "").trim() === selectedDepartmentId
        );
        if (matchedById) {
          resolvedDepartmentName = String(matchedById.departmentName || "").replace(/\//g, " ").trim();
        } else {
          const matchedByName = (departmentApiOptions || []).find((department) => {
            const optionName = String(department?.departmentName || "").replace(/\//g, " ").trim().toLowerCase();
            const selectedName = selectedDepartmentId.replace(/\//g, " ").trim().toLowerCase();
            return optionName === selectedName || optionName.includes(selectedName) || selectedName.includes(optionName);
          });
          resolvedDepartmentName = matchedByName
            ? String(matchedByName.departmentName || "").replace(/\//g, " ").trim()
            : selectedDepartmentId;
        }
      }

      return {
        selectedMode,
        manifestData: resolvedMainManifest,
        uploadedManifestData: manifestData,
        a2aConfigData,
        manifestFileContent,
        basicInfo,
        roiValue,
        additionalInfo,
        catalogPolicy,
        validationForm,
        selectedDepartmentApiId,
        departmentName: resolvedDepartmentName,
        catalogCategories: Array.isArray(catalogCategories) ? catalogCategories : [],
        contributionId,
        agentId,
        roiEstimates,
        userEmail,
        userUsername,
        user,
        setActiveFormTab,
        catalogId,
        catalogDataId,
        isDeployedUpdateFlow,
        deployedUpdatePreviousVersion,
        deployedUpdatePreviousLastUpdated,
        deployedUpdateType,
        deployedUpdateItem,
        deployedUpdateAutoVersion,
        isDeployedUpdateManifestHydrating,
      };
    },
    [
      selectedMode,
      manifestData,
      a2aConfigData,
      manifestFileContent,
      basicInfo,
      roiValue,
      additionalInfo,
      catalogPolicy,
      validationForm,
      selectedDepartmentApiId,
      departmentApiOptions,
      contributionId,
      agentId,
      roiEstimates,
      userEmail,
      userUsername,
      user,
      setActiveFormTab,
      tr,
      selectedCatalogMap,
      fetchedCatalogData,
      isDeployedUpdateFlow,
      deployedUpdatePreviousVersion,
      deployedUpdatePreviousLastUpdated,
      deployedUpdateType,
      deployedUpdateItem,
      deployedUpdateAutoVersion,
      isDeployedUpdateManifestHydrating,
    ]
  );

  const canAccessDashboard = true; // Engineering persona
  const resetContributionFlowState = () => {
    try {
      window?.sessionStorage?.removeItem(REGISTER_ACTIVATE_CATALOG_SELECTION_KEY);
    } catch {
      // no-op
    }
    setSelectedCatalogMap({});
    setSelectedMode(null);
    setIsDataProductUploadReady(false);
    setActiveFormTab("technical");
    setIsCapabilityInputOpen(false);
    setCapabilityInput("");
    setManifestFileName("");
    setManifestFileContent("");
    setManifestData(null);
    deployedMainManifestRef.current = null;
    setA2aConfigFileName("");
    setA2aConfigData(null);
    setA2aConfigErrors([]);
    setA2aConfigSchemaResult(null);
    if (a2aConfigInputRef.current) {
      a2aConfigInputRef.current.value = "";
    }
    appliedResumeValidateStateRef.current.clear();
    appliedDeployedUpdateStateRef.current.clear();
    hydratedCatalogPolicyManifestContributionIdsRef.current.clear();
    hydratingCatalogPolicyManifestContributionIdsRef.current.clear();
    setManifestErrors([]);
    setCatalogDepartmentId("");
    if (manifestInputRef.current) {
      manifestInputRef.current.value = "";
    }
    documentationInputRefs.current = {};
    setDocumentationUploadMap({});
    setDocumentationUploadLoadingMap({});
    setIsSourceContributionSaved(false);
    setIsDashboardValidateResume(false);
    setIsDeployedUpdateFlow(false);
    setIsDeployedUpdateManifestHydrating(false);
    setDeployedUpdatePreviousVersion("");
    setDeployedUpdatePreviousLastUpdated("");
    setDeployedUpdateType("");
    setDeployedUpdateItem("");
    setDeployedUpdateAutoVersion("");
    setIsRuntimePackageMode(false);
    setRuntimeEnvironment("");
    setBuildImageLoading(false);
    setBuildImageSuccess(false);
    setBuildImageInProgress(false);
    setBuildImageRequestStartedAt(null);
    setBuildImageError("");
    setBuildImageResult({ imageName: "" });
    setDeployValues({
      configmapValues: "{}",
      dns: "",
      namespace: "",
      regcredName: "",
      invokePath: "",
      hasUi: "false",
      port: "",
    });
    setTestDeployLoading(false);
    setTestDeploySuccess(false);
    setTestDeployRoute("");
    setRuntimeSaveSuccess(false);
    setIsRuntimeManifestReadOnly(false);
    setContributionId(null);
    setPluginContributionId(null);
    setPluginId(null);
    setAgentId(null);
    hydratedRuntimeManifestContributionIdsRef.current.clear();
    hydratingRuntimeManifestContributionIdsRef.current.clear();
    hydratedRuntimeDeployStateContributionIdsRef.current.clear();
    writeRuntimeDeployStateByContribution({});
    setSavedSource({ repoUrl: "", branch: "" });
    setFinalManifest("");
    setSkillValidationResult({ status: "not_started", message: "", result: "", violations: [] });
    setPluginValidationResult({
      statusCode: null,
      result: "",
      platform: "",
      platformCompatible: null,
      validationReport: "",
      manifest: "",
      components: [],
      warnings: [],
      failures: [],
      status: "",
      statusMessage: "",
      errorLines: [],
    });
    setIsPluginValidationLocked(false);
    setIsPluginFinalManifestLoading(false);
    setPluginFinalManifestFetchError("");
    setBasicInfo(INITIAL_BASIC_INFO);
    setRoiValue(INITIAL_ROI_VALUE);
    setAdditionalInfo(DEPLOYED_AGENT_ADDITIONAL_INFO_INITIAL_STATE);
    setCatalogPolicy(DEPLOYED_AGENT_CATALOG_POLICY_INITIAL_STATE);
    setValidationForm(INITIAL_VALIDATION_FORM);
    setTabErrorMessage("");
    setBasicErrors({});
    setRoiErrors({});
    setValidationErrors({});
    setIsValidating(false);
    setValidationComplete(false);
    setIsFinalManifestOpen(false);
    deployedAgentApiRef.current?.resetDeployedAgentGraphqlState?.();
  };
  useEffect(() => {
    if (selectedAssetType !== "agent" && selectedAssetType !== "mcp" && selectedAssetType !== "skill" && selectedAssetType !== "plugin") return;
    try {
      const raw = window?.sessionStorage?.getItem(REGISTER_ACTIVATE_CATALOG_SELECTION_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const byAsset = parsed?.[REGISTER_ACTIVATE_CATALOG_SELECTION_BY_ASSET_KEY];
      const byAssetDepartment = parsed?.[REGISTER_ACTIVATE_CATALOG_DEPARTMENT_BY_ASSET_KEY];
      if (!byAsset || typeof byAsset !== "object") {
        setSelectedCatalogMap({});
      } else {
        const nextMap = byAsset?.[selectedAssetType];
        if (!nextMap || typeof nextMap !== "object" || Array.isArray(nextMap)) {
          setSelectedCatalogMap({});
        } else {
          setSelectedCatalogMap(nextMap);
        }
      }
      if (!byAssetDepartment || typeof byAssetDepartment !== "object") {
        setCatalogDepartmentId("");
      } else {
        const nextDepartmentId = String(byAssetDepartment?.[selectedAssetType] || "").trim();
        setCatalogDepartmentId(nextDepartmentId);
      }
    } catch {
      // no-op
    }
  }, [selectedAssetType]);
  useEffect(() => {
    try {
      const raw = window?.sessionStorage?.getItem(REGISTER_ACTIVATE_CATALOG_SELECTION_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      const byAsset = parsed?.[REGISTER_ACTIVATE_CATALOG_SELECTION_BY_ASSET_KEY];
      const byAssetDepartment = parsed?.[REGISTER_ACTIVATE_CATALOG_DEPARTMENT_BY_ASSET_KEY];
      const safeByAsset = byAsset && typeof byAsset === "object" && !Array.isArray(byAsset) ? byAsset : {};
      const safeByAssetDepartment = byAssetDepartment && typeof byAssetDepartment === "object" && !Array.isArray(byAssetDepartment)
        ? byAssetDepartment
        : {};
      if (selectedAssetType === "agent" || selectedAssetType === "mcp" || selectedAssetType === "dataproduct" || selectedAssetType === "skill" || selectedAssetType === "plugin") {
        safeByAsset[selectedAssetType] = selectedCatalogMap || {};
        safeByAssetDepartment[selectedAssetType] = String(catalogDepartmentId || "").trim();
        window?.sessionStorage?.setItem(
          REGISTER_ACTIVATE_CATALOG_SELECTION_KEY,
          JSON.stringify({
            ...parsed,
            [REGISTER_ACTIVATE_CATALOG_SELECTION_BY_ASSET_KEY]: safeByAsset,
            [REGISTER_ACTIVATE_CATALOG_DEPARTMENT_BY_ASSET_KEY]: safeByAssetDepartment,
          })
        );
      } else {
        window?.sessionStorage?.setItem(
          REGISTER_ACTIVATE_CATALOG_SELECTION_KEY,
          JSON.stringify(selectedCatalogMap || {})
        );
      }
    } catch {
      // no-op
    }
  }, [catalogDepartmentId, selectedCatalogMap, selectedAssetType]);
  const agentContributionModes = useMemo(
    () => agentContributionModeMeta.map((mode) => ({
      ...mode,
      title: tr(mode.titleKey, { defaultValue: mode.defaultTitle }),
      description: tr(mode.descKey, { defaultValue: mode.defaultDesc }),
    })),
    [tr]
  );
  const skillContributionModes = useMemo(
    () =>
      agentContributionModes.map((mode) => {
        if (mode.id === "sourcecode") {
          return {
            ...mode,
            title: tr("ppl.registerActivate.skillModes.sourcecode.title", { defaultValue: "Source Code" }),
            description: tr("ppl.registerActivate.skillModes.sourcecode.description", {
              defaultValue: "Upload Skill source code for platform-managed build and deployment",
            }),
            enabled: true,
          };
        }
        if (mode.id === "packagedagent") {
          return {
            ...mode,
            title: tr("ppl.registerActivate.skillModes.packaged.title", { defaultValue: "Packaged Skill" }),
            description: tr("ppl.registerActivate.skillModes.packaged.description", {
              defaultValue: "Upload packaged Skill artifact for registration",
            }),
            enabled: false,
          };
        }
        if (mode.id === "deployed") {
          return {
            ...mode,
            title: tr("ppl.registerActivate.skillModes.deployed.title", { defaultValue: "Deployed Skill" }),
            description: tr("ppl.registerActivate.skillModes.deployed.description", {
              defaultValue: "Register an existing deployed Skill with endpoint validation",
            }),
            enabled: true,
          };
        }
        return {
          ...mode,
          enabled: false,
        };
      }),
    [agentContributionModes, tr]
  );

  const mcpContributionModes = useMemo(
    () => mcpContributionModeMeta.map((mode) => ({
      ...mode,
      title: tr(mode.titleKey, { defaultValue: mode.defaultTitle }),
      description: tr(mode.descKey, { defaultValue: mode.defaultDesc }),
    })),
    [tr]
  );
  const pluginContributionModes = useMemo(
    () => pluginContributionModeMeta.map((mode) => ({
      ...mode,
      title: tr(mode.titleKey, { defaultValue: mode.defaultTitle }),
      description: tr(mode.descKey, { defaultValue: mode.defaultDesc }),
    })),
    [tr]
  );

  useEffect(() => {
    if (normalizedPath === `${baseRoute}` || normalizedPath === `${contributeBasePath}`) {
      resetContributionFlowState();
      navigate(`${contributeBasePath}/asset`, { replace: true });
    }
  }, [baseRoute, contributeBasePath, navigate, normalizedPath]);

  useEffect(() => {
    if (normalizedPath === `${contributeBasePath}/asset`) {
      resetContributionFlowState();
    }
  }, [contributeBasePath, normalizedPath]);

  useEffect(() => {
    if (normalizedPath.includes("/sourcecode/validation:") || normalizedPath.includes("/sourcecode/package:") || normalizedPath.endsWith("/sourcecode")) {
      setSelectedMode("sourcecode");
    }
    else if (normalizedPath.endsWith("/packagedagent")) setSelectedMode("packagedagent");
    else if (normalizedPath.endsWith("/deployed")) setSelectedMode("deployed");
    else if (normalizedPath.endsWith("/deployedmcp")) setSelectedMode("deployedmcp");
  }, [normalizedPath]);

  // Data Product contributes directly under /asset/dataproduct with no inner catalog
  // or mode sub-route. Redirect any stale/direct navigation to those old paths back
  // to the canonical Data Product route.
  useEffect(() => {
    if (normalizedPath.includes("/asset/dataproduct/")) {
      navigate(`${contributeBasePath}/asset/dataproduct`, { replace: true });
    }
  }, [normalizedPath, contributeBasePath, navigate]);

  useEffect(() => {
    if (!encryptedContributionIdFromPath) return;
    const decryptedContributionId = decodeContributionIdFromUrl(encryptedContributionIdFromPath);
    if (decryptedContributionId) {
      setIsDashboardValidateResume(false);
      setContributionId(String(decryptedContributionId).trim());
      setValidationComplete(true);
      setIsRuntimePackageMode(false);
      setSelectedMode("sourcecode");
    }
  }, [encryptedContributionIdFromPath, hasEncryptionConfig]);

  useEffect(() => {
    if (!encryptedContributionIdFromPackagePath) return;
    const { contributionId: decodedContributionId, agentId: decodedAgentId } = parsePackageRoutePayload(encryptedContributionIdFromPackagePath);
    if (!decodedContributionId) return;
    setContributionId(String(decodedContributionId).trim());
    if (Number.isFinite(decodedAgentId)) {
      setAgentId(decodedAgentId);
    }
    setValidationComplete(false);
    setSelectedMode("sourcecode");
    setIsSourceContributionSaved(true);
    setIsDashboardValidateResume(false);
    setIsRuntimePackageMode(true);
    setActiveFormTab("runtime");
  }, [encryptedContributionIdFromPackagePath, hasEncryptionConfig]);
  useEffect(() => {
    if (!resumeValidateState || typeof resumeValidateState !== "object") return;
    const resumeContributionId = String(resumeValidateState?.contributionId || "").trim();
    if (!resumeContributionId) return;
    if (appliedResumeValidateStateRef.current.has(resumeContributionId)) return;
    const resumeAgentIdRaw = Number.parseInt(String(resumeValidateState?.agentId || ""), 10);
    const resumeAssetType = String(resumeValidateState?.assetType || "").trim().toLowerCase();
    const resumeTab = String(resumeValidateState?.resumeTab || "").trim().toLowerCase();
    setSelectedMode("sourcecode");
    setIsRuntimePackageMode(false);
    setValidationComplete(false);
    setIsSourceContributionSaved(true);
    setIsDashboardValidateResume(true);
    setFinalManifest("");
    setContributionId(resumeContributionId);
    if (Number.isFinite(resumeAgentIdRaw) && resumeAgentIdRaw > 0) {
      setAgentId(resumeAgentIdRaw);
    }
    setSavedSource((prev) => ({
      repoUrl: String(resumeValidateState?.repoUrl || "").trim() || prev.repoUrl,
      branch: String(resumeValidateState?.branch || "").trim() || prev.branch,
    }));
    setBasicInfo((prev) => ({
      ...prev,
      name: String(resumeValidateState?.agentName || "").trim() || prev.name,
      departmentId: String(resumeValidateState?.department || "").trim() || prev.departmentId,
    }));
    setActiveFormTab(
      resumeAssetType === "skill" || resumeTab === "source"
        ? "source"
        : "catalog-policy"
    );
    appliedResumeValidateStateRef.current.add(resumeContributionId);
  }, [resumeValidateState]);
  useEffect(() => {
    const isOnDeployedRoute = normalizedPath.endsWith("/deployed");
    if (!isOnDeployedRoute) {
      setIsDeployedUpdateFlow(false);
      setIsDeployedUpdateManifestHydrating(false);
      setDeployedUpdatePreviousVersion("");
      setDeployedUpdatePreviousLastUpdated("");
      setDeployedUpdateType("");
      setDeployedUpdateItem("");
      setDeployedUpdateAutoVersion("");
      appliedDeployedUpdateStateRef.current.clear();
      return;
    }
    if (!resumeDeployedUpdateState || typeof resumeDeployedUpdateState !== "object") {
      setIsDeployedUpdateFlow(false);
      return;
    }
    const resumeContributionId = String(resumeDeployedUpdateState?.contributionId || "").trim();
    if (!resumeContributionId) return;
    const resumeToken = String(resumeDeployedUpdateState?.resumeToken || "").trim();
    const resumeUpdateType = String(resumeDeployedUpdateState?.updateType || "").trim().toLowerCase();
    const appliedUpdateStateKey = [
      resumeContributionId,
      resumeToken,
      resumeUpdateType,
    ].filter(Boolean).join("::");
    if (selectedMode !== "deployed") {
      setSelectedMode("deployed");
      return;
    }
    if (appliedUpdateStateKey && appliedDeployedUpdateStateRef.current.has(appliedUpdateStateKey)) return;

    const resumeFlow = String(resumeDeployedUpdateState?.flow || "").trim().toLowerCase();
    if (resumeFlow && resumeFlow !== "deployed_update") return;

    const resumeAgentIdRaw = Number.parseInt(String(resumeDeployedUpdateState?.agentId || ""), 10);
    const lockNameRequested = resumeDeployedUpdateState?.lockName !== false;
    const resumePreviousVersion = String(
      resumeDeployedUpdateState?.previousVersion ??
      resumeDeployedUpdateState?.version ??
      ""
    ).trim();
    const resumeUpdateItem = String(resumeDeployedUpdateState?.updateItem || "").trim();
    const resumeAutoVersionRaw = String(resumeDeployedUpdateState?.nextVersion || "").trim();
    const resumeAutoVersion = resumeAutoVersionRaw || bumpSemverByUpdateType(resumePreviousVersion, resumeUpdateType);
    const resumeProtocolRaw = String(
      resumeDeployedUpdateState?.protocol ??
      resumeDeployedUpdateState?.communicationProtocol ??
      ""
    ).trim().toLowerCase();
    const resumeProtocol =
      resumeProtocolRaw === "a2a" || resumeProtocolRaw === "mcp"
        ? resumeProtocolRaw
        : "";

    if (appliedUpdateStateKey) {
      appliedDeployedUpdateStateRef.current.add(appliedUpdateStateKey);
    }
    setSelectedMode("deployed");
    setIsRuntimePackageMode(false);
    setValidationComplete(false);
    setIsSourceContributionSaved(false);
    setIsDashboardValidateResume(false);
    setIsDeployedUpdateFlow(lockNameRequested);
    setDeployedUpdatePreviousVersion(resumePreviousVersion);
    setDeployedUpdatePreviousLastUpdated("");
    setDeployedUpdateType(resumeUpdateType);
    setDeployedUpdateItem(resumeUpdateItem);
    setDeployedUpdateAutoVersion(resumeAutoVersion);
    setContributionId(resumeContributionId);
    if (Number.isFinite(resumeAgentIdRaw) && resumeAgentIdRaw > 0) {
      setAgentId(resumeAgentIdRaw);
    }
    setActiveFormTab("basic");
    setBasicInfo((prev) => ({
      ...prev,
      name: String(resumeDeployedUpdateState?.agentName || "").trim() || prev.name,
      departmentId: String(resumeDeployedUpdateState?.department || "").trim() || prev.departmentId,
      version: resumeAutoVersion || resumePreviousVersion || prev.version,
      communicationProtocol: resumeProtocol || prev.communicationProtocol,
    }));

    let isMounted = true;
    setIsDeployedUpdateManifestHydrating(true);
    (async () => {
      const filePath = `contribution/agent/${resumeContributionId}/manifest/manifest.json`;
      try {
        const response = await fetchContributionManifestContent({
          variables: {
            filePath,
            fileName: "manifest.json",
          },
        });
        if (!isMounted) return;
        const payload = response?.data?.fetchDataHubFileContent;
        if (Number(payload?.statusCode) !== 200) {
          toast({
            title: tr("ppl.registerActivate.deployed.update.fetchFailedTitle", { defaultValue: "Unable to load deployed contribution" }),
            description:
              String(payload?.statusMessage || "").trim() ||
              tr("ppl.registerActivate.deployed.update.fetchFailedDesc", {
                defaultValue: "Unable to prefill deployed contribution details.",
              }),
            variant: "destructive",
          });
          return;
        }
        const manifest =
          resolveManifestFromFetchedContent(response?.data) ||
          resolveManifestFromFetchedContent(payload?.data);
        if (!manifest) {
          toast({
            title: tr("ppl.registerActivate.deployed.update.fetchFailedTitle", { defaultValue: "Unable to load deployed contribution" }),
            description: tr("ppl.registerActivate.deployed.update.invalidManifestDesc", {
              defaultValue: "Deployed contribution manifest is empty or invalid.",
            }),
            variant: "destructive",
          });
          return;
        }
        const latestVersion = resolveLatestVersionFromManifest(manifest, resumePreviousVersion);
        const latestLastUpdated = resolveLastUpdatedForVersion(manifest, latestVersion);
        setDeployedUpdatePreviousVersion(latestVersion);
        setDeployedUpdatePreviousLastUpdated(latestLastUpdated);
        const computedAutoVersion = bumpSemverByUpdateType(latestVersion, resumeUpdateType);
        if (computedAutoVersion) {
          setDeployedUpdateAutoVersion(computedAutoVersion);
        } else if (!resumeUpdateType && resumeAutoVersion) {
          setDeployedUpdateAutoVersion(resumeAutoVersion);
        }
        setManifestData(manifest);
        deployedMainManifestRef.current = manifest;
        setFinalManifest("");
        try {
          setManifestFileContent(JSON.stringify(manifest, null, 2));
        } catch {
          setManifestFileContent("");
        }
        applyManifestToFormState(manifest);
        if (resumeProtocol === "a2a") {
          const extractedA2aConfig = extractDeployedA2aConfigFromManifest(manifest);
          if (extractedA2aConfig?.ok && extractedA2aConfig?.a2aConfig) {
            setA2aConfigData(extractedA2aConfig.a2aConfig);
          }
        }
        const effectiveAutoVersion =
          computedAutoVersion || resumeAutoVersion || bumpSemverByUpdateType(latestVersion, resumeUpdateType);
        const manifestBasic = manifest?.basic_info || manifest?.basicInfo || {};
        const manifestName = String(
          manifest?.stepName ||
          manifest?.agentName ||
          manifestBasic?.name ||
          ""
        ).trim();
        const manifestDescription = String(
          manifest?.description ||
          manifest?.summary ||
          manifestBasic?.description ||
          ""
        ).trim();
        const manifestCapabilitiesRaw =
          manifest?.capabilities ??
          manifestBasic?.capabilities ??
          null;
        const manifestCapabilities = normalizeCapabilitiesFromManifest(manifestCapabilitiesRaw);
        setBasicInfo((prev) => ({
          ...prev,
          name: manifestName || prev.name,
          description: manifestDescription || prev.description,
          capabilities: manifestCapabilities != null ? manifestCapabilities : prev.capabilities,
          communicationProtocol: resumeProtocol || prev.communicationProtocol,
          version: effectiveAutoVersion || prev.version,
        }));
        const roiRoot =
          manifest?.roiAndValue && typeof manifest.roiAndValue === "object"
            ? manifest.roiAndValue
            : {};
        const roiPricing = roiRoot?.pricing && typeof roiRoot.pricing === "object" ? roiRoot.pricing : {};
        const roiBaseline = roiRoot?.currentBaseline && typeof roiRoot.currentBaseline === "object" ? roiRoot.currentBaseline : {};
        const roiBusiness = roiRoot?.businessOutcomes && typeof roiRoot.businessOutcomes === "object" ? roiRoot.businessOutcomes : {};
        setRoiValue((prev) => ({
          ...prev,
          expectedBusinessOutcome:
            String(roiBusiness?.expectedBusinessOutcome ?? "").trim() || prev.expectedBusinessOutcome,
          problemBeingSolved:
            String(roiBusiness?.problemBeingSolved ?? "").trim() || prev.problemBeingSolved,
          pricingModel: String(roiPricing?.pricingModel ?? "").trim() || prev.pricingModel,
          basePrice:
            roiPricing?.basePrice != null && String(roiPricing.basePrice).trim() !== ""
              ? String(roiPricing.basePrice)
              : prev.basePrice,
          pricePerRun:
            roiPricing?.pricePerRun != null && String(roiPricing.pricePerRun).trim() !== ""
              ? String(roiPricing.pricePerRun)
              : prev.pricePerRun,
          timeSavedPerRun:
            roiPricing?.timeSavedPerRun != null && String(roiPricing.timeSavedPerRun).trim() !== ""
              ? String(roiPricing.timeSavedPerRun)
              : prev.timeSavedPerRun,
          estimatedRunsPerMonth:
            roiPricing?.estimatedRunsPerMonth != null && String(roiPricing.estimatedRunsPerMonth).trim() !== ""
              ? String(roiPricing.estimatedRunsPerMonth)
              : prev.estimatedRunsPerMonth,
          estimatedMonthlyPrice:
            roiPricing?.estimatedMonthlyPrice != null && String(roiPricing.estimatedMonthlyPrice).trim() !== ""
              ? String(roiPricing.estimatedMonthlyPrice)
              : prev.estimatedMonthlyPrice,
          monthlyManualCost:
            roiBaseline?.monthlyManualCost != null && String(roiBaseline.monthlyManualCost).trim() !== ""
              ? String(roiBaseline.monthlyManualCost)
              : prev.monthlyManualCost,
          monthlyManualHours:
            roiBaseline?.monthlyManualHours != null && String(roiBaseline.monthlyManualHours).trim() !== ""
              ? String(roiBaseline.monthlyManualHours)
              : prev.monthlyManualHours,
        }));
        const validations = manifest?.validations && typeof manifest.validations === "object" ? manifest.validations : {};
        const rawAudience = Array.isArray(validations?.audience) ? validations.audience : [];
        const mappedAudience = [...new Set(
          rawAudience
            .map((item) => normalizeAudienceToInternalExternal(item))
            .filter(Boolean)
        )];
        const complianceChecks = Array.isArray(validations?.complianceChecks) ? validations.complianceChecks : [];
        let mappedA2aCompliant = "";
        let mappedMcpCompliant = "";
        complianceChecks.forEach((check) => {
          if (!check || typeof check !== "object") return;
          const checkName = String(check?.name || "").trim().toLowerCase();
          const checkStatus = String(check?.status || "").trim().toLowerCase();
          if (!checkStatus) return;
          if (checkName.includes("a2a")) mappedA2aCompliant = checkStatus;
          if (checkName.includes("mcp")) mappedMcpCompliant = checkStatus;
        });
        setValidationForm((prev) => ({
          ...prev,
          audience: mappedAudience.length ? mappedAudience : prev.audience,
          a2aCompliant: mappedA2aCompliant || prev.a2aCompliant,
          mcpCompliant: mappedMcpCompliant || prev.mcpCompliant,
        }));
        const strOrDefault = (value, defaultValue = "") =>
          value != null ? String(value) : defaultValue;
        const arrOrDefault = (value) =>
          Array.isArray(value) ? value.map((item) => String(item)).filter(Boolean) : [];
        const boolStr = (value, defaultValue = "false") => {
          const normalizedValue = String(value ?? "").trim().toLowerCase();
          if (value === true || normalizedValue === "true") return "true";
          if (value === false || normalizedValue === "false") return "false";
          return defaultValue;
        };
        const health = manifest?.deployment?.health && typeof manifest.deployment.health === "object"
          ? manifest.deployment.health
          : {};
        const readiness = health?.readiness && typeof health.readiness === "object" ? health.readiness : {};
        const liveness = health?.liveness && typeof health.liveness === "object" ? health.liveness : {};
        const observability = manifest?.observability && typeof manifest.observability === "object" ? manifest.observability : {};
        const logging = observability?.logging && typeof observability.logging === "object" ? observability.logging : {};
        const monitoring = manifest?.monitoring && typeof manifest.monitoring === "object" ? manifest.monitoring : {};
        const alerting = monitoring?.alerting && typeof monitoring.alerting === "object" ? monitoring.alerting : {};
        const alertingThresholds = alerting?.thresholds && typeof alerting.thresholds === "object" ? alerting.thresholds : {};
        const permissions = manifest?.permissions && typeof manifest.permissions === "object" ? manifest.permissions : {};
        const network = permissions?.network && typeof permissions.network === "object" ? permissions.network : {};
        const permissionData = permissions?.data && typeof permissions.data === "object" ? permissions.data : {};
        const rateLimit = manifest?.deployment?.rate_limit && typeof manifest.deployment.rate_limit === "object"
          ? manifest.deployment.rate_limit
          : {};
        const errorHandling = manifest?.deployment?.error_handling && typeof manifest.deployment.error_handling === "object"
          ? manifest.deployment.error_handling
          : {};
        setAdditionalInfo((prev) => ({
          ...prev,
          readinessPath: strOrDefault(readiness?.path, prev.readinessPath),
          readinessMethod: strOrDefault(readiness?.method, prev.readinessMethod),
          readinessInitialDelaySeconds: strOrDefault(readiness?.initial_delay_seconds, prev.readinessInitialDelaySeconds),
          readinessTimeoutSeconds: strOrDefault(readiness?.timeout_seconds, prev.readinessTimeoutSeconds),
          readinessExpectedStatusCode: strOrDefault(readiness?.expected_status_code, prev.readinessExpectedStatusCode),
          livenessPath: strOrDefault(liveness?.path, prev.livenessPath),
          livenessMethod: strOrDefault(liveness?.method, prev.livenessMethod),
          livenessPeriodSeconds: strOrDefault(liveness?.period_seconds, prev.livenessPeriodSeconds),
          livenessTimeoutSeconds: strOrDefault(liveness?.timeout_seconds, prev.livenessTimeoutSeconds),
          livenessFailureThreshold: strOrDefault(liveness?.failure_threshold, prev.livenessFailureThreshold),
          loggingLevel: strOrDefault(logging?.level, prev.loggingLevel),
          loggingFramework: strOrDefault(logging?.framework, prev.loggingFramework),
          loggingMetrics: boolStr(observability?.metrics?.enabled, prev.loggingMetrics),
          loggingTracing: boolStr(observability?.tracing?.enabled, prev.loggingTracing),
          monitoringMetricsEndpoint: strOrDefault(monitoring?.metrics_endpoint, prev.monitoringMetricsEndpoint),
          monitoringLogsEndpoint: strOrDefault(monitoring?.logs_endpoint, prev.monitoringLogsEndpoint),
          monitoringTracingEnabled: boolStr(monitoring?.tracing_enabled, prev.monitoringTracingEnabled),
          monitoringAlerting: boolStr(alerting?.enabled, prev.monitoringAlerting),
          alertingErrorRate: strOrDefault(alertingThresholds?.error_rate, prev.alertingErrorRate),
          alertingResponseTime: strOrDefault(alertingThresholds?.response_time, prev.alertingResponseTime),
          alertingAvailability: strOrDefault(alertingThresholds?.availability, prev.alertingAvailability),
          networkDefaultDenyNetwork: strOrDefault(network?.default_deny, prev.networkDefaultDenyNetwork),
          networkDataRetentionDays: strOrDefault(permissionData?.retention_days, prev.networkDataRetentionDays),
          networkAllowNetwork: arrOrDefault(network?.allow).length
            ? arrOrDefault(network.allow)
            : prev.networkAllowNetwork,
          dataClassification: arrOrDefault(permissionData?.classification).length
            ? arrOrDefault(permissionData.classification)
            : prev.dataClassification,
          logRedaction: arrOrDefault(permissionData?.log_redaction).length
            ? arrOrDefault(permissionData.log_redaction)
            : prev.logRedaction,
          dataEncryptionInTransit: boolStr(permissionData?.encryption?.in_transit, prev.dataEncryptionInTransit),
          dataEncryptionAtRest: boolStr(permissionData?.encryption?.at_rest, prev.dataEncryptionAtRest),
          rate_limit: {
            requests_per_minute: strOrDefault(rateLimit?.requests_per_minute, prev.rate_limit?.requests_per_minute ?? "60"),
            requests_per_hour: strOrDefault(rateLimit?.requests_per_hour, prev.rate_limit?.requests_per_hour ?? "1000"),
            requests_per_day: strOrDefault(rateLimit?.requests_per_day, prev.rate_limit?.requests_per_day ?? "10000"),
            burst_limit: strOrDefault(rateLimit?.burst_limit, prev.rate_limit?.burst_limit ?? "5"),
            throttle_on_exceed: boolStr(rateLimit?.throttle_on_exceed, prev.rate_limit?.throttle_on_exceed ?? "false"),
          },
          error_handling: {
            retryable_status_codes: Array.isArray(errorHandling?.retryable_status_codes)
              ? errorHandling.retryable_status_codes.map(Number).filter((n) => !Number.isNaN(n))
              : prev.error_handling?.retryable_status_codes ?? [],
            non_retryable_status_codes: Array.isArray(errorHandling?.non_retryable_status_codes)
              ? errorHandling.non_retryable_status_codes.map(Number).filter((n) => !Number.isNaN(n))
              : prev.error_handling?.non_retryable_status_codes ?? [],
            error_mapping:
              errorHandling?.error_mapping &&
              typeof errorHandling.error_mapping === "object" &&
              !Array.isArray(errorHandling.error_mapping)
                ? errorHandling.error_mapping
                : prev.error_handling?.error_mapping ?? {},
          },
        }));
        const catalogPolicyRoot =
          (manifest?.catalogPolicies && typeof manifest.catalogPolicies === "object" && manifest.catalogPolicies) ||
          (manifest?.catalog_policies && typeof manifest.catalog_policies === "object" && manifest.catalog_policies) ||
          {};
        const media = catalogPolicyRoot?.media && typeof catalogPolicyRoot.media === "object" ? catalogPolicyRoot.media : {};
        const documentation = catalogPolicyRoot?.documentation && typeof catalogPolicyRoot.documentation === "object"
          ? catalogPolicyRoot.documentation
          : {};
        const metricsAnalytics =
          (catalogPolicyRoot?.metricsandAnalytics && typeof catalogPolicyRoot.metricsandAnalytics === "object" && catalogPolicyRoot.metricsandAnalytics) ||
          (catalogPolicyRoot?.metricsAndAnalytics && typeof catalogPolicyRoot.metricsAndAnalytics === "object" && catalogPolicyRoot.metricsAndAnalytics) ||
          {};
        const metaData =
          (catalogPolicyRoot?.metaData && typeof catalogPolicyRoot.metaData === "object" && catalogPolicyRoot.metaData) ||
          (catalogPolicyRoot?.meta_data && typeof catalogPolicyRoot.meta_data === "object" && catalogPolicyRoot.meta_data) ||
          {};
        setCatalogPolicy((prev) => ({
          ...prev,
          mediaCoverImages: strOrDefault(media?.coverImage ?? media?.cover_images, prev.mediaCoverImages),
          mediaDemoVideo: strOrDefault(media?.demoVideo ?? media?.demo_video, prev.mediaDemoVideo),
          mediaGalleryImages: arrOrDefault(media?.galleryImages ?? media?.gallery_images).length
            ? arrOrDefault(media?.galleryImages ?? media?.gallery_images)
            : prev.mediaGalleryImages,
          documentationWiki: strOrDefault(documentation?.wiki, prev.documentationWiki),
          documentationUserGuide: strOrDefault(documentation?.userGuide ?? documentation?.user_guide, prev.documentationUserGuide),
          documentationApiDocumentation: strOrDefault(
            documentation?.apiDocumentation ?? documentation?.api_documentation,
            prev.documentationApiDocumentation
          ),
          metricsRoiMetrics: strOrDefault(metricsAnalytics?.roiMetrics ?? metricsAnalytics?.roi_metrics, prev.metricsRoiMetrics),
          metricsUsageMetrics: strOrDefault(metricsAnalytics?.usageMetrics ?? metricsAnalytics?.usage_metrics, prev.metricsUsageMetrics),
          metricsSlaDefinitions: strOrDefault(metricsAnalytics?.slaDefinitions ?? metricsAnalytics?.sla_definitions, prev.metricsSlaDefinitions),
          metricsCostModel: strOrDefault(metricsAnalytics?.costModel ?? metricsAnalytics?.cost_model, prev.metricsCostModel),
          metaOwnerContact: strOrDefault(metaData?.ownerContact ?? metaData?.owner_contact, prev.metaOwnerContact),
          metaSupportChannel: strOrDefault(metaData?.supportChannel ?? metaData?.support_channel, prev.metaSupportChannel),
          metaTagsAndKeywords: arrOrDefault(metaData?.tagsAndkeywords ?? metaData?.tagsAndKeywords ?? metaData?.tags_and_keywords).length
            ? arrOrDefault(metaData?.tagsAndkeywords ?? metaData?.tagsAndKeywords ?? metaData?.tags_and_keywords)
            : prev.metaTagsAndKeywords,
        }));
        if (effectiveAutoVersion) {
          setBasicErrors((prev) => ({ ...prev, version: "" }));
        }
      } catch {
        if (!isMounted) return;
        toast({
          title: tr("ppl.registerActivate.deployed.update.fetchFailedTitle", { defaultValue: "Unable to load deployed contribution" }),
          description: tr("ppl.registerActivate.deployed.update.fetchFailedDesc", {
            defaultValue: "Unable to prefill deployed contribution details.",
          }),
          variant: "destructive",
        });
      } finally {
        if (isMounted) {
          setIsDeployedUpdateManifestHydrating(false);
        }
      }
    })();
    return () => {
      isMounted = false;
      setIsDeployedUpdateManifestHydrating(false);
    };
  }, [
    bumpSemverByUpdateType,
    extractDeployedA2aConfigFromManifest,
    fetchContributionManifestContent,
    normalizedPath,
    resumeDeployedUpdateState,
    resolveLatestVersionFromManifest,
    resolveLastUpdatedForVersion,
    selectedMode,
    toast,
    tr,
  ]);
  useEffect(() => {
    const payload = validatorStatusResponse?.fetchValidatorStatus;
    if (Number(payload?.statusCode) === 200) return;
    if (!payload && !validatorStatusError) return;
    toast({
      title: tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
      description:
        String(payload?.statusMessage || "").trim() ||
        String(validatorStatusError?.message || "").trim() ||
        tr("ppl.registerActivate.validation.failedDesc", { defaultValue: "Unable to run validation." }),
      variant: "destructive",
    });
  }, [validatorStatusResponse, validatorStatusError, toast, tr]);

  useEffect(() => {
    if (currentStep !== 4 || activeFormTab !== "runtime" || selectedMode === "deployed") return;
    if (!liveImageGenerationStatus) return;
    const rawTimestamp = liveImageGenerationEvent?.timestamp;
    const eventTimestamp =
      typeof rawTimestamp === "string"
        ? Date.parse(rawTimestamp)
        : Number(rawTimestamp || 0);
    if (
      buildImageRequestStartedAt &&
      Number.isFinite(eventTimestamp) &&
      eventTimestamp > 0 &&
      eventTimestamp < buildImageRequestStartedAt
    ) {
      return;
    }
    if (RUNNING_IMAGE_BUILD_STATUSES.has(liveImageGenerationStatus)) {
      setBuildImageInProgress(true);
      setBuildImageSuccess(false);
      setBuildImageError("");
      if (!buildImageRequestStartedAt && Number.isFinite(eventTimestamp) && eventTimestamp > 0) {
        setBuildImageRequestStartedAt(eventTimestamp);
      }
      return;
    }
    if (FAILED_IMAGE_BUILD_STATUSES.has(liveImageGenerationStatus)) {
      setBuildImageInProgress(false);
      setBuildImageSuccess(false);
      setBuildImageError(
        tr("ppl.registerActivate.runtime.build.failedDesc", {
          defaultValue: "Unable to build image.",
        })
      );
      return;
    }
    if (SUCCESS_IMAGE_BUILD_STATUSES.has(liveImageGenerationStatus)) {
      const fullImageName = String(liveImageGenerationEvent?.image_name || "").trim();
      const exposedPort = String(liveImageGenerationEvent?.port || "").trim();
      setBuildImageInProgress(false);
      setBuildImageSuccess(true);
      setBuildImageError("");
      setBuildImageResult({ imageName: fullImageName });
      setTestDeploySuccess(false);
      setTestDeployRoute("");
      setRuntimeSaveSuccess(false);
      if (exposedPort) {
        setDeployValues((prev) => ({ ...prev, port: exposedPort }));
      }
    }
  }, [activeFormTab, buildImageRequestStartedAt, currentStep, liveImageGenerationEvent, liveImageGenerationStatus, selectedMode, tr]);
  useEffect(() => {
    if (currentStep !== 4 || activeFormTab !== "runtime") return;
    const contributionIdRaw = String(contributionId || "").trim();
    if (!contributionIdRaw) return;
    if (hydratedRuntimeManifestContributionIdsRef.current.has(contributionIdRaw)) return;
    if (hydratingRuntimeManifestContributionIdsRef.current.has(contributionIdRaw)) return;
    let isMounted = true;
    hydratingRuntimeManifestContributionIdsRef.current.add(contributionIdRaw);
    const filePath = `contribution/agent/${contributionIdRaw}/manifest/manifest.json`;
    fetchRuntimeManifestContent({
      variables: {
        filePath,
        fileName: "manifest.json",
      },
    })
      .then((response) => {
        if (!isMounted) return;
        const payload = response?.data?.fetchDataHubFileContent;
        if (Number(payload?.statusCode) !== 200) return;
        const parsed = normalizeDeepJson(payload?.data);
        const manifest = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
        if (!manifest) return;
        setManifestData(manifest);
        const runtimeRoot = manifest?.runtime && typeof manifest.runtime === "object" ? manifest.runtime : {};
        const runtimeImage = runtimeRoot?.image && typeof runtimeRoot.image === "object" ? runtimeRoot.image : {};
        const runtimePlatforms = runtimeRoot?.runtime_platforms && typeof runtimeRoot.runtime_platforms === "object" ? runtimeRoot.runtime_platforms : {};
        const environmentRoot = manifest?.environment && typeof manifest.environment === "object" ? manifest.environment : {};
        const deploymentRoot = manifest?.deployment && typeof manifest.deployment === "object" ? manifest.deployment : {};
        const invocationEndpoint =
          deploymentRoot?.invocation_endpoint && typeof deploymentRoot.invocation_endpoint === "object"
            ? deploymentRoot.invocation_endpoint
            : {};
        const serviceEndpoint = deploymentRoot?.service_endpoint && typeof deploymentRoot.service_endpoint === "object"
          ? deploymentRoot.service_endpoint
          : {};
        const hasUiBlock = deploymentRoot?.hasUI && typeof deploymentRoot.hasUI === "object" ? deploymentRoot.hasUI : {};
        const persistedStateByContribution = readRuntimeDeployStateByContribution();
        const persistedState = persistedStateByContribution?.[contributionIdRaw];
        const persistedDeployValues =
          persistedState?.deployValues && typeof persistedState.deployValues === "object" && !Array.isArray(persistedState.deployValues)
            ? persistedState.deployValues
            : {};
        const derived = deriveServiceEndpointFields(serviceEndpoint?.base_url);
        const routeFromManifest = (() => {
          const baseUrl = String(serviceEndpoint?.base_url || "").trim();
          if (!baseUrl) return "";
          if (/^https?:\/\//i.test(baseUrl)) return baseUrl;
          const protocol = String(serviceEndpoint?.protocol || "").trim().replace(/:$/, "");
          if (protocol) return `${protocol}://${baseUrl}`;
          return baseUrl;
        })();
        const imageRef = String(runtimeImage?.ref || "").trim();
        const runtimeName = String(
          runtimeRoot?.runtime_name ??
          runtimeRoot?.runtimeName ??
          ""
        ).trim();
        const runtimeType = String(runtimePlatforms?.selected || "").trim();
        const resolvedPortRaw =
          runtimeRoot?.port ??
          deploymentRoot?.port ??
          deploymentRoot?.service_port ??
          persistedDeployValues?.port;
        const resolvedPort = resolvedPortRaw == null ? "" : String(resolvedPortRaw).trim();
        const configmapValuesRaw =
          environmentRoot?.configmap_values ??
          environmentRoot?.configmapValues ??
          deploymentRoot?.configmap_values ??
          deploymentRoot?.configmapValues;
        const configmapValues = typeof configmapValuesRaw === "string"
          ? decodeBase64ConfigmapValue(configmapValuesRaw)
          : configmapValuesRaw != null
            ? JSON.stringify(configmapValuesRaw)
            : "{}";
        const hasUiRawValue =
          hasUiBlock?.enabled ??
          deploymentRoot?.hasUi ??
          deploymentRoot?.has_ui ??
          persistedDeployValues?.hasUi;
        const hasUiValue = String(hasUiRawValue ?? "").trim().toLowerCase();
        const hasUiNormalized = hasUiValue === "true" || hasUiValue === "yes" || hasUiValue === "1" ? "true" : "false";
        const namespaceFromManifest = String(
          deploymentRoot?.namespace ??
          deploymentRoot?.ns ??
          persistedDeployValues?.namespace ??
          ""
        ).trim();
        const regcredNameFromManifest = String(
          deploymentRoot?.regcredName ??
          deploymentRoot?.regcred_name ??
          deploymentRoot?.regcred ??
          persistedDeployValues?.regcredName ??
          ""
        ).trim();
        const dnsFromManifest = String(
          deploymentRoot?.dns ??
          deploymentRoot?.host ??
          derived.dns ??
          persistedDeployValues?.dns ??
          ""
        ).trim();
        const invokePathFromManifest = String(
          deploymentRoot?.invokePath ??
          deploymentRoot?.invoke_path ??
          invocationEndpoint?.route ??
          invocationEndpoint?.path ??
          derived.invokePath ??
          persistedDeployValues?.invokePath ??
          ""
        ).trim();
        const configmapValuesResolved =
          configmapValues !== "{}"
            ? configmapValues
            : String(persistedDeployValues?.configmapValues || "{}").trim() || "{}";
        const isLiveBuildRunning = RUNNING_IMAGE_BUILD_STATUSES.has(liveImageGenerationStatus);
        const liveEventTimestampRaw = liveImageGenerationEvent?.timestamp;
        const liveEventTimestamp =
          typeof liveEventTimestampRaw === "string"
            ? Date.parse(liveEventTimestampRaw)
            : Number(liveEventTimestampRaw || 0);

        setRuntimeManifestPrefill({ runtimeName, runtimeType });
        setBuildImageResult({ imageName: imageRef });
        setBuildImageSuccess(isLiveBuildRunning ? false : Boolean(imageRef));
        setBuildImageInProgress(isLiveBuildRunning);
        setBuildImageError("");
        setBuildImageRequestStartedAt((prev) => {
          if (!isLiveBuildRunning) return null;
          if (prev) return prev;
          if (Number.isFinite(liveEventTimestamp) && liveEventTimestamp > 0) return liveEventTimestamp;
          return Date.now();
        });
        setTestDeployLoading((prev) => (routeFromManifest ? false : prev));
        setTestDeploySuccess((prev) => prev || Boolean(routeFromManifest));
        setTestDeployRoute((prev) => String(prev || routeFromManifest || "").trim());
        const sourceFromManifest = extractSourceLocationFromManifest(manifest);
        setSavedSource((prev) => ({
          repoUrl: sourceFromManifest.repoUrl || prev.repoUrl,
          branch: sourceFromManifest.branch || prev.branch,
        }));
        setBasicInfo((prev) => ({
          ...prev,
          name: String(manifest?.stepName || manifest?.name || "").trim() || prev.name,
        }));
        setRuntimeSaveSuccess((prev) => prev || Boolean(String(routeFromManifest || "").trim()));
        setIsRuntimeManifestReadOnly(Boolean(String(routeFromManifest || "").trim()));
        setDeployValues((prev) => ({
          ...prev,
          configmapValues: configmapValuesResolved,
          dns: dnsFromManifest || prev.dns,
          namespace: namespaceFromManifest || prev.namespace,
          regcredName: regcredNameFromManifest || prev.regcredName,
          invokePath: invokePathFromManifest || prev.invokePath,
          hasUi: hasUiNormalized,
          port: resolvedPort || prev.port,
        }));
        hydratedRuntimeManifestContributionIdsRef.current.add(contributionIdRaw);
      })
      .catch(() => {
        // no-op for hydration failures
      })
      .finally(() => {
        hydratingRuntimeManifestContributionIdsRef.current.delete(contributionIdRaw);
      });
    return () => {
      isMounted = false;
      hydratingRuntimeManifestContributionIdsRef.current.delete(contributionIdRaw);
    };
  }, [activeFormTab, contributionId, currentStep, fetchRuntimeManifestContent, liveImageGenerationEvent, liveImageGenerationStatus]);
  useEffect(() => {
    if (currentStep !== 4 || selectedMode !== "sourcecode") return;
    const shouldHydrateFromCatalogPolicy = activeFormTab === "catalog-policy";
    const shouldHydrateFromSkillSource = isSkillSourceFlow && activeFormTab === "source";
    const shouldHydrateFromAgentSource = !isSkillSourceFlow && activeFormTab === "source";
    if (!shouldHydrateFromCatalogPolicy && !shouldHydrateFromSkillSource && !shouldHydrateFromAgentSource) return;
    if (!isDashboardValidateResume) return;
    const contributionIdRaw = String(contributionId || "").trim();
    if (!contributionIdRaw) return;
    if (hydratedCatalogPolicyManifestContributionIdsRef.current.has(contributionIdRaw)) return;
    if (hydratingCatalogPolicyManifestContributionIdsRef.current.has(contributionIdRaw)) return;
    let isMounted = true;
    hydratingCatalogPolicyManifestContributionIdsRef.current.add(contributionIdRaw);
    const assetFolder = selectedAssetType === "skill" ? "skill" : selectedAssetType === "plugin" ? "plugin" : "agent";
    const candidateManifestPaths = [
      `contribution/${assetFolder}/${contributionIdRaw}/manifest/manifest.json`,
      ...(assetFolder === "skill" ? [`contribution/agent/${contributionIdRaw}/manifest/manifest.json`] : []),
    ];
    (async () => {
      try {
        let payload = null;
        for (const filePath of candidateManifestPaths) {
          const response = await fetchContributionManifestContent({
            variables: {
              filePath,
              fileName: "manifest.json",
            },
          });
          const candidatePayload = response?.data?.fetchDataHubFileContent;
          if (Number(candidatePayload?.statusCode) === 200) {
            payload = candidatePayload;
            break;
          }
        }
        if (!isMounted || Number(payload?.statusCode) !== 200) return;
        const parsed = normalizeDeepJson(payload?.data);
        const manifest = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
        if (!manifest) return;
        setManifestData(manifest);
        setFinalManifest("");
        try {
          setManifestFileContent(JSON.stringify(manifest, null, 2));
        } catch {
          setManifestFileContent("");
        }
        applyManifestToFormState(manifest);
        const sourceFromManifest = extractSourceLocationFromManifest(manifest);
        setSavedSource((prev) => ({
          repoUrl: sourceFromManifest.repoUrl || prev.repoUrl,
          branch: sourceFromManifest.branch || prev.branch,
        }));
        hydratedCatalogPolicyManifestContributionIdsRef.current.add(contributionIdRaw);
      } catch {
        // no-op for hydration failures
      } finally {
        hydratingCatalogPolicyManifestContributionIdsRef.current.delete(contributionIdRaw);
      }
    })();
    return () => {
      isMounted = false;
      hydratingCatalogPolicyManifestContributionIdsRef.current.delete(contributionIdRaw);
    };
  }, [activeFormTab, contributionId, currentStep, fetchContributionManifestContent, isDashboardValidateResume, isSkillSourceFlow, selectedAssetType, selectedMode]);
  useEffect(() => {
    if (currentStep !== 4 || activeFormTab !== "runtime" || selectedMode === "deployed") return;
    if (!buildImageInProgress) return;
    const contributionIdRaw = String(contributionId || "").trim();
    if (!contributionIdRaw) return;
    let cancelled = false;
    const filePath = `contribution/agent/${contributionIdRaw}/manifest/manifest.json`;

    const checkBuildCompletionFromManifest = async () => {
      try {
        const response = await fetchRuntimeManifestContent({
          variables: {
            filePath,
            fileName: "manifest.json",
          },
        });
        if (cancelled) return;
        const payload = response?.data?.fetchDataHubFileContent;
        if (Number(payload?.statusCode) !== 200) return;
        const parsed = normalizeDeepJson(payload?.data);
        const manifest = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
        const runtimeRoot = manifest?.runtime && typeof manifest.runtime === "object" ? manifest.runtime : {};
        const runtimeImage = runtimeRoot?.image && typeof runtimeRoot.image === "object" ? runtimeRoot.image : {};
        const imageRef = String(runtimeImage?.ref || "").trim();
        const runtimePort = String(runtimeRoot?.port || "").trim();
        if (!imageRef) return;
        setBuildImageResult({ imageName: imageRef });
        setBuildImageSuccess(true);
        setBuildImageInProgress(false);
        setBuildImageError("");
        setBuildImageRequestStartedAt(null);
        if (runtimePort) {
          setDeployValues((prev) => ({ ...prev, port: runtimePort }));
        }
      } catch {
        // no-op: websocket/live state remains source of truth when available
      }
    };

    checkBuildCompletionFromManifest();
    const intervalId = window.setInterval(checkBuildCompletionFromManifest, 8000);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [activeFormTab, buildImageInProgress, contributionId, currentStep, fetchRuntimeManifestContent, selectedMode]);
  useEffect(() => {
    const shouldLockRuntimeFields = Boolean(testDeploySuccess || String(testDeployRoute || "").trim());
    setIsRuntimeManifestReadOnly(shouldLockRuntimeFields);
  }, [testDeployRoute, testDeploySuccess]);
  useEffect(() => {
    if (currentStep === 4 && activeFormTab === "runtime") return;
    // Allow fresh manifest fetch every time user re-enters Runtime from dashboard/other screens.
    hydratedRuntimeManifestContributionIdsRef.current.clear();
    hydratingRuntimeManifestContributionIdsRef.current.clear();
  }, [activeFormTab, currentStep]);
  useEffect(() => {
    if (currentStep !== 4 || activeFormTab !== "runtime") return;
    const contributionIdRaw = String(contributionId || "").trim();
    if (!contributionIdRaw) return;
    if (hydratedRuntimeDeployStateContributionIdsRef.current.has(contributionIdRaw)) return;
    const stateByContribution = readRuntimeDeployStateByContribution();
    const persistedState = stateByContribution?.[contributionIdRaw];
    if (!persistedState || typeof persistedState !== "object") {
      hydratedRuntimeDeployStateContributionIdsRef.current.add(contributionIdRaw);
      return;
    }
    if (String(persistedState.runtimeEnvironment || "").trim()) {
      setRuntimeEnvironment(String(persistedState.runtimeEnvironment).trim());
    }
    if (persistedState.buildImageResultImageName != null) {
      setBuildImageResult({ imageName: String(persistedState.buildImageResultImageName || "").trim() });
    }
    if (typeof persistedState.buildImageSuccess === "boolean") {
      setBuildImageSuccess(persistedState.buildImageSuccess);
    }
    if (typeof persistedState.buildImageInProgress === "boolean") {
      setBuildImageInProgress(persistedState.buildImageInProgress);
    }
    if (typeof persistedState.buildImageError === "string") {
      setBuildImageError(persistedState.buildImageError);
    }
    if (persistedState.buildImageRequestStartedAt != null) {
      const ts = Number(persistedState.buildImageRequestStartedAt);
      setBuildImageRequestStartedAt(Number.isFinite(ts) && ts > 0 ? ts : null);
    }
    if (
      persistedState.deployValues &&
      typeof persistedState.deployValues === "object" &&
      !Array.isArray(persistedState.deployValues)
    ) {
      setDeployValues((prev) => ({
        ...prev,
        ...persistedState.deployValues,
      }));
    }
    setTestDeployLoading(Boolean(persistedState.testDeployLoading));
    setTestDeploySuccess(Boolean(persistedState.testDeploySuccess));
    setTestDeployRoute(String(persistedState.testDeployRoute || "").trim());
    setRuntimeSaveSuccess(Boolean(persistedState.runtimeSaveSuccess));
    hydratedRuntimeDeployStateContributionIdsRef.current.add(contributionIdRaw);
  }, [activeFormTab, contributionId, currentStep]);
  useEffect(() => {
    const contributionIdRaw = String(contributionId || "").trim();
    if (!contributionIdRaw) return;
    const stateByContribution = readRuntimeDeployStateByContribution();
    stateByContribution[contributionIdRaw] = {
      runtimeEnvironment: String(runtimeEnvironment || "").trim(),
      deployValues: {
        configmapValues: String(deployValues?.configmapValues || "{}"),
        dns: String(deployValues?.dns || ""),
        namespace: String(deployValues?.namespace || ""),
        regcredName: String(deployValues?.regcredName || ""),
        invokePath: String(deployValues?.invokePath || ""),
        hasUi: String(deployValues?.hasUi || "false"),
        port: String(deployValues?.port || ""),
      },
      buildImageResultImageName: String(buildImageResult?.imageName || "").trim(),
      buildImageSuccess: Boolean(buildImageSuccess),
      buildImageInProgress: Boolean(buildImageInProgress),
      buildImageError: String(buildImageError || ""),
      buildImageRequestStartedAt: buildImageRequestStartedAt ?? null,
      testDeployLoading: Boolean(testDeployLoading),
      testDeploySuccess: Boolean(testDeploySuccess),
      testDeployRoute: String(testDeployRoute || "").trim(),
      runtimeSaveSuccess: Boolean(runtimeSaveSuccess),
      updatedAt: Date.now(),
    };
    writeRuntimeDeployStateByContribution(stateByContribution);
  }, [
    contributionId,
    runtimeEnvironment,
    deployValues,
    buildImageResult,
    buildImageSuccess,
    buildImageInProgress,
    buildImageError,
    buildImageRequestStartedAt,
    runtimeSaveSuccess,
    testDeployLoading,
    testDeployRoute,
    testDeploySuccess
  ]);
  useEffect(() => {
    if (activeFormTab !== "runtime") return;
    if (!runtimeManifestPrefill.runtimeName && !runtimeManifestPrefill.runtimeType) return;
    if (!runtimeApiOptions.length) return;
    const normalizedRuntimeName = String(runtimeManifestPrefill.runtimeName || "").trim().toLowerCase();
    const normalizedRuntimeType = String(runtimeManifestPrefill.runtimeType || "").trim().toLowerCase();
    const matchedByRuntimeName = normalizedRuntimeName
      ? runtimeApiOptions.find((runtime) => {
        const optionName = String(runtime?.runtimeName || "").trim().toLowerCase();
        const optionId = String(runtime?.runtimeId || "").trim().toLowerCase();
        return optionName === normalizedRuntimeName || optionId === normalizedRuntimeName;
      })
      : null;
    const matchedRuntime = matchedByRuntimeName || (!normalizedRuntimeName && normalizedRuntimeType
      ? runtimeApiOptions.find((runtime) => {
        const optionType = String(runtime?.runtimeType || "").trim().toLowerCase();
        return optionType === normalizedRuntimeType;
      })
      : null);
    if (!matchedRuntime) return;
    const matchedValue = String(matchedRuntime?.runtimeId ?? matchedRuntime?.runtimeName ?? "").trim();
    if (!matchedValue) return;
    setRuntimeEnvironment((prev) => {
      const current = String(prev || "").trim();
      const currentNormalized = current.toLowerCase();
      const matchedNormalized = matchedValue.toLowerCase();
      const matchedRuntimeNameNormalized = String(matchedRuntime?.runtimeName || "").trim().toLowerCase();
      if (
        currentNormalized === matchedNormalized ||
        (matchedRuntimeNameNormalized && currentNormalized === matchedRuntimeNameNormalized)
      ) {
        return prev;
      }
      return matchedValue;
    });
  }, [activeFormTab, runtimeApiOptions, runtimeManifestPrefill]);

  useEffect(() => {
    if (activeFormTab === "runtime") return;
    // Preserve runtime progress/state when user navigates away and comes back.
    // State is reset explicitly on flow reset or runtime selection change.
  }, [activeFormTab]);

  // useEffect(() => {
  //   if (selectedMode === "deployed") {
  //     const perRunMin = deployedTimeSavedToMinutes(roiValue.timeSavedPerRun);
  //     const runs = deployedMoneyToNumber(roiValue.estimatedRunsPerMonth);
  //     const manual = deployedMoneyToNumber(roiValue.monthlyManualCost);
  //     const price = deployedMoneyToNumber(roiValue.estimatedMonthlyPrice);
  //     const costPerRunTotal = deployedMoneyToNumber(roiValue.pricePerRun) * runs;
  //     const hoursSavedPerMo = (perRunMin * runs) / 60;
  //     const estimatedNetValue = manual - price;
  //     const estimatedRoi = costPerRunTotal > 0 ? (estimatedNetValue / costPerRunTotal) * 100 : 0;
  //     setRoiEstimates({
  //       estimatedTimeSaved: roundToOneDecimal(hoursSavedPerMo),
  //       estimatedNetValue: roundToOneDecimal(estimatedNetValue),
  //       estimatedRoi: roundToOneDecimal(estimatedRoi),
  //     });
  //     return;
  //   }
  //   const toNumber = (value) => {
  //     const parsed = Number.parseFloat(value);
  //     return Number.isFinite(parsed) ? parsed : 0;
  //   };
  //   const timeSavedPerExecution = toNumber(roiValue.timeSavedPerExecution);
  //   const costPerExecution = toNumber(roiValue.costPerExecution);
  //   const executionsPerMonth = toNumber(roiValue.executionsPerMonth);
  //   const monthlyManualEffort = toNumber(roiValue.monthlyManualEffort);
  //   const monthlyManualCost = toNumber(roiValue.monthlyManualCost);
  //   const executionHoursPerMonth = (timeSavedPerExecution * executionsPerMonth) / 60;
  //   const estimatedTimeSaved = monthlyManualEffort - executionHoursPerMonth;
  //   const costSavedPerMonth = costPerExecution * executionsPerMonth;
  //   const estimatedNetValue = monthlyManualCost - costSavedPerMonth;
  //   const estimatedRoi = costSavedPerMonth > 0 ? (estimatedNetValue / costSavedPerMonth) * 100 : 0;
  //   setRoiEstimates({
  //     estimatedTimeSaved: roundToOneDecimal(estimatedTimeSaved),
  //     estimatedNetValue: roundToOneDecimal(estimatedNetValue),
  //     estimatedRoi: roundToOneDecimal(estimatedRoi),
  //   });
  // }, [
  //   selectedMode,
  //   roiValue.timeSavedPerRun,
  //   roiValue.estimatedRunsPerMonth,
  //   roiValue.monthlyManualCost,
  //   roiValue.estimatedMonthlyPrice,
  //   roiValue.pricePerRun,
  //   roiValue.timeSavedPerExecution,
  //   roiValue.costPerExecution,
  //   roiValue.executionsPerMonth,
  //   roiValue.monthlyManualEffort,
  //   roiValue.monthlyManualCost,
  // ]);
  useRegisterActivateRoiEstimates(selectedMode, roiValue, setRoiEstimates);

  useEffect(() => {
    if (!isDeployedAgentMode(selectedMode)) return;
    setValidationForm((prev) => {
      const a = prev.audience;
      if (!Array.isArray(a) || !a.some((x) => x === "External")) return prev;
      return {
        ...prev,
        audience: [...new Set(a.map((x) => (x === "External" ? "Consumer-Facing" : x)))],
      };
    });
  }, [selectedMode]);

  useEffect(() => {
    const departmentId = Number(selectedDepartmentApiId);
    if (!Number.isFinite(departmentId) || departmentId <= 0 || currentStep !== 4) return;
    if (isDeployedAgentMode(selectedMode)) return;
    if (activeFormTab !== "validation") return;
    fetchComplianceChecks({
      variables: {
        departmentId,
        assetType: selectedAssetType === "skill" ? "Skill" : "Agent",
        contributionType: "source_code",
      },
    });
  }, [activeFormTab, currentStep, fetchComplianceChecks, selectedAssetType, selectedDepartmentApiId, selectedMode]);

  const handleTopTabSwitch = (value) => {
    if (value === "dashboard") {
      navigate(`${contributeBasePath}/dashboard`);
      return;
    }
    navigate(`${contributeBasePath}/asset`);
  };

  const handleAssetTypeSelect = (type) => {
    const rawType = String(type || "").toLowerCase().replace(/[^a-z]/g, "");
    const normalizedType =
      rawType === "agent" || rawType === "agents"
        ? "agent"
        : rawType === "mcp" || rawType === "mcps"
          ? "mcp"
          : rawType === "skill" || rawType === "skills"
            ? "skill"
            : rawType === "product" ||
              rawType === "products" ||
              rawType === "dataproduct" ||
              rawType === "dataproducts"
              ? "dataproduct"
              : rawType === "plugin" || rawType === "plugins"
                ? "plugin"
              : "";
    if (normalizedType !== "agent" && normalizedType !== "mcp" && normalizedType !== "skill" && normalizedType !== "dataproduct" && normalizedType !== "plugin") return;

    // Block navigation for inactive/disabled API asset types (selector also guards clicks).
    const isApiTypeEnabled = fetchedAssetTypes.some((assetType) => {
      const keySource = String(
        assetType?.referenceTableName || assetType?.assetTypeName || assetType?.label || ""
      )
        .toLowerCase()
        .replace(/[^a-z]/g, "");
      const canonical =
        keySource === "agent" || keySource === "agents"
          ? "agent"
          : keySource === "mcp" || keySource === "mcps"
            ? "mcp"
            : keySource === "skill" || keySource === "skills"
              ? "skill"
              : keySource === "product" ||
                keySource === "products" ||
                keySource === "dataproduct" ||
                keySource === "dataproducts"
                ? "dataproduct"
                : keySource;
      const active =
        assetType?.isActive === true ||
        assetType?.isActive === "true" ||
        assetType?.isActive === 1 ||
        assetType?.isActive === "1";
      const enabled =
        assetType?.isEnabled === true ||
        assetType?.isEnabled === "true" ||
        assetType?.isEnabled === 1 ||
        assetType?.isEnabled === "1";
      return canonical === normalizedType && active && enabled;
    });
    if (!isApiTypeEnabled) return;
    // Reset the Data Product view flag so selecting the tile always starts at
    // department selection, never a stale upload view.
    setIsDataProductUploadReady(false);
    navigate(`${contributeBasePath}/asset/${normalizedType}`);
  };
  const handleToggleCatalogItem = (section, item) => {
    setSelectedCatalogMap((prev) => {
      const currentItems = prev[section] || [];
      const exists = currentItems.includes(item);
      const nextItems = exists
        ? currentItems.filter((value) => value !== item)
        : [...currentItems, item];
      const next = { ...prev, [section]: nextItems };
      if (!nextItems.length) {
        delete next[section];
      }
      return next;
    });
  };
  const handleToggleCatalogSection = (section, items) => {
    const itemKeys = Array.isArray(items) ? items.map((item) => String(item?.key || "")).filter(Boolean) : [];
    if (!itemKeys.length) {
      setSelectedCatalogMap((prev) => {
        const next = { ...prev };
        delete next[section];
        return next;
      });
      return;
    }
    setSelectedCatalogMap((prev) => {
      const currentItems = prev[section] || [];
      const hasAllSelected = itemKeys.every((key) => currentItems.includes(key));
      const next = { ...prev };
      if (hasAllSelected) {
        delete next[section];
      } else {
        next[section] = itemKeys;
      }
      return next;
    });
  };
  const canContinueCatalog = useMemo(() => {
    const hasDepartment = Number.isFinite(parsedCatalogDepartmentId) && parsedCatalogDepartmentId > 0;
    const hasCatalogSelection = Object.values(selectedCatalogMap).some((items) => items.length > 0);
    return hasDepartment && hasCatalogSelection;
  }, [parsedCatalogDepartmentId, selectedCatalogMap]);
  useEffect(() => {
    const selectedDepartmentId = String(catalogDepartmentId || "").trim();
    if (!selectedDepartmentId) return;
    setBasicInfo((prev) => {
      if (String(prev.departmentId || "").trim() === selectedDepartmentId) return prev;
      return { ...prev, departmentId: selectedDepartmentId };
    });
    setBasicErrors((prev) => {
      if (!prev?.departmentId) return prev;
      return { ...prev, departmentId: "" };
    });
  }, [catalogDepartmentId]);
  const basicInfoDepartmentName = useMemo(() => {
    const selectedDepartmentId = String(basicInfo.departmentId || "").trim();
    if (!selectedDepartmentId) return "";
    const matchedById = departmentApiOptions.find(
      (department) => String(department?.departmentId ?? "").trim() === selectedDepartmentId
    );
    if (matchedById) return String(matchedById.departmentName || "").replace(/\//g, " ").trim();
    const matchedByName = departmentApiOptions.find((department) => {
      const optionName = String(department?.departmentName || "").replace(/\//g, " ").trim().toLowerCase();
      const selectedName = selectedDepartmentId.replace(/\//g, " ").trim().toLowerCase();
      return optionName === selectedName || optionName.includes(selectedName) || selectedName.includes(optionName);
    });
    if (matchedByName) return String(matchedByName.departmentName || "").replace(/\//g, " ").trim();
    return selectedDepartmentId;
  }, [basicInfo.departmentId, departmentApiOptions]);
  // Resolve the contribution entry route for a given asset type. Data Product has no
  // inner catalog/mode sub-route, so it contributes directly under its asset route.
  const buildAssetContributionRoute = (assetType) =>
    assetType === "dataproduct"
      ? `${contributeBasePath}/asset/dataproduct`
      : `${contributeBasePath}/asset/${assetType || "agent"}/catalog`;
  const handleCatalogNext = () => {
    if (!canContinueCatalog || !selectedAssetType) return;
    // Data Product has no separate mode-selection or contribution sub-route. Reveal the
    // upload form in place; the URL stays at /asset/dataproduct.
    if (selectedAssetType === "dataproduct") {
      setSelectedMode("sourcecode");
      setActiveFormTab("technical");
      setIsDataProductUploadReady(true);
      return;
    }
    navigate(buildAssetContributionRoute(selectedAssetType));
  };
  const handleModeSelect = (mode) => {
    if (!mode?.enabled) return;
    setSelectedMode(mode.id);
    setActiveFormTab("technical");
    setValidationComplete(false);
    setIsSourceContributionSaved(false);
    setIsRuntimePackageMode(false);
    navigate(`${contributeBasePath}/asset/${selectedAssetType || "agent"}/catalog/${mode.id}`);
  };
  const isSubsetOfTemplate = (templateObj, dataObj) => {
    if (Array.isArray(dataObj)) {
      return Array.isArray(templateObj);
    }
    if (dataObj && typeof dataObj === "object") {
      if (!templateObj || typeof templateObj !== "object" || Array.isArray(templateObj)) return false;
      return Object.keys(dataObj).every((key) => isSubsetOfTemplate(templateObj[key], dataObj[key]));
    }
    return templateObj !== undefined;
  };
  const handleManifestBrowse = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setManifestFileName(file.name);
    setManifestErrors([]);
    setManifestSchemaResult(null);
    setShowManifestErrors(false);
    try {
      const text = await file.text();
      if (isDeployedAgentMode(selectedMode)) {
        const parsedResult = parseManifestJsonForAgentMode(text, selectedMode, tr);
        if (!parsedResult.ok) {
          setManifestData(null);
          setManifestFileContent("");
          if (parsedResult.schemaValidationResult) {
            setManifestSchemaResult(parsedResult.schemaValidationResult);
            toast(buildManifestValidationPopup(parsedResult.schemaValidationResult, tr));
            setManifestErrors(formatManifestSchemaErrors(parsedResult.schemaValidationResult, tr));
          } else {
            setManifestErrors(parsedResult.errors);
          }
          return;
        }
        setManifestFileContent(text);
        setManifestData(parsedResult.parsed);
        if (hasDeployedManifestValidationEndpoints(parsedResult.parsed)) {
          deployedMainManifestRef.current = parsedResult.parsed;
        }
        setManifestErrors([]);
        deployedAgentApiRef.current?.clearDeployedValidatePassed?.();
        applyManifestToFormState(parsedResult.parsed);
        return;
      }
      // For source-code flows, keep raw file content and validate on explicit "Load".
      setManifestFileContent(text);
      setManifestData(null);
    } catch {
      setManifestFileContent("");
      setManifestData(null);
    }
  };
  /** Basic Info → A2A config upload (Deployed Agent only). Writes only to a2aConfig* state — never touches the Technical section's main manifest state. */
  const handleDeployedA2aConfigBrowse = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setA2aConfigFileName(file.name);
    setA2aConfigErrors([]);
    setA2aConfigSchemaResult(null);
    try {
      const text = await file.text();
      if (!String(text).trim()) {
        setA2aConfigData(null);
        setA2aConfigErrors([
          tr("ppl.registerActivate.basic.errors.a2aJsonEmpty", {
            defaultValue: "The uploaded file is empty. Please upload a valid A2A config JSON file.",
          }),
        ]);
        return;
      }
      let parsed;
      try {
        parsed = parseDeployedManifestFileContent(text);
      } catch {
        setA2aConfigData(null);
        setA2aConfigErrors([
          tr("ppl.registerActivate.basic.errors.a2aJsonInvalid", {
            defaultValue: "Invalid JSON. Please upload a valid A2A config JSON file.",
          }),
        ]);
        return;
      }
      if (parsed == null || typeof parsed !== "object" || Array.isArray(parsed)) {
        setA2aConfigData(null);
        setA2aConfigErrors([
          tr("ppl.registerActivate.basic.errors.a2aJsonInvalid", {
            defaultValue: "Invalid JSON. Please upload a valid A2A config JSON file.",
          }),
        ]);
        return;
      }
      const schemaResult = validateA2aConfigTemplate(parsed);
      if (!schemaResult.isValid) {
        setA2aConfigData(null);
        setA2aConfigSchemaResult(schemaResult);
        const errorMsgs = formatA2aTemplateErrors(schemaResult, tr);
        setA2aConfigErrors(errorMsgs.length > 0 ? errorMsgs : []);
        toast(buildA2aTemplateValidationPopup(schemaResult, tr));
        return;
      }
      setA2aConfigData(parsed);
      setA2aConfigErrors([]);
      deployedAgentApiRef.current?.clearDeployedValidatePassed?.();
    } catch {
      setA2aConfigData(null);
      setA2aConfigErrors([
        tr("ppl.registerActivate.manifest.errors.readFailed", {
          defaultValue: "Could not read the selected manifest file.",
        }),
      ]);
    }
  };
  /** Basic Info → A2A config remove/clear (Deployed Agent only). Clears only a2aConfig* state. */
  const clearA2aConfigFile = () => {
    setA2aConfigFileName("");
    setA2aConfigData(null);
    setA2aConfigErrors([]);
    setA2aConfigSchemaResult(null);
    deployedAgentApiRef.current?.clearDeployedValidatePassed?.();
    if (a2aConfigInputRef.current) {
      a2aConfigInputRef.current.value = "";
    }
  };
  const clearManifestFile = () => {
    const resetSourceSkillManifestLoadedState = () => {
      if (!isSkillSourceFlow) return;
      setBasicInfo((prev) => ({
        ...INITIAL_BASIC_INFO,
        departmentId: String(prev?.departmentId || ""),
      }));
      setRoiValue(INITIAL_ROI_VALUE);
      setValidationForm(INITIAL_VALIDATION_FORM);
      setBasicErrors({});
      setRoiErrors({});
      setValidationErrors({});
      setTabErrorMessage("");
      setCapabilityInput("");
      setIsCapabilityInputOpen(false);
      setSavedSource({ repoUrl: "", branch: "" });
      setValidationComplete(false);
      setIsSourceContributionSaved(false);
    };
    setManifestFileName("");
    setManifestFileContent("");
    setManifestData(null);
    deployedMainManifestRef.current = null;
    setManifestErrors([]);
    setManifestSchemaResult(null);
    resetSourceSkillManifestLoadedState();
    deployedAgentApiRef.current?.clearDeployedValidatePassed?.();
    if (manifestInputRef.current) {
      manifestInputRef.current.value = "";
    }
  };
  const normalizeComplianceValue = (value) => {
    const normalized = String(value || "").trim().toLowerCase();
    if (["true", "yes", "compliant", "pass", "passed"].includes(normalized)) return "compliant";
    if (["false", "no", "non-compliant", "not compliant", "non compliant", "non_compliant", "failed"].includes(normalized)) return "non_compliant";
    return "";
  };
  const complianceStatusFromField = (field) => {
    if (field == null || field === "") return "";
    if (typeof field === "object" && !Array.isArray(field) && field.status != null) {
      return normalizeComplianceValue(field.status);
    }
    return normalizeComplianceValue(typeof field === "string" ? field : "");
  };
  const normalizeAudienceValue = (value) => {
    const normalized = String(value || "").trim().toLowerCase();
    if (["internal"].includes(normalized)) return "Internal";
    if (["consumer-facing", "consumer_facing", "consumer", "consumer facing", "external"].includes(normalized)) return "Consumer-Facing";
    return "";
  };
  const toApiAudienceValue = (value) => {
    if (isDeployedAgentMode(selectedMode)) {
      const [apiVal] = audienceUiSelectionToApi([value]);
      return apiVal || String(value || "").trim().toLowerCase();
    }
    if (value === "Internal") return "internal";
    if (value === "Consumer-Facing") return "external";
    return String(value || "").trim().toLowerCase();
  };
  const applyManifestToFormState = (parsedManifest) => {
    const basic = parsedManifest.basic_info || parsedManifest.basicInfo || {};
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
    const hasWikiPathInCatalogPolicies = hasManifestCatalogPolicyWikiPath(parsedManifest);
    setDocumentationUploadMap((prev) => ({ ...prev, wiki: hasWikiPathInCatalogPolicies }));

    const rawDomain = Array.isArray(parsedManifest.domain) ? parsedManifest.domain : basic.domain;
    const manifestDomains = Array.isArray(rawDomain)
      ? rawDomain.map((domain) => String(domain).replace(/\//g, " ").trim()).filter(Boolean)
      : (rawDomain ? [String(rawDomain).replace(/\//g, " ").trim()].filter(Boolean) : []);
    const matchedDomains = manifestDomains
      .map((domain) => domainApiOptions.find((option) => {
        const optionName = String(option?.domainName || "").toLowerCase();
        const domainName = domain.toLowerCase();
        return optionName === domainName || optionName.includes(domainName) || domainName.includes(optionName);
      }))
      .map((domain) => (domain ? String(domain.domainId) : ""))
      .filter(Boolean);
    const hasUiRaw = parsedManifest.deployment?.hasUI?.enabled;
    const hasUISelect =
      hasUiRaw === true || String(hasUiRaw ?? "").trim().toLowerCase() === "true"
        ? "yes"
        : hasUiRaw === false || String(hasUiRaw ?? "").trim().toLowerCase() === "false"
          ? "no"
          : "";
    const capList =
      parsedManifest.capabilities ??
      parsedManifest.basic_info?.capabilities ??
      parsedManifest.basicInfo?.capabilities ??
      basic.capabilities ??
      null;
    const manifestCapabilities = normalizeCapabilitiesFromManifest(capList);
    const manifestCapabilitiesLengthError = isSkillSourceFlow
      ? getCapabilityLengthError(manifestCapabilities || [], tr)
      : "";
    const skillExecutableRaw = parsedManifest?.isExecutable;
    const skillExecutableSelect =
      skillExecutableRaw === true || String(skillExecutableRaw ?? "").trim().toLowerCase() === "true"
        ? "yes"
        : skillExecutableRaw === false || String(skillExecutableRaw ?? "").trim().toLowerCase() === "false"
          ? "no"
          : "";

    setBasicInfo((prev) => ({
      ...prev,
      name: String(
        parsedManifest.pluginName ||
        parsedManifest.agentName ||
        parsedManifest.stepName ||
        basic.name ||
        prev.name ||
        ""
      ).trim() || prev.name,
      version: String(parsedManifest.version || basic.version || prev.version || "").trim() || prev.version,
      description: String(
        parsedManifest.description ||
        parsedManifest.summary ||
        basic.description ||
        prev.description ||
        ""
      ).trim() || prev.description,
      platform: String(parsedManifest.platform || basic.platform || prev.platform || "").trim() || prev.platform,
      domains: matchedDomains.length > 0 ? matchedDomains : prev.domains,
      // Department must stay bound to Catalog Destination selection, not manifest payload.
      departmentId: prev.departmentId,
      executable: skillExecutableSelect || prev.executable,
      hasUI: hasUISelect || prev.hasUI,
      capabilities: manifestCapabilities != null ? manifestCapabilities : prev.capabilities,
      deployedAgentEndpoint: getDeployedAgentEndpointFieldForManifestForm(parsedManifest, prev.deployedAgentEndpoint),
    }));
    setBasicErrors((prev) => ({
      ...prev,
      capabilities: manifestCapabilitiesLengthError,
    }));
    setRoiValue((prev) => {
      const businessOutcome = useNewRoi
        ? (businessNew.expectedBusinessOutcome || prev.expectedBusinessOutcome)
        : (businessLegacy.expected_business_outcome || prev.expectedBusinessOutcome);
      const problem = useNewRoi
        ? (businessNew.problemBeingSolved || prev.problemBeingSolved)
        : (businessLegacy.problem_being_solved || prev.problemBeingSolved);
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
          // Keep source-mode ROI fields in sync with new manifest shape.
          timeSavedPerExecution:
            pricingNew.timeSavedPerRun != null
              ? String(pricingNew.timeSavedPerRun)
              : prev.timeSavedPerExecution,
          costPerExecution:
            pricingNew.pricePerRun != null
              ? String(pricingNew.pricePerRun)
              : prev.costPerExecution,
          executionsPerMonth: estRuns || prev.executionsPerMonth,
          monthlyManualEffort:
            baselineNew.monthlyManualHours != null
              ? String(baselineNew.monthlyManualHours)
              : prev.monthlyManualEffort,
          pricePerRun: pricingNew.pricePerRun != null ? String(pricingNew.pricePerRun) : prev.pricePerRun,
          timeSavedPerRun: pricingNew.timeSavedPerRun != null ? String(pricingNew.timeSavedPerRun) : prev.timeSavedPerRun,
          estimatedRunsPerMonth: estRuns,
          estimatedMonthlyPrice: pricingNew.estimatedMonthlyPrice != null ? String(pricingNew.estimatedMonthlyPrice) : prev.estimatedMonthlyPrice,
          monthlyManualCost: baselineNew.monthlyManualCost != null ? String(baselineNew.monthlyManualCost) : prev.monthlyManualCost,
          monthlyManualHours: baselineNew.monthlyManualHours != null ? String(baselineNew.monthlyManualHours) : prev.monthlyManualHours,
          monthlySavings: monthlySavingsStr || prev.monthlySavings,
          pricingModel: pricingNew.pricingModel != null ? String(pricingNew.pricingModel) : prev.pricingModel,
          basePrice: pricingNew.basePrice != null ? String(pricingNew.basePrice) : prev.basePrice,
        };
      }
      return {
        ...prev,
        expectedBusinessOutcome: businessOutcome,
        problemBeingSolved: problem,
        timeSavedPerExecution: valueMetrics.time_saved_per_execution != null ? String(valueMetrics.time_saved_per_execution) : prev.timeSavedPerExecution,
        costPerExecution: valueMetrics.cost_per_execution != null ? String(valueMetrics.cost_per_execution) : prev.costPerExecution,
        executionsPerMonth: valueMetrics.executions_per_month != null ? String(valueMetrics.executions_per_month) : prev.executionsPerMonth,
        monthlySavings: valueMetrics.monthly_savings != null && String(valueMetrics.monthly_savings).trim() !== ""
          ? String(valueMetrics.monthly_savings)
          : prev.monthlySavings,
        monthlyManualEffort: baselineLegacy.monthly_manual_effort != null ? String(baselineLegacy.monthly_manual_effort) : prev.monthlyManualEffort,
        monthlyManualCost: baselineLegacy.monthly_manual_cost != null ? String(baselineLegacy.monthly_manual_cost) : prev.monthlyManualCost,
      };
    });
    const mapValidationsAudience = (arr) => {
      if (!Array.isArray(arr)) return null;
      const out = [];
      const deployed = isDeployedAgentMode(selectedMode);
      arr.forEach((a) => {
        const n = String(a || "").trim().toLowerCase();
        if (n === "both") {
          out.push("Internal", "Consumer-Facing");
        } else {
          const v = deployed ? normalizeAudienceToInternalExternal(a) : normalizeAudienceValue(a);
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
        : (Array.isArray(parsedManifest?.audience?.target_audience)
          ? parsedManifest.audience.target_audience
            .map((item) =>
              isDeployedAgentMode(selectedMode) ? normalizeAudienceToInternalExternal(item) : normalizeAudienceValue(item)
            )
            .filter(Boolean)
          : prev.audience),
      a2aCompliant:
        a2aFromChecks ||
        complianceStatusFromField(parsedManifest?.compliance?.a2a_protocol_compliance) ||
        prev.a2aCompliant,
      mcpCompliant:
        mcpFromChecks ||
        complianceStatusFromField(parsedManifest?.compliance?.mcp_compliance) ||
        prev.mcpCompliant,
    }));

    // ── Populate Additional Info from manifest (deployed agent only) ──────────
    if (isDeployedAgentMode(selectedMode)) {
      const ai = parsedManifest?.additional_info ?? parsedManifest?.additionalInfo ?? {};
      const health = ai?.health ?? {};
      const readiness = health?.readiness ?? {};
      const liveness = health?.liveness ?? {};
      const observability = ai?.observability ?? {};
      const logging = observability?.logging ?? {};
      const monitoring = ai?.monitoring ?? {};
      const alertingConfig = monitoring?.alerting_config ?? monitoring?.alertingConfig ?? {};
      const permissions = ai?.permissions ?? {};
      const network = permissions?.network ?? {};
      const rateLimitRaw = ai?.rate_limit ?? parsedManifest?.deployment?.rate_limit ?? {};
      const errorHandlingRaw = ai?.error_handling ?? parsedManifest?.deployment?.error_handling ?? {};

      const strOrDefault = (v, def = "") => v != null ? String(v) : def;
      const arrOrDefault = (v) => Array.isArray(v) ? v.map(String).filter(Boolean) : [];
      const boolStr = (v, def = "false") =>
        v === true || String(v ?? "").trim().toLowerCase() === "true" ? "true" : v === false || String(v ?? "").trim().toLowerCase() === "false" ? "false" : def;

      setAdditionalInfo((prev) => ({
        ...prev,
        readinessPath: strOrDefault(readiness.path, prev.readinessPath),
        readinessMethod: strOrDefault(readiness.method, prev.readinessMethod),
        readinessInitialDelaySeconds: strOrDefault(readiness.initial_delay_seconds ?? readiness.initialDelaySeconds, prev.readinessInitialDelaySeconds),
        readinessTimeoutSeconds: strOrDefault(readiness.timeout_seconds ?? readiness.timeoutSeconds, prev.readinessTimeoutSeconds),
        readinessExpectedStatusCode: strOrDefault(readiness.expected_status_code ?? readiness.expectedStatusCode, prev.readinessExpectedStatusCode),
        livenessPath: strOrDefault(liveness.path, prev.livenessPath),
        livenessMethod: strOrDefault(liveness.method, prev.livenessMethod),
        livenessPeriodSeconds: strOrDefault(liveness.period_seconds ?? liveness.periodSeconds, prev.livenessPeriodSeconds),
        livenessTimeoutSeconds: strOrDefault(liveness.timeout_seconds ?? liveness.timeoutSeconds, prev.livenessTimeoutSeconds),
        livenessFailureThreshold: strOrDefault(liveness.failure_threshold ?? liveness.failureThreshold, prev.livenessFailureThreshold),
        loggingLevel: strOrDefault(logging.level, prev.loggingLevel),
        loggingFramework: strOrDefault(logging.framework, prev.loggingFramework),
        loggingMetrics: boolStr(logging.metrics, prev.loggingMetrics),
        loggingTracing: boolStr(logging.tracing, prev.loggingTracing),
        monitoringMetricsEndpoint: strOrDefault(monitoring.metrics_endpoint ?? monitoring.metricsEndpoint, prev.monitoringMetricsEndpoint),
        monitoringLogsEndpoint: strOrDefault(monitoring.logs_endpoint ?? monitoring.logsEndpoint, prev.monitoringLogsEndpoint),
        monitoringTracingEnabled: boolStr(monitoring.tracing_enabled ?? monitoring.tracingEnabled, prev.monitoringTracingEnabled),
        monitoringAlerting: boolStr(monitoring.alerting, prev.monitoringAlerting),
        alertingErrorRate: strOrDefault(alertingConfig.error_rate ?? alertingConfig.errorRate, prev.alertingErrorRate),
        alertingResponseTime: strOrDefault(alertingConfig.response_time ?? alertingConfig.responseTime, prev.alertingResponseTime),
        alertingAvailability: strOrDefault(alertingConfig.availability, prev.alertingAvailability),
        networkDefaultDenyNetwork: strOrDefault(network.default_deny_network ?? network.defaultDenyNetwork, prev.networkDefaultDenyNetwork),
        networkDataRetentionDays: strOrDefault(network.data_retention_days ?? network.dataRetentionDays, prev.networkDataRetentionDays),
        networkAllowNetwork: arrOrDefault(network.allow_network ?? network.allowNetwork).length > 0
          ? arrOrDefault(network.allow_network ?? network.allowNetwork)
          : prev.networkAllowNetwork,
        dataClassification: arrOrDefault(network.data_classification ?? network.dataClassification ?? permissions.data_classification ?? permissions.dataClassification).length > 0
          ? arrOrDefault(network.data_classification ?? network.dataClassification ?? permissions.data_classification ?? permissions.dataClassification)
          : prev.dataClassification,
        logRedaction: arrOrDefault(network.log_redaction ?? network.logRedaction ?? permissions.log_redaction ?? permissions.logRedaction).length > 0
          ? arrOrDefault(network.log_redaction ?? network.logRedaction ?? permissions.log_redaction ?? permissions.logRedaction)
          : prev.logRedaction,
        dataEncryptionInTransit: boolStr(network.data_encryption_in_transit ?? network.dataEncryptionInTransit, prev.dataEncryptionInTransit),
        dataEncryptionAtRest: boolStr(network.data_encryption_at_rest ?? network.dataEncryptionAtRest, prev.dataEncryptionAtRest),
        rate_limit: {
          requests_per_minute: strOrDefault(rateLimitRaw.requests_per_minute, prev.rate_limit?.requests_per_minute ?? "60"),
          requests_per_hour: strOrDefault(rateLimitRaw.requests_per_hour, prev.rate_limit?.requests_per_hour ?? "1000"),
          requests_per_day: strOrDefault(rateLimitRaw.requests_per_day, prev.rate_limit?.requests_per_day ?? "10000"),
          burst_limit: strOrDefault(rateLimitRaw.burst_limit, prev.rate_limit?.burst_limit ?? "5"),
          throttle_on_exceed: boolStr(rateLimitRaw.throttle_on_exceed, prev.rate_limit?.throttle_on_exceed ?? "false"),
        },
        error_handling: {
          retryable_status_codes: Array.isArray(errorHandlingRaw.retryable_status_codes)
            ? errorHandlingRaw.retryable_status_codes.map(Number).filter((n) => !isNaN(n))
            : prev.error_handling?.retryable_status_codes ?? [],
          non_retryable_status_codes: Array.isArray(errorHandlingRaw.non_retryable_status_codes)
            ? errorHandlingRaw.non_retryable_status_codes.map(Number).filter((n) => !isNaN(n))
            : prev.error_handling?.non_retryable_status_codes ?? [],
          error_mapping:
            errorHandlingRaw.error_mapping &&
              typeof errorHandlingRaw.error_mapping === "object" &&
              !Array.isArray(errorHandlingRaw.error_mapping)
              ? errorHandlingRaw.error_mapping
              : prev.error_handling?.error_mapping ?? {},
        },
      }));

      // ── Populate Catalog Policy from manifest ──────────────────────────────
      const cp = parsedManifest?.catalog_policies ?? parsedManifest?.catalogPolicies ?? parsedManifest?.catalogPolicy ?? {};
      const media = cp?.media ?? {};
      const documentation = cp?.documentation ?? {};
      const metricsAnalytics = cp?.metrics_and_analytics ?? cp?.metricsAndAnalytics ?? {};
      const metaData = cp?.meta_data ?? cp?.metaData ?? {};

      setCatalogPolicy((prev) => ({
        ...prev,
        mediaCoverImages: strOrDefault(media.cover_images ?? media.coverImages, prev.mediaCoverImages),
        mediaDemoVideo: strOrDefault(media.demo_video ?? media.demoVideo, prev.mediaDemoVideo),
        mediaGalleryImages: arrOrDefault(media.gallery_images ?? media.galleryImages).length > 0
          ? arrOrDefault(media.gallery_images ?? media.galleryImages)
          : prev.mediaGalleryImages,
        documentationWiki: strOrDefault(documentation.wiki, prev.documentationWiki),
        documentationUserGuide: strOrDefault(documentation.user_guide ?? documentation.userGuide, prev.documentationUserGuide),
        documentationApiDocumentation: strOrDefault(documentation.api_documentation ?? documentation.apiDocumentation, prev.documentationApiDocumentation),
        metricsRoiMetrics: strOrDefault(metricsAnalytics.roi_metrics ?? metricsAnalytics.roiMetrics, prev.metricsRoiMetrics),
        metricsUsageMetrics: strOrDefault(metricsAnalytics.usage_metrics ?? metricsAnalytics.usageMetrics, prev.metricsUsageMetrics),
        metricsSlaDefinitions: strOrDefault(metricsAnalytics.sla_definitions ?? metricsAnalytics.slaDefinitions, prev.metricsSlaDefinitions),
        metricsCostModel: strOrDefault(metricsAnalytics.cost_model ?? metricsAnalytics.costModel, prev.metricsCostModel),
        metaOwnerContact: strOrDefault(metaData.owner_contact ?? metaData.ownerContact, prev.metaOwnerContact),
        metaSupportChannel: strOrDefault(metaData.support_channel ?? metaData.supportChannel, prev.metaSupportChannel),
        metaTagsAndKeywords: arrOrDefault(metaData.tags_and_keywords ?? metaData.tagsAndKeywords).length > 0
          ? arrOrDefault(metaData.tags_and_keywords ?? metaData.tagsAndKeywords)
          : prev.metaTagsAndKeywords,
      }));
    }
  };
  const loadFromManifest = () => {
    if (!manifestFileContent) {
      setManifestErrors([
        tr("ppl.registerActivate.manifest.errors.noFileSelected", {
          defaultValue: "Please browse a manifest file before loading.",
        }),
      ]);
      return false;
    }
    const parsedResult = parseManifestJsonForAgentMode(manifestFileContent, selectedMode, tr);
    if (!parsedResult.ok) {
      setManifestErrors(parsedResult.errors);
      return false;
    }
    const parsedManifest = parsedResult.parsed;
    if (isSkillSourceFlow) {
      setBasicInfo((prev) => ({
        ...INITIAL_BASIC_INFO,
        departmentId: String(prev?.departmentId || ""),
      }));
      setRoiValue(INITIAL_ROI_VALUE);
      setValidationForm(INITIAL_VALIDATION_FORM);
      setBasicErrors({});
      setRoiErrors({});
      setValidationErrors({});
      setTabErrorMessage("");
      setCapabilityInput("");
      setIsCapabilityInputOpen(false);
      setSavedSource({ repoUrl: "", branch: "" });
      setValidationComplete(false);
      setIsSourceContributionSaved(false);
    }
    if (isDeployedAgentMode(selectedMode)) {
      setManifestErrors([]);
      setManifestData(parsedManifest);
      if (hasDeployedManifestValidationEndpoints(parsedManifest)) {
        deployedMainManifestRef.current = parsedManifest;
      }
      deployedAgentApiRef.current?.clearDeployedValidatePassed?.();
      applyManifestToFormState(parsedManifest);
      return true;
    }
    if (selectedAssetType === "dataproduct") {
      const schemaResult = validateDataProductTemplate(parsedManifest);
      if (!schemaResult.isValid) {
        setManifestSchemaResult(schemaResult);
        setManifestErrors(formatDataProductTemplateErrors(schemaResult, tr));
        setShowManifestErrors(false);
        return false;
      }
    }
    if (selectedAssetType !== "dataproduct") {
      const validSubset = isSubsetOfTemplate(selectedSourceManifestTemplate, parsedManifest);
      if (!validSubset) {
        setManifestErrors([
          tr("ppl.registerActivate.manifest.errors.invalidSubset", {
            defaultValue: "Uploaded manifest is not a valid subset of template manifest.",
          }),
        ]);
        return false;
      }
    }
    setManifestErrors([]);
    setManifestSchemaResult(null);
    setShowManifestErrors(false);
    setManifestData(parsedManifest);
    applyManifestToFormState(parsedManifest);
    return true;
  };
  const validateBasicTab = () => {
    const errors = {};
    if (isPluginSourceFlow) {
      if (!basicInfo.name.trim()) {
        errors.name = tr("ppl.registerActivate.plugin.basic.errors.nameRequired", { defaultValue: "Plugin Name is required." });
      }
      if (!basicInfo.version.trim()) {
        errors.version = tr("ppl.registerActivate.basic.errors.versionRequired", { defaultValue: "Version is required." });
      } else if (!/^\d+\.\d+\.\d+$/.test(basicInfo.version.trim())) {
        errors.version = tr("ppl.registerActivate.basic.errors.versionFormat", { defaultValue: "Version must be in format 1.0.0." });
      }
      if (!basicInfo.description.trim()) {
        errors.description = tr("ppl.registerActivate.basic.errors.descriptionRequired", { defaultValue: "Description is required." });
      }
      if (!String(basicInfo.platform || "").trim()) {
        errors.platform = tr("ppl.registerActivate.plugin.basic.errors.platformRequired", { defaultValue: "Platform is required." });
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
      setBasicErrors(errors);
      if (Object.keys(errors).length > 0) {
        setTabErrorMessage(
          tr("ppl.registerActivate.basic.errors.tabError", { defaultValue: "Please fix the highlighted errors in Basic Info." })
        );
        toast({
          title: tr("ppl.registerActivate.basic.errors.toastTitle", { defaultValue: "Basic Info has validation errors" }),
          description: tr("ppl.registerActivate.common.validationToastDesc", { defaultValue: "Please review field-level messages and try again." }),
          variant: "destructive",
        });
        return false;
      }
      setTabErrorMessage("");
      return true;
    }
    if (!basicInfo.name.trim()) {
      errors.name = isSkillSourceFlow
        ? tr("ppl.registerActivate.skill.basic.errors.nameRequired", { defaultValue: "Skill Name is required." })
        : tr("ppl.registerActivate.basic.errors.nameRequired", { defaultValue: "Agent Name is required." });
    }
    if (!basicInfo.version.trim()) {
      errors.version = tr("ppl.registerActivate.basic.errors.versionRequired", { defaultValue: "Version is required." });
    } else if (!/^\d+\.\d+\.\d+$/.test(basicInfo.version.trim())) {
      errors.version = tr("ppl.registerActivate.basic.errors.versionFormat", { defaultValue: "Version must be in format 1.0.0." });
    } else if (isDeployedAgentMode(selectedMode) && isDeployedUpdateFlow) {
      const previousVersion = String(deployedUpdatePreviousVersion || "").trim();
      const autoVersion = String(deployedUpdateAutoVersion || "").trim();
      if (autoVersion && basicInfo.version.trim() !== autoVersion) {
        errors.version = tr("ppl.registerActivate.deployed.update.versionAutoManaged", {
          defaultValue: "Version is auto-managed by selected update type.",
        });
      } else if (previousVersion && basicInfo.version.trim() === previousVersion) {
        errors.version = tr("ppl.registerActivate.deployed.update.versionMustChange", {
          defaultValue: "Version must be different from the previous version.",
        });
      } else if (previousVersion && !isSemverGreater(basicInfo.version.trim(), previousVersion)) {
        errors.version = tr("ppl.registerActivate.deployed.update.versionMustIncrease", {
          defaultValue: "Version must be greater than the previous version.",
        });
      }
    }
    if (!basicInfo.description.trim()) {
      errors.description = tr("ppl.registerActivate.basic.errors.descriptionRequired", { defaultValue: "Description is required." });
    }
    if (!isDeployedAgentMode(selectedMode) && !basicInfo.domains.length) {
      errors.domains = tr("ppl.registerActivate.basic.errors.domainRequired", { defaultValue: "Select at least one domain." });
    }
    if (!basicInfo.departmentId) {
      errors.departmentId = tr("ppl.registerActivate.basic.errors.departmentRequired", { defaultValue: "Department is required." });
    }
    if (!basicInfo.capabilities.length) {
      errors.capabilities = tr("ppl.registerActivate.basic.errors.capabilitiesRequired", { defaultValue: "Add at least one capability." });
    } else if (isSkillSourceFlow) {
      const capabilityLengthError = getCapabilityLengthError(basicInfo.capabilities, tr);
      if (capabilityLengthError) {
        errors.capabilities = capabilityLengthError;
      }
    }
    applyDeployedAgentBasicTabValidation(errors, { selectedMode, basicInfo, tr, a2aConfigData });
    setBasicErrors(errors);
    if (Object.keys(errors).length > 0) {
      setTabErrorMessage(
        tr("ppl.registerActivate.basic.errors.tabError", { defaultValue: "Please fix the highlighted errors in Basic Info." })
      );
      toast({
        title: tr("ppl.registerActivate.basic.errors.toastTitle", { defaultValue: "Basic Info has validation errors" }),
        description: tr("ppl.registerActivate.common.validationToastDesc", { defaultValue: "Please review field-level messages and try again." }),
        variant: "destructive",
      });
      return false;
    }
    setTabErrorMessage("");
    return true;
  };
  const handleDocumentationUploadClick = (itemKey) => {
    if (itemKey !== "wiki") {
      toast({
        title: tr("common.upload", { defaultValue: "Upload" }),
        description: tr("ppl.registerActivate.catalogPolicy.docs.wikiOnlyUpload", {
          defaultValue: "File upload is currently enabled only for Wiki / Documentation.",
        }),
      });
      return;
    }
    if (documentationUploadMap[itemKey]) {
      toast({
        title: tr("ppl.registerActivate.catalogPolicy.docs.uploadSuccess", { defaultValue: "Already uploaded" }),
        description: tr("ppl.registerActivate.catalogPolicy.docs.alreadyUploadedDesc", {
          defaultValue: "This documentation file is already uploaded.",
        }),
      });
      return;
    }
    if (itemKey === "wiki" && !String(contributionId || "").trim()) {
      toast({
        title: tr("ppl.registerActivate.catalogPolicy.docs.errors.contributionMissing", { defaultValue: "Save contribution first" }),
        description: tr("ppl.registerActivate.catalogPolicy.docs.errors.contributionMissingDesc", {
          defaultValue: "Please save contribution before uploading Wiki documentation.",
        }),
        variant: "destructive",
      });
      return;
    }
    documentationInputRefs.current?.[itemKey]?.click();
  };
  const markDocumentationUploaded = (itemKey, value = true) => {
    setDocumentationUploadMap((prev) => ({ ...prev, [itemKey]: value }));
  };
  const setDocumentationUploading = (itemKey, value) => {
    setDocumentationUploadLoadingMap((prev) => ({ ...prev, [itemKey]: value }));
  };
  const handleDocumentationFileChange = async (itemKey, event) => {
    const selectedFile = event?.target?.files?.[0];
    if (event?.target) {
      event.target.value = "";
    }
    if (!selectedFile) return;
    if (itemKey !== "wiki") {
      markDocumentationUploaded(itemKey, true);
      toast({
        title: tr("common.upload", { defaultValue: "Upload" }),
        description: tr("ppl.registerActivate.catalogPolicy.docs.uploadQueued", {
          defaultValue: "File selected. API integration is currently enabled only for Wiki / Documentation.",
        }),
      });
      return;
    }
    const contributionIdString = String(
      (isPluginSourceFlow ? pluginContributionId : contributionId) || contributionId || ""
    ).trim();
    if (!contributionIdString) {
      markDocumentationUploaded(itemKey, false);
      toast({
        title: tr("ppl.registerActivate.catalogPolicy.docs.errors.contributionMissing", { defaultValue: "Save contribution first" }),
        description: tr("ppl.registerActivate.catalogPolicy.docs.errors.contributionMissingDesc", {
          defaultValue: "Contribution ID is required before uploading Wiki documentation.",
        }),
        variant: "destructive",
      });
      return;
    }
    const fileName = String(selectedFile.name || "").trim();
    const lowerFileName = fileName.toLowerCase();
    if (lowerFileName !== "wiki.txt") {
      markDocumentationUploaded(itemKey, false);
      toast({
        title: tr("ppl.registerActivate.catalogPolicy.docs.errors.invalidWikiFile", { defaultValue: "Invalid Wiki file" }),
        description: tr("ppl.registerActivate.catalogPolicy.docs.errors.invalidWikiFileDesc", {
          defaultValue: "Please upload a text file named exactly wiki.txt.",
        }),
        variant: "destructive",
      });
      return;
    }
    const fileText = await selectedFile.text();
    setDocumentationUploading(itemKey, true);
    markDocumentationUploaded(itemKey, false);
    try {
      const response = isPluginSourceFlow
        ? await runUploadPluginWiki({
          variables: {
            content: fileText,
            contributionId: contributionIdString,
          },
        })
        : await runUploadCatalogPolicies({
          variables: {
            fileName: "wiki.txt",
            policyType: "documentation",
            content: fileText,
            contributionId: contributionIdString,
          },
        });
      const payload = isPluginSourceFlow ? response?.data?.uploadPluginWiki : response?.data?.uploadCatalogPolicies;
      const isSuccess = Number(payload?.statusCode) === 200;
      if (!isSuccess) {
        toast({
          title: tr("ppl.registerActivate.catalogPolicy.docs.errors.uploadFailed", { defaultValue: "Wiki upload failed" }),
          description:
            payload?.statusMessage ||
            tr("ppl.registerActivate.catalogPolicy.docs.errors.uploadFailedDesc", {
              defaultValue: "Unable to upload wiki.txt. Please try again.",
            }),
          variant: "destructive",
        });
        return;
      }
      markDocumentationUploaded(itemKey, true);
      toast({
        title: tr("ppl.registerActivate.catalogPolicy.docs.uploadSuccess", { defaultValue: "Wiki uploaded successfully" }),
        description:
          payload?.statusDetails ||
          tr("ppl.registerActivate.catalogPolicy.docs.uploadSuccessDesc", {
            defaultValue: "wiki.txt has been uploaded.",
          }),
      });
    } catch (error) {
      markDocumentationUploaded(itemKey, false);
      toast({
        title: tr("ppl.registerActivate.catalogPolicy.docs.errors.uploadFailed", { defaultValue: "Wiki upload failed" }),
        description:
          String(error?.message || "").trim() ||
          tr("ppl.registerActivate.catalogPolicy.docs.errors.uploadFailedDesc", {
            defaultValue: "Unable to upload wiki.txt. Please try again.",
          }),
        variant: "destructive",
      });
    } finally {
      setDocumentationUploading(itemKey, false);
    }
  };
  const validateRoiTab = () => {
    const errors = {};
    const isPositiveNumber = (value) => {
      const parsed = Number.parseFloat(value);
      return Number.isFinite(parsed) && parsed > 0;
    };
    if (!roiValue.expectedBusinessOutcome.trim()) {
      errors.expectedBusinessOutcome = tr("ppl.registerActivate.roi.errors.expectedOutcomeRequired", { defaultValue: "Expected Business Outcome is required." });
    } else if (roiValue.expectedBusinessOutcome.trim().length < 10) {
      errors.expectedBusinessOutcome = tr("ppl.registerActivate.roi.errors.expectedOutcomeMin", { defaultValue: "Expected Business Outcome must be at least 10 characters." });
    }
    if (!roiValue.problemBeingSolved.trim()) {
      errors.problemBeingSolved = tr("ppl.registerActivate.roi.errors.problemRequired", { defaultValue: "Problem Being Solved is required." });
    } else if (roiValue.problemBeingSolved.trim().length < 10) {
      errors.problemBeingSolved = tr("ppl.registerActivate.roi.errors.problemMin", { defaultValue: "Problem Being Solved must be at least 10 characters." });
    }
    if (isDeployedAgentMode(selectedMode)) {
      Object.assign(errors, getDeployedAgentRoiFieldErrors(roiValue, tr));
      setRoiErrors(errors);
      if (Object.keys(errors).length > 0) {
        setTabErrorMessage(
          tr("ppl.registerActivate.roi.errors.tabError", { defaultValue: "Please fix the highlighted errors in ROI & Value." })
        );
        toast({
          title: tr("ppl.registerActivate.roi.errors.toastTitle", { defaultValue: "ROI & Value has validation errors" }),
          description: tr("ppl.registerActivate.common.validationToastDesc", { defaultValue: "Please review field-level messages and try again." }),
          variant: "destructive",
        });
        return false;
      }
      setTabErrorMessage("");
      return true;
    }
    if (!roiValue.timeSavedPerExecution) {
      errors.timeSavedPerExecution = tr("ppl.registerActivate.roi.errors.timeSavedRequired", { defaultValue: "Time Saved per Execution is required." });
    } else if (!isPositiveNumber(roiValue.timeSavedPerExecution)) {
      errors.timeSavedPerExecution = tr("ppl.registerActivate.common.errors.positiveNumber", { defaultValue: "Enter a valid positive number." });
    }
    if (!roiValue.costPerExecution) {
      errors.costPerExecution = tr("ppl.registerActivate.roi.errors.costRequired", { defaultValue: "Cost per Execution is required." });
    } else if (!isPositiveNumber(roiValue.costPerExecution)) {
      errors.costPerExecution = tr("ppl.registerActivate.common.errors.positiveNumber", { defaultValue: "Enter a valid positive number." });
    }
    if (!roiValue.executionsPerMonth) {
      errors.executionsPerMonth = tr("ppl.registerActivate.roi.errors.executionsRequired", { defaultValue: "Executions per month is required." });
    } else if (!isPositiveNumber(roiValue.executionsPerMonth)) {
      errors.executionsPerMonth = tr("ppl.registerActivate.common.errors.positiveNumber", { defaultValue: "Enter a valid positive number." });
    }
    if (!roiValue.monthlyManualEffort) {
      errors.monthlyManualEffort = tr("ppl.registerActivate.roi.errors.manualEffortRequired", { defaultValue: "Monthly Manual Effort is required." });
    } else if (!isPositiveNumber(roiValue.monthlyManualEffort)) {
      errors.monthlyManualEffort = tr("ppl.registerActivate.common.errors.positiveNumber", { defaultValue: "Enter a valid positive number." });
    }
    if (!roiValue.monthlyManualCost) {
      errors.monthlyManualCost = tr("ppl.registerActivate.roi.errors.manualCostRequired", { defaultValue: "Monthly Manual Cost is required." });
    } else if (!isPositiveNumber(roiValue.monthlyManualCost)) {
      errors.monthlyManualCost = tr("ppl.registerActivate.common.errors.positiveNumber", { defaultValue: "Enter a valid positive number." });
    }
    setRoiErrors(errors);
    if (Object.keys(errors).length > 0) {
      setTabErrorMessage(
        tr("ppl.registerActivate.roi.errors.tabError", { defaultValue: "Please fix the highlighted errors in ROI & Value." })
      );
      toast({
        title: tr("ppl.registerActivate.roi.errors.toastTitle", { defaultValue: "ROI & Value has validation errors" }),
        description: tr("ppl.registerActivate.common.validationToastDesc", { defaultValue: "Please review field-level messages and try again." }),
        variant: "destructive",
      });
      return false;
    }
    setTabErrorMessage("");
    return true;
  };
  const validateValidationTab = () => {
    if (isPluginSourceFlow) {
      setValidationErrors((prev) => ({ ...prev, audience: "", a2aCompliant: "", mcpCompliant: "" }));
      setTabErrorMessage("");
      return true;
    }
    const errors = {};
    if (!validationForm.audience.length) {
      errors.audience = tr("ppl.registerActivate.validation.errors.audienceRequired", { defaultValue: "Select at least one audience." });
    }
    // if (!isDeployedAgentMode(selectedMode)) {
    //   if (!validationForm.a2aCompliant) {
    //     errors.a2aCompliant = tr("ppl.registerActivate.validation.errors.a2aRequired", { defaultValue: "A2A Protocol Compliance is required." });
    //   }
    //   if (!validationForm.mcpCompliant) {
    //     errors.mcpCompliant = tr("ppl.registerActivate.validation.errors.mcpRequired", { defaultValue: "MCP Compliance is required." });
    //   }
    // }
    setValidationErrors(errors);
    if (Object.keys(errors).length > 0) {
      setTabErrorMessage(
        isDeployedAgentMode(selectedMode)
          ? tr("ppl.registerActivate.validation.errors.audienceTabError", {
            defaultValue: "Please fix the highlighted errors in Audience.",
          })
          : tr("ppl.registerActivate.validation.errors.tabError", { defaultValue: "Please fix the highlighted errors in Validation." })
      );
      toast({
        title: isDeployedAgentMode(selectedMode)
          ? tr("ppl.registerActivate.validation.errors.audienceToastTitle", { defaultValue: "Audience has validation errors" })
          : tr("ppl.registerActivate.validation.errors.toastTitle", { defaultValue: "Validation tab has validation errors" }),
        description: tr("ppl.registerActivate.common.validationToastDesc", { defaultValue: "Please review field-level messages and try again." }),
        variant: "destructive",
      });
      return false;
    }
    setTabErrorMessage("");
    return true;
  };
  validateBasicTabRef.current = validateBasicTab;
  validateRoiTabRef.current = validateRoiTab;
  validateValidationTabRef.current = validateValidationTab;
  const openValidationDialog = () => {
    setIsFinalManifestOpen(true);
  };
  const hydrateValidationManifestIfNeeded = async () => {
    const contributionIdRaw = String(contributionId || "").trim();
    const hasResumeValidateQuery = Boolean(String(encodedResumeValidateStateFromPath || "").trim());
    const shouldFetchManifestBeforePopup =
      Boolean(contributionIdRaw) &&
      isDashboardValidateResume &&
      hasResumeValidateQuery;
    if (!shouldFetchManifestBeforePopup) {
      return true;
    }
    hydratingCatalogPolicyManifestContributionIdsRef.current.add(contributionIdRaw);
    const manifestAssetFolder = selectedAssetType === "skill" ? "skill" : selectedAssetType === "plugin" ? "plugin" : "agent";
    const filePath = `contribution/${manifestAssetFolder}/${contributionIdRaw}/manifest/manifest.json`;
    try {
      const response = await fetchContributionManifestContent({
        variables: {
          filePath,
          fileName: "manifest.json",
        },
      });
      const payload = response?.data?.fetchDataHubFileContent;
      if (Number(payload?.statusCode) === 200) {
        const parsed = normalizeDeepJson(payload?.data);
        const manifest = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
        if (manifest) {
          setManifestData(manifest);
          setFinalManifest("");
          try {
            setManifestFileContent(JSON.stringify(manifest, null, 2));
          } catch {
            setManifestFileContent("");
          }
          applyManifestToFormState(manifest);
          const sourceFromManifest = extractSourceLocationFromManifest(manifest);
          setSavedSource((prev) => ({
            repoUrl: sourceFromManifest.repoUrl || prev.repoUrl,
            branch: sourceFromManifest.branch || prev.branch,
          }));
          hydratedCatalogPolicyManifestContributionIdsRef.current.add(contributionIdRaw);
        }
        return true;
      }
      toast({
        title: tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
        description:
          String(payload?.statusMessage || "").trim() ||
          tr("ppl.registerActivate.validation.failedDesc", { defaultValue: "Unable to run validation." }),
        variant: "destructive",
      });
      return false;
    } catch {
      toast({
        title: tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.validation.failedDesc", { defaultValue: "Unable to run validation." }),
        variant: "destructive",
      });
      return false;
    } finally {
      hydratingCatalogPolicyManifestContributionIdsRef.current.delete(contributionIdRaw);
    }
  };
  // setIsDataProductValidated(false);
  const handleValidateProceed = async () => {

    if (selectedAssetType === "dataproduct") {
      setIsDataProductValidated(false);
      const audienceValid = audienceValidationRef.current?.validateAudienceTab?.() ?? true;
      if (!audienceValid) {
        setActiveFormTab("audience");
        setTabErrorMessage("Please fix the highlighted errors in Audience Info.");
        return;
      }

      const governanceValid = governanceValidationRef.current?.validateGovernanceTab?.() ?? true;
      if (!governanceValid) {
        setActiveFormTab("governance");
        setTabErrorMessage("Please fix the error in the Governance section.");
        return;
      }

      const dataProductManifest =
        manifestData && typeof manifestData === "object" && !Array.isArray(manifestData)
          ? removeManifestCommentKeys(manifestData)
          : null;

      const normalizeGovernanceCredentialed = (value) => {
        const normalized = String(value ?? "").trim().toLowerCase();
        if (normalized === "yes" || normalized === "true") return "Yes";
        if (normalized === "no" || normalized === "false") return "No";
        return "";
      };

      const hasPiiSensitiveDataType = (sensitiveDataTypes) => {
        if (!Array.isArray(sensitiveDataTypes)) return false;
        return sensitiveDataTypes.some((entry) => String(entry || "").trim().toLowerCase().includes("pii"));
      };

      if (!dataProductManifest || Object.keys(dataProductManifest).length === 0) {
        toast({
          title: tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
          description: tr("ppl.registerActivate.validation.failedDesc", {
            defaultValue: "Unable to run validation.",
          }),
          variant: "destructive",
        });
        return;
      }

      const governance =
        dataProductManifest?.governance &&
          typeof dataProductManifest.governance === "object" &&
          !Array.isArray(dataProductManifest.governance)
          ? dataProductManifest.governance
          : {};
      const normalizedCredentialed = normalizeGovernanceCredentialed(governance?.credentialed);
      const hasPiiSensitive = hasPiiSensitiveDataType(governance?.sensitiveDataTypes);
      const dataProductOwnerEnterpriseId = String(governance?.dataProductOwnerEnterpriseId ?? "").trim();
      const dataOwnerEnterpriseId = String(governance?.dataOwnerEnterpriseId ?? "").trim();
      const dataStewardEnterpriseId = String(governance?.dataStewardEnterpriseId ?? "").trim();
      const lineageEntries = Array.isArray(dataProductManifest?.schema?.lineage)
        ? dataProductManifest.schema.lineage
        : [];

      const lineagePiiMissingHandlingIndexes = lineageEntries.reduce((acc, entry, index) => {
        const piiFlag = entry?.pii === true;
        const piiHandling = String(entry?.piiHandling ?? "").trim();
        if (piiFlag && !piiHandling) {
          acc.push(index + 1);
        }
        return acc;
      }, []);

      const blockers = [];
      if (!dataProductOwnerEnterpriseId && !dataOwnerEnterpriseId && !dataStewardEnterpriseId) {
        blockers.push("At least one ownership ID is required (Data Product Owner, Data Owner, or Data Steward).");
      }
      if (!normalizedCredentialed) {
        blockers.push("Governance credentialed is required and must be Yes or No.");
      }
      if (hasPiiSensitive && normalizedCredentialed !== "Yes") {
        blockers.push("Sensitive data includes PII, so governance credentialed must be Yes.");
      }
      if (hasPiiSensitive && lineagePiiMissingHandlingIndexes.length > 0) {
        blockers.push(
          `PII lineage entries require piiHandling. Missing piiHandling in lineage row(s): ${lineagePiiMissingHandlingIndexes.join(", ")}.`
        );
      }

      if (blockers.length > 0) {
        const shouldFocusSchema = hasPiiSensitive && lineagePiiMissingHandlingIndexes.length > 0;
        setActiveFormTab(shouldFocusSchema ? "schema" : "governance");
        setTabErrorMessage("Please fix the error in the Governance section.");
        toast({
          title: tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
          description: blockers.join(" "),
          variant: "destructive",
        });
        return;
      }

      const normalizedDataProductManifest = {
        ...dataProductManifest,
        governance: {
          ...governance,
          credentialed: normalizedCredentialed,
        },
      };

      const collectManifestFieldPaths = (value, parentPath = "") => {
        if (Array.isArray(value)) {
          if (!value.length) return [parentPath || "(root)"];
          return value.flatMap((entry, index) =>
            collectManifestFieldPaths(entry, `${parentPath}[${index}]`)
          );
        }
        if (value && typeof value === "object") {
          const entries = Object.entries(value);
          if (!entries.length) return [parentPath || "(root)"];
          return entries.flatMap(([key, entryValue]) => {
            const nextPath = parentPath ? `${parentPath}.${key}` : key;
            return collectManifestFieldPaths(entryValue, nextPath);
          });
        }
        return [parentPath || "(root)"];
      };

      let manifestText = "";
      try {
        manifestText = JSON.stringify(normalizedDataProductManifest, null, 2);
      } catch {
        toast({
          title: tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
          description: tr("ppl.registerActivate.validation.failedDesc", {
            defaultValue: "Unable to run validation.",
          }),
          variant: "destructive",
        });
        return;
      }

      let manifestFile;
      try {
        manifestFile = new File([manifestText], "dataproduct-manifest.json", {
          type: "application/json",
        });
      } catch {
        toast({
          title: tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
          description: tr("ppl.registerActivate.validation.failedDesc", {
            defaultValue: "Unable to run validation.",
          }),
          variant: "destructive",
        });
        return;
      }

      const { catalogIds, catalogDataIds } = resolveCatalogFromSelectedMap();
      const payloadPreview = {
        catalog: catalogIds,
        catalogData: catalogDataIds,
        department: String(selectedDepartmentApiId),
        description: String(
          dataProductManifest?.description ??
          dataProductManifest?.basic?.description ??
          dataProductManifest?.basic_info?.description ??
          ""
        ).trim(),
        name: String(
          dataProductManifest?.name ??
          dataProductManifest?.stepName ??
          dataProductManifest?.basic?.name ??
          dataProductManifest?.basic_info?.name ??
          ""
        ).trim(),
        type: "dataproduct",
        version: "1.0.0",
        domain: [6],
        usage: "",
      };


      try {
        const { data, error: gqlError } = await runValidateDataProductManifest({
          variables: {
            manifestFile,
          },
        });

        if (gqlError) {
          toast({
            title: tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
            description:
              String(gqlError?.message || "").trim() ||
              tr("ppl.registerActivate.validation.failedDesc", {
                defaultValue: "Unable to run validation.",
              }),
            variant: "destructive",
          });
          return;
        }

        const payload = data?.validateDataSkillsManifest;
        const statusCode = Number(payload?.statusCode);
        const statusMessage =
          String(payload?.statusMessage || "").trim() ||
          tr("ppl.registerActivate.validation.failedDesc", {
            defaultValue: "Unable to run validation.",
          });

        if (!payload || Number.isNaN(statusCode)) {
          toast({
            title: tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
            description: tr("ppl.registerActivate.validation.failedDesc", {
              defaultValue: "Unable to run validation.",
            }),
            variant: "destructive",
          });
          return;
        }

        if (statusCode === 200) {
          const toSafeText = (value) =>
            String(value == null ? "" : value)
              .replace(/[{}]/g, "")
              .trim();

          let responseData = payload?.data;
          if (typeof responseData === "string") {
            try {
              responseData = JSON.parse(responseData);
            } catch {
              responseData = { summary: responseData };
            }
          }

          const normalizedData =
            responseData && typeof responseData === "object" && !Array.isArray(responseData)
              ? responseData
              : {};

          let rawFindings = normalizedData.findings;
          if (typeof rawFindings === "string") {
            try {
              rawFindings = JSON.parse(rawFindings);
            } catch {
              rawFindings = [{ message: rawFindings }];
            }
          }
          if (rawFindings && !Array.isArray(rawFindings)) {
            rawFindings = [rawFindings];
          }

          const findings = (Array.isArray(rawFindings) ? rawFindings : [])
            .map((finding) => {
              if (typeof finding === "string") {
                return {
                  severityLevel: "",
                  manifestField: "",
                  message: toSafeText(finding),
                  suggestedFix: "",
                };
              }
              if (!finding || typeof finding !== "object") return null;
              return {
                severityLevel: toSafeText(finding["Severity Level"] ?? finding.severityLevel ?? finding.severity),
                manifestField: toSafeText(finding["Manifest Field"] ?? finding.manifestField ?? finding.fieldPath),
                message: toSafeText(finding["Message"] ?? finding.message),
                suggestedFix: toSafeText(finding["Suggested Fix"] ?? finding.suggestedFix),
              };
            })
            .filter((finding) => finding && (finding.severityLevel || finding.manifestField || finding.message || finding.suggestedFix));

          setValidationResponseData({
            outcome: toSafeText(normalizedData.outcome),
            summary: toSafeText(normalizedData.summary),
            riskLevel: toSafeText(normalizedData.riskLevel),
            findings,
          });
          setIsDataProductValidated(true);
          setIsFinalManifestOpen(false);
          setIsValidationResponseOpen(true);
          return;
        }

        // const parsed =
        //       typeof statusMessage === "string"
        //         ? JSON.parse(statusMessage)
        //         : statusMessage;

        //   const formattedMessage = parsed
        //   .map(item => 
        //     `[${item.severity}] ${item.fieldPath}: ${item.message}\nFix: ${item.suggestedFix}`
        //   )
        //   .join("\n\n");

        toast({
          title: tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
          description: statusMessage,
          variant: "destructive",
        });
      } catch (error) {
        toast({
          title: tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
          description:
            String(error?.message || "").trim() ||
            tr("ppl.registerActivate.validation.failedDesc", {
              defaultValue: "Unable to run validation.",
            }),
          variant: "destructive",
        });
      }
      return;
    }
    if (isPluginSourceFlow) {
      setPluginValidationResult({
        statusCode: null,
        status: "in_progress",
        statusMessage: tr("ppl.registerActivate.validationResults.inProgress", { defaultValue: "Validation in progress" }),
        result: "",
        platform: "",
        platformCompatible: null,
        validationReport: "",
        manifest: "",
        components: [],
        warnings: [],
        failures: [],
        errorLines: [],
      });
    }
    const isManifestReady = await hydrateValidationManifestIfNeeded();
    if (!isManifestReady) return;
    const useManifestDrivenResume =
      isDashboardValidateResume &&
      Boolean(String(encodedResumeValidateStateFromPath || "").trim());
    const manifestDrivenValidation = extractValidationPayloadFromManifest(manifestData, departmentApiOptions);
    const resolvedRepoUrl =
      (useManifestDrivenResume ? manifestDrivenValidation.repoUrl : "") ||
      String(savedSource.repoUrl || "").trim();
    const resolvedBranch =
      (useManifestDrivenResume ? manifestDrivenValidation.branch : "") ||
      String(savedSource.branch || "").trim();
    if (!contributionId || !resolvedRepoUrl || !resolvedBranch) return;
    const validateAgentId = Number(agentId);
    if (!Number.isFinite(validateAgentId) || validateAgentId <= 0) {
      toast({
        title: tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.validation.missingAgentDesc", {
          defaultValue: "Unable to identify agent for validation.",
        }),
        variant: "destructive",
      });
      return;
    }
    const validators = [...new Set(
      (selectedAudienceChecks.length ? selectedAudienceChecks : normalizedChecks)
        .map((check) => String(check?.name || "").trim())
        .filter(Boolean)
    )];
    const resolvedValidators =
      useManifestDrivenResume && manifestDrivenValidation.validators.length > 0
        ? manifestDrivenValidation.validators
        : validators;
    const resolvedDomains =
      useManifestDrivenResume && manifestDrivenValidation.domains.length > 0
        ? manifestDrivenValidation.domains
        : selectedDomainNames;
    const resolvedDepartmentId =
      useManifestDrivenResume && Number.isFinite(Number(manifestDrivenValidation.departmentId))
        ? Number(manifestDrivenValidation.departmentId)
        : selectedDepartmentApiId;
    const resolvedCreatedBy = String(user || "").trim() || "unknown";
    if (isSkillSourceFlow) {
      if (!Number.isFinite(validateAgentId) || validateAgentId <= 0) {
        toast({
          title: tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
          description: tr("ppl.registerActivate.validation.missingAgentDesc", {
            defaultValue: "Unable to identify agent for validation.",
          }),
          variant: "destructive",
        });
        return;
      }
      setValidationComplete(true);
      setIsFinalManifestOpen(false);
      setIsValidating(true);
      setSkillValidationResult({
        status: "in_progress",
        message: tr("ppl.registerActivate.validationResults.inProgress", { defaultValue: "Validation in progress" }),
        result: "",
        violations: [],
      });
      const encryptedContributionId = encodeContributionIdForUrl(String(contributionId));
      navigate(`${contributeBasePath}/asset/${sourceLikeAssetType}/catalog/sourcecode/validation:${encodeURIComponent(encryptedContributionId)}`);
      try {
        const response = await runValidateSkillContribution({
          variables: {
            skillId: Number(validateAgentId),
          },
        });
        const payload = response?.data?.validateSkillContribution;
        const resultText = String(payload?.result || "").trim().toLowerCase();
        const parsedViolations = (() => {
          if (Array.isArray(payload?.violations)) {
            return payload.violations
              .map((violation) => ({
                section: String(violation?.section || "").trim(),
                message: String(violation?.message || "").trim(),
              }))
              .filter((violation) => violation.section || violation.message);
          }
          if (typeof payload?.violations === "string") {
            try {
              const parsed = JSON.parse(payload.violations);
              return Array.isArray(parsed)
                ? parsed
                  .map((violation) => ({
                    section: String(violation?.section || "").trim(),
                    message: String(violation?.message || "").trim(),
                  }))
                  .filter((violation) => violation.section || violation.message)
                : [];
            } catch {
              return [];
            }
          }
          return [];
        })();
        const isPassed =
          payload?.statusCode === 200 &&
          ["pass", "passed", "success", "true", "ok"].some((token) => resultText.includes(token));
        setSkillValidationResult({
          status: isPassed ? "passed" : "failed",
          message: String(payload?.statusMessage || "").trim() ||
            (parsedViolations[0]?.message
              ? String(parsedViolations[0].message).trim()
              : tr("ppl.registerActivate.validation.failedDesc", { defaultValue: "Unable to run validation." })),
          result: String(payload?.result || "").trim(),
          violations: parsedViolations,
        });
      } catch (error) {
        setSkillValidationResult({
          status: "failed",
          message:
            String(error?.message || "").trim() ||
            tr("ppl.registerActivate.validation.failedDesc", { defaultValue: "Unable to run validation." }),
          result: "",
          violations: [],
        });
      } finally {
        setIsValidating(false);
      }
      return;
    }
    setIsValidating(true);
    try {
      const response = await runValidateContribution({
        variables: {
          branch: resolvedBranch,
          contributionAsset: selectedMode === "sourcecode" ? "source_code" : "packaged",
          contributionId,
          createdBy: resolvedCreatedBy,
          domains: resolvedDomains,
          repoUrl: resolvedRepoUrl,
          validators: resolvedValidators,
          departmentId: resolvedDepartmentId,
          agentId: validateAgentId,
        },
      });
      const payload = response?.data?.validateContribution;
      if (payload?.statusCode === 200) {
        if (isPluginSourceFlow) {
          setPluginValidationResult({
            status: "passed",
            statusMessage: String(payload?.statusMessage || "").trim() || tr("ppl.registerActivate.mcp.validateConnection.successTitle", { defaultValue: "Validation passed" }),
            errorLines: [],
          });
        }
        const encryptedContributionId = encodeContributionIdForUrl(String(contributionId));
        setValidationComplete(true);
        setIsFinalManifestOpen(false);
        navigate(`${contributeBasePath}/asset/${sourceLikeAssetType}/catalog/sourcecode/validation:${encodeURIComponent(encryptedContributionId)}`);
        return;
      }
      const statusMessage = String(payload?.statusMessage || "");
      const isNoComplianceConfigured =
        payload?.statusCode === 404 &&
        statusMessage.toLowerCase().includes("no compliance checks configured");
      if (isNoComplianceConfigured) {
        setIsFinalManifestOpen(false);
        toast({
          title: tr("ppl.registerActivate.save.savedTitle", { defaultValue: "Contribution registered successfully" }),
          description: tr("ppl.registerActivate.save.savedDesc", { defaultValue: "Contribution registered successfully." }),
        });
        navigate(`${contributeBasePath}/dashboard`);
        return;
      }
      toast({
        title: tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
        description: statusMessage || tr("ppl.registerActivate.validation.failedDesc", { defaultValue: "Unable to run validation." }),
        variant: "destructive",
      });
      if (isPluginSourceFlow) {
        const errorLines = String(statusMessage || "")
          .split(/\r?\n|;\s+/)
          .map((line) => String(line || "").trim())
          .filter(Boolean);
        setPluginValidationResult({
          status: "failed",
          statusMessage: statusMessage || tr("ppl.registerActivate.validation.failedDesc", { defaultValue: "Unable to run validation." }),
          errorLines,
        });
      }
    } catch (error) {
      toast({
        title: tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
        description:
          String(error?.message || "").trim() ||
          tr("ppl.registerActivate.validation.failedDesc", { defaultValue: "Unable to run validation." }),
        variant: "destructive",
      });
      if (isPluginSourceFlow) {
        const fallbackMessage =
          String(error?.message || "").trim() ||
          tr("ppl.registerActivate.validation.failedDesc", { defaultValue: "Unable to run validation." });
        setPluginValidationResult({
          status: "failed",
          statusMessage: fallbackMessage,
          errorLines: [fallbackMessage],
        });
      }
    } finally {
      setIsValidating(false);
    }
  };
  //Api call to savedataproduct contribution: After getting statuscode===200 from the validation api
  const handleSubmitDataProductContribution = async () => {
    try {
      if (saveDataProductContributionLoading || addDataProductManifestToObjectStoreLoading) {
        return;
      }

      const dataProductManifest =
        manifestData && typeof manifestData === "object" && !Array.isArray(manifestData)
          ? removeManifestCommentKeys(manifestData)
          : null;

      if (!dataProductManifest || Object.keys(dataProductManifest).length === 0) {
        setDataProductSaveDialog({
          title: "Data Product Submission Failed",
          message: "DataProduct failed to get added. Final manifest is missing.",
          isError: true,
        });
        setIsDataProductSaveDialogOpen(true);
        return;
      }

      let serializedManifest = "";
      try {
        serializedManifest = JSON.stringify(dataProductManifest);
      } catch {
        setDataProductSaveDialog({
          title: "Data Product Submission Failed",
          message: "DataProduct failed to get added. Unable to serialize final manifest.",
          isError: true,
        });
        setIsDataProductSaveDialogOpen(true);
        return;
      }

      if (!serializedManifest) {
        setDataProductSaveDialog({
          title: "Data Product Submission Failed",
          message: "DataProduct failed to get added. Final manifest serialization returned empty payload.",
          isError: true,
        });
        setIsDataProductSaveDialogOpen(true);
        return;
      }

      const { catalogIds, catalogDataIds } = resolveCatalogFromSelectedMap();
      const { catalogId: manifestCatalogId, catalogDataId: manifestCatalogDataId } = resolveCatalogFromManifestBasicInfo();
      const fallbackCatalogIdsFromSelection = Object.keys(selectedCatalogMap || {})
        .map((sectionId) => Number.parseInt(String(sectionId || ""), 10))
        .filter(Number.isFinite);
      const fallbackCatalogDataIdsFromSelection = Object.values(selectedCatalogMap || {})
        .flatMap((items) => (Array.isArray(items) ? items : []))
        .map((itemId) => Number.parseInt(String(itemId || ""), 10))
        .filter(Number.isFinite);
      const resolvedCatalogIds =
        Array.isArray(catalogIds) && catalogIds.length > 0
          ? catalogIds
          : [
            ...new Set([
              ...fallbackCatalogIdsFromSelection,
              ...(Number.isFinite(manifestCatalogId) ? [manifestCatalogId] : []),
            ]),
          ];
      const resolvedCatalogDataIds =
        Array.isArray(catalogDataIds) && catalogDataIds.length > 0
          ? catalogDataIds
          : [
            ...new Set([
              ...fallbackCatalogDataIdsFromSelection,
              ...(Number.isFinite(manifestCatalogDataId) ? [manifestCatalogDataId] : []),
            ]),
          ];

      const manifestDepartmentRaw =
        dataProductManifest?.department ??
        dataProductManifest?.departmentId ??
        dataProductManifest?.basic?.department ??
        dataProductManifest?.basic?.departmentId ??
        dataProductManifest?.basic_info?.department ??
        dataProductManifest?.basic_info?.departmentId ??
        "";
      const resolvedDepartmentRaw = String(
        selectedDepartmentApiId ??
        parsedCatalogDepartmentId ??
        basicInfo?.departmentId ??
        catalogDepartmentId ??
        manifestDepartmentRaw ??
        ""
      ).trim();
      const resolvedDepartment = Number.parseInt(resolvedDepartmentRaw, 10);

      const manifestDomainValues = Array.isArray(dataProductManifest?.domain)
        ? dataProductManifest.domain
        : [];
      const basicDomainValues = Array.isArray(basicInfo?.domains) ? basicInfo.domains : [];
      const domainSource = basicDomainValues.length > 0 ? basicDomainValues : manifestDomainValues;
      const resolvedDomain = domainSource
        .map((value) => {
          const asNumber = Number.parseInt(String(value || "").trim(), 10);
          if (Number.isFinite(asNumber)) return asNumber;
          const byName = domainApiOptions.find(
            (domainOption) => String(domainOption?.domainName || "").trim().toLowerCase() === String(value || "").trim().toLowerCase()
          );
          const byNameId = Number.parseInt(String(byName?.domainId || ""), 10);
          return Number.isFinite(byNameId) ? byNameId : null;
        })
        .filter(Number.isFinite);

      const resolvedDescription = String(
        dataProductManifest?.description ??
        dataProductManifest?.basic?.description ??
        dataProductManifest?.basic_info?.description ??
        ""
      ).trim();
      const resolvedName = String(
        dataProductManifest?.name ??
        dataProductManifest?.stepName ??
        dataProductManifest?.basic?.name ??
        dataProductManifest?.basic_info?.name ??
        ""
      ).trim();
      const resolvedVersion = String(dataProductManifest?.version ?? "1.0.0").trim() || "1.0.0";
      const usageSource =
        dataProductManifest?.usage ??
        dataProductManifest?.basic?.usage ??
        dataProductManifest?.basic_info?.usage ??
        { rating: "4.2" };
      const resolvedUsage = (() => {
        if (usageSource == null) return null;
        if (typeof usageSource === "string") {
          const trimmed = usageSource.trim();
          if (!trimmed) return null;
          try {
            JSON.parse(trimmed);
            return trimmed;
          } catch {
            return JSON.stringify({ value: trimmed });
          }
        }
        if (typeof usageSource === "object") {
          try {
            return JSON.stringify(usageSource);
          } catch {
            return null;
          }
        }
        return null;
      })();

      if (
        resolvedCatalogIds.length === 0 ||
        resolvedCatalogDataIds.length === 0 ||
        !Number.isFinite(resolvedDepartment) ||
        !resolvedName ||
        !resolvedDescription
      ) {
        const missingParams = [];
        if (resolvedCatalogIds.length === 0) missingParams.push("catalog");
        if (resolvedCatalogDataIds.length === 0) missingParams.push("catalogData");
        if (!Number.isFinite(resolvedDepartment)) missingParams.push("department");
        if (!resolvedName) missingParams.push("name");
        if (!resolvedDescription) missingParams.push("description");

        setDataProductSaveDialog({
          title: "Data Product Submission Failed",
          message: `DataProduct failed to get added. Missing required input: ${missingParams.join(", ")}.`,
          isError: true,
        });
        setIsDataProductSaveDialogOpen(true);
        return;
      }

      const payload = {
        catalog: resolvedCatalogIds,
        catalogData: resolvedCatalogDataIds,
        department: resolvedDepartment,
        description: resolvedDescription,
        name: resolvedName,
        type: "dataproduct",
        version: resolvedVersion,
        domain: resolvedDomain,
        usage: resolvedUsage,
      };

      const saveResponse = await saveDataProductContribution({
        variables: payload,
      });

      const savePayload = saveResponse?.data?.saveDataProductContribution;
      if (!savePayload) {
        setDataProductSaveDialog({
          title: "Data Product Submission Failed",
          message: "DataProduct failed to get added. Save response is missing.",
          isError: true,
        });
        setIsDataProductSaveDialogOpen(true);
        return;
      }

      const saveStatusCode = Number(savePayload?.statusCode);
      if (saveStatusCode !== 200) {
        const errorMessage =
          String(savePayload?.statusDetails || "").trim() ||
          String(savePayload?.statusMessage || "").trim() ||
          "Data Product Submission Failed. Please try again.";
        setDataProductSaveDialog({
          title: "Data Product Submission Failed",
          message: errorMessage,
          isError: true,
        });
        setIsDataProductSaveDialogOpen(true);
        return;
      }

      const contributionId = String(savePayload?.contributionId ?? "").trim();
      const parsedDataProductId = Number.parseInt(String(savePayload?.dataProductId ?? "").trim(), 10);
      if (!contributionId || !Number.isFinite(parsedDataProductId)) {
        setDataProductSaveDialog({
          title: "Data Product Submission Failed",
          message: "DataProduct failed to get added. Save response does not include contributionId or dataProductId.",
          isError: true,
        });
        setIsDataProductSaveDialogOpen(true);
        return;
      }

      let objectStoreResponse;
      try {
        objectStoreResponse = await addDataProductManifestToObjectStore({
          variables: {
            assetType: "dataproduct",
            contributionId,
            dataProductId: parsedDataProductId,
            manifest: serializedManifest,
          },
        });
      } catch (objectStoreError) {
        setDataProductSaveDialog({
          title: "Data Product Submission Failed",
          message:
            String(objectStoreError?.message || "").trim() ||
            "DataProduct failed to get added.",
          isError: true,
        });
        setIsDataProductSaveDialogOpen(true);
        return;
      }

      const objectStorePayload = objectStoreResponse?.data?.addDataProductManifestToObjectStore;
      if (!objectStorePayload) {
        setDataProductSaveDialog({
          title: "Data Product Submission Failed",
          message: "DataProduct failed to get added. Object store response is missing.",
          isError: true,
        });
        setIsDataProductSaveDialogOpen(true);
        return;
      }

      const objectStoreStatusCode = Number(objectStorePayload?.statusCode);
      if (objectStoreStatusCode !== 200) {
        setDataProductSaveDialog({
          title: "Data Product Submission Failed",
          message:
            String(objectStorePayload?.statusMessage || objectStorePayload?.statusDetails || "").trim() ||
            "DataProduct failed to get added.",
          isError: true,
        });
        setIsDataProductSaveDialogOpen(true);
        return;
      }

      setDataProductSaveDialog({
        title: "Data Product Added",
        message: "DataProduct must be added successfully.",
        isError: false,
      });
      setIsDataProductSaveDialogOpen(true);
      setIsDataProductValidated(false);
      navigate(`${contributeBasePath}/dashboard`);
    } catch (error) {
      setDataProductSaveDialog({
        title: "Data Product Submission Failed",
        message:
          String(error?.message || "").trim() ||
          "DataProduct failed to get added.",
        isError: true,
      });
      setIsDataProductSaveDialogOpen(true);
    }
  };
  const handleSubmitReview = async () => {
    const validationData = validatorStatusResponse?.fetchValidatorStatus?.data;
    const sourceFromManifest = extractSourceLocationFromManifest(manifestData || {});
    // Prioritize server-fetched validation context for the selected contribution
    // to avoid stale values from local form state.
    const resolvedAgentId = validationData?.agentId ?? agentId;
    const resolvedBranch = validationData?.branch || savedSource.branch || sourceFromManifest.branch || "";
    const resolvedName =
      validationData?.name ||
      basicInfo.name ||
      String(manifestData?.stepName || manifestData?.name || "").trim() ||
      "";
    const reviewAgentId = Number(resolvedAgentId);

    if (!Number.isFinite(reviewAgentId) || reviewAgentId <= 0) {
      toast({
        title: tr("ppl.registerActivate.review.failedTitle", { defaultValue: "Review failed" }),
        description: tr("ppl.registerActivate.review.missingAgentDesc", {
          defaultValue: "Unable to identify agent for review submission.",
        }),
        variant: "destructive",
      });
      return;
    }
    try {
      const response = await runReviewContribution({
        variables: {
          agentId: reviewAgentId,
          branch: resolvedBranch,
          name: resolvedName,
        },
      });
      const payload = response?.data?.reviewContribution;
      if (payload?.statusCode === 200) {
        const toastRef = toast({
          title: tr("ppl.registerActivate.review.submittedTitle", { defaultValue: "Review submitted" }),
          description: payload?.statusMessage || tr("ppl.registerActivate.review.submittedDesc", { defaultValue: "Submitted for review." }),
          duration: 2000,
        });
        setTimeout(() => {
          toastRef.dismiss();
          navigate(`${contributeBasePath}/dashboard`);
        }, 2100);
      } else {
        toast({
          title: tr("ppl.registerActivate.review.failedTitle", { defaultValue: "Review failed" }),
          description: payload?.statusMessage || tr("ppl.registerActivate.review.failedDesc", { defaultValue: "Unable to submit review." }),
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: tr("ppl.registerActivate.review.failedTitle", { defaultValue: "Review failed" }),
        description:
          String(error?.message || "").trim() ||
          tr("ppl.registerActivate.review.failedDesc", { defaultValue: "Unable to submit review." }),
        variant: "destructive",
      });
    }
  };
  const handleSubmitSkillReview = async () => {
    const reviewSkillId = Number(agentId);
    if (!Number.isFinite(reviewSkillId) || reviewSkillId <= 0) {
      toast({
        title: tr("ppl.registerActivate.review.failedTitle", { defaultValue: "Review failed" }),
        description: tr("ppl.registerActivate.review.failedDesc", { defaultValue: "Unable to submit review." }),
        variant: "destructive",
      });
      return;
    }
    try {
      const response = await runReviewSkillContribution({
        variables: {
          skillId: reviewSkillId,
        },
      });
      const payload = response?.data?.reviewSkillContribution;
      if (Number(payload?.statusCode) !== 200) {
        toast({
          title: tr("ppl.registerActivate.review.failedTitle", { defaultValue: "Review failed" }),
          description: payload?.statusMessage || tr("ppl.registerActivate.review.failedDesc", { defaultValue: "Unable to submit review." }),
          variant: "destructive",
        });
        return;
      }
      const toastRef = toast({
        title: tr("ppl.registerActivate.review.submittedTitle", { defaultValue: "Review submitted" }),
        description: payload?.statusMessage || tr("ppl.registerActivate.review.submittedDesc", { defaultValue: "Submitted for review." }),
        duration: 2000,
      });
      setTimeout(() => {
        toastRef.dismiss();
        navigate(`${contributeBasePath}/dashboard?assetType=skill`);
      }, 2100);
    } catch (error) {
      toast({
        title: tr("ppl.registerActivate.review.failedTitle", { defaultValue: "Review failed" }),
        description:
          String(error?.message || "").trim() ||
          tr("ppl.registerActivate.review.failedDesc", { defaultValue: "Unable to submit review." }),
        variant: "destructive",
      });
    }
  };
  const handleValidatePluginConnection = async () => {
    if (isPluginValidationLocked) return;
    const reviewPluginId = Number(pluginId ?? agentId);
    const repositoryUrl = String(savedSource.repoUrl || "").trim();
    const branch = String(savedSource.branch || "").trim();
    const platform = String(basicInfo.platform || "").trim();
    const platformForValidation = platform.toLowerCase();
    if (!Number.isFinite(reviewPluginId) || reviewPluginId <= 0) {
      toast({
        title: tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.validation.missingAgentDesc", {
          defaultValue: "Unable to identify plugin for validation.",
        }),
        variant: "destructive",
      });
      return;
    }
    if (!repositoryUrl || !branch) {
      toast({
        title: tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.validation.failedDesc", {
          defaultValue: "Repository URL or branch is missing.",
        }),
        variant: "destructive",
      });
      return;
    }
    if (!platform) {
      toast({
        title: tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.plugin.basic.errors.platformRequired", { defaultValue: "Platform is required." }),
        variant: "destructive",
      });
      return;
    }
    try {
      const response = await runValidatePluginContribution({
        variables: {
          branch,
          pluginId: reviewPluginId,
          platform: platformForValidation,
          repositoryUrl,
        },
      });
      const payload = response?.data?.validatePluginContribution;
      const statusCode = Number(payload?.statusCode);
      const statusMessage =
        String(payload?.statusMessage || "").trim() ||
        tr("ppl.registerActivate.validation.failedDesc", { defaultValue: "Unable to run validation." });
      const resultText = String(payload?.result || "").trim();
      const resultNormalized = resultText.toLowerCase();
      const platformCompatible =
        payload?.platformCompatible === true ||
        String(payload?.platformCompatible || "").trim().toLowerCase() === "true";
      const failureLines = (Array.isArray(payload?.failures) ? payload.failures : [])
        .map((entry) => String(entry?.message || "").trim())
        .filter(Boolean);
      const failures = Array.isArray(payload?.failures) ? payload.failures : [];
      const success =
        statusCode === 200 &&
        resultNormalized === "ready" &&
        failures.length === 0;
      const manifestFromResponse = (() => {
        if (typeof payload?.manifest === "string") return payload.manifest;
        if (payload?.manifest && typeof payload.manifest === "object") {
          try {
            return JSON.stringify(payload.manifest, null, 2);
          } catch {
            return "";
          }
        }
        return "";
      })();
      setPluginValidationResult({
        statusCode: Number.isFinite(statusCode) ? statusCode : null,
        status: success ? "passed" : "failed",
        statusMessage,
        result: resultText,
        platform: String(payload?.platform || "").trim(),
        platformCompatible: platformCompatible,
        validationReport: String(payload?.validationReport || "").trim(),
        manifest: manifestFromResponse,
        components: Array.isArray(payload?.components) ? payload.components : [],
        warnings: Array.isArray(payload?.warnings) ? payload.warnings : [],
        failures,
        errorLines: failureLines,
      });
      if (manifestFromResponse) {
        setFinalManifest(manifestFromResponse);
      }
      setIsPluginValidationLocked(true);
      toast({
        title: success
          ? tr("ppl.registerActivate.mcp.validateConnection.successTitle", { defaultValue: "Validation passed" })
          : tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
        description: statusMessage,
        variant: success ? "default" : "destructive",
      });
    } catch (error) {
      const message =
        String(error?.message || "").trim() ||
        tr("ppl.registerActivate.validation.failedDesc", { defaultValue: "Unable to run validation." });
      setPluginValidationResult({
        statusCode: null,
        status: "failed",
        statusMessage: message,
        result: "",
        platform: platform,
        platformCompatible: false,
        validationReport: "",
        manifest: "",
        components: [],
        warnings: [],
        failures: [],
        errorLines: [message],
      });
      setIsPluginValidationLocked(true);
      toast({
        title: tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
        description: message,
        variant: "destructive",
      });
    }
  };
  const handleSubmitPluginReview = async () => {
    const reviewPluginId = Number(pluginId ?? agentId);
    if (!Number.isFinite(reviewPluginId) || reviewPluginId <= 0) {
      toast({
        title: tr("ppl.registerActivate.review.failedTitle", { defaultValue: "Review failed" }),
        description: tr("ppl.registerActivate.review.failedDesc", { defaultValue: "Unable to submit review." }),
        variant: "destructive",
      });
      return;
    }
    try {
      const response = await runReviewPluginContribution({
        variables: {
          pluginId: reviewPluginId,
        },
      });
      const payload = response?.data?.reviewPluginContribution;
      if (Number(payload?.statusCode) !== 200) {
        toast({
          title: tr("ppl.registerActivate.review.failedTitle", { defaultValue: "Review failed" }),
          description: payload?.statusMessage || tr("ppl.registerActivate.review.failedDesc", { defaultValue: "Unable to submit review." }),
          variant: "destructive",
        });
        return;
      }
      setIsFinalManifestOpen(false);
      const toastRef = toast({
        title: tr("ppl.registerActivate.review.submittedTitle", { defaultValue: "Review submitted" }),
        description: payload?.statusMessage || tr("ppl.registerActivate.review.submittedDesc", { defaultValue: "Submitted for review." }),
        duration: 2000,
      });
      setTimeout(() => {
        toastRef.dismiss();
        navigate(`${contributeBasePath}/dashboard?assetType=plugin`);
      }, 2100);
    } catch (error) {
      toast({
        title: tr("ppl.registerActivate.review.failedTitle", { defaultValue: "Review failed" }),
        description:
          String(error?.message || "").trim() ||
          tr("ppl.registerActivate.review.failedDesc", { defaultValue: "Unable to submit review." }),
        variant: "destructive",
      });
    }
  };
  const fetchPluginFinalManifestForPopup = async () => {
    if (!isPluginSourceFlow) return;
    if (isPluginFinalManifestLoading) return;
    const pluginContributionIdRaw = String(pluginContributionId || contributionId || "").trim();
    if (!pluginContributionIdRaw) {
      setPluginFinalManifestFetchError(
        tr("ppl.registerActivate.finalManifest.pluginFetchFailed", {
          defaultValue: "Unable to load final manifest for this plugin contribution.",
        })
      );
      return;
    }
    setIsPluginFinalManifestLoading(true);
    setPluginFinalManifestFetchError("");
    try {
      const response = await fetchContributionManifestContent({
        variables: {
          filePath: `contribution/plugin/${pluginContributionIdRaw}/manifest/manifest.json`,
          fileName: "manifest.json",
        },
      });
      const payload = response?.data?.fetchDataHubFileContent;
      if (Number(payload?.statusCode) !== 200) {
        const errMessage =
          String(payload?.statusMessage || "").trim() ||
          tr("ppl.registerActivate.finalManifest.pluginFetchFailed", {
            defaultValue: "Unable to load final manifest for this plugin contribution.",
          });
        setPluginFinalManifestFetchError(errMessage);
        toast({
          title: tr("ppl.registerActivate.finalManifest.fetchFailedTitle", { defaultValue: "Manifest load failed" }),
          description: errMessage,
          variant: "destructive",
        });
        return;
      }
      const parsed = normalizeDeepJson(payload?.data);
      const manifestObject = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
      if (!manifestObject) {
        const errMessage = tr("ppl.registerActivate.finalManifest.pluginFetchFailed", {
          defaultValue: "Unable to load final manifest for this plugin contribution.",
        });
        setPluginFinalManifestFetchError(errMessage);
        toast({
          title: tr("ppl.registerActivate.finalManifest.fetchFailedTitle", { defaultValue: "Manifest load failed" }),
          description: errMessage,
          variant: "destructive",
        });
        return;
      }
      setFinalManifest(JSON.stringify(removeManifestCommentKeys(manifestObject), null, 2));
      setPluginFinalManifestFetchError("");
    } catch (error) {
      const errMessage =
        String(error?.message || "").trim() ||
        tr("ppl.registerActivate.finalManifest.pluginFetchFailed", {
          defaultValue: "Unable to load final manifest for this plugin contribution.",
        });
      setPluginFinalManifestFetchError(errMessage);
      toast({
        title: tr("ppl.registerActivate.finalManifest.fetchFailedTitle", { defaultValue: "Manifest load failed" }),
        description: errMessage,
        variant: "destructive",
      });
    } finally {
      setIsPluginFinalManifestLoading(false);
    }
  };
  const handleOpenPluginFinalManifestPopup = async () => {
    setIsFinalManifestOpen(true);
    await fetchPluginFinalManifestForPopup();
  };
  const handlePackageFromValidation = () => {
    const contributionIdRaw = String(contributionId || "").trim();
    const validationData = validatorStatusResponse?.fetchValidatorStatus?.data;
    const resolvedAgentId = validationData?.agentId ?? agentId;
    const agentIdRaw = String(resolvedAgentId || "").trim();
    if (!contributionIdRaw) {
      toast({
        title: tr("ppl.registerActivate.package.failedTitle", { defaultValue: "Package failed" }),
        description: tr("ppl.registerActivate.package.missingContributionDesc", {
          defaultValue: "Unable to identify contribution for packaging.",
        }),
        variant: "destructive",
      });
      return;
    }
    if (!agentIdRaw) {
      toast({
        title: tr("ppl.registerActivate.package.failedTitle", { defaultValue: "Package failed" }),
        description: tr("ppl.registerActivate.package.missingAgentDesc", {
          defaultValue: "Unable to identify agent for packaging.",
        }),
        variant: "destructive",
      });
      return;
    }
    const encodedContributionId = encodeContributionIdForUrl(`${contributionIdRaw}::${agentIdRaw}`);
    navigate(`${contributeBasePath}/asset/${sourceLikeAssetType}/catalog/sourcecode/package:${encodeURIComponent(encodedContributionId)}`);
  };
  const handleBack = () => {
    if (isPluginSourceFlow && (reviewPluginLoading || savePluginLoading)) {
      return;
    }
    if (isPluginSourceFlow && activeFormTab === "validation" && isPluginValidationLocked) {
      return;
    }
    setTabErrorMessage("");
    if (isRuntimePackageMode) return;
    if (currentStep === 2) navigate(`${contributeBasePath}/asset`);
    else if (currentStep === 3) navigate(`${contributeBasePath}/asset/${selectedAssetType || "agent"}`);
    else if (currentStep === 5) {
      setValidationComplete(false);
      navigate(`${contributeBasePath}/asset/${sourceLikeAssetType}/catalog/sourcecode`);
    }
    else if (currentStep === 4) {
      if (isSkillSourceFlow && activeFormTab === "source") {
        setActiveFormTab("basic");
        return;
      }
      if (isPluginSourceFlow && isSourceContributionSaved) {
        if (activeFormTab === "validation") {
          setActiveFormTab("catalog-policy");
          return;
        }
        if (activeFormTab === "catalog-policy") {
          setActiveFormTab("source");
          return;
        }
        if (activeFormTab === "source") {
          return;
        }
      }
      if (!isSkillSourceFlow && selectedMode !== "deployed" && isSourceContributionSaved) {
        if (activeFormTab === "runtime") {
          setActiveFormTab("source");
          return;
        }
        if (activeFormTab === "source") {
          setActiveFormTab("catalog-policy");
          return;
        }
      }
      if (validationComplete) {
        setValidationComplete(false);
        setActiveFormTab("source");
        return;
      }
      const currentTabIndex = formTabOrder.indexOf(activeFormTab);
      if (currentTabIndex > 0) {
        if (isDeployedAgentMode(selectedMode) && activeFormTab === "validation") {
          deployedAgentApiRef.current?.clearDeployedValidatePassed?.();
        }
        setActiveFormTab(formTabOrder[currentTabIndex - 1]);
        return;
      }
      if (selectedAssetType === "dataproduct" && activeFormTab === "technical") {
        clearDataProductManifest();
        // Data Product has no mode-selection step; return to the department selection
        // view in place. The URL is already /asset/dataproduct.
        setIsDataProductUploadReady(false);
        return;
      }
      navigate(`${contributeBasePath}/asset/${selectedAssetType || "agent"}/catalog`);
    }
  };
  const handleBuildImage = async () => {
    if (!runtimeEnvironment) return;
    if (!Number.isFinite(Number(agentId))) {
      const message = tr("ppl.registerActivate.runtime.build.agentRequired", {
        defaultValue: "Please save contribution first before building image.",
      });
      setBuildImageError(message);
      setBuildImageSuccess(false);
      setBuildImageInProgress(false);
      toast({
        title: tr("ppl.registerActivate.runtime.build.failedTitle", { defaultValue: "Build image failed" }),
        description: message,
        variant: "destructive",
      });
      return;
    }
    const runtimeName = String(selectedRuntimeOption?.runtimeName || "").trim();
    const runtimeType = String(selectedRuntimeOption?.runtimeType || "").trim();
    if (!runtimeName || !runtimeType) {
      const message = tr("ppl.registerActivate.runtime.build.runtimeRequired", {
        defaultValue: "Runtime details are missing. Please select a valid runtime.",
      });
      setBuildImageError(message);
      setBuildImageSuccess(false);
      setBuildImageInProgress(false);
      toast({
        title: tr("ppl.registerActivate.runtime.build.failedTitle", { defaultValue: "Build image failed" }),
        description: message,
        variant: "destructive",
      });
      return;
    }
    setBuildImageError("");
    setBuildImageSuccess(false);
    setBuildImageInProgress(true);
    setBuildImageRequestStartedAt(Date.now());
    setTestDeploySuccess(false);
    setTestDeployRoute("");
    setRuntimeSaveSuccess(false);
    setDeployValues((prev) => ({ ...prev, port: "" }));
    setBuildImageLoading(true);
    try {
      const response = await runImageGenContribution({
        variables: {
          agentId: Number(agentId),
          runtimeName,
          runtimeType,
        },
      });
      const payload = response?.data?.imageGenContribution;
      const isSuccess = Number(payload?.statusCode) === 200;
      if (!isSuccess) {
        const errorMessage = String(payload?.statusMessage || "").trim()
          || tr("ppl.registerActivate.runtime.build.failedDesc", { defaultValue: "Unable to build image." });
        setBuildImageError(errorMessage);
        setBuildImageSuccess(false);
        setBuildImageInProgress(false);
        setBuildImageRequestStartedAt(null);
        toast({
          title: tr("ppl.registerActivate.runtime.build.failedTitle", { defaultValue: "Build image failed" }),
          description: errorMessage,
          variant: "destructive",
        });
        return;
      }
      setBuildImageResult({ imageName: "" });
      setBuildImageSuccess(false);
      setBuildImageError("");
      toast({
        title: tr("ppl.registerActivate.runtime.build.startedTitle", { defaultValue: "Image build started" }),
        description: payload?.statusMessage || tr("ppl.registerActivate.runtime.build.startedDesc", {
          defaultValue: "Image build started.",
        }),
      });
    } catch (error) {
      const errorMessage = tr("ppl.registerActivate.runtime.build.failedDesc", {
        defaultValue: "Unable to build image.",
      });
      setBuildImageError(errorMessage);
      setBuildImageSuccess(false);
      setBuildImageInProgress(false);
      setBuildImageRequestStartedAt(null);
      toast({
        title: tr("ppl.registerActivate.runtime.build.failedTitle", { defaultValue: "Build image failed" }),
        description: String(error?.message || "").trim() || errorMessage,
        variant: "destructive",
      });
    } finally {
      setBuildImageLoading(false);
    }
  };
  const handleTestDeploy = async () => {
    const agentIdRaw = Number(agentId);
    const imageNameRaw = String(buildImageResult.imageName || "").trim();
    const portRaw = String(deployValues.port || "").trim();
    const parsedPort = Number.parseInt(portRaw, 10);
    if (!Number.isFinite(agentIdRaw) || agentIdRaw <= 0 || !imageNameRaw || !Number.isFinite(parsedPort)) {
      toast({
        title: tr("ppl.registerActivate.runtime.deploy.failedTitle", { defaultValue: "Test deploy failed" }),
        description: tr("ppl.registerActivate.runtime.deploy.requiredFields", {
          defaultValue: "Please complete required deploy fields and ensure image/port are available.",
        }),
        variant: "destructive",
      });
      return;
    }
    const configmapText = String(deployValues.configmapValues || "").trim() || "{}";
    try {
      JSON.parse(configmapText);
    } catch {
      toast({
        title: tr("ppl.registerActivate.runtime.deploy.invalidConfigmapTitle", { defaultValue: "Invalid configmap JSON" }),
        description: tr("ppl.registerActivate.runtime.deploy.invalidConfigmapDesc", { defaultValue: "configmapValues must be valid JSON." }),
        variant: "destructive",
      });
      return;
    }
    setTestDeployLoading(true);
    try {
      const hasUiEnabled = String(deployValues.hasUi || "false").trim().toLowerCase() === "true";
      const deployVariables = {
        agentId: Number(agentIdRaw),
        configmapValues: configmapText,
        image: imageNameRaw,
        namespace: String(deployValues.namespace || "").trim(),
        port: parsedPort,
        regcredName: String(deployValues.regcredName || "").trim(),
        hasUi: hasUiEnabled,
        invokePath: String(deployValues.invokePath || "").trim(),
      };
      if (hasUiEnabled) {
        deployVariables.dns = String(deployValues.dns || "").trim();
      }
      const response = await runDeploySourceCodeContribution({
        variables: deployVariables,
      });
      const payload = response?.data?.deploySourceCodeContribution;
      if (Number(payload?.statusCode) !== 200) {
        setTestDeploySuccess(false);
        setTestDeployRoute("");
        setRuntimeSaveSuccess(false);
        toast({
          title: tr("ppl.registerActivate.runtime.deploy.failedTitle", { defaultValue: "Test deploy failed" }),
          description: payload?.statusMessage || tr("ppl.registerActivate.runtime.deploy.failedDesc", { defaultValue: "Unable to run test deploy." }),
          variant: "destructive",
        });
        return;
      }
      setTestDeploySuccess(true);
      setTestDeployRoute(String(payload?.route || "").trim());
      setRuntimeSaveSuccess(false);
      toast({
        title: tr("ppl.registerActivate.runtime.deploy.successTitle", { defaultValue: "Test deploy success" }),
        description: payload?.statusMessage || tr("ppl.registerActivate.runtime.deploy.successDesc", {
          defaultValue: "Deployment check passed. You can now submit review.",
        }),
      });
    } catch (error) {
      setTestDeploySuccess(false);
      setTestDeployRoute("");
      setRuntimeSaveSuccess(false);
      toast({
        title: tr("ppl.registerActivate.runtime.deploy.failedTitle", { defaultValue: "Test deploy failed" }),
        description:
          String(error?.message || "").trim() ||
          tr("ppl.registerActivate.runtime.deploy.failedDesc", { defaultValue: "Unable to run test deploy." }),
        variant: "destructive",
      });
    } finally {
      setTestDeployLoading(false);
    }
  };
  const handleSaveCustomRuntime = async () => {
    const contributionIdRaw = String(contributionId || "").trim();
    const namespaceRaw = String(deployValues.namespace || "").trim();
    const hasUiEnabled = String(deployValues.hasUi || "false").trim().toLowerCase() === "true";
    if (!contributionIdRaw) {
      toast({
        title: tr("ppl.registerActivate.runtime.save.failedTitle", { defaultValue: "Save failed" }),
        description: tr("ppl.registerActivate.runtime.save.missingContribution", {
          defaultValue: "Unable to identify contribution.",
        }),
        variant: "destructive",
      });
      return;
    }
    if (!namespaceRaw) {
      toast({
        title: tr("ppl.registerActivate.runtime.save.failedTitle", { defaultValue: "Save failed" }),
        description: tr("ppl.registerActivate.runtime.save.failedDesc", {
          defaultValue: "Unable to save runtime configuration.",
        }),
        variant: "destructive",
      });
      return;
    }
    try {
      const response = await runSaveCustomRuntimeContribution({
        variables: {
          contributionId: contributionIdRaw,
          namespace: namespaceRaw,
          hasUi: hasUiEnabled,
        },
      });
      const payload = response?.data?.saveCustomRuntimeContribution;
      if (Number(payload?.statusCode) !== 200) {
        setRuntimeSaveSuccess(false);
        toast({
          title: tr("ppl.registerActivate.runtime.save.failedTitle", { defaultValue: "Save failed" }),
          description: payload?.statusMessage || tr("ppl.registerActivate.runtime.save.failedDesc", {
            defaultValue: "Unable to save runtime configuration.",
          }),
          variant: "destructive",
        });
        return;
      }
      setRuntimeSaveSuccess(true);
      toast({
        title: tr("ppl.registerActivate.runtime.save.successTitle", { defaultValue: "Saved" }),
        description: payload?.statusMessage || tr("ppl.registerActivate.runtime.save.successDesc", {
          defaultValue: "Runtime configuration saved successfully.",
        }),
      });
    } catch (error) {
      setRuntimeSaveSuccess(false);
      toast({
        title: tr("ppl.registerActivate.runtime.save.failedTitle", { defaultValue: "Save failed" }),
        description:
          String(error?.message || "").trim() ||
          tr("ppl.registerActivate.runtime.save.failedDesc", {
            defaultValue: "Unable to save runtime configuration.",
          }),
        variant: "destructive",
      });
    }
  };
  const handleFormTabChange = (nextTab) => {
    if (isPluginSourceFlow && reviewPluginLoading) {
      return;
    }
    //DataProduct tab change 
    if (isDataProductFlow) {
      const allowedDataProductTabs = new Set([
        "technical",
        "basic",
        "schema",
        "lineage",
        "usecase",
        "governance",
        "audience",
      ]);
      if (allowedDataProductTabs.has(nextTab)) {
        setTabErrorMessage("");
        setActiveFormTab(nextTab);
      }
      return;
    }
    if (isPluginSourceFlow) {
      // Plugin tabs are intentionally non-click-switchable; navigation is controlled by Back/Next.
      return;
    }
    if (isSkillSourceFlow) {
      if (nextTab === "technical" || nextTab === "basic") {
        setTabErrorMessage("");
        setActiveFormTab(nextTab);
        return;
      }
      if (nextTab === "source" && isSourceContributionSaved) {
        setTabErrorMessage("");
        setActiveFormTab("source");
      }
      return;
    }
    if (isDeployedAgentMode(selectedMode)) {
      return;
    }
    if (isRuntimePackageMode) {
      if (nextTab === "runtime") {
        setTabErrorMessage("");
        setActiveFormTab(nextTab);
      }
      return;
    }
    if (selectedMode !== "deployed" && isSourceContributionSaved) {
      if (nextTab === "catalog-policy" || nextTab === "source" || nextTab === "runtime") {
        setTabErrorMessage("");
        setActiveFormTab(nextTab);
      }
      return;
    }
    if (activeFormTab === "source") {
      if (nextTab === "catalog-policy" || nextTab === "source" || nextTab === "runtime") {
        setTabErrorMessage("");
        setActiveFormTab(nextTab);
      }
      return;
    }
    if (nextTab === "technical" || nextTab === "basic") {
      setTabErrorMessage("");
      if (isDeployedAgentMode(selectedMode) && (activeFormTab === "validation" || activeFormTab === "runtime")) {
        deployedAgentApiRef.current?.clearDeployedValidatePassed?.();
      }
      setActiveFormTab(nextTab);
      return;
    }
  };
  const handleReset = () => {
    toast({
      title: tr("ppl.registerActivate.reset.toastTitle", { defaultValue: "Submitted for Review" }),
      description: tr("ppl.registerActivate.reset.toastDesc", { defaultValue: "Your contribution has been submitted for validation." }),
    });
    setSelectedCatalogMap({});
    setSelectedMode(null);
    setValidationComplete(false);
    navigate(`${contributeBasePath}/asset`);
  };
  const validatorRows = validatorStatusResponse?.fetchValidatorStatus?.data?.validators || [];
  const validations = useMemo(() => {
    const contributionKey = String(contributionId || "");
    const liveValidationMap = contributionKey ? (validatorStatusMap?.[contributionKey] || {}) : {};
    return validatorRows.map((row) => {
      const rowValidationId = String(row?.validationId ?? row?.id ?? "");
      const liveData = rowValidationId ? liveValidationMap?.[rowValidationId] : null;
      // Keep query-reported failures sticky without waiting for websocket updates.
      const queryStatusNormalized = String(row?.validatorStatus || "").trim().toLowerCase();
      const queryReportedFailed = queryStatusNormalized === "failed";
      const rawStatus = queryReportedFailed
        ? "failed"
        : (liveData?.status ?? row?.validatorStatus ?? "not_started");
      const normalizedStatus = String(rawStatus || "").toLowerCase();
      const status = ["not_started", "in_progress", "passed", "failed"].includes(normalizedStatus)
        ? normalizedStatus
        : "not_started";
      const queryMessage = String(row?.message ?? row?.validatorMessage ?? row?.statusMessage ?? "").trim();
      const resolvedMessage = queryReportedFailed
        ? queryMessage
        : String(liveData?.message ?? queryMessage).trim();
      return {
        ...row,
        validationId: row?.validationId ?? row?.id,
        validatorStatus: status,
        validatorStatusMessage: resolvedMessage,
      };
    });
  }, [validatorRows, validatorStatusMap, contributionId]);
  const allChecksPassed = validations.length > 0 && validations.every((row) => (row.validatorStatus || "").toLowerCase() === "passed");
  const isSkillValidationPassed = skillValidationResult.status === "passed";
  const pluginValidationPassed =
    Number(pluginValidationResult?.statusCode) === 200 &&
    String(pluginValidationResult?.result || "").trim().toLowerCase() === "ready" &&
    Array.isArray(pluginValidationResult?.failures) &&
    pluginValidationResult.failures.length === 0;
  const manifestDownloadPayload = useMemo(() => {
    if (isPluginSourceFlow && typeof pluginValidationResult?.manifest === "string" && pluginValidationResult.manifest.trim()) {
      try {
        return JSON.stringify(removeManifestCommentKeys(JSON.parse(pluginValidationResult.manifest)), null, 2);
      } catch {
        return pluginValidationResult.manifest;
      }
    }
    if (isDashboardValidateResume && hasManifestContent(manifestData)) {
      return JSON.stringify(removeManifestCommentKeys(manifestData || {}), null, 2);
    }
    if (typeof finalManifest === "string" && finalManifest.trim()) {
      try {
        return JSON.stringify(removeManifestCommentKeys(JSON.parse(finalManifest)), null, 2);
      } catch {
        return finalManifest;
      }
    }
    return JSON.stringify(removeManifestCommentKeys(manifestData || {}), null, 2);
  }, [finalManifest, isDashboardValidateResume, isPluginSourceFlow, manifestData, pluginValidationResult?.manifest]);
  const manifestMarkdown = useMemo(() => `\`\`\`json\n${manifestDownloadPayload || "{}"}\n\`\`\``, [manifestDownloadPayload]);
  const normalizedChecks = useMemo(() => {
    const deployed = isDeployedAgentMode(selectedMode);
    const fallbackOptions = deployed ? AGENT_AUDIENCE_UI_OPTIONS : AUDIENCE_OPTIONS;
    const normAudience = (v) => (deployed ? normalizeAudienceToInternalExternal(v) : normalizeAudienceValue(v));
    return complianceChecks.map((check) => {
      const audiences = Array.isArray(check.audience)
        ? check.audience
        : String(check.audience || "")
          .split(",")
          .map((value) => value.trim())
          .filter(Boolean);
      const appliesTo = audiences.length > 0 ? audiences.map(normAudience).filter(Boolean) : fallbackOptions;
      return {
        id: String(check.validationId ?? check.complianceCheckId ?? ""),
        name: check.validationName || check.complianceCheckName || "",
        description: check.description,
        mandatory: Boolean(check.isMandatory),
        appliesTo,
        status: "not_started",
        fixSuggestion: check.fixSuggestion,
        docsUrl: check.url,
      };
    });
  }, [complianceChecks, selectedMode]);
  const mandatoryCountsByAudience = useMemo(() => {
    const opts = isDeployedAgentMode(selectedMode) ? AGENT_AUDIENCE_UI_OPTIONS : AUDIENCE_OPTIONS;
    return opts.reduce((acc, audience) => {
      acc[audience] = normalizedChecks.filter((check) => check.mandatory && check.appliesTo.includes(audience)).length;
      return acc;
    }, {});
  }, [normalizedChecks, selectedMode]);
  const selectedAudienceChecks = useMemo(() => {
    if (!validationForm.audience.length) return [];
    return normalizedChecks.filter((check) => check.appliesTo.some((aud) => validationForm.audience.includes(aud)));
  }, [normalizedChecks, validationForm.audience]);
  const selectedMandatoryChecks = selectedAudienceChecks.filter((check) => check.mandatory);
  const selectedOptionalChecks = selectedAudienceChecks.filter((check) => !check.mandatory);
  const getCatalogItemsForSection = (section) => {
    if (!section || typeof section !== "object") return [];
    if (Array.isArray(section.catalogItems)) return section.catalogItems;
    if (Array.isArray(section.catalogData)) return section.catalogData;
    if (Array.isArray(section.items)) return section.items;
    return [];
  };
  const resolveCatalogFromSelectedMap = () => {
    const catalogIds = [];
    const catalogDataIds = [];
    const catalogCategories = [];
    Object.entries(selectedCatalogMap || {}).forEach(([sectionId, selectedValues]) => {
      if (!Array.isArray(selectedValues) || selectedValues.length === 0) return;
      const section = (fetchedCatalogData || []).find(
        (catalog) => String(catalog?.catalogId) === String(sectionId || "")
      );
      if (!section) return;
      const sectionNumericId = Number.parseInt(String(sectionId), 10);
      if (Number.isFinite(sectionNumericId)) {
        catalogIds.push(sectionNumericId);
      }
      const sectionItems = getCatalogItemsForSection(section);
      const selectedLabels = [];
      selectedValues.forEach((valueKey) => {
        const valueId = Number.parseInt(String(valueKey || ""), 10);
        if (Number.isFinite(valueId)) {
          catalogDataIds.push(valueId);
        }
        const selectedItem = sectionItems.find(
          (catalogData) => String(catalogData?.catalogDataId ?? catalogData?.id ?? catalogData?.valueId ?? "") === String(valueKey || "")
        );
        const selectedLabel = String(selectedItem?.catalogDataName ?? selectedItem?.name ?? selectedItem?.label ?? "").trim();
        if (selectedLabel) {
          selectedLabels.push(selectedLabel);
        }
      });
      catalogCategories.push({
        name: String(section?.catalogName || "").trim(),
        values: selectedLabels.filter(Boolean),
      });
    });
    return {
      catalogIds: [...new Set(catalogIds)],
      catalogDataIds: [...new Set(catalogDataIds)],
      catalogCategories: catalogCategories.filter((entry) => entry?.name),
    };
  };
  const resolveCatalogFromManifestBasicInfo = () => {
    const bi = manifestData?.basic_info || {};
    const catName = String(bi.category || "").trim();
    const catVal = String(bi.category_value || "").trim();
    let catalogId = null;
    let catalogDataId = null;
    if (catName && (fetchedCatalogData || []).length) {
      const section = (fetchedCatalogData || []).find(
        (c) => String(c?.catalogName || "").trim().toLowerCase() === catName.toLowerCase()
      );
      if (section) {
        catalogId = Number.parseInt(String(section.catalogId), 10);
        const sectionItems = getCatalogItemsForSection(section);
        if (catVal && sectionItems.length > 0) {
          const item = sectionItems.find(
            (ci) => String(ci?.catalogDataName ?? ci?.name ?? ci?.label ?? "").trim().toLowerCase() === catVal.toLowerCase()
          );
          if (item) catalogDataId = Number.parseInt(String(item.catalogDataId ?? item?.id ?? item?.valueId), 10);
        }
      }
    }
    return {
      catalogId: Number.isFinite(catalogId) ? catalogId : null,
      catalogDataId: Number.isFinite(catalogDataId) ? catalogDataId : null,
      catalogCategory: catName,
      catalogValueLabel: catVal,
    };
  };
  const normalizeManifestCategory = (categories) => {
    if (Array.isArray(categories) && categories.length > 0) {
      return categories
        .map((entry) => {
          if (!entry || typeof entry !== "object" || Array.isArray(entry)) return null;
          return {
            name: String(entry.name || "").trim(),
            values: Array.isArray(entry.values)
              ? entry.values.map((value) => String(value || "").trim()).filter(Boolean)
              : [],
          };
        })
        .filter(Boolean);
    }
    return [{ name: "", values: [] }];
  };
  const executeSaveContribution = async ({ catalogIds, catalogDataIds, catalogCategories }) => {
    const validatorNames = [...new Set(
      (selectedAudienceChecks.length ? selectedAudienceChecks : normalizedChecks)
        .map((check) => String(check?.name || "").trim())
        .filter(Boolean)
    )];
    const baseManifest = manifestData && typeof manifestData === "object" ? manifestData : {};
    const roundedEstimatedTimeSaved = roundToOneDecimal(roiEstimates.estimatedTimeSaved);
    const roundedEstimatedNetValue = roundToOneDecimal(roiEstimates.estimatedNetValue);
    const roundedEstimatedRoi = roundToOneDecimal(roiEstimates.estimatedRoi);
    const oldRoi = baseManifest.roi_and_value || baseManifest["roi_&_value"] || {};
    const oldBusiness = oldRoi.business_outcome || {};
    const oldBaseline = oldRoi.current_baseline || {};
    const oldValueMetrics = oldRoi.value_metrics || {};
    const existingRoiAndValue =
      baseManifest?.roiAndValue && typeof baseManifest.roiAndValue === "object" && !Array.isArray(baseManifest.roiAndValue)
        ? baseManifest.roiAndValue
        : {};
    const existingValidations =
      baseManifest?.validations && typeof baseManifest.validations === "object" && !Array.isArray(baseManifest.validations)
        ? baseManifest.validations
        : {};
    const existingCompliance =
      baseManifest?.compliance && typeof baseManifest.compliance === "object" && !Array.isArray(baseManifest.compliance)
        ? baseManifest.compliance
        : {};
    const mappedDepartmentName = (() => {
      const selectedById = departmentApiOptions.find(
        (department) => String(department?.departmentId) === String(selectedDepartmentApiId ?? "")
      );
      const candidate = String(selectedById?.departmentName || basicInfo.departmentId || baseManifest.department || "").trim();
      return candidate ? candidate.replace(/\//g, " ") : "";
    })();
    const mappedDomains = Array.isArray(selectedDomainNames) && selectedDomainNames.length > 0
      ? selectedDomainNames
      : Array.isArray(baseManifest?.domain) && baseManifest.domain.length > 0
        ? baseManifest.domain
        : Array.isArray(baseManifest?.basic_info?.domain)
          ? baseManifest.basic_info.domain
          : [];
    const mappedAudience = Array.isArray(validationForm.audience) && validationForm.audience.length > 0
      ? [...validationForm.audience]
      : Array.isArray(existingValidations?.audience)
        ? existingValidations.audience
        : Array.isArray(baseManifest?.audience?.target_audience)
          ? baseManifest.audience.target_audience
          : [];
    const checksForManifest = selectedAudienceChecks.length ? selectedAudienceChecks : normalizedChecks;
    const mappedComplianceChecks = checksForManifest.map((check) => {
      const name = String(
        check?.name ||
        check?.validationName ||
        check?.complianceCheckName ||
        ""
      ).trim();
      return {
        name,
        status: "",
        version: "1.0.0",
        last_audit: "",
      };
    });
    const manifestPayload = {
      ...baseManifest,
    };
    if (!isSkillSourceFlow) {
      manifestPayload.lastUpdated = new Date().toISOString();
    }
    if (!isDeployedAgentMode(selectedMode)) {
      manifestPayload.assetType = selectedAssetType === "skill" ? "Skill" : selectedAssetType === "plugin" ? "Plugin" : "Agent";
      manifestPayload.contributionType = isPluginSourceFlow ? "PlatformSpecific" : "SourceCode";
      manifestPayload.stepName = String(basicInfo.name || baseManifest.stepName || "").trim();
      if (isPluginSourceFlow) {
        manifestPayload.pluginName = String(basicInfo.name || baseManifest.pluginName || "").trim();
        manifestPayload.platform = String(basicInfo.platform || baseManifest.platform || "").trim();
        delete manifestPayload.integration;
        delete manifestPayload.roiAndValue;
        delete manifestPayload.validations;
      }
      manifestPayload.description = String(basicInfo.description || baseManifest.description || "").trim();
      manifestPayload.version = String(basicInfo.version || baseManifest.version || "1.0.0").trim();
      manifestPayload.publisher = String(
        user ||
        userEmail ||
        userUsername ||
        baseManifest.publisher ||
        baseManifest?.basic_info?.publisher ||
        ""
      ).trim();
      manifestPayload.domain = mappedDomains;
      manifestPayload.department = mappedDepartmentName || String(baseManifest.department || "").trim();
      manifestPayload.capabilities = Array.isArray(basicInfo.capabilities) && basicInfo.capabilities.length > 0
        ? [...basicInfo.capabilities]
        : (Array.isArray(baseManifest.capabilities) ? baseManifest.capabilities : []);
      manifestPayload.category = normalizeManifestCategory(
        Array.isArray(catalogCategories) && catalogCategories.length > 0
          ? catalogCategories
          : (Array.isArray(baseManifest.category) ? baseManifest.category : [])
      );
      if (isSkillSourceFlow) {
        const normalizedExecutable = String(basicInfo?.executable || "").trim().toLowerCase();
        const executableFromBasicInfo =
          normalizedExecutable === "yes" ? true : normalizedExecutable === "no" ? false : null;
        const executableFromManifest =
          manifestPayload?.isExecutable != null
            ? Boolean(manifestPayload.isExecutable)
            : false;
        manifestPayload.isExecutable =
          executableFromBasicInfo != null ? executableFromBasicInfo : executableFromManifest;
      }
      if (!isSkillSourceFlow && !isPluginSourceFlow) {
        manifestPayload.roiAndValue = {
          ...existingRoiAndValue,
          businessOutcomes: {
            ...(existingRoiAndValue.businessOutcomes || {}),
            expectedBusinessOutcome:
              String(
                roiValue.expectedBusinessOutcome ||
                oldBusiness.expected_business_outcome ||
                existingRoiAndValue?.businessOutcomes?.expectedBusinessOutcome ||
                ""
              ).trim(),
            problemBeingSolved:
              String(
                roiValue.problemBeingSolved ||
                oldBusiness.problem_being_solved ||
                existingRoiAndValue?.businessOutcomes?.problemBeingSolved ||
                ""
              ).trim(),
          },
          currentBaseline: {
            ...(existingRoiAndValue.currentBaseline || {}),
            monthlyManualCost: String(
              roiValue.monthlyManualCost ||
              oldBaseline.monthly_manual_cost ||
              existingRoiAndValue?.currentBaseline?.monthlyManualCost ||
              "0"
            ),
            monthlyManualHours: String(
              roiValue.monthlyManualEffort ||
              oldBaseline.monthly_manual_effort ||
              existingRoiAndValue?.currentBaseline?.monthlyManualHours ||
              "0"
            ),
          },
          pricing: {
            ...(existingRoiAndValue.pricing || {}),
            pricePerRun: String(
              roiValue.costPerExecution ||
              oldValueMetrics.cost_per_execution ||
              existingRoiAndValue?.pricing?.pricePerRun ||
              "0"
            ),
            timeSavedPerRun: String(
              roiValue.timeSavedPerExecution ||
              oldValueMetrics.time_saved_per_execution ||
              existingRoiAndValue?.pricing?.timeSavedPerRun ||
              "0"
            ),
            estimatedRunsPerMonth: String(
              roiValue.executionsPerMonth ||
              oldValueMetrics.executions_per_month ||
              existingRoiAndValue?.pricing?.estimatedRunsPerMonth ||
              "0"
            ),
          },
          roi: {
            ...(existingRoiAndValue.roi || {}),
            monthlyCostSaved: String(roundedEstimatedNetValue),
            hoursSavedPerMonth: String(roundedEstimatedTimeSaved),
            calculatedRoi: String(roundedEstimatedRoi),
          },
        };
        manifestPayload.validations = {
          ...existingValidations,
          audience: mappedAudience,
          complianceChecks: mappedComplianceChecks,
        };
      }
    }
    if (isDeployedAgentMode(selectedMode)) {
      applyDeployedAgentSaveManifestPatch(manifestPayload, { baseManifest, basicInfo, roiValue });
    }
    const integrationFromManifest = Array.isArray(manifestPayload?.integration)
      ? manifestPayload.integration
      : Array.isArray(baseManifest?.integration)
        ? baseManifest.integration
        : [];
    const integrationPayload = integrationFromManifest
      .map((entry) => String(entry ?? "").trim())
      .filter(Boolean);
    const usageFromManifest =
      manifestPayload?.usage != null
        ? manifestPayload.usage
        : baseManifest?.usage != null
          ? baseManifest.usage
          : null;
    const usagePayload = (() => {
      if (usageFromManifest == null) return null;
      let usageText = "";
      if (typeof usageFromManifest === "string") {
        usageText = usageFromManifest.trim();
      } else {
        try {
          usageText = JSON.stringify(usageFromManifest);
        } catch {
          usageText = String(usageFromManifest);
        }
      }
      if (!usageText) return null;
      try {
        // `usage` is typed as JSONString in gql, but backend persists it as text.
        // We pass a JSON-encoded string literal so resolver receives a string, not an object.
        return JSON.stringify(usageText);
      } catch {
        return usageText;
      }
    })();
    const cleanedManifestPayload = removeManifestCommentKeys(manifestPayload);
    const fallbackCatalogIdsFromSelection = Object.keys(selectedCatalogMap || {})
      .map((sectionId) => Number.parseInt(String(sectionId || ""), 10))
      .filter(Number.isFinite);
    const fallbackCatalogDataIdsFromSelection = Object.values(selectedCatalogMap || {})
      .flatMap((items) => (Array.isArray(items) ? items : []))
      .map((itemId) => Number.parseInt(String(itemId || ""), 10))
      .filter(Number.isFinite);
    const resolvedCatalogIds =
      Array.isArray(catalogIds) && catalogIds.length > 0
        ? catalogIds
        : [...new Set(fallbackCatalogIdsFromSelection)];
    const resolvedCatalogDataIds =
      Array.isArray(catalogDataIds) && catalogDataIds.length > 0
        ? catalogDataIds
        : [...new Set(fallbackCatalogDataIdsFromSelection)];
    const normalizedSkillTypeForApi = (() => {
      const contributionTypeRaw = String(cleanedManifestPayload?.contributionType || "").trim().toLowerCase();
      if (!contributionTypeRaw) return "source_code";
      if (contributionTypeRaw === "sourcecode" || contributionTypeRaw === "source_code" || contributionTypeRaw.includes("source")) {
        return "source_code";
      }
      return contributionTypeRaw.replace(/[\s-]+/g, "_");
    })();
    const normalizedPluginTypeForApi = (() => {
      const contributionTypeRaw = String(cleanedManifestPayload?.contributionType || "").trim().toLowerCase();
      if (!contributionTypeRaw) return "platform_specific";
      if (contributionTypeRaw === "platformspecific" || contributionTypeRaw === "platform_specific") {
        return "platform_specific";
      }
      return contributionTypeRaw.replace(/[\s-]+/g, "_");
    })();
    const normalizedSkillRuntimeForApi = String(
      cleanedManifestPayload?.runtime ??
      cleanedManifestPayload?.skill_connection?.runtime ??
      cleanedManifestPayload?.skill_connection?.request_protocol ??
      ""
    ).trim();
    const resolvedExecutableForApi = (() => {
      const basicExecutable = String(basicInfo?.executable || "").trim().toLowerCase();
      if (basicExecutable === "yes") return true;
      if (basicExecutable === "no") return false;
      if (cleanedManifestPayload?.skill_connection?.execution?.enabled != null) {
        return Boolean(cleanedManifestPayload.skill_connection.execution.enabled);
      }
      if (cleanedManifestPayload?.isExecutable != null) {
        return Boolean(cleanedManifestPayload.isExecutable);
      }
      return false;
    })();
    try {
      const domainIds = basicInfo.domains.map((domainId) => Number.parseInt(domainId, 10)).filter(Number.isFinite);
      const response = isSkillSourceFlow
        ? await runSaveSkillContribution({
          variables: {
            manifest: JSON.stringify(cleanedManifestPayload),
            name: basicInfo.name || "Untitled",
            skillType: normalizedSkillTypeForApi,
            version: basicInfo.version || "1.0.0",
            capabilities: basicInfo.capabilities,
            catalog: resolvedCatalogIds,
            catalogData: resolvedCatalogDataIds,
            department: Number.isFinite(Number(selectedDepartmentApiId)) ? Number(selectedDepartmentApiId) : null,
            description: basicInfo.description || "",
            domain: domainIds,
            executable: resolvedExecutableForApi,
            integrations: integrationPayload,
            license: String(cleanedManifestPayload?.license || "").trim() || null,
            runtime: normalizedSkillRuntimeForApi || null,
            usage: usagePayload,
          },
        })
        : isPluginSourceFlow
          ? await runSavePluginContribution({
            variables: {
              manifest: JSON.stringify(cleanedManifestPayload),
              name: basicInfo.name || "Untitled",
              pluginType: normalizedPluginTypeForApi,
              version: basicInfo.version || "1.0.0",
              capabilities: basicInfo.capabilities,
              catalog: resolvedCatalogIds,
              catalogData: resolvedCatalogDataIds,
              department: Number.isFinite(Number(selectedDepartmentApiId)) ? Number(selectedDepartmentApiId) : null,
              description: basicInfo.description || "",
              domain: domainIds,
              license: String(cleanedManifestPayload?.license || "").trim() || null,
              platform: String(basicInfo.platform || "").trim() || null,
            },
          })
          : await runSaveContribution({
          variables: {
            agentType: "source_code",
            createdBy: user || "unknown",
            manifest: JSON.stringify(cleanedManifestPayload),
            name: basicInfo.name || "Untitled",
            a2aCompliant: validationForm.a2aCompliant === "compliant",
            audience: validationForm.audience.map(toApiAudienceValue),
            capabilities: basicInfo.capabilities,
            costPerExec: Number.parseFloat(roiValue.costPerExecution || 0),
            departmentId: selectedDepartmentApiId,
            description: basicInfo.description || "",
            domainIds,
            estNetValPerMonth: roundedEstimatedNetValue,
            estRoi: roundedEstimatedRoi,
            estTimePerMonth: roundedEstimatedTimeSaved,
            mcpCompliant: validationForm.mcpCompliant === "compliant",
            timeSavedPerExec: Number.parseFloat(roiValue.timeSavedPerExecution || 0),
            integration: integrationPayload,
            usage: usagePayload,
            version: basicInfo.version || "1.0.0",
            catalogId: resolvedCatalogIds,
            catalogDataId: resolvedCatalogDataIds,
          },
        });
      const payload = isSkillSourceFlow
        ? response?.data?.saveSkillContribution
        : isPluginSourceFlow
          ? response?.data?.savePluginContribution
          : response?.data?.saveContribution;
      const ok = Number(payload?.statusCode) === 200;
      const repoReady = Boolean(payload?.repoUrl && payload?.branch);
      if (ok && (isDeployedAgentMode(selectedMode) || repoReady)) {
        setContributionId(payload?.contributionId || null);
        if (isPluginSourceFlow) {
          setPluginContributionId(payload?.contributionId || null);
          setPluginId(payload?.pluginId ?? null);
        }
        setAgentId(payload?.agentId ?? payload?.skillId ?? payload?.pluginId ?? null);
        if (repoReady) {
          setSavedSource({ repoUrl: payload.repoUrl, branch: payload.branch });
          setFinalManifest(payload?.finalManifest || "");
        }
        if (isDeployedAgentMode(selectedMode)) {
          runDeployedAgentSaveSuccessHandlers({
            toast,
            tr,
            payload,
            setActiveFormTab,
            clearDeployedValidatePassed: () => deployedAgentApiRef.current?.clearDeployedValidatePassed?.(),
          });
        } else {
          setIsSourceContributionSaved(true);
          setActiveFormTab(isSkillSourceFlow ? "basic" : isPluginSourceFlow ? "source" : "catalog-policy");
          toast({
            title: tr("ppl.registerActivate.save.successTitle", { defaultValue: "Contribution saved" }),
            description: payload?.statusMessage || tr(
              isSkillSourceFlow
                ? "ppl.registerActivate.save.skillSuccessDesc"
                : isPluginSourceFlow
                  ? "ppl.registerActivate.save.pluginSuccessDesc"
                : "ppl.registerActivate.save.successDesc",
              {
                defaultValue: isSkillSourceFlow
                  ? "Contribution saved successfully. Click Next to continue to Source."
                  : isPluginSourceFlow
                    ? "Plugin contribution saved successfully. You can now continue to Source."
                  : "Contribution saved successfully. You can now upload Wiki documentation.",
              }
            ),
          });
        }
        return;
      }
      if (selectedMode !== "deployed") {
        setIsSourceContributionSaved(false);
      }
      const resolvedStatusDetails = (() => {
        const raw = payload?.statusDetails;
        if (typeof raw === "string") return raw.trim();
        if (Array.isArray(raw)) {
          return raw.map((entry) => String(entry || "").trim()).filter(Boolean).join(", ");
        }
        if (raw && typeof raw === "object") {
          return Object.values(raw).map((entry) => String(entry || "").trim()).filter(Boolean).join(", ");
        }
        return "";
      })();
      toast({
        title: tr("ppl.registerActivate.save.failedTitle", { defaultValue: "Save failed" }),
        description:
          ((isSkillSourceFlow || isPluginSourceFlow) ? resolvedStatusDetails : "") ||
          String(payload?.statusMessage || "").trim() ||
          tr("ppl.registerActivate.save.failedDesc", { defaultValue: "Unable to save contribution." }),
        variant: "destructive",
      });
    } catch (error) {
      if (selectedMode !== "deployed") {
        setIsSourceContributionSaved(false);
      }
      const gqlStatusDetails = (() => {
        const extensions = error?.graphQLErrors?.[0]?.extensions;
        const raw = extensions?.statusDetails ?? extensions?.exception?.statusDetails;
        if (typeof raw === "string") return raw.trim();
        if (Array.isArray(raw)) {
          return raw.map((entry) => String(entry || "").trim()).filter(Boolean).join(", ");
        }
        if (raw && typeof raw === "object") {
          return Object.values(raw).map((entry) => String(entry || "").trim()).filter(Boolean).join(", ");
        }
        return "";
      })();
      toast({
        title: tr("ppl.registerActivate.save.failedTitle", { defaultValue: "Save failed" }),
        description:
          ((isSkillSourceFlow || isPluginSourceFlow) ? gqlStatusDetails : "") ||
          String(error?.message || "").trim() ||
          tr("ppl.registerActivate.save.failedDesc", { defaultValue: "Unable to save contribution." }),
        variant: "destructive",
      });
    }
  };
  const handleNextFormTab = async () => {
    if (isPluginSourceFlow && reviewPluginLoading) {
      return;
    }
    // ──── Data Product Flow Navigation ────────────────────────────────
    if (isDataProductFlow) {
      if (activeFormTab === "technical") {
        setTabErrorMessage("");
        setActiveFormTab("basic");
        return;
      }
      if (activeFormTab === "basic") {
        const isBasicValid = dataProductBasicFormRef.current?.validateBasicTab?.() ?? dataProductBasicValidationRef.current?.isValid;
        if (!isBasicValid) {
          setTabErrorMessage(
            tr("ppl.registerActivate.basic.errors.tabError", { defaultValue: "Please fix the highlighted errors in Basic Info." })
          );
          toast({
            title: tr("ppl.registerActivate.basic.errors.toastTitle", { defaultValue: "Basic Info has validation errors" }),
            description: tr("ppl.registerActivate.common.validationToastDesc", { defaultValue: "Please review field-level messages and try again." }),
            variant: "destructive",
          });
          return;
        }
        setTabErrorMessage("");
        setActiveFormTab("schema");
        return;
      }
      if (activeFormTab === "schema") {
        setTabErrorMessage("");
        setActiveFormTab("lineage");
        return;
      }
      if (activeFormTab === "lineage") {
        const lineageEntry =
          Array.isArray(manifestData?.schema?.lineage) && manifestData.schema.lineage.length > 0
            ? manifestData.schema.lineage[0] || {}
            : {};

        const targetFormat = String(lineageEntry?.targetFormat ?? "").trim();
        const targetLength = String(lineageEntry?.targetLength ?? "").trim();
        const sourcePrecision = String(lineageEntry?.sourcePrecision ?? "").trim();
        const targetPrecision = String(lineageEntry?.targetPrecision ?? "").trim();

        const yyyymmddPattern = /^\d{4}-\d{2}-\d{2}$/;
        const numericOrDecimalPattern = /^\d+(\.\d+)?$/;

        const isValidYyyyMmDd = (value) => {
          if (!value) return true;
          if (!yyyymmddPattern.test(value)) return false;

          const [year, month, day] = value.split("-").map(Number);
          const date = new Date(Date.UTC(year, month - 1, day));

          return (
            date.getUTCFullYear() === year &&
            date.getUTCMonth() === month - 1 &&
            date.getUTCDate() === day
          );
        };

        const isNumericOrDecimal = (value) => !value || numericOrDecimalPattern.test(value);

        const hasLineageValidationErrors =
          !isValidYyyyMmDd(targetFormat) ||
          !isNumericOrDecimal(targetLength) ||
          !isNumericOrDecimal(sourcePrecision) ||
          !isNumericOrDecimal(targetPrecision);

        if (hasLineageValidationErrors) {
          setTabErrorMessage("Please fix the highlighted errors in Lineage Info.");
          toast({
            title: "Lineage has validation errors",
            description: tr("ppl.registerActivate.common.validationToastDesc", { defaultValue: "Please review field-level messages and try again." }),
            variant: "destructive",
          });
          return;
        }

        setTabErrorMessage("");
        setActiveFormTab("usecase");
        return;
      }
      if (activeFormTab === "usecase") {

        const isUseCaseValid =
          useCaseRef.current?.validateAudienceTab?.() ?? true;

        if (!isUseCaseValid) {
          setTabErrorMessage(
            "Please fix the highlighted errors in Use Case Info."
          );
          return;
        }
        setTabErrorMessage("");
        setActiveFormTab("governance");
        return;
      }
      if (activeFormTab === "governance") {
        const governanceValid = governanceValidationRef.current?.validateGovernanceTab?.() ?? true;
        if (!governanceValid) {
          setTabErrorMessage("Please fix the highlighted errors in Governance Info.");
          return;
        }
        setTabErrorMessage("");
        setActiveFormTab("audience");
        return;
      }
      if (activeFormTab === "audience") {
        // Data Product: Ready to save/submit from audience tab
        return;
      }
      return;
    }
    if (activeFormTab === "technical") {
      setTabErrorMessage("");
      setActiveFormTab("basic");
      return;
    }
    if (activeFormTab === "basic") {
      if (!validateBasicTab()) return;
      setTabErrorMessage("");
      if (isPluginSourceFlow) {
        if (!isSourceContributionSaved) {
          await executeSaveContribution(resolveCatalogFromSelectedMap());
          return;
        }
        setActiveFormTab("source");
        return;
      }
      if (isSkillSourceFlow) {
        if (!isSourceContributionSaved) {
          await executeSaveContribution(resolveCatalogFromSelectedMap());
          return;
        }
        setActiveFormTab("source");
        return;
      }
      // Deployed agent: Next on Basic is intercepted by RegisterActivateDeployedAgentValidationFooterButton
      // which calls runDeployedBasicNextStep → navigates to "additional-info".
      // For non-deployed modes this path is followed directly.
      setActiveFormTab("roi");
      return;
    }
    // ── Deployed Agent: Additional Info → ROI ──────────────────────────────
    if (activeFormTab === "additional-info") {
      setTabErrorMessage("");
      setActiveFormTab("roi");
      return;
    }
    if (activeFormTab === "roi") {
      if (!validateRoiTab()) return;
      setTabErrorMessage("");
      if (isDeployedAgentMode(selectedMode)) {
        deployedAgentApiRef.current?.clearDeployedValidatePassed?.();
        // Deployed Agent: ROI → Catalog-Policy (deployed) → Audience → Runtime
        setActiveFormTab("catalog-policy");
        return;
      }
      setActiveFormTab("validation");
      return;
    }
    if (activeFormTab === "validation") {
      if (!validateValidationTab()) return;
      setTabErrorMessage("");
      if (isDeployedAgentMode(selectedMode)) {
        setActiveFormTab("runtime");
        return;
      }
      setActiveFormTab("catalog-policy");
      return;
    }
    if (activeFormTab === "catalog-policy") {
      // Deployed Agent: Catalog-Policy → Audience (validation)
      if (isDeployedAgentMode(selectedMode)) {
        setTabErrorMessage("");
        setActiveFormTab("validation");
        return;
      }
      if (isPluginSourceFlow) {
        if (isSourceContributionSaved) {
          setTabErrorMessage("");
          setActiveFormTab("validation");
          return;
        }
        await executeSaveContribution(resolveCatalogFromSelectedMap());
        return;
      }
      // Non-deployed: existing save-contribution behavior
      if (isSourceContributionSaved) {
        setActiveFormTab("source");
        return;
      }
      await executeSaveContribution(resolveCatalogFromSelectedMap());
      return;
    }
    if (activeFormTab === "source") {
      if (isPluginSourceFlow) {
        setTabErrorMessage("");
        setActiveFormTab("catalog-policy");
        return;
      }
      if (isSkillSourceFlow) return;
      setActiveFormTab("runtime");
    }
  };
  const getValidationStatusIcon = (status) => {
    if (status === "passed") return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
    if (status === "failed") return <XCircle className="h-4 w-4 text-destructive" />;
    if (status === "in_progress") return <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />;
    return <Circle className="h-4 w-4 text-muted-foreground" />;
  };
  const getValidationAggregateStatus = (items) => {
    const statuses = items.map((item) => item.status);
    if (statuses.some((status) => status === "in_progress" || status === "not_started")) {
      return "in_progress";
    }
    if (statuses.every((status) => status === "passed")) {
      return "passed";
    }
    return "failed";
  };

  const isDeployedBasicNoUiMcpComingSoon = false;

  const stepCount = 5;
  const stepLabel = (() => {
    if (currentStep === 1) {
      return tr("ppl.registerActivate.steps.selectAssetType", { defaultValue: "Select asset type" });
    }
    if (currentStep === 2) {
      return tr("ppl.registerActivate.steps.selectCatalogDestination", { defaultValue: "Select catalog destination" });
    }
    if (currentStep === 3) {
      return tr("ppl.registerActivate.steps.selectContributionMode", { defaultValue: "Select contribution mode" });
    }
    if (currentStep === 4) {
      if (selectedAssetType === "dataproduct") {
        return tr("ppl.registerActivate.steps.provideDataProductDetails", {
          defaultValue: "Provide Data Product details",
        });
      }
      if (selectedAssetType === "mcp") {
        return tr("ppl.registerActivate.steps.provideMcpDetails", { defaultValue: "Provide MCP details" });
      }
      if (selectedAssetType === "skill") {
        return tr("ppl.registerActivate.steps.provideSkillDetails", { defaultValue: "Provide skill details" });
      }
      if (selectedAssetType === "plugin") {
        return tr("ppl.registerActivate.steps.providePluginDetails", { defaultValue: "Provide plugin details" });
      }
      if (selectedAssetType === "agent") {
        return tr("ppl.registerActivate.steps.provideAgentDetails", { defaultValue: "Provide agent details & ROI metrics" });
      }
      return tr("ppl.registerActivate.steps.provideAssetDetails", { defaultValue: "Provide asset details" });
    }
    return tr("ppl.registerActivate.steps.reviewValidationResults", { defaultValue: "Review validation results" });
  })();

  return (
    <RegisterActivateDeployedAgentProvider
      tr={tr}
      toast={toast}
      navigate={navigate}
      contributeBasePath={contributeBasePath}
      validateBasicTabRef={validateBasicTabRef}
      validateRoiTabRef={validateRoiTabRef}
      validateValidationTabRef={validateValidationTabRef}
      getContext={getDeployedAgentContext}
      apiRef={deployedAgentApiRef}
    >
      {isDataProductFlow && isDataProductApiLoading && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-background/30 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <span className="text-sm font-medium text-primary">Loading...</span>
          </div>
        </div>
      )}
      <div className="riai-background space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="riai-header pb-1 text-[2.6rem] font-light leading-[1.16] tracking-[-0.035em] md:text-[2rem]">
              {tr("ppl.sidebar.registerActivate", { defaultValue: "Register" })}
            </h1>
            <p className="text-muted-foreground">
              {tr("ppl.registerActivate.page.subtitle", {
                defaultValue: "Register agents, MCPs, products, skills, and methods",
              })}
            </p>
          </div>
          {canAccessDashboard && (
            <Badge variant="outline" className="gap-1.5">
              <LayoutDashboard className="h-3.5 w-3.5" />
              {tr("ppl.registerActivate.page.dashboardAccess", { defaultValue: "Dashboard Access" })}
            </Badge>
          )}
        </div>

        <Tabs value={activeTab} onValueChange={handleTopTabSwitch} className="w-full">
          <TabsList className="grid w-full max-w-lg grid-cols-2">
            <TabsTrigger value="contribute" className="gap-2">
              <Plus className="h-4 w-4" />
              {tr("ppl.registerActivate.topTabs.contribute", { defaultValue: "Contribute Asset" })}
            </TabsTrigger>
            <TabsTrigger value="dashboard" className="gap-2">
              <LayoutDashboard className="h-4 w-4" />
              {tr("ppl.registerActivate.topTabs.dashboard", { defaultValue: "Dashboard" })}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="mt-6">
            <ContributionDashboard
              user={String(userEmail || userUsername || user || "").trim()}
              baseRoute={baseRoute}
            />
          </TabsContent>

          <TabsContent value="contribute" className="mt-6">
            <div className="mx-auto max-w-4xl space-y-6">
              {/* Progress Steps */}
              <div className="flex items-center gap-2">
                {Array.from({ length: stepCount }, (_, i) => i + 1).map(step => (
                  <div key={step} className="flex items-center">
                    <div className={cn("flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium transition-colors", currentStep >= step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{step}</div>
                    {step < stepCount && <div className={cn("mx-2 h-1 w-16 rounded-full transition-colors", currentStep > step ? "bg-primary" : "bg-muted")} />}
                  </div>
                ))}
                <div className="ml-4 text-sm text-muted-foreground">{stepLabel}</div>
              </div>

              {/* Step 1: Select Asset Type */}
              {currentStep === 1 && (
                <>
                  <AssetTypeSelector
                    selectedType={selectedAssetType}
                    onSelect={handleAssetTypeSelect}
                    assetTypes={fetchedAssetTypes}
                    isLoading={assetTypesLoading}
                    isError={isAssetTypesFetchError}
                  />
                  <Card className="border-dashed opacity-60 pointer-events-none select-none">
                    <CardHeader>
                      <div className="flex items-center gap-3">
                        <Upload className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <CardTitle className="text-base">
                            {tr("ppl.registerActivate.bulkUpload.title", { defaultValue: "Bulk Upload" })}
                          </CardTitle>
                          <CardDescription>
                            {tr("ppl.registerActivate.bulkUpload.subtitle", {
                              defaultValue: "Upload multiple asset manifests at once",
                            })}
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <Button variant="outline" className="w-full" disabled>
                        {tr("ppl.registerActivate.bulkUpload.button", { defaultValue: "Upload Multiple Manifests" })}
                      </Button>
                    </CardContent>
                  </Card>
                </>
              )}

              {/* Step 2: Catalog Destination */}
              {currentStep === 2 && selectedAssetType && (
                <div className="space-y-4">
                  <CatalogDestinationSelector
                    selectedCatalogMap={selectedCatalogMap}
                    onToggleSection={handleToggleCatalogSection}
                    onToggleItem={handleToggleCatalogItem}
                    catalogData={fetchedCatalogData}
                    departmentOptions={catalogDepartmentApiOptions}
                    selectedDepartmentId={catalogDepartmentId}
                    onDepartmentChange={(value) => {
                      const nextDepartmentId = String(value || "").trim();
                      setCatalogDepartmentId(nextDepartmentId);
                      setSelectedCatalogMap({});
                    }}
                    isLoading={catalogDataLoading}
                    isError={Boolean(catalogDataError)}
                  />
                  <div className="flex justify-between pt-2">
                    <Button variant="outline" className="bg-background text-foreground border-border" onClick={handleBack}>
                      {tr("ppl.registerActivate.buttons.backToAssetTypes", { defaultValue: "Back to Asset Types" })}
                    </Button>
                    <Button className="riai-button-color" onClick={handleCatalogNext} disabled={!canContinueCatalog}>
                      {tr("common.continue", { defaultValue: "Continue" })}
                    </Button>
                  </div>
                </div>
              )}

              {/* Step 3: Agent Mode Selection */}
              {currentStep === 3 && selectedAssetType === 'agent' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4">
                    <Bot className="h-6 w-6 text-primary" />
                    <div>
                      <h3 className="font-semibold text-foreground">
                        {tr("ppl.registerActivate.modes.bannerTitle", { defaultValue: "Contribute Agent" })}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {tr("ppl.registerActivate.modes.bannerSubtitle", {
                          defaultValue: "Choose how you want to contribute your agent",
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="grid gap-4 md:grid-cols-3">
                    {agentContributionModes.map((m) => (
                      <Card
                        key={m.id}
                        className={cn(
                          "transition-all",
                          m.enabled
                            ? "cursor-pointer hover:border-primary hover:shadow-md"
                            : "cursor-help opacity-50",
                          selectedMode === m.id && m.enabled && "border-primary ring-2 ring-primary/20"
                        )}
                        title={!m.enabled ? tr("ppl.registerActivate.modes.comingSoon", { defaultValue: "Coming soon..." }) : undefined}
                        onClick={() => handleModeSelect(m)}
                      >
                        <CardHeader>
                          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <m.icon className="h-6 w-6" />
                          </div>
                          <CardTitle className="text-lg">{m.title}</CardTitle>
                          <CardDescription>{m.description}</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <Button variant="ghost" disabled={!m.enabled} className="w-full gap-2">
                            {tr("common.select", { defaultValue: "Select" })}
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                  <Button variant="outline" className="text-foreground hover:text-foreground" onClick={handleBack}>{tr("common.back", { defaultValue: "Back" })}</Button>
                </div>
              )}

              {currentStep === 3 && selectedAssetType === "skill" && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4">
                    <Sparkles className="h-6 w-6 text-primary" />
                    <div>
                      <h3 className="font-semibold text-foreground">
                        {tr("ppl.registerActivate.skillModes.bannerTitle", { defaultValue: "Contribute Skill" })}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {tr("ppl.registerActivate.skillModes.bannerSubtitle", {
                          defaultValue: "Choose how you want to contribute your Skill",
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="grid gap-4 md:grid-cols-3">
                    {skillContributionModes.map((mode) => (
                      <Card
                        key={mode.id}
                        className={cn(
                          "transition-all",
                          mode.enabled ? "cursor-pointer hover:border-primary hover:shadow-md" : "cursor-help opacity-50",
                          selectedMode === mode.id && mode.enabled && "border-primary ring-2 ring-primary/20"
                        )}
                        title={!mode.enabled ? tr("ppl.registerActivate.modes.comingSoon", { defaultValue: "Coming soon..." }) : undefined}
                        onClick={() => handleModeSelect(mode)}
                      >
                        <CardHeader>
                          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <mode.icon className="h-6 w-6" />
                          </div>
                          <CardTitle className="text-lg">{mode.title}</CardTitle>
                          <CardDescription>{mode.description}</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <Button variant="ghost" disabled={!mode.enabled} className="w-full gap-2">
                            {tr("common.select", { defaultValue: "Select" })}
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                  <Button variant="outline" className="text-foreground hover:text-foreground" onClick={handleBack}>{tr("common.back", { defaultValue: "Back" })}</Button>
                </div>
              )}

              {currentStep === 3 && selectedAssetType === 'mcp' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4">
                    <Server className="h-6 w-6 text-primary" />
                    <div>
                      <h3 className="font-semibold text-foreground">
                        {tr("ppl.registerActivate.mcpModes.bannerTitle", { defaultValue: "Contribute MCP" })}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {tr("ppl.registerActivate.mcpModes.bannerSubtitle", {
                          defaultValue: "Choose how you want to contribute your MCP",
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="grid gap-4 md:grid-cols-3">
                    {mcpContributionModes.map((mode) => (
                      <Card
                        key={mode.id}
                        className={cn(
                          "transition-all",
                          mode.enabled ? "cursor-pointer hover:border-primary hover:shadow-md" : "cursor-help opacity-50",
                          selectedMode === mode.id && "border-primary ring-2 ring-primary/20"
                        )}
                        title={!mode.enabled ? tr("ppl.registerActivate.modes.comingSoon", { defaultValue: "Coming soon..." }) : undefined}
                        onClick={() => handleModeSelect(mode)}
                      >
                        <CardHeader>
                          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <mode.icon className="h-6 w-6" />
                          </div>
                          <CardTitle className="text-lg">{mode.title}</CardTitle>
                          <CardDescription>{mode.description}</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <Button variant="ghost" className="w-full gap-2" disabled={!mode.enabled}>
                            {tr("common.select", { defaultValue: "Select" })}
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                  <Button variant="outline" className="text-foreground hover:text-foreground" onClick={handleBack}>{tr("common.back", { defaultValue: "Back" })}</Button>
                </div>
              )}

              {currentStep === 3 && selectedAssetType === "plugin" && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4">
                    <Package className="h-6 w-6 text-primary" />
                    <div>
                      <h3 className="font-semibold text-foreground">
                        {tr("ppl.registerActivate.pluginModes.bannerTitle", { defaultValue: "Contribute Plugin" })}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {tr("ppl.registerActivate.pluginModes.bannerSubtitle", {
                          defaultValue: "Choose how you want to contribute your Plugin",
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    {pluginContributionModes.map((mode) => (
                      <Card
                        key={mode.id}
                        className={cn(
                          "transition-all",
                          mode.enabled ? "cursor-pointer hover:border-primary hover:shadow-md" : "cursor-help opacity-50",
                          selectedMode === mode.id && mode.enabled && "border-primary ring-2 ring-primary/20"
                        )}
                        title={!mode.enabled ? tr("ppl.registerActivate.modes.comingSoon", { defaultValue: "Coming soon..." }) : undefined}
                        onClick={() => handleModeSelect(mode)}
                      >
                        <CardHeader>
                          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <mode.icon className="h-6 w-6" />
                          </div>
                          <CardTitle className="text-lg">{mode.title}</CardTitle>
                          <CardDescription>{mode.description}</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <Button variant="ghost" className="w-full gap-2" disabled={!mode.enabled}>
                            {tr("common.select", { defaultValue: "Select" })}
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                  <Button variant="outline" className="text-foreground hover:text-foreground" onClick={handleBack}>{tr("common.back", { defaultValue: "Back" })}</Button>
                </div>
              )}

              {/* Step 4: Agent Details — Packaged Agent is fully isolated in its own module */}
              {currentStep === 4 && selectedAssetType === "agent" && selectedMode === "packagedagent" && (
                <RegisterActivatePackagedAgentFlow
                  tr={tr}
                  toast={toast}
                  navigate={navigate}
                  contributeBasePath={contributeBasePath}
                  domainApiOptions={domainApiOptions}
                  basicInfoDepartmentName={basicInfoDepartmentName}
                  selectedDepartmentApiId={selectedDepartmentApiId}
                />
              )}

              {currentStep === 4 && selectedAssetType === "skill" && selectedMode === "deployed" && (
                <Card>
                  <CardHeader>
                    <CardTitle>
                      {tr("ppl.registerActivate.skill.step4.title.deployed", { defaultValue: "Register Deployed Skill" })}
                    </CardTitle>
                    <CardDescription>
                      {tr("ppl.registerActivate.skill.step4.subtitle.deployed", {
                        defaultValue: "Provide the required information to register your deployed Skill",
                      })}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <SkillDeployedFlow
                      domainApiOptions={domainApiOptions}
                      departmentApiOptions={departmentApiOptions}
                      selectedDepartmentId={catalogDepartmentId}
                      selectedCatalogMap={selectedCatalogMap}
                      catalogData={fetchedCatalogData}
                      onExitStep={() => navigate(`${contributeBasePath}/asset/skill/catalog`)}
                      onSavedSuccess={() => navigate(`${contributeBasePath}/dashboard?assetType=skill`)}
                      user={String(userEmail || userUsername || user || "").trim()}
                    />
                  </CardContent>
                </Card>
              )}

              {currentStep === 4 && (selectedAssetType === "agent" ||selectedAssetType === "dataproduct" || selectedAssetType === "skill" || selectedAssetType === "plugin") && selectedMode && selectedMode !== "packagedagent" && !(selectedAssetType === "skill" && selectedMode === "deployed") && (
                <Card>
                  <CardHeader>
                    <CardTitle>
                      {isDeployedAgentMode(selectedMode)
                        ? tr("ppl.registerActivate.step4.title.deployed", { defaultValue: "Register Deployed Agent" })
                          : selectedAssetType === "dataproduct"
                            ? tr("ppl.registerActivate.step4.title.dataproduct", { defaultValue: "Upload Data Product" })
                        : selectedAssetType === "plugin"
                          ? tr("ppl.registerActivate.step4.title.platformSpecificPlugin", { defaultValue: "Configure Platform-Specific Plugin" })
                        : selectedAssetType === "skill"
                          ? tr("ppl.registerActivate.step4.title.sourcecodeSkill", { defaultValue: "Upload Skill Source Code" })
                          : tr("ppl.registerActivate.step4.title.sourcecode", { defaultValue: "Upload Source Code" })}
                    </CardTitle>
                    <CardDescription>
                      {isSkillSourceFlow
                        ? tr("ppl.registerActivate.skill.step4.subtitle", {
                          defaultValue: "Provide the required information to register your skill",
                        })
                        : selectedAssetType === "dataproduct"
                          ? tr("ppl.registerActivate.dataproduct.step4.subtitle", {
                              defaultValue: "Upload manifest and register your Data Product",
                            })
                        : selectedAssetType === "plugin"
                          ? tr("ppl.registerActivate.plugin.step4.subtitle", {
                            defaultValue: "Provide the required information to register your plugin",
                          })
                        : tr("ppl.registerActivate.step4.subtitle", {
                          defaultValue: "Provide the required information to register your agent",
                        })}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {tabErrorMessage && (
                      <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                        {tabErrorMessage}
                      </div>
                    )}
                    <Tabs value={activeFormTab} onValueChange={handleFormTabChange} className="w-full">
                      <TabsList
                        className={cn(
                          "grid w-full",
                          isDataProductFlow && formTabOrder.length === 3
                            ? "grid-cols-3"
                            : isDeployedAgentMode(selectedMode) && formTabOrder.length === 7
                              ? "grid-cols-7"
                              : isDeployedAgentMode(selectedMode) && formTabOrder.length === 5
                                ? "grid-cols-5"
                                : formTabOrder.length === 5
                                  ? "grid-cols-5"
                                  : formTabOrder.length === 4
                                    ? "grid-cols-4"
                                    : "grid-cols-7"
                        )}
                      >
                        {/* ──── Data Product Flow Tabs ──── */}
                        {isDataProductFlow && (
                          <>
                            <TabsTrigger value="technical">{tr("ppl.registerActivate.formTabs.technical", { defaultValue: "Technical" })}</TabsTrigger>
                            <TabsTrigger value="basic">{tr("ppl.registerActivate.formTabs.basic", { defaultValue: "Basic Info" })}</TabsTrigger>
                            <TabsTrigger value="schema">{tr("ppl.registerActivate.formTabs.schema", { defaultValue: "Schema" })}</TabsTrigger>
                            <TabsTrigger value="lineage">{tr("ppl.registerActivate.formTabs.lineage", { defaultValue: "Lineage" })}</TabsTrigger>
                            <TabsTrigger value="usecase">{tr("ppl.registerActivate.formTabs.usecase", { defaultValue: "Use Case" })}</TabsTrigger>
                            <TabsTrigger value="governance">{tr("ppl.registerActivate.formTabs.governance", { defaultValue: "Governance" })}</TabsTrigger>
                            <TabsTrigger value="audience">{tr("ppl.registerActivate.formTabs.audience", { defaultValue: "Audience" })}</TabsTrigger>
                          </>
                        )}
                        {!isDataProductFlow && (
                          <>
                            {isPluginSourceFlow ? (
                              <>
                                <TabsTrigger value="technical">{tr("ppl.registerActivate.formTabs.technical", { defaultValue: "Technical" })}</TabsTrigger>
                                <TabsTrigger value="basic">{tr("ppl.registerActivate.formTabs.basic", { defaultValue: "Basic Info" })}</TabsTrigger>
                                <TabsTrigger value="source">{tr("ppl.registerActivate.formTabs.source", { defaultValue: "Source" })}</TabsTrigger>
                                <TabsTrigger value="catalog-policy">{tr("ppl.registerActivate.formTabs.catalogPolicy", { defaultValue: "Catalog Policy" })}</TabsTrigger>
                                <TabsTrigger value="validation">{tr("ppl.registerActivate.plugin.formTabs.validation", { defaultValue: "Validation" })}</TabsTrigger>
                              </>
                            ) : (
                              <>
                                <TabsTrigger disabled={isRuntimePackageMode || isDeployedAgentMode(selectedMode)} value="technical">{tr("ppl.registerActivate.formTabs.technical", { defaultValue: "Technical" })}</TabsTrigger>
                                <TabsTrigger disabled={isRuntimePackageMode || isDeployedAgentMode(selectedMode)} value="basic">{tr("ppl.registerActivate.formTabs.basic", { defaultValue: "Basic Info" })}</TabsTrigger>
                                {!isSkillSourceFlow && (
                                  <>
                                    {isDeployedAgentMode(selectedMode) && (
                                      <TabsTrigger disabled={isDeployedAgentMode(selectedMode)} value="additional-info">
                                        {tr("ppl.registerActivate.formTabs.additionalInfo", { defaultValue: "Additional Info" })}
                                      </TabsTrigger>
                                    )}
                                    <TabsTrigger disabled={isRuntimePackageMode || isDeployedAgentMode(selectedMode)} value="roi">{tr("ppl.registerActivate.formTabs.roi", { defaultValue: "ROI & Value" })}</TabsTrigger>
                                    {isDeployedAgentMode(selectedMode) && (
                                      <TabsTrigger disabled={isDeployedAgentMode(selectedMode)} value="catalog-policy">
                                        {tr("ppl.registerActivate.formTabs.catalogPolicy", { defaultValue: "Catalog-Policy" })}
                                      </TabsTrigger>
                                    )}
                                    <TabsTrigger disabled={isRuntimePackageMode || isDeployedAgentMode(selectedMode)} value="validation">
                                      {isDeployedAgentMode(selectedMode)
                                        ? tr("ppl.registerActivate.formTabs.audience", { defaultValue: "Audience" })
                                        : tr("ppl.registerActivate.formTabs.validation", { defaultValue: "Validation" })}
                                    </TabsTrigger>
                                    {isDeployedAgentMode(selectedMode) ? (
                                      <TabsTrigger disabled={isRuntimePackageMode || isDeployedAgentMode(selectedMode)} value="runtime">
                                        {tr("ppl.registerActivate.formTabs.runtime", { defaultValue: "Runtime" })}
                                      </TabsTrigger>
                                    ) : null}
                                  </>
                                )}
                                {isSkillSourceFlow && (
                                  <TabsTrigger disabled={!isSourceContributionSaved} value="source">{tr("ppl.registerActivate.formTabs.source", { defaultValue: "Source" })}</TabsTrigger>
                                )}
                                {!isDeployedAgentMode(selectedMode) && !isSkillSourceFlow && (
                                  <>
                                    <TabsTrigger disabled={isRuntimePackageMode} value="catalog-policy">{tr("ppl.registerActivate.formTabs.catalogPolicy", { defaultValue: "Catalog Policy" })}</TabsTrigger>
                                    <TabsTrigger disabled={isRuntimePackageMode} value="source">{tr("ppl.registerActivate.formTabs.source", { defaultValue: "Source" })}</TabsTrigger>
                                    <TabsTrigger value="runtime">{tr("ppl.registerActivate.formTabs.runtime", { defaultValue: "Runtime" })}</TabsTrigger>
                                  </>
                                )}
                              </>
                            )}
                          </>
                        )}
                      </TabsList>

                      <TabsContent value="technical" className="mt-6 space-y-4">
                        {isDeployedAgentMode(selectedMode) ? (
                          <DeployedAgentTechnicalManifestPanel
                            tr={tr}
                            toast={toast}
                            templateKind="main"
                            manifestFileName={manifestFileName}
                            manifestErrors={manifestErrors}
                            manifestSchemaResult={manifestSchemaResult}
                            manifestInputRef={manifestInputRef}
                            onManifestBrowse={handleManifestBrowse}
                            onClearManifest={clearManifestFile}
                            inputId="deployed-main-manifest-upload"
                          />
                        ) : (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <Label>{tr("ppl.registerActivate.technical.uploadManifest", { defaultValue: "Upload Manifest File" })}</Label>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  if (selectedAssetType === "dataproduct") {
                                    setShowManifestDownloadDialog(true);
                                    return;
                                  }
                                  const downloadName = isSkillSourceFlow
                                    ? "sourcecodeskill-manifest-template.json"
                                    : isPluginSourceFlow
                                      ? "platformspecific-plugin-manifest-template.json"
                                      : "manifest-template.json";
                                  const blob = new Blob([JSON.stringify(selectedSourceManifestTemplate, null, 2)], { type: "application/json" });
                                  const url = URL.createObjectURL(blob);
                                  const anchor = document.createElement("a");
                                  anchor.href = url;
                                  anchor.download = downloadName;
                                  anchor.click();
                                  URL.revokeObjectURL(url);
                                }}

                              >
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
                                  <input id="manifest-upload" ref={manifestInputRef} type="file" accept=".json,application/json" onChange={handleManifestBrowse} className="hidden" />
                                  {!manifestFileName && (<Button variant="outline" size="sm" onClick={() => document.getElementById("manifest-upload")?.click()}>
                                    {tr("ppl.registerActivate.technical.browseFile", { defaultValue: "Browse File" })}
                                  </Button>
                                  )}
                                  {manifestFileName && (
                                    <Button variant="outline" size="sm" onClick={clearManifestFile}>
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
                            {selectedAssetType === "dataproduct" ? (
                              (manifestSchemaResult || manifestErrors.length > 0) && (
                                <div className="rounded-md border border-destructive/40 bg-destructive/5 mb-2">
                                  <div className="flex items-center gap-2 px-3 py-2">
                                    <AlertCircle className="h-4 w-4 shrink-0 text-destructive" />
                                    <p className="flex-1 text-xs text-destructive">
                                      {tr("ppl.registerActivate.technical.dataProduct.manifestValidationFailed", { defaultValue: "Manifest validation failed." })}
                                    </p>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      className="h-auto px-2 py-0.5 text-xs text-destructive underline"
                                      aria-expanded={showManifestErrors}
                                      onClick={() => setShowManifestErrors((prev) => !prev)}
                                    >
                                      {showManifestErrors
                                        ? tr("ppl.registerActivate.technical.dataProduct.hideError", { defaultValue: "Hide Error" })
                                        : tr("ppl.registerActivate.technical.dataProduct.viewError", { defaultValue: "View Error" })}
                                    </Button>
                                  </div>
                                  {showManifestErrors && (
                                    <div className="border-t border-destructive/30 px-3 py-2">
                                      <p className="mb-1 text-xs font-medium text-destructive">
                                        {tr("ppl.registerActivate.technical.dataProduct.manifestValidationErrorsHeading", { defaultValue: "Manifest validation errors" })}
                                      </p>
                                      <div className="max-h-40 overflow-y-auto pr-1">
                                        {manifestErrors.length > 0 ? (
                                          <ul className="list-disc space-y-1 pl-4">
                                            {manifestErrors.map((error, index) => (
                                              <li key={`${index}-${error}`} className="break-words text-xs text-destructive">
                                                {error}
                                              </li>
                                            ))}
                                          </ul>
                                        ) : (
                                          <p className="break-words text-xs text-destructive">
                                            {tr("ppl.registerActivate.technical.dataProduct.manifestValidationGeneric", { defaultValue: "Uploaded manifest is invalid." })}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )
                            ) : (
                              manifestErrors.map((error) => (
                                <p key={error} className="text-xs text-destructive">
                                  {error}
                                </p>
                              ))
                            )}
                          </div>
                        )}
                      </TabsContent>

                      <TabsContent value="basic" className="mt-6 space-y-4">
                        {isDataProductFlow ? (
                          <RegisterDataProductAgentFields
                            ref={dataProductBasicFormRef}
                            catalogDepartmentId={catalogDepartmentId}
                            departmentApiOptions={departmentApiOptions}
                            initialData={isDataProductFlow ? manifestData : null}
                            onValidationChange={(validation) => {
                              dataProductBasicValidationRef.current = validation;
                            }}
                            onDataChange={(basicData) => {
                              updateDataProductManifestSection("basic", basicData);
                            }}
                          />
                        ) : (
                          <fieldset disabled={isPluginSourceFlow && savePluginLoading} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                              <div className="space-y-2">
                                <Label>
                                  {withRequiredAsterisk(isSkillSourceFlow
                                    ? tr("ppl.registerActivate.skill.basic.name", { defaultValue: "Skill Name" })
                                    : isPluginSourceFlow
                                      ? tr("ppl.registerActivate.plugin.basic.name", { defaultValue: "Plugin Name" })
                                    : tr("ppl.registerActivate.basic.agentName", { defaultValue: "Agent Name" }))}
                                </Label>
                                <Input
                                  placeholder={isSkillSourceFlow
                                    ? tr("ppl.registerActivate.skill.basic.namePlaceholder", { defaultValue: "e.g., Incident Summarization Skill" })
                                    : isPluginSourceFlow
                                      ? tr("ppl.registerActivate.plugin.basic.namePlaceholder", { defaultValue: "e.g., SAP Workflow Plugin" })
                                    : tr("ppl.registerActivate.basic.agentNamePlaceholder", { defaultValue: "e.g., Customer Insights Analyzer" })}
                                  value={basicInfo.name}
                                  disabled={isDeployedAgentMode(selectedMode) && isDeployedUpdateFlow}
                                  onChange={(e) => { setBasicInfo((prev) => ({ ...prev, name: e.target.value })); setBasicErrors((prev) => ({ ...prev, name: "" })); }}
                                />
                                {basicErrors.name && <p className="text-xs text-destructive">{basicErrors.name}</p>}
                              </div>
                              <div className="space-y-2">
                                <Label>{withRequiredAsterisk(tr("ppl.registerActivate.basic.version", { defaultValue: "Version" }))}</Label>
                                <Input
                                  placeholder={tr("ppl.registerActivate.basic.versionPlaceholder", { defaultValue: "e.g., 1.0.0" })}
                                  value={basicInfo.version}
                                  disabled={isDeployedAgentMode(selectedMode) && isDeployedUpdateFlow}
                                  onChange={(e) => { setBasicInfo((prev) => ({ ...prev, version: e.target.value })); setBasicErrors((prev) => ({ ...prev, version: "" })); }}
                                />
                                {basicErrors.version && <p className="text-xs text-destructive">{basicErrors.version}</p>}
                              </div>
                            </div>
                            <div className="space-y-2">
                              <Label>{withRequiredAsterisk(tr("common.description", { defaultValue: "Description" }))}</Label>
                              <Textarea
                                placeholder={isSkillSourceFlow
                                  ? tr("ppl.registerActivate.skill.basic.descriptionPlaceholder", { defaultValue: "Describe what your skill does..." })
                                  : isPluginSourceFlow
                                    ? tr("ppl.registerActivate.plugin.basic.descriptionPlaceholder", { defaultValue: "Describe what your plugin does..." })
                                  : tr("ppl.registerActivate.basic.descriptionPlaceholder", { defaultValue: "Describe what your agent does..." })}
                                rows={3}
                                value={basicInfo.description}
                                onChange={(e) => { setBasicInfo((prev) => ({ ...prev, description: e.target.value })); setBasicErrors((prev) => ({ ...prev, description: "" })); }}
                              />
                              {basicErrors.description && <p className="text-xs text-destructive">{basicErrors.description}</p>}
                            </div>
                            {isPluginSourceFlow && (
                              <div className="space-y-2">
                                <Label>{withRequiredAsterisk(tr("ppl.registerActivate.plugin.basic.platform", { defaultValue: "Platform" }))}</Label>
                                <Select
                                  value={String(basicInfo.platform || "")}
                                  onValueChange={(value) => {
                                    setBasicInfo((prev) => ({ ...prev, platform: value }));
                                    setBasicErrors((prev) => ({ ...prev, platform: "" }));
                                  }}
                                >
                                  <SelectTrigger className="bg-background w-full">
                                    <SelectValue placeholder={tr("ppl.registerActivate.plugin.basic.platformPlaceholder", { defaultValue: "Select platform" })} />
                                  </SelectTrigger>
                                  <SelectContent className="bg-card">
                                    <SelectItem value="Claude">Claude</SelectItem>
                                    <SelectItem value="CoPilot">CoPilot</SelectItem>
                                    <SelectItem value="VsCode" disabled className="opacity-50 cursor-not-allowed">VsCode</SelectItem>
                                  </SelectContent>
                                </Select>
                                {basicErrors.platform && <p className="text-xs text-destructive">{basicErrors.platform}</p>}
                              </div>
                            )}
                            <div className="grid gap-4 sm:grid-cols-2">
                              {!isDeployedAgentMode(selectedMode) && (
                                <div className="space-y-2">
                                  <Label>{withRequiredAsterisk(tr("ppl.registerActivate.basic.domain", { defaultValue: "Domain" }))}</Label>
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
                              )}
                              <div className={isDeployedAgentMode(selectedMode) ? "space-y-2 sm:col-span-2" : "space-y-2"}>
                                <Label>{withRequiredAsterisk(tr("common.department", { defaultValue: "Department" }))}</Label>
                                <Input
                                  value={basicInfoDepartmentName}
                                  readOnly
                                  disabled
                                  placeholder={tr("ppl.registerActivate.basic.departmentPlaceholder", { defaultValue: "Select department in Catalog Destination" })}
                                />
                                {basicErrors.departmentId && <p className="text-xs text-destructive">{basicErrors.departmentId}</p>}
                              </div>
                              {isSkillSourceFlow && (
                                <div className="space-y-2">
                                  <Label>{tr("ppl.registerActivate.skill.basic.executable", { defaultValue: "Executable" })}</Label>
                                  <Select
                                    value={String(basicInfo.executable || "no")}
                                    onValueChange={(value) => {
                                      setBasicInfo((prev) => ({ ...prev, executable: value }));
                                      setManifestData((prev) => {
                                        if (!prev || typeof prev !== "object") return prev;
                                        return {
                                          ...prev,
                                          isExecutable: String(value || "").trim().toLowerCase() === "yes",
                                        };
                                      });
                                    }}

                                  >
                                    <SelectTrigger className="bg-background w-full">
                                      <SelectValue placeholder={tr("common.select", { defaultValue: "Select" })} />
                                    </SelectTrigger>
                                    <SelectContent className="bg-card">
                                      <SelectItem value="yes">{tr("common.yes", { defaultValue: "Yes" })}</SelectItem>
                                      <SelectItem value="no">{tr("common.no", { defaultValue: "No" })}</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  {String(basicInfo.executable || "").trim().toLowerCase() === "yes" && (
                                    <p className="text-xs text-destructive">
                                      {tr("ppl.registerActivate.skill.basic.executableComingSoon", {
                                        defaultValue: "Save for executable-enabled skills is not available yet. This option will be supported soon.",
                                      })}
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>
                            {isDeployedAgentMode(selectedMode) && (
                              <RegisterActivateDeployedAgentFields
                                variant="basic"
                                tr={tr}
                                toast={toast}
                                basicInfo={basicInfo}
                                setBasicInfo={setBasicInfo}
                                basicErrors={basicErrors}
                                setBasicErrors={setBasicErrors}
                                isCapabilityInputOpen={isCapabilityInputOpen}
                                setIsCapabilityInputOpen={setIsCapabilityInputOpen}
                                capabilityInput={capabilityInput}
                                setCapabilityInput={setCapabilityInput}
                                a2aConfigFileName={a2aConfigFileName}
                                a2aConfigErrors={a2aConfigErrors}
                                a2aConfigSchemaResult={a2aConfigSchemaResult}
                                a2aConfigInputRef={a2aConfigInputRef}
                                onA2aConfigBrowse={handleDeployedA2aConfigBrowse}
                                onClearA2aConfig={clearA2aConfigFile}
                                mcpJsonSchemaResult={mcpJsonSchemaResult}
                                setMcpJsonSchemaResult={setMcpJsonSchemaResult}
                              />
                            )}
                            {!isDeployedAgentMode(selectedMode) && (
                              <div className="space-y-2">
                                <Label>{withRequiredAsterisk(tr("ppl.registerActivate.basic.capabilities", { defaultValue: "Capabilities" }))}</Label>
                                <div className="flex flex-wrap gap-2">
                                  {basicInfo.capabilities.map((capability) => (
                                    <Badge key={capability} variant="secondary" className="gap-1">
                                      {capability}
                                      <button type="button" className="ml-1 hover:text-destructive" onClick={() => setBasicInfo((prev) => ({ ...prev, capabilities: prev.capabilities.filter((item) => item !== capability) }))}><Trash2 className="h-3 w-3" /></button>
                                    </Badge>
                                  ))}
                                  {!isCapabilityInputOpen ? (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-8 gap-1 text-xs"
                                      onClick={() => setIsCapabilityInputOpen(true)}
                                    >
                                      {tr("common.add", { defaultValue: "Add" })} +
                                    </Button>
                                  ) : (
                                    <Input
                                      autoFocus
                                      placeholder={tr("ppl.registerActivate.basic.capabilityPlaceholder", { defaultValue: "Type capability" })}
                                      value={capabilityInput}
                                      onChange={(e) => setCapabilityInput(e.target.value)}
                                      onBlur={() => {
                                        if (!capabilityInput.trim()) {
                                          setIsCapabilityInputOpen(false);
                                        }
                                      }}
                                      onKeyDown={(event) => {
                                        if (event.key === "Enter") {
                                          event.preventDefault();
                                          const value = capabilityInput.trim();
                                          if (!value) {
                                            setIsCapabilityInputOpen(false);
                                            return;
                                          }
                                          if (isSkillSourceFlow && value.length > CAPABILITY_MAX_LENGTH) {
                                            setBasicErrors((prev) => ({
                                              ...prev,
                                              capabilities: tr("ppl.registerActivate.basic.errors.capabilityMaxLength", {
                                                defaultValue: "Each capability must be 50 characters or less.",
                                              }),
                                            }));
                                            return;
                                          }
                                          const normalizedValue = value.toLowerCase();
                                          const alreadyExists = basicInfo.capabilities.some(
                                            (item) => String(item || "").trim().toLowerCase() === normalizedValue
                                          );
                                          if (alreadyExists) {
                                            setBasicErrors((prev) => ({
                                              ...prev,
                                              capabilities: tr("ppl.registerActivate.basic.errors.capabilityDuplicate", {
                                                defaultValue: "Capability already added.",
                                              }),
                                            }));
                                            return;
                                          }
                                          setBasicInfo((prev) => ({ ...prev, capabilities: [...prev.capabilities, value] }));
                                          setBasicErrors((prev) => ({ ...prev, capabilities: "" }));
                                          setCapabilityInput("");
                                          setIsCapabilityInputOpen(false);
                                        }
                                      }}
                                      className="h-8 w-44"
                                    />
                                  )}
                                </div>
                                {basicErrors.capabilities && <p className="text-xs text-destructive">{basicErrors.capabilities}</p>}
                              </div>
                            )}
                          </fieldset>
                      )}
                      </TabsContent>

                      {!isDeployedAgentMode(selectedMode) && !isSkillSourceFlow && (
                        <TabsContent value="catalog-policy" className="mt-6 space-y-6">
                          <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                            <div className="flex gap-3">
                              <Bot className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                              <div>
                                <p className="font-medium text-foreground">
                                  {tr("ppl.registerActivate.catalogPolicy.title", { defaultValue: "Catalog Policy Requirements" })}
                                </p>
                                <p className="text-sm text-muted-foreground mt-1">
                                  {tr("ppl.registerActivate.catalogPolicy.subtitlePrefix", {
                                    defaultValue: "Your organization requires the following details for every asset. Items marked",
                                  })}{" "}
                                  <span className="text-destructive font-medium">
                                    {tr("common.required", { defaultValue: "Required" })}
                                  </span>{" "}
                                  {tr("ppl.registerActivate.catalogPolicy.subtitleSuffix", {
                                    defaultValue: "must be provided before submission.",
                                  })}
                                </p>
                              </div>
                            </div>
                          </div>
                          {POLICY_CATEGORIES.map(cat => {
                            const items = DEFAULT_CATALOG_POLICY.filter((p) => {
                              if (!(p.category === cat.key && p.enabled)) return false;
                              if (!isPluginSourceFlow) return true;
                              return cat.key === "documentation" && p.key === "wiki";
                            });
                            if (items.length === 0) return null;
                            const catIcon = cat.key === 'media' ? Image : cat.key === 'documentation' ? BookOpen : cat.key === 'metrics' ? BarChart3 : Tag;
                            const CatIcon = catIcon;
                            const catLabel = tr(`ppl.registerActivate.catalogPolicy.categories.${cat.key}.label`, { defaultValue: cat.label });
                            return (
                              <div key={cat.key} className="space-y-3">
                                <div className="flex items-center gap-2">
                                  <CatIcon className="h-4 w-4 text-primary" />
                                  <h4 className="text-sm font-semibold text-foreground">{catLabel}</h4>
                                </div>
                                <div className="space-y-2">
                                  {items.map(item => {
                                    const ItemIcon = cat.key === 'media' ? (item.key.includes('video') ? Video : Image) : cat.key === 'documentation' ? BookOpen : cat.key === 'metrics' ? (item.key.includes('cost') ? DollarSign : BarChart3) : (item.key.includes('tag') ? Tag : item.key.includes('support') ? MessageSquare : FileText);
                                    const itemLabel = tr(`ppl.registerActivate.catalogPolicy.items.${item.key}.label`, { defaultValue: item.label });
                                    const itemDesc = tr(`ppl.registerActivate.catalogPolicy.items.${item.key}.description`, { defaultValue: item.description });
                                    const isItemMandatory = isPluginSourceFlow ? false : Boolean(item.mandatory);
                                    return (
                                      <div key={item.key} className="flex items-center justify-between p-3 rounded-lg border border-border">
                                        <div className="flex items-center gap-3">
                                          <div className="h-8 w-8 rounded-md bg-muted flex items-center justify-center"><ItemIcon className="h-4 w-4 text-muted-foreground" /></div>
                                          <div>
                                            <div className="flex items-center gap-2">
                                              <span className="text-sm font-medium text-foreground">{itemLabel}</span>
                                              {isItemMandatory && (
                                                <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                                                  {tr("common.required", { defaultValue: "Required" })}
                                                </Badge>
                                              )}
                                              {!isItemMandatory && (
                                                <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                                  {tr("common.optional", { defaultValue: "Optional" })}
                                                </Badge>
                                              )}
                                            </div>
                                            <p className="text-xs text-muted-foreground">{itemDesc}</p>
                                          </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          {item.key.includes('image') || item.key.includes('video') || item.key.includes('diagram') ? (
                                            <Button variant="outline" size="sm" className="h-7 text-xs gap-1">
                                              <Upload className="h-3 w-3" />
                                              {tr("common.upload", { defaultValue: "Upload" })}
                                            </Button>
                                          ) : item.key.includes('wiki') || item.key.includes('api') || item.key.includes('how') || item.key.includes('faq') || item.key.includes('changelog') ? (
                                            <>
                                              {DOCUMENTATION_UPLOAD_KEYS.has(item.key) && (
                                                <input
                                                  type="file"
                                                  accept=".txt,text/plain"
                                                  className="hidden"
                                                  ref={(node) => {
                                                    documentationInputRefs.current[item.key] = node;
                                                  }}
                                                  onChange={(event) => {
                                                    handleDocumentationFileChange(item.key, event);
                                                  }}
                                                />
                                              )}
                                              <Button
                                                variant="outline"
                                                size="sm"
                                                className="h-7 text-xs gap-1"
                                                disabled={Boolean(documentationUploadMap[item.key] || documentationUploadLoadingMap[item.key])}
                                                onClick={() => {
                                                  if (item.key.includes('wiki') || item.key.includes('api') || item.key.includes('how') || item.key.includes('faq') || item.key.includes('changelog')) {
                                                    handleDocumentationUploadClick(item.key);
                                                  }
                                                }}
                                              >
                                                <Upload className="h-3 w-3" />
                                                {documentationUploadMap[item.key]
                                                  ? tr("ppl.registerActivate.catalogPolicy.uploaded", { defaultValue: "Uploaded" })
                                                  : tr("common.upload", { defaultValue: "Upload" })}
                                              </Button>
                                            </>
                                          ) : (
                                            <Button variant="outline" size="sm" className="h-7 text-xs gap-1">
                                              <Plus className="h-3 w-3" />
                                              {tr("ppl.registerActivate.catalogPolicy.provide", { defaultValue: "Provide" })}
                                            </Button>
                                          )}
                                          {documentationUploadLoadingMap[item.key] ? (
                                            <Loader2 className="h-4 w-4 animate-spin text-primary" />
                                          ) : documentationUploadMap[item.key] ? (
                                            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                                          ) : (
                                            <CheckCircle2 className="h-4 w-4 text-muted-foreground/30" />
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </TabsContent>
                      )}

                      {/* Additional Info tab — Deployed Agent only */}
                      {isDeployedAgentMode(selectedMode) && (
                        <TabsContent value="additional-info" className="mt-6 space-y-4">
                          <DeployedAgentAdditionalInfoSection
                            additionalInfo={additionalInfo}
                            setAdditionalInfo={setAdditionalInfo}
                            tr={tr}
                          />
                        </TabsContent>
                      )}

                      {!isSkillSourceFlow && (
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
                              <Label>{tr("ppl.registerActivate.roi.expectedOutcome", { defaultValue: "Expected Business Outcome" })}</Label>
                              <Textarea
                                placeholder={tr("ppl.registerActivate.roi.expectedOutcomePlaceholder", {
                                  defaultValue: "e.g., Reduce time-to-insight from days to minutes",
                                })}
                                rows={2}
                                value={roiValue.expectedBusinessOutcome}
                                onChange={(e) => { setRoiValue((prev) => ({ ...prev, expectedBusinessOutcome: e.target.value })); setRoiErrors((prev) => ({ ...prev, expectedBusinessOutcome: "" })); }}
                              />
                              {roiErrors.expectedBusinessOutcome && <p className="text-xs text-destructive">{roiErrors.expectedBusinessOutcome}</p>}
                            </div>
                            <div className="space-y-2">
                              <Label>{tr("ppl.registerActivate.roi.problemBeingSolved", { defaultValue: "Problem Being Solved" })}</Label>
                              <Textarea
                                placeholder={tr("ppl.registerActivate.roi.problemBeingSolvedPlaceholder", {
                                  defaultValue: "e.g., Marketing teams spend 2+ days manually analyzing customer data",
                                })}
                                rows={2}
                                value={roiValue.problemBeingSolved}
                                onChange={(e) => { setRoiValue((prev) => ({ ...prev, problemBeingSolved: e.target.value })); setRoiErrors((prev) => ({ ...prev, problemBeingSolved: "" })); }}
                              />
                              {roiErrors.problemBeingSolved && <p className="text-xs text-destructive">{roiErrors.problemBeingSolved}</p>}
                            </div>
                          </div>
                          <Separator />
                          {isDeployedAgentMode(selectedMode) ? (
                            <RegisterActivateDeployedAgentFields
                              variant="roi"
                              tr={tr}
                              roiValue={roiValue}
                              setRoiValue={setRoiValue}
                              roiErrors={roiErrors}
                              setRoiErrors={setRoiErrors}
                            />
                          ) : (
                            <>
                              <div className="space-y-4">
                                <div className="flex items-center gap-2">
                                  <DollarSign className="h-5 w-5 text-primary" />
                                  <h3 className="font-semibold text-foreground">
                                    {tr("ppl.registerActivate.roi.valueMetricsTitle", { defaultValue: "Value Metrics" })}
                                  </h3>
                                </div>
                                <div className="grid gap-4 sm:grid-cols-2">
                                  <div className="space-y-2">
                                    <Label>{tr("ppl.registerActivate.roi.timeSavedMinutes", { defaultValue: "Time Saved per Execution (minutes)" })} <span className="text-foreground">*</span></Label>
                                    <Input
                                      type="number"
                                      placeholder={tr("ppl.registerActivate.roi.timeSavedPlaceholder", { defaultValue: "e.g., 45" })}
                                      value={roiValue.timeSavedPerExecution}
                                      onChange={(e) => { setRoiValue((prev) => ({ ...prev, timeSavedPerExecution: e.target.value })); setRoiErrors((prev) => ({ ...prev, timeSavedPerExecution: "" })); }}
                                    />
                                    {roiErrors.timeSavedPerExecution && <p className="text-xs text-destructive">{roiErrors.timeSavedPerExecution}</p>}
                                  </div>
                                  <div className="space-y-2">
                                    <Label>{tr("ppl.registerActivate.roi.costPerExecution", { defaultValue: "Cost per Execution ($)" })} <span className="text-foreground">*</span></Label>
                                    <Input
                                      type="number"
                                      step="0.01"
                                      placeholder={tr("ppl.registerActivate.roi.costPerExecutionPlaceholder", { defaultValue: "e.g., 12.50" })}
                                      value={roiValue.costPerExecution}
                                      onChange={(e) => { setRoiValue((prev) => ({ ...prev, costPerExecution: e.target.value })); setRoiErrors((prev) => ({ ...prev, costPerExecution: "" })); }}
                                    />
                                    {roiErrors.costPerExecution && <p className="text-xs text-destructive">{roiErrors.costPerExecution}</p>}
                                  </div>
                                  <div className="space-y-2">
                                    <Label>{tr("ppl.registerActivate.roi.executionsPerMonth", { defaultValue: "Executions per month" })} <span className="text-foreground">*</span></Label>
                                    <Input
                                      type="number"
                                      placeholder={tr("ppl.registerActivate.roi.executionsPerMonthPlaceholder", { defaultValue: "e.g., 150" })}
                                      value={roiValue.executionsPerMonth}
                                      onChange={(e) => { setRoiValue((prev) => ({ ...prev, executionsPerMonth: e.target.value })); setRoiErrors((prev) => ({ ...prev, executionsPerMonth: "" })); }}
                                    />
                                    {roiErrors.executionsPerMonth && <p className="text-xs text-destructive">{roiErrors.executionsPerMonth}</p>}
                                  </div>
                                </div>
                              </div>
                              <Separator />
                              <div className="space-y-4">
                                <div className="flex items-center gap-2">
                                  <Clock className="h-5 w-5 text-primary" />
                                  <h3 className="font-semibold text-foreground">
                                    {tr("ppl.registerActivate.roi.currentBaselineTitle", { defaultValue: "Current Baseline" })}
                                  </h3>
                                </div>
                                <div className="grid gap-4 sm:grid-cols-2">
                                  <div className="space-y-2">
                                    <Label>{tr("ppl.registerActivate.roi.monthlyManualEffortHours", { defaultValue: "Monthly Manual Effort (hours)" })} <span className="text-foreground">*</span></Label>
                                    <Input
                                      type="number"
                                      placeholder={tr("ppl.registerActivate.roi.monthlyManualEffortPlaceholder", { defaultValue: "e.g., 480" })}
                                      value={roiValue.monthlyManualEffort}
                                      onChange={(e) => { setRoiValue((prev) => ({ ...prev, monthlyManualEffort: e.target.value })); setRoiErrors((prev) => ({ ...prev, monthlyManualEffort: "" })); }}
                                    />
                                    {roiErrors.monthlyManualEffort && <p className="text-xs text-destructive">{roiErrors.monthlyManualEffort}</p>}
                                  </div>
                                  <div className="space-y-2">
                                    <Label>{tr("ppl.registerActivate.roi.monthlyManualCost", { defaultValue: "Monthly Manual Cost ($)" })} <span className="text-foreground">*</span></Label>
                                    <Input
                                      type="number"
                                      placeholder={tr("ppl.registerActivate.roi.monthlyManualCostPlaceholder", { defaultValue: "e.g., 28800" })}
                                      value={roiValue.monthlyManualCost}
                                      onChange={(e) => { setRoiValue((prev) => ({ ...prev, monthlyManualCost: e.target.value })); setRoiErrors((prev) => ({ ...prev, monthlyManualCost: "" })); }}
                                    />
                                    {roiErrors.monthlyManualCost && <p className="text-xs text-destructive">{roiErrors.monthlyManualCost}</p>}
                                  </div>
                                </div>
                              </div>
                            </>
                          )}
                          <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
                            <CardHeader className="pb-3">
                              <CardTitle className="flex items-center gap-2 text-base">
                                <TrendingUp className="h-5 w-5 text-primary" />
                                {tr("ppl.registerActivate.roi.preview.title", { defaultValue: "Estimated ROI Preview" })}
                              </CardTitle>
                            </CardHeader>
                            <CardContent>
                              <div className="grid gap-4 sm:grid-cols-3">
                                <div className="rounded-lg bg-background/50 p-3 text-center"><p className="text-2xl font-bold text-emerald-600">{formatOneDecimal(roiEstimates.estimatedRoi)}%</p><p className="text-xs text-muted-foreground">{tr("ppl.registerActivate.roi.preview.estimatedRoi", { defaultValue: "Estimated ROI" })}</p></div>
                                <div className="rounded-lg bg-background/50 p-3 text-center"><p className="text-2xl font-bold text-foreground">{formatOneDecimal(roiEstimates.estimatedTimeSaved)}h</p><p className="text-xs text-muted-foreground">{tr("ppl.registerActivate.roi.preview.estimatedTimeSaved", { defaultValue: "Est. Time Saved/mo" })}</p></div>
                                <div className="rounded-lg bg-background/50 p-3 text-center"><p className="text-2xl font-bold text-foreground">${formatOneDecimal(roiEstimates.estimatedNetValue)}</p><p className="text-xs text-muted-foreground">{tr("ppl.registerActivate.roi.preview.estimatedNetValue", { defaultValue: "Est. Net Value/mo" })}</p></div>
                              </div>
                              <p className="mt-3 text-xs text-muted-foreground text-center">
                                {tr("ppl.registerActivate.roi.preview.footnote", {
                                  defaultValue: "* Estimates based on provided metrics. Actual ROI will be calculated from real usage data.",
                                })}
                              </p>
                            </CardContent>
                          </Card>
                        </TabsContent>
                      )}

                      {/* Catalog-Policy tab — Deployed Agent only */}
                      {isDeployedAgentMode(selectedMode) && (
                        <TabsContent value="catalog-policy" className="mt-6 space-y-4">
                          <DeployedAgentCatalogPolicySection
                            catalogPolicy={catalogPolicy}
                            setCatalogPolicy={setCatalogPolicy}
                            tr={tr}
                          />
                        </TabsContent>
                      )}

                      {!isSkillSourceFlow && !isPluginSourceFlow && (
                        <TabsContent value="validation" className="mt-6 space-y-4">
                          <AudienceSelector
                            audience={validationForm.audience}
                            mandatoryCounts={mandatoryCountsByAudience}
                            selectionOnly={isDeployedAgentMode(selectedMode)}
                            audienceVariant={isDeployedAgentMode(selectedMode) ? "internalExternal" : "consumerFacing"}
                            onAudienceChange={(nextAudience) => {
                              setValidationForm((prev) => ({ ...prev, audience: nextAudience }));
                              setValidationErrors((prev) => ({ ...prev, audience: "" }));
                            }}
                          />
                          {validationErrors.audience && <p className="text-xs text-destructive">{validationErrors.audience}</p>}
                          {!isDeployedAgentMode(selectedMode) && validationForm.audience.length > 0 && (
                            <>
                              <Separator />
                              <div className="flex items-center justify-between">
                                <Label>{tr("ppl.registerActivate.validation.complianceChecks", { defaultValue: "Compliance Checks" })}</Label>
                                <Badge variant="outline">
                                  {tr("ppl.registerActivate.validation.mandatoryCount", {
                                    defaultValue: "{{count}} mandatory",
                                    count: selectedMandatoryChecks.length,
                                  })}
                                </Badge>
                              </div>
                              <ComplianceCheckList audience={validationForm.audience} checks={normalizedChecks} />
                            </>
                          )}
                          {/* {!isDeployedAgentMode(selectedMode) && (
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                              <Label>{tr("ppl.registerActivate.validation.a2aLabel", { defaultValue: "A2A Protocol Compliance" })}</Label>
                              <Select
                                value={validationForm.a2aCompliant}
                                onValueChange={(value) => { setValidationForm((prev) => ({ ...prev, a2aCompliant: value })); setValidationErrors((prev) => ({ ...prev, a2aCompliant: "" })); }}
                              >
                                <SelectTrigger className="bg-background">
                                  <SelectValue placeholder={tr("ppl.registerActivate.validation.selectStatus", { defaultValue: "Select status" })} />
                                </SelectTrigger>
                                <SelectContent className="bg-card">
                                  <SelectItem value="compliant">{tr("ppl.registerActivate.validation.status.compliant", { defaultValue: "Compliant" })}</SelectItem>
                                  <SelectItem value="non_compliant">{tr("ppl.registerActivate.validation.status.non_compliant", { defaultValue: "Non compliant" })}</SelectItem>
                                </SelectContent>
                              </Select>
                              {validationErrors.a2aCompliant && <p className="text-xs text-destructive">{validationErrors.a2aCompliant}</p>}
                            </div>
                            <div className="space-y-2">
                              <Label>{tr("ppl.registerActivate.validation.mcpLabel", { defaultValue: "MCP Compliance" })}</Label>
                              <Select
                                value={validationForm.mcpCompliant}
                                onValueChange={(value) => { setValidationForm((prev) => ({ ...prev, mcpCompliant: value })); setValidationErrors((prev) => ({ ...prev, mcpCompliant: "" })); }}
                              >
                                <SelectTrigger className="bg-background">
                                  <SelectValue placeholder={tr("ppl.registerActivate.validation.selectStatus", { defaultValue: "Select status" })} />
                                </SelectTrigger>
                                <SelectContent className="bg-card">
                                  <SelectItem value="compliant">{tr("ppl.registerActivate.validation.status.compliant", { defaultValue: "Compliant" })}</SelectItem>
                                  <SelectItem value="non_compliant">{tr("ppl.registerActivate.validation.status.non_compliant", { defaultValue: "Non compliant" })}</SelectItem>
                                </SelectContent>
                              </Select>
                              {validationErrors.mcpCompliant && <p className="text-xs text-destructive">{validationErrors.mcpCompliant}</p>}
                            </div>
                          </div>
                        )} */}
                        </TabsContent>
                      )}
                      {isPluginSourceFlow && (
                        <TabsContent value="validation" className="mt-6 space-y-4">
                          <div className="flex items-center justify-between rounded-lg border border-border p-3">
                            <p className="text-sm text-muted-foreground">
                              {tr("ppl.registerActivate.plugin.validateConnection.oneLiner", {
                                defaultValue: "Validate plugin connectivity and verify platform-specific integration.",
                              })}
                            </p>
                            <div className="flex items-center gap-2">
                              <Button
                                onClick={handleValidatePluginConnection}
                                disabled={
                                  validatePluginLoading ||
                                  reviewPluginLoading ||
                                  isValidating ||
                                  isPluginValidationLocked ||
                                  !savedSource.repoUrl ||
                                  !savedSource.branch
                                }
                              >
                                {validatePluginLoading || isValidating
                                ? tr("ppl.registerActivate.mcp.validateConnection.validating", { defaultValue: "Validating..." })
                                : tr("ppl.registerActivate.mcp.validateConnection.cta", { defaultValue: "Validate" })}
                              </Button>
                            </div>
                          </div>
                          {pluginValidationResult.statusMessage && pluginValidationPassed && (
                            <div className="rounded-lg border border-emerald-300/40 bg-emerald-500/10 p-3">
                              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                                {tr("ppl.registerActivate.mcp.validateConnection.successTitle", { defaultValue: "Validation passed" })}
                              </p>
                              <p className="mt-1 text-sm text-foreground">
                                {String(pluginValidationResult.statusMessage || "").trim()}
                              </p>
                            </div>
                          )}
                          {pluginValidationResult.statusMessage && !pluginValidationPassed && (
                            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                              <p className="text-xs font-semibold uppercase tracking-wide text-destructive">
                                {tr("ppl.registerActivate.mcp.validateConnection.failedTitle", { defaultValue: "Validation failed" })}
                              </p>
                              {(Array.isArray(pluginValidationResult.errorLines) && pluginValidationResult.errorLines.length > 0
                                ? pluginValidationResult.errorLines
                                : [String(pluginValidationResult.statusMessage || "").trim()]
                              ).map((line, idx) => (
                                <p key={`${line}-${idx}`} className="mt-1 text-sm text-foreground">{line}</p>
                              ))}
                            </div>
                          )}
                          {(pluginValidationResult.statusMessage || pluginValidationResult.result) && (
                            (() => {
                              const warningRows = Array.isArray(pluginValidationResult.warnings) ? pluginValidationResult.warnings : [];
                              const failureRows = Array.isArray(pluginValidationResult.failures) ? pluginValidationResult.failures : [];
                              const componentRows = Array.isArray(pluginValidationResult.components) ? pluginValidationResult.components : [];
                              const validationReportJsonText = (() => {
                                const raw = pluginValidationResult.validationReport;
                                if (raw === null || raw === undefined) return "";
                                if (typeof raw === "object") {
                                  try {
                                    return JSON.stringify(raw, null, 2);
                                  } catch {
                                    return "";
                                  }
                                }
                                if (typeof raw !== "string") return String(raw);
                                let parsedValue = raw.trim();
                                if (!parsedValue) return "";
                                // Backend may return JSON as an escaped JSON string, so parse repeatedly.
                                for (let pass = 0; pass < 3; pass += 1) {
                                  try {
                                    const next = JSON.parse(parsedValue);
                                    if (typeof next === "string") {
                                      parsedValue = next.trim();
                                      continue;
                                    }
                                    return JSON.stringify(next, null, 2);
                                  } catch {
                                    break;
                                  }
                                }
                                try {
                                  return JSON.stringify(JSON.parse(parsedValue), null, 2);
                                } catch {
                                  return parsedValue;
                                }
                              })();
                              return (
                                <div className="rounded-xl border border-cyan-200/60 bg-gradient-to-br from-cyan-50/70 via-background to-emerald-50/50 p-4 space-y-4">
                                  <h4 className="text-sm font-semibold text-cyan-800">
                                    {tr("ppl.registerActivate.validationResults.title", { defaultValue: "Validation Results" })}
                                  </h4>
                                  <div className="grid gap-3 md:grid-cols-2">
                                    <div className="rounded-md border border-cyan-200/60 bg-background p-3">
                                      <p className="text-[11px] uppercase tracking-wide text-cyan-700">STATUS MESSAGE</p>
                                      <p className="mt-1 text-sm text-foreground break-words">{pluginValidationResult.statusMessage || "-"}</p>
                                    </div>
                                    <div className="rounded-md border border-cyan-200/60 bg-background p-3">
                                      <p className="text-[11px] uppercase tracking-wide text-cyan-700">RESULT</p>
                                      <p className="mt-1 text-sm text-foreground">{pluginValidationResult.result || "-"}</p>
                                    </div>
                                    <div className="rounded-md border border-cyan-200/60 bg-background p-3">
                                      <p className="text-[11px] uppercase tracking-wide text-cyan-700">PLATFORM</p>
                                      <p className="mt-1 text-sm text-foreground">{pluginValidationResult.platform || "-"}</p>
                                    </div>
                                    <div className="rounded-md border border-cyan-200/60 bg-background p-3">
                                      <p className="text-[11px] uppercase tracking-wide text-cyan-700">PLATFORM COMPATIBLE</p>
                                      <p className="mt-1 text-sm text-foreground">
                                        {pluginValidationResult.platformCompatible === null
                                          ? "-"
                                          : pluginValidationResult.platformCompatible
                                            ? "true"
                                            : "false"}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="rounded-md border border-cyan-200/60 bg-background p-3">
                                    <p className="text-[11px] uppercase tracking-wide text-cyan-700">VALIDATION REPORT</p>
                                    <pre className="mt-2 max-h-64 overflow-auto rounded border border-cyan-100 bg-cyan-50/40 p-2 text-xs text-foreground whitespace-pre-wrap break-words">
                                      {validationReportJsonText || "-"}
                                    </pre>
                                  </div>
                                  <div className="rounded-md border border-cyan-200/60 bg-background p-3">
                                    <p className="text-[11px] uppercase tracking-wide text-cyan-700">COMPONENTS</p>
                                    {componentRows.length > 0 ? (
                                      <div className="mt-2 space-y-2">
                                        {componentRows.map((entry, index) => {
                                          const componentValue = String(entry?.component || "").trim();
                                          const itemsList = Array.isArray(entry?.items)
                                            ? entry.items.map((item) => String(item || "").trim()).filter(Boolean)
                                            : String(entry?.items || "").trim()
                                              ? [String(entry?.items || "").trim()]
                                              : [];
                                          return (
                                            <div key={`component-${index}`} className="rounded border border-cyan-100 bg-cyan-50/40 p-2 text-xs text-foreground break-words">
                                              <p className="font-medium">{componentValue || "-"}</p>
                                              {itemsList.length > 0 ? (
                                                <ul className="mt-1 list-disc pl-4 space-y-1">
                                                  {itemsList.map((item, itemIndex) => (
                                                    <li key={`component-${index}-item-${itemIndex}`}>{item}</li>
                                                  ))}
                                                </ul>
                                              ) : (
                                                <p className="mt-1 text-muted-foreground">-</p>
                                              )}
                                            </div>
                                          );
                                        })}
                                      </div>
                                    ) : (
                                      <p className="mt-1 text-sm text-muted-foreground">-</p>
                                    )}
                                  </div>
                                  {warningRows.length > 0 && (
                                    <div className="rounded-md border border-amber-200/70 bg-amber-50/60 p-3">
                                      <p className="text-[11px] uppercase tracking-wide text-amber-700">WARNINGS</p>
                                      <div className="mt-2 space-y-2">
                                        {warningRows.map((entry, index) => (
                                          <div key={`warning-${index}`} className="rounded border border-amber-200/70 bg-background p-2">
                                            <p className="text-xs font-medium text-foreground">{String(entry?.section || "-")}</p>
                                            <p className="mt-1 text-xs text-muted-foreground">{String(entry?.status || "-")}</p>
                                            <p className="mt-1 text-xs text-foreground break-words">{String(entry?.message || "-")}</p>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                  {failureRows.length > 0 && (
                                    <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3">
                                      <p className="text-[11px] uppercase tracking-wide text-destructive">FAILURES</p>
                                      <div className="mt-2 space-y-2">
                                        {failureRows.map((entry, index) => (
                                          <div key={`failure-${index}`} className="rounded border border-destructive/20 bg-background p-2">
                                            <p className="text-xs font-medium text-foreground">{String(entry?.section || "-")}</p>
                                            <p className="mt-1 text-xs text-muted-foreground">{String(entry?.status || "-")}</p>
                                            <p className="mt-1 text-xs text-foreground break-words">{String(entry?.message || "-")}</p>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })()
                          )}
                        </TabsContent>
                      )}
                      {isDeployedAgentMode(selectedMode) && (
                        <TabsContent value="runtime" className="mt-6 space-y-4">
                          <DeployedAgentRuntimeTabContent
                            tr={tr}
                            validationForm={validationForm}
                            setValidationForm={setValidationForm}
                            validationErrors={validationErrors}
                            setValidationErrors={setValidationErrors}
                          />
                        </TabsContent>
                      )}
                      {!isDeployedAgentMode(selectedMode) && (
                        <>
                          <TabsContent value="source" className="mt-6 space-y-4">
                            <div className="space-y-2">
                              <Label>{tr("ppl.registerActivate.source.repoUrl", { defaultValue: "Repository URL" })}</Label>
                              <div className="flex h-10 items-center gap-2 rounded-md border border-input bg-background px-3 text-sm">
                                <ExternalLink className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                                {safeSavedSourceRepoUrl ? (
                                  <a
                                    href={safeSavedSourceRepoUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="truncate text-primary underline"
                                    title={safeSavedSourceRepoUrl}
                                  >
                                    {savedSource.repoUrl}
                                  </a>
                                ) : (
                                  <span className="text-muted-foreground">
                                    {tr("ppl.registerActivate.source.noRepoUrl", { defaultValue: "No repository URL" })}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="space-y-2">
                              <Label>{tr("ppl.registerActivate.source.branch", { defaultValue: "Branch" })}</Label>
                              <Input value={savedSource.branch} readOnly />
                            </div>
                            {isSkillSourceFlow && (
                              <div className="pt-1">
                                <button
                                  type="button"
                                  className="text-sm text-primary underline underline-offset-4 hover:text-primary/90"
                                  onClick={() => setIsSkillValidationGuideOpen(true)}
                                >
                                  {tr("ppl.registerActivate.source.validationGuideLink", { defaultValue: "Validation Guide" })}
                                </button>
                              </div>
                            )}
                          </TabsContent>
                          {!isSkillSourceFlow && (
                            <TabsContent value="runtime" className="mt-6 space-y-6">
                              <div className="space-y-4">
                                <h4 className="text-sm font-semibold text-foreground">
                                  {tr("ppl.registerActivate.runtime.section.runtime", { defaultValue: "Runtime" })}
                                </h4>
                                <div className="grid gap-2 md:grid-cols-[220px_minmax(0,1fr)] md:items-center">
                                  <Label className="text-left">
                                    {tr("ppl.registerActivate.runtime.environment", { defaultValue: "Runtime environment" })}
                                  </Label>
                                  <Select
                                    value={runtimeEnvironment}
                                    disabled={isRuntimeManifestReadOnly}
                                    onValueChange={(value) => {
                                      setRuntimeEnvironment(value);
                                      setIsRuntimeManifestReadOnly(false);
                                      setBuildImageSuccess(false);
                                      setBuildImageInProgress(false);
                                      setBuildImageRequestStartedAt(null);
                                      setBuildImageError("");
                                      setBuildImageResult({ imageName: "" });
                                      const selectedRuntime = runtimeApiOptions.find(
                                        (runtime) => String(runtime?.runtimeId ?? runtime?.runtimeName ?? "") === String(value)
                                      );
                                      const selectedRuntimeType = String(selectedRuntime?.runtimeType || "").trim().toLowerCase();
                                      const selectedRuntimeService = String(selectedRuntime?.runtimeService || "").trim().toLowerCase();
                                      const autoDnsForSelectedRuntime =
                                        selectedRuntimeType === "common" && selectedRuntimeService === "internal"
                                          ? appUrlDnsValue
                                          : "";
                                      const selectedNamespace = String(selectedRuntime?.namespace || "").trim();
                                      const selectedRegcredName = extractRuntimeImageSecret(selectedRuntime);
                                      setDeployValues({
                                        configmapValues: "{}",
                                        dns: autoDnsForSelectedRuntime,
                                        namespace: selectedNamespace,
                                        regcredName: selectedRegcredName,
                                        invokePath: "",
                                        hasUi: "false",
                                        port: "",
                                      });
                                      setTestDeploySuccess(false);
                                      setTestDeployRoute("");
                                      setRuntimeSaveSuccess(false);
                                    }}
                                  >
                                    <SelectTrigger className="bg-background w-full">
                                      <SelectValue placeholder={tr("ppl.registerActivate.runtime.environmentPlaceholder", { defaultValue: "Select runtime environment" })} />
                                    </SelectTrigger>
                                    <SelectContent className="bg-card">
                                      {runtimeApiOptions.map((runtime) => {
                                        const runtimeValue = String(runtime?.runtimeId ?? runtime?.runtimeName ?? "");
                                        const runtimeLabel = String(runtime?.runtimeName || runtimeValue || "").trim();
                                        if (!runtimeValue || !runtimeLabel) return null;
                                        return (
                                          <SelectItem key={runtimeValue} value={runtimeValue}>
                                            {runtimeLabel}
                                          </SelectItem>
                                        );
                                      })}
                                    </SelectContent>
                                  </Select>
                                </div>
                                {runtimeEnvironment && selectedRuntimeOption ? (
                                  <div className="rounded-lg border border-border">
                                    <div className="max-h-56 overflow-y-auto overflow-x-auto">
                                      <table className="min-w-[760px] w-full text-sm">
                                        <thead className="sticky top-0 z-10 bg-muted/40">
                                          <tr>
                                            <th className="px-3 py-2 text-left font-medium">{tr("ppl.registerActivate.runtime.table.description", { defaultValue: "description" })}</th>
                                            <th className="px-3 py-2 text-left font-medium">{tr("ppl.registerActivate.runtime.table.runtimeService", { defaultValue: "runtimeService" })}</th>
                                            <th className="px-3 py-2 text-left font-medium">{tr("ppl.registerActivate.runtime.table.runtimeType", { defaultValue: "runtimeType" })}</th>
                                            <th className="px-3 py-2 text-left font-medium">{tr("ppl.registerActivate.runtime.table.cloudProvider", { defaultValue: "cloudProvider" })}</th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          <tr className="border-t border-border">
                                            <td className="px-3 py-2 align-top">{String(selectedRuntimeOption?.description || "-")}</td>
                                            <td className="px-3 py-2 align-top">{String(selectedRuntimeOption?.runtimeService || "-")}</td>
                                            <td className="px-3 py-2 align-top">{String(selectedRuntimeOption?.runtimeType || "-")}</td>
                                            <td className="px-3 py-2 align-top">{String(selectedRuntimeOption?.cloudProvider || "-")}</td>
                                          </tr>
                                        </tbody>
                                      </table>
                                    </div>
                                  </div>
                                ) : null}
                              </div>
                              {runtimeEnvironment && isCommonRuntimeSelected ? (
                                <>
                                  <Separator />
                                  <div className="space-y-3">
                                    <h4 className="text-sm font-semibold text-foreground">
                                      {tr("ppl.registerActivate.runtime.section.build", { defaultValue: "Build" })}
                                    </h4>
                                    <Button onClick={handleBuildImage} disabled={buildImageLoading || buildImageInProgress || buildImageSuccess}>
                                      {buildImageLoading || buildImageInProgress
                                        ? tr("ppl.registerActivate.runtime.build.inProgress", { defaultValue: "Building Image" })
                                        : tr("ppl.registerActivate.runtime.build.cta", { defaultValue: "Build Image" })}
                                    </Button>
                                    {buildImageError ? (
                                      <p className="text-sm text-destructive">{buildImageError}</p>
                                    ) : null}
                                    {buildImageInProgress ? (
                                      <p className="inline-flex items-center gap-2 text-sm text-primary">
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        {tr("ppl.registerActivate.runtime.build.inProgressDesc", { defaultValue: "Image build in progress..." })}
                                      </p>
                                    ) : null}
                                    {(buildImageInProgress || buildImageSuccess || Boolean(buildImageError)) && effectiveBuildStatus ? (
                                      <p className="text-xs text-muted-foreground">
                                        {tr("ppl.registerActivate.runtime.build.liveStatus", {
                                          defaultValue: "Build status: {{status}}",
                                          status: effectiveBuildStatus,
                                        })}
                                      </p>
                                    ) : null}
                                    {buildImageSuccess && (
                                      <div className="space-y-2">
                                        <Label>{tr("ppl.registerActivate.runtime.build.imageName", { defaultValue: "Image name" })}</Label>
                                        <Input value={buildImageResult.imageName} readOnly />
                                      </div>
                                    )}
                                  </div>
                                </>
                              ) : runtimeEnvironment ? (
                                <div className="rounded-md border border-border bg-muted/30 p-3 text-sm text-muted-foreground">
                                  {tr("ppl.registerActivate.runtime.comingSoon", { defaultValue: "Coming soon..." })}
                                </div>
                              ) : null}
                              {(buildImageSuccess ||
                                Boolean(String(testDeployRoute || "").trim()) ||
                                runtimeSaveSuccess ||
                                String(deployValues.invokePath || "").trim().length > 0 ||
                                String(deployValues.configmapValues || "").trim().length > 2) && isCommonRuntimeSelected ? (
                                <>
                                  <Separator />
                                  <div className="space-y-3">
                                    <h4 className="text-sm font-semibold text-foreground">
                                      {tr("ppl.registerActivate.runtime.section.deploy", { defaultValue: "Deploy" })}
                                    </h4>
                                    <div className="grid gap-4 sm:grid-cols-2">
                                      <div className="space-y-2">
                                        <Label>{tr("ppl.registerActivate.runtime.deploy.configmapValues", { defaultValue: "configmapValues" })}</Label>
                                        <Textarea
                                          rows={4}
                                          value={deployValues.configmapValues}
                                          onChange={(e) => setDeployValues((prev) => ({ ...prev, configmapValues: e.target.value }))}
                                          readOnly={isRuntimeManifestReadOnly}
                                          disabled={isRuntimeManifestReadOnly}
                                        />
                                      </div>
                                      {isDeployHasUiEnabled ? (
                                        <div className="space-y-2">
                                          <Label>{tr("ppl.registerActivate.runtime.deploy.dns", { defaultValue: "DNS" })}</Label>
                                          <Input
                                            value={deployValues.dns}
                                            onChange={(e) => setDeployValues((prev) => ({ ...prev, dns: e.target.value }))}
                                            readOnly={isRuntimeManifestReadOnly || isAutoDnsRuntime}
                                            disabled={isRuntimeManifestReadOnly || isAutoDnsRuntime}
                                          />
                                        </div>
                                      ) : null}
                                      <div className="space-y-2">
                                        <Label>{tr("ppl.registerActivate.runtime.deploy.namespace", { defaultValue: "Namespace" })}</Label>
                                        <Input value={deployValues.namespace} readOnly disabled />
                                      </div>
                                      <div className="space-y-2">
                                        <Label>{tr("ppl.registerActivate.runtime.deploy.regcredName", { defaultValue: "Registry Credential" })}</Label>
                                        <Input value={deployValues.regcredName} readOnly disabled />
                                      </div>
                                      <div className="space-y-2">
                                        <Label>{tr("ppl.registerActivate.runtime.deploy.invokePath", { defaultValue: "Invoke Path" })}</Label>
                                        <Input
                                          value={deployValues.invokePath}
                                          onChange={(e) => setDeployValues((prev) => ({ ...prev, invokePath: e.target.value }))}
                                          readOnly={isRuntimeManifestReadOnly}
                                          disabled={isRuntimeManifestReadOnly}
                                        />
                                      </div>
                                      <div className="space-y-2">
                                        <Label>{tr("ppl.registerActivate.runtime.deploy.hasUi", { defaultValue: "Has UI" })}</Label>
                                        <Select
                                          value={deployValues.hasUi}
                                          onValueChange={(value) =>
                                            setDeployValues((prev) => {
                                              const nextHasUi = String(value || "").trim().toLowerCase() === "true" ? "true" : "false";
                                              if (nextHasUi === "true") {
                                                const nextDns = isAutoDnsRuntime ? String(appUrlDnsValue || "").trim() : String(prev?.dns || "").trim();
                                                return { ...prev, hasUi: "true", dns: nextDns };
                                              }
                                              return { ...prev, hasUi: "false", dns: "" };
                                            })
                                          }
                                          disabled={isRuntimeManifestReadOnly}
                                        >
                                          <SelectTrigger className="bg-background"><SelectValue placeholder="Select" /></SelectTrigger>
                                          <SelectContent className="bg-card">
                                            <SelectItem value="true">true</SelectItem>
                                            <SelectItem value="false">false</SelectItem>
                                          </SelectContent>
                                        </Select>
                                      </div>
                                      <div className="space-y-2">
                                        <Label>{tr("ppl.registerActivate.runtime.deploy.port", { defaultValue: "Port" })}</Label>
                                        <Input
                                          value={deployValues.port}
                                          onChange={(e) => setDeployValues((prev) => ({ ...prev, port: e.target.value }))}
                                          readOnly={isRuntimeManifestReadOnly}
                                          disabled={isRuntimeManifestReadOnly}
                                        />
                                      </div>
                                    </div>
                                    <Button
                                      onClick={handleTestDeploy}
                                      disabled={testDeployLoading || testDeploySuccess || Boolean(String(testDeployRoute || "").trim())}
                                    >
                                      {testDeployLoading
                                        ? tr("ppl.registerActivate.runtime.deploy.loading", { defaultValue: "Testing..." })
                                        : tr("ppl.registerActivate.runtime.deploy.cta", { defaultValue: "Test Deploy" })}
                                    </Button>
                                    {String(testDeployRoute || "").trim() ? (
                                      <div className="space-y-2">
                                        <Label>{tr("ppl.registerActivate.runtime.deploy.route", { defaultValue: "Route" })}</Label>
                                        <Input value={testDeployRoute} readOnly />
                                      </div>
                                    ) : null}
                                    {String(testDeployRoute || "").trim() ? (
                                      <Button
                                        onClick={handleSaveCustomRuntime}
                                        disabled={
                                          saveCustomRuntimeLoading ||
                                          runtimeSaveSuccess ||
                                          (isRuntimePackageMode && runtimeSaveSuccess && !reviewLoading)
                                        }
                                      >
                                        {saveCustomRuntimeLoading
                                          ? tr("common.saving", { defaultValue: "Saving..." })
                                          : tr("common.save", { defaultValue: "Save" })}
                                      </Button>
                                    ) : null}
                                  </div>
                                </>
                              ) : null}
                            </TabsContent>
                          )}
                        </>
                      )}
                      {/* ──── Data Product Flow: Schema Tab ──── */}
                      {isDataProductFlow && (
                        <TabsContent value="schema" className="mt-6 space-y-4">
                          <RegisterDataProductSchema
                            initialData={isDataProductFlow ? manifestData : null}
                            onDataChange={(schemaData) => {
                              updateDataProductManifestSection("schema", schemaData);
                            }}
                          />
                        </TabsContent>
                      )}
                      {/* ──── Data Product Flow: Lineage Tab ──── */}
                      {isDataProductFlow && (
                        <TabsContent value="lineage" className="mt-6 space-y-4">
                          <RegisterDataProductLineage
                            initialData={isDataProductFlow ? manifestData : null}
                            onDataChange={(lineageData) => {
                              const existingSchema =
                                manifestData?.schema && typeof manifestData.schema === "object" && !Array.isArray(manifestData.schema)
                                  ? manifestData.schema
                                  : {};
                              updateDataProductManifestSection("schema", {
                                ...existingSchema,
                                ...(lineageData && typeof lineageData === "object" && !Array.isArray(lineageData) ? lineageData : {}),
                              });
                            }}
                          />
                        </TabsContent>
                      )}
                      {/* ──── Data Product Flow: Use Case Tab ──── */}
                      {isDataProductFlow && (
                        <TabsContent value="usecase" className="mt-6 space-y-4">
                          <RegisterDataProductUseCase
                            ref={useCaseRef}
                            initialData={isDataProductFlow ? manifestData : null}
                            onDataChange={(useCaseData) => {
                              const existingAudience =
                                manifestData?.audience && typeof manifestData.audience === "object" && !Array.isArray(manifestData.audience)
                                  ? manifestData.audience
                                  : {};
                              updateDataProductManifestSection("audience", {
                                ...existingAudience,
                                ...(useCaseData && typeof useCaseData === "object" && !Array.isArray(useCaseData) ? useCaseData : {}),
                              });
                            }}
                          />
                        </TabsContent>
                      )}
                      {/* ──── Data Product Flow: Audience Tab ──── */}
                      {isDataProductFlow && (
                        <TabsContent value="audience" className="mt-6 space-y-4">
                          <RegisterDataProductAudience
                            ref={audienceValidationRef}
                            initialData={isDataProductFlow ? manifestData : null}
                            onDataChange={(audienceData) => {
                              updateDataProductManifestSection("audience", audienceData);
                            }}
                          />
                        </TabsContent>
                      )}
                      {/* ──── Data Product Flow: Governance Tab ──── */}
                      {isDataProductFlow && (
                        <TabsContent value="governance" className="mt-6 space-y-4">
                          <RegisterDataProductGovernance
                            ref={governanceValidationRef}
                            initialData={isDataProductFlow ? manifestData : null}
                            onDataChange={(governanceData) => {
                              updateDataProductManifestSection("governance", governanceData);
                            }}
                          />
                        </TabsContent>
                      )}
                    </Tabs>

                    <div className="flex justify-between pt-4">
                      {(!isRuntimePackageMode &&
                        !(selectedMode !== "deployed" && isSourceContributionSaved && activeFormTab === "catalog-policy" && !isPluginSourceFlow) &&
                        (!isSkillSourceFlow || activeFormTab === "basic" || activeFormTab === "technical"))
                        ? <Button
                            variant="outline"
                            className="text-foreground hover:text-foreground"
                            onClick={handleBack}
                            disabled={
                              (isPluginSourceFlow && activeFormTab === "basic" && savePluginLoading) ||
                              (isPluginSourceFlow && activeFormTab === "validation" && isPluginValidationLocked) ||
                              (isPluginSourceFlow && reviewPluginLoading)
                            }
                          >
                            {tr("common.back", { defaultValue: "Back" })}
                          </Button>
                        : <div />}
                      <div className="flex gap-2">
                        {activeFormTab === "technical" && (
                          <>
                            {!isDeployedAgentMode(selectedMode) && selectedAssetType !== "dataproduct" &&
                              (

                                <Button variant="outline" onClick={handleNextFormTab}>{tr("common.skip", { defaultValue: "Skip" })}</Button>
                              )}
                            <Button onClick={() => { if (loadFromManifest()) handleNextFormTab(); }} disabled={!manifestFileName}>
                              {tr("common.load", { defaultValue: "Load" })}
                            </Button>
                          </>
                        )}
                        {!isDeployedAgentMode(selectedMode) && !isSkillSourceFlow && !isPluginSourceFlow && activeFormTab === "source" && (
                          isRuntimePackageMode ? (
                            <Button onClick={() => setActiveFormTab("runtime")}>
                              {tr("common.next", { defaultValue: "Next" })}
                            </Button>
                          ) : (
                            <Button onClick={openValidationDialog} disabled={!savedSource.repoUrl || !savedSource.branch || validateLoading}>
                              {validateLoading
                                ? tr("ppl.registerActivate.buttons.validating", { defaultValue: "Validating..." })
                                : tr("ppl.registerActivate.buttons.validateContinue", { defaultValue: "Validate & Continue" })}
                            </Button>
                          )
                        )}
                        {!isDeployedAgentMode(selectedMode) && activeFormTab === "runtime" && isRuntimePackageMode && (
                          <Button onClick={handleSubmitReview} disabled={!runtimeSaveSuccess || reviewLoading}>
                            {reviewLoading
                              ? tr("ppl.registerActivate.review.submitting", { defaultValue: "Submitting..." })
                              : tr("ppl.registerActivate.review.submit", { defaultValue: "Submit Review" })}
                          </Button>
                        )}
                        {isSkillSourceFlow && activeFormTab === "basic" && (
                          <Button
                            onClick={handleNextFormTab}
                            disabled={
                              saveSkillLoading ||
                              (!isSourceContributionSaved &&
                                String(basicInfo.executable || "").trim().toLowerCase() === "yes")
                            }
                          >
                            {!isSourceContributionSaved
                              ? (saveSkillLoading
                                ? tr("common.saving", { defaultValue: "Saving..." })
                                : tr("ppl.registerActivate.buttons.saveContribution", { defaultValue: "Save Contribution" }))
                              : tr("common.next", { defaultValue: "Next" })}
                          </Button>
                        )}
                        {isPluginSourceFlow && activeFormTab === "basic" && (
                          <Button
                            onClick={handleNextFormTab}
                            disabled={savePluginLoading}
                          >
                            {savePluginLoading
                              ? tr("common.saving", { defaultValue: "Saving..." })
                              : !isSourceContributionSaved
                                ? tr("ppl.registerActivate.buttons.saveContribution", { defaultValue: "Save Contribution" })
                                : tr("common.next", { defaultValue: "Next" })}
                          </Button>
                        )}
                        {isSkillSourceFlow && activeFormTab === "source" && (
                          <Button onClick={openValidationDialog} disabled={!savedSource.repoUrl || !savedSource.branch || validateLoading}>
                            {validateLoading
                              ? tr("ppl.registerActivate.buttons.validating", { defaultValue: "Validating..." })
                              : tr("ppl.registerActivate.buttons.validate", { defaultValue: "Validate" })}
                          </Button>
                        )}
                        {isPluginSourceFlow && activeFormTab === "validation" && (
                          <Button
                            className="riai-button-color"
                            onClick={handleOpenPluginFinalManifestPopup}
                            disabled={!pluginValidationPassed || reviewPluginLoading}
                          >
                            {tr("ppl.registerActivate.validation.submitReview", { defaultValue: "Submit Review" })}
                          </Button>
                        )}
                        {/* ── Data Product: Submit button on the final Audience tab ── */}
                        {isDataProductFlow && activeFormTab === "audience" && (
                          <Button
                            onClick={isDataProductValidated ? handleSubmitDataProductContribution : handleValidateProceed}
                            disabled={isDataProductApiLoading}
                          >
                            {isDataProductValidated
                              ? tr("ppl.registerActivate.finalManifest.submit", { defaultValue: "Submit" })
                              : tr("ppl.registerActivate.buttons.validate", { defaultValue: "Validate" })}
                          </Button>
                        )}
                        {activeFormTab !== "technical" &&
                          (activeFormTab !== "source" || isPluginSourceFlow) &&
                          (activeFormTab !== "runtime" || isDeployedAgentMode(selectedMode)) && (
                            !isSkillSourceFlow &&
                            !(isDataProductFlow && activeFormTab === "audience") &&
                            !(isPluginSourceFlow && activeFormTab === "basic") &&
                            !(isPluginSourceFlow && activeFormTab === "validation") && (
                              <RegisterActivateDeployedAgentValidationFooterButton
                                tr={tr}
                                activeFormTab={activeFormTab}
                                selectedMode={selectedMode}
                                basicInfo={basicInfo}
                                a2aConfigData={a2aConfigData}
                                runtimeComplianceReady={
                                  !isDeployedAgentMode(selectedMode) ||
                                  activeFormTab !== "runtime" ||
                                  true /* Deployed Agent: compliance check not required; validate always ready */
                                }
                                fallback={
                                  isDeployedBasicNoUiMcpComingSoon ? (
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <span className="inline-flex cursor-not-allowed">
                                          <Button type="button" disabled className="opacity-50">
                                            {tr("common.next", { defaultValue: "Next" })}
                                          </Button>
                                        </span>
                                      </TooltipTrigger>
                                      <TooltipContent>
                                        <p>
                                          {tr("ppl.registerActivate.deployedBasic.comingSoonNext", {
                                            defaultValue: "Coming soon...",
                                          })}
                                        </p>
                                      </TooltipContent>
                                    </Tooltip>
                                  ) :
                                    // (
                                    //   <Button
                                    //     onClick={handleNextFormTab}
                                    //     disabled={
                                    //       saveLoading ||
                                    //       (isDeployedAgentMode(selectedMode) &&
                                    //         activeFormTab === "basic" &&
                                    //         isDeployedAgentInvalidNoUiNoMcp(basicInfo))
                                    //     }
                                    //   >
                                    //     {activeFormTab === "catalog-policy"
                                    //       ? saveLoading
                                    //         ? tr("common.saving", { defaultValue: "Saving..." })
                                    //         : tr("ppl.registerActivate.buttons.saveContribution", {
                                    //             defaultValue: "Save Contribution",
                                    //           })
                                    //       : tr("common.next", { defaultValue: "Next" })}
                                    //   </Button>
                                    // )
                                    (
                                      <Button onClick={handleNextFormTab} disabled={saveLoading || savePluginLoading ||
                                        (isDeployedAgentMode(selectedMode) &&
                                          activeFormTab === "basic" &&
                                          isDeployedAgentBasicInfoNextBlocked(basicInfo, a2aConfigData))}>
                                        {activeFormTab === "catalog-policy"
                                          ? (isDeployedAgentMode(selectedMode)
                                            ? tr("common.next", { defaultValue: "Next" })
                                            : (saveLoading || savePluginLoading)
                                              ? tr("common.saving", { defaultValue: "Saving..." })
                                              : isSourceContributionSaved
                                                ? tr("common.next", { defaultValue: "Next" })
                                                : tr("ppl.registerActivate.buttons.saveContribution", { defaultValue: "Save Contribution" }))
                                          : tr("common.next", { defaultValue: "Next" })}
                                      </Button>
                                    )
                                }
                              />
                            )
                          )}
                      </div>
                    </div>
                    {isValidating && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">
                            {isSkillSourceFlow
                              ? tr("ppl.registerActivate.buttons.validatingSkill", { defaultValue: "Validating skill..." })
                              : tr("ppl.registerActivate.buttons.validatingAgent", { defaultValue: "Validating agent..." })}
                          </span>
                          <span className="text-foreground">45%</span>
                        </div>
                        <Progress value={45} className="h-2" />
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {currentStep === 4 && selectedAssetType === "mcp" && selectedMode === "deployedmcp" && (
                <Card>
                  <CardHeader>
                    <CardTitle>
                      {tr("ppl.registerActivate.mcp.step4.title", { defaultValue: "Register Deployed MCP" })}
                    </CardTitle>
                    <CardDescription>
                      {tr("ppl.registerActivate.mcp.step4.subtitle", {
                        defaultValue: "Provide the required information to register your MCP",
                      })}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <McpDeployedFlow
                      domainApiOptions={domainApiOptions}
                      departmentApiOptions={departmentApiOptions}
                      selectedDepartmentId={catalogDepartmentId}
                      selectedCatalogMap={selectedCatalogMap}
                      catalogData={fetchedCatalogData}
                      onExitStep={() => navigate(`${contributeBasePath}/asset/mcp/catalog`)}
                      onSavedSuccess={() => navigate(`${contributeBasePath}/dashboard?assetType=mcp`)}
                      user={String(userEmail || userUsername || user || "").trim()}
                    />
                  </CardContent>
                </Card>
              )}

              {/* Step 5: Validation Results */}
              {currentStep === 5 && (
                <Card>
                  <CardHeader>
                    <CardTitle>{tr("ppl.registerActivate.validationResults.title", { defaultValue: "Validation Results" })}</CardTitle>
                    <CardDescription>
                      {(() => {
                        const normalizedRows = isSkillSourceFlow
                          ? [{
                            status: (() => {
                              const skillStatus = String(skillValidationResult?.status || "").trim().toLowerCase();
                              if (["passed", "failed", "in_progress", "not_started"].includes(skillStatus)) {
                                return skillStatus;
                              }
                              return "not_started";
                            })(),
                          }]
                          : validations.map((row) => {
                            const status = String(row.validatorStatus || "").toLowerCase();
                            if (["not_started", "in_progress", "passed", "failed"].includes(status)) return { status };
                            return { status: "not_started" };
                          });
                        const passed = normalizedRows.filter(r => r.status === 'passed').length;
                        const warnings = 0;
                        const failed = normalizedRows.filter(r => r.status === 'failed').length;
                        return tr("ppl.registerActivate.validationResults.summaryLine", {
                          defaultValue:
                            "{{passed}} passed · {{warnings}} warnings · {{failed}} failed — {{status}}",
                          passed,
                          warnings,
                          failed,
                          status: failed > 0
                            ? tr("ppl.registerActivate.validationResults.fixErrorsFirst", { defaultValue: "Fix errors before submitting" })
                            : tr("ppl.registerActivate.validationResults.readyToSubmit", { defaultValue: "Ready to submit" }),
                        });
                      })()}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {isSkillSourceFlow ? (
                      <>
                        {(isValidating || validateSkillLoading || skillValidationResult.status === "in_progress") && (
                          <div className="rounded-md border border-border bg-muted/30 px-3 py-2 text-sm text-muted-foreground inline-flex items-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            {tr("ppl.registerActivate.validationResults.loading", { defaultValue: "Loading validation results..." })}
                          </div>
                        )}
                        <div className="rounded-xl border p-4">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                              {skillValidationResult.status === "passed" ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                              ) : skillValidationResult.status === "failed" ? (
                                <XCircle className="h-4 w-4 text-destructive" />
                              ) : (
                                <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />
                              )}
                              <span className="text-sm font-medium text-foreground">
                                {tr("ppl.registerActivate.validationResults.skillValidationName", { defaultValue: "Skill Validation" })}
                              </span>
                            </div>
                            <Badge variant={skillValidationResult.status === "passed" ? "default" : skillValidationResult.status === "failed" ? "destructive" : "secondary"}>
                              {tr(`ppl.registerActivate.validationResults.status.${skillValidationResult.status || "in_progress"}`, {
                                defaultValue: String(skillValidationResult.status || "in_progress"),
                              })}
                            </Badge>
                          </div>
                          <p className="mt-2 text-xs text-muted-foreground">
                            {skillValidationResult.message || tr("ppl.registerActivate.validationResults.inProgress", { defaultValue: "Validation in progress" })}
                          </p>
                          {String(skillValidationResult.result || "").trim() && (
                            <p className="mt-2 text-xs text-muted-foreground whitespace-pre-wrap">
                              {skillValidationResult.result}
                            </p>
                          )}
                          {skillValidationResult.status === "failed" && Array.isArray(skillValidationResult.violations) && skillValidationResult.violations.length > 0 && (
                            <div className="mt-3 space-y-2">
                              <p className="text-xs font-semibold text-foreground">
                                {tr("ppl.registerActivate.validationResults.violationsTitle", { defaultValue: "Violations" })}
                              </p>
                              {skillValidationResult.violations.map((violation, index) => (
                                <div key={`${violation?.section || "section"}-${index}`} className="rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs">
                                  <p className="font-medium text-foreground">
                                    {String(violation?.section || tr("common.section", { defaultValue: "Section" }))}
                                  </p>
                                  <p className="text-muted-foreground">{String(violation?.message || "")}</p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="flex justify-end pt-4">
                          <Button onClick={handleSubmitSkillReview} disabled={!isSkillValidationPassed || reviewSkillLoading}>
                            {reviewSkillLoading
                              ? tr("ppl.registerActivate.review.submitting", { defaultValue: "Submitting..." })
                              : tr("ppl.registerActivate.review.submit", { defaultValue: "Submit Review" })}
                          </Button>
                        </div>
                      </>
                    ) : (
                      <>
                        {validatorStatusLoading && (
                          <div className="rounded-md border border-border bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
                            {tr("ppl.registerActivate.validationResults.loading", { defaultValue: "Loading validation results..." })}
                          </div>
                        )}
                        {/* Summary bar */}
                        <div className="flex gap-3">
                          {[
                            { label: tr("common.passed", { defaultValue: "Passed" }), count: validations.filter((row) => String(row.validatorStatus || "").toLowerCase() === "passed").length, color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
                            { label: tr("common.warnings", { defaultValue: "Warnings" }), count: 0, color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
                            { label: tr("ppl.registerActivate.validationResults.failedLabel", { defaultValue: "Failed" }), count: validations.filter((row) => String(row.validatorStatus || "").toLowerCase() === "failed").length, color: 'text-destructive', bg: 'bg-destructive/10', border: 'border-destructive/20' },
                          ].map(s => (
                            <div key={s.label} className={`flex-1 rounded-xl border ${s.border} ${s.bg} p-3 text-center`}>
                              <p className={`text-xl font-bold ${s.color}`}>{s.count}</p>
                              <p className="text-xs text-muted-foreground">{s.label}</p>
                            </div>
                          ))}
                        </div>

                        {/* Grouped by category */}
                        {(() => {
                          const enhanced = validations.map((row) => {
                            const status = String(row.validatorStatus || "").toLowerCase();
                            const statusMessage = String(row?.validatorStatusMessage || "").trim();
                            const hasStatusMessage = Boolean(statusMessage);
                            return {
                              field: row.validatorName,
                              validationId: row.validationId,
                              status: ["not_started", "in_progress", "passed", "failed"].includes(status) ? status : "not_started",
                              message: hasStatusMessage
                                ? statusMessage
                                : row.updatedAt
                                  ? tr("ppl.registerActivate.validationResults.updatedAt", {
                                    defaultValue: "Updated at {{value}}",
                                    value: row.updatedAt,
                                  })
                                  : tr("ppl.registerActivate.validationResults.inProgress", { defaultValue: "Validation in progress" }),
                              category: tr("ppl.registerActivate.validationResults.category.validations", { defaultValue: "Validations" }),
                            };
                          });
                          const categories = [...new Set(enhanced.map(r => r.category || 'Other'))];
                          return categories.map(cat => {
                            const items = enhanced.filter(r => (r.category || 'Other') === cat);
                            const aggregateStatus = getValidationAggregateStatus(items);
                            return (
                              <div key={cat} className="space-y-2">
                                <div className="flex items-center gap-2">
                                  {aggregateStatus === "passed" ? (
                                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                                  ) : aggregateStatus === "failed" ? (
                                    <XCircle className="h-4 w-4 text-destructive" />
                                  ) : (
                                    <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />
                                  )}
                                  <h4 className="text-sm font-semibold text-foreground">{cat}</h4>
                                  <Badge variant="outline" className="text-[10px] ml-auto">
                                    {tr("ppl.registerActivate.validationResults.passedOfTotal", {
                                      defaultValue: "{{passed}}/{{total}} passed",
                                      passed: items.filter(r => r.status === 'passed').length,
                                      total: items.length,
                                    })}
                                  </Badge>
                                </div>
                                <div className="space-y-2 ml-6">
                                  {items.map((r, i) => (
                                    <div key={i} className={`rounded-xl border p-3 transition-colors ${r.status === 'failed' ? 'border-destructive/30 bg-destructive/5' :
                                      r.status === 'in_progress' ? 'border-blue-500/30 bg-blue-500/5' :
                                        r.status === 'not_started' ? 'border-muted bg-muted/30' :
                                          'border-border'
                                      }`}>
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                          {getValidationStatusIcon(r.status)}
                                          <span className="text-sm font-medium text-foreground">
                                            {String(r.field || "").replace(
                                              /\s*Agent$/,
                                              tr("ppl.registerActivate.validationResults.fieldSuffixValidation", {
                                                defaultValue: " Validation",
                                              })
                                            )}
                                          </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          {r.autoFixable && (
                                            <Badge variant="secondary" className="text-[10px] gap-1">
                                              <Sparkles className="h-2.5 w-2.5" />
                                              {tr("ppl.registerActivate.validationResults.autoFixable", { defaultValue: "Auto-fixable" })}
                                            </Badge>
                                          )}
                                          <Badge variant={r.status === 'passed' ? 'default' : r.status === 'failed' ? 'destructive' : 'secondary'}>
                                            {tr(`ppl.registerActivate.validationResults.status.${r.status}`, { defaultValue: r.status })}
                                          </Badge>
                                        </div>
                                      </div>
                                      <p className="text-xs text-muted-foreground mt-1 ml-6">{r.message}</p>
                                      {r.suggestion && (
                                        <div className="mt-2 ml-6 rounded-lg border border-primary/20 bg-primary/5 p-2.5">
                                          <div className="flex gap-2">
                                            <Lightbulb className="h-3.5 w-3.5 text-primary flex-shrink-0 mt-0.5" />
                                            <div>
                                              <p className="text-[11px] font-semibold text-primary">
                                                {tr("ppl.registerActivate.validationResults.suggestedFix", { defaultValue: "Suggested Fix" })}
                                              </p>
                                              <p className="text-[11px] text-muted-foreground mt-0.5">{r.suggestion}</p>
                                            </div>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          });
                        })()}

                        <div className="flex justify-end pt-4">
                          <Button onClick={handlePackageFromValidation} disabled={!allChecksPassed}>
                            {tr("ppl.registerActivate.dashboard.actions.package", { defaultValue: "Package" })}
                          </Button>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              )}
              <Dialog
                open={isFinalManifestOpen}
                onOpenChange={(open) => {
                  if (isPluginSourceFlow && reviewPluginLoading) return;
                  if (open && isPluginSourceFlow) {
                    setIsFinalManifestOpen(true);
                    void fetchPluginFinalManifestForPopup();
                    return;
                  }
                  setIsFinalManifestOpen(open);
                }}
              >
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <div className="flex items-center justify-between pr-8">
                      <DialogTitle>{tr("ppl.registerActivate.finalManifest.title", { defaultValue: "Final Manifest" })}</DialogTitle>
                      {(!isPluginSourceFlow || (!isPluginFinalManifestLoading && !pluginFinalManifestFetchError && Boolean(String(manifestDownloadPayload || "").trim()))) && (
                        <button
                          type="button"
                          className="rounded p-1 text-muted-foreground hover:text-foreground"
                          onClick={() => {
                            const blob = new Blob([manifestDownloadPayload], { type: "application/json" });
                            const url = URL.createObjectURL(blob);
                            const anchor = document.createElement("a");
                            anchor.href = url;
                            anchor.download = "final-manifest.json";
                            anchor.click();
                            URL.revokeObjectURL(url);
                          }}
                        >
                          <Download className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <DialogDescription>
                      {isPluginSourceFlow
                        ? tr("ppl.registerActivate.finalManifest.pluginSubtitle", {
                          defaultValue: "Review final manifest before submitting plugin for review.",
                        })
                        : tr("ppl.registerActivate.finalManifest.subtitle", { defaultValue: "Review final manifest before running validation." })}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="max-h-96 overflow-auto rounded-md border bg-muted/20 p-3">
                    {isPluginSourceFlow && isPluginFinalManifestLoading ? (
                      <div className="flex min-h-48 items-center justify-center">
                        <div className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          {tr("ppl.registerActivate.finalManifest.loading", { defaultValue: "Loading final manifest..." })}
                        </div>
                      </div>
                    ) : isPluginSourceFlow && pluginFinalManifestFetchError ? (
                      <div className="flex min-h-48 items-center justify-center">
                        <p className="text-sm text-destructive">{pluginFinalManifestFetchError}</p>
                      </div>
                    ) : (
                      <div className="text-xs">
                        <ReactMarkdown>{manifestMarkdown}</ReactMarkdown>
                      </div>
                    )}
                  </div>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={() => setIsFinalManifestOpen(false)}
                      disabled={isPluginSourceFlow && reviewPluginLoading}
                    >
                      {tr("common.cancel", { defaultValue: "Cancel" })}
                    </Button>
                    {isPluginSourceFlow ? (
                      <Button
                        onClick={handleSubmitPluginReview}
                        disabled={
                          !pluginValidationPassed ||
                          reviewPluginLoading ||
                          isPluginFinalManifestLoading ||
                          Boolean(pluginFinalManifestFetchError) ||
                          !String(manifestDownloadPayload || "").trim()
                        }
                      >
                        {reviewPluginLoading
                          ? tr("ppl.registerActivate.review.submitting", { defaultValue: "Submitting..." })
                          : tr("ppl.registerActivate.finalManifest.proceed", { defaultValue: "Proceed" })}
                      </Button>
                    ) : (
                      <Button onClick={handleValidateProceed} disabled={validateLoading || validateSkillLoading}>
                        {validateLoading || validateSkillLoading
                          ? tr("ppl.registerActivate.finalManifest.processing", { defaultValue: "Processing..." })
                          : tr("ppl.registerActivate.finalManifest.proceed", { defaultValue: "Proceed" })}
                      </Button>
                    )}
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              <Dialog open={isSkillValidationGuideOpen} onOpenChange={setIsSkillValidationGuideOpen}>
                <DialogContent className="max-w-3xl max-h-[80vh] overflow-auto">
                  <DialogHeader>
                    <DialogTitle>
                      {tr("ppl.registerActivate.source.validationGuideTitle", { defaultValue: "Validation Guide" })}
                    </DialogTitle>
                    <DialogDescription>
                      {tr("ppl.registerActivate.source.validationGuideSubtitle", { defaultValue: "Skill validation requirements and checks" })}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="rounded-md border bg-muted/20 p-4 text-sm leading-6">
                    <ReactMarkdown>{SKILL_VALIDATION_GUIDE_MARKDOWN}</ReactMarkdown>
                  </div>
                </DialogContent>
              </Dialog>
              <Dialog
                open={isValidationResponseOpen}
                onOpenChange={(open) => {
                  if (!open) {
                    handleCloseDataProductValidationResponse();
                    return;
                  }
                  setIsValidationResponseOpen(true);
                }}
              >
                <DialogContent className="max-w-2xl w-[95vw] max-h-[80vh] overflow-hidden p-0 flex flex-col">
                  <DialogHeader>
                    <DialogTitle className="px-6 pt-6">
                      {tr("ppl.registerActivate.validation.successTitle", { defaultValue: "Validation Successful" })}
                    </DialogTitle>
                    <DialogDescription className="px-6 pb-2">
                      Data Product manifest validation completed successfully.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="flex-1 overflow-y-auto px-6 pb-4">
                    <div className="space-y-4">
                      <div className="rounded-lg border bg-muted/30 p-4">
                        <p className="text-sm text-foreground whitespace-pre-wrap break-words">
                          <span className="font-semibold">Outcome:</span>{" "}
                          {validationResponseData?.outcome || "Not available"}
                        </p>
                      </div>
                      <div className="rounded-lg border bg-muted/30 p-4">
                        <p className="text-sm text-foreground whitespace-pre-wrap break-words">
                          <span className="font-semibold">Summary:</span>{" "}
                          {validationResponseData?.summary || "Not available"}
                        </p>
                      </div>
                      <div className="rounded-lg border bg-muted/30 p-4">
                        <p className="text-sm text-foreground whitespace-pre-wrap break-words">
                          <span className="font-semibold">Risk Level:</span>{" "}
                          {validationResponseData?.riskLevel || "Not available"}
                        </p>
                      </div>
                      <div className="rounded-lg border bg-muted/30 p-4">
                        <p className="text-sm font-semibold text-foreground mb-3">Findings</p>
                        <div className="max-h-56 overflow-y-auto pr-2 space-y-3">
                          {Array.isArray(validationResponseData?.findings) && validationResponseData.findings.length > 0 ? (
                            validationResponseData.findings.map((finding, idx) => (
                              <div key={idx} className="rounded-md border bg-background p-3 space-y-1">
                                <p className="text-xs text-foreground break-words">
                                  <span className="font-semibold">Severity Level:</span>{" "}
                                  {finding.severityLevel || "NA"}
                                </p>
                                <p className="text-xs text-foreground break-words">
                                  <span className="font-semibold">Manifest Field:</span>{" "}
                                  {finding.manifestField || "NA"}
                                </p>
                                <p className="text-xs text-foreground whitespace-pre-wrap break-words">
                                  <span className="font-semibold">Message:</span>{" "}
                                  {finding.message || "NA"}
                                </p>
                                <p className="text-xs text-foreground whitespace-pre-wrap break-words">
                                  <span className="font-semibold">Suggested Fix:</span>{" "}
                                  {finding.suggestedFix || "NA"}
                                </p>
                              </div>
                            ))
                          ) : (
                            <p className="text-xs text-muted-foreground">No findings available.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  <DialogFooter className="px-6 pb-6 pt-2">
                    <Button onClick={handleCloseDataProductValidationResponse}>
                      {tr("common.close", { defaultValue: "Close" })}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              <Dialog
                open={isDataProductSaveDialogOpen}
                onOpenChange={setIsDataProductSaveDialogOpen}
              >
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>{dataProductSaveDialog.title}</DialogTitle>
                    <DialogDescription>{dataProductSaveDialog.message}</DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <Button onClick={() => setIsDataProductSaveDialogOpen(false)}>
                      {tr("common.close", { defaultValue: "Close" })}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              <Dialog
                open={showManifestDownloadDialog}
                onOpenChange={setShowManifestDownloadDialog}
              >
                <DialogContent className="max-w-md"
                  onPointerDownOutside={(e) => e.preventDefault()} onPointerDownOutside={(e) => e.preventDefault()}
                >
                  <DialogHeader>
                    <DialogTitle>
                      Manifest Validation Requirement
                    </DialogTitle>

                    <DialogDescription>
                      Maintain the existing manifest structure.
                      Only edit the provided values; do not alter keys.
                    </DialogDescription>
                  </DialogHeader>

                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={() => setShowManifestDownloadDialog(false)}
                    >
                      Cancel
                    </Button>

                    <Button
                      onClick={() => {
                        setShowManifestDownloadDialog(false);
                        downloadDataProductManifest();
                      }}
                    >
                      Download
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </RegisterActivateDeployedAgentProvider>
  );
}