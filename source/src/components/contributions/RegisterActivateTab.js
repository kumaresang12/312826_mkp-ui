import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import manifestTemplate from "@/helpers/asset/files/manifest-template.json";
import { fetchActiveValidationsQuery, fetchAssetTypesQuery, fetchCatalogDataQuery, fetchDepartmentsQuery, fetchDomainsQuery, fetchValidatorStatusQuery } from "@/helpers/GraphQL/Queries";
import { reviewContribution, saveContribution, validateContribution } from "@/helpers/GraphQL/Mutations";
import { decryptWithKeyIvAES, encryptWithKeyIvAES } from "@/helpers/util-common";
import { VALIDATE_DEPLOYED_AGENT_QUERY } from '../../helpers/GraphQL/Queries';
import { ADD_AGENT_MUTATION } from '../../helpers/GraphQL/Mutations';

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

const FORM_TABS = ['technical', 'basic', 'roi', 'validation', 'catalog-policy', 'source'];
const FORM_TABS_DEPLOYED = ['technical', 'basic', 'roi', 'validation'];
const AUDIENCE_OPTIONS = ["Internal", "Consumer-Facing"];
const INITIAL_BASIC_INFO = {
  name: "",
  version: "",
  description: "",
  domains: [],
  departmentId: "",
  capabilities: [],
};
const INITIAL_ROI_VALUE = {
  expectedBusinessOutcome: "",
  problemBeingSolved: "",
  timeSavedPerExecution: "",
  costPerExecution: "",
  executionsPerMonth: "",
  monthlyManualEffort: "",
  monthlyManualCost: "",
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

export function RegisterActivateTab({ baseRoute = "/ppl-reinv-engineering", user = "" }) {
  const { t: tr } = useTranslation();
  const { groups = [] } = useSelector((state) => state.UserReducer || {});
  const validatorStatusMap = useSelector((state) => state.commonReducer?.validatorStatusMap || {});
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
  /** Deployed agent: after successful validate (statusCode 200), primary action becomes Submit. */
  const [deployedAgentValidated, setDeployedAgentValidated] = useState(false);
  const [deployedValidateDialogOpen, setDeployedValidateDialogOpen] = useState(false);
  const [deployedValidateResult, setDeployedValidateResult] = useState(null);
  const contributeBasePath = `${baseRoute}/register`;
  const normalizedPath = location.pathname.replace(/\/+$/, "");
  const isDeployedView = selectedMode === "deployed";
  const validationRouteMatch = normalizedPath.match(/\/asset\/agent\/catalog\/sourcecode\/validation:(.+)$/);
  const encryptedContributionIdFromPath = validationRouteMatch?.[1] ? decodeURIComponent(validationRouteMatch[1]) : "";
  const currentStep = validationRouteMatch
    ? 5
    : normalizedPath.endsWith("/asset/agent/catalog/sourcecode") || normalizedPath.endsWith("/asset/agent/catalog/packagedagent") || normalizedPath.endsWith("/asset/agent/catalog/deployed")
      ? 4
      : normalizedPath.endsWith("/asset/agent/catalog")
        ? 3
        : normalizedPath.endsWith("/asset/agent")
          ? 2
          : 1;
  const selectedAssetType = currentStep > 1 ? "agents" : null;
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
  const shouldFetchAssetTypes = normalizedPath === `${contributeBasePath}/asset`;
  const shouldFetchCatalogData = normalizedPath.startsWith(`${contributeBasePath}/asset/agent`);
  const { data: assetTypeData, loading: assetTypesLoading, error: assetTypesError } = useQuery(fetchAssetTypesQuery, {
    fetchPolicy: "no-cache",
    skip: !shouldFetchAssetTypes,
  });
  const fetchedAssetTypes = assetTypeData?.fetchAssetTypes?.data || [];
  const { data: catalogDataResponse, loading: catalogDataLoading, error: catalogDataError } = useQuery(fetchCatalogDataQuery, {
    fetchPolicy: "no-cache",
    skip: !shouldFetchCatalogData,
  });
  const fetchedCatalogData = catalogDataResponse?.fetchCatalogData?.data || [];
  const { data: domainsResponse } = useQuery(fetchDomainsQuery, {
    fetchPolicy: "no-cache",
    skip: !(currentStep === 4),
  });
  const { data: departmentsResponse } = useQuery(fetchDepartmentsQuery, {
    fetchPolicy: "no-cache",
    skip: !(currentStep === 4),
  });
  const domainApiOptions = (domainsResponse?.fetchDomains?.data || []).filter((domain) => domain?.isActive !== false);
  const departmentApiOptions = (departmentsResponse?.fetchDepartments?.data || []).filter((department) => department?.isActive !== false);
  const departmentOptions = useMemo(() => {
    const fromGroups = (Array.isArray(usergroups) ? usergroups : [])
      .map((group) => {
        if (typeof group === "string") return group;
        if (group && typeof group === "object") return group.groupName || group.name || group.value || "";
        return "";
      })
      .filter(Boolean);
    return fromGroups;
  }, [usergroups]);
  const selectedDomainNames = useMemo(
    () => basicInfo.domains
      .map((domainId) => domainApiOptions.find((option) => String(option.domainId) === String(domainId))?.domainName)
      .filter(Boolean),
    [basicInfo.domains, domainApiOptions]
  );
  const selectedDepartmentApiId = useMemo(() => {
    const selected = String(basicInfo.departmentId || "").replace(/\//g, " ").trim().toLowerCase();
    if (!selected) return null;
    const matched = departmentApiOptions.find((department) => {
      const apiName = String(department?.departmentName || "").trim().toLowerCase();
      return apiName === selected || apiName.includes(selected) || selected.includes(apiName);
    });
    return matched?.departmentId ?? null;
  }, [basicInfo.departmentId, departmentApiOptions]);
  const [fetchComplianceChecks, { data: checksResponse }] = useLazyQuery(fetchActiveValidationsQuery, {
    fetchPolicy: "no-cache",
  });
  const complianceChecks = checksResponse?.fetchActiveValidations?.data || [];
  const { data: validatorStatusResponse, loading: validatorStatusLoading } = useQuery(fetchValidatorStatusQuery, {
    variables: { contributionId },
    fetchPolicy: "no-cache",
    skip: !(currentStep === 5 && contributionId),
  });
  const [runSaveContribution, { loading: saveLoading }] = useMutation(saveContribution);
  const [runValidateContribution, { loading: validateLoading }] = useMutation(validateContribution);
  const [runReviewContribution, { loading: reviewLoading }] = useMutation(reviewContribution);
  const [runValidateDeployedAgent, { loading: validateDeployedAgentLoading }] = useLazyQuery(VALIDATE_DEPLOYED_AGENT_QUERY, {
    fetchPolicy: "no-cache",
  });
  const [addAgent, { loading: addAgentLoading }] = useMutation(ADD_AGENT_MUTATION);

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
    if (normalizedPath.endsWith("/sourcecode")) setSelectedMode("sourcecode");
    else if (normalizedPath.endsWith("/packagedagent")) setSelectedMode("packagedagent");
    else if (normalizedPath.endsWith("/deployed")) setSelectedMode("deployed");
  }, [normalizedPath]);

  useEffect(() => {
    if (selectedMode === "deployed" && !FORM_TABS_DEPLOYED.includes(activeFormTab)) {
      setActiveFormTab("technical");
    }
  }, [selectedMode, activeFormTab]);

  /** Deployed Agent: compliance is fixed to non-compliant (not driven by manifest). */
  useEffect(() => {
    if (selectedMode !== "deployed") return;
    setValidationForm((prev) => ({
      ...prev,
      a2aCompliant: "non_compliant",
      mcpCompliant: "non_compliant",
    }));
  }, [selectedMode]);

  /** New manifest or leaving deployed flow resets validate → Submit progression. */
  useEffect(() => {
    if (!isDeployedView) {
      setDeployedAgentValidated(false);
      setDeployedValidateDialogOpen(false);
      setDeployedValidateResult(null);
      return;
    }
    setDeployedAgentValidated(false);
  }, [isDeployedView, manifestData]);

  useEffect(() => {
    if (!encryptedContributionIdFromPath) return;
    const decryptedContributionId = decodeContributionIdFromUrl(encryptedContributionIdFromPath);
    if (decryptedContributionId) {
      setContributionId(decryptedContributionId);
      setValidationComplete(true);
      setSelectedMode("sourcecode");
    }
  }, [encryptedContributionIdFromPath, hasEncryptionConfig]);

  useEffect(() => {
    const toNumber = (value) => {
      if (value == null) return 0;
      const str = String(value).replace(/,/g, "").trim();
      const parsed = Number.parseFloat(str);
      return Number.isFinite(parsed) ? parsed : 0;
    };
    const timeSavedPerExecution = toNumber(roiValue.timeSavedPerExecution);
    const costPerExecution = toNumber(roiValue.costPerExecution);
    const executionsPerMonth = toNumber(roiValue.executionsPerMonth);
    const monthlyManualEffort = toNumber(roiValue.monthlyManualEffort);
    const monthlyManualCost = toNumber(roiValue.monthlyManualCost);
    const executionHoursPerMonth = (timeSavedPerExecution * executionsPerMonth) / 60;
    const estimatedTimeSaved = Math.max(0, monthlyManualEffort - executionHoursPerMonth);
    const costSavedPerMonth = costPerExecution * executionsPerMonth;
    const estimatedNetValue = monthlyManualCost - costSavedPerMonth;
    const estimatedRoi = costSavedPerMonth > 0 ? (estimatedNetValue / costSavedPerMonth) * 100 : 0;
    setRoiEstimates({
      estimatedTimeSaved: roundToOneDecimal(estimatedTimeSaved),
      estimatedNetValue: roundToOneDecimal(estimatedNetValue),
      estimatedRoi: roundToOneDecimal(estimatedRoi),
    });
  }, [roiValue.timeSavedPerExecution, roiValue.costPerExecution, roiValue.executionsPerMonth, roiValue.monthlyManualEffort, roiValue.monthlyManualCost]);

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
    if (type !== "agents") return;
    navigate(`${contributeBasePath}/asset/agent`);
  };
  const handleToggleCatalogItem = (section, item) => {
    setSelectedCatalogMap((prev) => {
      const currentItems = prev[section] || [];
      const exists = currentItems.includes(item);
      if (exists) return {};
      return { [section]: [item] };
    });
  };
  const handleToggleCatalogSection = (section, items) => {
    const firstItemKey = items?.[0]?.key;
    if (!firstItemKey) {
      setSelectedCatalogMap({});
      return;
    }
    setSelectedCatalogMap((prev) => {
      const currentItems = prev[section] || [];
      const isSameSelected = currentItems.includes(firstItemKey);
      return isSameSelected ? {} : { [section]: [firstItemKey] };
    });
  };
  const canContinueCatalog = useMemo(() => Object.values(selectedCatalogMap).some((items) => items.length > 0), [selectedCatalogMap]);
  const handleCatalogNext = () => { if (canContinueCatalog) navigate(`${contributeBasePath}/asset/agent/catalog`); };
  const handleModeSelect = (mode) => {
    if (!mode?.enabled) return;
    setSelectedMode(mode.id);
    setValidationComplete(false);
    navigate(`${contributeBasePath}/asset/agent/catalog/${mode.id}`);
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

    const isDeployed = selectedMode === "deployed";
    if (isDeployed) {
      setManifestErrors([]);
      setManifestData(parsedManifest);
      const name = String(getByPath(parsedManifest, "metadata.displayName") || getByPath(parsedManifest, "metadata.name") || "").trim();
      const version = String(getByPath(parsedManifest, "metadata.version") || "").trim();
      const description = String(getByPath(parsedManifest, "metadata.description") || "").trim();
      const hasUIEnabled = getByPath(parsedManifest, "hasUI.enabled");
      const hasUI = hasUIEnabled === true || String(hasUIEnabled).toLowerCase() === "true";
      const serviceBaseUrl = String(getByPath(parsedManifest, "serviceEndpoint.baseUrl") ?? "").trim();
      const invocationRoute = String(getByPath(parsedManifest, "invocationEndpoint.route") ?? "").trim();
      const hasUIFromManifest = getByPath(parsedManifest, "hasUI") || {};
      const hasUIEndpointFromManifest = (serviceBaseUrl + invocationRoute) || String(hasUIFromManifest.endpoint ?? "").trim() || (String(hasUIFromManifest.baseUrl ?? "").trim() + String(hasUIFromManifest.route ?? "").trim());
      const defaultDepartmentFromRedux = (departmentOptions && departmentOptions[0]) ? String(departmentOptions[0]) : "";
      setBasicInfo((prev) => ({
        ...prev,
        name: name || prev.name,
        version: version || prev.version,
        description: description || prev.description,
        departmentId: defaultDepartmentFromRedux || prev.departmentId,
        hasUI,
        hasUIEndpoint: hasUI ? (prev.hasUIEndpoint || hasUIEndpointFromManifest) : "",
        domains: prev.domains,
      }));
      const roi = getByPath(parsedManifest, "roi_&_value") || {};
      const business = typeof roi === "object" && roi !== null ? (roi.business_outcome || {}) : {};
      const valueMetrics = typeof roi === "object" && roi !== null ? (roi.value_metrics || {}) : {};
      const baseline = typeof roi === "object" && roi !== null ? (roi.current_baseline || {}) : {};
      setRoiValue((prev) => ({
        ...prev,
        expectedBusinessOutcome: String(business.expected_business_outcome ?? prev.expectedBusinessOutcome ?? "").trim(),
        problemBeingSolved: String(business.problem_being_solved ?? prev.problemBeingSolved ?? "").trim(),
        timeSavedPerExecution: String(valueMetrics.time_saved_per_execution ?? prev.timeSavedPerExecution ?? "").trim(),
        costPerExecution: String(valueMetrics.cost_per_execution ?? prev.costPerExecution ?? "").trim(),
        executionsPerMonth: String(valueMetrics.executions_per_month ?? prev.executionsPerMonth ?? "").trim(),
        manualProcessBeingReplaced: String(valueMetrics.manual_process_being_replaced ?? prev.manualProcessBeingReplaced ?? "").trim(),
        monthlyManualEffort: String(baseline.monthly_manual_effort ?? prev.monthlyManualEffort ?? "").trim(),
        monthlyManualCost: String(baseline.monthly_manual_cost ?? prev.monthlyManualCost ?? "").trim(),
      }));
      setValidationForm((prev) => ({
        ...prev,
        audience: Array.isArray(parsedManifest?.audience?.target_audience)
          ? parsedManifest.audience.target_audience.map(normalizeAudienceValue).filter(Boolean)
          : prev.audience,
        a2aCompliant: "non_compliant",
        mcpCompliant: "non_compliant",
      }));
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
    const basic = parsedManifest.basic_info || {};
    const roi = parsedManifest["roi_&_value"] || {};
    const valueMetrics = roi.value_metrics || {};
    const baseline = roi.current_baseline || {};
    const business = roi.business_outcome || {};
    const manifestDomains = Array.isArray(basic.domain)
      ? basic.domain.map((domain) => String(domain).replace(/\//g, " ").trim()).filter(Boolean)
      : [];
    const matchedDomains = manifestDomains
      .map((domain) => domainApiOptions.find((option) => {
        const optionName = String(option?.domainName || "").toLowerCase();
        const domainName = domain.toLowerCase();
        return optionName === domainName || optionName.includes(domainName) || domainName.includes(optionName);
      }))
      .map((domain) => (domain ? String(domain.domainId) : ""))
      .filter(Boolean);
    const manifestDepartment = String(basic.department || "").trim();
    const matchedDepartment = departmentOptions.find((department) => {
      const name = String(department || "").replace(/\//g, " ").toLowerCase();
      return name === manifestDepartment.toLowerCase() || name.includes(manifestDepartment.toLowerCase()) || manifestDepartment.toLowerCase().includes(name);
    });
    setBasicInfo((prev) => ({
      ...prev,
      name: basic.name || prev.name,
      version: basic.version || prev.version,
      description: basic.description || prev.description,
      domains: matchedDomains.length > 0 ? matchedDomains : prev.domains,
      departmentId: matchedDepartment ? String(matchedDepartment) : prev.departmentId,
      capabilities: Array.isArray(basic.capabilities) ? basic.capabilities : prev.capabilities,
    }));
    setRoiValue((prev) => ({
      ...prev,
      expectedBusinessOutcome: business.expected_business_outcome || prev.expectedBusinessOutcome,
      problemBeingSolved: business.problem_being_solved || prev.problemBeingSolved,
      timeSavedPerExecution: valueMetrics.time_saved_per_execution || prev.timeSavedPerExecution,
      costPerExecution: valueMetrics.cost_per_execution || prev.costPerExecution,
      executionsPerMonth: valueMetrics.executions_per_month || prev.executionsPerMonth,
      manualProcessBeingReplaced: valueMetrics.manual_process_being_replaced || prev.manualProcessBeingReplaced,
      monthlyManualEffort: baseline.monthly_manual_effort || prev.monthlyManualEffort,
      monthlyManualCost: baseline.monthly_manual_cost || prev.monthlyManualCost,
    }));
    setValidationForm((prev) => ({
      ...prev,
      audience: Array.isArray(parsedManifest?.audience?.target_audience)
        ? parsedManifest.audience.target_audience.map(normalizeAudienceValue).filter(Boolean)
        : prev.audience,
      a2aCompliant: normalizeComplianceValue(parsedManifest?.compliance?.a2a_protocol_compliance) || prev.a2aCompliant,
      mcpCompliant: normalizeComplianceValue(parsedManifest?.compliance?.mcp_compliance) || prev.mcpCompliant,
    }));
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
    } else if (basicInfo.description.trim().length < 10) {
      errors.description = tr("ppl.registerActivate.basic.errors.descriptionMin", { defaultValue: "Description must be at least 10 characters." });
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
  };
  const validateRoiTab = () => {
    const errors = {};
    const isPositiveNumber = (value) => {
      const parsed = Number.parseFloat(value);
      return Number.isFinite(parsed) && parsed > 0;
    };
    const nonEmpty = (value) => String(value ?? "").trim().length > 0;
    if (!roiValue.expectedBusinessOutcome.trim()) {
      errors.expectedBusinessOutcome = tr("ppl.registerActivate.roi.errors.expectedOutcomeRequired", { defaultValue: "Expected Business Outcome is required." });
    } else if (!isDeployedView && roiValue.expectedBusinessOutcome.trim().length < 10) {
      errors.expectedBusinessOutcome = tr("ppl.registerActivate.roi.errors.expectedOutcomeMin", { defaultValue: "Expected Business Outcome must be at least 10 characters." });
    }
    if (!roiValue.problemBeingSolved.trim()) {
      errors.problemBeingSolved = tr("ppl.registerActivate.roi.errors.problemRequired", { defaultValue: "Problem Being Solved is required." });
    } else if (!isDeployedView && roiValue.problemBeingSolved.trim().length < 10) {
      errors.problemBeingSolved = tr("ppl.registerActivate.roi.errors.problemMin", { defaultValue: "Problem Being Solved must be at least 10 characters." });
    }
    if (!nonEmpty(roiValue.timeSavedPerExecution)) {
      errors.timeSavedPerExecution = tr("ppl.registerActivate.roi.errors.timeSavedRequired", { defaultValue: "Time Saved per Execution is required." });
    } else if (!isDeployedView && !isPositiveNumber(roiValue.timeSavedPerExecution)) {
      errors.timeSavedPerExecution = tr("ppl.registerActivate.common.errors.positiveNumber", { defaultValue: "Enter a valid positive number." });
    }
    if (!nonEmpty(roiValue.costPerExecution)) {
      errors.costPerExecution = tr("ppl.registerActivate.roi.errors.costRequired", { defaultValue: "Cost per Execution is required." });
    } else if (!isDeployedView && !isPositiveNumber(roiValue.costPerExecution)) {
      errors.costPerExecution = tr("ppl.registerActivate.common.errors.positiveNumber", { defaultValue: "Enter a valid positive number." });
    }
    if (!nonEmpty(roiValue.executionsPerMonth)) {
      errors.executionsPerMonth = tr("ppl.registerActivate.roi.errors.executionsRequired", { defaultValue: "Executions per month is required." });
    } else if (!isDeployedView && !isPositiveNumber(roiValue.executionsPerMonth)) {
      errors.executionsPerMonth = tr("ppl.registerActivate.common.errors.positiveNumber", { defaultValue: "Enter a valid positive number." });
    }
    if (!nonEmpty(roiValue.monthlyManualEffort)) {
      errors.monthlyManualEffort = tr("ppl.registerActivate.roi.errors.manualEffortRequired", { defaultValue: "Monthly Manual Effort is required." });
    } else if (!isDeployedView && !isPositiveNumber(roiValue.monthlyManualEffort)) {
      errors.monthlyManualEffort = tr("ppl.registerActivate.common.errors.positiveNumber", { defaultValue: "Enter a valid positive number." });
    }
    if (!nonEmpty(roiValue.monthlyManualCost)) {
      errors.monthlyManualCost = tr("ppl.registerActivate.roi.errors.manualCostRequired", { defaultValue: "Monthly Manual Cost is required." });
    } else if (!isDeployedView && !isPositiveNumber(roiValue.monthlyManualCost)) {
      errors.monthlyManualCost = tr("ppl.registerActivate.common.errors.positiveNumber", { defaultValue: "Enter a valid positive number." });
    }
    if (isDeployedView && !nonEmpty(roiValue.manualProcessBeingReplaced)) {
      errors.manualProcessBeingReplaced = tr("ppl.registerActivate.roi.errors.manualProcessRequired", { defaultValue: "Manual process being replaced is required." });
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
    if (!validationForm.a2aCompliant) {
      errors.a2aCompliant = tr("ppl.registerActivate.validation.errors.a2aRequired", { defaultValue: "A2A Protocol Compliance is required." });
    }
    if (!validationForm.mcpCompliant) {
      errors.mcpCompliant = tr("ppl.registerActivate.validation.errors.mcpRequired", { defaultValue: "MCP Compliance is required." });
    }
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

  /** Full deployed manifest for save / validate (merged manifest file + form edits). */
  const buildDeployedManifestForApi = useCallback(() => {
    const latestUIEndpoint = basicInfo.hasUI && basicInfo.hasUIEndpoint ? basicInfo.hasUIEndpoint.trim() : "";
    let serviceEndpointForApi = manifestData?.serviceEndpoint;
    let invocationEndpointForApi = manifestData?.invocationEndpoint;
    if (latestUIEndpoint) {
      try {
        const u = new URL(latestUIEndpoint);
        serviceEndpointForApi = { ...(manifestData?.serviceEndpoint || {}), baseUrl: u.origin };
        invocationEndpointForApi = { ...(manifestData?.invocationEndpoint || {}), route: u.pathname + u.search };
      } catch {
        serviceEndpointForApi = manifestData?.serviceEndpoint;
        invocationEndpointForApi = manifestData?.invocationEndpoint;
      }
    }
    return {
      ...(manifestData || {}),
      metadata: {
        ...(manifestData?.metadata || {}),
        name: basicInfo.name || manifestData?.metadata?.name,
        displayName: basicInfo.name || manifestData?.metadata?.displayName,
        version: basicInfo.version || manifestData?.metadata?.version,
        description: basicInfo.description || manifestData?.metadata?.description,
      },
      ...(serviceEndpointForApi ? { serviceEndpoint: serviceEndpointForApi } : {}),
      ...(invocationEndpointForApi ? { invocationEndpoint: invocationEndpointForApi } : {}),
      hasUI: {
        ...(manifestData?.hasUI || {}),
        enabled: basicInfo.hasUI,
        ...(latestUIEndpoint ? { endpoint: latestUIEndpoint } : {}),
      },
      "roi_&_value": {
        business_outcome: {
          expected_business_outcome: roiValue.expectedBusinessOutcome,
          problem_being_solved: roiValue.problemBeingSolved,
        },
        value_metrics: {
          time_saved_per_execution: roiValue.timeSavedPerExecution,
          cost_per_execution: roiValue.costPerExecution,
          executions_per_month: roiValue.executionsPerMonth,
          manual_process_being_replaced: roiValue.manualProcessBeingReplaced,
        },
        current_baseline: {
          monthly_manual_effort: roiValue.monthlyManualEffort,
          monthly_manual_cost: roiValue.monthlyManualCost,
        },
      },
    };
  }, [manifestData, basicInfo, roiValue]);

  /**
   * Agent endpoint for addAgent: prefer explicit hasUI URL when enabled; otherwise baseUrl + route from merged manifest.
   */
  const buildDeployedAgentEndpointUrl = useCallback(() => {
    const deployedManifest = buildDeployedManifestForApi();
    const m = manifestData || {};
    const fromHasUI = basicInfo.hasUI && String(basicInfo.hasUIEndpoint || "").trim();
    if (fromHasUI) return fromHasUI;
    const baseUrl = String(deployedManifest.serviceEndpoint?.baseUrl ?? m.serviceEndpoint?.baseUrl ?? "")
      .trim()
      .replace(/\/+$/, "");
    const route = String(deployedManifest.invocationEndpoint?.route ?? m.invocationEndpoint?.route ?? "").trim();
    if (!baseUrl) return "";
    if (!route) return baseUrl;
    const path = route.startsWith("/") ? route : `/${route}`;
    try {
      return new URL(path, `${baseUrl}/`).href;
    } catch {
      return `${baseUrl}${path}`;
    }
  }, [buildDeployedManifestForApi, manifestData, basicInfo.hasUI, basicInfo.hasUIEndpoint]);

  /**
   * GraphQL validateAgent input.manifest: fixed shape for deployed validation.
   * Prefer merged deployed manifest + basicInfo; fall back to manifestData for any missing field.
   */
  const buildValidateDeployedAgentManifestInput = useCallback(() => {
  const deployedManifest = buildDeployedManifestForApi();
  const m = manifestData || {};
  const manifestAuth = m.hasUI?.config?.authentication || {};
  const manifestChatTest = m.hasUI?.config?.inputPrompt?.chatTest || {};
  const manifestReqBody = manifestChatTest.requestBody || {};

  return {
    agentType: "HostedAgent",
    metadata: {
      name:
        String(basicInfo.name || "").trim() ||
        String(deployedManifest.metadata?.name || "").trim() ||
        String(m.metadata?.name || "").trim() ||
        "pipeline-migration-agent",
    },
    serviceEndpoint: {
      baseUrl:
        String(deployedManifest.serviceEndpoint?.baseUrl || "").trim() ||
        String(m.serviceEndpoint?.baseUrl || "").trim() ||
        "",
    },
    invocationEndpoint: {
      route:
        String(deployedManifest.invocationEndpoint?.route || "").trim() ||
        String(m.invocationEndpoint?.route || "").trim() ||
        "",
    },
    health: {
      readiness: {
        path:
          String(m.health?.readiness?.path || deployedManifest.health?.readiness?.path || "").trim() ||
          "/health",
      },
    },
    hasUI: {
      enabled: false,
      config: {
        authentication: {
          type: manifestAuth.type || "jwt",
          headerName: manifestAuth.headerName || "Authorization",
          prefix: manifestAuth.prefix || "Bearer",
          tokenEndpoint: manifestAuth.tokenEndpoint || "/token",
          secretRef:
            String(manifestAuth.secretRef || "").trim() ||
            "pma-agent-validator-secret",
        },
        inputPrompt: {
          chatTest: {
            method: manifestChatTest.method || "POST",
            requestBody: {
              message:
                String(manifestReqBody.message || "").trim() ||
                "what is ci/cd?",
              session_id:
                String(manifestReqBody.session_id || "").trim() ||
                "validation_session_001",
            },
          },
        },
      },
    },
  };
}, [buildDeployedManifestForApi, manifestData, basicInfo.name]);

  /** Deployed Agent: manifest loaded and all tabs satisfied so user can run Validate (submit). */
  const deployedDetailsComplete = useMemo(() => {
    if (!isDeployedView || !manifestData) return false;
    if (!basicInfo.name.trim()) return false;
    if (!basicInfo.version.trim() || !/^\d+\.\d+\.\d+$/.test(basicInfo.version.trim())) return false;
    if (!basicInfo.description.trim() || basicInfo.description.trim().length < 10) return false;
    if (!basicInfo.domains.length) return false;
    if (!basicInfo.departmentId) return false;
    if (!basicInfo.capabilities.length) return false;
    const nonEmpty = (value) => String(value ?? "").trim().length > 0;
    if (!roiValue.expectedBusinessOutcome.trim()) return false;
    if (!roiValue.problemBeingSolved.trim()) return false;
    if (!nonEmpty(roiValue.timeSavedPerExecution)) return false;
    if (!nonEmpty(roiValue.costPerExecution)) return false;
    if (!nonEmpty(roiValue.executionsPerMonth)) return false;
    if (!nonEmpty(roiValue.monthlyManualEffort)) return false;
    if (!nonEmpty(roiValue.monthlyManualCost)) return false;
    if (!nonEmpty(roiValue.manualProcessBeingReplaced)) return false;
    if (!validationForm.audience.length) return false;
    if (!validationForm.a2aCompliant || !validationForm.mcpCompliant) return false;
    return true;
  }, [isDeployedView, manifestData, basicInfo, roiValue, validationForm]);

  const handleValidateDeployedAgent = async () => {
    if (!deployedDetailsComplete) return;
    const input = {
      manifest: buildValidateDeployedAgentManifestInput(),
    };
    const openDeployedValidateModal = (payload) => {
      setDeployedValidateResult(payload);
      setDeployedValidateDialogOpen(true);
      // Primary action must switch to Submit as soon as validation succeeds (do not rely on Dialog onOpenChange — controlled close may not fire it).
      setDeployedAgentValidated(isDeployedValidationHttpSuccess(payload?.statusCode));
    };
    try {
      const { data, error } = await runValidateDeployedAgent({
        variables: { input },
      });
      const result = data?.validateAgent;
      if (!result && error) {
        openDeployedValidateModal({
          statusCode: null,
          statusMessage:
            error.message ||
            tr("ppl.registerActivate.deployedAgent.validateFailedDesc", { defaultValue: "Unable to validate deployed agent." }),
          validManifest: undefined,
          errors: error?.graphQLErrors?.length
            ? error.graphQLErrors.map((g) => g.message).join("\n")
            : null,
          warnings: null,
          agentName: null,
          healthStatus: null,
          chatStatus: null,
          chatResponse: null,
        });
        return;
      }
      if (!result) {
        openDeployedValidateModal({
          statusCode: null,
          statusMessage: tr("ppl.registerActivate.deployedAgent.validateFailedDesc", {
            defaultValue: "Unable to validate deployed agent.",
          }),
          validManifest: undefined,
          errors: null,
          warnings: null,
          agentName: null,
          healthStatus: null,
          chatStatus: null,
          chatResponse: null,
        });
        return;
      }
      const { statusCode, statusMessage, data: resultData } = result;
      const {
        validManifest,
        errors: validationErrorsList,
        warnings,
        agentName,
        healthStatus,
        chatStatus,
        chatResponse,
      } = resultData || {};
      openDeployedValidateModal({
        statusCode,
        statusMessage:
          statusMessage ||
          (isDeployedValidationHttpSuccess(statusCode)
            ? tr("ppl.registerActivate.deployedAgent.validateResultDesc", { defaultValue: "Validation completed successfully." })
            : tr("ppl.registerActivate.deployedAgent.validateFailedDesc", { defaultValue: "Unable to validate deployed agent." })),
        validManifest,
        errors: validationErrorsList,
        warnings,
        agentName,
        healthStatus,
        chatStatus,
        chatResponse,
      });
    } catch (e) {
      openDeployedValidateModal({
        statusCode: null,
        statusMessage:
          String(e?.message || e) ||
          tr("ppl.registerActivate.deployedAgent.validateFailedDesc", { defaultValue: "Unable to validate deployed agent." }),
        validManifest: undefined,
        errors: null,
        warnings: null,
        agentName: null,
        healthStatus: null,
        chatStatus: null,
        chatResponse: null,
      });
    }
  };

  const handleSubmitDeployedAgent = async () => {
    if (!deployedDetailsComplete || !deployedAgentValidated) return;
    const toNum = (v) => {
      const n = Number.parseFloat(String(v || "").replace(/[^0-9.-]/g, ""));
      return Number.isFinite(n) ? n : 0;
    };
    const createdBy = String(userReducerUsername || userReducerEmail || user || "").trim();
    if (!createdBy) {
      toast({
        title: tr("ppl.registerActivate.deployedAgent.submitFailedTitle", { defaultValue: "Submit failed" }),
        description: tr("ppl.registerActivate.deployedAgent.missingCreatedBy", {
          defaultValue: "Signed-in user email is required to register the agent.",
        }),
        variant: "destructive",
      });
      return;
    }
    const resolvedDeployedDepartmentId = (() => {
      const id = Number(selectedDepartmentApiId);
      if (Number.isFinite(id) && id > 0) return id;
      return 1;
    })();
    const agentEndpoint = buildDeployedAgentEndpointUrl();
    if (!agentEndpoint) {
      toast({
        title: tr("ppl.registerActivate.deployedAgent.submitFailedTitle", { defaultValue: "Submit failed" }),
        description: tr("ppl.registerActivate.deployedAgent.missingEndpoint", {
          defaultValue: "Provide a UI endpoint or ensure the manifest includes service base URL and invocation route.",
        }),
        variant: "destructive",
      });
      return;
    }
    const capabilities = (basicInfo.capabilities || []).map((c) => String(c || "").trim()).filter(Boolean);
    if (!capabilities.length) {
      toast({
        title: tr("ppl.registerActivate.deployedAgent.submitFailedTitle", { defaultValue: "Submit failed" }),
        description: tr("ppl.registerActivate.basic.errors.capabilitiesRequired", { defaultValue: "Add at least one capability." }),
        variant: "destructive",
      });
      return;
    }
    const domainIds = basicInfo.domains.map((id) => Number.parseInt(id, 10)).filter(Number.isFinite);
    if (!domainIds.length) {
      toast({
        title: tr("ppl.registerActivate.deployedAgent.submitFailedTitle", { defaultValue: "Submit failed" }),
        description: tr("ppl.registerActivate.basic.errors.domainRequired", { defaultValue: "Select at least one domain." }),
        variant: "destructive",
      });
      return;
    }
    const input = {
      agentType: "deployed",
      contributionId: generateUuid(),
      name: String(basicInfo.name || "").trim() || "Untitled",
      description: String(basicInfo.description || "").trim(),
      audience: validationForm.audience.map(toApiAudienceValue).filter(Boolean),
      version: String(basicInfo.version || "1.0.0").trim(),
      capabilities,
      domainIds,
      departmentId: resolvedDeployedDepartmentId,
      repoUrl: "",
      ecrUrl: "",
      branch: "",
      agentEndpoint,
      validationStatus: "PENDING",
      isPublish: false,
      isActive: true,
      a2aCompliant: validationForm.a2aCompliant === "compliant",
      mcpCompliant: validationForm.mcpCompliant === "compliant",
      timeSavedPerExec: toNum(roiValue.timeSavedPerExecution),
      costPerExec: toNum(roiValue.costPerExecution),
      estRoi: toNum(roiEstimates.estimatedRoi),
      estTimePerMonth: toNum(roiEstimates.estimatedTimeSaved),
      estNetValPerMonth: toNum(roiEstimates.estimatedNetValue),
      createdBy,
      assetId: generateUuid(),
    };
    try {
      const response = await addAgent({ variables: { input } });
      const gqlErrMsg = response?.errors?.map((e) => e.message).filter(Boolean).join("\n");
      if (gqlErrMsg) {
        toast({
          title: tr("ppl.registerActivate.deployedAgent.submitFailedTitle", { defaultValue: "Submit failed" }),
          description: gqlErrMsg,
          variant: "destructive",
        });
        return;
      }
      const { statusCode, statusMessage } = response?.data?.addAgent || {};
      if (isDeployedValidationHttpSuccess(statusCode)) {
        toast({
          title: tr("ppl.registerActivate.deployedAgent.submitSuccessTitle", { defaultValue: "Deployed agent submitted" }),
          description:
            String(statusMessage || "").trim() ||
            tr("ppl.registerActivate.deployedAgent.submitSuccessDesc", {
              defaultValue: "Your deployed agent has been registered successfully.",
            }),
        });
        navigate(`${contributeBasePath}/dashboard`);
      } else {
        toast({
          title: tr("ppl.registerActivate.deployedAgent.submitFailedTitle", { defaultValue: "Submit failed" }),
          description:
            String(statusMessage || "").trim() ||
            tr("ppl.registerActivate.deployedAgent.submitFailedDesc", {
              defaultValue: "Unable to register the deployed agent.",
            }),
          variant: "destructive",
        });
      }
    } catch (e) {
      const netMsg =
        e?.networkError?.result?.errors?.map((err) => err.message).join("\n") ||
        e?.graphQLErrors?.map((err) => err.message).join("\n") ||
        String(e?.message || e || "");
      toast({
        title: tr("ppl.registerActivate.deployedAgent.submitFailedTitle", { defaultValue: "Submit failed" }),
        description:
          netMsg ||
          tr("ppl.registerActivate.deployedAgent.submitFailedDesc", {
            defaultValue: "Unable to register the deployed agent.",
          }),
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
      setActiveFormTab("validation");
      return;
    }
    if (activeFormTab === "validation") {
      if (!validateValidationTab()) return;
      setTabErrorMessage("");
      if (isDeployedView) {
        if (deployedAgentValidated) {
          await handleSubmitDeployedAgent();
        } else {
          await handleValidateDeployedAgent();
        }
        return;
      }
      setActiveFormTab("catalog-policy");
      return;
    }
    if (activeFormTab === "catalog-policy") {
      const validatorNames = (selectedAudienceChecks.length ? selectedAudienceChecks : normalizedChecks)
        .map((check) => String(check?.name || "").trim())
        .filter(Boolean);
      const selectedCatalogSectionId = Object.keys(selectedCatalogMap).find(
        (sectionId) => Array.isArray(selectedCatalogMap[sectionId]) && selectedCatalogMap[sectionId].length > 0
      );
      const selectedCatalogValue = selectedCatalogSectionId
        ? String(selectedCatalogMap[selectedCatalogSectionId][0] || "").trim()
        : "";
      const selectedCatalogDataId = Number.parseInt(selectedCatalogValue, 10);
      const selectedCatalogSection = (fetchedCatalogData || []).find(
        (catalog) => String(catalog?.catalogId) === String(selectedCatalogSectionId || "")
      );
      const selectedCatalogData = (selectedCatalogSection?.catalogItems || []).find(
        (catalogData) => String(catalogData?.catalogDataId) === String(selectedCatalogValue || "")
      );
      const selectedCatalogCategory = String(selectedCatalogSection?.catalogName || "").trim();
      const selectedCatalogValueLabel = String(selectedCatalogData?.catalogDataName || "").trim();
      const selectedCatalogId = Number.parseInt(String(selectedCatalogSectionId || ""), 10);
      const existingCompliance =
        manifestData?.compliance && typeof manifestData.compliance === "object" && !Array.isArray(manifestData.compliance)
          ? manifestData.compliance
          : {};
      const manifestPayload = {
        category: selectedCatalogCategory,
        categoryValue: selectedCatalogValueLabel,
        ...(manifestData || {}),
        compliance: {
          ...existingCompliance,
          validators: [...new Set(validatorNames)],
        },
      };
      try {
        const roundedEstimatedTimeSaved = roundToOneDecimal(roiEstimates.estimatedTimeSaved);
        const roundedEstimatedNetValue = roundToOneDecimal(roiEstimates.estimatedNetValue);
        const roundedEstimatedRoi = roundToOneDecimal(roiEstimates.estimatedRoi);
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
            catalogId: Number.isFinite(selectedCatalogId) ? selectedCatalogId : null,
            catalogDataId: Number.isFinite(selectedCatalogDataId) ? selectedCatalogDataId : null,
          },
        });
        const payload = response?.data?.saveContribution;
        if (payload?.statusCode === 200 && payload?.repoUrl && payload?.branch) {
          setContributionId(payload?.contributionId || null);
          setAgentId(payload?.agentId ?? null);
          setSavedSource({ repoUrl: payload.repoUrl, branch: payload.branch });
          setFinalManifest(payload?.finalManifest || "");
          setActiveFormTab("source");
        } else {
          toast({
            title: tr("ppl.registerActivate.save.failedTitle", { defaultValue: "Save failed" }),
            description: payload?.statusMessage || tr("ppl.registerActivate.save.failedDesc", { defaultValue: "Unable to save contribution." }),
            variant: "destructive",
          });
        }
      } catch {
        toast({
          title: tr("ppl.registerActivate.save.failedTitle", { defaultValue: "Save failed" }),
          description: tr("ppl.registerActivate.save.failedDesc", { defaultValue: "Unable to save contribution." }),
          variant: "destructive",
        });
      }
    }
  };
  const openValidationDialog = () => setIsFinalManifestOpen(true);
  const handleValidateProceed = async () => {
    if (!contributionId || !savedSource.repoUrl || !savedSource.branch) return;
    const validators = [...new Set(
      (selectedAudienceChecks.length ? selectedAudienceChecks : normalizedChecks)
        .map((check) => String(check?.name || "").trim())
        .filter(Boolean)
    )];
    setIsValidating(true);
    try {
      const response = await runValidateContribution({
        variables: {
          branch: savedSource.branch,
          contributionAsset: selectedMode === "sourcecode" ? "source_code" : "packaged",
          contributionId,
          createdBy: user || "unknown",
          domains: selectedDomainNames,
          repoUrl: savedSource.repoUrl,
          validators,
          departmentId: selectedDepartmentApiId
        },
      });
      const payload = response?.data?.validateContribution;
      if (payload?.statusCode === 200) {
        const encryptedContributionId = encodeContributionIdForUrl(String(contributionId));
        setValidationComplete(true);
        setIsFinalManifestOpen(false);
        navigate(`${contributeBasePath}/asset/agent/catalog/sourcecode/validation:${encodeURIComponent(encryptedContributionId)}`);
      }
    } finally {
      setIsValidating(false);
    }
  };
  const handleSubmitReview = async () => {
    const validationData = validatorStatusResponse?.fetchValidatorStatus?.data;
    const resolvedAgentId = agentId ?? validationData?.agentId;
    const resolvedBranch = savedSource.branch || validationData?.branch || "";
    const resolvedName = basicInfo.name || validationData?.name || "";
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
  const handleBack = () => {
    setTabErrorMessage("");
    if (currentStep === 2) navigate(`${contributeBasePath}/asset`);
    else if (currentStep === 3) navigate(`${contributeBasePath}/asset/agent`);
    else if (currentStep === 5) {
      setValidationComplete(false);
      navigate(`${contributeBasePath}/asset/agent/catalog/sourcecode`);
    }
    else if (currentStep === 4) {
      if (validationComplete && !isDeployedView) {
        setValidationComplete(false);
        setActiveFormTab("source");
        return;
      }
      const formTabs = isDeployedView ? FORM_TABS_DEPLOYED : FORM_TABS;
      const currentTabIndex = formTabs.indexOf(activeFormTab);
      if (currentTabIndex > 0) {
        setActiveFormTab(formTabs[currentTabIndex - 1]);
        return;
      }
      navigate(`${contributeBasePath}/asset/agent/catalog`);
    }
  };
  const handleFormTabChange = (nextTab) => {
    if (activeFormTab === "source") return;
    if (isDeployedView && FORM_TABS_DEPLOYED.includes(nextTab)) {
      setTabErrorMessage("");
      setActiveFormTab(nextTab);
      return;
    }
    if (nextTab === "technical" || nextTab === "basic") {
      setTabErrorMessage("");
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
        : selectedAssetType !== 'agents'
          ? tr("ppl.registerActivate.steps.provideAssetDetails", { defaultValue: "Provide asset details" })
          : currentStep === 3
            ? tr("ppl.registerActivate.steps.selectContributionMode", { defaultValue: "Select contribution mode" })
            : currentStep === 4
              ? tr("ppl.registerActivate.steps.provideAgentDetails", { defaultValue: "Provide agent details & ROI metrics" })
              : tr("ppl.registerActivate.steps.reviewValidationResults", { defaultValue: "Review validation results" });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            {tr("ppl.sidebar.registerActivate", { defaultValue: "Register & Activate" })}
          </h1>
          <p className="text-muted-foreground">
            {tr("ppl.registerActivate.page.subtitle", {
              defaultValue: "Register and activate agents, MCPs, products, skills, and methods",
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
          <ContributionDashboard />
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
                  enabledTypeIds={["agents"]}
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
            {currentStep === 3 && selectedAssetType === 'agents' && (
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

            {/* Step 4: Agent Details */}
            {currentStep === 4 && selectedAssetType === 'agents' && selectedMode && (
              <Card>
                <CardHeader>
                  <CardTitle>
                    {selectedMode === 'packagedagent'
                      ? tr("ppl.registerActivate.step4.title.packagedagent", { defaultValue: "Upload Agent Manifest" })
                      : selectedMode === 'deployed'
                        ? tr("ppl.registerActivate.step4.title.deployed", { defaultValue: "Deployed Agent" })
                        : tr("ppl.registerActivate.step4.title.sourcecode", { defaultValue: "Upload Source Code" })}
                  </CardTitle>
                  <CardDescription>
                    {tr("ppl.registerActivate.step4.subtitle", {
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
                    <TabsList className={cn("grid w-full", isDeployedView ? "grid-cols-4" : "grid-cols-6")}>
                      <TabsTrigger value="technical">{tr("ppl.registerActivate.formTabs.technical", { defaultValue: "Technical" })}</TabsTrigger>
                      <TabsTrigger value="basic">{tr("ppl.registerActivate.formTabs.basic", { defaultValue: "Basic Info" })}</TabsTrigger>
                      <TabsTrigger value="roi">{tr("ppl.registerActivate.formTabs.roi", { defaultValue: "ROI & Value" })}</TabsTrigger>
                      <TabsTrigger value="validation">{tr("ppl.registerActivate.formTabs.validation", { defaultValue: "Validation" })}</TabsTrigger>
                      {!isDeployedView && (
                        <>
                          <TabsTrigger value="catalog-policy">{tr("ppl.registerActivate.formTabs.catalogPolicy", { defaultValue: "Catalog Policy" })}</TabsTrigger>
                          <TabsTrigger value="source">{tr("ppl.registerActivate.formTabs.source", { defaultValue: "Source" })}</TabsTrigger>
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
                              const blob = new Blob([JSON.stringify(manifestTemplate, null, 2)], { type: "application/json" });
                              const url = URL.createObjectURL(blob);
                              const anchor = document.createElement("a");
                              anchor.href = url;
                              anchor.download = "manifest-template.json";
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
                                  {tr("ppl.registerActivate.technical.cancelFile", { defaultValue: "Cancel File" })}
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
                          <Select value={basicInfo.departmentId} onValueChange={(value) => { setBasicInfo((prev) => ({ ...prev, departmentId: value })); setBasicErrors((prev) => ({ ...prev, departmentId: "" })); }}>
                            <SelectTrigger className="bg-background"><SelectValue placeholder={tr("ppl.registerActivate.basic.departmentPlaceholder", { defaultValue: "Select department" })} /></SelectTrigger>
                            <SelectContent className="bg-card">
                              {departmentOptions.map((department) => (
                                <SelectItem key={String(department)} value={String(department)}>{String(department).replace(/\//g, " ")}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {basicErrors.departmentId && <p className="text-xs text-destructive">{basicErrors.departmentId}</p>}
                        </div>
                      </div>
                      {isDeployedView && (
                        <div className="space-y-2">
                          <Label htmlFor="basic-hasUI">{tr("ppl.registerActivate.basic.hasUI", { defaultValue: "Has UI" })}</Label>
                          <Select
                            value={basicInfo.hasUI ? "yes" : "no"}
                            onValueChange={(value) => {
                              const enabled = value === "yes";
                              setBasicInfo((prev) => {
                                const next = { ...prev, hasUI: enabled };
                                if (enabled && !prev.hasUIEndpoint && manifestData) {
                                  const serviceBaseUrl = String(manifestData.serviceEndpoint?.baseUrl ?? "").trim();
                                  const invocationRoute = String(manifestData.invocationEndpoint?.route ?? "").trim();
                                  next.hasUIEndpoint = (serviceBaseUrl + invocationRoute) || String(manifestData.hasUI?.endpoint ?? "").trim() || (String(manifestData.hasUI?.baseUrl ?? "").trim() + String(manifestData.hasUI?.route ?? "").trim());
                                }
                                if (!enabled) next.hasUIEndpoint = "";
                                return next;
                              });
                            }}
                          >
                            <SelectTrigger id="basic-hasUI" className="bg-background w-full">
                              <SelectValue placeholder={tr("ppl.registerActivate.basic.hasUIPlaceholder", { defaultValue: "Select" })} />
                            </SelectTrigger>
                            <SelectContent className="bg-card">
                              <SelectItem value="yes">{tr("ppl.registerActivate.basic.hasUIYes", { defaultValue: "Yes" })}</SelectItem>
                              <SelectItem value="no">{tr("ppl.registerActivate.basic.hasUINo", { defaultValue: "No" })}</SelectItem>
                            </SelectContent>
                          </Select>
                          {basicInfo.hasUI && (
                            <div className="space-y-1.5">
                              <Label htmlFor="basic-hasUI-endpoint" className="text-sm text-muted-foreground">
                                {tr("ppl.registerActivate.basic.hasUIEndpoint", { defaultValue: "UI Endpoint" })}
                              </Label>
                              <Input
                                id="basic-hasUI-endpoint"
                                type="url"
                                placeholder={tr("ppl.registerActivate.basic.hasUIEndpointPlaceholder", { defaultValue: "e.g., https://example.com/ui" })}
                                value={basicInfo.hasUIEndpoint}
                                onChange={(e) => setBasicInfo((prev) => ({ ...prev, hasUIEndpoint: e.target.value }))}
                                className="w-full"
                              />
                            </div>
                          )}
                        </div>
                      )}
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
                    </TabsContent>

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
                                        <Button variant="outline" size="sm" className="h-7 text-xs gap-1">
                                          <FileText className="h-3 w-3" />
                                          {tr("ppl.registerActivate.catalogPolicy.addLink", { defaultValue: "Add Link" })}
                                        </Button>
                                      ) : (
                                        <Button variant="outline" size="sm" className="h-7 text-xs gap-1">
                                          <Plus className="h-3 w-3" />
                                          {tr("ppl.registerActivate.catalogPolicy.provide", { defaultValue: "Provide" })}
                                        </Button>
                                      )}
                                      <CheckCircle2 className="h-4 w-4 text-muted-foreground/30" />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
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
                              type={isDeployedView ? "text" : "number"}
                              placeholder={tr("ppl.registerActivate.roi.timeSavedPlaceholder", { defaultValue: "e.g., 45" })}
                              value={roiValue.timeSavedPerExecution}
                              onChange={(e) => { setRoiValue((prev) => ({ ...prev, timeSavedPerExecution: e.target.value })); setRoiErrors((prev) => ({ ...prev, timeSavedPerExecution: "" })); }}
                            />
                            {roiErrors.timeSavedPerExecution && <p className="text-xs text-destructive">{roiErrors.timeSavedPerExecution}</p>}
                          </div>
                          <div className="space-y-2">
                            <Label>{tr("ppl.registerActivate.roi.costPerExecution", { defaultValue: "Cost per Execution ($) *" })}</Label>
                            <Input
                              type={isDeployedView ? "text" : "number"}
                              step={isDeployedView ? undefined : "0.01"}
                              placeholder={tr("ppl.registerActivate.roi.costPerExecutionPlaceholder", { defaultValue: "e.g., 12.50" })}
                              value={roiValue.costPerExecution}
                              onChange={(e) => { setRoiValue((prev) => ({ ...prev, costPerExecution: e.target.value })); setRoiErrors((prev) => ({ ...prev, costPerExecution: "" })); }}
                            />
                            {roiErrors.costPerExecution && <p className="text-xs text-destructive">{roiErrors.costPerExecution}</p>}
                          </div>
                          <div className="space-y-2 sm:col-span-2">
                            <Label>{tr("ppl.registerActivate.roi.executionsPerMonth", { defaultValue: "Executions per month *" })}</Label>
                            <Input
                              type={isDeployedView ? "text" : "number"}
                              placeholder={tr("ppl.registerActivate.roi.executionsPerMonthPlaceholder", { defaultValue: "e.g., 150" })}
                              value={roiValue.executionsPerMonth}
                              onChange={(e) => { setRoiValue((prev) => ({ ...prev, executionsPerMonth: e.target.value })); setRoiErrors((prev) => ({ ...prev, executionsPerMonth: "" })); }}
                            />
                            {roiErrors.executionsPerMonth && <p className="text-xs text-destructive">{roiErrors.executionsPerMonth}</p>}
                          </div>
                          {isDeployedView && (
                            <div className="space-y-2 sm:col-span-2">
                              <Label>{tr("ppl.registerActivate.roi.manualProcessBeingReplaced", { defaultValue: "Manual process being replaced *" })}</Label>
                              <Textarea
                                placeholder={tr("ppl.registerActivate.roi.manualProcessBeingReplacedPlaceholder", {
                                  defaultValue: "e.g., Human representative handling tier-1 support queries",
                                })}
                                rows={2}
                                value={roiValue.manualProcessBeingReplaced}
                                onChange={(e) => { setRoiValue((prev) => ({ ...prev, manualProcessBeingReplaced: e.target.value })); setRoiErrors((prev) => ({ ...prev, manualProcessBeingReplaced: "" })); }}
                              />
                              {roiErrors.manualProcessBeingReplaced && <p className="text-xs text-destructive">{roiErrors.manualProcessBeingReplaced}</p>}
                            </div>
                          )}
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
                              type={isDeployedView ? "text" : "number"}
                              placeholder={tr("ppl.registerActivate.roi.monthlyManualEffortPlaceholder", { defaultValue: "e.g., 480" })}
                              value={roiValue.monthlyManualEffort}
                              onChange={(e) => { setRoiValue((prev) => ({ ...prev, monthlyManualEffort: e.target.value })); setRoiErrors((prev) => ({ ...prev, monthlyManualEffort: "" })); }}
                            />
                            {roiErrors.monthlyManualEffort && <p className="text-xs text-destructive">{roiErrors.monthlyManualEffort}</p>}
                          </div>
                          <div className="space-y-2">
                            <Label>{tr("ppl.registerActivate.roi.monthlyManualCost", { defaultValue: "Monthly Manual Cost ($) *" })}</Label>
                            <Input
                              type={isDeployedView ? "text" : "number"}
                              placeholder={tr("ppl.registerActivate.roi.monthlyManualCostPlaceholder", { defaultValue: "e.g., 28800" })}
                              value={roiValue.monthlyManualCost}
                              onChange={(e) => { setRoiValue((prev) => ({ ...prev, monthlyManualCost: e.target.value })); setRoiErrors((prev) => ({ ...prev, monthlyManualCost: "" })); }}
                            />
                            {roiErrors.monthlyManualCost && <p className="text-xs text-destructive">{roiErrors.monthlyManualCost}</p>}
                          </div>
                        </div>
                      </div>
                      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
                        <CardHeader className="pb-3">
                          <CardTitle className="flex items-center gap-2 text-base">
                            <TrendingUp className="h-5 w-5 text-primary" />
                            {tr("ppl.registerActivate.roi.preview.title", { defaultValue: "Estimated ROI Preview" })}
                          </CardTitle>
                          {isDeployedView && (
                            <p className="text-sm text-muted-foreground font-normal">
                              {tr("ppl.registerActivate.roi.preview.deployedSubtitle", {
                                defaultValue: "Calculated from Value Metrics and Current Baseline above.",
                              })}
                            </p>
                          )}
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
                      {validationForm.audience.length > 0 && (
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
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label>{tr("ppl.registerActivate.validation.a2aLabel", { defaultValue: "A2A Protocol Compliance" })}</Label>
                          <Select
                            disabled={isDeployedView}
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
                            disabled={isDeployedView}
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
                    </TabsContent>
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
                  </Tabs>

                  <div className="flex justify-between pt-4">
                    {activeFormTab !== "source" ? <Button variant="outline" onClick={handleBack}>{tr("common.back", { defaultValue: "Back" })}</Button> : <div />}
                    <div className="flex gap-2">
                      {activeFormTab === "technical" && (
                        <>
                          <Button variant="outline" onClick={handleNextFormTab}>{tr("common.skip", { defaultValue: "Skip" })}</Button>
                          <Button onClick={() => { if (loadFromManifest()) handleNextFormTab(); }} disabled={!manifestFileName}>
                            {tr("common.load", { defaultValue: "Load" })}
                          </Button>
                        </>
                      )}
                      {activeFormTab !== "technical" && activeFormTab !== "source" && (
                        <Button
                          onClick={handleNextFormTab}
                          disabled={
                            saveLoading
                            || validateDeployedAgentLoading
                            || addAgentLoading
                            || (isDeployedView && activeFormTab === "validation" && !deployedDetailsComplete)
                          }
                        >
                          {activeFormTab === "catalog-policy"
                            ? (saveLoading
                              ? tr("common.saving", { defaultValue: "Saving..." })
                              : tr("ppl.registerActivate.buttons.saveContribution", { defaultValue: "Save Contribution" }))
                            : isDeployedView && activeFormTab === "validation"
                              ? (validateDeployedAgentLoading
                                ? tr("ppl.registerActivate.buttons.validating", { defaultValue: "Validating..." })
                                : deployedAgentValidated && addAgentLoading
                                  ? tr("ppl.registerActivate.buttons.submittingDeployedAgent", { defaultValue: "Submitting..." })
                                  : deployedAgentValidated
                                    ? tr("ppl.registerActivate.buttons.submitDeployedAgent", { defaultValue: "Submit" })
                                    : tr("ppl.registerActivate.buttons.validateDeployedAgent", { defaultValue: "Validate" }))
                              : tr("common.next", { defaultValue: "Next" })}
                        </Button>
                      )}
                      {activeFormTab === "source" && (
                        <Button onClick={openValidationDialog} disabled={!savedSource.repoUrl || !savedSource.branch || validateLoading}>
                          {validateLoading
                            ? tr("ppl.registerActivate.buttons.validating", { defaultValue: "Validating..." })
                            : tr("ppl.registerActivate.buttons.validateContinue", { defaultValue: "Validate & Continue" })}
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
                    <Button onClick={handleSubmitReview} disabled={!allChecksPassed || reviewLoading}>
                      {reviewLoading
                        ? tr("ppl.registerActivate.review.submitting", { defaultValue: "Submitting..." })
                        : tr("ppl.registerActivate.review.submit", { defaultValue: "Submit Review" })}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
            <Dialog
              open={deployedValidateDialogOpen}
              onOpenChange={(open) => {
                setDeployedValidateDialogOpen(open);
                if (!open && isDeployedValidationHttpSuccess(deployedValidateResult?.statusCode)) {
                  setDeployedAgentValidated(true);
                }
              }}
            >
              <DialogContent
                className={cn(
                  "w-[calc(100vw-2rem)] max-w-md sm:w-full",
                  deployedValidateResult != null && !isDeployedValidationHttpSuccess(deployedValidateResult.statusCode)
                    ? "border-destructive/40"
                    : "",
                )}
              >
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 pr-8">
                    {deployedValidateResult != null && !isDeployedValidationHttpSuccess(deployedValidateResult.statusCode) ? (
                      <XCircle className="h-5 w-5 shrink-0 text-destructive" aria-hidden />
                    ) : (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden />
                    )}
                    {deployedValidateResult != null && !isDeployedValidationHttpSuccess(deployedValidateResult.statusCode)
                      ? tr("ppl.registerActivate.deployedAgent.validateFailedTitle", { defaultValue: "Validation failed" })
                      : tr("ppl.registerActivate.deployedAgent.validateResultTitle", {
                          defaultValue: "Deployed agent validation",
                        })}
                  </DialogTitle>
                  <DialogDescription asChild>
                    <div className="text-left text-sm">
                      {deployedValidateResult == null ? null : isDeployedValidationHttpSuccess(deployedValidateResult.statusCode) ? (
                        <p className="whitespace-pre-wrap break-words text-foreground">
                          {String(deployedValidateResult.statusMessage || "").trim() ||
                            tr("ppl.registerActivate.deployedAgent.validateResultDesc", {
                              defaultValue: "Validation completed successfully.",
                            })}
                        </p>
                      ) : (
                        <p className="whitespace-pre-wrap break-words text-destructive">
                          {formatDeployedAgentValidationErrorText(deployedValidateResult) ||
                            tr("ppl.registerActivate.deployedAgent.validateFailedDesc", {
                              defaultValue: "Unable to validate deployed agent.",
                            })}
                        </p>
                      )}
                    </div>
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button
                    type="button"
                    onClick={() => {
                      if (isDeployedValidationHttpSuccess(deployedValidateResult?.statusCode)) {
                        setDeployedAgentValidated(true);
                      }
                      setDeployedValidateDialogOpen(false);
                    }}
                  >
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
