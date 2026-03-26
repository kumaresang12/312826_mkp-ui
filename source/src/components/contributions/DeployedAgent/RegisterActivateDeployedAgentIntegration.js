import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLazyQuery, useMutation } from "@apollo/client/react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { VALIDATE_DEPLOYED_AGENT_QUERY } from "@/helpers/GraphQL/Queries";
import { ADD_AGENT_MUTATION } from "@/helpers/GraphQL/Mutations";
import { getDeployedManifestEndpoints } from "../../../helpers/deployedManifestMap";
import {
  buildDeployedValidateAgentManifest,
  combineDeployedAgentEndpoint,
  deployedMoneyToNumber,
  deployedTimeSavedToMinutes,
  deployedValidateAsStringList,
  formatDeployedChatResponseSnippet,
  isUuidString,
  newUuid,
  roundToOneDecimal,
} from "./deployedAgentRegistrationUtils";
import {
  isDeployedAgentInvalidNoUiNoMcp,
  isDeployedAgentMcpBasicConfigIncomplete,
  isDeployedAgentMode,
} from "./registerActivateDeployedAgentHelpers";

const DeployedAgentRegistrationContext = createContext(null);

const INITIAL_DIALOG = {
  variant: "default",
  title: "",
  description: "",
  bullets: [],
  chatMarkdown: "",
};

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
  const [deployedAgentValidatePassed, setDeployedAgentValidatePassed] = useState(false);
  const [deployedValidateDialogOpen, setDeployedValidateDialogOpen] = useState(false);
  const [deployedValidateDialog, setDeployedValidateDialog] = useState(INITIAL_DIALOG);

  const [runAddAgent, { loading: addAgentLoading }] = useMutation(ADD_AGENT_MUTATION);
  const [validateDeployedAgent, { loading: validateDeployedAgentLoading }] = useLazyQuery(VALIDATE_DEPLOYED_AGENT_QUERY, {
    fetchPolicy: "no-cache",
  });

  const clearDeployedValidatePassed = useCallback(() => {
    setDeployedAgentValidatePassed(false);
  }, []);

  const resetDeployedAgentGraphqlState = useCallback(() => {
    setDeployedAgentValidatePassed(false);
    setDeployedValidateDialogOpen(false);
    setDeployedValidateDialog(INITIAL_DIALOG);
  }, []);

  const showMcpAgentDemoValidated = useCallback(() => {
    setDeployedAgentValidatePassed(true);
    setDeployedValidateDialog({
      variant: "success",
      title: tr("ppl.registerActivate.deployedMcpDemo.successTitle", { defaultValue: "Agent validated successfully" }),
      description: tr("ppl.registerActivate.deployedMcpDemo.successDesc", {
        defaultValue:
          "Your deployed MCP agent has been validated successfully.",
      }),
      bullets: [
        tr("ppl.registerActivate.deployedMcpDemo.bulletMcp", {
          defaultValue: "MCP agent flag: validated (demo mode).",
        }),
      ],
      chatMarkdown: "",
    });
    setDeployedValidateDialogOpen(true);
    toast({
      title: tr("ppl.registerActivate.deployedMcpDemo.toastTitle", { defaultValue: "Validation complete" }),
      description: tr("ppl.registerActivate.deployedMcpDemo.toastDesc", {
        defaultValue: "The agent is marked as validated. Use Submit to continue.",
      }),
    });
  }, [tr, toast]);

  const handleDeployedAgentValidate = useCallback(async () => {
    const ctxPre = getContext();
    if (ctxPre.selectedMode !== "deployed") return;
    if (!validateValidationTab()) return;
    const { manifestData, basicInfo } = ctxPre;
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
  }, [getContext, tr, toast, validateDeployedAgent, validateValidationTab]);

  const handleDeployedSubmitContribution = useCallback(async () => {
      if (!deployedAgentValidatePassed) return;
      const ctx0 = getContext();
      if (ctx0.selectedMode !== "deployed") return;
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
  },
  [deployedAgentValidatePassed, getContext, runAddAgent, tr, toast, navigate, contributeBasePath, validateBasicTab, validateRoiTab, validateValidationTab]
);

  const handleDeployedValidateButtonClick = useCallback(() => {
    const ctx = getContext();
    if (ctx.selectedMode !== "deployed") return;
    if (!validateBasicTab()) return;
    if (!validateValidationTab()) return;
    if (ctx.basicInfo?.hasUI === "no" && ctx.basicInfo?.isMcpAgent === "yes") {
      showMcpAgentDemoValidated();
      return;
    }
    handleDeployedAgentValidate();
  }, [getContext, handleDeployedAgentValidate, validateBasicTab, validateValidationTab, showMcpAgentDemoValidated]);

  return {
    deployedAgentValidatePassed,
    validateDeployedAgentLoading,
    addAgentLoading,
    deployedValidateDialogOpen,
    setDeployedValidateDialogOpen,
    deployedValidateDialog,
    handleDeployedAgentValidate,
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
      validateDeployedAgentLoading: gql.validateDeployedAgentLoading,
      addAgentLoading: gql.addAgentLoading,
      handleDeployedValidateButtonClick: gql.handleDeployedValidateButtonClick,
      handleDeployedSubmitContribution: gql.handleDeployedSubmitContribution,
    }),
    [
      gql.deployedAgentValidatePassed,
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
  if (!isDeployedAgentMode(selectedMode) || activeFormTab !== "validation" || !ctx) {
    return fallback;
  }
  return (
    <Button
      type="button"
      onClick={
        ctx.deployedAgentValidatePassed ? ctx.handleDeployedSubmitContribution : ctx.handleDeployedValidateButtonClick
      }
      disabled={
        ctx.validateDeployedAgentLoading ||
        (ctx.deployedAgentValidatePassed && ctx.addAgentLoading) ||
        validationTabBlocked
      }
    >
      {ctx.deployedAgentValidatePassed
        ? ctx.addAgentLoading
          ? tr("ppl.registerActivate.deployedAddAgent.submitting", { defaultValue: "Submitting..." })
          : tr("ppl.registerActivate.buttons.submit", { defaultValue: "Submit" })
        : ctx.validateDeployedAgentLoading
          ? tr("ppl.registerActivate.deployedValidate.validating", { defaultValue: "Validating..." })
          : tr("ppl.registerActivate.buttons.validate", { defaultValue: "Validate" })}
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
        {dialog.chatMarkdown ? (
          <div className="max-h-48 overflow-y-auto rounded-md border bg-muted/20 p-3 text-xs">
            <ReactMarkdown>{dialog.chatMarkdown}</ReactMarkdown>
          </div>
        ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {tr("common.close", { defaultValue: "Close" })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
