import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLazyQuery, useQuery } from "@apollo/client/react";
import { Copy, FileUp, Lightbulb, Loader2, Target, Trash2, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
import { roundToOneDecimal } from "../DeployedAgent/deployedAgentRegistrationUtils";
import { getDeployedAgentRoiFieldErrors, PACKAGED_AGENT_MODE_ID } from "../DeployedAgent/registerActivateDeployedAgentHelpers";
import { useRegisterActivateRoiEstimates } from "../DeployedAgent/useRegisterActivateRoiEstimates";
import manifestTemplate from "@/helpers/asset/files/manifest-template.json";
import hostedAgentManifestTemplate from "@/helpers/asset/files/hostedagentmanifesttemplate.json";
import { fetchActiveValidationsQuery, ListDBConfigurations } from "@/helpers/GraphQL/Queries";
import { applyPackagedManifestToFormState } from "./packagedAgentManifestApply";
import { isManifestStructurallyCompatible, parsePackagedManifestJsonString } from "./packagedAgentManifestValidation";

const PACKAGED_FORM_TABS = ["technical", "basic", "upload-image", "roi", "validation"];

const INITIAL_BASIC = {
  name: "",
  version: "",
  description: "",
  domains: [],
  departmentId: "",
  capabilities: [],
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
};

const AUDIENCE_OPTIONS = ["Internal", "Consumer-Facing"];

function normalizeAudienceValue(value) {
  const normalized = String(value || "").trim().toLowerCase();
  if (["internal"].includes(normalized)) return "Internal";
  if (["consumer-facing", "consumer_facing", "consumer", "consumer facing", "external"].includes(normalized)) {
    return "Consumer-Facing";
  }
  return "";
}

const REGISTRY_CONFIG_TYPE = "PACKAGED_AGENT_REGISTRY";

function parseRegistryConfigData(raw) {
  if (raw == null || raw === "") return null;
  try {
    return typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return null;
  }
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
 * Self-contained Packaged Agent registration flow (Technical → Basic → Upload Image → ROI → Validation).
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

  useRegisterActivateRoiEstimates(PACKAGED_AGENT_MODE_ID, roiValue, setRoiEstimates);

  const { data: registryConfigData, loading: registryLoading } = useQuery(ListDBConfigurations, {
    variables: { configType: REGISTRY_CONFIG_TYPE },
    fetchPolicy: "no-cache",
  });

  const registryRow = useMemo(() => {
    const out = registryConfigData?.fetchConfigsByType;
    if (!out || Number(out.statusCode) !== 200) return null;
    const rows = Array.isArray(out?.data) ? out.data : [];
    return rows.length ? rows[0] : null;
  }, [registryConfigData]);

  const registryParsed = useMemo(() => parseRegistryConfigData(registryRow?.configData), [registryRow]);
  const registryUrl = registryParsed?.registryUrl ?? registryParsed?.registry_url ?? registryParsed?.url ?? "";
  const registryToken = registryParsed?.registryToken ?? registryParsed?.registry_token ?? registryParsed?.token ?? "";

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

  useEffect(() => {
    const departmentId = Number(selectedDepartmentApiId);
    if (activeTab === "validation" && Number.isFinite(departmentId) && departmentId > 0) {
      fetchComplianceChecks({
        variables: {
          departmentId,
          assetType: "Agent",
          contributionType: "source_code",
        },
      });
    }
  }, [activeTab, fetchComplianceChecks, selectedDepartmentApiId]);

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
      errors.description = tr("ppl.registerActivate.basic.errors.descriptionMin", {
        defaultValue: "Description must be at least 300 characters.",
      });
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

  const handleNext = () => {
    setTabErrorMessage("");
    if (activeTab === "technical") {
      if (!loadFromManifest()) return;
      setActiveTab("basic");
      return;
    }
    if (activeTab === "basic") {
      if (!validateBasicTab()) return;
      setActiveTab("upload-image");
      return;
    }
    if (activeTab === "upload-image") {
      if (!imageUploadConfirmed) return;
      setActiveTab("roi");
      return;
    }
    if (activeTab === "roi") {
      if (!validateRoiTab()) return;
      setActiveTab("validation");
    }
  };

  const handleDummyComplete = () => {
    toast({
      title: tr("ppl.registerActivate.packagedAgent.placeholderTitle", { defaultValue: "Placeholder action" }),
      description: tr("ppl.registerActivate.packagedAgent.placeholderDesc", {
        defaultValue: "Final submission is not wired yet. This button is reserved for a future API.",
      }),
    });
  };

  const formatOneDecimal = (value) => roundToOneDecimal(value).toFixed(1);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {tr("ppl.registerActivate.step4.title.packagedagent", { defaultValue: "Upload Agent Manifest" })}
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
          <TabsList className="grid w-full grid-cols-5">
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
              {tr("ppl.registerActivate.formTabs.validation", { defaultValue: "Validation" })}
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
                    <Button
                      variant="outline"
                      size="sm"
                      type="button"
                      onClick={() => document.getElementById("packaged-manifest-upload")?.click()}
                    >
                      {tr("ppl.registerActivate.technical.browseFile", { defaultValue: "Browse File" })}
                    </Button>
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
            <div className="space-y-2">
              <Label>{tr("ppl.registerActivate.basic.capabilitiesDeployed", { defaultValue: "Capabilities *" })}</Label>
              <div className="flex flex-wrap gap-2">
                {basicInfo.capabilities.map((capability) => (
                  <Badge key={capability} variant="secondary" className="gap-1">
                    {capability}
                    <button
                      type="button"
                      className="ml-1 hover:text-destructive"
                      onClick={() =>
                        setBasicInfo((prev) => ({
                          ...prev,
                          capabilities: prev.capabilities.filter((item) => item !== capability),
                        }))
                      }
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
                {!isCapabilityInputOpen ? (
                  <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={() => setIsCapabilityInputOpen(true)}>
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

          <TabsContent value="upload-image" className="mt-6 space-y-6">
            {registryLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                {tr("ppl.registerActivate.packagedAgent.loadingRegistry", { defaultValue: "Loading registry details..." })}
              </div>
            ) : null}
            <CopyReadonlyField
              label={tr("ppl.registerActivate.packagedAgent.registryUrl", { defaultValue: "Registry URL" })}
              value={registryUrl}
              tr={tr}
              toast={toast}
              testId="packaged-registry-url"
            />
            <CopyReadonlyField
              label={tr("ppl.registerActivate.packagedAgent.registryToken", { defaultValue: "Registry Token" })}
              value={registryToken}
              tr={tr}
              toast={toast}
              testId="packaged-registry-token"
            />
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
                defaultValue:
                  "Review target audience. External validation APIs are not connected yet; the button below is a placeholder only.",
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
        </Tabs>

        <div className="flex justify-between pt-4">
          <Button variant="outline" type="button" onClick={handleBack}>
            {tr("common.back", { defaultValue: "Back" })}
          </Button>
          <div className="flex gap-2">
            {activeTab === "validation" ? (
              <Button
                type="button"
                onClick={() => {
                  if (!validateValidationTab()) return;
                  handleDummyComplete();
                }}
              >
                {tr("ppl.registerActivate.packagedAgent.validatePlaceholder", { defaultValue: "Validate (placeholder)" })}
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleNext}
                disabled={
                  (activeTab === "technical" && !manifestFileName) ||
                  (activeTab === "upload-image" && !imageUploadConfirmed)
                }
              >
                {tr("common.next", { defaultValue: "Next" })}
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
