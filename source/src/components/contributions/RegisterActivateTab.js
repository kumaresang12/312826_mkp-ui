  import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  import { ComplianceCheckList } from './ComplianceCheckList';
  import { ContributionDashboard } from './ContributionDashboard';
  import { CatalogDestinationSelector } from './CatalogDestinationSelector';
  import {
    RegisterActivateDeployedAgentFields,
    RegisterActivateDeployedAgentValidationSummary,
  } from "./DeployedAgent/RegisterActivateDeployedAgentFields";
  import { deployedMoneyToNumber, roundToOneDecimal } from "./DeployedAgent/deployedAgentRegistrationUtils";
  import {
    DEPLOYED_AGENT_BASIC_INFO_INITIAL_FIELDS,
    DEPLOYED_AGENT_FORM_TAB_ORDER,
    applyDeployedAgentBasicTabValidation,
    applyDeployedAgentSaveManifestPatch,
    getDeployedAgentEndpointFieldForManifestForm,
    getDeployedAgentRoiFieldErrors,
    isDeployedAgentInvalidNoUiNoMcp,
    isDeployedAgentMode,
    parseManifestJsonForAgentMode,
    runDeployedAgentSaveSuccessHandlers,
  } from "./DeployedAgent/registerActivateDeployedAgentHelpers";
  import {
    RegisterActivateDeployedAgentProvider,
    RegisterActivateDeployedAgentValidationFooterButton,
  } from "./DeployedAgent/RegisterActivateDeployedAgentIntegration";
  import { RegisterActivateDeployedAgentRuntimeStep } from "./DeployedAgent/RegisterActivateDeployedAgentRuntimeStep";
  import { RegisterActivatePackagedAgentFlow } from "./PackagedAgent/RegisterActivatePackagedAgentFlow";
  import { useRegisterActivateRoiEstimates } from "./DeployedAgent/useRegisterActivateRoiEstimates";
  import manifestTemplate from "@/helpers/asset/files/manifest-template.json";
  import hostedAgentManifestTemplate from "@/helpers/asset/files/hostedagentmanifesttemplate.json";
  import {
    fetchActiveValidationsQuery,
    fetchAssetTypesQuery,
    fetchCatalogDataQuery,
    fetchDepartmentsQuery,
    fetchDomainsQuery,
    fetchValidatorStatusQuery,
  } from "@/helpers/GraphQL/Queries";
  import { reviewContribution, saveContribution, validateContribution } from "@/helpers/GraphQL/Mutations";
  import { decryptWithKeyIvAES, encryptWithKeyIvAES } from "@/helpers/util-common";

  const agentContributionModeMeta = [
  {
    id: "packagedagent",
    titleKey: "ppl.registerActivate.modes.packagedagent.title",
    defaultTitle: "Packaged Agent",
    descKey: "ppl.registerActivate.modes.packagedagent.description",
    defaultDesc: "Upload packaged agent artifact for registration",
    icon: FileJson,
    enabled: true,
  },
  {
    id: "deployed",
    titleKey: "ppl.registerActivate.modes.deployed.title",
    defaultTitle: "Deployed Agent",
    descKey: "ppl.registerActivate.modes.deployed.description",
    defaultDesc: "Register an existing deployed agent with endpoint validation",
    icon: Server,
    enabled: true,
  },
  {
    id: "sourcecode",
    titleKey: "ppl.registerActivate.modes.sourcecode.title",
    defaultTitle: "Source Code",
    descKey: "ppl.registerActivate.modes.sourcecode.description",
    defaultDesc: "Upload source code for platform-managed build and deployment",
    icon: Code,
    enabled: true,
  },
];

  const FORM_TABS = ['technical', 'basic', 'roi', 'validation', 'catalog-policy', 'source'];
  const AUDIENCE_OPTIONS = ["Internal", "Consumer-Facing"];
  const INITIAL_BASIC_INFO = {
    name: "",
    version: "",
    description: "",
    domains: [],
    departmentId: "",
    hasUI: "",
    capabilities: [],
    ...DEPLOYED_AGENT_BASIC_INFO_INITIAL_FIELDS,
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
    selectedRuntime: "",
  };
  const formatOneDecimal = (value) => roundToOneDecimal(value).toFixed(1);

  export function RegisterActivateTab({ baseRoute = "/ppl-reinv-engineering", user = "" }) {
    const { t: tr } = useTranslation();
    const { groups = [], email: userEmail, username: userUsername } = useSelector((state) => state.UserReducer || {});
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
    /** Deployed Agent: fetchActiveValidations succeeded after clicking Load on Runtime tab. */
    const [deployedRuntimeComplianceLoaded, setDeployedRuntimeComplianceLoaded] = useState(false);
    const [deployedRuntimeLoadError, setDeployedRuntimeLoadError] = useState("");
    const contributeBasePath = `${baseRoute}/register`;
    const normalizedPath = location.pathname.replace(/\/+$/, "");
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
    const formTabOrder = useMemo(
      () => (isDeployedAgentMode(selectedMode) ? DEPLOYED_AGENT_FORM_TAB_ORDER : FORM_TABS),
      [selectedMode]
    );
    const [isValidating, setIsValidating] = useState(false);
    const [validationComplete, setValidationComplete] = useState(false);
    const activeTab = normalizedPath === `${contributeBasePath}/dashboard` ? 'dashboard' : 'contribute';
    const { toast } = useToast();
    const hasEncryptionConfig = Boolean(window?._env_?.MYWD_IV && window?._env_?.MYWD_KEY);
    const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);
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
      variables: {lang: selectedLanguage},
      fetchPolicy: "no-cache",
      skip: !(currentStep === 4),
    });
    const domainApiOptions = (domainsResponse?.fetchDomains?.data || []).filter((domain) => domain?.isActive !== false);
    const departmentApiOptions = (departmentsResponse?.fetchDepartments?.data || []).filter((department) => department?.isActive !== false);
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

    const [fetchComplianceChecks, { data: checksResponse, loading: complianceChecksLoading }] = useLazyQuery(
      fetchActiveValidationsQuery,
      {
        fetchPolicy: "no-cache",
      }
    );
    const complianceChecks = checksResponse?.fetchActiveValidations?.data || [];
    const { data: validatorStatusResponse, loading: validatorStatusLoading } = useQuery(fetchValidatorStatusQuery, {
      variables: { contributionId },
      fetchPolicy: "no-cache",
      skip: !(currentStep === 5 && contributionId),
    });
    const [runSaveContribution, { loading: saveLoading }] = useMutation(saveContribution);
    const [runValidateContribution, { loading: validateLoading }] = useMutation(validateContribution);
    const [runReviewContribution, { loading: reviewLoading }] = useMutation(reviewContribution);

    const validateBasicTabRef = useRef(() => false);
    const validateRoiTabRef = useRef(() => false);
    const validateValidationTabRef = useRef(() => false);
    const deployedAgentApiRef = useRef(null);

    const getDeployedAgentContext = useCallback(
      () => ({
        selectedMode,
        manifestData,
        basicInfo,
        roiValue,
        validationForm,
        selectedDepartmentApiId,
        contributionId,
        agentId,
        roiEstimates,
        userEmail,
        userUsername,
        user,
        setActiveFormTab,
      }),
      [
        selectedMode,
        manifestData,
        basicInfo,
        roiValue,
        validationForm,
        selectedDepartmentApiId,
        contributionId,
        agentId,
        roiEstimates,
        userEmail,
        userUsername,
        user,
      ]
    );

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
      setDeployedRuntimeComplianceLoaded(false);
      setDeployedRuntimeLoadError("");
      deployedAgentApiRef.current?.resetDeployedAgentGraphqlState?.();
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
      if (!encryptedContributionIdFromPath) return;
      const decryptedContributionId = decodeContributionIdFromUrl(encryptedContributionIdFromPath);
      if (decryptedContributionId) {
        setContributionId(decryptedContributionId);
        setValidationComplete(true);
        setSelectedMode("sourcecode");
      }
    }, [encryptedContributionIdFromPath, hasEncryptionConfig]);

    useRegisterActivateRoiEstimates(selectedMode, roiValue, setRoiEstimates);

    // Source Code flow only: auto-load compliance checks on Audience. Packaged Agent loads from its Runtime step; Deployed loads via Audience (manual).
    useEffect(() => {
      const departmentId = Number(selectedDepartmentApiId);
      if (
        currentStep === 4 &&
        activeFormTab === "validation" &&
        selectedMode === "sourcecode" &&
        Number.isFinite(departmentId) &&
        departmentId > 0
      ) {
        fetchComplianceChecks({
          variables: {
            departmentId,
            assetType: "Agent",
            contributionType: "source_code",
          },
        });
      }
    }, [activeFormTab, currentStep, fetchComplianceChecks, selectedDepartmentApiId, selectedMode]);

    useEffect(() => {
      setDeployedRuntimeComplianceLoaded(false);
      setDeployedRuntimeLoadError("");
    }, [selectedDepartmentApiId, selectedMode, validationForm.selectedRuntime]);

    const handleDeployedRuntimeLoadCompliance = useCallback(async () => {
      if (complianceChecksLoading) return;
      setDeployedRuntimeLoadError("");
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
        const gqlErr = result?.error;
        if (gqlErr) {
          setDeployedRuntimeComplianceLoaded(false);
          const msg =
            gqlErr.message ||
            tr("ppl.registerActivate.runtime.errors.loadFailed", { defaultValue: "Could not load compliance checks." });
          setDeployedRuntimeLoadError(msg);
          toast({
            title: tr("ppl.registerActivate.runtime.errors.loadFailedTitle", { defaultValue: "Load failed" }),
            description: msg,
            variant: "destructive",
          });
          return;
        }
        setDeployedRuntimeComplianceLoaded(true);
        setValidationErrors((prev) => ({ ...prev, runtime: "" }));
        toast({
          title: tr("ppl.registerActivate.runtime.loadSuccessTitle", { defaultValue: "Compliance checks loaded" }),
          description: tr("ppl.registerActivate.runtime.loadSuccessDesc", {
            defaultValue: "You can validate or submit from this step.",
          }),
        });
      } catch (e) {
        setDeployedRuntimeComplianceLoaded(false);
        const msg = e?.message || tr("ppl.registerActivate.runtime.errors.loadFailed", { defaultValue: "Could not load compliance checks." });
        setDeployedRuntimeLoadError(msg);
        toast({
          title: tr("ppl.registerActivate.runtime.errors.loadFailedTitle", { defaultValue: "Load failed" }),
          description: msg,
          variant: "destructive",
        });
      }
    }, [complianceChecksLoading, fetchComplianceChecks, selectedDepartmentApiId, toast, tr, validationForm.selectedRuntime]);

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
      setActiveFormTab("technical");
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
        deployedAgentEndpoint: getDeployedAgentEndpointFieldForManifestForm(parsedManifest, prev.deployedAgentEndpoint),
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
      const parsedResult = parseManifestJsonForAgentMode(manifestFileContent, selectedMode, tr);
      if (!parsedResult.ok) {
        setManifestErrors(parsedResult.errors);
        return false;
      }
      const parsedManifest = parsedResult.parsed;
      if (isDeployedAgentMode(selectedMode)) {
        setManifestErrors([]);
        setManifestData(parsedManifest);
        deployedAgentApiRef.current?.clearDeployedValidatePassed?.();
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
      applyDeployedAgentBasicTabValidation(errors, { selectedMode, basicInfo, tr });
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
      const errors = {};
      if (!validationForm.audience.length) {
        errors.audience = tr("ppl.registerActivate.validation.errors.audienceRequired", { defaultValue: "Select at least one audience." });
      }
      if (!isDeployedAgentMode(selectedMode)) {
        if (!validationForm.a2aCompliant) {
          errors.a2aCompliant = tr("ppl.registerActivate.validation.errors.a2aRequired", { defaultValue: "A2A Protocol Compliance is required." });
        }
        if (!validationForm.mcpCompliant) {
          errors.mcpCompliant = tr("ppl.registerActivate.validation.errors.mcpRequired", { defaultValue: "MCP Compliance is required." });
        }
      }
      if (isDeployedAgentMode(selectedMode)) {
        if (!String(validationForm.selectedRuntime || "").trim()) {
          errors.runtime = tr("ppl.registerActivate.runtime.errors.required", { defaultValue: "Select a runtime." });
        } else if (!deployedRuntimeComplianceLoaded) {
          errors.runtime = tr("ppl.registerActivate.runtime.errors.loadRequired", {
            defaultValue: "Load compliance checks using the button below.",
          });
        }
      }
      setValidationErrors(errors);
      if (Object.keys(errors).length > 0) {
        const isDeployedRuntimeIssue = Boolean(errors.runtime);
        setTabErrorMessage(
          isDeployedRuntimeIssue
            ? tr("ppl.registerActivate.runtime.errors.tabErrorAudience", {
                defaultValue: "Please select a runtime and load compliance checks on the Audience tab.",
              })
            : tr("ppl.registerActivate.validation.errors.tabError", { defaultValue: "Please fix the highlighted errors in Validation." })
        );
        toast({
          title: isDeployedRuntimeIssue
            ? tr("ppl.registerActivate.runtime.errors.toastTitle", { defaultValue: "Runtime step incomplete" })
            : tr("ppl.registerActivate.validation.errors.toastTitle", { defaultValue: "Validation tab has validation errors" }),
          description: isDeployedRuntimeIssue
            ? tr("ppl.registerActivate.runtime.errors.toastDesc", {
                defaultValue: "Select a runtime and load compliance checks before continuing.",
              })
            : tr("ppl.registerActivate.common.validationToastDesc", { defaultValue: "Please review field-level messages and try again." }),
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
      setIsValidating(true);
      try {
        const response = await runValidateContribution({
          variables: {
            branch: savedSource.branch,
            contributionAsset: selectedMode === "sourcecode" ? "source_code" : "packaged",
            contributionId,
            createdBy: userUsername || "unknown",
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
        navigate(`${contributeBasePath}/asset/agent/catalog`);
      }
    };
    const handleFormTabChange = (nextTab) => {
      if (activeFormTab === "source") return;
      if (nextTab === "technical" || nextTab === "basic") {
        setTabErrorMessage("");
        if (isDeployedAgentMode(selectedMode) && activeFormTab === "validation") {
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
    const resolveCatalogFromSelectedMap = () => {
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
      return {
        catalogId: Number.isFinite(selectedCatalogId) ? selectedCatalogId : null,
        catalogDataId: Number.isFinite(selectedCatalogDataId) ? selectedCatalogDataId : null,
        catalogCategory: selectedCatalogCategory,
        catalogValueLabel: selectedCatalogValueLabel,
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
          if (catVal && Array.isArray(section.catalogItems)) {
            const item = section.catalogItems.find(
              (ci) => String(ci?.catalogDataName || "").trim().toLowerCase() === catVal.toLowerCase()
            );
            if (item) catalogDataId = Number.parseInt(String(item.catalogDataId), 10);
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
    const executeSaveContribution = async ({ catalogId, catalogDataId, catalogCategory, catalogValueLabel }) => {
      const validatorNames = [...new Set(
        (selectedAudienceChecks.length ? selectedAudienceChecks : normalizedChecks)
          .map((check) => String(check?.name || "").trim())
          .filter(Boolean)
      )];
      const baseManifest = manifestData && typeof manifestData === "object" ? manifestData : {};
      const existingCompliance =
        baseManifest?.compliance && typeof baseManifest.compliance === "object" && !Array.isArray(baseManifest.compliance)
          ? baseManifest.compliance
          : {};
      const manifestPayload = {
        category: catalogCategory,
        categoryValue: catalogValueLabel,
        ...baseManifest,
        compliance: {
          ...existingCompliance,
          validators: validatorNames,
        },
      };
      if (isDeployedAgentMode(selectedMode)) {
        applyDeployedAgentSaveManifestPatch(manifestPayload, { baseManifest, basicInfo, roiValue });
      }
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
            catalogId: Number.isFinite(catalogId) ? catalogId : null,
            catalogDataId: Number.isFinite(catalogDataId) ? catalogDataId : null,
          },
        });
        const payload = response?.data?.saveContribution;
        const ok = payload?.statusCode === 200;
        const repoReady = Boolean(payload?.repoUrl && payload?.branch);
        if (ok && (isDeployedAgentMode(selectedMode) || repoReady)) {
          setContributionId(payload?.contributionId || null);
          setAgentId(payload?.agentId ?? null);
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
            setActiveFormTab("source");
          }
          return;
        }
        toast({
          title: tr("ppl.registerActivate.save.failedTitle", { defaultValue: "Save failed" }),
          description: payload?.statusMessage || tr("ppl.registerActivate.save.failedDesc", { defaultValue: "Unable to save contribution." }),
          variant: "destructive",
        });
      } catch {
        toast({
          title: tr("ppl.registerActivate.save.failedTitle", { defaultValue: "Save failed" }),
          description: tr("ppl.registerActivate.save.failedDesc", { defaultValue: "Unable to save contribution." }),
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
        if (isDeployedAgentMode(selectedMode)) {
          deployedAgentApiRef.current?.clearDeployedValidatePassed?.();
        }
        setActiveFormTab("validation");
        return;
      }
      if (activeFormTab === "validation") {
        if (!validateValidationTab()) return;
        setTabErrorMessage("");
        if (isDeployedAgentMode(selectedMode)) {
          deployedAgentApiRef.current?.clearDeployedValidatePassed?.();
          return;
        }
        setActiveFormTab("catalog-policy");
        return;
      }
      if (activeFormTab === "catalog-policy") {
        await executeSaveContribution(resolveCatalogFromSelectedMap());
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

    const isDeployedBasicNoUiMcpComingSoon =
      isDeployedAgentMode(selectedMode) &&
      activeFormTab === "basic" &&
      basicInfo.hasUI === "no" &&
      basicInfo.isMcpAgent === "yes";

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
            <ContributionDashboard user={user} />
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

              {/* Step 4: Agent Details — Packaged Agent is fully isolated in its own module */}
              {currentStep === 4 && selectedAssetType === "agents" && selectedMode === "packagedagent" && (
                <RegisterActivatePackagedAgentFlow
                  tr={tr}
                  toast={toast}
                  navigate={navigate}
                  contributeBasePath={contributeBasePath}
                  domainApiOptions={domainApiOptions}
                  departmentApiOptions={departmentApiOptions}
                  departmentOptions={departmentOptions}
                />
              )}

              {currentStep === 4 && selectedAssetType === 'agents' && selectedMode && selectedMode !== "packagedagent" && (
                <Card>
                  <CardHeader>
                    <CardTitle>
                      {isDeployedAgentMode(selectedMode)
                        ? tr("ppl.registerActivate.step4.title.deployed", { defaultValue: "Register Deployed Agent" })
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
                      <TabsList
                        className={cn(
                          "grid w-full",
                          formTabOrder.length === 5 && "grid-cols-5",
                          formTabOrder.length === 6 && "grid-cols-6",
                          formTabOrder.length === 4 && "grid-cols-4"
                        )}
                      >
                        <TabsTrigger value="technical">{tr("ppl.registerActivate.formTabs.technical", { defaultValue: "Technical" })}</TabsTrigger>
                        <TabsTrigger value="basic">{tr("ppl.registerActivate.formTabs.basic", { defaultValue: "Basic Info" })}</TabsTrigger>
                        <TabsTrigger value="roi">{tr("ppl.registerActivate.formTabs.roi", { defaultValue: "ROI & Value" })}</TabsTrigger>
                        <TabsTrigger value="validation">{tr("ppl.registerActivate.formTabs.validation", { defaultValue: "Audience" })}</TabsTrigger>
                        {!isDeployedAgentMode(selectedMode) && (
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
                                const isDeployed = isDeployedAgentMode(selectedMode);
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
                                    {isDeployedAgentMode(selectedMode)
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
                        {isDeployedAgentMode(selectedMode) && (
                          <RegisterActivateDeployedAgentFields
                            variant="basic"
                            tr={tr}
                            basicInfo={basicInfo}
                            setBasicInfo={setBasicInfo}
                            basicErrors={basicErrors}
                            setBasicErrors={setBasicErrors}
                            isCapabilityInputOpen={isCapabilityInputOpen}
                            setIsCapabilityInputOpen={setIsCapabilityInputOpen}
                            capabilityInput={capabilityInput}
                            setCapabilityInput={setCapabilityInput}
                          />
                        )}
                        {!isDeployedAgentMode(selectedMode) && (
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

                      {!isDeployedAgentMode(selectedMode) && (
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
                        {isDeployedAgentMode(selectedMode) && (
                          <RegisterActivateDeployedAgentValidationSummary basicInfo={basicInfo} tr={tr} />
                        )}
                        <AudienceSelector
                          audience={validationForm.audience}
                          mandatoryCounts={mandatoryCountsByAudience}
                          onAudienceChange={(nextAudience) => {
                            setValidationForm((prev) => ({ ...prev, audience: nextAudience }));
                            setValidationErrors((prev) => ({ ...prev, audience: "" }));
                          }}
                        />
                        {validationErrors.audience && <p className="text-xs text-destructive">{validationErrors.audience}</p>}
                        {isDeployedAgentMode(selectedMode) && (
                          <>
                            <Separator />
                            <RegisterActivateDeployedAgentRuntimeStep
                              tr={tr}
                              selectedRuntime={validationForm.selectedRuntime}
                              onRuntimeChange={(value) => {
                                setValidationForm((prev) => ({ ...prev, selectedRuntime: value }));
                                setValidationErrors((prev) => ({ ...prev, runtime: "" }));
                              }}
                              runtimeError={validationErrors.runtime}
                              onLoadCompliance={handleDeployedRuntimeLoadCompliance}
                              loadLoading={complianceChecksLoading}
                              loadErrorMessage={deployedRuntimeLoadError}
                              complianceLoaded={deployedRuntimeComplianceLoaded}
                            />
                          </>
                        )}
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
                        {!isDeployedAgentMode(selectedMode) && (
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
                        )}
                      </TabsContent>
                      {!isDeployedAgentMode(selectedMode) && (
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
                      )}
                    </Tabs>

                    <div className="flex justify-between pt-4">
                      {activeFormTab !== "source" ? <Button variant="outline" onClick={handleBack}>{tr("common.back", { defaultValue: "Back" })}</Button> : <div />}
                      <div className="flex gap-2">
                        {activeFormTab === "technical" && (
                          <>
                            {!isDeployedAgentMode(selectedMode) && (
                              <Button variant="outline" onClick={handleNextFormTab}>{tr("common.skip", { defaultValue: "Skip" })}</Button>
                            )}
                            <Button onClick={() => { if (loadFromManifest()) handleNextFormTab(); }} disabled={!manifestFileName}>
                              {tr("common.load", { defaultValue: "Load" })}
                            </Button>
                          </>
                        )}
                        {activeFormTab !== "technical" && activeFormTab !== "source" && (
                          <RegisterActivateDeployedAgentValidationFooterButton
                            tr={tr}
                            activeFormTab={activeFormTab}
                            selectedMode={selectedMode}
                            basicInfo={basicInfo}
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
                              ) : (
                                <Button
                                  onClick={handleNextFormTab}
                                  disabled={
                                    saveLoading ||
                                    (isDeployedAgentMode(selectedMode) &&
                                      activeFormTab === "basic" &&
                                      isDeployedAgentInvalidNoUiNoMcp(basicInfo))
                                  }
                                >
                                  {activeFormTab === "catalog-policy"
                                    ? saveLoading
                                      ? tr("common.saving", { defaultValue: "Saving..." })
                                      : tr("ppl.registerActivate.buttons.saveContribution", {
                                          defaultValue: "Save Contribution",
                                        })
                                    : tr("common.next", { defaultValue: "Next" })}
                                </Button>
                              )
                            }
                          />
                        )}
                        {!isDeployedAgentMode(selectedMode) && activeFormTab === "source" && (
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
      </RegisterActivateDeployedAgentProvider>
    );
  }