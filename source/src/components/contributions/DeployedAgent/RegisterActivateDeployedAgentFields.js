import React, { useEffect, useRef } from "react";
import { Trash2, DollarSign, Clock, FileUp, Download, AlertTriangle } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import mcpAgentTemplate from "@/helpers/asset/files/mcp_agent_template.json";
import {
  DEPLOYED_AGENT_MCP_AUTH_TYPES,
  buildDeployedAgentMcpConfigurationPayload,
  isDeployedAgentInvalidNoUiNoMcp,
} from "./registerActivateDeployedAgentHelpers";
import { joinAppUrlAndInvocationRoute } from "../PackagedAgent/packagedAgentEndpointUtils";

const MCP_JSON_INPUT_ID = "deployed-mcp-agent-json-upload";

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
}) {
  const mcpJsonInputRef = useRef(null);
  const deployedAgentEndpointBackupRef = useRef("");

  useEffect(() => {
    if (basicInfo.hasUI === "no" && basicInfo.isMcpAgent === "") {
      setBasicInfo((prev) => (prev.isMcpAgent === "" ? { ...prev, isMcpAgent: "yes" } : prev));
    }
  }, [basicInfo.hasUI, basicInfo.isMcpAgent, setBasicInfo]);

  /** Packaged Agent: no MCP dropdown — keep internal isMcpAgent in sync for save/manifest payloads when Has UI = No. */
  useEffect(() => {
    if (packagedEndpointSplit && basicInfo.hasUI === "no" && basicInfo.isMcpAgent !== "yes") {
      setBasicInfo((prev) => ({ ...prev, isMcpAgent: "yes" }));
    }
  }, [packagedEndpointSplit, basicInfo.hasUI, basicInfo.isMcpAgent, setBasicInfo]);

  const clearMcpAuthenticationFields = () => ({
    mcpAuthenticationType: "",
    mcpBearerToken: "",
    mcpJwtToken: "",
    mcpUsername: "",
    mcpPassword: "",
    mcpOAuthClientId: "",
    mcpOAuthClientSecret: "",
    mcpOAuthTokenUrl: "",
  });

  const handleDownloadMcpTemplate = () => {
    const blob = new Blob([JSON.stringify(mcpAgentTemplate, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "mcp_agent_template.json";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleMcpJsonBrowse = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setBasicErrors((prev) => ({ ...prev, mcpAgentJson: "" }));
    try {
      const text = await file.text();
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch {
        setBasicInfo((prev) => ({
          ...prev,
          mcpAgentJsonFileName: file.name,
          mcpAgentJsonData: null,
        }));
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
        setBasicErrors((prev) => ({
          ...prev,
          mcpAgentJson: tr("ppl.registerActivate.basic.errors.mcpJsonInvalid", {
            defaultValue: "Invalid JSON. Please upload a valid JSON file.",
          }),
        }));
        return;
      }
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
    if (mcpJsonInputRef.current) {
      mcpJsonInputRef.current.value = "";
    }
  };

  return (
    <>
      <div className="space-y-2">
        <Label>{tr("ppl.registerActivate.basic.hasUI", { defaultValue: "Has UI *" })}</Label>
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
                  isMcpAgent: "yes",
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
                  isMcpAgent: "",
                  mcpAgentJsonFileName: "",
                  mcpAgentJsonData: null,
                  ...clearMcpAuthenticationFields(),
                };
              }
              const restoredEndpoint =
                deployedAgentEndpointBackupRef.current || String(prev.deployedAgentEndpoint || "").trim();
              return {
                ...prev,
                hasUI: value,
                deployedAgentEndpoint: restoredEndpoint,
                isMcpAgent: "",
                mcpAgentJsonFileName: "",
                mcpAgentJsonData: null,
                ...clearMcpAuthenticationFields(),
              };
            });
            setBasicErrors((prev) => ({
              ...prev,
              hasUI: "",
              deployedAgentEndpoint: "",
              isMcpAgent: "",
              mcpAgentJson: "",
              deployedAgentNoUiNoMcp: "",
              mcpAuthenticationType: "",
              mcpBearerToken: "",
              mcpJwtToken: "",
              mcpUsername: "",
              mcpPassword: "",
              mcpOAuthClientId: "",
              mcpOAuthClientSecret: "",
              mcpOAuthTokenUrl: "",
            }));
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
        {basicInfo.hasUI === "no" && (
          <p className="text-xs text-amber-700 dark:text-amber-500" role="status">
            {tr("ppl.registerActivate.basic.hasUiNoCanvasWarning", {
              defaultValue: "If HasUI is set to No, the contribution will not be included in the Canvas.",
            })}
          </p>
        )}
      </div>
      {basicInfo.hasUI === "yes" && packagedEndpointSplit && (
        <div className="space-y-2">
          <Label>
            {tr("ppl.registerActivate.basic.deployedAgentEndpoint", {
              defaultValue: "Agent endpoint *",
            })}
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
      {basicInfo.hasUI === "yes" && !packagedEndpointSplit && (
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
      {basicInfo.hasUI === "no" && (
        <>
          {!packagedEndpointSplit && (
            <>
              <div className="space-y-2">
                <Label>
                  {tr("ppl.registerActivate.basic.isMcpAgent", { defaultValue: "Is the agent an MCP?" })}
                </Label>
                <Select
                  value={basicInfo.isMcpAgent}
                  onValueChange={(value) => {
                    if (value !== "yes") {
                      setBasicInfo((prev) => ({
                        ...prev,
                        isMcpAgent: value,
                        mcpAgentJsonFileName: "",
                        mcpAgentJsonData: null,
                        ...clearMcpAuthenticationFields(),
                      }));
                      setBasicErrors((prev) => ({
                        ...prev,
                        isMcpAgent: "",
                        mcpAgentJson: "",
                        deployedAgentNoUiNoMcp: "",
                        mcpAuthenticationType: "",
                        mcpBearerToken: "",
                        mcpJwtToken: "",
                        mcpUsername: "",
                        mcpPassword: "",
                        mcpOAuthClientId: "",
                        mcpOAuthClientSecret: "",
                        mcpOAuthTokenUrl: "",
                      }));
                      if (mcpJsonInputRef.current) {
                        mcpJsonInputRef.current.value = "";
                      }
                      return;
                    }
                    setBasicInfo((prev) => ({ ...prev, isMcpAgent: value }));
                    setBasicErrors((prev) => ({
                      ...prev,
                      isMcpAgent: "",
                      mcpAgentJson: "",
                      deployedAgentNoUiNoMcp: "",
                    }));
                  }}
                >
                  <SelectTrigger className="bg-background w-full">
                    <SelectValue
                      placeholder={tr("ppl.registerActivate.basic.isMcpAgentPlaceholder", { defaultValue: "Select" })}
                    />
                  </SelectTrigger>
                  <SelectContent className="bg-card">
                    <SelectItem value="yes">{tr("ppl.registerActivate.basic.hasUI.yes", { defaultValue: "Yes" })}</SelectItem>
                    <SelectItem value="no">{tr("ppl.registerActivate.basic.hasUI.no", { defaultValue: "No" })}</SelectItem>
                  </SelectContent>
                </Select>
                {basicErrors.isMcpAgent && <p className="text-xs text-destructive">{basicErrors.isMcpAgent}</p>}
              </div>
              {isDeployedAgentInvalidNoUiNoMcp(basicInfo) && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>
                    {tr("ppl.registerActivate.basic.deployedInvalidConfigTitle", { defaultValue: "Invalid configuration" })}
                  </AlertTitle>
                  <AlertDescription>
                    {basicErrors.deployedAgentNoUiNoMcp ||
                      tr("ppl.registerActivate.basic.errors.deployedNoUiNoMcpInvalid", {
                        defaultValue:
                          "Without a UI you must register agent as an MCP, or enable Has UI. Choose “Yes” for “Is the agent an MCP?” or set Has UI to “Yes”.",
                      })}
                  </AlertDescription>
                </Alert>
              )}
            </>
          )}
          {(packagedEndpointSplit || basicInfo.isMcpAgent === "yes") && (
            <div className="space-y-2">
              {!packagedEndpointSplit && (
                <>
                  <div className="flex items-center justify-between">
                    <Label>{tr("ppl.registerActivate.basic.mcpJsonUpload", { defaultValue: "MCP agent JSON" })}</Label>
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
                          accept=".json,application/json"
                          onChange={handleMcpJsonBrowse}
                          className="hidden"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => document.getElementById(MCP_JSON_INPUT_ID)?.click()}
                        >
                          {tr("ppl.registerActivate.technical.browseFile", { defaultValue: "Browse File" })}
                        </Button>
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
                  {basicErrors.mcpAgentJson && <p className="text-xs text-destructive">{basicErrors.mcpAgentJson}</p>}
                </>
              )}
              <div className="space-y-2">
                <Label>
                  {tr("ppl.registerActivate.basic.mcpAuthenticationType", { defaultValue: "Authentication Type" })}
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
                    <SelectItem value={DEPLOYED_AGENT_MCP_AUTH_TYPES.OAUTH}>
                      {tr("ppl.registerActivate.basic.mcpAuth.oauth", { defaultValue: "OAuth" })}
                    </SelectItem>
                    <SelectItem value={DEPLOYED_AGENT_MCP_AUTH_TYPES.API_KEY}>
                      {tr("ppl.registerActivate.basic.mcpAuth.bearerToken", { defaultValue: "Bearer Token" })}
                    </SelectItem>
                    <SelectItem value={DEPLOYED_AGENT_MCP_AUTH_TYPES.JWT}>
                      {tr("ppl.registerActivate.basic.mcpAuth.jwt", { defaultValue: "JWT" })}
                    </SelectItem>
                    <SelectItem value={DEPLOYED_AGENT_MCP_AUTH_TYPES.BASIC}>
                      {tr("ppl.registerActivate.basic.mcpAuth.basic", { defaultValue: "Basic" })}
                    </SelectItem>
                  </SelectContent>
                </Select>
                {basicErrors.mcpAuthenticationType && (
                  <p className="text-xs text-destructive">{basicErrors.mcpAuthenticationType}</p>
                )}
              </div>
              {basicInfo.mcpAuthenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.API_KEY && (
                <div className="space-y-2">
                  <Label>{tr("ppl.registerActivate.basic.mcpBearerToken", { defaultValue: "Bearer Token *" })}</Label>
                  <Input
                    type="password"
                    autoComplete="off"
                    className="h-10 w-full min-w-0 font-mono text-xs sm:text-sm"
                    value={basicInfo.mcpBearerToken}
                    onChange={(e) => {
                      setBasicInfo((prev) => ({ ...prev, mcpBearerToken: e.target.value }));
                      setBasicErrors((prev) => ({ ...prev, mcpBearerToken: "" }));
                    }}
                    placeholder={tr("ppl.registerActivate.basic.mcpBearerTokenPh", { defaultValue: "Enter bearer token" })}
                  />
                  {basicErrors.mcpBearerToken && (
                    <p className="text-xs text-destructive">{basicErrors.mcpBearerToken}</p>
                  )}
                </div>
              )}
              {basicInfo.mcpAuthenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.JWT && (
                <div className="space-y-2">
                  <Label>{tr("ppl.registerActivate.basic.mcpJwtToken", { defaultValue: "JWT *" })}</Label>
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
                    <Label>{tr("ppl.registerActivate.basic.mcpOAuthClientId", { defaultValue: "Client ID *" })}</Label>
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
                    <Label>{tr("ppl.registerActivate.basic.mcpOAuthClientSecret", { defaultValue: "Client Secret *" })}</Label>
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
                    <Label>{tr("ppl.registerActivate.basic.mcpOAuthTokenUrl", { defaultValue: "Token URL *" })}</Label>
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
                </div>
              )}
              {basicInfo.mcpAuthenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.BASIC && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>{tr("ppl.registerActivate.basic.mcpUsername", { defaultValue: "Username *" })}</Label>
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
                    <Label>{tr("ppl.registerActivate.basic.mcpPassword", { defaultValue: "Password *" })}</Label>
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
        </>
      )}
      <div className="space-y-2">
        <Label>
          {tr("ppl.registerActivate.basic.capabilitiesDeployed", { defaultValue: "Capabilities *" })}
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
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>{tr("ppl.registerActivate.roi.deployed.pricePerRun", { defaultValue: "Price Per Run *" })}</Label>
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
            <Label>{tr("ppl.registerActivate.roi.deployed.timeSavedPerRun", { defaultValue: "Time Saved Per Run *" })}</Label>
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
              {tr("ppl.registerActivate.roi.deployed.estimatedRunsPerMonth", { defaultValue: "Estimated Runs Per Month *" })}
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
              {tr("ppl.registerActivate.roi.deployed.estimatedMonthlyPrice", { defaultValue: "Estimated Monthly Price *" })}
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
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>{tr("ppl.registerActivate.roi.deployed.monthlyManualCost", { defaultValue: "Monthly Manual Cost *" })}</Label>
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
            <Label>{tr("ppl.registerActivate.roi.deployed.monthlyManualHours", { defaultValue: "Monthly Manual Hours *" })}</Label>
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

export function RegisterActivateDeployedAgentFields({ variant, tr, packagedEndpointSplit, ...rest }) {
  if (variant === "basic") {
    return <DeployedAgentBasicFields tr={tr} packagedEndpointSplit={packagedEndpointSplit} {...rest} />;
  }
  if (variant === "roi") {
    return <DeployedAgentRoiFields tr={tr} {...rest} />;
  }
  return null;
}

function authTypeLabel(t, tr) {
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.OAUTH) {
    return tr("ppl.registerActivate.basic.mcpAuth.oauth", { defaultValue: "OAuth" });
  }
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.API_KEY) {
    return tr("ppl.registerActivate.basic.mcpAuth.bearerToken", { defaultValue: "Bearer Token" });
  }
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.JWT) {
    return tr("ppl.registerActivate.basic.mcpAuth.jwt", { defaultValue: "JWT" });
  }
  if (t === DEPLOYED_AGENT_MCP_AUTH_TYPES.BASIC) {
    return tr("ppl.registerActivate.basic.mcpAuth.basic", { defaultValue: "Basic" });
  }
  return "—";
}

/** Read-only recap of deployed MCP + auth for the validation step (API-ready payload preview). */
export function RegisterActivateDeployedAgentValidationSummary({ basicInfo, tr }) {
  const mcpPayload = buildDeployedAgentMcpConfigurationPayload(basicInfo);
  const mask = (v) => (String(v || "").trim() ? "••••••••" : "—");

  return (
    <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-4">
      <h3 className="text-sm font-semibold text-foreground">
        {tr("ppl.registerActivate.deployedValidationSummary.title", { defaultValue: "Deployed agent configuration" })}
      </h3>
      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">
            {tr("ppl.registerActivate.basic.hasUI", { defaultValue: "Has UI" })}
          </dt>
          <dd className="font-medium">
            {basicInfo.hasUI === "yes"
              ? tr("ppl.registerActivate.basic.hasUI.yes", { defaultValue: "Yes" })
              : basicInfo.hasUI === "no"
                ? tr("ppl.registerActivate.basic.hasUI.no", { defaultValue: "No" })
                : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">
            {tr("ppl.registerActivate.basic.isMcpAgent", { defaultValue: "Is the agent an MCP?" })}
          </dt>
          <dd className="font-medium">
            {basicInfo.isMcpAgent === "yes"
              ? tr("ppl.registerActivate.basic.hasUI.yes", { defaultValue: "Yes" })
              : basicInfo.isMcpAgent === "no"
                ? tr("ppl.registerActivate.basic.hasUI.no", { defaultValue: "No" })
                : "—"}
          </dd>
        </div>
      </dl>
      {isDeployedAgentInvalidNoUiNoMcp(basicInfo) && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>
            {tr("ppl.registerActivate.basic.deployedInvalidConfigTitle", { defaultValue: "Invalid configuration" })}
          </AlertTitle>
          <AlertDescription>
            {tr("ppl.registerActivate.basic.errors.deployedNoUiNoMcpInvalid", {
              defaultValue:
                "Without a UI you must register as an MCP agent, or enable Has UI. Adjust Basic Info before validating.",
            })}
          </AlertDescription>
        </Alert>
      )}
      {mcpPayload && (
        <>
          <Separator />
          <p className="text-xs font-medium text-muted-foreground">
            {tr("ppl.registerActivate.deployedValidationSummary.mcpApiPayload", {
              defaultValue: "MCP registration payload (for API)",
            })}
          </p>
          <dl className="grid gap-2 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">
                {tr("ppl.registerActivate.basic.mcpAuthenticationType", { defaultValue: "Authentication Type" })}
              </dt>
              <dd className="space-y-0.5">
                <span className="font-medium">{authTypeLabel(mcpPayload.authenticationType, tr)}</span>
                <span className="block font-mono text-xs text-muted-foreground">{mcpPayload.authenticationType || "—"}</span>
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">
                {tr("ppl.registerActivate.deployedValidationSummary.mcpJson", { defaultValue: "MCP JSON" })}
              </dt>
              <dd>{mcpPayload.mcpAgentJson ? tr("common.loaded", { defaultValue: "Loaded" }) : "—"}</dd>
            </div>
            {mcpPayload.authenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.API_KEY && (
              <div className="sm:col-span-2">
                <dt className="text-muted-foreground">
                  {tr("ppl.registerActivate.basic.mcpBearerToken", { defaultValue: "Bearer Token" })}
                </dt>
                <dd>{mask(mcpPayload.credentials?.apiKey)}</dd>
              </div>
            )}
            {mcpPayload.authenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.JWT && (
              <div className="sm:col-span-2">
                <dt className="text-muted-foreground">
                  {tr("ppl.registerActivate.basic.mcpJwtToken", { defaultValue: "JWT" })}
                </dt>
                <dd>{mask(mcpPayload.credentials?.jwtToken)}</dd>
              </div>
            )}
            {mcpPayload.authenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.OAUTH && (
              <>
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">
                    {tr("ppl.registerActivate.basic.mcpOAuthClientId", { defaultValue: "Client ID" })}
                  </dt>
                  <dd className="break-all">{mcpPayload.credentials?.clientId || "—"}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">
                    {tr("ppl.registerActivate.basic.mcpOAuthClientSecret", { defaultValue: "Client Secret" })}
                  </dt>
                  <dd>{mask(mcpPayload.credentials?.clientSecret)}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">
                    {tr("ppl.registerActivate.basic.mcpOAuthTokenUrl", { defaultValue: "Token URL" })}
                  </dt>
                  <dd className="break-all">{mcpPayload.credentials?.tokenUrl || "—"}</dd>
                </div>
              </>
            )}
            {mcpPayload.authenticationType === DEPLOYED_AGENT_MCP_AUTH_TYPES.BASIC && (
              <>
                <div>
                  <dt className="text-muted-foreground">
                    {tr("ppl.registerActivate.basic.mcpUsername", { defaultValue: "Username" })}
                  </dt>
                  <dd className="break-all">{mcpPayload.credentials?.username || "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">
                    {tr("ppl.registerActivate.basic.mcpPassword", { defaultValue: "Password" })}
                  </dt>
                  <dd>{mask(mcpPayload.credentials?.password)}</dd>
                </div>
              </>
            )}
          </dl>
        </>
      )}
    </div>
  );
}
