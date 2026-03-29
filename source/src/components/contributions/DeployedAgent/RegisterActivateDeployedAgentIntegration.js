import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLazyQuery, useMutation } from "@apollo/client/react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ADD_AGENT_MUTATION } from "@/helpers/GraphQL/Mutations";
import { getDeployedManifestEndpoints } from "../../../helpers/deployedManifestMap";
import {
  buildDeployedValidateAgentManifest,
  combineDeployedAgentEndpoint,
  deployedMoneyToNumber,
  deployedTimeSavedToMinutes,
  deployedValidateAsStringList,
  isUuidString,
  newUuid,
  roundToOneDecimal,
} from "./deployedAgentRegistrationUtils";
import {
  addAgentBooleanFromBasicInfo,
  buildDeployedValidationMcpConfig,
  isDeployedAgentInvalidNoUiNoMcp,
  isDeployedAgentMcpBasicConfigIncomplete,
  isDeployedAgentMode,
} from "./registerActivateDeployedAgentHelpers";
import { VALIDATE_DEPLOYED_AGENT_QUERY } from "../../../helpers/GraphQL/Queries";

const DeployedAgentRegistrationContext = createContext(null);

const INITIAL_DIALOG = {
  variant: "default",
  title: "",
  description: "",
  bullets: [],
};

/** Minimal success lines: agent name + UI reachability (health) for Deployed validateAgent success. */
function deployedValidateSuccessSummaryBullets(agentName, healthStatus, tr) {
  const lines = [];
  if (agentName) {
    lines.push(
      tr("ppl.registerActivate.deployedUiValidate.agentNameLine", {
        defaultValue: "Agent name: {{name}}",
        name: agentName,
      })
    );
  }
  if (healthStatus) {
    lines.push(
      tr("ppl.registerActivate.deployedValidate.uiReachableStatus", {
        defaultValue: "UI reachable: {{status}}",
        status: healthStatus,
      })
    );
  }
  return lines;
}

function deployedValidationMcpPrecheckDialog(reason, tr) {
  switch (reason) {
    case "missing_mcp_json":
      return {
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.deployedNoUiValidate.missingMcpJson", {
          defaultValue: "Upload an MCP agent JSON file in Basic Info (Has UI = No).",
        }),
        bullets: [],
      };
    case "invalid_mcp_json":
      return {
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.deployedNoUiValidate.invalidMcpJson", {
          defaultValue: "MCP JSON could not be processed. Re-upload a valid file.",
        }),
        bullets: [],
      };
    case "invalid_mcp_structure":
      return {
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.deployedNoUiValidate.invalidMcpStructure", {
          defaultValue:
            "MCP JSON must include deployment.agentAsMCP.server.authentication and deployment.agentAsMCP.server.timeout (see download template).",
        }),
        bullets: [],
      };
    case "missing_jwt":
      return {
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.deployedNoUiValidate.missingJwt", {
          defaultValue: "Enter the JWT token under Authentication when JWT is selected.",
        }),
        bullets: [],
      };
    default:
      return {
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: tr("ppl.registerActivate.deployedNoUiValidate.genericPrecheck", {
          defaultValue: "Cannot build MCP validation payload. Check Basic Info and try again.",
        }),
        bullets: [],
      };
  }
}

export function useDeployedAgentRegistration({
  tr,
  toast,
  navigate,
  contributeBasePath,
  validateValidationTab,
  validateBasicTab,
  validateRoiTab,
  getContext,
}) {
  /** MCP validation passed when Has UI is no and agent is MCP. */
  const [deployedAgentValidatePassed, setDeployedAgentValidatePassed] = useState(false);
  /** validateAgent (deployed manifest) passed when Has UI is yes. */
  const [deployedUiValidatePassed, setDeployedUiValidatePassed] = useState(false);
  const [deployedValidateDialogOpen, setDeployedValidateDialogOpen] = useState(false);
  const [deployedValidateDialog, setDeployedValidateDialog] = useState(INITIAL_DIALOG);


  const [validateDeployedAgent, { loading: validateDeployedAgentLoading }] = useLazyQuery(VALIDATE_DEPLOYED_AGENT_QUERY, {
    fetchPolicy: "no-cache",
  });
  const [runAddAgent, { loading: addAgentLoading }] = useMutation(ADD_AGENT_MUTATION);

  const clearDeployedValidatePassed = useCallback(() => {
    setDeployedAgentValidatePassed(false);
    setDeployedUiValidatePassed(false);
  }, []);

  const resetDeployedAgentGraphqlState = useCallback(() => {
    setDeployedAgentValidatePassed(false);
    setDeployedUiValidatePassed(false);
    setDeployedValidateDialogOpen(false);
    setDeployedValidateDialog(INITIAL_DIALOG);
  }, []);

  const handleDeployedMcpValidate = useCallback(async () => {
    const ctxPre = getContext();
    if (ctxPre.selectedMode !== "deployed") return;
    if (ctxPre.basicInfo?.hasUI !== "no" || ctxPre.basicInfo?.isMcpAgent !== "yes") return;
    if (!validateBasicTab()) return;
    if (!validateValidationTab()) return;

    const mcpBuild = buildDeployedValidationMcpConfig(ctxPre.basicInfo);
    if (!mcpBuild.ok) {
      if (mcpBuild.reason === "skip") return;
      setDeployedAgentValidatePassed(false);
      const pre = deployedValidationMcpPrecheckDialog(mcpBuild.reason, tr);
      setDeployedValidateDialog({
        variant: "destructive",
        title: pre.title,
        description: pre.description,
        bullets: pre.bullets,
      });
      setDeployedValidateDialogOpen(true);
      toast({
        title: pre.title,
        description: pre.description,
        variant: "destructive",
      });
      return;
    }

    const { manifestData, basicInfo } = ctxPre;
    const { manifest, missing } = buildDeployedValidateAgentManifest(manifestData, basicInfo);
    if (!manifest) {
      setDeployedAgentValidatePassed(false);
      const desc = tr("ppl.registerActivate.deployedUiValidate.noManifest", {
        defaultValue: "Manifest data is missing or invalid. Load a manifest from the Technical tab.",
      });
      setDeployedValidateDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        bullets: [],
      });
      setDeployedValidateDialogOpen(true);
      toast({
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        variant: "destructive",
      });
      return;
    }
    if (missing?.length) {
      setDeployedAgentValidatePassed(false);
      const desc = tr("ppl.registerActivate.deployedUiValidate.incompleteManifest", {
        defaultValue: "Manifest is missing required fields for validation.",
      });
      setDeployedValidateDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        bullets: [],
      });
      setDeployedValidateDialogOpen(true);
      toast({
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        variant: "destructive",
      });
      return;
    }
    try {
      void JSON.stringify(manifest);
      void JSON.stringify(mcpBuild.mcpConfig);
    } catch {
      setDeployedAgentValidatePassed(false);
      const desc = tr("ppl.registerActivate.deployedNoUiValidate.badPayload", {
        defaultValue: "Could not serialize manifest or MCP config for validation.",
      });
      setDeployedValidateDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        bullets: [],
      });
      setDeployedValidateDialogOpen(true);
      toast({
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        variant: "destructive",
      });
      return;
    }
    try {
      const { data, error: gqlErr } = await validateDeployedAgent({
        variables: { input: { manifest, mcpConfig: mcpBuild.mcpConfig } },
      });
      if (gqlErr) {
        setDeployedAgentValidatePassed(false);
        const gqlMessages = (gqlErr.graphQLErrors || []).map((e) => e?.message).filter(Boolean);
        const msg =
          gqlMessages[0] ||
          gqlErr.message ||
          tr("ppl.registerActivate.deployedUiValidate.networkError", { defaultValue: "Request failed." });
        setDeployedValidateDialog({
          variant: "destructive",
          title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
          description: msg,
          bullets: [],
        });
        setDeployedValidateDialogOpen(true);
        toast({
          title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
          description: msg,
          variant: "destructive",
        });
        return;
      }
      const result = data?.validateAgent;
      if (!result || typeof result !== "object") {
        setDeployedAgentValidatePassed(false);
        setDeployedValidateDialog({
          variant: "destructive",
          title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
          description: tr("ppl.registerActivate.deployedUiValidate.emptyResponse", {
            defaultValue: "No response from validation service.",
          }),
          bullets: [],
        });
        setDeployedValidateDialogOpen(true);
        toast({
          title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
          description: tr("ppl.registerActivate.deployedUiValidate.emptyResponse", {
            defaultValue: "No response from validation service.",
          }),
          variant: "destructive",
        });
        return;
      }
      const statusCode = result?.statusCode;
      const statusMessage = String(result?.statusMessage || "").trim();
      const inner = result?.data && typeof result.data === "object" ? result.data : {};
      const validManifest = Boolean(inner.validManifest);
      const errList = deployedValidateAsStringList(inner.errors);
      const agentName = inner.agentName != null ? String(inner.agentName).trim() : "";
      const healthStatus = inner.healthStatus != null ? String(inner.healthStatus).trim() : "";
      const httpOk = Number(statusCode) === 200;
      const success = httpOk && validManifest && errList.length === 0;
      setDeployedAgentValidatePassed(success);
      if (success) {
        const desc =
          statusMessage ||
          tr("ppl.registerActivate.deployedUiValidate.successDesc", {
            defaultValue: "You can submit to register the deployed agent.",
          });
        setDeployedValidateDialog({
          variant: "success",
          title: tr("ppl.registerActivate.deployedNoUiValidate.successTitle", { defaultValue: "Agent validated successfully" }),
          description: desc,
          bullets: deployedValidateSuccessSummaryBullets(agentName, healthStatus, tr),
        });
        setDeployedValidateDialogOpen(true);
        toast({
          title: tr("ppl.registerActivate.deployedNoUiValidate.successTitle", { defaultValue: "Agent validated successfully" }),
          description: desc,
        });
        return;
      }
      const failDesc =
        statusMessage ||
        tr("ppl.registerActivate.deployedUiValidate.errorDesc", {
          defaultValue: "Validation did not succeed.",
        });
      setDeployedValidateDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: failDesc,
        bullets: [],
      });
      setDeployedValidateDialogOpen(true);
      toast({
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: failDesc,
        variant: "destructive",
      });
    } catch (e) {
      setDeployedAgentValidatePassed(false);
      const msg = tr("ppl.registerActivate.deployedUiValidate.unexpectedError", { defaultValue: "Something went wrong." });
      setDeployedValidateDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: msg,
        bullets: [],
      });
      setDeployedValidateDialogOpen(true);
      toast({
        title: tr("ppl.registerActivate.deployedNoUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: msg,
        variant: "destructive",
      });
    }
  }, [getContext, validateBasicTab, validateValidationTab, validateDeployedAgent, tr, toast]);

  const handleDeployedUiValidate = useCallback(async () => {
    const ctxPre = getContext();
    if (ctxPre.selectedMode !== "deployed") return;
    if (ctxPre.basicInfo?.hasUI !== "yes") return;
    if (!validateBasicTab()) return;
    if (!validateValidationTab()) return;
    const { manifestData, basicInfo } = ctxPre;
    const { manifest, missing } = buildDeployedValidateAgentManifest(manifestData, basicInfo);
    if (!manifest) {
      setDeployedUiValidatePassed(false);
      const desc = tr("ppl.registerActivate.deployedUiValidate.noManifest", {
        defaultValue: "Manifest data is missing or invalid. Load a manifest from the Technical tab.",
      });
      setDeployedValidateDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployedUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        bullets: [],
      });
      setDeployedValidateDialogOpen(true);
      toast({
        title: tr("ppl.registerActivate.deployedUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        variant: "destructive",
      });
      return;
    }
    if (missing?.length) {
      setDeployedUiValidatePassed(false);
      const desc = tr("ppl.registerActivate.deployedUiValidate.incompleteManifest", {
        defaultValue: "Manifest is missing required fields for validation.",
      });
      setDeployedValidateDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployedUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        bullets: [],
      });
      setDeployedValidateDialogOpen(true);
      toast({
        title: tr("ppl.registerActivate.deployedUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        variant: "destructive",
      });
      return;
    }
    try {
      void JSON.stringify(manifest);
    } catch {
      setDeployedUiValidatePassed(false);
      const desc = tr("ppl.registerActivate.deployedUiValidate.badPayload", {
        defaultValue: "Could not serialize manifest for validation.",
      });
      setDeployedValidateDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployedUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        bullets: [],
      });
      setDeployedValidateDialogOpen(true);
      toast({
        title: tr("ppl.registerActivate.deployedUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: desc,
        variant: "destructive",
      });
      return;
    }
    try {
      const { data, error: gqlErr } = await validateDeployedAgent({
        variables: { input: { manifest } },
      });
      if (gqlErr) {
        setDeployedUiValidatePassed(false);
        const gqlMessages = (gqlErr.graphQLErrors || []).map((e) => e?.message).filter(Boolean);
        const msg =
          gqlMessages[0] ||
          gqlErr.message ||
          tr("ppl.registerActivate.deployedUiValidate.networkError", { defaultValue: "Request failed." });
        setDeployedValidateDialog({
          variant: "destructive",
          title: tr("ppl.registerActivate.deployedUiValidate.errorTitle", { defaultValue: "Validation failed" }),
          description: msg,
          bullets: [],
        });
        setDeployedValidateDialogOpen(true);
        toast({
          title: tr("ppl.registerActivate.deployedUiValidate.errorTitle", { defaultValue: "Validation failed" }),
          description: msg,
          variant: "destructive",
        });
        return;
      }
      const result = data?.validateAgent;
      if (!result || typeof result !== "object") {
        setDeployedUiValidatePassed(false);
        setDeployedValidateDialog({
          variant: "destructive",
          title: tr("ppl.registerActivate.deployedUiValidate.errorTitle", { defaultValue: "Validation failed" }),
          description: tr("ppl.registerActivate.deployedUiValidate.emptyResponse", {
            defaultValue: "No response from validation service.",
          }),
          bullets: [],
        });
        setDeployedValidateDialogOpen(true);
        toast({
          title: tr("ppl.registerActivate.deployedUiValidate.errorTitle", { defaultValue: "Validation failed" }),
          description: tr("ppl.registerActivate.deployedUiValidate.emptyResponse", {
            defaultValue: "No response from validation service.",
          }),
          variant: "destructive",
        });
        return;
      }
      const statusCode = result?.statusCode;
      const statusMessage = String(result?.statusMessage || "").trim();
      const inner = result?.data && typeof result.data === "object" ? result.data : {};
      const validManifest = Boolean(inner.validManifest);
      const errList = deployedValidateAsStringList(inner.errors);
      const agentName = inner.agentName != null ? String(inner.agentName).trim() : "";
      const healthStatus = inner.healthStatus != null ? String(inner.healthStatus).trim() : "";
      const httpOk = Number(statusCode) === 200;
      const success = httpOk && validManifest && errList.length === 0;
      setDeployedUiValidatePassed(success);
      if (success) {
        const desc =
          statusMessage ||
          tr("ppl.registerActivate.deployedUiValidate.successDesc", {
            defaultValue: "You can submit to register the deployed agent.",
          });
        setDeployedValidateDialog({
          variant: "success",
          title: tr("ppl.registerActivate.deployedUiValidate.successTitle", { defaultValue: "Agent validated successfully" }),
          description: desc,
          bullets: deployedValidateSuccessSummaryBullets(agentName, healthStatus, tr),
        });
        setDeployedValidateDialogOpen(true);
        toast({
          title: tr("ppl.registerActivate.deployedUiValidate.successTitle", { defaultValue: "Agent validated successfully" }),
          description: desc,
        });
        return;
      }
      const failDesc =
        statusMessage ||
        tr("ppl.registerActivate.deployedUiValidate.errorDesc", {
          defaultValue: "Validation did not succeed.",
        });
      setDeployedValidateDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployedUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: failDesc,
        bullets: [],
      });
      setDeployedValidateDialogOpen(true);
      toast({
        title: tr("ppl.registerActivate.deployedUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: failDesc,
        variant: "destructive",
      });
    } catch (e) {
      setDeployedUiValidatePassed(false);
      const msg = tr("ppl.registerActivate.deployedUiValidate.unexpectedError", { defaultValue: "Something went wrong." });
      setDeployedValidateDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployedUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: msg,
        bullets: [],
      });
      setDeployedValidateDialogOpen(true);
      toast({
        title: tr("ppl.registerActivate.deployedUiValidate.errorTitle", { defaultValue: "Validation failed" }),
        description: msg,
        variant: "destructive",
      });
    }
  }, [getContext, validateBasicTab, validateValidationTab, validateDeployedAgent, tr, toast]);

  const handleDeployedSubmitContribution = useCallback(async () => {
      const ctx0 = getContext();
      if (ctx0.selectedMode !== "deployed") return;
      const hasUi = ctx0.basicInfo?.hasUI === "yes";
      if (hasUi && !deployedUiValidatePassed) return;
      if (!hasUi && ctx0.basicInfo?.isMcpAgent === "yes" && !deployedAgentValidatePassed) return;
      if (!validateBasicTab()) return;
      if (!validateRoiTab()) return;
      if (!validateValidationTab()) return;
      const ctx = ctx0;
      const {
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
      } = ctx;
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
      const createdBy = String(userEmail || userUsername || user || "").trim() || "unknown";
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
        assetId: assetIdForInput,
        runtime: "HostedMCP",
        deployed: false,
        hasUi: addAgentBooleanFromBasicInfo(basicInfo?.hasUI),
        agentasmcp: addAgentBooleanFromBasicInfo(basicInfo?.isMcpAgent),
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
          setDeployedUiValidatePassed(false);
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
  },
  [
    deployedAgentValidatePassed,
    deployedUiValidatePassed,
    getContext,
    runAddAgent,
    tr,
    toast,
    navigate,
    contributeBasePath,
    validateBasicTab,
    validateRoiTab,
    validateValidationTab,
  ]
);

  const handleDeployedValidateButtonClick = useCallback(() => {
    const ctx = getContext();
    if (ctx.selectedMode !== "deployed") return;
    if (!validateBasicTab()) return;
    if (!validateValidationTab()) return;
    if (ctx.basicInfo?.hasUI === "yes") {
      void handleDeployedUiValidate();
      return;
    }
    if (ctx.basicInfo?.isMcpAgent === "yes") {
      void handleDeployedMcpValidate();
    }
  }, [getContext, handleDeployedMcpValidate, handleDeployedUiValidate, validateBasicTab, validateValidationTab]);

  return {
    deployedAgentValidatePassed,
    deployedUiValidatePassed,
    validateDeployedAgentLoading,
    addAgentLoading,
    deployedValidateDialogOpen,
    setDeployedValidateDialogOpen,
    deployedValidateDialog,
    handleDeployedValidateButtonClick,
    handleDeployedSubmitContribution,
    clearDeployedValidatePassed,
    resetDeployedAgentGraphqlState,
  };
}

export function RegisterActivateDeployedAgentProvider({
  children,
  tr,
  toast,
  navigate,
  contributeBasePath,
  validateBasicTabRef,
  validateRoiTabRef,
  validateValidationTabRef,
  getContext,
  apiRef,
}) {
  const gql = useDeployedAgentRegistration({
    tr,
    toast,
    navigate,
    contributeBasePath,
    validateValidationTab: () => validateValidationTabRef.current?.(),
    validateBasicTab: () => validateBasicTabRef.current?.(),
    validateRoiTab: () => validateRoiTabRef.current?.(),
    getContext,
  });

  useEffect(() => {
    if (!apiRef) return;
    apiRef.current = {
      clearDeployedValidatePassed: gql.clearDeployedValidatePassed,
      resetDeployedAgentGraphqlState: gql.resetDeployedAgentGraphqlState,
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, gql.clearDeployedValidatePassed, gql.resetDeployedAgentGraphqlState]);

  const contextValue = useMemo(
    () => ({
      deployedAgentValidatePassed: gql.deployedAgentValidatePassed,
      deployedUiValidatePassed: gql.deployedUiValidatePassed,
      validateDeployedAgentLoading: gql.validateDeployedAgentLoading,
      addAgentLoading: gql.addAgentLoading,
      handleDeployedValidateButtonClick: gql.handleDeployedValidateButtonClick,
      handleDeployedSubmitContribution: gql.handleDeployedSubmitContribution,
    }),
    [
      gql.deployedAgentValidatePassed,
      gql.deployedUiValidatePassed,
      gql.validateDeployedAgentLoading,
      gql.addAgentLoading,
      gql.handleDeployedValidateButtonClick,
      gql.handleDeployedSubmitContribution,
    ]
  );

  return (
    <DeployedAgentRegistrationContext.Provider value={contextValue}>
      {children}
      <RegisterActivateDeployedAgentValidationDialog
        open={gql.deployedValidateDialogOpen}
        onOpenChange={gql.setDeployedValidateDialogOpen}
        dialog={gql.deployedValidateDialog}
        tr={tr}
      />
    </DeployedAgentRegistrationContext.Provider>
  );
}

export function RegisterActivateDeployedAgentValidationFooterButton({ tr, activeFormTab, selectedMode, basicInfo, fallback }) {
  const ctx = useContext(DeployedAgentRegistrationContext);
  const validationTabBlocked =
    Boolean(basicInfo) &&
    (isDeployedAgentInvalidNoUiNoMcp(basicInfo) || isDeployedAgentMcpBasicConfigIncomplete(basicInfo));
  const hasUi = basicInfo?.hasUI === "yes";
  const isMcpAgent = basicInfo?.isMcpAgent === "yes";
  if (!isDeployedAgentMode(selectedMode) || activeFormTab !== "validation" || !ctx) {
    return fallback;
  }
  const needsUiValidateFirst = hasUi && !ctx.deployedUiValidatePassed;
  const needsMcpValidateFirst = !hasUi && isMcpAgent && !ctx.deployedAgentValidatePassed;
  const showValidateFirst = needsUiValidateFirst || needsMcpValidateFirst;
  const validating =
    (needsUiValidateFirst && ctx.validateDeployedAgentLoading) ||
    (needsMcpValidateFirst && ctx.validateDeployedAgentLoading);
  return (
    <Button
      type="button"
      onClick={showValidateFirst ? ctx.handleDeployedValidateButtonClick : ctx.handleDeployedSubmitContribution}
      disabled={
        validationTabBlocked ||
        ctx.validateDeployedAgentLoading ||
        ctx.addAgentLoading
      }
    >
      {showValidateFirst
        ? validating
          ? tr("ppl.registerActivate.deployedValidate.validating", { defaultValue: "Validating..." })
          : tr("ppl.registerActivate.buttons.validate", { defaultValue: "Validate" })
        : ctx.addAgentLoading
          ? tr("ppl.registerActivate.deployedAddAgent.submitting", { defaultValue: "Submitting..." })
          : tr("ppl.registerActivate.buttons.submit", { defaultValue: "Submit" })}
    </Button>
  );
}

export function RegisterActivateDeployedAgentValidationDialog({ open, onOpenChange, dialog, tr }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className={dialog.variant === "destructive" ? "text-destructive" : ""}>{dialog.title}</DialogTitle>
          <DialogDescription className="text-foreground/90">{dialog.description}</DialogDescription>
        </DialogHeader>
        {dialog.bullets?.length > 0 && (
          <ul className="max-h-40 list-disc space-y-1 overflow-y-auto pl-4 text-sm text-muted-foreground">
            {dialog.bullets.map((line, idx) => (
              <li key={idx}>{line}</li>
            ))}
          </ul>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {tr("common.close", { defaultValue: "Close" })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
