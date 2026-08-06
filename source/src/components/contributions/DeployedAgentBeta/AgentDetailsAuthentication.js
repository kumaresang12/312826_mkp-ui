import { useEffect, useState } from "react";
import { useMutation } from "@apollo/client/react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Info,
  Check,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSelector } from "react-redux";
import { useToast } from "@/hooks/use-toast";
import { PACKAGED_AGENT_CREATE_AGENT_AUTHENTICATION } from "@/helpers/GraphQL/Mutations";
import { buildAgentBetaAuthInput } from "./DeployedAgentBetaAuthHelper";
 
const defaultAgentDetails = {
  agentName: "",
  version: "1.0.0",
  description: "",
  contributorId: "",
  secondaryContributorId: "",
  agentUrl: "",
  agentCardUrl: "",
};

const defaultAuthDetails = {
  apiKey: "",
  apiKeyEnvKey: "",
  bearerEnvKey: "",
  jwtEnvKey: "",

  userTokenClientId: "",
  userTokenClientSecret: "",
  userTokenClientScope: "",
  userTokenAuthorizationEndpoint: "",
  userTokenIssuerUrl: "",
  userTokenTokenUrl: "",
  userTokenIntrospectionUrl: "",

  serviceClientId: "",
  serviceClientSecret: "",
  serviceClientScope: "",
  serviceTokenUrl: "",

  bothClientId: "",
  bothClientSecret: "",
  bothClientScope: "",
  bothAuthorizationEndpoint: "",
  bothIssuerUrl: "",
  bothTokenUrl: "",
  bothIntrospectionUrl: "",
};

export default function AgentDetailsAuthentication({
  onBack,
  onRedirectSetup,
  manifestData,
  agentType = "a2a",
}) {
  const STORAGE_KEY = `agent-details-authentication-${agentType}`;
  const email = useSelector((state) => state.UserReducer.email);
  const { toast } = useToast();
  const [createAgentAuthentication, { loading: saveAuthLoading }] = useMutation(
    PACKAGED_AGENT_CREATE_AGENT_AUTHENTICATION
  );
  const [currentStep, setCurrentStep] = useState(1);

  const [authType, setAuthType] = useState("apiKey");
  const [oauthOption, setOauthOption] = useState("serviceAccount");
  const [a2aVersion, setA2AVersion] = useState("");
  const [isClientDeployable, setIsClientDeployable] = useState("");
  const [errors, setErrors] = useState({});
  const [authErrors, setAuthErrors] = useState({});

  const [customHeaders, setCustomHeaders] = useState([{ key: "", value: "" }]);

  const [agentDetails, setAgentDetails] = useState(defaultAgentDetails);

  const [authDetails, setAuthDetails] = useState(defaultAuthDetails);

  const [activeManifestKey, setActiveManifestKey] = useState("");
  const [isHydrated, setIsHydrated] = useState(false);

  const buildManifestKey = (data) => {
    if (!data) return "no-manifest";

    return JSON.stringify({
      agentName: data.agentName || "",
      version: data.version || "",
      description: data.description || "",
      contributorId: data.contributorId || "",
      secondaryContributorId: data.secondaryContributorId || "",
      agentUrl: data.deployment?.url || data.agentUrl || "",
      agentCardUrl:
        data.deployment?.a2a_agent_card_url ||
        data.agentCardUrl ||
        data.mcpEndpointUrl ||
        "",
      a2aVersion: data.deployment?.a2a_version || "",
      isClientDeployable: data.isClientDeployable || "",
    });
  };

  const getSavedState = () => {
    try {
      if (typeof window === "undefined") return null;

      const saved = sessionStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  };

  const countChars = (str) => str.length;

  const validateField = (field, value) => {
    switch (field) {
      case "agentName":
        return value.trim() ? "" : "Agent Name is required.";

      case "version":
        if (!value.trim()) return "Version is required.";
        return /^\d+\.\d+\.\d+$/.test(value.trim())
          ? ""
          : "Version must be in the format x.x.x (e.g. 1.0.0).";

      case "description": {
        if (!value.trim()) return "Description is required.";
        const chars = countChars(value);
        if (chars < 300)
          return `Description must be at least 300 characters (currently ${chars}).`;
       
        return "";
      }

      case "a2aVersion":
        return agentType === "a2a" && !value ? "A2A Version is required." : "";

      case "isClientDeployable":
        return value ? "" : "Please select whether the agent is client deployable.";

      case "contributorId":
        return value.trim() ? "" : "Contributor ID is required.";

      case "secondaryContributorId": {
        if (!value.trim()) return "Secondary Contributor ID is required.";
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
          ? ""
          : "Please enter a valid email address.";
      }

      case "agentUrl":
        return value.trim() ? "" : "Agent URL is required.";

      case "agentCardUrl":
        return value.trim()
          ? ""
          : `${agentType === "mcp" ? "MCP Endpoint URL" : "Agent Card URL"} is required.`;

      default:
        return "";
    }
  };

  const validateAuthStep = () => {
    const e = {};
    if (!authType) {
      e._authType = "Please select at least one authentication method.";
    } else if (authType === "apiKey") {
      if (!authDetails.apiKey.trim()) e.apiKey = "API Key is required.";
    } else if (authType === "bearer") {
      if (!authDetails.bearerEnvKey.trim()) e.bearerEnvKey = "Bearer Key is required.";
    } else if (authType === "jwt") {
      if (!authDetails.jwtEnvKey.trim()) e.jwtEnvKey = "JWT Key is required.";
    } else if (authType === "oauth") {
      if (oauthOption === "userToken") {
        if (!authDetails.userTokenClientId.trim()) e.userTokenClientId = "Client ID is required.";
        if (!authDetails.userTokenClientSecret.trim()) e.userTokenClientSecret = "Client Secret is required.";
        if (!authDetails.userTokenClientScope.trim()) e.userTokenClientScope = "Client Scope is required.";
        if (!authDetails.userTokenTokenUrl.trim()) e.userTokenTokenUrl = "Token URL is required.";
      } else if (oauthOption === "serviceAccount") {
        if (!authDetails.serviceClientId.trim()) e.serviceClientId = "Client ID is required.";
        if (!authDetails.serviceClientSecret.trim()) e.serviceClientSecret = "Client Secret is required.";
        if (!authDetails.serviceClientScope.trim()) e.serviceClientScope = "Client Scope is required.";
        if (!authDetails.serviceTokenUrl.trim()) e.serviceTokenUrl = "Token URL is required.";
      } else if (oauthOption === "both") {
        if (!authDetails.bothClientId.trim()) e.bothClientId = "Client ID is required.";
        if (!authDetails.bothClientSecret.trim()) e.bothClientSecret = "Client Secret is required.";
        if (!authDetails.bothClientScope.trim()) e.bothClientScope = "Client Scope is required.";
        if (!authDetails.bothTokenUrl.trim()) e.bothTokenUrl = "Token URL is required.";
      }
    }
    setAuthErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleRedirectSetup = async () => {
    if (!validateAuthStep()) return;

    const input = buildAgentBetaAuthInput({
      agentDetails,
      authType,
      oauthOption,
      authDetails,
      agentType,
      customHeaders,
    });

    try {
      const { data, errors: gqlErrors } = await createAgentAuthentication({ variables: { input } });
      if (gqlErrors?.length) {
        toast({ title: "Failed to save the authentication details", variant: "destructive" });
        return;
      }
      const payload = data?.createAgentAuthentication;
      if (String(payload?.statusCode) === "200") {
        // Persist the agentAuthenticationId so the parent submit flow can link auth to the agent
        try {
          const d = payload?.data;
          let authId = null;
          if (d != null && typeof d === "object" && !Array.isArray(d)) {
            const raw = d.agentAuthenticationId ?? d.agent_authentication_id ?? d.authenticationId ?? d.id;
            if (raw != null && raw !== "") authId = Number.parseInt(String(raw).trim(), 10) || null;
          }
          if (authId == null) {
            const sm = String(payload?.statusMessage ?? "");
            const m = sm.match(/agent\s+authentication\s+created\s+with\s+id\s+(\d+)/i) || sm.match(/\bid\b[^0-9]*(\d+)/i);
            if (m) authId = Number.parseInt(m[1], 10) || null;
          }
          if (authId != null && Number.isFinite(authId)) {
            const existing = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "{}");
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...existing, agentAuthenticationId: authId }));
          }
        } catch { /* non-blocking */ }
        toast({ title: "Authentication details saved successfully" });
        onRedirectSetup?.();
      } else {
        toast({
          title: "Failed to save the authentication details",
          description: payload?.statusMessage || undefined,
          variant: "destructive",
        });
      }
    } catch {
      toast({ title: "Failed to save the authentication details", variant: "destructive" });
    }
  };

  const handleNextStep = () => {
    const newErrors = {
      agentName: validateField("agentName", agentDetails.agentName),
      version: validateField("version", agentDetails.version),
      description: validateField("description", agentDetails.description),
      ...(agentType === "a2a" && {
        a2aVersion: validateField("a2aVersion", a2aVersion),
      }),
      isClientDeployable: validateField(
        "isClientDeployable",
        isClientDeployable
      ),
      contributorId: validateField("contributorId", agentDetails.contributorId || email || ""),
      secondaryContributorId: validateField(
        "secondaryContributorId",
        agentDetails.secondaryContributorId
      ),
      agentUrl: validateField("agentUrl", agentDetails.agentUrl),
      ...(agentType !== "mcp" && {
        agentCardUrl: validateField("agentCardUrl", agentDetails.agentCardUrl),
      }),
    };

    setErrors(newErrors);

    if (Object.values(newErrors).some(Boolean)) return;

    setCurrentStep(2);
  };

  const hasErrors = [
    validateField("agentName", agentDetails.agentName),
    validateField("version", agentDetails.version),
    validateField("description", agentDetails.description),
    ...(agentType === "a2a" ? [validateField("a2aVersion", a2aVersion)] : []),
    validateField("isClientDeployable", isClientDeployable),
    validateField("contributorId", agentDetails.contributorId || email || ""),
    validateField("secondaryContributorId", agentDetails.secondaryContributorId),
    validateField("agentUrl", agentDetails.agentUrl),
    ...(agentType !== "mcp" ? [validateField("agentCardUrl", agentDetails.agentCardUrl)] : []),
  ].some(Boolean);

  const selectedAgentTitle =
    agentType === "mcp" ? "MCP Wrapped Agent" : "A2A Agent";

  const endpointLabel =
    agentType === "mcp" ? "MCP Endpoint URL *" : "Agent Card URL *";

  const endpointPlaceholder =
    agentType === "mcp"
      ? "e.g. https://mcp.team-x.com/mcp"
      : "e.g. https://agent.team-x.com/card";

  const endpointHelpText =
    agentType === "mcp"
      ? "Endpoint URL of the MCP server."
      : "URL of the agent card.";

  useEffect(() => {
    const manifestKey = buildManifestKey(manifestData);
    const savedState = getSavedState();

    setActiveManifestKey(manifestKey);

    if (savedState?.manifestKey === manifestKey) {
      setCurrentStep(savedState.currentStep || 1);
      setAuthType(savedState.authType || "apiKey");
      setOauthOption(savedState.oauthOption || "userToken");
      setA2AVersion(savedState.a2aVersion || "");
      setIsClientDeployable(savedState.isClientDeployable || "");
      setCustomHeaders(savedState.customHeaders || [{ key: "", value: "" }]);
      setAgentDetails(savedState.agentDetails || defaultAgentDetails);
      setAuthDetails(savedState.authDetails || defaultAuthDetails);
      setErrors({});
      setIsHydrated(true);
      return;
    }

    if (manifestData) {
      setAgentDetails({
        agentName: manifestData.agentName || "",
        version: manifestData.version || "1.0.0",
        description: manifestData.description || "",
        contributorId: manifestData.contributorId || "",
        secondaryContributorId: manifestData.secondaryContributorId || "",
        agentUrl: manifestData.deployment?.url || manifestData.agentUrl || "",
        agentCardUrl:
          manifestData.deployment?.a2a_agent_card_url ||
          manifestData.agentCardUrl ||
          manifestData.mcpEndpointUrl ||
          "",
      });

      if (manifestData.deployment?.a2a_version) {
        setA2AVersion(manifestData.deployment.a2a_version);
      } else {
        setA2AVersion("");
      }

      if (manifestData.isClientDeployable) {
        setIsClientDeployable(manifestData.isClientDeployable);
      } else {
        setIsClientDeployable("");
      }
    }

    setAuthType("apiKey");
    setOauthOption("userToken");
    setCustomHeaders([{ key: "", value: "" }]);
    setAuthDetails(defaultAuthDetails);
    setErrors({});
    setIsHydrated(true);
  }, [manifestData, agentType]);

  useEffect(() => {
    if (!isHydrated) return;

    try {
      const stateToSave = {
        manifestKey: activeManifestKey,
        currentStep,
        authType,
        oauthOption,
        a2aVersion,
        isClientDeployable,
        customHeaders,
        agentDetails,
        authDetails,
      };

      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    } catch {
      // Do not block the existing flow if sessionStorage fails.
    }
  }, [
    isHydrated,
    activeManifestKey,
    currentStep,
    authType,
    oauthOption,
    a2aVersion,
    isClientDeployable,
    customHeaders,
    agentDetails,
    authDetails,
    STORAGE_KEY,
  ]);

  const updateAgentDetails = (field, value) => {
    setAgentDetails((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: validateField(field, value) }));
  };

  const updateAuthDetails = (field, value) => {
    setAuthDetails((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const updateCustomHeader = (index, field, value) => {
    setCustomHeaders((prev) =>
      prev.map((header, headerIndex) =>
        headerIndex === index ? { ...header, [field]: value } : header
      )
    );
  };

  const addCustomHeader = () => {
    setCustomHeaders((prev) => [...prev, { key: "", value: "" }]);
  };

  const removeCustomHeader = (index) => {
    setCustomHeaders((prev) =>
      prev.filter((_, headerIndex) => headerIndex !== index)
    );
  };

  const renderCustomHeaders = () => {
    return (
      <div className="mt-6">
        <label className="mb-3 block text-sm font-medium">
          Custom Headers
        </label>

        {customHeaders.map((header, index) => (
          <div key={index} className="mb-3 flex w-full items-center gap-4">
            <Input
              placeholder="Key"
              value={header.key}
              onChange={(e) =>
                updateCustomHeader(index, "key", e.target.value)
              }
              className="w-[220px] shrink-0"
            />

            <Input
              placeholder="Value"
              value={header.value}
              onChange={(e) =>
                updateCustomHeader(index, "value", e.target.value)
              }
              className="min-w-0 flex-1"
            />

            {index > 0 && (
              <Button
                type="button"
                variant="ghost"
                className="
                  shrink-0
                  whitespace-nowrap
                  px-0
                  text-red-500
                  hover:bg-transparent
                  hover:text-red-600
                  hover:underline
                "
                onClick={() => removeCustomHeader(index)}
              >
                Remove
              </Button>
            )}
          </div>
        ))}

        <Button
          type="button"
          variant="ghost"
          className="
            mt-2
            px-0
            font-semibold
            text-[#23867F]
            hover:bg-transparent
            hover:text-[#23867F]
            hover:underline
          "
          onClick={addCustomHeader}
        >
          + Add Row
        </Button>
      </div>
    );
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div className="mb-6 border-b pb-4">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-[#70757F]">Register and Activate</span>

          <ChevronRight className="h-4 w-4 text-[#B7BDC6]" />

          <button
            type="button"
            className="
              cursor-pointer
              text-[#70757F]
              hover:text-[#23867F]
              hover:underline
            "
            onClick={
              onBack
            }
          >
            Deployed Agent
          </button>

          <ChevronRight className="h-4 w-4 text-[#B7BDC6]" />

          <span className="font-medium text-[#23867F]">
            Agent Details & Authentication
          </span>
        </div>
      </div>

      <div className="grid grid-cols-[240px_1fr] gap-8">
        <div>
          <h2 className="text-[18px] font-semibold text-[#1F2937]">
            Agent Details & Authentication
          </h2>

          <p className="mt-2 text-sm text-[#6B7280]">
            Configure primary endpoints, credentials and authentication types.
          </p>

          <div className="mt-4 flex items-center gap-1">
            <Info className="h-4 w-4 text-[#23867F]" />

            <span className="text-sm font-medium text-[#23867F]">
              Authentication Guidelines
            </span>
          </div>
        </div>

        <div>
          {currentStep === 1 && (
            <>
              <h3 className="mb-4 text-[18px] font-semibold text-[#111827]">
                {selectedAgentTitle}
              </h3>

              <Card className="rounded-xl border border-[#E5E7EB] shadow-none">
                <CardContent className="space-y-6 p-6">
                  <div className="mb-8 flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-[18px] font-semibold text-[#111827]">
                          Add Agent Details
                        </h3>

                        <Info
                          className="h-4 w-4 text-[#9CA3AF]"
                          strokeWidth={2}
                        />
                      </div>

                      <p className="mt-1 text-sm text-[#6B7280]">
                        Provide basic agent details and the base url
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-[#374151]">
                        Step 1 of 3
                      </span>

                      <div className="flex items-center gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded-full border border-[#2F8C83]">
                          <div className="h-3 w-3 rounded-full bg-[#2F8C83]" />
                        </div>

                        <div className="flex h-6 w-6 items-center justify-center rounded-full border border-[#D1D5DB]">
                          <div className="h-2.5 w-2.5 rounded-full bg-[#D1D5DB]" />
                        </div>

                        <div className="flex h-6 w-6 items-center justify-center rounded-full border border-[#D1D5DB]">
                          <div className="h-2.5 w-2.5 rounded-full bg-[#D1D5DB]" />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg border border-orange-200 bg-orange-50 p-5">
                    <p className="font-medium text-orange-700">
                      Action required before filling this form
                    </p>

                    <p className="mt-2 text-sm text-muted-foreground">
                      Register the following redirect URI in your auth server
                      before submitting. The OAuth flow will fail if this URI is
                      not whitelisted.
                    </p>

                    <div className="mt-4 flex items-center justify-between rounded-lg bg-slate-950 px-4 py-3">
                     <code className="text-sm text-emerald-400">
                      {`${window.location.origin}/*`}
                    </code>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        navigator.clipboard.writeText(
                          `${window.location.origin}/*`
                        )
                      }
                    >
                      Copy Code
                    </Button>

                    </div>

                    <p className="mt-3 text-xs text-muted-foreground">
                      In Keycloak Client → Valid Redirect URIs | Azure App
                      Registration → Authentication → Redirect URIs | GitHub
                      OAuth App → Callback URL | Okta → Application → Sign in
                      redirect URIs
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Agent Name *
                      </label>

                      <Input
                        value={agentDetails.agentName}
                        onChange={(e) =>
                          updateAgentDetails("agentName", e.target.value)
                        }
                        placeholder="e.g Customer Insights Analyzer"
                      />

                      {errors.agentName && (
                        <p className="mt-1 text-xs font-medium text-red-600">
                          {errors.agentName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Version *
                      </label>

                      <Input
                        value={agentDetails.version}
                        onChange={(e) => {
                          const filtered = e.target.value.replace(
                            /[^0-9.]/g,
                            ""
                          );
                          updateAgentDetails("version", filtered);
                        }}
                        placeholder="e.g 1.0.0"
                      />

                      {errors.version && (
                        <p className="mt-1 text-xs font-medium text-red-600">
                          {errors.version}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Description *
                    </label>

                    <Textarea
                      rows={4}
                      value={agentDetails.description}
                      onChange={(e) =>
                        updateAgentDetails("description", e.target.value)
                      }
                      placeholder="Describe what your agent does..."
                    />

                   

                    {errors.description && (
                      <p className="mt-1 text-xs font-medium text-red-600">
                        {errors.description}
                      </p>
                    )}
                  </div>

                  {agentType === "a2a" && (
                    <div className="space-y-2">
                      <label className="mb-2 block text-sm font-medium">
                        A2A Version *
                      </label>

                      <Select
                        value={a2aVersion}
                        onValueChange={(value) => {
                          setA2AVersion(value);
                          setErrors((prev) => ({
                            ...prev,
                            a2aVersion: validateField("a2aVersion", value),
                          }));
                        }}
                      >
                        <SelectTrigger className="w-full bg-background">
                          <SelectValue placeholder="Select A2A Version" />
                        </SelectTrigger>

                        <SelectContent className="bg-card">
                          <SelectItem value="v0.3">v0.3</SelectItem>
                          <SelectItem value="v1.0">v1.0</SelectItem>
                        </SelectContent>
                      </Select>

                      {errors.a2aVersion && (
                        <p className="mt-1 text-xs font-medium text-red-600">
                          {errors.a2aVersion}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="space-y-2">
                    <label className="mb-2 block text-sm font-medium">
                      Is it Client Deployable? *
                    </label>

                    <Select
                      value={isClientDeployable}
                      onValueChange={(value) => {
                        setIsClientDeployable(value);
                        setErrors((prev) => ({
                          ...prev,
                          isClientDeployable: validateField(
                            "isClientDeployable",
                            value
                          ),
                        }));
                      }}
                    >
                      <SelectTrigger className="w-full bg-background">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>

                      <SelectContent className="bg-card">
                        <SelectItem value="yes">Yes</SelectItem>
                        <SelectItem value="no">No</SelectItem>
                      </SelectContent>
                    </Select>

                    {errors.isClientDeployable && (
                      <p className="mt-1 text-xs font-medium text-red-600">
                        {errors.isClientDeployable}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Contributor ID *
                      </label>

                      <Input
                        value={email||""}
                        onChange={(e) =>
                          updateAgentDetails("contributorId", e.target.value)
                        }
                        placeholder="teamx-org@gmail.com"
                      />

                      {errors.contributorId && (
                        <p className="mt-1 text-xs font-medium text-red-600">
                          {errors.contributorId}
                        </p>
                      )}

                      <p className="mt-1 text-xs text-muted-foreground">
                        Receives token expiry warnings and incident alerts.
                      </p>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Secondary Contributor ID *
                      </label>

                      <Input
                        value={agentDetails.secondaryContributorId}
                        onChange={(e) =>
                          updateAgentDetails(
                            "secondaryContributorId",
                            e.target.value
                          )
                        }
                        placeholder="teamx-org@gmail.com"
                      />

                      {errors.secondaryContributorId && (
                        <p className="mt-1 text-xs font-medium text-red-600">
                          {errors.secondaryContributorId}
                        </p>
                      )}

                      <p className="mt-1 text-xs text-muted-foreground">
                        Receives token expiry warnings and incident alerts.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Agent URL *
                    </label>

                    <Input
                      value={agentDetails.agentUrl}
                      onChange={(e) =>
                        updateAgentDetails("agentUrl", e.target.value)
                      }
                      placeholder="https://agent.team-x.com"
                    />

                    {errors.agentUrl && (
                      <p className="mt-1 text-xs font-medium text-red-600">
                        {errors.agentUrl}
                      </p>
                    )}

                    <p className="mt-1 text-xs text-muted-foreground">
                      Base URL of the agent. The task endpoint path is appended
                      to this.
                    </p>
                  </div>

                  {agentType !== "mcp" && (
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      {endpointLabel}
                    </label>

                    <Input
                      value={agentDetails.agentCardUrl}
                      onChange={(e) =>
                        updateAgentDetails("agentCardUrl", e.target.value)
                      }
                      placeholder={endpointPlaceholder}
                    />

                    {errors.agentCardUrl && (
                      <p className="mt-1 text-xs font-medium text-red-600">
                        {errors.agentCardUrl}
                      </p>
                    )}

                    <p className="mt-1 text-xs text-muted-foreground">
                      {endpointHelpText}
                    </p>
                  </div>
                  )}
                </CardContent>
              </Card>

              <div className="mt-6 flex justify-end gap-3 border-t pt-5">
                <Button
                  variant="outline"
                  className="
                    border-[#D1D5DB]
                    bg-white
                    text-[#374151]
                    hover:bg-[#2F8C83]
                    hover:text-white
                    hover:border-[#2F8C83]
                  "
                  onClick={onBack}
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back
                </Button>

                <Button
                  variant="outline"
                  className="
                    border-[#8CC8C2]
                    bg-white
                    text-[#374151]
                    hover:bg-[#2F8C83]
                    hover:text-white
                    hover:border-[#2F8C83]
                    disabled:opacity-50
                    disabled:cursor-not-allowed
                  "
                  onClick={handleNextStep}
                >
                  Configure Authentication
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </>
          )}

          {currentStep === 2 && (
            <>
              <h3 className="mb-4 text-[18px] font-semibold text-[#111827]">
                {selectedAgentTitle}
              </h3>

              <Card className="rounded-xl border border-[#E5E7EB] shadow-none">
                <CardContent className="p-6">
                  <div className="mb-6 flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-[18px] font-semibold text-[#111827]">
                          Configure Authentication
                        </h3>

                        <Info className="h-4 w-4 text-[#9CA3AF]" />
                      </div>

                      <p className="text-sm text-[#6B7280]">
                        Tell the platform how to authenticate when calling Code
                        Compliance 3.
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium">Step 2 of 3</span>

                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2F8C83] text-[12px] font-bold text-white">
                        <Check
                          className="h-3.5 w-3.5 text-white"
                          strokeWidth={3}
                        />
                      </div>

                      <div className="flex h-6 w-6 items-center justify-center rounded-full border border-[#2F8C83]">
                        <div className="h-3 w-3 rounded-full bg-[#2F8C83]" />
                      </div>

                      <div className="flex h-6 w-6 items-center justify-center rounded-full border border-[#D1D5DB]">
                        <div className="h-2.5 w-2.5 rounded-full bg-[#D1D5DB]" />
                      </div>
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white">
                    <div className="border-b">
                      <label className="flex cursor-pointer items-start gap-3 p-5">
                        <input
                          type="radio"
                          name="authType"
                          checked={authType === "apiKey"}
                          onChange={() => setAuthType("apiKey")}
                          className="mt-1 h-4 w-4 cursor-pointer accent-[#2F8C83]"
                        />

                        <div>
                          <p className="font-semibold text-[#303030]">
                            API key
                          </p>

                          <p className="mt-1 text-xs text-[#7A7A7A]">
                            Mark the gateway as Failed and halt journey
                            execution.
                          </p>
                        </div>
                      </label>

                      {authType === "apiKey" && (
                        <div className="px-5 pb-5">
                          <div className="rounded-xl bg-white p-5">
                            <div>
                              <label className="mb-2 block text-sm font-medium">
                                API Key *
                              </label>

                              <Input
                                value={authDetails.apiKey}
                                onChange={(e) =>
                                  updateAuthDetails("apiKey", e.target.value)
                                }
                                placeholder="X-API-Key"
                              />
                              {authErrors.apiKey && (
                                <p className="mt-1 text-xs font-medium text-red-600">{authErrors.apiKey}</p>
                              )}
                            </div>

                            {/*<div className="mt-6 grid grid-cols-2 gap-4">
                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  Header
                                </label>

                                <Input value="Authorization" readOnly />
                              </div>

                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  Env Key *
                                </label>

                                <Input
                                  value={authDetails.apiKeyEnvKey}
                                  onChange={(e) =>
                                    updateAuthDetails(
                                      "apiKeyEnvKey",
                                      e.target.value
                                    )
                                  }
                                  placeholder="Enter Env Key"
                                />
                              </div>
                            </div>*/}

                            {renderCustomHeaders()}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="border-b">
                      <label className="flex cursor-pointer items-start gap-3 p-5">
                        <input
                          type="radio"
                          name="authType"
                          checked={authType === "bearer"}
                          onChange={() => setAuthType("bearer")}
                          className="mt-1 h-4 w-4 accent-[#2F8C83]"
                        />

                        <div>
                          <p className="font-semibold text-[#303030]">
                            Bearer
                          </p>

                          <p className="mt-1 text-xs text-[#7A7A7A]">
                            Mark the gateway as Failed and halt journey
                            execution.
                          </p>
                        </div>
                      </label>

                      {authType === "bearer" && (
                        <div className="px-5 pb-5">
                          <div className="rounded-xl bg-white p-5">
                            <div className="grid grid-cols-3 gap-4">
                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  Header
                                </label>

                                <Input value="Authorization" readOnly />
                              </div>

                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  Prefix
                                </label>

                                <Input value="Bearer" readOnly />
                              </div>

                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  Bearer Token *
                                </label>

                                <Input
                                  value={authDetails.bearerEnvKey}
                                  onChange={(e) =>
                                    updateAuthDetails(
                                      "bearerEnvKey",
                                      e.target.value
                                    )
                                  }
                                  placeholder="Enter Key"
                                />
                                {authErrors.bearerEnvKey && (
                                  <p className="mt-1 text-xs font-medium text-red-600">{authErrors.bearerEnvKey}</p>
                                )}
                              </div>
                            </div>

                            {renderCustomHeaders()}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="border-b">
                      <label className="flex cursor-pointer items-start gap-3 p-5">
                        <input
                          type="radio"
                          name="authType"
                          checked={authType === "jwt"}
                          onChange={() => setAuthType("jwt")}
                          className="mt-1 h-4 w-4 cursor-pointer accent-[#2F8C83]"
                        />

                        <div>
                          <p className="font-semibold text-[#303030]">JWT</p>

                          <p className="mt-1 text-xs text-[#7A7A7A]">
                            Mark the gateway as Failed and halt journey
                            execution.
                          </p>
                        </div>
                      </label>

                      {authType === "jwt" && (
                        <div className="px-5 pb-5">
                          <div className="rounded-xl bg-white p-5">
                            <div className="grid grid-cols-3 gap-4">
                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  Header
                                </label>

                                <Input value="Authorization" readOnly />
                              </div>

                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  Prefix
                                </label>

                                <Input value="Bearer" readOnly />
                              </div>

                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  JWT Token *
                                </label>

                                <Input
                                  value={authDetails.jwtEnvKey}
                                  onChange={(e) =>
                                    updateAuthDetails(
                                      "jwtEnvKey",
                                      e.target.value
                                    )
                                  }
                                  placeholder="Enter Key"
                                />
                                {authErrors.jwtEnvKey && (
                                  <p className="mt-1 text-xs font-medium text-red-600">{authErrors.jwtEnvKey}</p>
                                )}
                              </div>
                            </div>

                            {renderCustomHeaders()}
                          </div>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="flex cursor-pointer items-start gap-3 p-5">
                        <input
                          type="radio"
                          name="authType"
                          checked={authType === "oauth"}
                          onChange={() => setAuthType("oauth")}
                          className="mt-1 h-4 w-4 accent-[#2F8C83]"
                        />

                        <div>
                          <p className="font-semibold text-[#303030]">
                            OAuth
                          </p>

                          <p className="mt-1 text-xs text-[#7A7A7A]">
                            Mark the gateway as Failed and halt journey
                            execution.
                          </p>
                        </div>
                      </label>

                      {authType === "oauth" && (
                        <div className="px-5 pb-5">
                          <div className="mb-6 flex w-full gap-4">
                            <label className="flex flex-1 cursor-pointer items-center gap-2">
                              <input
                                type="radio"
                                name="oauthOption"
                                checked={oauthOption === "serviceAccount"}
                                onChange={() =>
                                  setOauthOption("serviceAccount")
                                }
                                className="h-4 w-4 accent-[#2F8C83]"
                              />

                              <span className="text-sm font-medium text-[#374151]">
                                Service Account
                              </span>
                            </label>
                            <div className="relative flex-1 group">
                            <label className="flex flex-1 cursor-pointer items-center gap-2">
                              <input
                                type="radio"
                                disabled
                                name="oauthOption"
                                checked={oauthOption === "userToken"}
                                onChange={() => setOauthOption("userToken")}
                                className="h-4 w-4 accent-[#2F8C83]"
                              />

                              <span className="text-sm font-medium text-[#374151]">
                                User Token
                              </span>
                            </label>
                            <div
                              className="
                              absolute left-6 top-[-32px]
                              hidden group-hover:block
                              rounded-md bg-[#303030]
                              px-2 py-1
                              text-xs text-white
                              whitespace-nowrap
                              shadow-lg
                              z-10
                              "
                              >
                              Coming Soon
                              </div>
                            </div>

                          <div className="relative flex-1 group">
                            <label className="flex flex-1 cursor-pointer items-center gap-2">
                              <input
                                type="radio"
                                disabled
                                name="oauthOption"
                                checked={oauthOption === "both"}
                                onChange={() => setOauthOption("both")}
                                className="h-4 w-4 accent-[#2F8C83]"
                              />

                              <span className="text-sm font-medium text-[#374151]">
                                Both
                              </span>
                            </label>
                            <div
                              className="
                              absolute left-6 top-[-32px]
                              hidden group-hover:block
                              rounded-md bg-[#303030]
                              px-2 py-1
                              text-xs text-white
                              whitespace-nowrap
                              shadow-lg
                              z-10
                              "
                              >
                              Coming Soon
                            </div>
                            </div>
                          </div>

                          {oauthOption === "userToken" && (
                            <div className="mt-6 grid grid-cols-2 gap-4">
                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  Client ID
                                </label>

                                <Input
                                  value={authDetails.userTokenClientId}
                                  onChange={(e) =>
                                    updateAuthDetails(
                                      "userTokenClientId",
                                      e.target.value
                                    )
                                  }
                                />
                                {authErrors.userTokenClientId && (
                                  <p className="mt-1 text-xs font-medium text-red-600">{authErrors.userTokenClientId}</p>
                                )}
                              </div>

                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  Client Secret
                                </label>

                                <Input
                                  value={authDetails.userTokenClientSecret}
                                  onChange={(e) =>
                                    updateAuthDetails(
                                      "userTokenClientSecret",
                                      e.target.value
                                    )
                                  }
                                />
                                {authErrors.userTokenClientSecret && (
                                  <p className="mt-1 text-xs font-medium text-red-600">{authErrors.userTokenClientSecret}</p>
                                )}
                              </div>

                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  Client Scope
                                </label>

                                <Input
                                  value={authDetails.userTokenClientScope}
                                  onChange={(e) =>
                                    updateAuthDetails(
                                      "userTokenClientScope",
                                      e.target.value
                                    )
                                  }
                                />
                                {authErrors.userTokenClientScope && (
                                  <p className="mt-1 text-xs font-medium text-red-600">{authErrors.userTokenClientScope}</p>
                                )}
                              </div>

                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  Authorization Endpoint
                                </label>

                                <Input
                                  value={
                                    authDetails.userTokenAuthorizationEndpoint
                                  }
                                  onChange={(e) =>
                                    updateAuthDetails(
                                      "userTokenAuthorizationEndpoint",
                                      e.target.value
                                    )
                                  }
                                />
                              </div>

                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  Issuer URL
                                </label>

                                <Input
                                  value={authDetails.userTokenIssuerUrl}
                                  onChange={(e) =>
                                    updateAuthDetails(
                                      "userTokenIssuerUrl",
                                      e.target.value
                                    )
                                  }
                                />
                              </div>

                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  Token URL
                                </label>

                                <Input
                                  value={authDetails.userTokenTokenUrl}
                                  onChange={(e) =>
                                    updateAuthDetails(
                                      "userTokenTokenUrl",
                                      e.target.value
                                    )
                                  }
                                />
                                {authErrors.userTokenTokenUrl && (
                                  <p className="mt-1 text-xs font-medium text-red-600">{authErrors.userTokenTokenUrl}</p>
                                )}
                              </div>

                              <div className="col-span-2">
                                <label className="mb-2 block text-sm font-medium">
                                  Token Introspection URL
                                </label>

                                <Input
                                  className="w-full"
                                  value={authDetails.userTokenIntrospectionUrl}
                                  onChange={(e) =>
                                    updateAuthDetails(
                                      "userTokenIntrospectionUrl",
                                      e.target.value
                                    )
                                  }
                                />
                              </div>
                            </div>
                          )}

                          {oauthOption === "serviceAccount" && (
                            <div className="mt-6 grid grid-cols-2 gap-4">
                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  Client ID
                                </label>

                                <Input
                                  value={authDetails.serviceClientId}
                                  onChange={(e) =>
                                    updateAuthDetails("serviceClientId", e.target.value)
                                  }
                                />
                                {authErrors.serviceClientId && (
                                  <p className="mt-1 text-xs font-medium text-red-600">{authErrors.serviceClientId}</p>
                                )}
                              </div>

                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  Client Secret
                                </label>

                                <Input
                                  value={authDetails.serviceClientSecret}
                                  onChange={(e) =>
                                    updateAuthDetails("serviceClientSecret", e.target.value)
                                  }
                                />
                                {authErrors.serviceClientSecret && (
                                  <p className="mt-1 text-xs font-medium text-red-600">{authErrors.serviceClientSecret}</p>
                                )}
                              </div>

                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  Client Scope
                                </label>

                                <Input
                                  value={authDetails.serviceClientScope}
                                  onChange={(e) =>
                                    updateAuthDetails("serviceClientScope", e.target.value)
                                  }
                                />
                                {authErrors.serviceClientScope && (
                                  <p className="mt-1 text-xs font-medium text-red-600">{authErrors.serviceClientScope}</p>
                                )}
                              </div>

                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  Token URL
                                </label>

                                <Input
                                  value={authDetails.serviceTokenUrl}
                                  onChange={(e) =>
                                    updateAuthDetails("serviceTokenUrl", e.target.value)
                                  }
                                />
                                {authErrors.serviceTokenUrl && (
                                  <p className="mt-1 text-xs font-medium text-red-600">{authErrors.serviceTokenUrl}</p>
                                )}
                              </div>
                            </div>
                          )}

                          {oauthOption === "both" && (
                            <div className="mt-6 grid grid-cols-2 gap-4">
                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  Client ID
                                </label>

                                <Input
                                  value={authDetails.bothClientId}
                                  onChange={(e) =>
                                    updateAuthDetails("bothClientId", e.target.value)
                                  }
                                />
                                {authErrors.bothClientId && (
                                  <p className="mt-1 text-xs font-medium text-red-600">{authErrors.bothClientId}</p>
                                )}
                              </div>

                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  Client Secret
                                </label>

                                <Input
                                  value={authDetails.bothClientSecret}
                                  onChange={(e) =>
                                    updateAuthDetails("bothClientSecret", e.target.value)
                                  }
                                />
                                {authErrors.bothClientSecret && (
                                  <p className="mt-1 text-xs font-medium text-red-600">{authErrors.bothClientSecret}</p>
                                )}
                              </div>

                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  Client Scope
                                </label>

                                <Input
                                  value={authDetails.bothClientScope}
                                  onChange={(e) =>
                                    updateAuthDetails("bothClientScope", e.target.value)
                                  }
                                />
                                {authErrors.bothClientScope && (
                                  <p className="mt-1 text-xs font-medium text-red-600">{authErrors.bothClientScope}</p>
                                )}
                              </div>

                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  Authorization Endpoint
                                </label>

                                <Input
                                  value={authDetails.bothAuthorizationEndpoint}
                                  onChange={(e) =>
                                    updateAuthDetails("bothAuthorizationEndpoint", e.target.value)
                                  }
                                />
                              </div>

                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  Issuer URL
                                </label>

                                <Input
                                  value={authDetails.bothIssuerUrl}
                                  onChange={(e) =>
                                    updateAuthDetails("bothIssuerUrl", e.target.value)
                                  }
                                />
                              </div>

                              <div>
                                <label className="mb-2 block text-sm font-medium">
                                  Token URL
                                </label>

                                <Input
                                  value={authDetails.bothTokenUrl}
                                  onChange={(e) =>
                                    updateAuthDetails("bothTokenUrl", e.target.value)
                                  }
                                />
                                {authErrors.bothTokenUrl && (
                                  <p className="mt-1 text-xs font-medium text-red-600">{authErrors.bothTokenUrl}</p>
                                )}
                              </div>

                              <div className="col-span-2">
                                <label className="mb-2 block text-sm font-medium">
                                  Token Introspection URL
                                </label>

                                <Input
                                  className="w-full"
                                  value={authDetails.bothIntrospectionUrl}
                                  onChange={(e) =>
                                    updateAuthDetails("bothIntrospectionUrl", e.target.value)
                                  }
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="mt-10 flex justify-end gap-3 border-t pt-6">
                <Button variant="outline" onClick={() => setCurrentStep(1)}>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back
                </Button>
                <Button
                  variant="outline"
                  className="
                    border-[#D1D5DB]
                    bg-white
                    text-[#374151]
                    hover:bg-[#2F8C83]
                    hover:text-white
                    hover:border-[#2F8C83]
                    transition-all
                  "
                  onClick={handleRedirectSetup}
                  disabled={saveAuthLoading}
                >
                  {saveAuthLoading ? "Saving..." : "Redirect Setup"}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}