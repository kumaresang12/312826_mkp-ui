  import React, { useEffect, useMemo, useRef, useState } from 'react';
  import { useLazyQuery, useMutation, useQuery } from "@apollo/client/react";
  import ReactMarkdown from "react-markdown";
  import { Upload, FileJson, Server, Code, ChevronRight, CheckCircle2, XCircle, AlertCircle, Circle, Loader2, FileUp, Plus, Trash2, Target, Clock, DollarSign, Lightbulb, TrendingUp, LayoutDashboard, Lock, Bot, Sparkles, Image, Video, BookOpen, BarChart3, Tag, FileText, MessageSquare, Shield, Download, ExternalLink } from 'lucide-react';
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
  import { AssetTypeSelector } from './AssetTypeSelector';
  import { AudienceSelector } from './AudienceSelector';
  import { ComplianceCheckList } from './ComplianceCheckList';
  import { ContributionDashboard } from './ContributionDashboard';
  import { CatalogDestinationSelector } from './CatalogDestinationSelector';
  import { McpDeployedFlow } from './McpDeployedFlow';
  import manifestTemplate from "@/helpers/asset/files/manifest-template.json";
  import hostedAgentManifestTemplate from "@/helpers/asset/files/hostedagentmanifesttemplate.json";
  import {
    fetchActiveValidationsQuery,
    fetchAssetTypesQuery,
    fetchCatalogDataQuery,
    fetchDepartmentsQuery,
    fetchDomainsQuery,
    fetchRuntimesQuery,
    fetchValidatorStatusQuery,
    VALIDATE_DEPLOYED_AGENT_QUERY,
  } from "@/helpers/GraphQL/Queries";
  import { reviewContribution, saveContribution, validateContribution, ADD_AGENT_MUTATION, uploadDocumentationContribution, imageGenContribution, deploySourceCodeContribution, saveCustomRuntimeContribution } from "@/helpers/GraphQL/Mutations";
  import { decryptWithKeyIvAES, encryptWithKeyIvAES } from "@/helpers/util-common";
  import {
    getDeployedManifestEndpoints,
    getDeployedHealthReadinessPath,
    isPlaceholderManifestPath,
  } from '../../helpers/deployedManifestMap';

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
      enabled: true,
    },
  ];
  const mcpContributionModeMeta = [
    {
      id: "packagedmcp",
      title: "Packaged MCP",
      description: "Upload packaged MCP artifact for registration",
      icon: FileJson,
      enabled: false,
    },
    {
      id: "deployedmcp",
      title: "Deployed MCP",
      description: "Register an existing deployed MCP with manifest and connection checks",
      icon: Server,
      enabled: true,
    },
    {
      id: "sourcecodemcp",
      title: "Source Code",
      description: "Upload MCP source code for platform-managed build and deployment",
      icon: Code,
      enabled: false,
    },
  ];

  const FORM_TABS = ['technical', 'basic', 'roi', 'validation', 'catalog-policy', 'source', 'runtime'];
  const FORM_TABS_DEPLOYED = ['technical', 'basic', 'roi', 'validation'];
  const AUDIENCE_OPTIONS = ["Internal", "Consumer-Facing"];
  const INITIAL_BASIC_INFO = {
    name: "",
    version: "",
    description: "",
    domains: [],
    departmentId: "",
    hasUI: "",
    capabilities: [],
    deployedAgentEndpoint: "",
  };
  const INITIAL_ROI_VALUE = {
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
  const INITIAL_VALIDATION_FORM = {
    audience: [],
    a2aCompliant: "",
    mcpCompliant: "",
  };
  const roundToOneDecimal = (value) => {
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) return 0;
    return Math.round((numericValue + Number.EPSILON) * 10) / 10;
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

  const deployedMoneyToNumber = (value) => {
    const n = Number.parseFloat(String(value ?? "").replace(/[^0-9.-]/g, ""));
    return Number.isFinite(n) ? n : 0;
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

  /** Remove trailing commas before } or ] (respects JSON double-quoted strings). */
  const removeTrailingCommasFromJsonLike = (str) => {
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
  };

  /**
   * Deployed manifest templates often include // comments and trailing commas.
   * Strips block/line comments outside of strings, then trailing commas, then JSON.parse.
   */
  const parseDeployedManifestFileContent = (text) => {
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
  };

  const cloneJsonDeep = (value) => {
    try {
      return JSON.parse(JSON.stringify(value));
    } catch {
      return null;
    }
  };

  /**
   * Full contribution manifest for validateAgent (deployed flow only).
   * Matches backend shape: assetType, contributionType "Deployed", flat agent fields + deployment (snake_case).
   */
  const buildDeployedValidateAgentManifest = (manifestData, basicInfo) => {
    if (!manifestData || typeof manifestData !== "object") {
      return { manifest: null, missing: ["manifest"] };
    }
    const root = cloneJsonDeep(manifestData);
    if (!root || typeof root !== "object") {
      return { manifest: null, missing: ["manifest"] };
    }
    root.assetType = String(root.assetType || "Agent").trim() || "Agent";
    root.contributionType = "Deployed";

    const nameFromForm = String(basicInfo?.name || "").trim();
    if (nameFromForm) root.stepName = nameFromForm;
    const descFromForm = String(basicInfo?.description || "").trim();
    if (descFromForm) root.description = descFromForm;
    const verFromForm = String(basicInfo?.version || "").trim();
    if (verFromForm) root.version = verFromForm;
    if (Array.isArray(basicInfo?.capabilities) && basicInfo.capabilities.length > 0) {
      const caps = basicInfo.capabilities.map((c) => String(c).trim()).filter(Boolean);
      if (caps.length) root.capabilities = caps;
    }

    const dep =
      root.deployment && typeof root.deployment === "object"
        ? root.deployment
        : (root.deployment = {});

    const se =
      dep.service_endpoint && typeof dep.service_endpoint === "object"
        ? dep.service_endpoint
        : (dep.service_endpoint = {});
    if (!se.base_url && dep.serviceEndpoint && typeof dep.serviceEndpoint === "object") {
      const c = dep.serviceEndpoint;
      se.base_url = String(c.base_url ?? c.baseUrl ?? "").trim() || se.base_url;
    }

    const ie =
      dep.invocation_endpoint && typeof dep.invocation_endpoint === "object"
        ? dep.invocation_endpoint
        : (dep.invocation_endpoint = {});
    if (!ie.route && dep.invocationEndpoint && typeof dep.invocationEndpoint === "object") {
      ie.route = String(dep.invocationEndpoint.route ?? dep.invocationEndpoint.path ?? "").trim() || ie.route;
    }

    const combinedOverride =
      basicInfo?.hasUI === "yes" ? String(basicInfo?.deployedAgentEndpoint ?? "").trim() : "";
    if (combinedOverride) {
      const parsed = parseDeployedEditableEndpoint(combinedOverride);
      if (parsed.baseUrl) se.base_url = parsed.baseUrl;
      if (parsed.route) ie.route = parsed.route;
    } else {
      const ep = getDeployedManifestEndpoints(manifestData);
      if (ep.baseUrl && !String(se.base_url || "").trim()) se.base_url = ep.baseUrl;
      const r = String(ep.route || "").trim();
      if (r && !String(ie.route || "").trim()) ie.route = r;
    }

    const health =
      dep.health && typeof dep.health === "object" ? dep.health : (dep.health = {});
    const readiness =
      health.readiness && typeof health.readiness === "object"
        ? health.readiness
        : (health.readiness = {});
    const pathRaw = String(readiness.path ?? "").trim();
    let effectiveReadinessPath =
      pathRaw && !isPlaceholderManifestPath(pathRaw) ? pathRaw : getDeployedHealthReadinessPath(root);
    const baseUrlEff = String(se.base_url || "").trim();
    const routeEff = String(ie.route || "").trim();
    if (!effectiveReadinessPath && baseUrlEff && routeEff) {
      effectiveReadinessPath = "/health";
    }
    if (effectiveReadinessPath) {
      readiness.path = effectiveReadinessPath;
    }

    const hasUI =
      dep.hasUI && typeof dep.hasUI === "object" ? dep.hasUI : (dep.hasUI = {});
    if (basicInfo?.hasUI === "yes") {
      hasUI.enabled = "True";
    } else if (basicInfo?.hasUI === "no") {
      hasUI.enabled = "False";
    }

    const stepName = String(root.stepName || "").trim();
    const missing = [];
    if (!stepName) missing.push("stepName");
    if (!baseUrlEff) missing.push("deployment.service_endpoint.base_url");
    if (!routeEff) missing.push("deployment.invocation_endpoint.route");
    if (!String(readiness.path || "").trim()) missing.push("deployment.health.readiness.path");

    return { manifest: root, missing };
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

  export function RegisterActivateTab({ baseRoute = "/ppl-reinv-engineering", user = "" }) {
    const { t: tr, i18n } = useTranslation();
    const { groups = [], email: userEmail, username: userUsername } = useSelector((state) => state.UserReducer || {});
    const validatorStatusMap = useSelector((state) => state.commonReducer?.validatorStatusMap || {});
    const imageGenerationStatusMap = useSelector((state) => state.commonReducer?.imageGenerationStatusMap || {});
    const usergroups = groups?.length
      ? groups
      : [
        "/DefaultProject",
        "/Engineering",
        "/Finance",
        "/Global",
        "/IT",
        "/cloveui-group",
        "/Marketing"
      ];
    const navigate = useNavigate();
    const location = useLocation();
    const [selectedCatalogMap, setSelectedCatalogMap] = useState({});
    const [selectedMode, setSelectedMode] = useState(null);
    const [activeFormTab, setActiveFormTab] = useState("technical");
    const [isCapabilityInputOpen, setIsCapabilityInputOpen] = useState(false);
    const [capabilityInput, setCapabilityInput] = useState("");
    const [manifestFileName, setManifestFileName] = useState("");
    const [manifestFileContent, setManifestFileContent] = useState("");
    const [manifestData, setManifestData] = useState(null);
    const [manifestErrors, setManifestErrors] = useState([]);
    const manifestInputRef = useRef(null);
    const [isFinalManifestOpen, setIsFinalManifestOpen] = useState(false);
    const documentationInputRefs = useRef({});
    const [documentationUploadMap, setDocumentationUploadMap] = useState({});
    const [documentationUploadLoadingMap, setDocumentationUploadLoadingMap] = useState({});
    const [isSourceContributionSaved, setIsSourceContributionSaved] = useState(false);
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
      ingressPath: "",
      namespace: "",
      regcredName: "",
      runtimeName: "",
      invokePath: "",
      hasUi: "false",
      port: "",
    });
    const [testDeployLoading, setTestDeployLoading] = useState(false);
    const [testDeploySuccess, setTestDeploySuccess] = useState(false);
    const [testDeployRoute, setTestDeployRoute] = useState("");
    const [runtimeSaveSuccess, setRuntimeSaveSuccess] = useState(false);
    const [contributionId, setContributionId] = useState(null);
    const [agentId, setAgentId] = useState(null);
    const [savedSource, setSavedSource] = useState({ repoUrl: "", branch: "" });
    const [finalManifest, setFinalManifest] = useState("");
    const [basicInfo, setBasicInfo] = useState(INITIAL_BASIC_INFO);
    const [roiValue, setRoiValue] = useState(INITIAL_ROI_VALUE);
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
    const validationRouteMatch = normalizedPath.match(/\/asset\/agent\/catalog\/sourcecode\/validation:(.+)$/);
    const packageRouteMatch = normalizedPath.match(/\/asset\/agent\/catalog\/sourcecode\/package:(.+)$/);
    const encryptedContributionIdFromPath = validationRouteMatch?.[1] ? decodeURIComponent(validationRouteMatch[1]) : "";
    const encryptedContributionIdFromPackagePath = packageRouteMatch?.[1] ? decodeURIComponent(packageRouteMatch[1]) : "";
    const currentStep = validationRouteMatch
      ? 5
      : packageRouteMatch
        ? 4
      : normalizedPath.endsWith("/asset/agent/catalog/sourcecode") || normalizedPath.endsWith("/asset/agent/catalog/packagedagent") || normalizedPath.endsWith("/asset/agent/catalog/deployed") || normalizedPath.endsWith("/asset/mcp/catalog/deployedmcp")
        ? 4
        : normalizedPath.endsWith("/asset/agent/catalog") || normalizedPath.endsWith("/asset/mcp/catalog")
          ? 3
          : normalizedPath.endsWith("/asset/agent") || normalizedPath.endsWith("/asset/mcp")
            ? 2
            : 1;
    const selectedAssetType = useMemo(() => {
      if (normalizedPath.includes("/asset/mcp")) return "mcp";
      if (normalizedPath.includes("/asset/agent")) return "agent";
      return null;
    }, [normalizedPath]);
    const formTabOrder = useMemo(
      () => {
        if (selectedMode === "deployed") return FORM_TABS_DEPLOYED;
        if (isRuntimePackageMode) return ["source", "runtime"];
        return FORM_TABS;
      },
      [selectedMode, isRuntimePackageMode]
    );
    const [isValidating, setIsValidating] = useState(false);
    const [validationComplete, setValidationComplete] = useState(false);
    const [deployedAgentValidatePassed, setDeployedAgentValidatePassed] = useState(false);
    const [deployedValidateDialogOpen, setDeployedValidateDialogOpen] = useState(false);
    const [deployedValidateDialog, setDeployedValidateDialog] = useState({
      variant: "default",
      title: "",
      description: "",
      bullets: [],
      chatMarkdown: "",
    });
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
    const shouldFetchAssetTypes = normalizedPath === `${contributeBasePath}/asset`;
    const shouldFetchCatalogData =
      normalizedPath.startsWith(`${contributeBasePath}/asset/agent`) ||
      normalizedPath.startsWith(`${contributeBasePath}/asset/mcp`);
    const { data: assetTypeData, loading: assetTypesLoading, error: assetTypesError } = useQuery(fetchAssetTypesQuery, {
      fetchPolicy: "no-cache",
      skip: !shouldFetchAssetTypes,
    });
    const fetchedAssetTypes = assetTypeData?.fetchAssetTypes?.data || [];
    const { data: catalogDataResponse, loading: catalogDataLoading, error: catalogDataError } = useQuery(fetchCatalogDataQuery, {
      fetchPolicy: "no-cache",
      skip: !shouldFetchCatalogData,
      variables: { lang: i18n?.language || "en" },
    });
    const fetchedCatalogData = catalogDataResponse?.fetchCatalogData?.data || [];
    const { data: domainsResponse } = useQuery(fetchDomainsQuery, {
      fetchPolicy: "no-cache",
      skip: !(currentStep === 4),
    });
    const { data: departmentsResponse } = useQuery(fetchDepartmentsQuery, {
      fetchPolicy: "no-cache",
      skip: !(currentStep === 4),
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
    const isCommonRuntimeSelected = useMemo(() => {
      if (!selectedRuntimeOption) return false;
      const commonType = selectedRuntimeOption?.commonRuntimeType;
      if (commonType === true) return true;
      const normalizedCommonType = String(commonType ?? "").trim().toLowerCase();
      if (normalizedCommonType === "true" || normalizedCommonType === "yes" || normalizedCommonType === "common" || normalizedCommonType === "common runtime") {
        return true;
      }
      const runtimeNameNormalized = String(selectedRuntimeOption?.runtimeName || "").trim().toLowerCase();
      const runtimeTypeNormalized = String(selectedRuntimeOption?.runtimeType || "").trim().toLowerCase();
      return runtimeNameNormalized === "common runtime" || runtimeTypeNormalized === "common runtime";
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
    const complianceChecks = checksResponse?.fetchActiveValidations?.data || [];
    const { data: validatorStatusResponse, loading: validatorStatusLoading } = useQuery(fetchValidatorStatusQuery, {
      variables: { contributionId },
      fetchPolicy: "no-cache",
      skip: !contributionId,
    });
    const [runSaveContribution, { loading: saveLoading }] = useMutation(saveContribution);
    const [runValidateContribution, { loading: validateLoading }] = useMutation(validateContribution);
    const [runReviewContribution, { loading: reviewLoading }] = useMutation(reviewContribution);
    const [runAddAgent, { loading: addAgentLoading }] = useMutation(ADD_AGENT_MUTATION);
    const [runUploadDocumentationContribution] = useMutation(uploadDocumentationContribution);
    const [runImageGenContribution] = useMutation(imageGenContribution);
    const [runDeploySourceCodeContribution] = useMutation(deploySourceCodeContribution);
    const [runSaveCustomRuntimeContribution, { loading: saveCustomRuntimeLoading }] = useMutation(saveCustomRuntimeContribution);
    const [validateDeployedAgent, { loading: validateDeployedAgentLoading }] = useLazyQuery(VALIDATE_DEPLOYED_AGENT_QUERY, {
      fetchPolicy: "no-cache",
    });

    const canAccessDashboard = true; // Engineering persona
    const resetContributionFlowState = () => {
      setSelectedCatalogMap({});
      setSelectedMode(null);
      setActiveFormTab("technical");
      setIsCapabilityInputOpen(false);
      setCapabilityInput("");
      setManifestFileName("");
      setManifestFileContent("");
      setManifestData(null);
      setManifestErrors([]);
      if (manifestInputRef.current) {
        manifestInputRef.current.value = "";
      }
      documentationInputRefs.current = {};
      setDocumentationUploadMap({});
      setDocumentationUploadLoadingMap({});
      setIsSourceContributionSaved(false);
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
        ingressPath: "",
        namespace: "",
        regcredName: "",
        runtimeName: "",
        invokePath: "",
        hasUi: "false",
        port: "",
      });
      setTestDeployLoading(false);
      setTestDeploySuccess(false);
      setTestDeployRoute("");
      setRuntimeSaveSuccess(false);
      setContributionId(null);
      setAgentId(null);
      setSavedSource({ repoUrl: "", branch: "" });
      setFinalManifest("");
      setBasicInfo(INITIAL_BASIC_INFO);
      setRoiValue(INITIAL_ROI_VALUE);
      setValidationForm(INITIAL_VALIDATION_FORM);
      setTabErrorMessage("");
      setBasicErrors({});
      setRoiErrors({});
      setValidationErrors({});
      setIsValidating(false);
      setValidationComplete(false);
      setIsFinalManifestOpen(false);
      setDeployedAgentValidatePassed(false);
      setDeployedValidateDialogOpen(false);
    };
    const agentContributionModes = useMemo(
      () => agentContributionModeMeta.map((mode) => ({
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

    useEffect(() => {
      if (!encryptedContributionIdFromPath) return;
      const decryptedContributionId = decodeContributionIdFromUrl(encryptedContributionIdFromPath);
      if (decryptedContributionId) {
        setContributionId(decryptedContributionId);
        setValidationComplete(true);
        setIsRuntimePackageMode(false);
        setSelectedMode("sourcecode");
      }
    }, [encryptedContributionIdFromPath, hasEncryptionConfig]);

    useEffect(() => {
      if (!encryptedContributionIdFromPackagePath) return;
      const { contributionId: decodedContributionId, agentId: decodedAgentId } = parsePackageRoutePayload(encryptedContributionIdFromPackagePath);
      if (!decodedContributionId) return;
      setContributionId(decodedContributionId);
      if (Number.isFinite(decodedAgentId)) {
        setAgentId(decodedAgentId);
      }
      setValidationComplete(false);
      setSelectedMode("sourcecode");
      setIsSourceContributionSaved(true);
      setIsRuntimePackageMode(true);
      setActiveFormTab("runtime");
    }, [encryptedContributionIdFromPackagePath, hasEncryptionConfig]);

    useEffect(() => {
      if (!buildImageRequestStartedAt) return;
      if (!liveImageGenerationStatus) return;
      const rawTimestamp = liveImageGenerationEvent?.timestamp;
      const eventTimestamp =
        typeof rawTimestamp === "string"
          ? Date.parse(rawTimestamp)
          : Number(rawTimestamp || 0);
      if (Number.isFinite(eventTimestamp) && eventTimestamp > 0 && eventTimestamp < buildImageRequestStartedAt) {
        return;
      }
      if (liveImageGenerationStatus === "failed") {
        setBuildImageInProgress(false);
        setBuildImageSuccess(false);
        setBuildImageError(
          tr("ppl.registerActivate.runtime.build.failedDesc", {
            defaultValue: "Unable to build image.",
          })
        );
        return;
      }
      if (liveImageGenerationStatus === "succeeded" || liveImageGenerationStatus === "success") {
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
    }, [liveImageGenerationEvent, liveImageGenerationStatus, buildImageRequestStartedAt, tr]);

    useEffect(() => {
      if (activeFormTab === "runtime") return;
      setBuildImageInProgress(false);
      setBuildImageRequestStartedAt(null);
      setBuildImageSuccess(false);
      setBuildImageError("");
      setBuildImageResult({ imageName: "" });
      setDeployValues((prev) => ({ ...prev, port: "" }));
      setTestDeploySuccess(false);
      setTestDeployRoute("");
      setRuntimeSaveSuccess(false);
    }, [activeFormTab]);

    useEffect(() => {
      if (selectedMode === "deployed") {
        const perRunMin = deployedTimeSavedToMinutes(roiValue.timeSavedPerRun);
        const runs = deployedMoneyToNumber(roiValue.estimatedRunsPerMonth);
        const manual = deployedMoneyToNumber(roiValue.monthlyManualCost);
        const price = deployedMoneyToNumber(roiValue.estimatedMonthlyPrice);
        const costPerRunTotal = deployedMoneyToNumber(roiValue.pricePerRun) * runs;
        const hoursSavedPerMo = (perRunMin * runs) / 60;
        const estimatedNetValue = manual - price;
        const estimatedRoi = costPerRunTotal > 0 ? (estimatedNetValue / costPerRunTotal) * 100 : 0;
        setRoiEstimates({
          estimatedTimeSaved: roundToOneDecimal(hoursSavedPerMo),
          estimatedNetValue: roundToOneDecimal(estimatedNetValue),
          estimatedRoi: roundToOneDecimal(estimatedRoi),
        });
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
    }, [
      selectedMode,
      roiValue.timeSavedPerRun,
      roiValue.estimatedRunsPerMonth,
      roiValue.monthlyManualCost,
      roiValue.estimatedMonthlyPrice,
      roiValue.pricePerRun,
      roiValue.timeSavedPerExecution,
      roiValue.costPerExecution,
      roiValue.executionsPerMonth,
      roiValue.monthlyManualEffort,
      roiValue.monthlyManualCost,
    ]);

    useEffect(() => {
      const departmentId = Number(selectedDepartmentApiId);
      if (currentStep === 4 && activeFormTab === "validation" && Number.isFinite(departmentId) && departmentId > 0) {
        fetchComplianceChecks({
          variables: {
            departmentId,
            assetType: "Agent",
            contributionType: "source_code",
          },
        });
      }
    }, [activeFormTab, currentStep, fetchComplianceChecks, selectedDepartmentApiId]);

    const handleTopTabSwitch = (value) => {
      if (value === "dashboard") {
        navigate(`${contributeBasePath}/dashboard`);
        return;
      }
      navigate(`${contributeBasePath}/asset`);
    };

    const handleAssetTypeSelect = (type) => {
      const normalizedType = type === "agents" ? "agent" : type;
      if (normalizedType !== "agent" && normalizedType !== "mcp") return;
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
    const canContinueCatalog = useMemo(() => Object.values(selectedCatalogMap).some((items) => items.length > 0), [selectedCatalogMap]);
    const handleCatalogNext = () => {
      if (!canContinueCatalog || !selectedAssetType) return;
      navigate(`${contributeBasePath}/asset/${selectedAssetType}/catalog`);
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
      try {
        const text = await file.text();
        setManifestFileContent(text);
        setManifestData(null);
      } catch {
        setManifestFileContent("");
        setManifestData(null);
      }
    };
    const clearManifestFile = () => {
      setManifestFileName("");
      setManifestFileContent("");
      setManifestData(null);
      setManifestErrors([]);
      setDeployedAgentValidatePassed(false);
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
      if (value === "Internal") return "internal";
      if (value === "Consumer-Facing") return "external";
      return String(value || "").trim().toLowerCase();
    };
    const applyManifestToFormState = (parsedManifest) => {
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
        : (rawDomain ? [String(rawDomain).replace(/\//g, " ").trim()].filter(Boolean) : []);
      const matchedDomains = manifestDomains
        .map((domain) => domainApiOptions.find((option) => {
          const optionName = String(option?.domainName || "").toLowerCase();
          const domainName = domain.toLowerCase();
          return optionName === domainName || optionName.includes(domainName) || domainName.includes(optionName);
        }))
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
      const hasUiRaw = parsedManifest.deployment?.hasUI?.enabled;
      const hasUISelect =
        hasUiRaw === true || String(hasUiRaw ?? "").trim().toLowerCase() === "true"
          ? "yes"
          : hasUiRaw === false || String(hasUiRaw ?? "").trim().toLowerCase() === "false"
            ? "no"
            : "";
      const { baseUrl: depBase, route: depRoute } = getDeployedManifestEndpoints(parsedManifest);
      const combinedEndpoint = combineDeployedAgentEndpoint(depBase, depRoute);
      const capList = Array.isArray(parsedManifest.capabilities)
        ? parsedManifest.capabilities
        : Array.isArray(basic.capabilities)
          ? basic.capabilities
          : null;
      const manifestCapabilities = Array.isArray(capList)
        ? capList.map((c) => String(c).trim()).filter(Boolean)
        : null;

      setBasicInfo((prev) => ({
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
        hasUI: hasUISelect || prev.hasUI,
        capabilities: manifestCapabilities != null ? manifestCapabilities : prev.capabilities,
        deployedAgentEndpoint: combinedEndpoint || prev.deployedAgentEndpoint,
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
          : (Array.isArray(parsedManifest?.audience?.target_audience)
            ? parsedManifest.audience.target_audience.map(normalizeAudienceValue).filter(Boolean)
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
      let parsedManifest = null;
      if (selectedMode === "deployed") {
        try {
          parsedManifest = JSON.parse(manifestFileContent);
        } catch {
          try {
            parsedManifest = parseDeployedManifestFileContent(manifestFileContent);
          } catch {
            setManifestErrors([
              tr("ppl.registerActivate.manifest.errors.parseFailed", {
                defaultValue: "Unable to parse JSON manifest file.",
              }),
            ]);
            return false;
          }
        }
      } else {
        try {
          parsedManifest = JSON.parse(manifestFileContent);
        } catch {
          setManifestErrors([
            tr("ppl.registerActivate.manifest.errors.parseFailed", {
              defaultValue: "Unable to parse JSON manifest file.",
            }),
          ]);
          return false;
        }
      }
      if (selectedMode === "deployed") {
        if (!parsedManifest || typeof parsedManifest !== "object") {
          setManifestErrors([
            tr("ppl.registerActivate.manifest.errors.invalidDeployed", {
              defaultValue: "Invalid manifest file.",
            }),
          ]);
          return false;
        }
        setManifestErrors([]);
        setManifestData(parsedManifest);
        setDeployedAgentValidatePassed(false);
        applyManifestToFormState(parsedManifest);
        return true;
      }
      const validSubset = isSubsetOfTemplate(manifestTemplate, parsedManifest);
      if (!validSubset) {
        setManifestErrors([
          tr("ppl.registerActivate.manifest.errors.invalidSubset", {
            defaultValue: "Uploaded manifest is not a valid subset of template manifest.",
          }),
        ]);
        return false;
      }
      setManifestErrors([]);
      setManifestData(parsedManifest);
      applyManifestToFormState(parsedManifest);
      return true;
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
      } else if (basicInfo.description.trim().length < 300) {
        errors.description = tr("ppl.registerActivate.basic.errors.descriptionMin", { defaultValue: "Description must be at least 300 characters." });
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
      if (selectedMode === "deployed") {
        if (!basicInfo.hasUI) {
          errors.hasUI = tr("ppl.registerActivate.basic.errors.hasUIRequired", { defaultValue: "Has UI is required." });
        }
        if (basicInfo.hasUI === "yes" && !basicInfo.deployedAgentEndpoint.trim()) {
          errors.deployedAgentEndpoint = tr("ppl.registerActivate.basic.errors.deployedEndpointRequired", {
            defaultValue: "Agent endpoint is required.",
          });
        }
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
      const contributionIdString = String(contributionId || "").trim();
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
        const response = await runUploadDocumentationContribution({
          variables: {
            contributionId: contributionIdString,
            fileName,
            content: fileText,
          },
        });
        const payload = response?.data?.uploadContributionDocumentation;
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
            payload?.uploadedFilePath ||
            tr("ppl.registerActivate.catalogPolicy.docs.uploadSuccessDesc", {
              defaultValue: "wiki.txt has been uploaded.",
            }),
        });
      } catch {
        markDocumentationUploaded(itemKey, false);
        toast({
          title: tr("ppl.registerActivate.catalogPolicy.docs.errors.uploadFailed", { defaultValue: "Wiki upload failed" }),
          description: tr("ppl.registerActivate.catalogPolicy.docs.errors.uploadFailedDesc", {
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
      if (selectedMode === "deployed") {
        if (!String(roiValue.pricePerRun ?? "").trim()) {
          errors.pricePerRun = tr("ppl.registerActivate.roi.errors.deployed.pricePerRun", { defaultValue: "Price per run is required." });
        }
        if (!String(roiValue.timeSavedPerRun ?? "").trim()) {
          errors.timeSavedPerRun = tr("ppl.registerActivate.roi.errors.deployed.timeSavedPerRun", { defaultValue: "Time saved per run is required." });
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
      const errors = {};
      if (!validationForm.audience.length) {
        errors.audience = tr("ppl.registerActivate.validation.errors.audienceRequired", { defaultValue: "Select at least one audience." });
      }
      // A2A/MCP manual fields are intentionally disabled from Validation tab
      // and should not block navigation.
      setValidationErrors(errors);
      if (Object.keys(errors).length > 0) {
        setTabErrorMessage(
          tr("ppl.registerActivate.validation.errors.tabError", { defaultValue: "Please fix the highlighted errors in Validation." })
        );
        toast({
          title: tr("ppl.registerActivate.validation.errors.toastTitle", { defaultValue: "Validation tab has validation errors" }),
          description: tr("ppl.registerActivate.common.validationToastDesc", { defaultValue: "Please review field-level messages and try again." }),
          variant: "destructive",
        });
        return false;
      }
      setTabErrorMessage("");
      return true;
    };
    const openValidationDialog = () => setIsFinalManifestOpen(true);
    const handleValidateProceed = async () => {
      if (!contributionId || !savedSource.repoUrl || !savedSource.branch) return;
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
      const resolvedCreatedBy = String(user || "").trim() || "unknown";
      setIsValidating(true);
      try {
        const response = await runValidateContribution({
          variables: {
            branch: savedSource.branch,
            contributionAsset: selectedMode === "sourcecode" ? "source_code" : "packaged",
            contributionId,
            createdBy: resolvedCreatedBy,
            domains: selectedDomainNames,
            repoUrl: savedSource.repoUrl,
            validators,
            departmentId: selectedDepartmentApiId,
            agentId: validateAgentId,
          },
        });
        const payload = response?.data?.validateContribution;
        if (payload?.statusCode === 200) {
          const encryptedContributionId = encodeContributionIdForUrl(String(contributionId));
          setValidationComplete(true);
          setIsFinalManifestOpen(false);
          navigate(`${contributeBasePath}/asset/agent/catalog/sourcecode/validation:${encodeURIComponent(encryptedContributionId)}`);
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
      } catch {
        toast({
          title: tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
          description: tr("ppl.registerActivate.validation.failedDesc", { defaultValue: "Unable to run validation." }),
          variant: "destructive",
        });
      } finally {
        setIsValidating(false);
      }
    };
    const handleSubmitReview = async () => {
      const validationData = validatorStatusResponse?.fetchValidatorStatus?.data;
      // Prioritize server-fetched validation context for the selected contribution
      // to avoid stale values from local form state.
      const resolvedAgentId = validationData?.agentId ?? agentId;
      const resolvedBranch = validationData?.branch || savedSource.branch || "";
      const resolvedName = validationData?.name || basicInfo.name || "";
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
      } catch {
        toast({
          title: tr("ppl.registerActivate.review.failedTitle", { defaultValue: "Review failed" }),
          description: tr("ppl.registerActivate.review.failedDesc", { defaultValue: "Unable to submit review." }),
          variant: "destructive",
        });
      }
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
      navigate(`${contributeBasePath}/asset/agent/catalog/sourcecode/package:${encodeURIComponent(encodedContributionId)}`);
    };
    const handleBack = () => {
      setTabErrorMessage("");
      if (isRuntimePackageMode) return;
      if (currentStep === 2) navigate(`${contributeBasePath}/asset`);
      else if (currentStep === 3) navigate(`${contributeBasePath}/asset/${selectedAssetType || "agent"}`);
      else if (currentStep === 5) {
        setValidationComplete(false);
        navigate(`${contributeBasePath}/asset/agent/catalog/sourcecode`);
      }
      else if (currentStep === 4) {
        if (selectedMode !== "deployed" && isSourceContributionSaved) {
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
          if (selectedMode === "deployed" && activeFormTab === "validation") {
            setDeployedAgentValidatePassed(false);
          }
          setActiveFormTab(formTabOrder[currentTabIndex - 1]);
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
      const runtimeType = String(
        selectedRuntimeOption?.runtimeType || selectedRuntimeOption?.commonRuntimeType || ""
      ).trim();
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
      setDeployValues((prev) => ({ ...prev, port: "", runtimeName: String(selectedRuntimeOption?.runtimeName || prev.runtimeName || "").trim() }));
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
      } catch {
        const errorMessage = tr("ppl.registerActivate.runtime.build.failedDesc", {
          defaultValue: "Unable to build image.",
        });
        setBuildImageError(errorMessage);
        setBuildImageSuccess(false);
        setBuildImageInProgress(false);
        setBuildImageRequestStartedAt(null);
        toast({
          title: tr("ppl.registerActivate.runtime.build.failedTitle", { defaultValue: "Build image failed" }),
          description: errorMessage,
          variant: "destructive",
        });
      } finally {
        setBuildImageLoading(false);
      }
    };
    const handleTestDeploy = async () => {
      const contributionIdRaw = String(contributionId || "").trim();
      const imageNameRaw = String(buildImageResult.imageName || "").trim();
      const portRaw = String(deployValues.port || "").trim();
      const parsedPort = Number.parseInt(portRaw, 10);
      const runtimeNameRaw = String(deployValues.runtimeName || "").trim();
      if (!contributionIdRaw || !imageNameRaw || !runtimeNameRaw || !Number.isFinite(parsedPort)) {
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
        const response = await runDeploySourceCodeContribution({
          variables: {
            appName: String(basicInfo.name || "agent-source").trim(),
            configmapValues: configmapText,
            contributionId: contributionIdRaw,
            dns: String(deployValues.dns || "").trim(),
            image: imageNameRaw,
            ingressPath: String(deployValues.ingressPath || "").trim(),
            namespace: String(deployValues.namespace || "").trim(),
            port: parsedPort,
            regcredName: String(deployValues.regcredName || "").trim(),
            runtimeName: runtimeNameRaw,
            hasUi: String(deployValues.hasUi || "false").trim().toLowerCase() === "true",
            invokePath: String(deployValues.invokePath || "").trim(),
          },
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
      } catch {
        setTestDeploySuccess(false);
        setTestDeployRoute("");
        setRuntimeSaveSuccess(false);
        toast({
          title: tr("ppl.registerActivate.runtime.deploy.failedTitle", { defaultValue: "Test deploy failed" }),
          description: tr("ppl.registerActivate.runtime.deploy.failedDesc", { defaultValue: "Unable to run test deploy." }),
          variant: "destructive",
        });
      } finally {
        setTestDeployLoading(false);
      }
    };
    const handleSaveCustomRuntime = async () => {
      const contributionIdRaw = String(contributionId || "").trim();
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
      try {
        const response = await runSaveCustomRuntimeContribution({
          variables: { contributionId: contributionIdRaw },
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
      } catch {
        setRuntimeSaveSuccess(false);
        toast({
          title: tr("ppl.registerActivate.runtime.save.failedTitle", { defaultValue: "Save failed" }),
          description: tr("ppl.registerActivate.runtime.save.failedDesc", {
            defaultValue: "Unable to save runtime configuration.",
          }),
          variant: "destructive",
        });
      }
    };
    const handleFormTabChange = (nextTab) => {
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
        if (selectedMode === "deployed" && activeFormTab === "validation") {
          setDeployedAgentValidatePassed(false);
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
        const rawStatus = liveData?.status ?? row?.validatorStatus ?? "not_started";
        const normalizedStatus = String(rawStatus || "").toLowerCase();
        const status = ["not_started", "in_progress", "passed", "failed"].includes(normalizedStatus)
          ? normalizedStatus
          : "not_started";
        return {
          ...row,
          validationId: row?.validationId ?? row?.id,
          validatorStatus: status,
        };
      });
    }, [validatorRows, validatorStatusMap, contributionId]);
    const allChecksPassed = validations.length > 0 && validations.every((row) => (row.validatorStatus || "").toLowerCase() === "passed");
    const manifestDownloadPayload = useMemo(() => {
      if (typeof finalManifest === "string" && finalManifest.trim()) {
        try {
          return JSON.stringify(JSON.parse(finalManifest), null, 2);
        } catch {
          return finalManifest;
        }
      }
      return JSON.stringify(manifestData || {}, null, 2);
    }, [finalManifest, manifestData]);
    const manifestMarkdown = useMemo(() => `\`\`\`json\n${manifestDownloadPayload || "{}"}\n\`\`\``, [manifestDownloadPayload]);
    const normalizedChecks = useMemo(() => {
      return complianceChecks.map((check) => {
        const audiences = Array.isArray(check.audience)
          ? check.audience
          : String(check.audience || "")
            .split(",")
            .map((value) => value.trim())
            .filter(Boolean);
        const appliesTo = audiences.length > 0 ? audiences.map(normalizeAudienceValue).filter(Boolean) : AUDIENCE_OPTIONS;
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
    }, [complianceChecks]);
    const mandatoryCountsByAudience = useMemo(() => {
      return AUDIENCE_OPTIONS.reduce((acc, audience) => {
        acc[audience] = normalizedChecks.filter((check) => check.mandatory && check.appliesTo.includes(audience)).length;
        return acc;
      }, {});
    }, [normalizedChecks]);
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
      if (selectedMode !== "deployed") {
        manifestPayload.assetType = "Agent";
        manifestPayload.contributionType = "SourceCode";
        manifestPayload.stepName = String(basicInfo.name || baseManifest.stepName || "").trim();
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
        manifestPayload.category =
          Array.isArray(catalogCategories) && catalogCategories.length > 0
            ? catalogCategories
            : (Array.isArray(baseManifest.category) ? baseManifest.category : []);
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
      if (selectedMode === "deployed") {
        manifestPayload.category =
          Array.isArray(catalogCategories) && catalogCategories.length > 0
            ? catalogCategories
            : manifestPayload.category;
        manifestPayload.deployment = {
          ...(baseManifest.deployment || {}),
          hasUI: {
            ...(baseManifest.deployment?.hasUI || {}),
            enabled: basicInfo.hasUI === "yes",
          },
        };
        const roiKey = baseManifest["roi_&_value"] != null && baseManifest.roi_and_value == null ? "roi_&_value" : "roi_and_value";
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
      try {
        const response = await runSaveContribution({
          variables: {
            agentType: "source_code",
            createdBy: user || "unknown",
            manifest: JSON.stringify(manifestPayload),
            name: basicInfo.name || "Untitled",
            a2aCompliant: validationForm.a2aCompliant === "compliant",
            audience: validationForm.audience.map(toApiAudienceValue),
            capabilities: basicInfo.capabilities,
            costPerExec: Number.parseFloat(roiValue.costPerExecution || 0),
            departmentId: selectedDepartmentApiId,
            description: basicInfo.description || "",
            domainIds: basicInfo.domains.map((domainId) => Number.parseInt(domainId, 10)).filter(Number.isFinite),
            estNetValPerMonth: roundedEstimatedNetValue,
            estRoi: roundedEstimatedRoi,
            estTimePerMonth: roundedEstimatedTimeSaved,
            mcpCompliant: validationForm.mcpCompliant === "compliant",
            timeSavedPerExec: Number.parseFloat(roiValue.timeSavedPerExecution || 0),
            version: basicInfo.version || "1.0.0",
            catalogId: Array.isArray(catalogIds) ? catalogIds : [],
            catalogDataId: Array.isArray(catalogDataIds) ? catalogDataIds : [],
          },
        });
        const payload = response?.data?.saveContribution;
        const ok = payload?.statusCode === 200;
        const repoReady = Boolean(payload?.repoUrl && payload?.branch);
        if (ok && (selectedMode === "deployed" || repoReady)) {
          setContributionId(payload?.contributionId || null);
          setAgentId(payload?.agentId ?? null);
          if (repoReady) {
            setSavedSource({ repoUrl: payload.repoUrl, branch: payload.branch });
            setFinalManifest(payload?.finalManifest || "");
          }
          if (selectedMode === "deployed") {
            setDeployedAgentValidatePassed(false);
            toast({
              title: tr("ppl.registerActivate.save.deployedSuccessTitle", { defaultValue: "Contribution saved" }),
              description: payload?.statusMessage || tr("ppl.registerActivate.save.deployedSuccessDesc", {
                defaultValue: "Deployed agent contribution has been saved.",
              }),
            });
            setActiveFormTab("technical");
          } else {
            setIsSourceContributionSaved(true);
            setActiveFormTab("catalog-policy");
            toast({
              title: tr("ppl.registerActivate.save.successTitle", { defaultValue: "Contribution saved" }),
              description: payload?.statusMessage || tr("ppl.registerActivate.save.successDesc", {
                defaultValue: "Contribution saved successfully. You can now upload Wiki documentation.",
              }),
            });
          }
          return;
        }
        if (selectedMode !== "deployed") {
          setIsSourceContributionSaved(false);
        }
        toast({
          title: tr("ppl.registerActivate.save.failedTitle", { defaultValue: "Save failed" }),
          description: payload?.statusMessage || tr("ppl.registerActivate.save.failedDesc", { defaultValue: "Unable to save contribution." }),
          variant: "destructive",
        });
      } catch {
        if (selectedMode !== "deployed") {
          setIsSourceContributionSaved(false);
        }
        toast({
          title: tr("ppl.registerActivate.save.failedTitle", { defaultValue: "Save failed" }),
          description: tr("ppl.registerActivate.save.failedDesc", { defaultValue: "Unable to save contribution." }),
          variant: "destructive",
        });
      }
    };
    const handleDeployedAgentValidate = async () => {
      if (selectedMode !== "deployed") return;
      if (!validateValidationTab()) return;
      if (!manifestData) {
        toast({
          title: tr("ppl.registerActivate.deployedValidate.noManifestTitle", { defaultValue: "Manifest required" }),
          description: tr("ppl.registerActivate.deployedValidate.noManifestDesc", {
            defaultValue: "Load a deployed agent manifest from the Technical tab before validating.",
          }),
          variant: "destructive",
        });
        return;
      }
      const { manifest, missing } = buildDeployedValidateAgentManifest(manifestData, basicInfo);
      if (!manifest || missing.length > 0) {
        toast({
          title: tr("ppl.registerActivate.deployedValidate.incompleteTitle", { defaultValue: "Incomplete agent configuration" }),
          description: tr("ppl.registerActivate.deployedValidate.incompleteDesc", {
            defaultValue: "Missing: {{fields}}. Update your manifest or Basic Info and try again.",
            fields: missing.join(", "),
          }),
          variant: "destructive",
        });
        return;
      }
      try {
        const { data, error: gqlErr } = await validateDeployedAgent({
          variables: { input: { manifest } },
        });
        if (gqlErr) {
          setDeployedAgentValidatePassed(false);
          const gqlMessages = (gqlErr.graphQLErrors || []).map((e) => e?.message).filter(Boolean);
          const msg =
            gqlMessages[0] ||
            gqlErr.message ||
            tr("ppl.registerActivate.deployedValidate.networkError", { defaultValue: "Request failed." });
          setDeployedValidateDialog({
            variant: "destructive",
            title: tr("ppl.registerActivate.deployedValidate.errorTitle", { defaultValue: "Validation failed" }),
            description: msg,
            bullets: gqlMessages,
            chatMarkdown: "",
          });
          setDeployedValidateDialogOpen(true);
          toast({
            title: tr("ppl.registerActivate.deployedValidate.errorTitle", { defaultValue: "Validation failed" }),
            description: msg,
            variant: "destructive",
          });
          return;
        }
        const result = data?.validateAgent;
        if (!result) {
          setDeployedAgentValidatePassed(false);
          setDeployedValidateDialog({
            variant: "destructive",
            title: tr("ppl.registerActivate.deployedValidate.errorTitle", { defaultValue: "Validation failed" }),
            description: tr("ppl.registerActivate.deployedValidate.emptyResponse", { defaultValue: "No response from validation service." }),
            bullets: [],
            chatMarkdown: "",
          });
          setDeployedValidateDialogOpen(true);
          toast({
            title: tr("ppl.registerActivate.deployedValidate.errorTitle", { defaultValue: "Validation failed" }),
            description: tr("ppl.registerActivate.deployedValidate.emptyResponse", { defaultValue: "No response from validation service." }),
            variant: "destructive",
          });
          return;
        }
        const statusCode = result?.statusCode;
        const statusMessage = String(result?.statusMessage || "").trim();
        const inner = result?.data && typeof result.data === "object" ? result.data : {};
        const validManifest = Boolean(inner.validManifest);
        const errList = deployedValidateAsStringList(inner.errors);
        const warnList = deployedValidateAsStringList(inner.warnings);
        const httpOk = Number(statusCode) === 200;
        const noErrors = errList.length === 0;
        const success = httpOk && validManifest && noErrors;
        setDeployedAgentValidatePassed(success);
        const detailLines = [];
        if (inner.agentName != null && String(inner.agentName).trim()) {
          detailLines.push(
            tr("ppl.registerActivate.deployedValidate.agentName", { defaultValue: "Agent: {{name}}", name: inner.agentName })
          );
        }
        if (inner.agentMode != null && String(inner.agentMode).trim()) {
          detailLines.push(
            tr("ppl.registerActivate.deployedValidate.agentMode", { defaultValue: "Mode: {{mode}}", mode: inner.agentMode })
          );
        }
        if (inner.healthStatus != null && String(inner.healthStatus).trim() !== "") {
          detailLines.push(
            tr("ppl.registerActivate.deployedValidate.healthStatus", { defaultValue: "Health status: {{v}}", v: String(inner.healthStatus) })
          );
        }
        if (inner.chatStatus != null && String(inner.chatStatus).trim() !== "") {
          detailLines.push(
            tr("ppl.registerActivate.deployedValidate.chatStatus", { defaultValue: "Chat status: {{v}}", v: String(inner.chatStatus) })
          );
        }
        const chatSnippet = formatDeployedChatResponseSnippet(inner.chatResponse);
        const chatMarkdown = chatSnippet
          ? `### ${tr("ppl.registerActivate.deployedValidate.chatPreview", { defaultValue: "Chat preview" })}\n\n${chatSnippet}`
          : "";
        if (success) {
          const bullets = [...detailLines, ...warnList.map((w) => `${w}`)];
          setDeployedValidateDialog({
            variant: "success",
            title: tr("ppl.registerActivate.deployedValidate.successTitle", { defaultValue: "Validated successfully" }),
            description:
              statusMessage ||
              tr("ppl.registerActivate.deployedValidate.successDesc", {
                defaultValue: "You can submit to register the deployed agent.",
              }),
            bullets,
            chatMarkdown,
          });
          setDeployedValidateDialogOpen(true);
          toast({
            title: tr("ppl.registerActivate.deployedValidate.successTitle", { defaultValue: "Validated successfully" }),
            description:
              statusMessage ||
              tr("ppl.registerActivate.deployedValidate.successToastDesc", { defaultValue: "Use Submit to register the agent." }),
          });
          return;
        }
        const bullets = [
          ...errList,
          ...warnList.map((w) => tr("ppl.registerActivate.deployedValidate.warningLine", { defaultValue: "Warning: {{w}}", w })),
          ...detailLines,
        ];
        setDeployedValidateDialog({
          variant: "destructive",
          title: tr("ppl.registerActivate.deployedValidate.errorTitle", { defaultValue: "Validation failed" }),
          description:
            statusMessage ||
            tr("ppl.registerActivate.deployedValidate.errorDesc", {
              defaultValue: "The agent did not pass validation. Review the details below.",
            }),
          bullets: bullets.length
            ? bullets
            : [tr("ppl.registerActivate.deployedValidate.noDetails", { defaultValue: "No additional details returned." })],
          chatMarkdown,
        });
        setDeployedValidateDialogOpen(true);
        toast({
          title: tr("ppl.registerActivate.deployedValidate.errorTitle", { defaultValue: "Validation failed" }),
          description:
            statusMessage ||
            errList[0] ||
            tr("ppl.registerActivate.deployedValidate.errorToastDesc", { defaultValue: "See details in the dialog." }),
          variant: "destructive",
        });
      } catch (e) {
        setDeployedAgentValidatePassed(false);
        const msg =
          e?.message ||
          tr("ppl.registerActivate.deployedValidate.unexpectedError", { defaultValue: "Something went wrong." });
        setDeployedValidateDialog({
          variant: "destructive",
          title: tr("ppl.registerActivate.deployedValidate.errorTitle", { defaultValue: "Validation failed" }),
          description: msg,
          bullets: [],
          chatMarkdown: "",
        });
        setDeployedValidateDialogOpen(true);
        toast({
          title: tr("ppl.registerActivate.deployedValidate.errorTitle", { defaultValue: "Validation failed" }),
          description: msg,
          variant: "destructive",
        });
      }
    };
    const handleDeployedSubmitContribution = async () => {
      if (selectedMode !== "deployed" || !deployedAgentValidatePassed) return;
      if (!validateBasicTab()) return;
      if (!validateRoiTab()) return;
      if (!validateValidationTab()) return;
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
        basicInfo.hasUI === "yes"
          ? String(basicInfo.deployedAgentEndpoint || "").trim() || manifestCombined
          : manifestCombined;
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
      const createdBy =
        String(userEmail || userUsername || user || "").trim() || "unknown";
      const contributionIdStr = contributionId != null ? String(contributionId).trim() : "";
      const contributionIdForInput = isUuidString(contributionIdStr) ? contributionIdStr : newUuid();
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
      const input = {
        agentType: "deployed",
        contributionId: contributionIdForInput,
        name: String(basicInfo.name || "").trim() || "Untitled",
        description: String(basicInfo.description || "").trim(),
        audience: [...validationForm.audience],
        version: String(basicInfo.version || "1.0.0").trim(),
        capabilities: capabilitiesForAdd,
        domainIds,
        departmentId: departmentIdNum,
        repoUrl: "",
        ecrUrl: "",
        branch: "",
        agentEndpoint,
        validationStatus: "approved",
        isPublish: true,
        isActive: true,
        a2aCompliant: validationForm.a2aCompliant === "compliant",
        mcpCompliant: validationForm.mcpCompliant === "compliant",
        timeSavedPerExec: deployedTimeSavedToMinutes(roiValue.timeSavedPerRun),
        costPerExec: deployedMoneyToNumber(roiValue.pricePerRun),
        estRoi: roundedEstimatedRoi,
        estTimePerMonth: roundedEstimatedTimeSaved,
        estNetValPerMonth: roundedEstimatedNetValue,
        createdBy,
        assetId: assetIdForInput,
      };
      try {
        const response = await runAddAgent({ variables: { input } });
        const graphErrors = response?.errors;
        if (Array.isArray(graphErrors) && graphErrors.length > 0) {
          const msg =
            graphErrors.map((e) => e?.message).filter(Boolean).join("; ") ||
            tr("ppl.registerActivate.deployedAddAgent.failedDesc", { defaultValue: "Unable to add agent." });
          toast({
            title: tr("ppl.registerActivate.deployedAddAgent.failedTitle", { defaultValue: "Add agent failed" }),
            description: msg,
            variant: "destructive",
          });
          return;
        }
        const payload = response?.data?.addAgent;
        if (payload == null) {
          toast({
            title: tr("ppl.registerActivate.deployedAddAgent.failedTitle", { defaultValue: "Add agent failed" }),
            description: tr("ppl.registerActivate.deployedAddAgent.emptyResponse", {
              defaultValue: "No response payload from server.",
            }),
            variant: "destructive",
          });
          return;
        }
        const ok = Number(payload?.statusCode) === 200;
        if (ok) {
          setDeployedAgentValidatePassed(false);
          const toastRef = toast({
            title: tr("ppl.registerActivate.deployedAddAgent.successTitle", { defaultValue: "Agent added" }),
            description:
              String(payload?.statusMessage || "").trim() ||
              tr("ppl.registerActivate.deployedAddAgent.successDesc", {
                defaultValue: "Deployed agent was registered successfully.",
              }),
            duration: 2000,
          });
          setActiveFormTab("technical");
          setTimeout(() => {
            toastRef.dismiss();
            navigate(`${contributeBasePath}/dashboard`);
          }, 2100);
          return;
        }
        toast({
          title: tr("ppl.registerActivate.deployedAddAgent.failedTitle", { defaultValue: "Add agent failed" }),
          description:
            String(payload?.statusMessage || "").trim() ||
            tr("ppl.registerActivate.deployedAddAgent.failedDesc", { defaultValue: "Unable to add agent." }),
          variant: "destructive",
        });
      } catch (e) {
        toast({
          title: tr("ppl.registerActivate.deployedAddAgent.failedTitle", { defaultValue: "Add agent failed" }),
          description:
            e?.message ||
            tr("ppl.registerActivate.deployedAddAgent.failedDesc", { defaultValue: "Unable to add agent." }),
          variant: "destructive",
        });
      }
    };
    const handleNextFormTab = async () => {
      if (activeFormTab === "technical") {
        setTabErrorMessage("");
        setActiveFormTab("basic");
        return;
      }
      if (activeFormTab === "basic") {
        if (!validateBasicTab()) return;
        setTabErrorMessage("");
        setActiveFormTab("roi");
        return;
      }
      if (activeFormTab === "roi") {
        if (!validateRoiTab()) return;
        setTabErrorMessage("");
        if (selectedMode === "deployed") {
          setDeployedAgentValidatePassed(false);
        }
        setActiveFormTab("validation");
        return;
      }
      if (activeFormTab === "validation") {
        if (!validateValidationTab()) return;
        setTabErrorMessage("");
        if (selectedMode === "deployed") {
          return;
        }
        setActiveFormTab("catalog-policy");
        return;
      }
      if (activeFormTab === "catalog-policy") {
        if (isSourceContributionSaved) {
          setActiveFormTab("source");
          return;
        }
        await executeSaveContribution(resolveCatalogFromSelectedMap());
        return;
      }
      if (activeFormTab === "source") {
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

    const stepCount = 5;
    const stepLabel =
      currentStep === 1
        ? tr("ppl.registerActivate.steps.selectAssetType", { defaultValue: "Select asset type" })
        : currentStep === 2
          ? tr("ppl.registerActivate.steps.selectCatalogDestination", { defaultValue: "Select catalog destination" })
          : currentStep === 3 && (selectedAssetType === "agent" || selectedAssetType === "mcp")
              ? tr("ppl.registerActivate.steps.selectContributionMode", { defaultValue: "Select contribution mode" })
              : currentStep === 4
                ? (selectedAssetType === "mcp"
                  ? tr("ppl.registerActivate.steps.provideMcpDetails", { defaultValue: "Provide MCP details" })
                  : tr("ppl.registerActivate.steps.provideAgentDetails", { defaultValue: "Provide agent details & ROI metrics" }))
                : selectedAssetType !== 'agent' && selectedAssetType !== "mcp"
                  ? tr("ppl.registerActivate.steps.provideAssetDetails", { defaultValue: "Provide asset details" })
                  : tr("ppl.registerActivate.steps.reviewValidationResults", { defaultValue: "Review validation results" });

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">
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
            <ContributionDashboard user={user} baseRoute={baseRoute} />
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
                    isError={Boolean(assetTypesError)}
                    enabledTypeIds={["agent", "mcp"]}
                  />
                  <Card className="border-dashed">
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
                      <Button variant="outline" className="w-full">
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
                    isLoading={catalogDataLoading}
                    isError={Boolean(catalogDataError)}
                  />
                  <div className="flex justify-between pt-2">
                    <Button variant="outline" onClick={handleBack}>
                      {tr("ppl.registerActivate.buttons.backToAssetTypes", { defaultValue: "Back to Asset Types" })}
                    </Button>
                    <Button onClick={handleCatalogNext} disabled={!canContinueCatalog}>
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
                    {agentContributionModes.map(m => {
                      return (
                        <div
                          key={m.id}
                          title={!m.enabled ? tr("ppl.registerActivate.modes.comingSoon", { defaultValue: "Coming soon..." }) : undefined}
                          className={!m.enabled ? "cursor-help" : ""}
                        >
                          <Card
                            className={cn(
                              "transition-all",
                              m.enabled ? "cursor-pointer hover:border-primary hover:shadow-md" : "cursor-help opacity-50",
                              selectedMode === m.id && "border-primary ring-2 ring-primary/20"
                            )}
                            onClick={() => handleModeSelect(m)}
                          >
                            <CardHeader><div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary"><m.icon className="h-6 w-6" /></div><CardTitle className="text-lg">{m.title}</CardTitle><CardDescription>{m.description}</CardDescription></CardHeader>
                            <CardContent>
                              <Button variant="ghost" disabled={!m.enabled} className="w-full gap-2">
                                {tr("common.select", { defaultValue: "Select" })}
                                <ChevronRight className="h-4 w-4" />
                              </Button>
                            </CardContent>
                          </Card>
                        </div>
                      );
                    })}
                  </div>
                  <Button variant="outline" onClick={handleBack}>{tr("common.back", { defaultValue: "Back" })}</Button>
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
                    {mcpContributionModeMeta.map((mode) => (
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
                  <Button variant="outline" onClick={handleBack}>{tr("common.back", { defaultValue: "Back" })}</Button>
                </div>
              )}

              {/* Step 4: Agent Details */}
              {currentStep === 4 && selectedAssetType === 'agent' && selectedMode && (
                <Card>
                  <CardHeader>
                    <CardTitle>
                      {selectedMode === 'packagedagent'
                        ? tr("ppl.registerActivate.step4.title.packagedagent", { defaultValue: "Upload Agent Manifest" })
                        : selectedMode === 'deployed'
                          ? tr("ppl.registerActivate.step4.title.deployed", { defaultValue: "Register Deployed Agent" })
                          : tr("ppl.registerActivate.step4.title.sourcecode", { defaultValue: "Upload Source Code" })}
                    </CardTitle>
                    <CardDescription>
                      {tr("ppl.registerActivate.step4.subtitle", {
                        defaultValue: "Provide the required information to register your MCP",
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
                      <TabsList className={cn("grid w-full", formTabOrder.length === 4 ? "grid-cols-4" : "grid-cols-7")}>
                        <TabsTrigger disabled={isRuntimePackageMode} value="technical">{tr("ppl.registerActivate.formTabs.technical", { defaultValue: "Technical" })}</TabsTrigger>
                        <TabsTrigger disabled={isRuntimePackageMode} value="basic">{tr("ppl.registerActivate.formTabs.basic", { defaultValue: "Basic Info" })}</TabsTrigger>
                        <TabsTrigger disabled={isRuntimePackageMode} value="roi">{tr("ppl.registerActivate.formTabs.roi", { defaultValue: "ROI & Value" })}</TabsTrigger>
                        <TabsTrigger disabled={isRuntimePackageMode} value="validation">{tr("ppl.registerActivate.formTabs.validation", { defaultValue: "Validation" })}</TabsTrigger>
                        {selectedMode !== "deployed" && (
                          <>
                            <TabsTrigger disabled={isRuntimePackageMode} value="catalog-policy">{tr("ppl.registerActivate.formTabs.catalogPolicy", { defaultValue: "Catalog Policy" })}</TabsTrigger>
                            <TabsTrigger disabled={isRuntimePackageMode} value="source">{tr("ppl.registerActivate.formTabs.source", { defaultValue: "Source" })}</TabsTrigger>
                            <TabsTrigger value="runtime">{tr("ppl.registerActivate.formTabs.runtime", { defaultValue: "Runtime" })}</TabsTrigger>
                          </>
                        )}
                      </TabsList>

                      <TabsContent value="technical" className="mt-6 space-y-4">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <Label>{tr("ppl.registerActivate.technical.uploadManifest", { defaultValue: "Upload Manifest File" })}</Label>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const isDeployed = selectedMode === "deployed";
                                const template = isDeployed ? hostedAgentManifestTemplate : manifestTemplate;
                                const downloadName = isDeployed
                                  ? "hostedagentmanifesttemplate.json"
                                  : "manifest-template.json";
                                const blob = new Blob([JSON.stringify(template, null, 2)], { type: "application/json" });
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
                                <Button variant="outline" size="sm" onClick={() => document.getElementById("manifest-upload")?.click()}>
                                  {tr("ppl.registerActivate.technical.browseFile", { defaultValue: "Browse File" })}
                                </Button>
                                {manifestFileName && (
                                  <Button variant="outline" size="sm" onClick={clearManifestFile}>
                                    {selectedMode === "deployed"
                                      ? tr("ppl.registerActivate.technical.removeFile", { defaultValue: "Remove File" })
                                      : tr("ppl.registerActivate.technical.cancelFile", { defaultValue: "Cancel File" })}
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
                          {manifestErrors.map((error) => <p key={error} className="text-xs text-destructive">{error}</p>)}
                        </div>
                      </TabsContent>

                      <TabsContent value="basic" className="mt-6 space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="space-y-2">
                            <Label>{tr("ppl.registerActivate.basic.agentName", { defaultValue: "Agent Name *" })}</Label>
                            <Input
                              placeholder={tr("ppl.registerActivate.basic.agentNamePlaceholder", { defaultValue: "e.g., Customer Insights Analyzer" })}
                              value={basicInfo.name}
                              onChange={(e) => { setBasicInfo((prev) => ({ ...prev, name: e.target.value })); setBasicErrors((prev) => ({ ...prev, name: "" })); }}
                            />
                            {basicErrors.name && <p className="text-xs text-destructive">{basicErrors.name}</p>}
                          </div>
                          <div className="space-y-2">
                            <Label>{tr("ppl.registerActivate.basic.version", { defaultValue: "Version *" })}</Label>
                            <Input
                              placeholder={tr("ppl.registerActivate.basic.versionPlaceholder", { defaultValue: "e.g., 1.0.0" })}
                              value={basicInfo.version}
                              onChange={(e) => { setBasicInfo((prev) => ({ ...prev, version: e.target.value })); setBasicErrors((prev) => ({ ...prev, version: "" })); }}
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
                            onChange={(e) => { setBasicInfo((prev) => ({ ...prev, description: e.target.value })); setBasicErrors((prev) => ({ ...prev, description: "" })); }}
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
                              <SelectTrigger className="bg-background"><SelectValue placeholder={tr("ppl.registerActivate.basic.departmentPlaceholder", { defaultValue: "Select department" })} /></SelectTrigger>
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
                        {selectedMode === "deployed" && (
                          <>
                            <div className="space-y-2">
                              <Label>{tr("ppl.registerActivate.basic.hasUI", { defaultValue: "Has UI *" })}</Label>
                              <Select
                                value={basicInfo.hasUI}
                                onValueChange={(value) => {
                                  setBasicInfo((prev) => ({ ...prev, hasUI: value }));
                                  setBasicErrors((prev) => ({ ...prev, hasUI: "", deployedAgentEndpoint: "" }));
                                }}
                              >
                                <SelectTrigger className="bg-background w-full">
                                  <SelectValue placeholder={tr("ppl.registerActivate.basic.hasUIPlaceholder", { defaultValue: "Select" })} />
                                </SelectTrigger>
                                <SelectContent className="bg-card">
                                  <SelectItem value="yes">{tr("ppl.registerActivate.basic.hasUI.yes", { defaultValue: "Yes" })}</SelectItem>
                                  <SelectItem value="no">{tr("ppl.registerActivate.basic.hasUI.no", { defaultValue: "No" })}</SelectItem>
                                </SelectContent>
                              </Select>
                              {basicErrors.hasUI && <p className="text-xs text-destructive">{basicErrors.hasUI}</p>}
                            </div>
                            {basicInfo.hasUI === "yes" && (
                              <div className="space-y-2">
                                <Label>
                                  {tr("ppl.registerActivate.basic.deployedAgentEndpoint", {
                                    defaultValue: "Agent endpoint *",
                                  })}
                                </Label>
                                <Input
                                  className="h-10 w-full min-w-0 font-mono text-xs sm:text-sm"
                                  value={basicInfo.deployedAgentEndpoint}
                                  onChange={(e) => {
                                    setBasicInfo((prev) => ({ ...prev, deployedAgentEndpoint: e.target.value }));
                                    setBasicErrors((prev) => ({ ...prev, deployedAgentEndpoint: "" }));
                                  }}
                                  placeholder={tr("ppl.registerActivate.basic.deployedAgentEndpointPlaceholder", {
                                    defaultValue: "Combined service base URL and invocation route (from manifest)",
                                  })}
                                  title={basicInfo.deployedAgentEndpoint || undefined}
                                />
                                {basicErrors.deployedAgentEndpoint && (
                                  <p className="text-xs text-destructive">{basicErrors.deployedAgentEndpoint}</p>
                                )}
                              </div>
                            )}
                            <div className="space-y-2">
                              <Label>
                                {tr("ppl.registerActivate.basic.capabilitiesDeployed", { defaultValue: "Capabilities *" })}
                              </Label>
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
                          </>
                        )}
                        {selectedMode !== "deployed" && (
                          <div className="space-y-2">
                            <Label>{tr("ppl.registerActivate.basic.capabilities", { defaultValue: "Capabilities" })}</Label>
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
                      </TabsContent>

                      {selectedMode !== "deployed" && (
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
                          const items = DEFAULT_CATALOG_POLICY.filter(p => p.category === cat.key && p.enabled);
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
                                  return (
                                    <div key={item.key} className="flex items-center justify-between p-3 rounded-lg border border-border">
                                      <div className="flex items-center gap-3">
                                        <div className="h-8 w-8 rounded-md bg-muted flex items-center justify-center"><ItemIcon className="h-4 w-4 text-muted-foreground" /></div>
                                        <div>
                                          <div className="flex items-center gap-2">
                                            <span className="text-sm font-medium text-foreground">{itemLabel}</span>
                                            {item.mandatory && (
                                              <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                                                {tr("common.required", { defaultValue: "Required" })}
                                              </Badge>
                                            )}
                                            {!item.mandatory && (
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
                              onChange={(e) => { setRoiValue((prev) => ({ ...prev, expectedBusinessOutcome: e.target.value })); setRoiErrors((prev) => ({ ...prev, expectedBusinessOutcome: "" })); }}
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
                              onChange={(e) => { setRoiValue((prev) => ({ ...prev, problemBeingSolved: e.target.value })); setRoiErrors((prev) => ({ ...prev, problemBeingSolved: "" })); }}
                            />
                            {roiErrors.problemBeingSolved && <p className="text-xs text-destructive">{roiErrors.problemBeingSolved}</p>}
                          </div>
                        </div>
                        <Separator />
                        {selectedMode === "deployed" ? (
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
                                  <Label>{tr("ppl.registerActivate.roi.deployed.pricePerRun", { defaultValue: "Price Per Run *" })}</Label>
                                  <Input
                                    placeholder={tr("ppl.registerActivate.roi.deployed.pricePerRunPh", { defaultValue: "e.g., $0.15" })}
                                    value={roiValue.pricePerRun}
                                    onChange={(e) => { setRoiValue((prev) => ({ ...prev, pricePerRun: e.target.value })); setRoiErrors((prev) => ({ ...prev, pricePerRun: "" })); }}
                                  />
                                  {roiErrors.pricePerRun && <p className="text-xs text-destructive">{roiErrors.pricePerRun}</p>}
                                </div>
                                <div className="space-y-2">
                                  <Label>{tr("ppl.registerActivate.roi.deployed.timeSavedPerRun", { defaultValue: "Time Saved Per Run *" })}</Label>
                                  <Input
                                    placeholder={tr("ppl.registerActivate.roi.deployed.timeSavedPerRunPh", { defaultValue: "e.g., 12 minutes" })}
                                    value={roiValue.timeSavedPerRun}
                                    onChange={(e) => { setRoiValue((prev) => ({ ...prev, timeSavedPerRun: e.target.value })); setRoiErrors((prev) => ({ ...prev, timeSavedPerRun: "" })); }}
                                  />
                                  {roiErrors.timeSavedPerRun && <p className="text-xs text-destructive">{roiErrors.timeSavedPerRun}</p>}
                                </div>
                                <div className="space-y-2">
                                  <Label>{tr("ppl.registerActivate.roi.deployed.estimatedRunsPerMonth", { defaultValue: "Estimated Runs Per Month *" })}</Label>
                                  <Input
                                    placeholder={tr("ppl.registerActivate.roi.deployed.estimatedRunsPerMonthPh", { defaultValue: "e.g., 15000" })}
                                    value={roiValue.estimatedRunsPerMonth}
                                    onChange={(e) => { setRoiValue((prev) => ({ ...prev, estimatedRunsPerMonth: e.target.value })); setRoiErrors((prev) => ({ ...prev, estimatedRunsPerMonth: "" })); }}
                                  />
                                  {roiErrors.estimatedRunsPerMonth && <p className="text-xs text-destructive">{roiErrors.estimatedRunsPerMonth}</p>}
                                </div>
                                <div className="space-y-2">
                                  <Label>{tr("ppl.registerActivate.roi.deployed.estimatedMonthlyPrice", { defaultValue: "Estimated Monthly Price *" })}</Label>
                                  <Input
                                    placeholder={tr("ppl.registerActivate.roi.deployed.estimatedMonthlyPricePh", { defaultValue: "e.g., $2250" })}
                                    value={roiValue.estimatedMonthlyPrice}
                                    onChange={(e) => { setRoiValue((prev) => ({ ...prev, estimatedMonthlyPrice: e.target.value })); setRoiErrors((prev) => ({ ...prev, estimatedMonthlyPrice: "" })); }}
                                  />
                                  {roiErrors.estimatedMonthlyPrice && <p className="text-xs text-destructive">{roiErrors.estimatedMonthlyPrice}</p>}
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
                                  <Label>{tr("ppl.registerActivate.roi.deployed.monthlyManualCost", { defaultValue: "Monthly Manual Cost *" })}</Label>
                                  <Input
                                    placeholder={tr("ppl.registerActivate.roi.deployed.monthlyManualCostPh", { defaultValue: "e.g., $75000" })}
                                    value={roiValue.monthlyManualCost}
                                    onChange={(e) => { setRoiValue((prev) => ({ ...prev, monthlyManualCost: e.target.value })); setRoiErrors((prev) => ({ ...prev, monthlyManualCost: "" })); }}
                                  />
                                  {roiErrors.monthlyManualCost && <p className="text-xs text-destructive">{roiErrors.monthlyManualCost}</p>}
                                </div>
                                <div className="space-y-2">
                                  <Label>{tr("ppl.registerActivate.roi.deployed.monthlyManualHours", { defaultValue: "Monthly Manual Hours *" })}</Label>
                                  <Input
                                    placeholder={tr("ppl.registerActivate.roi.deployed.monthlyManualHoursPh", { defaultValue: "e.g., 3000 hours" })}
                                    value={roiValue.monthlyManualHours}
                                    onChange={(e) => { setRoiValue((prev) => ({ ...prev, monthlyManualHours: e.target.value })); setRoiErrors((prev) => ({ ...prev, monthlyManualHours: "" })); }}
                                  />
                                  {roiErrors.monthlyManualHours && <p className="text-xs text-destructive">{roiErrors.monthlyManualHours}</p>}
                                </div>
                              </div>
                            </div>
                          </>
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
                                  <Label>{tr("ppl.registerActivate.roi.timeSavedMinutes", { defaultValue: "Time Saved per Execution (minutes) *" })}</Label>
                                  <Input
                                    type="number"
                                    placeholder={tr("ppl.registerActivate.roi.timeSavedPlaceholder", { defaultValue: "e.g., 45" })}
                                    value={roiValue.timeSavedPerExecution}
                                    onChange={(e) => { setRoiValue((prev) => ({ ...prev, timeSavedPerExecution: e.target.value })); setRoiErrors((prev) => ({ ...prev, timeSavedPerExecution: "" })); }}
                                  />
                                  {roiErrors.timeSavedPerExecution && <p className="text-xs text-destructive">{roiErrors.timeSavedPerExecution}</p>}
                                </div>
                                <div className="space-y-2">
                                  <Label>{tr("ppl.registerActivate.roi.costPerExecution", { defaultValue: "Cost per Execution ($) *" })}</Label>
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
                                  <Label>{tr("ppl.registerActivate.roi.executionsPerMonth", { defaultValue: "Executions per month *" })}</Label>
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
                                  <Label>{tr("ppl.registerActivate.roi.monthlyManualEffortHours", { defaultValue: "Monthly Manual Effort (hours) *" })}</Label>
                                  <Input
                                    type="number"
                                    placeholder={tr("ppl.registerActivate.roi.monthlyManualEffortPlaceholder", { defaultValue: "e.g., 480" })}
                                    value={roiValue.monthlyManualEffort}
                                    onChange={(e) => { setRoiValue((prev) => ({ ...prev, monthlyManualEffort: e.target.value })); setRoiErrors((prev) => ({ ...prev, monthlyManualEffort: "" })); }}
                                  />
                                  {roiErrors.monthlyManualEffort && <p className="text-xs text-destructive">{roiErrors.monthlyManualEffort}</p>}
                                </div>
                                <div className="space-y-2">
                                  <Label>{tr("ppl.registerActivate.roi.monthlyManualCost", { defaultValue: "Monthly Manual Cost ($) *" })}</Label>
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

                      <TabsContent value="validation" className="mt-6 space-y-4">
                        <AudienceSelector
                          audience={validationForm.audience}
                          mandatoryCounts={mandatoryCountsByAudience}
                          onAudienceChange={(nextAudience) => {
                            setValidationForm((prev) => ({ ...prev, audience: nextAudience }));
                            setValidationErrors((prev) => ({ ...prev, audience: "" }));
                          }}
                        />
                        {validationErrors.audience && <p className="text-xs text-destructive">{validationErrors.audience}</p>}
                        {selectedMode !== "deployed" && validationForm.audience.length > 0 && (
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
                        {/* A2A Protocol Compliance and MCP Compliance controls intentionally hidden. */}
                      </TabsContent>
                      {selectedMode !== "deployed" && (
                      <>
                      <TabsContent value="source" className="mt-6 space-y-4">
                        <div className="space-y-2">
                          <Label>{tr("ppl.registerActivate.source.repoUrl", { defaultValue: "Repository URL" })}</Label>
                          <div className="flex h-10 items-center gap-2 rounded-md border border-input bg-background px-3 text-sm">
                            <ExternalLink className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                            {savedSource.repoUrl ? (
                              <a
                                href={savedSource.repoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="truncate text-primary underline"
                                title={savedSource.repoUrl}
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
                      </TabsContent>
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
                              onValueChange={(value) => {
                                setRuntimeEnvironment(value);
                                setBuildImageSuccess(false);
                                setBuildImageInProgress(false);
                                setBuildImageRequestStartedAt(null);
                                setBuildImageError("");
                                setBuildImageResult({ imageName: "" });
                                const selectedRuntime = runtimeApiOptions.find(
                                  (runtime) => String(runtime?.runtimeId ?? runtime?.runtimeName ?? "") === String(value)
                                );
                                setDeployValues({
                                  configmapValues: "{}",
                                  dns: "",
                                  ingressPath: "",
                                  namespace: "",
                                  regcredName: "",
                                  runtimeName: String(selectedRuntime?.runtimeName || "").trim(),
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
                        </div>
                        {runtimeEnvironment && isCommonRuntimeSelected ? (
                          <>
                            <Separator />
                            <div className="space-y-3">
                              <h4 className="text-sm font-semibold text-foreground">
                                {tr("ppl.registerActivate.runtime.section.build", { defaultValue: "Build" })}
                              </h4>
                              <Button onClick={handleBuildImage} disabled={buildImageLoading || buildImageInProgress}>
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
                        {buildImageSuccess && isCommonRuntimeSelected ? (
                          <>
                            <Separator />
                            <div className="space-y-3">
                              <h4 className="text-sm font-semibold text-foreground">
                                {tr("ppl.registerActivate.runtime.section.deploy", { defaultValue: "Deploy" })}
                              </h4>
                              <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                  <Label>configmapValues</Label>
                                  <Textarea
                                    rows={4}
                                    value={deployValues.configmapValues}
                                    onChange={(e) => setDeployValues((prev) => ({ ...prev, configmapValues: e.target.value }))}
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label>dns</Label>
                                  <Input value={deployValues.dns} onChange={(e) => setDeployValues((prev) => ({ ...prev, dns: e.target.value }))} />
                                </div>
                                <div className="space-y-2">
                                  <Label>ingressPath</Label>
                                  <Input value={deployValues.ingressPath} onChange={(e) => setDeployValues((prev) => ({ ...prev, ingressPath: e.target.value }))} />
                                </div>
                                <div className="space-y-2">
                                  <Label>{tr("ppl.registerActivate.runtime.deploy.namespace", { defaultValue: "Namespace" })}</Label>
                                  <Input value={deployValues.namespace} onChange={(e) => setDeployValues((prev) => ({ ...prev, namespace: e.target.value }))} />
                                </div>
                                <div className="space-y-2">
                                  <Label>regcredName</Label>
                                  <Input value={deployValues.regcredName} onChange={(e) => setDeployValues((prev) => ({ ...prev, regcredName: e.target.value }))} />
                                </div>
                                <div className="space-y-2">
                                  <Label>runtimeName</Label>
                                  <Input value={deployValues.runtimeName} onChange={(e) => setDeployValues((prev) => ({ ...prev, runtimeName: e.target.value }))} />
                                </div>
                                <div className="space-y-2">
                                  <Label>invokePath</Label>
                                  <Input value={deployValues.invokePath} onChange={(e) => setDeployValues((prev) => ({ ...prev, invokePath: e.target.value }))} />
                                </div>
                                <div className="space-y-2">
                                  <Label>hasUi</Label>
                                  <Select value={deployValues.hasUi} onValueChange={(value) => setDeployValues((prev) => ({ ...prev, hasUi: value }))}>
                                    <SelectTrigger className="bg-background"><SelectValue placeholder="Select" /></SelectTrigger>
                                    <SelectContent className="bg-card">
                                      <SelectItem value="true">true</SelectItem>
                                      <SelectItem value="false">false</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="space-y-2">
                                  <Label>port</Label>
                                  <Input value={deployValues.port} readOnly />
                                </div>
                              </div>
                              <Button onClick={handleTestDeploy} disabled={testDeployLoading}>
                                {testDeployLoading
                                  ? tr("ppl.registerActivate.runtime.deploy.loading", { defaultValue: "Testing..." })
                                  : tr("ppl.registerActivate.runtime.deploy.cta", { defaultValue: "Test Deploy" })}
                              </Button>
                              {testDeploySuccess && testDeployRoute ? (
                                <div className="space-y-2">
                                  <Label>route</Label>
                                  <Input value={testDeployRoute} readOnly />
                                </div>
                              ) : null}
                              {testDeploySuccess && testDeployRoute ? (
                                <Button onClick={handleSaveCustomRuntime} disabled={saveCustomRuntimeLoading}>
                                  {saveCustomRuntimeLoading
                                    ? tr("common.saving", { defaultValue: "Saving..." })
                                    : tr("common.save", { defaultValue: "Save" })}
                                </Button>
                              ) : null}
                            </div>
                          </>
                        ) : null}
                      </TabsContent>
                      </>
                      )}
                    </Tabs>

                    <div className="flex justify-between pt-4">
                      {!isRuntimePackageMode && !(selectedMode !== "deployed" && isSourceContributionSaved && activeFormTab === "catalog-policy")
                        ? <Button variant="outline" onClick={handleBack}>{tr("common.back", { defaultValue: "Back" })}</Button>
                        : <div />}
                      <div className="flex gap-2">
                        {activeFormTab === "technical" && (
                          <>
                            {selectedMode !== "deployed" && (
                              <Button variant="outline" onClick={handleNextFormTab}>{tr("common.skip", { defaultValue: "Skip" })}</Button>
                            )}
                            <Button onClick={() => { if (loadFromManifest()) handleNextFormTab(); }} disabled={!manifestFileName}>
                              {tr("common.load", { defaultValue: "Load" })}
                            </Button>
                          </>
                        )}
                        {activeFormTab !== "technical" && activeFormTab !== "source" && activeFormTab !== "runtime" && (
                          selectedMode === "deployed" && activeFormTab === "validation" ? (
                            <Button
                              onClick={deployedAgentValidatePassed ? handleDeployedSubmitContribution : handleDeployedAgentValidate}
                              disabled={validateDeployedAgentLoading || (deployedAgentValidatePassed && addAgentLoading)}
                            >
                              {deployedAgentValidatePassed
                                ? (addAgentLoading
                                  ? tr("ppl.registerActivate.deployedAddAgent.submitting", { defaultValue: "Submitting..." })
                                  : tr("ppl.registerActivate.buttons.submit", { defaultValue: "Submit" }))
                                : validateDeployedAgentLoading
                                  ? tr("ppl.registerActivate.deployedValidate.validating", { defaultValue: "Validating..." })
                                  : tr("ppl.registerActivate.buttons.validate", { defaultValue: "Validate" })}
                            </Button>
                          ) : (
                            <Button onClick={handleNextFormTab} disabled={saveLoading}>
                              {activeFormTab === "catalog-policy"
                                ? (saveLoading
                                  ? tr("common.saving", { defaultValue: "Saving..." })
                                  : (isSourceContributionSaved
                                    ? tr("common.next", { defaultValue: "Next" })
                                    : tr("ppl.registerActivate.buttons.saveContribution", { defaultValue: "Save Contribution" })))
                                : tr("common.next", { defaultValue: "Next" })}
                            </Button>
                          )
                        )}
                        {selectedMode !== "deployed" && activeFormTab === "source" && (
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
                        {selectedMode !== "deployed" && activeFormTab === "runtime" && isRuntimePackageMode && (
                          <Button onClick={handleSubmitReview} disabled={!runtimeSaveSuccess || reviewLoading}>
                            {reviewLoading
                              ? tr("ppl.registerActivate.review.submitting", { defaultValue: "Submitting..." })
                              : tr("ppl.registerActivate.review.submit", { defaultValue: "Submit Review" })}
                          </Button>
                        )}
                      </div>
                    </div>
                    {isValidating && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">
                            {tr("ppl.registerActivate.buttons.validatingAgent", { defaultValue: "Validating agent..." })}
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
                      {tr("ppl.registerActivate.step4.subtitle", {
                        defaultValue: "Provide the required information to register your MCP",
                      })}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <McpDeployedFlow
                      domainApiOptions={domainApiOptions}
                      departmentApiOptions={departmentApiOptions}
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
                        const normalizedRows = validations.map((row) => {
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
                        const contributionKey = String(contributionId || "");
                        const validationKey = String(row?.validationId ?? row?.id ?? "");
                        const liveEntry = contributionKey && validationKey
                          ? validatorStatusMap?.[contributionKey]?.[validationKey]
                          : null;
                        const hasLiveMessage = Boolean(liveEntry && typeof liveEntry.message === "string" && liveEntry.message.length > 0);
                        return {
                          field: row.validatorName,
                          validationId: row.validationId,
                          status: ["not_started", "in_progress", "passed", "failed"].includes(status) ? status : "not_started",
                          message: hasLiveMessage
                            ? liveEntry.message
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
                                <div key={i} className={`rounded-xl border p-3 transition-colors ${
                                  r.status === 'failed' ? 'border-destructive/30 bg-destructive/5' :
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

                    <div className="flex justify-between pt-4">
                      <Button variant="outline" onClick={handleBack}>{tr("common.back", { defaultValue: "Back" })}</Button>
                      <Button onClick={handlePackageFromValidation} disabled={!allChecksPassed}>
                        {tr("ppl.registerActivate.dashboard.actions.package", { defaultValue: "Package" })}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
              <Dialog open={deployedValidateDialogOpen} onOpenChange={setDeployedValidateDialogOpen}>
                <DialogContent className="max-w-lg">
                  <DialogHeader>
                    <DialogTitle className={deployedValidateDialog.variant === "destructive" ? "text-destructive" : ""}>
                      {deployedValidateDialog.title}
                    </DialogTitle>
                    <DialogDescription className="text-foreground/90">
                      {deployedValidateDialog.description}
                    </DialogDescription>
                  </DialogHeader>
                  {deployedValidateDialog.bullets?.length > 0 && (
                    <ul className="max-h-40 list-disc space-y-1 overflow-y-auto pl-4 text-sm text-muted-foreground">
                      {deployedValidateDialog.bullets.map((line, idx) => (
                        <li key={idx}>{line}</li>
                      ))}
                    </ul>
                  )}
                  {deployedValidateDialog.chatMarkdown ? (
                    <div className="max-h-48 overflow-y-auto rounded-md border bg-muted/20 p-3 text-xs">
                      <ReactMarkdown>{deployedValidateDialog.chatMarkdown}</ReactMarkdown>
                    </div>
                  ) : null}
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setDeployedValidateDialogOpen(false)}>
                      {tr("common.close", { defaultValue: "Close" })}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              <Dialog open={isFinalManifestOpen} onOpenChange={setIsFinalManifestOpen}>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <div className="flex items-center justify-between pr-8">
                      <DialogTitle>{tr("ppl.registerActivate.finalManifest.title", { defaultValue: "Final Manifest" })}</DialogTitle>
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
                    </div>
                    <DialogDescription>
                      {tr("ppl.registerActivate.finalManifest.subtitle", { defaultValue: "Review final manifest before running validation." })}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="max-h-96 overflow-auto rounded-md border bg-muted/20 p-3">
                    <div className="text-xs">
                      <ReactMarkdown>{manifestMarkdown}</ReactMarkdown>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsFinalManifestOpen(false)}>{tr("common.cancel", { defaultValue: "Cancel" })}</Button>
                    <Button onClick={handleValidateProceed} disabled={validateLoading}>
                      {validateLoading
                        ? tr("ppl.registerActivate.finalManifest.processing", { defaultValue: "Processing..." })
                        : tr("ppl.registerActivate.finalManifest.proceed", { defaultValue: "Proceed" })}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    );
  }