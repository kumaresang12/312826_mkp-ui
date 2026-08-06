import { useState } from "react";
import { useLazyQuery, useMutation } from "@apollo/client/react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { useToast } from "@/hooks/use-toast";
import { VALIDATE_A2A_AGENT, VALIDATE_MCP_AGENT, FetchTenantTree } from "@/helpers/GraphQL/Queries";
import { ADD_AGENT_MUTATION, PACKAGED_AGENT_UPDATE_AGENT_AUTHENTICATION, ATTACH_ENTITY, ADD_DATA_PRODUCT_MANIFEST_TO_OBJECT_STORE } from "@/helpers/GraphQL/Mutations";
import { audienceUiSelectionToApi } from "../agentAudienceTypes";
import ManifestSidebar from "./ManifestSidebar";
import AgentDetailsAuthentication from "./AgentDetailsAuthentication";
import {
  Workflow,
  DollarSign,
  UsersRound,
  Image,
  Activity,
  ClipboardList,
  BotIcon,
} from "lucide-react";
import {
  ArrowLeft,
  Bot,
  Zap,
  Users,
  FileText,
  Shield,
  Rocket,
  ChevronRight,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import AgentTypeSelection from "./AgentTypeSelection";
import ROIValue, { INITIAL_ROI_VALUE } from "./section/ROIValue";
import { AudienceInfo } from "./section/AudienceInfo";
import { CatalogPolicyData, INITIAL_CATALOG_POLICY } from "./section/CatalogPolicyData";
import AdditionalInfoSection, { INITIAL_ADDITIONAL_INFO } from "./section/AdditionalInfoSection";

const sections = [
  {
    key: "agent-details",
    title: "Agent Details & Authentication",
    description:
      "Configure primary endpoints, credentials, and authentication types.",
    icon: BotIcon,
  },
  {
    key: "additional",
    title: "Additional Info",
    description:
      "Set up health checks, monitoring endpoints, and operational logging.",
    icon: FileText,
  },
  {
    key: "roi",
    title: "ROI & Cost Metrics",
    description:
      "Define pricing models, cost per execution, and expected business value.",
    icon: DollarSign,
  },
  {
    key: "catalog",
    title: "Catalog & Media",
    description:
      "Upload media, documentation links, and discovery keywords.",
    icon: Image,
  },
  {
    key: "audience",
    title: "Audience & Access",
    description:
      "Define target user groups and marketplace permissions.",
    icon: UsersRound,
  }, 
];

export default function DeployedAgentBeta({ contributeBasePath = "" }) {
  const navigate = useNavigate();
  const [isManifestSidebarOpen, setIsManifestSidebarOpen] = useState(false);
  const [selectedSection, setSelectedSection] = useState(null);
  const [manifestData, setManifestData] = useState(null);
  const [roiValue, setRoiValue] = useState(INITIAL_ROI_VALUE);
  const [audience, setAudience] = useState([]);
  const [additionalInfo, setAdditionalInfo] = useState(INITIAL_ADDITIONAL_INFO);
  const [catalogPolicy, setCatalogPolicy] = useState(INITIAL_CATALOG_POLICY);
  const [selectedAgentType, setSelectedAgentType] = useState("a2a");
  const [showAgentDetails, setShowAgentDetails] = useState(false);
  const [isValidated, setIsValidated] = useState(false);
  const [validatedManifestJson, setValidatedManifestJson] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});
  const [validateLoading, setValidateLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const { toast } = useToast();
  const email = useSelector((state) => state.UserReducer.email);
  const [validateMCPAgent] = useLazyQuery(VALIDATE_MCP_AGENT, { fetchPolicy: "no-cache" });
  const [validateA2aAgent] = useLazyQuery(VALIDATE_A2A_AGENT, { fetchPolicy: "no-cache" });
  const [runAddAgent] = useMutation(ADD_AGENT_MUTATION);
  const [updateAgentAuthentication] = useMutation(PACKAGED_AGENT_UPDATE_AGENT_AUTHENTICATION);
  const [attachEntity] = useMutation(ATTACH_ENTITY);
  const [addDataProductManifestToObjectStore] = useMutation(ADD_DATA_PRODUCT_MANIFEST_TO_OBJECT_STORE);
  const [fetchTenantTree] = useLazyQuery(FetchTenantTree, { fetchPolicy: "no-cache" });

  const validateSections = () => {
    const errors = {};

    // --- AgentDetailsAuthentication (Step 1 + Step 2) ---
    let agentAuth = {};
    try {
      const saved = sessionStorage.getItem(`agent-details-authentication-${selectedAgentType}`);
      if (saved) agentAuth = JSON.parse(saved);
    } catch {}
    const ad = agentAuth.agentDetails || {};
    const authType = agentAuth.authType || "";
    const authDetails = agentAuth.authDetails || {};
    const oauthOpt = agentAuth.oauthOption || "userToken";
    const step1Missing =
      !ad.agentName?.trim() ||
      !ad.version?.trim() ||
      !ad.description?.trim() ||
      (ad.description?.length || 0) < 300 ||
      (selectedAgentType === "a2a" && !(agentAuth.a2aVersion || "").trim()) ||
      !agentAuth.isClientDeployable ||
      !ad.contributorId?.trim() ||
      !ad.secondaryContributorId?.trim() ||
      !ad.agentUrl?.trim() ||
      (selectedAgentType !== "mcp" && !ad.agentCardUrl?.trim());
    let step2Missing = !authType;
    if (authType === "apiKey") step2Missing = !authDetails.apiKey?.trim();
    else if (authType === "bearer") step2Missing = !authDetails.bearerEnvKey?.trim();
    else if (authType === "jwt") step2Missing = !authDetails.jwtEnvKey?.trim();
    else if (authType === "oauth") {
      if (oauthOpt === "userToken") step2Missing = !authDetails.userTokenClientId?.trim() || !authDetails.userTokenClientSecret?.trim() || !authDetails.userTokenClientScope?.trim() || !authDetails.userTokenTokenUrl?.trim();
      else if (oauthOpt === "serviceAccount") step2Missing = !authDetails.serviceClientId?.trim() || !authDetails.serviceClientSecret?.trim() || !authDetails.serviceClientScope?.trim() || !authDetails.serviceTokenUrl?.trim();
      else if (oauthOpt === "both") step2Missing = !authDetails.bothClientId?.trim() || !authDetails.bothClientSecret?.trim() || !authDetails.bothClientScope?.trim() || !authDetails.bothTokenUrl?.trim();
    }
    if (step1Missing || step2Missing) {
      errors["agent-details"] = " Required fields are missing.";
    }

    // --- ROIValue ---
    const r = roiValue;
    if (
      !r.expectedBusinessOutcome?.trim() ||
      !r.problemBeingSolved?.trim() ||
      !r.pricingModel?.trim() ||
      !String(r.basePrice ?? "").trim() ||
      !String(r.pricePerRun ?? "").trim() ||
      !String(r.timeSavedPerRun ?? "").trim() ||
      !String(r.estimatedRunsPerMonth ?? "").trim() ||
      !String(r.estimatedMonthlyPrice ?? "").trim() ||
      !String(r.monthlyManualCost ?? "").trim() ||
      !String(r.monthlyManualHours ?? "").trim()
    ) {
      errors["roi"] = "Required fields are missing.";
    }

    // --- AudienceInfo ---
    if (!audience || audience.length === 0) {
      errors["audience"] = "Required fields are missing.";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleValidate = async () => {
    if (!validateSections()) return;
    // Read AgentDetailsAuthentication state from sessionStorage (it self-persists there)
    const agentAuthKey = `agent-details-authentication-${selectedAgentType}`;
    let agentAuth = {};
    try {
      const saved = sessionStorage.getItem(agentAuthKey);
      if (saved) agentAuth = JSON.parse(saved);
    } catch {}

    const agentDetails = agentAuth.agentDetails || {};
    const a2aVersion = agentAuth.a2aVersion || "";

    let regData = {};
    try {
      const saved = sessionStorage.getItem("agent-beta-registration");
      if (saved) regData = JSON.parse(saved);
    } catch {}

    const updatedManifest = {
      assetType: "Agent",
      contributionType: regData.selectedMethod || "",
      stepName: agentDetails.agentName || "",
      description: agentDetails.description || "",
      version: agentDetails.version || "",
      publisher: agentDetails.contributorId || "",
      license: "",
      lastUpdated: new Date().toISOString().split("T")[0],
      catalog_parent: regData.catalogParentName || "",
      catalog_child: regData.catalogChildName || "",
      capabilities: ["", "", ""],
      integration: ["", ""],
      category: [{ name: "", values: ["", ""] }],
      usecases: [
        { title: "", description: "" },
        { title: "", description: "" },
      ],
      roiAndValue: {
        businessOutcomes: {
          expectedBusinessOutcome: roiValue.expectedBusinessOutcome || "",
          problemBeingSolved: roiValue.problemBeingSolved || "",
        },
        currentBaseline: {
          monthlyManualCost: roiValue.monthlyManualCost || "",
          monthlyManualHours: roiValue.monthlyManualHours || "",
        },
        pricing: {
          pricingModel: roiValue.pricingModel || "",
          basePrice: roiValue.basePrice || "",
          pricePerRun: roiValue.pricePerRun || "",
          timeSavedPerRun: roiValue.timeSavedPerRun || "",
          estimatedRunsPerMonth: roiValue.estimatedRunsPerMonth || "",
          estimatedMonthlyPrice: roiValue.estimatedMonthlyPrice || "",
          benefits: { label: "", value: ["", ""] },
          costBreakdown: { compute: "", apiCalls: "", storage: "", support: "" },
        },
        roi: {
          roiImpactSummary: "",
          monthlyCostSaved: "",
          hoursSavedPerMonth: "",
          calculatedRoi: "",
          errorReduction: "",
          paybackPeriod: "",
          adoptionRate: "",
          satisfaction: "",
        },
      },
      validations: {
        audience: audience || [],
        complianceChecks: [
          { name: "NA", status: "NA", version: "NA", last_audit: "NA" },
        ],
      },
      catalogPolicies: {
        media: {
          coverImage: catalogPolicy.mediaCoverImages || "",
          galleryImages: catalogPolicy.mediaGalleryImages || [],
          demoVideo: catalogPolicy.mediaDemoVideo || "",
          architecturalDiagram: "",
        },
        documentation: {
          wiki: catalogPolicy.documentationWiki || "",
          userGuide: catalogPolicy.documentationUserGuide || "",
          apiDocumentation: catalogPolicy.documentationApiDocumentation || "",
        },
        metricsandAnalytics: {
          roiMetrics: catalogPolicy.metricsRoiMetrics || "",
          usageMetrics: catalogPolicy.metricsUsageMetrics || "",
          slaDefinitions: catalogPolicy.metricsSlaDefinitions || "",
          costModel: catalogPolicy.metricsCostModel || "",
        },
        metaData: {
          tagsAndkeywords: Array.isArray(catalogPolicy.metaTagsAndKeywords)
            ? catalogPolicy.metaTagsAndKeywords.join(", ")
            : catalogPolicy.metaTagsAndKeywords || "",
          ownerContact: catalogPolicy.metaOwnerContact || "",
          supportChannel: catalogPolicy.metaSupportChannel || "",
        },
      },
      performance_stats: [
        { label: "", value: "" },
        { label: "", value: "" },
        { label: "", value: "" },
      ],
      usage: { rating: "", total_runs: "" },
      source: { repoUrl: "", branch: "", commit: "", artifactPath: "" },
      dependencies: {
        agents: [{ name: "NA", version: "NA", provider: "NA" }],
        tools: [{ name: "NA", version: "NA" }],
        packages: { python: ["NA", "NA"] },
      },
      runtime: {
        runtime_name: "NA",
        language: "NA",
        python_version: "NA",
        main_module: "NA",
        port: 0,
        image: {
          ref: "NA",
          resources: { cpu: "NA", memory: "NA" },
          timeouts: { invoke_seconds: 0 },
          concurrency: { max_in_flight: 0 },
        },
        runtime_platforms: { supported: ["NA"], selected: "" },
      },
      input_output: {
        input: {
          methods: ["", ""],
          content_type: "",
          input_prompt: {
            chat_test: {
              endpoint: "",
              method: "",
              request_body: { message: "" },
            },
          },
          input_parameters: {
            required: [{ name: "", type: "", description: "" }],
            optional: [
              { name: "", type: "", description: "", pattern: "", default: "", schema: "", min: 0, max: 0 },
            ],
          },
        },
        output: {
          output_schema: {
            type: "",
            properties: {
              response: { type: "", description: "" },
              metadata: { type: "", description: "" },
            },
            required: [""],
          },
        },
      },
      packaging: {
        entrypoint: { type: "", route: "", health_route: "" },
        configuration: {
          parameters: [{ name: "", type: "", required: true, default: "", description: "" }],
        },
        secrets: { required: [{ name: "", description: "", value: "" }] },
      },
      deployment: {
        service_endpoint: {
          base_url: agentDetails.agentUrl || "",
          protocol: "",
          port: 0,
          timeout: { connect_seconds: 0, read_seconds: 0 },
          retry_policy: { max_attempts: 0, backoff_multiplier: 0, initial_delay_seconds: 0 },
        },
        invocation_endpoint: {
          type: selectedAgentType,
          route: agentDetails.agentCardUrl || "",
        },
        ...(selectedAgentType === "a2a" && { a2a_version: a2aVersion }),
        rate_limit: {
          requests_per_minute: Number(additionalInfo.rate_limit?.requests_per_minute) || 0,
          requests_per_hour: Number(additionalInfo.rate_limit?.requests_per_hour) || 0,
          requests_per_day: Number(additionalInfo.rate_limit?.requests_per_day) || 0,
          burst_limit: Number(additionalInfo.rate_limit?.burst_limit) || 0,
          throttle_on_exceed: additionalInfo.rate_limit?.throttle_on_exceed === "true",
        },
        error_handling: {
          retryable_status_codes: additionalInfo.error_handling?.retryable_status_codes || [429, 500, 503],
          non_retryable_status_codes: additionalInfo.error_handling?.non_retryable_status_codes || [400, 401, 403, 404],
          error_mapping: additionalInfo.error_handling?.error_mapping || {},
        },
        health: {
          readiness: {
            path: additionalInfo.readinessPath || "",
            method: additionalInfo.readinessMethod || "",
            initial_delay_seconds: Number(additionalInfo.readinessInitialDelaySeconds) || 0,
            timeout_seconds: Number(additionalInfo.readinessTimeoutSeconds) || 0,
            expected_status_code: Number(additionalInfo.readinessExpectedStatusCode) || 200,
          },
          liveness: {
            path: additionalInfo.livenessPath || "",
            method: additionalInfo.livenessMethod || "",
            period_seconds: Number(additionalInfo.livenessPeriodSeconds) || 0,
            timeout_seconds: Number(additionalInfo.livenessTimeoutSeconds) || 0,
            failure_threshold: Number(additionalInfo.livenessFailureThreshold) || 0,
          },
        },
        hasUI: {
          enabled: "",
          config: {
            authentication: {
              type: "NA", required: "NA", headerName: "NA", prefix: "NA", tokenEndpoint: "NA",
              alternativeSchemes: [
                { type: "NA", location: "NA", headerName: "NA" },
                { type: "NA", location: "NA", headerName: "NA", tokenEndpoint: "NA", grantType: "NA", scope: "NA" },
              ],
            },
          },
        },
      },
      environment: {
        provider: "NA",
        endpoint: "NA",
        api_key: "NA",
        model_deployment: "NA",
        api_version: "NA",
        configuration: { temperature: "NA", max_tokens: "NA" },
      },
      permissions: {
        network: {
          default_deny: additionalInfo.networkDefaultDenyNetwork || "",
          allow: additionalInfo.networkAllowNetwork || [],
        },
        data: {
          classification: additionalInfo.dataClassification || [],
          retention_days: Number(additionalInfo.networkDataRetentionDays) || 0,
          log_redaction: additionalInfo.logRedaction || [],
          encryption: {
            in_transit: additionalInfo.dataEncryptionInTransit === "true",
            at_rest: additionalInfo.dataEncryptionAtRest === "true",
          },
        },
      },
      observability: {
        logging: {
          level: additionalInfo.loggingLevel || "",
          framework: additionalInfo.loggingFramework || "",
        },
        metrics: { enabled: additionalInfo.loggingMetrics === "true" },
        tracing: { enabled: additionalInfo.loggingTracing === "true" },
      },
      monitoring: {
        metrics_endpoint: additionalInfo.monitoringMetricsEndpoint || "",
        logs_endpoint: additionalInfo.monitoringLogsEndpoint || "",
        tracing_enabled: additionalInfo.monitoringTracingEnabled === "true",
        alerting: {
          enabled: additionalInfo.monitoringAlerting === "true",
          thresholds: {
            error_rate: additionalInfo.alertingErrorRate || "",
            response_time: additionalInfo.alertingResponseTime || "",
            availability: additionalInfo.alertingAvailability || "",
          },
        },
      },
    };

    const manifestJson = JSON.stringify(updatedManifest, null, 2);
    let manifestFile;
    try {
      manifestFile = new File([manifestJson], "hostedagentmanifesttemplate.json", { type: "application/json" });
    } catch {
      toast({ title: "Validation failed", description: "Could not build manifest file.", variant: "destructive" });
      return;
    }

    setValidateLoading(true);
    try {
      const isA2a = selectedAgentType !== "mcp";
      const { data, error: gqlErr } = await (isA2a
        ? validateA2aAgent({ variables: { manifestFile } })
        : validateMCPAgent({ variables: { manifestFile } }));

      if (gqlErr) {
        toast({ title: "Validation failed", description: "Request failed.", variant: "destructive" });
        return;
      }

      const result = isA2a ? data?.validateA2AAgent : data?.validateMcpAgent;
      if (!result || typeof result !== "object") {
        toast({ title: "Validation failed", description: "No response from validation service.", variant: "destructive" });
        return;
      }

      const statusMessage = String(result.statusMessage || "").trim();
      if (Number(result.statusCode) === 200) {
        const blob = new Blob([manifestJson], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "hostedagentmanifesttemplate.json";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        toast({
          title: "Agent validated successfully",
          description: statusMessage || "You can submit to register the deployed agent.",
        });
        setValidatedManifestJson(manifestJson);
        setIsValidated(true);
      } else {
        let responseData = result.data;
        if (typeof responseData === "string") {
          try { responseData = JSON.parse(responseData); } catch { responseData = null; }
        }
        const errors = Array.isArray(responseData?.errors) ? responseData.errors.map(String).filter(Boolean) : [];
        toast({
          title: "Validation failed",
          description: errors.length > 0 ? errors.join("; ") : (statusMessage || "Validation did not succeed."),
          variant: "destructive",
        });
      }
    } catch {
      toast({ title: "Validation failed", description: "Something went wrong.", variant: "destructive" });
    } finally {
      setValidateLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (submitLoading) return;

    let agentAuth = {};
    try {
      const saved = sessionStorage.getItem(`agent-details-authentication-${selectedAgentType}`);
      if (saved) agentAuth = JSON.parse(saved);
    } catch {}

    let regData = {};
    try {
      const saved = sessionStorage.getItem("agent-beta-registration");
      if (saved) regData = JSON.parse(saved);
    } catch {}

    const agentDetails = agentAuth.agentDetails || {};
    const a2aVersion = agentAuth.a2aVersion || null;
    const catalogChildId = regData.catalogChildId != null ? Number(regData.catalogChildId) : null;

    const generateUUID = () => {
      if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        return crypto.randomUUID();
      }
      return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
      });
    };

    const contributionId = generateUUID();
    const assetId = generateUUID();

    const input = {
      agentType: "deployed",
      contributionId,
      assetId,
      name: String(agentDetails.agentName || "").trim() || "Untitled",
      description: String(agentDetails.description || "").trim(),
      audience: audienceUiSelectionToApi(audience),
      version: String(agentDetails.version || "1.0.0").trim(),
      capabilities: [],
      domainIds: null,
      departmentId: null,
      repoUrl: "",
      ecrUrl: "",
      branch: "",
      agentEndpoint: String(agentDetails.agentUrl || "").trim(),
      validationStatus: "in_review",
      isPublish: false,
      isActive: true,
      a2aCompliant: selectedAgentType === "a2a",
      mcpCompliant: selectedAgentType === "mcp",
      timeSavedPerExec: parseFloat(roiValue.timeSavedPerRun) || 0,
      costPerExec: parseFloat(roiValue.pricePerRun) || 0,
      estRoi: 0,
      estTimePerMonth: parseFloat(roiValue.estimatedRunsPerMonth) || 0,
      estNetValPerMonth: parseFloat(roiValue.estimatedMonthlyPrice) || 0,
      createdBy: String(agentDetails.contributorId || email || "").trim() || "unknown",
      runtime: null,
      deployed: false,
      hasUi: false,
      agentasmcp: selectedAgentType === "mcp",
      catalogId: null,
      catalogDataId: null,
      nodeId: Number.isFinite(catalogChildId) ? catalogChildId : null,
      a2aVersion: selectedAgentType === "a2a" ? (a2aVersion || null) : null,
      secondaryContributor: String(agentDetails.secondaryContributorId || "").trim() || null,
    };

    setSubmitLoading(true);
    try {
      const response = await runAddAgent({ variables: { input } });
      const graphErrors = response?.errors;
      if (Array.isArray(graphErrors) && graphErrors.length > 0) {
        toast({
          title: "Submit failed",
          description: graphErrors[0]?.message || "Unable to submit agent.",
          variant: "destructive",
        });
        return;
      }
      const payload = response?.data?.addAgent;
      if (!payload || typeof payload !== "object") {
        toast({ title: "Submit failed", description: "No response from server.", variant: "destructive" });
        return;
      }
      if (Number(payload.statusCode) === 200) {
        // Parse the numeric agentId returned by addAgent
        const parseAgentId = (p) => {
          const d = p?.data;
          if (d != null && typeof d === "object" && !Array.isArray(d)) {
            const raw = d.agentId ?? d.agent_id ?? d.id;
            if (raw != null && raw !== "") {
              const n = Number.parseInt(String(raw).trim(), 10);
              if (Number.isFinite(n)) return n;
            }
          }
          const text = `${typeof d === "string" ? d : ""} ${String(p?.statusMessage ?? "")}`.trim();
          const m = text.match(/Agent\s+created\s+with\s+ID\s+(\d+)/i);
          if (m) { const n = Number.parseInt(m[1], 10); if (Number.isFinite(n)) return n; }
          return null;
        };
        const parsedAgentId = parseAgentId(payload);
        if (parsedAgentId != null) {
          try {
            const storedAuth = JSON.parse(sessionStorage.getItem(`agent-details-authentication-${selectedAgentType}`) || "{}");
            const storedAuthId = storedAuth.agentAuthenticationId;
            let updateSucceeded = false;
            if (storedAuthId != null && Number.isFinite(Number(storedAuthId))) {
              const updateRes = await updateAgentAuthentication({
                variables: { agentAuthenticationId: storedAuthId, input: { agentId: parsedAgentId } },
              });
              const updateErrors = updateRes?.errors;
              if (Array.isArray(updateErrors) && updateErrors.length > 0) {
                toast({
                  title: "Agent created, but failed to update authentication",
                  description: "Registration will continue; you may need to link authentication separately.",
                });
              } else {
                const updatePayload = updateRes?.data?.updateAgentAuthentication;
                if (!updatePayload || Number(updatePayload.statusCode) !== 200) {
                  toast({
                    title: "Agent created, but failed to update authentication",
                    description: String(updatePayload?.statusMessage ?? "").trim() || "Registration will continue; you may need to link authentication separately.",
                  });
                } else {
                  updateSucceeded = true;
                }
              }
            }
            if (updateSucceeded && Number.isFinite(catalogChildId)) {
              // Fetch tenant id, then attach the agent entity to the catalog node
              let tenantId = "1";
              try {
                const tenantRes = await fetchTenantTree({ variables: { tenantCode: "marketplace", includeEntities: true } });
                const tenantData = tenantRes?.data?.getTenantTree;
                if (tenantData?.tenant?.id != null) tenantId = String(tenantData.tenant.id);
              } catch { /* use default tenantId */ }
              const agentName = String(agentDetails.agentName || "").trim();
              const createdBy = String(agentDetails.contributorId || email || "").trim() || "unknown";
              try {
                const attachRes = await attachEntity({
                  variables: {
                    input: {
                      tenantId,
                      ownerService: "Agent",
                      entityType: "Agent",
                      entityId: `agent_${parsedAgentId}`,
                      relationMetadata: `displayName: "${agentName}"`,
                      attachedBy: createdBy,
                    },
                    node_id: catalogChildId,
                  },
                });
                const attachPayload = attachRes?.data?.attachEntity;
                if (!attachPayload || Number(attachPayload.statusCode) !== 200) {
                  toast({
                    title: "Agent created, but failed to attach to catalog",
                    description: String(attachPayload?.statusMessage ?? "").trim() || "You may need to link the agent to the catalog separately.",
                  });
                }
              } catch { /* non-blocking */ }
            }
          } catch { /* non-blocking — agent was already created */ }
        }
        // Push manifest to object store; navigate to dashboard on success
        const manifestForStore = validatedManifestJson || JSON.stringify({ agentType: "deployed" });
        try {
          const osRes = await addDataProductManifestToObjectStore({
            variables: {
              assetType: "deployed",
              contributionId,
              dataProductId: parsedAgentId ?? 0,
              manifest: manifestForStore,
            },
          });
          const osErrors = osRes?.errors;
          if (Array.isArray(osErrors) && osErrors.length > 0) {
            toast({
              title: "Failed to push manifest to object store",
              description: osErrors[0]?.message || "Manifest could not be saved.",
              variant: "destructive",
            });
            return;
          }
          const osPayload = osRes?.data?.addDataProductManifestToObjectStore;
          if (!osPayload || Number(osPayload.statusCode) !== 200) {
            toast({
              title: "Failed to push manifest to object store",
              description: String(osPayload?.statusMessage ?? "").trim() || "Manifest could not be saved to object store.",
              variant: "destructive",
            });
            return;
          }
        } catch (osErr) {
          toast({
            title: "Failed to push manifest to object store",
            description: String(osErr?.message ?? "").trim() || "Something went wrong while saving the manifest.",
            variant: "destructive",
          });
          return;
        }
        toast({
          title: "Agent submitted successfully",
          description: payload.statusMessage || "Your agent has been submitted for review.",
        });
        navigate(`${contributeBasePath}/dashboard`);
      } else {
        toast({
          title: "Submit failed",
          description: payload.statusMessage || "Unable to submit agent.",
          variant: "destructive",
        });
      }
    } catch {
      toast({ title: "Submit failed", description: "Something went wrong.", variant: "destructive" });
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleBack = () => setSelectedSection(null);
  const handleRedirectSetup = () => setSelectedSection(null);

  if (selectedSection === "agent-type") {
  return (
    <AgentTypeSelection
  onBack={handleBack}
  onSelectAgent={(type) => {
    setSelectedAgentType(type);
    setShowAgentDetails(true);
    setSelectedSection("agent-details");
  }}
/>
    );
  }
  if (selectedSection === "agent-details") {
    return (
  <AgentDetailsAuthentication
  onBack={() => setSelectedSection("agent-type")}
  onRedirectSetup={handleRedirectSetup}
  manifestData={manifestData}
  agentType={selectedAgentType}
/>
    );
  }
  if (selectedSection === "roi") {
    return (
      <ROIValue
        roiValue={roiValue}
        setRoiValue={setRoiValue}
        onBack={() => setSelectedSection(null)}
      />
    );
  }
  if (selectedSection === "audience") {
    return (
      <AudienceInfo
        audience={audience}
        onAudienceChange={setAudience}
        onBack={() => setSelectedSection(null)}
      />
    );
  }
  if (selectedSection === "catalog") {
    return (
      <CatalogPolicyData
        catalogPolicy={catalogPolicy}
        setCatalogPolicy={setCatalogPolicy}
        onBack={() => setSelectedSection(null)}
      />
    );
  }
  if (selectedSection === "additional") {
    return (
      <AdditionalInfoSection
        additionalInfo={additionalInfo}
        setAdditionalInfo={setAdditionalInfo}
        onBack={() => setSelectedSection(null)}
      />
    );
  }
  return (
    <div className="min-h-screen px-8 py-6">
      <div className="mb-6 border-b border-[#E5E7EB] pb-4">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-[#70757F]">
            Register and Activate
          </span>
          <ChevronRight className="h-4 w-4 text-[#B7BDC6]" />
          <span className="font-medium text-[#23867F]">
            Deployed Agent
          </span>
        </div>
      </div>
      {/* Title and Progress */}
      <div className="mb-6">
        <h1 className="text-[32px] font-semibold text-[#1F2937]">
          Deployed Agent
        </h1>
        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <span className="text-sm font-medium text-[#4B5563]">
              Provide the required details to publish your agent
            </span>
            <Info className="h-4 w-4 text-[#9CA3AF]" />
          </div>
          <div className="flex items-center gap-5">
            <div className="flex items-center gap-1 cursor-pointer">
              <Info className="h-4 w-4 text-[#23867F]" />
              <span className="text-sm font-medium text-[#23867F]">
                View prerequisite guidelines
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-2 w-24 rounded-full bg-[#E5E7EB]">
                <div className="h-2 w-[10%] rounded-full bg-[#23867F]" />
              </div>
              <span className="text-sm font-semibold text-[#374151]">
                0%
              </span>
              <span className="text-xs font-medium text-[#D97706]">
                Min. to publish: 80%
              </span>
            </div>
          </div>
        </div>
      </div>
      {/* Manifest Banner */}
      <div className="mb-4 rounded-lg border border-[#D7EEF1] bg-[#F5FBFD] p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-md border bg-white p-2">
              <FileText className="h-4 w-4 text-[#6B7280]" />
            </div>
            <div className="text-sm">
              <span className="font-medium text-[#374151]">
                Pre-fill information through manifest template.
              </span>
              <span className="text-[#6B7280]">
                {" "}
                Upload a completed manifest to populate all the data
              </span>
            </div>
          </div>
          <Button
            variant="outline"
            className="border-[#8CC8C2] text-[#23867F]"
            onClick={() => setIsManifestSidebarOpen(true)}
          >
            Use Manifest template
          </Button>
        </div>
      </div>
      {/* Section List */}
      <div className="overflow-hidden rounded-lg border border-[#E5E7EB]">
        {sections.map((item, index) => {
          const Icon = item.icon;
          return (
            <div
              key={item.key}
              className={`px-5 ${
                index !== sections.length - 1
                  ? "border-b border-[#E5E7EB]"
                  : ""
              }`}
            >
              <div className="flex items-center justify-between py-5">
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#DDF6F3]">
                  <Icon className="h-5 w-5 text-[#23867F]" />
                </div>
                <div>
                  <h3 className="font-medium text-[#1F2937]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#70757F]">
                    {item.description}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-6">
                {index === 0 && (
                  <span className="text-sm text-[#70757F]">
                    Begin registration here
                  </span>
                )}
                <span className="rounded border border-[#D1D5DB] bg-[#F9FAFB] px-2 py-1 text-xs text-[#6B7280]">
                  • Not started
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-[#8CC8C2] text-[#23867F]"
                  onClick={() => {
                    if (item.key === "agent-details") {
                      setSelectedSection("agent-type");
                    } else {
                      setSelectedSection(item.key);
                    }
                  }}
                >
                  Add Details
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              </div>
              </div>
              {validationErrors[item.key] && (
                <div className="pb-3 flex items-center gap-1.5 text-xs font-medium text-red-600">
                  <Info className="h-3.5 w-3.5 shrink-0" />
                  <span>{validationErrors[item.key]}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {/* Bottom Actions */}
      <div className="mt-24 flex justify-end gap-4">
        <Button
          variant="outline"
          onClick={() => navigate(-1)}
          className="border-[#8CC8C2]"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <Button
          className="bg-[#2F8C83] text-white hover:bg-[#26766F]"
          onClick={!isValidated ? handleValidate : handleSubmit}
          disabled={validateLoading || submitLoading}
        >
          {isValidated ? (submitLoading ? "Submitting..." : "Submit for review") : validateLoading ? "Validating..." : "Validate"}
        </Button>
      </div>
      <ManifestSidebar
        open={isManifestSidebarOpen}
        onOpenChange={setIsManifestSidebarOpen}
        onManifestLoaded={setManifestData}
        onBack={() => {
          setIsManifestSidebarOpen(false);
        }}
      />
    </div>
  );
}