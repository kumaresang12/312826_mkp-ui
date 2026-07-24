import React, { useEffect, useRef, useState } from "react";
import { Trash2, DollarSign, Clock, FileUp, Download, Info } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  buildMcpTemplateValidationPopup,
  formatMcpTemplateErrors,
  validateMcpAgentTemplate,
} from "./validateDeployedManifestSchema";
import { DeployedAgentTechnicalManifestPanel } from "./DeployedAgentTechnicalManifestPanel";
import {
  DEPLOYED_AGENT_COMMUNICATION_PROTOCOL,
  DEPLOYED_AGENT_MCP_AUTH_TYPES,
  OAUTH_TOKEN_TYPES,
  resolveOAuthTokenType,
  getDeployedCommunicationProtocol,
  isDeployedAgentA2aProtocol,
  isDeployedAgentMcpProtocol,
  parseDeployedManifestFileContent,
  parseDeployedManifestFileContent,
} from "./registerActivateDeployedAgentHelpers";
import { joinAppUrlAndInvocationRoute } from "./deployedAgentRegistrationUtils";

const MCP_JSON_INPUT_ID = "deployed-mcp-agent-json-upload";
const DEPLOYED_MCP_CONFIG_TEMPLATE_URL = new URL(
  "../../../helpers/asset/files/deployed_mcp_config_template.txt",
  import.meta.url
);
const MCP_CONFIG_TEMPLATE_TXT_URL = new URL("../../../helpers/asset/files/mcp_agent_template.txt", import.meta.url);

function DeployedAgentBasicFields({
  tr,
  basicInfo,
  setBasicInfo,
  basicErrors,
  setBasicErrors,
  isCapabilityInputOpen,
  setIsCapabilityInputOpen,
  capabilityInput,
  setCapabilityInput,
  /** Packaged Agent only: APP_URL (readonly) + editable invocation route from manifest */
  packagedEndpointSplit,
  toast,
  manifestFileName,
  manifestErrors,
  manifestSchemaResult,
  manifestInputRef,
  onManifestBrowse,
  onClearManifest,
  /** MCP strict schema result — set by parent; drives "View errors" inline banner */
  mcpJsonSchemaResult,
  setMcpJsonSchemaResult,
}) {
  const mcpJsonInputRef = useRef(null);

  /**
   * Deployed Agent: Has UI has been removed — the flow is protocol-based (A2A / MCP) only.
   * Normalize any legacy/saved/uploaded `hasUI` value to "no" so the manifest stays consistent
   * (deployment.hasUI.enabled = false) and A2A/MCP logic keeps working.
   */
  useEffect(() => {
    if (packagedEndpointSplit) return;
    if (basicInfo.hasUI !== "no") {
      setBasicInfo((prev) => (prev.hasUI === "no" ? prev : { ...prev, hasUI: "no" }));
    }
  }, [packagedEndpointSplit, basicInfo.hasUI, setBasicInfo]);

  /** Deployed Agent default protocol: A2A when unset. */
  /** Deployed default: Communication Protocol = MCP when unset. */
  useEffect(() => {
    if (packagedEndpointSplit) return;
    if (getDeployedCommunicationProtocol(basicInfo) !== "") return;
    setBasicInfo((prev) =>
      getDeployedCommunicationProtocol(prev) === ""
        ? { ...prev, communicationProtocol: DEPLOYED_AGENT_COMMUNICATION_PROTOCOL.A2A }
        : prev
    );
  }, [packagedEndpointSplit, basicInfo, setBasicInfo]);
    if (
      !packagedEndpointSplit &&
      getDeployedCommunicationProtocol(basicInfo) === ""
    ) {
      setBasicInfo((prev) =>
        getDeployedCommunicationProtocol(prev) === ""
          ? { ...prev, communicationProtocol: DEPLOYED_AGENT_COMMUNICATION_PROTOCOL.MCP }
          : prev
      );
    }
  }, [basicInfo.communicationProtocol, packagedEndpointSplit, setBasicInfo]);

  /** Packaged Agent: force MCP protocol when Has UI = No (same as prior isMcpAgent yes). */
  useEffect(() => {
    if (packagedEndpointSplit && basicInfo.hasUI === "no" && !isDeployedAgentMcpProtocol(basicInfo)) {
      setBasicInfo((prev) => ({ ...prev, communicationProtocol: DEPLOYED_AGENT_COMMUNICATION_PROTOCOL.MCP }));
    }
  }, [packagedEndpointSplit, basicInfo, setBasicInfo]);
  }, [packagedEndpointSplit, basicInfo.hasUI, basicInfo.communicationProtocol, setBasicInfo]);

  /** Deployed Agent only supports non-UI protocol flows (A2A/MCP). */
  useEffect(() => {
    if (packagedEndpointSplit) return;
    if (basicInfo.hasUI === "no") return;
    setBasicInfo((prev) => ({
      ...prev,
      hasUI: "no",
      deployedAgentEndpoint: "",
    }));
    setBasicErrors((prev) => ({
      ...prev,
      hasUI: "",
      deployedAgentEndpoint: "",
    }));
  }, [packagedEndpointSplit, basicInfo.hasUI, setBasicInfo, setBasicErrors]);

  /** Deployed Agent: legacy "basic" auth type removed — clear stale state. */
  useEffect(() => {
    if (packagedEndpointSplit) return;
    if (basicInfo.mcpAuthenticationType !== "basic") return;
    setBasicInfo((prev) => ({
      ...prev,
      mcpAuthenticationType: "",
      mcpUsername: "",
      mcpPassword: "",
    }));
    setBasicErrors((prev) => ({
      ...prev,
      mcpAuthenticationType: "",
      mcpUsername: "",
      mcpPassword: "",
    }));
  }, [packagedEndpointSplit, basicInfo.mcpAuthenticationType, setBasicInfo, setBasicErrors]);

  const clearMcpAuthenticationFields = () => ({
    mcpAuthenticationType: "",
    mcpBearerToken: "",
    mcpJwtToken: "",
    mcpUsername: "",
    mcpPassword: "",
    mcpOAuthClientId: "",
    mcpOAuthClientSecret: "",
    mcpOAuthClientScope: "",
    mcpOAuthTokenUrl: "",
  });

  const [showMcpDownloadWarning, setShowMcpDownloadWarning] = useState(false);

  const executeMcpDownload = async () => {
    try {
      const response = await fetch(DEPLOYED_MCP_CONFIG_TEMPLATE_URL, { cache: "no-cache" });
      if (!response.ok) throw new Error(`Template fetch failed (${response.status})`);
      const text = await response.text();
      if (!String(text).trim()) throw new Error("empty template");
      const blob = new Blob([text], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "MCP Config Template.json";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      toast?.({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployed.templateDownloadFailedTitle", { defaultValue: "Download failed" }),
        description: tr("ppl.registerActivate.deployed.mcpTemplateDownloadFailedDesc", {
          defaultValue:
            "Could not load mcp_agent_template.json. Verify the app build includes helpers/asset/files/deployed_mcp_config_template.txt.",
        }),
      });
    }
  const executeMcpDownload = async () => {
    try {
      const response = await fetch(MCP_CONFIG_TEMPLATE_TXT_URL, { cache: "no-cache" });
      if (!response.ok) throw new Error(`Template fetch failed (${response.status})`);
      const text = await response.text();
      if (!String(text).trim()) throw new Error("empty template");
      const blob = new Blob([text], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "mcp_agent_template.json";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      toast?.({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployed.templateDownloadFailedTitle", { defaultValue: "Download failed" }),
        description: tr("ppl.registerActivate.deployed.mcpTemplateDownloadFailedDesc", {
          defaultValue:
            "Could not load mcp_agent_template.json. Verify the app build includes helpers/asset/files/mcp_agent_template.txt.",
        }),
      });
    }
  };

  const handleDownloadMcpTemplate = () => {
    setShowMcpDownloadWarning(true);
  };

  const handleMcpJsonBrowse = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setBasicErrors((prev) => ({ ...prev, mcpAgentJson: "" }));
    try {
      const text = await file.text();
      if (!String(text).trim()) {
        setBasicInfo((prev) => ({
          ...prev,
          mcpAgentJsonFileName: file.name,
          mcpAgentJsonData: null,
        }));
        setMcpJsonSchemaResult?.(null);
        setBasicErrors((prev) => ({
          ...prev,
          mcpAgentJson: tr("ppl.registerActivate.basic.errors.mcpJsonEmpty", {
            defaultValue: "The uploaded file is empty. Please upload a valid MCP config JSON file.",
          }),
        }));
        return;
      }
      let parsed;
      try {
        parsed = parseDeployedManifestFileContent(text);
        parsed = parseDeployedManifestFileContent(text);
      } catch {
        setBasicInfo((prev) => ({
          ...prev,
          mcpAgentJsonFileName: file.name,
          mcpAgentJsonData: null,
        }));
        setMcpJsonSchemaResult?.(null);
        setBasicErrors((prev) => ({
          ...prev,
          mcpAgentJson: tr("ppl.registerActivate.basic.errors.mcpJsonInvalid", {
            defaultValue: "Invalid JSON. Please upload a valid JSON file.",
          }),
        }));
        return;
      }
      if (parsed == null || typeof parsed !== "object" || Array.isArray(parsed)) {
        setBasicInfo((prev) => ({
          ...prev,
          mcpAgentJsonFileName: file.name,
          mcpAgentJsonData: null,
        }));
        setMcpJsonSchemaResult?.(null);
        setBasicErrors((prev) => ({
          ...prev,
          mcpAgentJson: tr("ppl.registerActivate.basic.errors.mcpJsonInvalid", {
            defaultValue: "Invalid JSON. Please upload a valid JSON file.",
          }),
        }));
        return;
      }
      if (!packagedEndpointSplit) {
        const schemaResult = validateMcpAgentTemplate(parsed);
        if (!schemaResult.isValid) {
          const errorMsgs = formatMcpTemplateErrors(schemaResult, tr);
          setBasicInfo((prev) => ({
            ...prev,
            mcpAgentJsonFileName: file.name,
            mcpAgentJsonData: null,
          }));
          setBasicErrors((prev) => ({
            ...prev,
            mcpAgentJson: errorMsgs[0] || tr("ppl.registerActivate.basic.errors.mcpJsonWrongShape", {
              defaultValue:
                "MCP JSON must match the template: deployment.agentAsMCP.server.authentication and .timeout.",
            }),
          }));
          setMcpJsonSchemaResult?.(schemaResult);
          if (toast) toast(buildMcpTemplateValidationPopup(schemaResult, tr));
          return;
        }
        setMcpJsonSchemaResult?.(null);
      }
      setMcpJsonSchemaResult?.(null);
      setBasicInfo((prev) => ({
        ...prev,
        mcpAgentJsonFileName: file.name,
        mcpAgentJsonData: JSON.parse(JSON.stringify(parsed)),
      }));
    } catch {
      setBasicInfo((prev) => ({
        ...prev,
        mcpAgentJsonFileName: file.name,
        mcpAgentJsonData: null,
      }));
      setMcpJsonSchemaResult?.(null);
      setBasicErrors((prev) => ({
        ...prev,
        mcpAgentJson: tr("ppl.registerActivate.basic.errors.mcpJsonReadFailed", {
          defaultValue: "Could not read the file.",
        }),
      }));
    }
  };

  const clearMcpJsonFile = () => {
    setBasicInfo((prev) => ({
      ...prev,
      mcpAgentJsonFileName: "",
      mcpAgentJsonData: null,
    }));
    setBasicErrors((prev) => ({ ...prev, mcpAgentJson: "" }));
    setMcpJsonSchemaResult?.(null);
    if (mcpJsonInputRef.current) {
      mcpJsonInputRef.current.value = "";
    }
  };

  /**
   * Packaged: auth when Has UI Yes, or No + MCP.
   * Deployed: MCP or A2A (authentication only; no MCP JSON for A2A) — protocol-based, Has UI removed.
   */
  const showMcpAuthenticationSection =
    (packagedEndpointSplit && (basicInfo.hasUI === "yes" || basicInfo.hasUI === "no")) ||
    (!packagedEndpointSplit &&
      (isDeployedAgentMcpProtocol(basicInfo) || isDeployedAgentA2aProtocol(basicInfo)));
    (packagedEndpointSplit && basicInfo.hasUI === "yes") ||
    (!packagedEndpointSplit && (isDeployedAgentMcpProtocol(basicInfo) || isDeployedAgentA2aProtocol(basicInfo)));

  return (
    <>
      {packagedEndpointSplit && (
      <div className="space-y-2">
        <Label>{tr("ppl.registerActivate.basic.hasUI", { defaultValue: "Has UI" })}</Label>
        <Select
          value={basicInfo.hasUI}
          onValueChange={(value) => {
            setBasicInfo((prev) => {
              if (value === "no") {
                if (prev.hasUI === "yes") {
                  deployedAgentEndpointBackupRef.current = String(prev.deployedAgentEndpoint || "").trim();
                }
                return {
                  ...prev,
                  hasUI: value,
                  deployedAgentEndpoint: "",
                  communicationProtocol: DEPLOYED_AGENT_COMMUNICATION_PROTOCOL.MCP,
                  isA2ACompliant: "",
                  mcpAgentJsonFileName: prev.mcpAgentJsonFileName,
                  mcpAgentJsonData: prev.mcpAgentJsonData,
                };
              }
              if (packagedEndpointSplit) {
                const route = String(prev.packagedInvocationRoute ?? "").trim();
                const full = joinAppUrlAndInvocationRoute(packagedEndpointSplit.appUrlForJoin, route);
                return {
                  ...prev,
                  hasUI: value,
                  deployedAgentEndpoint: full,
                  communicationProtocol: "",
                  isA2ACompliant: "",
                  mcpAgentJsonFileName: "",
                  mcpAgentJsonData: null,
                  ...(value === "yes" ? {} : clearMcpAuthenticationFields()),
                };
              }
              const restoredEndpoint =
                deployedAgentEndpointBackupRef.current || String(prev.deployedAgentEndpoint || "").trim();
              return {
                ...prev,
                hasUI: value,
                deployedAgentEndpoint: restoredEndpoint,
                communicationProtocol: "",
                isA2ACompliant: "",
                mcpAgentJsonFileName: "",
                mcpAgentJsonData: null,
                ...clearMcpAuthenticationFields(),
              };
            });
            setBasicErrors((prev) => ({
              ...prev,
              hasUI: "",
              deployedAgentEndpoint: "",
              communicationProtocol: "",
              isA2ACompliant: "",
              mcpAgentJson: "",
              deployedAgentNoUiNoMcp: "",
              mcpAuthenticationType: "",
              mcpBearerToken: "",
              mcpJwtToken: "",
              mcpUsername: "",
              mcpPassword: "",
              mcpOAuthClientId: "",
              mcpOAuthClientSecret: "",
              mcpOAuthClientScope: "",
              mcpOAuthTokenUrl: "",
            }));
            setMcpJsonSchemaResult?.(null);
          }}
        >
          <SelectTrigger className="bg-background w-full">
            <SelectValue placeholder={tr("ppl.registerActivate.basic.hasUIPlaceholder", { defaultValue: "Select" })} />
          </SelectTrigger>
          <SelectContent className="bg-card">
            <SelectItem value="yes">{tr("ppl.registerActivate.basic.hasUIYes", { defaultValue: "Yes" })}</SelectItem>
            <SelectItem value="no">{tr("ppl.registerActivate.basic.hasUINo", { defaultValue: "No" })}</SelectItem>
          </SelectContent>
        </Select>
        {basicErrors.hasUI && <p className="text-xs text-destructive">{basicErrors.hasUI}</p>}
        {basicInfo.hasUI === "yes" && !packagedEndpointSplit && (
          <p className="text-xs text-amber-700 dark:text-amber-500" role="status">
            {tr("ppl.registerActivate.basic.hasUiYesCanvasWarning", {
              defaultValue: "If HasUI is set to Yes, the contribution will not be included in the Canvas.",
            })}
          </p>
        )}
      </div>
      )}
      {basicInfo.hasUI === "yes" && packagedEndpointSplit && (
        <div className="space-y-2">
          <Label>
            {tr("ppl.registerActivate.basic.deployedAgentEndpoint", {
              defaultValue: "Agent endpoint",
            })}{" "}
            <span className="text-foreground">*</span>
          </Label>
          <div className="flex w-full min-w-0 flex-wrap items-stretch overflow-hidden rounded-md border border-input shadow-sm">
            <Input
              readOnly
              tabIndex={-1}
              className="h-10 max-w-full min-w-0 shrink-0 rounded-none border-0 bg-muted/50 font-mono text-xs sm:max-w-[min(100%,24rem)] sm:text-sm"
              value={packagedEndpointSplit.appUrlDisplayPrefix}
              title={packagedEndpointSplit.appUrlDisplayPrefix}
              aria-label={tr("ppl.registerActivate.packagedAgent.appUrlPrefix", { defaultValue: "Application base URL (from environment)" })}
            />
            <Input
              className="h-10 min-w-0 flex-1 rounded-none border-0 border-input border-l font-mono text-xs sm:text-sm"
              value={String(basicInfo.packagedInvocationRoute ?? "")}
              onChange={(e) => packagedEndpointSplit.onInvocationRouteChange(e.target.value)}
              placeholder={tr("ppl.registerActivate.packagedAgent.invocationRoutePlaceholder", {
                defaultValue: "Invocation route (from manifest)",
              })}
              title={String(basicInfo.packagedInvocationRoute ?? "")}
              aria-label={tr("ppl.registerActivate.packagedAgent.invocationRouteEditable", {
                defaultValue: "Editable invocation route",
              })}
            />
          </div>
          <p className="break-all font-mono text-xs text-muted-foreground" title={basicInfo.deployedAgentEndpoint || undefined}>
            {tr("ppl.registerActivate.packagedAgent.fullEndpointPreview", { defaultValue: "Full URL:" })}{" "}
            <span className="text-foreground">
              {joinAppUrlAndInvocationRoute(packagedEndpointSplit.appUrlForJoin, basicInfo.packagedInvocationRoute ?? "") ||
                "—"}
            </span>
          </p>
          {basicErrors.deployedAgentEndpoint && (
            <p className="text-xs text-destructive">{basicErrors.deployedAgentEndpoint}</p>
          )}
        </div>
      )}
      {(!packagedEndpointSplit || basicInfo.hasUI === "no") && (
        <>
          {!packagedEndpointSplit && (
            <>
              <div className="space-y-2">
                <Label>
                  {tr("ppl.registerActivate.basic.communicationProtocol", {
                    defaultValue: "Communication Protocol",
                  })}{" "}
                  <span className="text-foreground">*</span>
                </Label>
                <Select
                  value={basicInfo.communicationProtocol || undefined}
                  onValueChange={(value) => {
                    const next = value;
                    const protocolChanged = next !== basicInfo.communicationProtocol;
                    setBasicInfo((prev) => {
                      if (next === DEPLOYED_AGENT_COMMUNICATION_PROTOCOL.MCP) {
                        return {
                          ...prev,
                          communicationProtocol: next,
                          isA2ACompliant: "",
                        };
                      }
                      return {
                        ...prev,
                        communicationProtocol: next,
                        isA2ACompliant: "",
                        mcpAgentJsonFileName: "",
                        mcpAgentJsonData: null,
                        ...clearMcpAuthenticationFields(),
                      };
                    });
                    setBasicErrors((prev) => ({
                      ...prev,
                      communicationProtocol: "",
                      isA2ACompliant: "",
                      mcpAgentJson: "",
                      deployedAgentNoUiNoMcp: "",
                      mcpAuthenticationType: "",
                      mcpBearerToken: "",
                      mcpJwtToken: "",
                      mcpUsername: "",
                      mcpPassword: "",
                      mcpOAuthClientId: "",
                      mcpOAuthClientSecret: "",
                      mcpOAuthClientScope: "",
                      mcpOAuthTokenUrl: "",
                    }));
                    if (mcpJsonInputRef.current) {
                      mcpJsonInputRef.current.value = "";
                    }
                    if (next !== DEPLOYED_AGENT_COMMUNICATION_PROTOCOL.MCP) {
                      setMcpJsonSchemaResult?.(null);
                    }
                    if (protocolChanged) {
                      onClearManifest?.();
                    }
                  }}
                >
                  <SelectTrigger className="bg-background w-full">
                    <SelectValue
                      placeholder={tr("ppl.registerActivate.basic.communicationProtocolPlaceholder", {
                        defaultValue: "Select",
                      })}
                    />
                  </SelectTrigger>
                  <SelectContent className="bg-card">
                    <SelectItem value={DEPLOYED_AGENT_COMMUNICATION_PROTOCOL.A2A}>A2A</SelectItem>
                    <SelectItem value={DEPLOYED_AGENT_COMMUNICATION_PROTOCOL.MCP}>MCP</SelectItem>
                  </SelectContent>
                </Select>
                {basicErrors.communicationProtocol && (
                  <p className="text-xs text-destructive">{basicErrors.communicationProtocol}</p>
                )}
              </div>
            </>
          )}
            {!packagedEndpointSplit && isDeployedAgentA2aProtocol(basicInfo) && toast ? (
              <DeployedAgentTechnicalManifestPanel
                tr={tr}
                toast={toast}
                protocolBasicInfo={basicInfo}
                manifestFileName={manifestFileName}
                manifestErrors={manifestErrors || []}
                manifestSchemaResult={manifestSchemaResult}
                manifestInputRef={manifestInputRef}
                onManifestBrowse={onManifestBrowse}
                onClearManifest={onClearManifest}
                inputId="deployed-basic-manifest-upload"
              />
            ) : null}
          {!packagedEndpointSplit && isDeployedAgentMcpProtocol(basicInfo) && (
      {!packagedEndpointSplit && (
        <>
          <div className="space-y-2">
            <Label>
              {tr("ppl.registerActivate.basic.communicationProtocol", {
                defaultValue: "Communication Protocol",
              })}{" "}
              <span className="text-foreground">*</span>
            </Label>
            <Select
              value={basicInfo.communicationProtocol || undefined}
              onValueChange={(value) => {
                const next = value;
                const protocolChanged = next !== basicInfo.communicationProtocol;
                setBasicInfo((prev) => {
                  if (next === DEPLOYED_AGENT_COMMUNICATION_PROTOCOL.MCP) {
                    return {
                      ...prev,
                      communicationProtocol: next,
                      isA2ACompliant: "",
                    };
                  }
                  return {
                    ...prev,
                    communicationProtocol: next,
                    isA2ACompliant: "",
                    mcpAgentJsonFileName: "",
                    mcpAgentJsonData: null,
                    ...clearMcpAuthenticationFields(),
                  };
                });
                setBasicErrors((prev) => ({
                  ...prev,
                  communicationProtocol: "",
                  isA2ACompliant: "",
                  mcpAgentJson: "",
                  deployedAgentNoUiNoMcp: "",
                  mcpAuthenticationType: "",
                  mcpBearerToken: "",
                  mcpJwtToken: "",
                  mcpUsername: "",
                  mcpPassword: "",
                  mcpOAuthClientId: "",
                  mcpOAuthClientSecret: "",
                  mcpOAuthClientScope: "",
                  mcpOAuthTokenUrl: "",
                }));
                if (mcpJsonInputRef.current) {
                  mcpJsonInputRef.current.value = "";
                }
                if (next !== DEPLOYED_AGENT_COMMUNICATION_PROTOCOL.MCP) {
                  setMcpJsonSchemaResult?.(null);
                }
                if (protocolChanged) {
                  onClearManifest?.({ preserveMainManifest: true });
                }
              }}
            >
              <SelectTrigger className="bg-background w-full">
                <SelectValue
                  placeholder={tr("ppl.registerActivate.basic.communicationProtocolPlaceholder", {
                    defaultValue: "Select",
                  })}
                />
              </SelectTrigger>
              <SelectContent className="bg-card">
                <SelectItem value={DEPLOYED_AGENT_COMMUNICATION_PROTOCOL.A2A}>A2A</SelectItem>
                <SelectItem value={DEPLOYED_AGENT_COMMUNICATION_PROTOCOL.MCP}>MCP</SelectItem>
              </SelectContent>
            </Select>
            {basicErrors.communicationProtocol && (
              <p className="text-xs text-destructive">{basicErrors.communicationProtocol}</p>
            )}
          </div>
          {isDeployedAgentA2aProtocol(basicInfo) && toast ? (
            <DeployedAgentTechnicalManifestPanel
              tr={tr}
              toast={toast}
              protocolBasicInfo={basicInfo}
              manifestFileName={manifestFileName}
              manifestErrors={manifestErrors || []}
              manifestSchemaResult={manifestSchemaResult}
              manifestInputRef={manifestInputRef}
              onManifestBrowse={onManifestBrowse}
              onClearManifest={onClearManifest}
              inputId="deployed-basic-manifest-upload"
            />
          ) : null}
          {isDeployedAgentMcpProtocol(basicInfo) && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>{tr("ppl.registerActivate.basic.mcpJsonUpload", { defaultValue: "MCP agent JSON" })} <span className="text-foreground">*</span></Label>
                <Button type="button" variant="outline" size="sm" onClick={handleDownloadMcpTemplate} className="gap-1">
                  <Download className="h-3.5 w-3.5" />
                  {tr("ppl.registerActivate.basic.mcpTemplateDownload", { defaultValue: "Download template" })}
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
                      id={MCP_JSON_INPUT_ID}
                      ref={mcpJsonInputRef}
                      type="file"
                      accept=".json,application/json,text/plain,application/octet-stream"
                      onChange={handleMcpJsonBrowse}
                      className="hidden"
                    />
                    {basicInfo.mcpAgentJsonData == null ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => document.getElementById(MCP_JSON_INPUT_ID)?.click()}
                      >
                        {tr("ppl.registerActivate.technical.browseFile", { defaultValue: "Browse File" })}
                      </Button>
                    ) : null}
                    {basicInfo.mcpAgentJsonFileName && (
                      <Button type="button" variant="outline" size="sm" onClick={clearMcpJsonFile}>
                        {tr("ppl.registerActivate.technical.removeFile", { defaultValue: "Remove File" })}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
              {basicInfo.mcpAgentJsonFileName && (
                <p className="text-xs text-muted-foreground">
                  {tr("ppl.registerActivate.technical.loadedFile", {
                    defaultValue: "Loaded file: {{file}}",
                    file: basicInfo.mcpAgentJsonFileName,
                  })}
                </p>
              )}
              {basicErrors.mcpAgentJson && !mcpJsonSchemaResult && (
                <p className="text-xs text-destructive">{basicErrors.mcpAgentJson}</p>
              )}
              {basicInfo.mcpAgentJsonFileName && mcpJsonSchemaResult ? (
                <div className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2">
                  <p className="flex-1 text-xs text-destructive">
                    {tr("ppl.registerActivate.basic.errors.mcpJsonSchemaError", {
                      defaultValue: "MCP JSON validation failed. Some fields are unsupported or missing.",
                    })}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-auto shrink-0 px-2 py-0.5 text-xs text-destructive underline hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => toast && toast(buildMcpTemplateValidationPopup(mcpJsonSchemaResult, tr))}
                  >
                    {tr("ppl.registerActivate.manifest.schemaError.viewErrors", { defaultValue: "View errors" })}
                  </Button>
                </div>
              ) : null}
            </div>
          )}
        </>
      )}

      <AlertDialog open={showMcpDownloadWarning} onOpenChange={setShowMcpDownloadWarning}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {tr("ppl.registerActivate.deployed.mcpDownloadWarningTitle", { defaultValue: "Manifest Validation Requirement" })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {tr("ppl.registerActivate.deployed.mcpDownloadWarningDesc", {
                defaultValue: "Maintain the existing manifest structure. Only edit the provided values; do not alter keys.",
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {tr("common.cancel", { defaultValue: "Cancel" })}
            </AlertDialogCancel>
            <AlertDialogAction onClick={executeMcpDownload}>
              {tr("ppl.registerActivate.deployed.mcpDownloadWarningOk", { defaultValue: "Download" })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {showMcpAuthenticationSection && (
        <div className="space-y-2">
          <div className="space-y-2">
            <Label>
              {tr("ppl.registerActivate.basic.mcpAuthenticationType", { defaultValue: "Authentication Type" })}{" "}
              <span className="text-foreground">*</span>
            </Label>
            <Select
              value={basicInfo.mcpAuthenticationType || undefined}
              onValueChange={(v) => {
                setBasicInfo((prev) => ({
                  ...prev,
                  mcpAuthenticationType: v,
                  mcpBearerToken: "",
                  mcpJwtToken: "",
                  mcpUsername: "",
                  mcpPassword: "",
                  mcpOAuthClientId: "",
                  mcpOAuthClientSecret: "",
                  mcpOAuthClientScope: "",
                  mcpOAuthTokenUrl: "",
                }));
                setBasicErrors((prev) => ({
                  ...prev,
                  mcpAuthenticationType: "",
                  mcpBearerToken: "",
                  mcpJwtToken: "",
                  mcpUsername: "",
                  mcpPassword: "",
                  mcpOAuthClientId: "",
                  mcpOAuthClientSecret: "",
                  mcpOAuthClientScope: "",
                  mcpOAuthTokenUrl: "",
                }));
              }}
            >
              <SelectTrigger className="bg-background w-full">
                <SelectValue
                  placeholder={tr("ppl.registerActivate.basic.mcpAuthenticationTypePlaceholder", {
                    defaultValue: "Select authentication type",
                  })}
                />
              </SelectTrigger>
              <SelectContent className="bg-card">
                <SelectItem value={DEPLOYED_AGENT_MCP_AUTH_TYPES.JWT}>
                  {tr("ppl.registerActivate.basic.mcpAuth.jwt", { defaultValue: "JWT" })}
                </SelectItem>
                <SelectItem value={DEPLOYED_AGENT_MCP_AUTH_TYPES.API_KEY}>
                  {tr("ppl.registerActivate.basic.mcpAuth.apiKey", { defaultValue: "API Key" })}
                </SelectItem>
                <SelectItem value={DEPLOYED_AGENT_MCP_AUTH_TYPES.BEARER}>
                  {tr("ppl.registerActivate.basic.mcpAuth.bearerToken", { defaultValue: "Bearer Token" })}
                </SelectItem>
                <SelectItem value={DEPLOYED_AGENT_MCP_AUTH_TYPES.OAUTH}>
                  {tr("ppl.registerActivate.basic.mcpAuth.oauth", { defaultValue: "OAuth" })}
                </SelectItem>
                {packagedEndpointSplit ? (
                  <SelectItem value="basic">{tr("ppl.registerActivate.basic.mcpAuth.basic", { defaultValue: "Basic" })}</SelectItem>
                ) : null}
              </SelectContent>
            </Select>
            {basicErrors.mcpAuthenticationType && (
              <p className="text-xs text-destructive">{basicErrors.mcpAuthenticationType}</p>
            )}
          </div>
          {(basicInfo.mcpAuthenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.API_KEY ||
            basicInfo.mcpAuthenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.BEARER) && (
            <div className="space-y-2">
              <Label>
                {basicInfo.mcpAuthenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.API_KEY
                  ? tr("ppl.registerActivate.basic.mcpApiKey", { defaultValue: "API Key" })
                  : tr("ppl.registerActivate.basic.mcpBearerToken", { defaultValue: "Bearer Token" })}
              </Label>
              <Input
                type="password"
                autoComplete="off"
                className="h-10 w-full min-w-0 font-mono text-xs sm:text-sm"
                value={basicInfo.mcpBearerToken}
                onChange={(e) => {
                  setBasicInfo((prev) => ({ ...prev, mcpBearerToken: e.target.value }));
                  setBasicErrors((prev) => ({ ...prev, mcpBearerToken: "" }));
                }}
                placeholder={
                  basicInfo.mcpAuthenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.API_KEY
                    ? tr("ppl.registerActivate.basic.mcpApiKeyPh", { defaultValue: "Enter API key" })
                    : tr("ppl.registerActivate.basic.mcpBearerTokenPh", { defaultValue: "Enter bearer token" })
                }
              />
              {basicErrors.mcpBearerToken && (
                <p className="text-xs text-destructive">{basicErrors.mcpBearerToken}</p>
              )}
            </div>
          )}
          {basicInfo.mcpAuthenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.JWT && (
            <div className="space-y-2">
              <Label>{tr("ppl.registerActivate.basic.mcpJwtToken", { defaultValue: "JWT" })}</Label>
              <Input
                type="password"
                autoComplete="off"
                className="h-10 w-full min-w-0 font-mono text-xs sm:text-sm"
                value={basicInfo.mcpJwtToken}
                onChange={(e) => {
                  setBasicInfo((prev) => ({ ...prev, mcpJwtToken: e.target.value }));
                  setBasicErrors((prev) => ({ ...prev, mcpJwtToken: "" }));
                }}
                placeholder={tr("ppl.registerActivate.basic.mcpJwtTokenPh", { defaultValue: "Enter JWT" })}
              />
              {basicErrors.mcpJwtToken && (
                <p className="text-xs text-destructive">{basicErrors.mcpJwtToken}</p>
              )}
            </div>
          )}
          {basicInfo.mcpAuthenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.OAUTH && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label>{tr("ppl.registerActivate.basic.oauthTokenType", { defaultValue: "OAuth Token Type" })}</Label>
                <Select
                  value={resolveOAuthTokenType(basicInfo.oauthTokenType)}
                  onValueChange={(v) => {
                    setBasicInfo((prev) => ({ ...prev, oauthTokenType: v }));
                  }}
                >
                  <SelectTrigger className="bg-background w-full">
                    <SelectValue
                      placeholder={tr("ppl.registerActivate.basic.oauthTokenTypePlaceholder", {
                        defaultValue: "Select OAuth token type",
                      })}
                    />
                  </SelectTrigger>
                  <SelectContent className="bg-card">
                    <SelectItem value={OAUTH_TOKEN_TYPES.SERVICE_ACCOUNT}>
                      {tr("ppl.registerActivate.basic.oauthTokenType.serviceAccount", { defaultValue: "Service Account Token" })}
                    </SelectItem>
                    <SelectItem value={OAUTH_TOKEN_TYPES.USER}>
                      {tr("ppl.registerActivate.basic.oauthTokenType.user", { defaultValue: "User Token" })}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {resolveOAuthTokenType(basicInfo.oauthTokenType) === OAUTH_TOKEN_TYPES.SERVICE_ACCOUNT && (
                <>
                  <div className="space-y-2 sm:col-span-2">
                    <Label>{tr("ppl.registerActivate.basic.mcpOAuthClientId", { defaultValue: "Client ID" })}</Label>
                    <Input
                      autoComplete="off"
                      className="h-10 w-full min-w-0 font-mono text-xs sm:text-sm"
                      value={basicInfo.mcpOAuthClientId}
                      onChange={(e) => {
                        setBasicInfo((prev) => ({ ...prev, mcpOAuthClientId: e.target.value }));
                        setBasicErrors((prev) => ({ ...prev, mcpOAuthClientId: "" }));
                      }}
                      placeholder={tr("ppl.registerActivate.basic.mcpOAuthClientIdPh", { defaultValue: "Client ID" })}
                    />
                    {basicErrors.mcpOAuthClientId && (
                      <p className="text-xs text-destructive">{basicErrors.mcpOAuthClientId}</p>
                    )}
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label>{tr("ppl.registerActivate.basic.mcpOAuthClientScope", { defaultValue: "Client Scope" })} <span className="text-foreground">*</span></Label>
                    <Input
                      autoComplete="off"
                      className="h-10 w-full min-w-0 font-mono text-xs sm:text-sm"
                      value={basicInfo.mcpOAuthClientScope}
                      onChange={(e) => {
                        setBasicInfo((prev) => ({ ...prev, mcpOAuthClientScope: e.target.value }));
                        setBasicErrors((prev) => ({ ...prev, mcpOAuthClientScope: "" }));
                      }}
                      placeholder={tr("ppl.registerActivate.basic.mcpOAuthClientScopePh", { defaultValue: "Client scope" })}
                    />
                    {basicErrors.mcpOAuthClientScope && (
                      <p className="text-xs text-destructive">{basicErrors.mcpOAuthClientScope}</p>
                    )}
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label>{tr("ppl.registerActivate.basic.mcpOAuthClientSecret", { defaultValue: "Client Secret" })}</Label>
                    <Input
                      type="password"
                      autoComplete="off"
                      className="h-10 w-full min-w-0 font-mono text-xs sm:text-sm"
                      value={basicInfo.mcpOAuthClientSecret}
                      onChange={(e) => {
                        setBasicInfo((prev) => ({ ...prev, mcpOAuthClientSecret: e.target.value }));
                        setBasicErrors((prev) => ({ ...prev, mcpOAuthClientSecret: "" }));
                      }}
                      placeholder={tr("ppl.registerActivate.basic.mcpOAuthClientSecretPh", { defaultValue: "Client secret" })}
                    />
                    {basicErrors.mcpOAuthClientSecret && (
                      <p className="text-xs text-destructive">{basicErrors.mcpOAuthClientSecret}</p>
                    )}
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label>{tr("ppl.registerActivate.basic.mcpOAuthTokenUrl", { defaultValue: "Token Endpoint" })}</Label>
                    <Input
                      autoComplete="off"
                      className="h-10 w-full min-w-0 font-mono text-xs sm:text-sm"
                      value={basicInfo.mcpOAuthTokenUrl}
                      onChange={(e) => {
                        setBasicInfo((prev) => ({ ...prev, mcpOAuthTokenUrl: e.target.value }));
                        setBasicErrors((prev) => ({ ...prev, mcpOAuthTokenUrl: "" }));
                      }}
                      placeholder={tr("ppl.registerActivate.basic.mcpOAuthTokenUrlPh", { defaultValue: "https://…" })}
                    />
                    {basicErrors.mcpOAuthTokenUrl && (
                      <p className="text-xs text-destructive">{basicErrors.mcpOAuthTokenUrl}</p>
                    )}
                  </div>
                </>
              )}
              {resolveOAuthTokenType(basicInfo.oauthTokenType) === OAUTH_TOKEN_TYPES.USER && (
                <>
                  {/* TODO: Remove or replace User Token POC logic once final OAuth flow is confirmed. */}
                  <div className="space-y-2">
                    <Label>{tr("ppl.registerActivate.basic.mcpOAuthClientId", { defaultValue: "Client ID" })}</Label>
                    <Input
                      autoComplete="off"
                      className="h-10 w-full min-w-0 font-mono text-xs sm:text-sm"
                      value={basicInfo.mcpOAuthClientId}
                      onChange={(e) => {
                        setBasicInfo((prev) => ({ ...prev, mcpOAuthClientId: e.target.value }));
                        setBasicErrors((prev) => ({ ...prev, mcpOAuthClientId: "" }));
                      }}
                      placeholder={tr("ppl.registerActivate.basic.mcpOAuthClientIdPh", { defaultValue: "Client ID" })}
                    />
                    {basicErrors.mcpOAuthClientId && (
                      <p className="text-xs text-destructive">{basicErrors.mcpOAuthClientId}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>{tr("ppl.registerActivate.basic.mcpOAuthClientScope", { defaultValue: "Client Scope" })} <span className="text-foreground">*</span></Label>
                    <Input
                      autoComplete="off"
                      className="h-10 w-full min-w-0 font-mono text-xs sm:text-sm"
                      value={basicInfo.mcpOAuthClientScope}
                      onChange={(e) => {
                        setBasicInfo((prev) => ({ ...prev, mcpOAuthClientScope: e.target.value }));
                        setBasicErrors((prev) => ({ ...prev, mcpOAuthClientScope: "" }));
                      }}
                      placeholder={tr("ppl.registerActivate.basic.mcpOAuthClientScopePh", { defaultValue: "Client scope" })}
                    />
                    {basicErrors.mcpOAuthClientScope && (
                      <p className="text-xs text-destructive">{basicErrors.mcpOAuthClientScope}</p>
                    )}
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label>{tr("ppl.registerActivate.basic.mcpOAuthClientSecret", { defaultValue: "Client Secret" })}</Label>
                    <Input
                      type="password"
                      autoComplete="off"
                      className="h-10 w-full min-w-0 font-mono text-xs sm:text-sm"
                      value={basicInfo.mcpOAuthClientSecret}
                      onChange={(e) => {
                        setBasicInfo((prev) => ({ ...prev, mcpOAuthClientSecret: e.target.value }));
                        setBasicErrors((prev) => ({ ...prev, mcpOAuthClientSecret: "" }));
                      }}
                      placeholder={tr("ppl.registerActivate.basic.mcpOAuthClientSecretPh", { defaultValue: "Client secret" })}
                    />
                    {basicErrors.mcpOAuthClientSecret && (
                      <p className="text-xs text-destructive">{basicErrors.mcpOAuthClientSecret}</p>
                    )}
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label>{tr("ppl.registerActivate.basic.mcpOAuthAuthorizeUrl", { defaultValue: "Authorize URL" })}</Label>
                    <Input
                      autoComplete="off"
                      className="h-10 w-full min-w-0 font-mono text-xs sm:text-sm"
                      value={basicInfo.mcpOAuthAuthorizeUrl}
                      onChange={(e) => {
                        setBasicInfo((prev) => ({ ...prev, mcpOAuthAuthorizeUrl: e.target.value }));
                        setBasicErrors((prev) => ({ ...prev, mcpOAuthAuthorizeUrl: "" }));
                      }}
                      placeholder={tr("ppl.registerActivate.basic.mcpOAuthAuthorizeUrlPh", { defaultValue: "https://…" })}
                    />
                    {basicErrors.mcpOAuthAuthorizeUrl && (
                      <p className="text-xs text-destructive">{basicErrors.mcpOAuthAuthorizeUrl}</p>
                    )}
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label>{tr("ppl.registerActivate.basic.mcpOAuthTokenUrl", { defaultValue: "Token URL" })}</Label>
                    <Input
                      autoComplete="off"
                      className="h-10 w-full min-w-0 font-mono text-xs sm:text-sm"
                      value={basicInfo.mcpOAuthTokenUrl}
                      onChange={(e) => {
                        setBasicInfo((prev) => ({ ...prev, mcpOAuthTokenUrl: e.target.value }));
                        setBasicErrors((prev) => ({ ...prev, mcpOAuthTokenUrl: "" }));
                      }}
                      placeholder={tr("ppl.registerActivate.basic.mcpOAuthTokenUrlPh", { defaultValue: "https://…" })}
                    />
                    {basicErrors.mcpOAuthTokenUrl && (
                      <p className="text-xs text-destructive">{basicErrors.mcpOAuthTokenUrl}</p>
                    )}
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label>{tr("ppl.registerActivate.basic.mcpOAuthTokenIntrospectionUrl", { defaultValue: "Token Introspection URL" })}</Label>
                    <Input
                      autoComplete="off"
                      className="h-10 w-full min-w-0 font-mono text-xs sm:text-sm"
                      value={basicInfo.mcpOAuthTokenIntrospectionUrl ?? ""}
                      onChange={(e) => {
                        setBasicInfo((prev) => ({ ...prev, mcpOAuthTokenIntrospectionUrl: e.target.value }));
                        setBasicErrors((prev) => ({ ...prev, mcpOAuthTokenIntrospectionUrl: "" }));
                      }}
                      placeholder={tr("ppl.registerActivate.basic.mcpOAuthTokenIntrospectionUrlPh", { defaultValue: "https://…" })}
                    />
                    {basicErrors.mcpOAuthTokenIntrospectionUrl && (
                      <p className="text-xs text-destructive">{basicErrors.mcpOAuthTokenIntrospectionUrl}</p>
                    )}
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label>{tr("ppl.registerActivate.basic.mcpOAuthIssuerUrl", { defaultValue: "Issuer URL" })}</Label>
                    <Input
                      autoComplete="off"
                      className="h-10 w-full min-w-0 font-mono text-xs sm:text-sm"
                      value={basicInfo.mcpOAuthIssuerUrl ?? ""}
                      onChange={(e) => {
                        setBasicInfo((prev) => ({ ...prev, mcpOAuthIssuerUrl: e.target.value }));
                        setBasicErrors((prev) => ({ ...prev, mcpOAuthIssuerUrl: "" }));
                      }}
                      placeholder={tr("ppl.registerActivate.basic.mcpOAuthIssuerUrlPh", { defaultValue: "https://…" })}
                    />
                    {basicErrors.mcpOAuthIssuerUrl && (
                      <p className="text-xs text-destructive">{basicErrors.mcpOAuthIssuerUrl}</p>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
          {packagedEndpointSplit && basicInfo.mcpAuthenticationType === "basic" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>{tr("ppl.registerActivate.basic.mcpUsername", { defaultValue: "Username" })} <span className="text-foreground">*</span></Label>
                <Input
                  autoComplete="off"
                  className="h-10 w-full min-w-0"
                  value={basicInfo.mcpUsername}
                  onChange={(e) => {
                    setBasicInfo((prev) => ({ ...prev, mcpUsername: e.target.value }));
                    setBasicErrors((prev) => ({ ...prev, mcpUsername: "" }));
                  }}
                  placeholder={tr("ppl.registerActivate.basic.mcpUsernamePh", { defaultValue: "Username" })}
                />
                {basicErrors.mcpUsername && (
                  <p className="text-xs text-destructive">{basicErrors.mcpUsername}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label>{tr("ppl.registerActivate.basic.mcpPassword", { defaultValue: "Password" })} <span className="text-foreground">*</span></Label>
                <Input
                  type="password"
                  autoComplete="new-password"
                  className="h-10 w-full min-w-0"
                  value={basicInfo.mcpPassword}
                  onChange={(e) => {
                    setBasicInfo((prev) => ({ ...prev, mcpPassword: e.target.value }));
                    setBasicErrors((prev) => ({ ...prev, mcpPassword: "" }));
                  }}
                  placeholder={tr("ppl.registerActivate.basic.mcpPasswordPh", { defaultValue: "Password" })}
                />
                {basicErrors.mcpPassword && (
                  <p className="text-xs text-destructive">{basicErrors.mcpPassword}</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
      <div className="space-y-2">
        <Label>
          {tr("ppl.registerActivate.basic.capabilitiesDeployed", { defaultValue: "Capabilities" })}
        </Label>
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
    </>
  );
}

function DeployedAgentRoiFields({ tr, roiValue, setRoiValue, roiErrors, setRoiErrors }) {
  return (
    <>
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <DollarSign className="h-5 w-5 text-primary" />
          <h3 className="font-semibold text-foreground">
            {tr("ppl.registerActivate.roi.valueMetricsTitle", { defaultValue: "Value Metrics" })}
          </h3>
          <Tooltip>
            <TooltipTrigger asChild>
              <Info className="h-4 w-4 text-muted-foreground cursor-help" />
            </TooltipTrigger>
            <TooltipContent>
              <p>{tr("ppl.registerActivate.roi.valueMetricsInfo", { defaultValue: "Define the measurable value, pricing, and cost details for this deployed agent." })}</p>
            </TooltipContent>
          </Tooltip>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>{tr("ppl.registerActivate.roi.deployed.pricingModel", { defaultValue: "Pricing Model" })} <span className="text-foreground">*</span></Label>
            <Select
              value={roiValue.pricingModel ?? "usage"}
              onValueChange={(val) => setRoiValue((prev) => ({ ...prev, pricingModel: val }))}
            >
              <SelectTrigger className="bg-background w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-card">
                <SelectItem value="usage">Usage</SelectItem>
                <SelectItem value="subscription" disabled>Subscription</SelectItem>
                <SelectItem value="free" disabled>Free</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>{tr("ppl.registerActivate.roi.deployed.basePrice", { defaultValue: "Base Price" })} <span className="text-foreground">*</span></Label>
            <Input
              placeholder={tr("ppl.registerActivate.roi.deployed.basePricePh", { defaultValue: "e.g., $0" })}
              value={roiValue.basePrice ?? "0.0"}
              onChange={(e) => {
                setRoiValue((prev) => ({ ...prev, basePrice: e.target.value }));
                setRoiErrors((prev) => ({ ...prev, basePrice: "" }));
              }}
            />
            {roiErrors.basePrice && <p className="text-xs text-destructive">{roiErrors.basePrice}</p>}
          </div>
          <div className="space-y-2">
            <Label>{tr("ppl.registerActivate.roi.deployed.pricePerRun", { defaultValue: "Price Per Run" })}</Label>
            <Input
              placeholder={tr("ppl.registerActivate.roi.deployed.pricePerRunPh", { defaultValue: "e.g., $0.15" })}
              value={roiValue.pricePerRun}
              onChange={(e) => {
                setRoiValue((prev) => ({ ...prev, pricePerRun: e.target.value }));
                setRoiErrors((prev) => ({ ...prev, pricePerRun: "" }));
              }}
            />
            {roiErrors.pricePerRun && <p className="text-xs text-destructive">{roiErrors.pricePerRun}</p>}
          </div>
          <div className="space-y-2">
            <Label>{tr("ppl.registerActivate.roi.deployed.timeSavedPerRun", { defaultValue: "Time Saved Per Run" })}</Label>
            <Input
              placeholder={tr("ppl.registerActivate.roi.deployed.timeSavedPerRunPh", { defaultValue: "e.g., 12 minutes" })}
              value={roiValue.timeSavedPerRun}
              onChange={(e) => {
                setRoiValue((prev) => ({ ...prev, timeSavedPerRun: e.target.value }));
                setRoiErrors((prev) => ({ ...prev, timeSavedPerRun: "" }));
              }}
            />
            {roiErrors.timeSavedPerRun && <p className="text-xs text-destructive">{roiErrors.timeSavedPerRun}</p>}
          </div>
          <div className="space-y-2">
            <Label>
              {tr("ppl.registerActivate.roi.deployed.estimatedRunsPerMonth", { defaultValue: "Estimated Runs Per Month" })}
            </Label>
            <Input
              placeholder={tr("ppl.registerActivate.roi.deployed.estimatedRunsPerMonthPh", { defaultValue: "e.g., 15000" })}
              value={roiValue.estimatedRunsPerMonth}
              onChange={(e) => {
                setRoiValue((prev) => ({ ...prev, estimatedRunsPerMonth: e.target.value }));
                setRoiErrors((prev) => ({ ...prev, estimatedRunsPerMonth: "" }));
              }}
            />
            {roiErrors.estimatedRunsPerMonth && <p className="text-xs text-destructive">{roiErrors.estimatedRunsPerMonth}</p>}
          </div>
          <div className="space-y-2">
            <Label>
              {tr("ppl.registerActivate.roi.deployed.estimatedMonthlyPrice", { defaultValue: "Estimated Monthly Price" })}
            </Label>
            <Input
              placeholder={tr("ppl.registerActivate.roi.deployed.estimatedMonthlyPricePh", { defaultValue: "e.g., $2250" })}
              value={roiValue.estimatedMonthlyPrice}
              onChange={(e) => {
                setRoiValue((prev) => ({ ...prev, estimatedMonthlyPrice: e.target.value }));
                setRoiErrors((prev) => ({ ...prev, estimatedMonthlyPrice: "" }));
              }}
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
          <Tooltip>
            <TooltipTrigger asChild>
              <Info className="h-4 w-4 text-muted-foreground cursor-help" />
            </TooltipTrigger>
            <TooltipContent>
              <p>{tr("ppl.registerActivate.roi.currentBaselineInfo", { defaultValue: "Capture the expected return, savings, or efficiency gains from this agent." })}</p>
            </TooltipContent>
          </Tooltip>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>{tr("ppl.registerActivate.roi.deployed.monthlyManualCost", { defaultValue: "Monthly Manual Cost" })}</Label>
            <Input
              placeholder={tr("ppl.registerActivate.roi.deployed.monthlyManualCostPh", { defaultValue: "e.g., $75000" })}
              value={roiValue.monthlyManualCost}
              onChange={(e) => {
                setRoiValue((prev) => ({ ...prev, monthlyManualCost: e.target.value }));
                setRoiErrors((prev) => ({ ...prev, monthlyManualCost: "" }));
              }}
            />
            {roiErrors.monthlyManualCost && <p className="text-xs text-destructive">{roiErrors.monthlyManualCost}</p>}
          </div>
          <div className="space-y-2">
            <Label>{tr("ppl.registerActivate.roi.deployed.monthlyManualHours", { defaultValue: "Monthly Manual Hours" })}</Label>
            <Input
              placeholder={tr("ppl.registerActivate.roi.deployed.monthlyManualHoursPh", { defaultValue: "e.g., 3000 hours" })}
              value={roiValue.monthlyManualHours}
              onChange={(e) => {
                setRoiValue((prev) => ({ ...prev, monthlyManualHours: e.target.value }));
                setRoiErrors((prev) => ({ ...prev, monthlyManualHours: "" }));
              }}
            />
            {roiErrors.monthlyManualHours && <p className="text-xs text-destructive">{roiErrors.monthlyManualHours}</p>}
          </div>
        </div>
      </div>
    </>
  );
}

/** Read-only recap on the deployed agent Audience / validation step. */
export function RegisterActivateDeployedAgentValidationSummary({ basicInfo, tr, manifestFileName }) {
  if (!basicInfo) return null;
  const name = String(basicInfo.name || "").trim();
  const protocol = getDeployedCommunicationProtocol(basicInfo);
  const protocolSummary =
    protocol === DEPLOYED_AGENT_COMMUNICATION_PROTOCOL.MCP
      ? "MCP"
      : protocol === DEPLOYED_AGENT_COMMUNICATION_PROTOCOL.A2A
        ? "A2A"
        : "—";
  const authType = String(basicInfo.mcpAuthenticationType || "").trim();

  return (
    <Alert className="mb-4 border-primary/25 bg-primary/5">
      <AlertTitle className="text-sm font-semibold">
        {tr("ppl.registerActivate.deployedValidationSummary.title", { defaultValue: "Review before submit" })}
      </AlertTitle>
      <AlertDescription className="mt-2 space-y-1.5 text-xs text-muted-foreground">
        {name ? (
          <p>
            <span className="font-medium text-foreground">
              {tr("ppl.registerActivate.basic.agentName", { defaultValue: "Agent Name *" })}
            </span>
            {": "}
            {name}
          </p>
        ) : null}
        {hasUiYes && endpoint ? (
          <p>
            <span className="font-medium text-foreground">
              {tr("ppl.registerActivate.basic.deployedAgentEndpoint", { defaultValue: "Agent endpoint *" })}
            </span>
            {": "}
            <span className="break-all">{endpoint}</span>
          </p>
        ) : null}
        {hasUiNo ? (
          <p>
            <span className="font-medium text-foreground">
              {tr("ppl.registerActivate.basic.communicationProtocol", {
                defaultValue: "Communication Protocol",
              })}
            </span>
            {": "}
            {protocolSummary}
          </p>
        ) : null}
        {hasUiNo && isDeployedAgentA2aProtocol(basicInfo) && authType ? (
        <p>
          <span className="font-medium text-foreground">
            {tr("ppl.registerActivate.basic.communicationProtocol", {
              defaultValue: "Communication Protocol",
            })}
          </span>
          {": "}
          {protocolSummary}
        </p>
        {isDeployedAgentA2aProtocol(basicInfo) && authType ? (
          <p>
            <span className="font-medium text-foreground">
              {tr("ppl.registerActivate.basic.mcpAuthenticationType", { defaultValue: "Authentication Type" })}
            </span>
            {": "}
            {authType.replace(/_/g, " ")}
          </p>
        ) : null}
        {isDeployedAgentMcpProtocol(basicInfo) && authType ? (
          <p>
            <span className="font-medium text-foreground">
              {tr("ppl.registerActivate.basic.mcpAuthType", { defaultValue: "MCP authentication" })}
            </span>
            {": "}
            {authType.replace(/_/g, " ")}
          </p>
        ) : null}
        {isDeployedAgentA2aProtocol(basicInfo) && manifestFileName ? (
          <p>
            <span className="font-medium text-foreground">
              {tr("ppl.registerActivate.technical.uploadManifest", { defaultValue: "Upload Manifest File" })}
            </span>
            {": "}
            <span className="break-all">{manifestFileName}</span>
          </p>
        ) : null}
        {isDeployedAgentMcpProtocol(basicInfo) && basicInfo.mcpAgentJsonFileName ? (
          <p>
            <span className="font-medium text-foreground">
              {tr("ppl.registerActivate.basic.mcpJsonFile", { defaultValue: "MCP JSON" })}
            </span>
            {": "}
            <span className="break-all">{basicInfo.mcpAgentJsonFileName}</span>
          </p>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}

export function RegisterActivateDeployedAgentFields({ variant, tr, packagedEndpointSplit, ...rest }) {
  if (variant === "basic") {
    return <DeployedAgentBasicFields tr={tr} packagedEndpointSplit={packagedEndpointSplit} {...rest} />;
  }
  if (variant === "roi") {
    return <DeployedAgentRoiFields tr={tr} {...rest} />;
  }
  return null;
}
