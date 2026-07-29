import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLazyQuery, useMutation, useQuery } from "@apollo/client/react";
import { CheckCircle2, XCircle, AlertTriangle, Clock, Search, Filter, Eye, FileCheck, Rocket, Server, Loader2, X ,Play} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { fetchAssetTypesQuery, fetchContributionCount, fetchContributions, fetchContributionSkill, fetchMcpContributions, fetchPluginContributions, fetchValidatorStatusQuery, fetchRuntimesQuery, FETCH_DATA_PRODUCT_CONTRIBUTIONS } from "@/helpers/GraphQL/Queries";
import { approveContribution, rejectContribution, needsChangesContribution, updateMcpStatusContribution, activateMcpContribution, activateAgentContribution, approveSkillContribution, rejectSkillContribution, needsChangesSkillContribution, activateSkillContribution, approvePluginContribution, rejectPluginContribution, needsChangesPluginContribution, activatePluginContribution, UPDATE_DATA_PRODUCT_CONTRIBUTION_STATUS, ACTIVATE_DATA_PRODUCT_CONTRIBUTION } from "@/helpers/GraphQL/Mutations";
import { useSelector, useDispatch } from "react-redux";
import { getContributionTypeLabel } from "@/data/contributions";
import { AGENT_ADD_MANIFEST_TO_VECTOR_STORE, DEPLOYED_AGENT_UPDATE_APPROVE_STATUS, Manifest_Language_Translation, PACKAGED_AGENT_DEPLOYMENT, PACKAGED_AGENT_UPDATE_APPROVE_STATUS, PACKAGED_AGENT_UPDATE_PUBLISH_STATUS } from "../../helpers/GraphQL/Mutations";
import { FETCH_AGENT_AUTHENTICATIONS } from "../../helpers/GraphQL/Queries";
import { languageOptions } from "@/data/accenturePplAgents";
import AgentChatCanvas1 from "@/components/ppl/AgentChatCanvas1";
import { runAgentFlow } from "@/helpers/runAgentFlow";
// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

/**
 * @typedef {'pending' | 'approved' | 'rejected' | 'needs_changes'} ReviewStatus
 * @typedef {'pending' | 'deploying' | 'completed' | 'failed'} DeploymentStatus
 * @typedef {'passed' | 'warning' | 'failed'} CheckStatus
 *
 * @typedef {Object} ValidationCheck
 * @property {string} field
 * @property {CheckStatus} status
 * @property {string} message
 * @property {string} category
 * @property {string=} suggestion
 * @property {boolean=} autoFixable
 *
 * @typedef {Object} ReviewItem
 * @property {string} id
 * @property {string} agentName
 * @property {string} contributor
 * @property {string} department
 * @property {string} submittedAt
 * @property {ReviewStatus} status
 * @property {string} type
 * @property {number} complianceScore
 * @property {'low' | 'medium' | 'high'} riskLevel
 * @property {DeploymentStatus=} deploymentStatus
 * @property {string=} deploymentRuntime
 * @property {ValidationCheck[]} checks
 */

const statusConfig = {
  pending: { labelKey: 'ppl.validation.reviewStatus.pending', defaultLabel: 'Pending Review', variant: 'outline', icon: Clock },
  approved: { labelKey: 'ppl.validation.reviewStatus.approved', defaultLabel: 'Approved', variant: 'default', icon: CheckCircle2 },
  rejected: { labelKey: 'ppl.validation.reviewStatus.rejected', defaultLabel: 'Rejected', variant: 'destructive', icon: XCircle },
  needs_changes: { labelKey: 'ppl.validation.reviewStatus.needs_changes', defaultLabel: 'Needs Changes', variant: 'secondary', icon: AlertTriangle },
};

const deploymentStatusConfig = {
  pending: { labelKey: 'ppl.validation.deploymentStatus.pending', defaultLabel: 'Pending', color: 'text-amber-500 bg-amber-500/10', icon: Clock },
  deploying: { labelKey: 'ppl.validation.deploymentStatus.deploying', defaultLabel: 'Deploying', color: 'text-blue-500 bg-blue-500/10', icon: Loader2 },
  completed: { labelKey: 'ppl.validation.deploymentStatus.completed', defaultLabel: 'Deployed', color: 'text-emerald-500 bg-emerald-500/10', icon: CheckCircle2 },
  failed: { labelKey: 'ppl.validation.deploymentStatus.failed', defaultLabel: 'Failed', color: 'text-destructive bg-destructive/10', icon: XCircle },
};
const normalizeBackendStatus = (value) => String(value || "").toLowerCase().replace(/[\s-]+/g, "_");
/** Deployed agent row in review (shows a disabled Activate alongside review actions). */
const isDeployedAgentType = (item) => (
  String(item?.assetType || "").trim().toLowerCase() === "agent" &&
  String(item?.agentType ?? "").trim().toLowerCase() === "deployed"
);
const isDeployedAgentInReview = (item) => {
  if (item?.backendStatus !== "in_review") return false;
  return isDeployedAgentType(item);
};
const isPackagedAgentType = (item) => {
  const t = String(item?.agentType ?? "").toLowerCase();
  return t === "packaged" || t === "packagedagent";
};
const isSourceCodeAgentType = (item) => (
  String(item?.assetType || "").trim().toLowerCase() === "agent" &&
  String(item?.agentType ?? "").trim().toLowerCase().includes("source")
);
const mapBackendStatusToReviewStatus = (backendStatus) => {
  if (backendStatus === "in_review") return "pending";
  if (backendStatus === "approved") return "approved";
  if (backendStatus === "rejected") return "rejected";
  if (backendStatus === "needs_changes") return "needs_changes";
  return "pending";
};
const mapValidatorStatusToCheckStatus = (validatorStatus) => {
  const normalized = String(validatorStatus || "").toLowerCase();
  if (normalized.includes("pass") || normalized.includes("approved") || normalized.includes("validated") || normalized.includes("completed")) return "passed";
  if (normalized.includes("fail") || normalized.includes("reject") || normalized.includes("error")) return "failed";
  return "warning";
};
const deriveSkillCheckStatus = (skillSignal, backendStatus) => {
  const normalizedSignal = String(skillSignal || "").trim().toLowerCase();
  if (normalizedSignal.includes("fail") || normalizedSignal.includes("reject") || normalizedSignal.includes("error")) {
    return "failed";
  }
  if (
    normalizedSignal.includes("pass") ||
    normalizedSignal.includes("approved") ||
    normalizedSignal.includes("validated") ||
    normalizedSignal.includes("completed") ||
    normalizedSignal.includes("success")
  ) {
    return "passed";
  }
  // Business rule: by the time a skill appears in review, validation has passed
  // unless backend explicitly reports a failure.
  const normalizedBackendStatus = String(backendStatus || "").trim().toLowerCase();
  if (["in_review", "approved", "needs_changes", "rejected"].includes(normalizedBackendStatus)) {
    return "passed";
  }
  return "passed";
};
const getRiskLevelFromBackendStatus = (backendStatus) => {
  if (backendStatus === "in_review") return "medium";
  if (backendStatus === "approved") return "low";
  if (backendStatus === "rejected") return "high";
  return "medium";
};
const deriveGenericCheckStatusFromBackend = (backendStatus) => {
  const normalized = String(backendStatus || "").trim().toLowerCase();
  if (normalized === "rejected" || normalized === "failed") return "failed";
  if (normalized === "needs_changes") return "warning";
  return "passed";
};
const getStatusesForFetchContributions = (statusFilter) => {
  if (statusFilter === "pending") return ["in_review"];
  if (statusFilter === "approved") return ["approved"];
  if (statusFilter === "rejected") return ["rejected"];
  if (statusFilter === "needs_changes") return ["needs_changes"];
  return ["in_review", "approved", "rejected", "needs_changes"];
};
const getStatusesForFetchMcpContributions = (statusFilter) => {
  if (statusFilter === "pending") return ["in_review"];
  if (statusFilter === "approved") return ["approved"];
  if (statusFilter === "rejected") return ["rejected"];
  if (statusFilter === "needs_changes") return ["needs_changes"];
  return ["in_review", "approved", "rejected", "needs_changes"];
};
const REVIEW_ALL_STATUSES = ["in_review", "approved", "rejected", "needs_changes"];
const getComplianceScoreFromReviewStatus = (reviewStatus) => {
  if (reviewStatus === "approved") return 100;
  if (reviewStatus === "pending") return 50;
  if (reviewStatus === "rejected") return 0;
  return 0;
};
const normalizeContributionType = (value) => String(value || "").toLowerCase().replace(/[\s-]+/g, "_");
const getContributionTypeDisplayLabel = (value, tr) => {
  const normalizedType = normalizeContributionType(value);
  if (normalizedType === "platform_specific" || normalizedType === "platformspecific") {
    return tr("ppl.registerActivate.dashboard.contributionTypes.platform_specific", { defaultValue: "Platform Specific" });
  }
  if (normalizedType === "generic") {
    return tr("ppl.registerActivate.dashboard.contributionTypes.generic", { defaultValue: "Generic" });
  }
  return tr(`ppl.registerActivate.dashboard.contributionTypes.${normalizedType}`, {
    defaultValue: getContributionTypeLabel(normalizedType) || String(value || "—"),
  });
};
const normalizeRoleValue = (role) => {
  if (typeof role === "string") return role.trim().toLowerCase();
  if (role && typeof role === "object") {
    return String(role.role || role.name || role.authority || role.value || "")
      .trim()
      .toLowerCase();
  }
  return "";
};
const hasMarketplaceScopedRole = (role, roleName) => {
  const normalized = normalizeRoleValue(role);
  return normalized === roleName;
};
const getValidationBadgeClass = (status) => {
  if (status === "passed") {
    return "text-emerald-500 border-emerald-500/30 bg-emerald-500/10";
  }
  if (status === "failed") {
    return "text-destructive border-destructive/30 bg-destructive/10";
  }
  return "text-amber-500 border-amber-500/30 bg-amber-500/10";
};
const getValidationStatusLabel = (status, tr) => {
  if (status === "passed") {
    return tr("common.passed", { defaultValue: "Passed" });
  }
  if (status === "failed") {
    return tr("ppl.agentDetails.complianceStatus.failed", { defaultValue: "Failed" });
  }
  return tr("common.warning", { defaultValue: "Warning" });
};

const normalizeValue = (value) => String(value || "").trim().toLowerCase();
const normalizeBoolean = (value) => {
  if (typeof value === "boolean") return value;
  const normalized = normalizeValue(value);
  return normalized === "true" || normalized === "1" || normalized === "yes";
};
const parseRuntimeInputRegistrationDetails = (rawValue, depth = 0) => {
  if (depth > 20) return null;
  if (rawValue == null) return null;
  if (typeof rawValue === "string") {
    const trimmed = rawValue.trim();
    if (!trimmed) return null;
    try {
      return parseRuntimeInputRegistrationDetails(JSON.parse(trimmed), depth + 1);
    } catch {
      return null;
    }
  }
  if (typeof rawValue === "object" && !Array.isArray(rawValue)) {
    return rawValue;
  }
  return null;
};
const getRuntimeImageSecret = (runtime) => {
  const parsed = parseRuntimeInputRegistrationDetails(runtime?.runtimeInputRegistrationDetails);
  const regcredName = String(
    parsed?.imagesecret ??
    parsed?.imageSecret ??
    parsed?.image_secret ??
    ""
  ).trim();
  return regcredName;
};

const ActivateModal = ({ item, runtimeOptions, runtimesLoading, deploying, onClose, onDeploy }) => {
  const [selectedRuntime, setSelectedRuntime] = useState(null);
  const { t: tr } = useTranslation();
  const normalizedExpectedRuntime = normalizeValue(item?.runtimeName);
  const hasExactRuntime = runtimeOptions.some((runtime) => normalizeValue(runtime?.runtimeName) === normalizedExpectedRuntime);
  useEffect(() => {
    if (!normalizedExpectedRuntime) {
      setSelectedRuntime(null);
      return;
    }
    const matchedRuntime = runtimeOptions.find((runtime) => normalizeValue(runtime?.runtimeName) === normalizedExpectedRuntime);
    const matchedRuntimeId = matchedRuntime ? String(matchedRuntime?.runtimeId ?? matchedRuntime?.runtimeName ?? "") : "";
    setSelectedRuntime(matchedRuntimeId || null);
  }, [runtimeOptions, normalizedExpectedRuntime]);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
        className="relative bg-card rounded-2xl shadow-2xl w-full max-w-lg max-h-[80vh] overflow-hidden border border-border flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Rocket className="h-4 w-4 text-primary" />
              {tr("ppl.validation.activateModal.title", { defaultValue: "Activate" })}
            </h2>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {tr("ppl.validation.activateModal.subtitle", {
                defaultValue: 'Select a runtime to deploy "{{name}}"',
                name: item.agentName,
              })}
            </p>
          </div>
          <button onClick={onClose} className="h-8 w-8 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground"><X className="h-4 w-4" /></button>
        </div>
        <div className="px-6 py-5 space-y-4 overflow-y-auto">
          <p className="text-xs font-medium text-muted-foreground">
            {tr("ppl.validation.activateModal.availableRuntimes", {
              defaultValue: "Available Runtime Registrations (Integration Hubs)",
            })}
          </p>
          {runtimesLoading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              {tr("ppl.validation.activateModal.loadingRuntimes", { defaultValue: "Loading runtimes..." })}
            </div>
          ) : (
            <div className="space-y-2">
              {runtimeOptions.map((runtime) => {
                const runtimeId = String(runtime?.runtimeId ?? runtime?.runtimeName ?? "");
                const runtimeName = String(runtime?.runtimeName || runtimeId || "").trim();
                const isEnabled = hasExactRuntime && normalizeValue(runtimeName) === normalizedExpectedRuntime;
                const isSelected = selectedRuntime === runtimeId;
                return (
                  <button
                    key={runtimeId}
                    onClick={() => isEnabled && setSelectedRuntime(runtimeId)}
                    disabled={!isEnabled}
                    className={`w-full p-4 rounded-xl border text-left transition-all ${
                      isSelected
                        ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                        : isEnabled
                          ? "border-border hover:border-primary/40 hover:bg-muted/30"
                          : "border-border/60 bg-muted/20 opacity-50 cursor-not-allowed"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center">
                          <Server className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-foreground">{runtimeName || "—"}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {String(runtime?.runtimeType || "—")} • {String(runtime?.cloudProvider || "—")}
                          </p>
                        </div>
                      </div>
                      {isSelected && <CheckCircle2 className="h-5 w-5 text-primary" />}
                    </div>
                  </button>
                );
              })}
              {!runtimeOptions.length && (
                <p className="text-sm text-muted-foreground">
                  {tr("ppl.validation.activateModal.noRuntimes", { defaultValue: "No runtimes available." })}
                </p>
              )}
            </div>
          )}
        </div>
        <div className="px-6 py-4 border-t border-border flex gap-2 justify-end">
          <Button variant="ghost" onClick={onClose}>{tr("common.cancel", { defaultValue: "Cancel" })}</Button>
          <Button
            disabled={!selectedRuntime || deploying}
            onClick={() => {
              const selected = runtimeOptions.find((runtime) => String(runtime?.runtimeId ?? runtime?.runtimeName ?? "") === String(selectedRuntime));
              if (selected) onDeploy(item, selected);
            }}
            className="gap-2"
          >
            {deploying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
            {deploying
              ? tr("ppl.validation.activateModal.deploying", { defaultValue: "Deploying..." })
              : tr("common.deploy", { defaultValue: "Deploy" })}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
};

/* ── Review Detail Panel ── */
const ReviewDetailPanel = ({
  item,
  onClose,
  selectedAssetType,
  hasAdminRole,
  validatorStatusLoading,
  validators,
  onApprove,
  onReject,
  onNeedsChange,
  onActivate,
  onDeactivate,
  actionLoading = false,
  packagedApprovedRowIds = {},
  dataProductActivatedRowIds = {},
  pluginApprovedRowIds = {},
  pluginPublishedRowIds = {},
  disableReviewActions = false,
}) => {
  const { t: tr } = useTranslation();
  const isSkillAsset = selectedAssetType === "skill";
  const isMcpAsset = selectedAssetType === "mcp";
  const isPluginAsset = selectedAssetType === "plugin";
  const useSimpleValidationRows = isSkillAsset || isMcpAsset || isPluginAsset;
  const isDataProductAsset = selectedAssetType === "dataproduct";
  const isDataProductPublished = item?.published === true || String(item?.published).trim().toLowerCase() === "true";
  const isPluginPublished =
    isPluginAsset &&
    ((item?.published === true || String(item?.published).trim().toLowerCase() === "true") ||
      Boolean(pluginPublishedRowIds[item?.id]));
  const isPluginApprovedForActivation = isPluginAsset && Boolean(pluginApprovedRowIds[item?.id]);
  const isDataProductActivated =
    isDataProductAsset &&
    ((String(item?.backendStatus || "").trim().toLowerCase().replace(/[\s-]+/g, "_") === "approved" && isDataProductPublished) ||
      Boolean(dataProductActivatedRowIds[item?.id]));
  const isFixedDeployedAgent = selectedAssetType === "agent" && isDeployedAgentType(item);
  const isSourceCodeAgent = selectedAssetType === "agent" && isSourceCodeAgentType(item);
  const mappedValidators = useMemo(
    () => {
      if (useSimpleValidationRows) {
        const singleLabel = isSkillAsset
          ? tr("ppl.registerActivate.validationResults.skillValidationName", { defaultValue: "Skill Validation" })
          : isMcpAsset
            ? tr("ppl.validation.mcp.singleValidationLabel", { defaultValue: "MCP Validation" })
            : tr("ppl.validation.plugin.singleValidationLabel", { defaultValue: "Plugin Validation" });
        const fallbackStatus = deriveGenericCheckStatusFromBackend(item?.backendStatus);
        const fallbackMessage = String(
          item?.rawRow?.statusMessage ||
          item?.rawRow?.result ||
          item?.rawRow?.contributionStatus ||
          tr("ppl.validation.validationStatus.notAvailable", { defaultValue: "Status not available" })
        ).trim();
        if (!Array.isArray(item?.checks) || item.checks.length === 0) {
          return [{
            validationId: "simple-validation-fallback",
            validatorId: "simple-validation-fallback",
            validatorName: singleLabel,
            validatorStatus: fallbackStatus,
            mappedStatus: fallbackStatus,
            message: fallbackMessage,
          }];
        }
        const preferredStatus = String(item?.checks?.[0]?.status || "").trim().toLowerCase();
        const mappedStatus = ["passed", "failed", "warning"].includes(preferredStatus)
          ? preferredStatus
          : fallbackStatus;
        return (item?.checks || []).map((check, checkIndex) => ({
          validationId: `simple-validation-${checkIndex}`,
          validatorId: `simple-validation-${checkIndex}`,
          validatorName: check?.field || singleLabel,
          validatorStatus: check?.status || mappedStatus,
          mappedStatus: ["passed", "failed", "warning"].includes(String(check?.status || "").toLowerCase())
            ? String(check.status).toLowerCase()
            : mappedStatus,
        }));
      }
      return (validators || []).map((validator) => ({
        ...validator,
        mappedStatus: mapValidatorStatusToCheckStatus(validator?.validatorStatus),
      }));
    },
    [isSkillAsset, isMcpAsset, isPluginAsset, item?.backendStatus, item?.checks, item?.rawRow?.contributionStatus, item?.rawRow?.result, item?.rawRow?.statusMessage, tr, useSimpleValidationRows, validators]
  );
  const passed = mappedValidators.filter((validator) => validator.mappedStatus === "passed").length;
  const warnings = mappedValidators.filter((validator) => validator.mappedStatus === "warning").length;
  const failed = mappedValidators.filter((validator) => validator.mappedStatus === "failed").length;
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
        className="relative bg-card rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden border border-border flex flex-col" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border flex-shrink-0">
          <div>
            <h2 className="text-sm font-semibold text-foreground">{item.agentName}</h2>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {tr("ppl.validation.reviewDetail.byline", {
                defaultValue: "by {{contributor}} · {{department}} · {{type}}",
                contributor: item.contributor,
                department: item.department,
                type: getContributionTypeDisplayLabel(item.type, tr),
              })}
            </p>
          </div>
          <button onClick={onClose} className="h-8 w-8 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground"><X className="h-4 w-4" /></button>
        </div>

        <div className="px-6 py-3 border-b border-border flex gap-3 flex-shrink-0">
          {[
            { key: 'passed', label: tr("common.passed", { defaultValue: "Passed" }), count: passed, color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
            { key: 'warnings', label: tr("common.warnings", { defaultValue: "Warnings" }), count: warnings, color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
            { key: 'failed', label: tr("ppl.agentDetails.complianceStatus.failed", { defaultValue: "Failed" }), count: failed, color: 'text-destructive', bg: 'bg-destructive/10', border: 'border-destructive/20' },
          ].map((summaryItem) => (
            <div key={summaryItem.key} className={`flex-1 rounded-xl border ${summaryItem.border} ${summaryItem.bg} p-2.5 text-center`}>
              <p className={`text-lg font-bold ${summaryItem.color}`}>{summaryItem.count}</p>
              <p className="text-[10px] text-muted-foreground">{summaryItem.label}</p>
            </div>
          ))}
          <div className="flex-1 rounded-xl border border-border bg-muted/30 p-2.5 text-center">
            <p className={`text-lg font-bold ${item.complianceScore >= 80 ? 'text-emerald-500' : item.complianceScore >= 50 ? 'text-amber-500' : 'text-destructive'}`}>{item.complianceScore}%</p>
            <p className="text-[10px] text-muted-foreground">{tr("ppl.validation.summary.score", { defaultValue: "Score" })}</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <h3 className="text-xs font-semibold text-muted-foreground mb-3">
            {tr("ppl.validation.reviewDetail.validationResults", { defaultValue: "Validation Results" })}
          </h3>
          {!useSimpleValidationRows && !isDataProductAsset && validatorStatusLoading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              {tr("ppl.validation.loadingValidations", { defaultValue: "Loading validations..." })}
            </div>
          ) : mappedValidators.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {tr("ppl.validation.reviewDetail.noValidations", { defaultValue: "No validations found for this contribution." })}
            </p>
          ) : (
            <div className="space-y-2">
              {mappedValidators.map((validator) => (
                <div key={String(validator.validationId || validator.validatorId || validator.validatorName)} className="rounded-lg border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-foreground">
                      {validator.validatorName || tr("common.name", { defaultValue: "Validation" })}
                    </p>
                    <Badge variant="outline" className={getValidationBadgeClass(validator.mappedStatus)}>
                      {getValidationStatusLabel(validator.mappedStatus, tr)}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="px-6 py-3 border-t border-border flex gap-2 justify-end flex-shrink-0">
          <Button variant="ghost" size="sm" onClick={onClose}>
            {tr("common.close", { defaultValue: "Close" })}
          </Button>
          {hasAdminRole && isDataProductActivated && (
            <TooltipProvider delayDuration={0}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex">
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled
                      className="opacity-60 cursor-not-allowed pointer-events-none"
                    >
                      <XCircle className="h-3.5 w-3.5 mr-1" />
                      {tr("common.deactivate", { defaultValue: "Deactivate" })}
                    </Button>
                  </span>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{tr("common.comingSoon", { defaultValue: "Coming soon" })}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          {hasAdminRole &&
            !isDataProductActivated &&
            item.backendStatus === "in_review" &&
            !(isPackagedAgentType(item) && packagedApprovedRowIds[item.id]) &&
            !isPluginApprovedForActivation && (
            <>
              <Button
                variant="outline"
                size="sm"
                className="text-emerald-600 border-emerald-500/40 hover:bg-emerald-500/10"
                onClick={() => onApprove(item)}
                disabled={actionLoading || disableReviewActions}
              >
                <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                {tr("common.approve", { defaultValue: "Approve" })}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-destructive border-destructive/30 hover:bg-destructive/10"
                onClick={() => onReject(item)}
                disabled={actionLoading || disableReviewActions}
              >
                <XCircle className="h-3.5 w-3.5 mr-1" />
                {tr("common.reject", { defaultValue: "Reject" })}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-amber-600 border-amber-500/40 hover:bg-amber-500/10"
                onClick={() => onNeedsChange(item)}
                disabled={actionLoading || disableReviewActions}
              >
                <AlertTriangle className="h-3.5 w-3.5 mr-1" />
                {tr("ppl.validation.reviewStatus.needs_changes", { defaultValue: "Needs Changes" })}
              </Button>
            </>
          )}
          {hasAdminRole &&
            !isDataProductActivated &&
            item.backendStatus === "in_review" &&
            ((isPackagedAgentType(item) && packagedApprovedRowIds[item.id]) ||
              isDeployedAgentInReview(item) ||
              isPluginApprovedForActivation) && (
            <Button
              size="sm"
              variant={isDeployedAgentInReview(item) ? "secondary" : "default"}
              onClick={() => onActivate(item)}
              disabled={actionLoading || isDeployedAgentInReview(item)}
              className={isDeployedAgentInReview(item) ? "opacity-60 cursor-not-allowed" : ""}
            >
              <Rocket className="h-3.5 w-3.5 mr-1" />
              {tr("common.activate", { defaultValue: "Activate" })}
            </Button>
          )}
          {hasAdminRole && !isDataProductActivated && item.status === "approved" && (
            (selectedAssetType === "agent" || selectedAssetType === "skill") && item.deploymentStatus === "completed" ? (
              selectedAssetType === "skill" ? null : (
                <Button
                  size="sm"
                  variant={(isFixedDeployedAgent || isSourceCodeAgent) ? "secondary" : undefined}
                  className={
                    (isFixedDeployedAgent || isSourceCodeAgent)
                      ? "opacity-60 cursor-not-allowed"
                      : "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  }
                  onClick={() => onDeactivate(item)}
                  disabled={actionLoading || isFixedDeployedAgent || isSourceCodeAgent}
                >
                  <XCircle className="h-3.5 w-3.5 mr-1" />
                  {tr("common.deactivate", { defaultValue: "Deactivate" })}
                </Button>
              )
            ) : isPluginAsset ? (
              !isPluginPublished && (
                <Button
                  size="sm"
                  onClick={() => onActivate(item)}
                  disabled={actionLoading}
                >
                  <Rocket className="h-3.5 w-3.5 mr-1" />
                  {tr("common.activate", { defaultValue: "Activate" })}
                </Button>
              )
            ) : (
              <Button
                size="sm"
                variant={isFixedDeployedAgent ? "secondary" : "default"}
                onClick={() => onActivate(item)}
                disabled={actionLoading || isFixedDeployedAgent}
                className={isFixedDeployedAgent ? "opacity-60 cursor-not-allowed" : ""}
              >
                <Rocket className="h-3.5 w-3.5 mr-1" />
                {tr("common.activate", { defaultValue: "Activate" })}
              </Button>
            )
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

const DeploymentProgress = ({ status }) => {
  const progress = status === 'failed' ? 50 : status === 'completed' ? 100 : status === 'deploying' ? 60 : 20;
  const cfg = deploymentStatusConfig[status];
  const { t: tr, i18n } = useTranslation();
  if (!cfg) return null;
  const label = tr(cfg.labelKey, { defaultValue: cfg.defaultLabel });
  const Icon = cfg.icon;
  return (
    <div className="flex items-center gap-2">
      <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${cfg.color}`}>
        <Icon className={`h-3 w-3 ${status === 'deploying' ? 'animate-spin' : ''}`} />{label}
      </div>
      <div className="w-16"><Progress value={progress} className="h-1.5" /></div>
    </div>
  );
};

export function ValidationTab() {
  const location = useLocation();
  const queryAssetType = new URLSearchParams(location.search).get("assetType");
  const { roles = [] } = useSelector((state) => state.UserReducer || {});
  const userrole = roles;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('_all');
  const [selectedAssetType, setSelectedAssetType] = useState(() => {
    const normalized = String(queryAssetType || "agent").trim().toLowerCase();
    if (normalized === "mcp" || normalized === "skill" || normalized === "dataproduct" || normalized === "plugin") return normalized;
    return "agent";
  });
  const [reviewItems, setReviewItems] = useState([]);
  const [activateItem, setActivateItem] = useState(null);
  const [reviewDetailItem, setReviewDetailItem] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [approvingRowId, setApprovingRowId] = useState(null);
  const [rejectingRowId, setRejectingRowId] = useState(null);
  const [needsChangingRowId, setNeedsChangingRowId] = useState(null);
  const [activatingRowId, setActivatingRowId] = useState(null);
  const [dataProductActivatedRowIds, setDataProductActivatedRowIds] = useState({});
  /** After `PACKAGED_AGENT_UPDATE_APPROVE_STATUS` succeeds for a row, show Activate until refetch/navigation. */
  const [packagedApprovedRowIds, setPackagedApprovedRowIds] = useState({});
  const [pluginApprovedRowIds, setPluginApprovedRowIds] = useState({});
  const [pluginPublishedRowIds, setPluginPublishedRowIds] = useState({});
  const [isDeployingFromModal, setIsDeployingFromModal] = useState(false);
  const { toast } = useToast();
  const { t: tr } = useTranslation();
  const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);
  const {refetchAllAgents, refetchAllSkills, refetchAllMcps} = useSelector((state) => state?.commonReducer);
  const effectiveRoles = useMemo(() => {
    const normalizedUserRole = Array.isArray(userrole) ? userrole : [userrole];
    return normalizedUserRole.filter(Boolean);
  }, [userrole]);
  const hasAdminRole = useMemo(() => {
    if (Array.isArray(effectiveRoles)) {
      return effectiveRoles.some((role) => hasMarketplaceScopedRole(role, "admin"));
    }
    return hasMarketplaceScopedRole(effectiveRoles, "admin");
  }, [effectiveRoles]);
  const hasReviewerRole = useMemo(() => {
    if (Array.isArray(effectiveRoles)) {
      return effectiveRoles.some((role) => hasMarketplaceScopedRole(role, "reviewer"));
    }
    return hasMarketplaceScopedRole(effectiveRoles, "reviewer");
  }, [effectiveRoles]);
  const hasAdminOrReviewerRole = hasAdminRole || hasReviewerRole;
  //Run Agent logic
  const dispatch = useDispatch();
  const { enterpriseId } = useSelector((state) => state?.UserReducer || {});
  const [runningAgent, setRunningAgent] = useState(null);
  const [chatLoadHintStage, setChatLoadHintStage] = useState("idle");
  const [runAgentClickedRowIds, setRunAgentClickedRowIds] = useState({});
  const [runningAgentRowId, setRunningAgentRowId] = useState(null);
  const [reviewerApprovedRowIds, setReviewerApprovedRowIds] = useState({});
  const [reviewerActivatedRowIds, setReviewerActivatedRowIds] = useState({});
  const isReviewerRunAgentOnly= (item) => {
  return (
    hasReviewerRole &&
     //!hasAdminRole
    item?.backendStatus === "in_review" &&
    isDeployedAgentType(item)
  );
};
const mapValidationItemToRunAgent = (item) => {
  const rawAgentId = item?.agentId ?? item?.id ?? item?.assetId;
  const agentIdNum = Number(rawAgentId);
  const assetId = Number.isFinite(agentIdNum) && agentIdNum > 0 ? `agent_${agentIdNum}` : "";

        return {
          asset_id: assetId,
          name: item?.agentName || item?.name || "Agent",
          department: item?.department || "",
          has_ui:
            item?.has_ui ??
            item?.hasUi ??
            item?.hasUI ??
            false,
          agent_endpoint:
            item?.agent_endpoint ??
            item?.agentEndpoint ??
            item?.endpointUrl ??
            "",
        };
    };
          useEffect(() => {
          if (!runningAgent) {
            setChatLoadHintStage("idle");
            return;
          }

          setChatLoadHintStage("loading");

          const slowLoadTimer = window.setTimeout(() => {
            setChatLoadHintStage("slow");
          }, 8000);

          return () => {
            window.clearTimeout(slowLoadTimer);
          };
          }, [runningAgent]);
    
        const handleRunAgent = async (item) => {
        const mappedAgent = mapValidationItemToRunAgent(item);
        if (!mappedAgent?.asset_id) {
          toast({
            title: tr("Unable to run agent"),
            description: tr("Agent ID is missing."),
            variant: "destructive",
          });
          return;
        }
        try {
          await runAgentFlow({
            agent: mappedAgent,
            enterpriseId,
            dispatch,
            onRunNoUi: setRunningAgent,
          });
            setRunAgentClickedRowIds((prev) => ({ ...prev, [item.id]: true }));
        } catch (error) {
          toast({
            title: tr("Unable to run agent"),
            description: error?.message || tr("Something went wrong while starting the agent."),
            variant: "destructive",
          });
        }
        finally {
        setRunningAgentRowId(null);
        }
        };
      const ensureReviewerRanAgent = (item) => {
      if (isReviewerRunAgentOnly(item) && !runAgentClickedRowIds[item.id]) {
        toast({
          title: tr("Action not allowed"),
          description: tr("Please run the agent once before approving, rejecting, or marking Needs Changes."),
          variant: "destructive",
        });
        return false;
      }

      return true;
      };
  const contributionStatuses = useMemo(() => getStatusesForFetchContributions(statusFilter), [statusFilter]);
  const mcpContributionStatuses = useMemo(() => getStatusesForFetchMcpContributions(statusFilter), [statusFilter]);
  const { data: countResponse, error: countError, refetch: refetchCount } = useQuery(fetchContributionCount, {
    variables: {
      statuses: REVIEW_ALL_STATUSES,
    },
    fetchPolicy: "no-cache",
  });
  const { data: assetTypesResponse } = useQuery(fetchAssetTypesQuery, { fetchPolicy: "no-cache" });
  const activeAssetTypeOptions = useMemo(() => {
    const rows = assetTypesResponse?.fetchAssetTypes?.data;
    const list = Array.isArray(rows) ? rows : (rows && typeof rows === "object" ? Object.values(rows) : []);
    return list
      .filter((assetType) => assetType?.isEnabled === true)
      .map((assetType) => {
        const raw = String(assetType?.assetTypeName || "").trim();
        const normalized = raw.toLowerCase();
        const value =
          normalized === "agents" ? "agent"
            : normalized === "mcps" ? "mcp"
              : normalized === "skills" ? "skill"
                : normalized === "dataproducts" || normalized === "data product" || normalized === "data products" ? "dataproduct"
                : normalized;
        const label = raw;
        return { value, label };
      })
      .filter((option) => option.value && option.label);
  }, [assetTypesResponse]);
  const { data: contributionsResponse, error: contributionsError, loading: agentContributionsLoading, refetch: refetchAgentContributions } = useQuery(fetchContributions, {
    variables: {
      agentName: search || null,
      departments: null,
      statuses: contributionStatuses,
      failureTypes: null,
    },
    fetchPolicy: "no-cache",
    skip: selectedAssetType !== "agent",
  });
  const { data: mcpContributionsResponse, error: mcpContributionsError, loading: mcpContributionsLoading, refetch: refetchMcpContributions } = useQuery(fetchMcpContributions, {
    variables: {
      mcpName: search || null,
      departments: null,
      statuses: mcpContributionStatuses,
    },
    fetchPolicy: "no-cache",
    skip: selectedAssetType !== "mcp",
  });
  const { data: skillContributionsResponse, error: skillContributionsError, loading: skillContributionsLoading, refetch: refetchSkillContributions } = useQuery(fetchContributionSkill, {
    variables: {
      skillName: search || null,
      departments: null,
      statuses: contributionStatuses,
    },
    fetchPolicy: "no-cache",
    skip: selectedAssetType !== "skill",
  });
  const { data: pluginContributionsResponse, error: pluginContributionsError, loading: pluginContributionsLoading, refetch: refetchPluginContributions } = useQuery(fetchPluginContributions, {
    variables: {
      pluginName: search || null,
      departments: null,
      statuses: contributionStatuses,
    },
    fetchPolicy: "no-cache",
    skip: selectedAssetType !== "plugin",
  });
  const {
    data: dataProductContributionsResponse,
    error: dataProductContributionsError,
    loading: dataProductContributionsLoading,
    refetch: refetchDataProductContributions,
  } = useQuery(FETCH_DATA_PRODUCT_CONTRIBUTIONS, {
    fetchPolicy: "no-cache",
    skip: selectedAssetType !== "dataproduct",
  });
  const [fetchValidatorStatus, { data: validatorStatusResponse, error: validatorStatusError, loading: validatorStatusLoading }] = useLazyQuery(fetchValidatorStatusQuery, {
    fetchPolicy: "no-cache",
  });
  const [fetchRuntimesForActivate, { data: runtimesResponse, loading: runtimesLoading }] = useLazyQuery(fetchRuntimesQuery, {
    fetchPolicy: "no-cache",
  });
  const [approveContributionMutation] = useMutation(approveContribution);
  const [rejectContributionMutation] = useMutation(rejectContribution);
  const [needsChangesContributionMutation] = useMutation(needsChangesContribution);
  const [approveSkillContributionMutation] = useMutation(approveSkillContribution);
  const [rejectSkillContributionMutation] = useMutation(rejectSkillContribution);
  const [needsChangesSkillContributionMutation] = useMutation(needsChangesSkillContribution);
  const [approvePluginContributionMutation] = useMutation(approvePluginContribution);
  const [rejectPluginContributionMutation] = useMutation(rejectPluginContribution);
  const [needsChangesPluginContributionMutation] = useMutation(needsChangesPluginContribution);
  const [activatePluginContributionMutation] = useMutation(activatePluginContribution);
  const [updateMcpStatusContributionMutation] = useMutation(updateMcpStatusContribution);
  const [activateMcpContributionMutation] = useMutation(activateMcpContribution);
  const [activateAgentContributionMutation] = useMutation(activateAgentContribution);
  const [activateSkillContributionMutation] = useMutation(activateSkillContribution);
  const [updateDataProductContributionStatus] = useMutation(UPDATE_DATA_PRODUCT_CONTRIBUTION_STATUS);
  const [activateDataProductContribution] = useMutation(ACTIVATE_DATA_PRODUCT_CONTRIBUTION);
  const contributionsLoading = selectedAssetType === "mcp"
    ? mcpContributionsLoading
    : selectedAssetType === "skill"
      ? skillContributionsLoading
      : selectedAssetType === "plugin"
        ? pluginContributionsLoading
      : selectedAssetType === "dataproduct"
        ? dataProductContributionsLoading
      : agentContributionsLoading;
  const rawContributionRows = selectedAssetType === "mcp"
    ? (mcpContributionsResponse?.fetchMcpContributions?.data || [])
    : selectedAssetType === "skill"
      ? (skillContributionsResponse?.fetchContributionSkill?.data || [])
      : selectedAssetType === "plugin"
        ? (pluginContributionsResponse?.fetchPluginContributions?.data || [])
      : selectedAssetType === "dataproduct"
        ? (Array.isArray(dataProductContributionsResponse?.fetchDataProductContribution?.data)
          ? dataProductContributionsResponse?.fetchDataProductContribution?.data
          : [])
      : selectedAssetType === "agent"
        ? (contributionsResponse?.fetchContributions?.data || [])
        : [];
  const [approveDeployedAgentContribution, { loading: approveDeployedAgentContributionLoading }] = useMutation(DEPLOYED_AGENT_UPDATE_APPROVE_STATUS);
  const [approvePackagedAgentContribution, { loading: approvePackagedAgentContributionLoading }] = useMutation(PACKAGED_AGENT_UPDATE_APPROVE_STATUS);
  const [deployPackagedAgent, {loading:deployPackagedAgentLoading}] = useMutation(PACKAGED_AGENT_DEPLOYMENT);
  const [publishPackagedAgentContribution, {loading:publishPackagedAgentContributionLoading}] = useMutation(PACKAGED_AGENT_UPDATE_PUBLISH_STATUS);
  const [manifestLanguageTranslationMutation] = useMutation(Manifest_Language_Translation);
  const {data: agentAuthenticationData, loading:  agentAuthenticationLoading, error: agentAuthenticationError} = useQuery(FETCH_AGENT_AUTHENTICATIONS, {
    fetchPolicy: "no-cache",
  });
  const [addAgentToVectorStore, {loading: addAgentToVectorStoreLoading}] = useMutation(AGENT_ADD_MANIFEST_TO_VECTOR_STORE);
  const shownContributionApiFailureToastsRef = useRef(new Set());

  const toastContributionApiFailure = (operation, fallbackTitle, fallbackMessage, statusMessage = "", errorMessage = "") => {
    const resolvedMessage = String(statusMessage || "").trim() || String(errorMessage || "").trim() || fallbackMessage;
    const key = `${operation}::${resolvedMessage}`;
    if (shownContributionApiFailureToastsRef.current.has(key)) return;
    shownContributionApiFailureToastsRef.current.add(key);
    toast({
      title: fallbackTitle,
      description: resolvedMessage,
      variant: "destructive",
    });
  };

  const [agentAuthData, setAgentAuthData] = useState([]);

  useEffect(() => {
    const payload = countResponse?.fetchContributionCount;
    if (Number(payload?.statusCode) === 200) return;
    if (payload) {
      toastContributionApiFailure(
        "fetchContributionCount",
        tr("Unable to load data"),
        tr("ppl.validation.errors.countFetchFailed", { defaultValue: "Unable to load contribution counts." }),
        payload?.statusMessage
      );
    } else if (countError) {
      toastContributionApiFailure(
        "fetchContributionCount",
        tr("Unable to load data"),
        tr("ppl.validation.errors.countFetchFailed", { defaultValue: "Unable to load contribution counts." }),
        "",
        countError?.message
      );
    }
  }, [countResponse, countError]);
  useEffect(() => {
    const payload = contributionsResponse?.fetchContributions;
    if (Number(payload?.statusCode) === 200) return;
    if (payload) {
      toastContributionApiFailure(
        "fetchContributions",
        tr("Unable to load data"),
        tr("ppl.validation.errors.contributionsFetchFailed", { defaultValue: "Unable to load contributions." }),
        payload?.statusMessage
      );
    } else if (contributionsError && selectedAssetType === "agent") {
      toastContributionApiFailure(
        "fetchContributions",
        tr("Unable to load data"),
        tr("ppl.validation.errors.contributionsFetchFailed", { defaultValue: "Unable to load contributions." }),
        "",
        contributionsError?.message
      );
    }
  }, [contributionsResponse, contributionsError, selectedAssetType]);
  useEffect(() => {
    const payload = mcpContributionsResponse?.fetchMcpContributions;
    if (Number(payload?.statusCode) === 200) return;
    if (payload) {
      toastContributionApiFailure(
        "fetchMcpContributions",
        tr("Unable to load data"),
        tr("ppl.validation.errors.mcpContributionsFetchFailed", { defaultValue: "Unable to load MCP contributions." }),
        payload?.statusMessage
      );
    } else if (mcpContributionsError && selectedAssetType === "mcp") {
      toastContributionApiFailure(
        "fetchMcpContributions",
        tr("Unable to load data"),
        tr("ppl.validation.errors.mcpContributionsFetchFailed", { defaultValue: "Unable to load MCP contributions." }),
        "",
        mcpContributionsError?.message
      );
    }
  }, [mcpContributionsResponse, mcpContributionsError, selectedAssetType]);
  useEffect(() => {
    const payload = skillContributionsResponse?.fetchContributionSkill;
    if (Number(payload?.statusCode) === 200) return;
    if (payload) {
      toastContributionApiFailure(
        "fetchContributionSkill",
        tr("Unable to load data"),
        tr("ppl.validation.errors.skillContributionsFetchFailed", { defaultValue: "Unable to load Skill contributions." }),
        payload?.statusMessage
      );
    } else if (skillContributionsError && selectedAssetType === "skill") {
      toastContributionApiFailure(
        "fetchContributionSkill",
        tr("Unable to load data"),
        tr("ppl.validation.errors.skillContributionsFetchFailed", { defaultValue: "Unable to load Skill contributions." }),
        "",
        skillContributionsError?.message
      );
    }
  }, [skillContributionsResponse, skillContributionsError, selectedAssetType]);
  useEffect(() => {
    const payload = pluginContributionsResponse?.fetchPluginContributions;
    if (Number(payload?.statusCode) === 200) return;
    if (payload) {
      toastContributionApiFailure(
        "fetchPluginContributions",
        tr("Unable to load data"),
        tr("ppl.validation.errors.pluginContributionsFetchFailed", { defaultValue: "Unable to load Plugin contributions." }),
        payload?.statusMessage
      );
    } else if (pluginContributionsError && selectedAssetType === "plugin") {
      toastContributionApiFailure(
        "fetchPluginContributions",
        tr("Unable to load data"),
        tr("ppl.validation.errors.pluginContributionsFetchFailed", { defaultValue: "Unable to load Plugin contributions." }),
        "",
        pluginContributionsError?.message
      );
    }
  }, [pluginContributionsResponse, pluginContributionsError, selectedAssetType]);
  useEffect(() => {
    const payload = dataProductContributionsResponse?.fetchDataProductContribution;
    if (Number(payload?.statusCode) === 200) return;
    if (payload) {
      toastContributionApiFailure(
        "fetchDataProductContribution",
        tr("Unable to load data"),
        tr("ppl.validation.errors.dataProductContributionsFetchFailed", { defaultValue: "Unable to load Data Product contributions." }),
        payload?.statusMessage
      );
    } else if (dataProductContributionsError && selectedAssetType === "dataproduct") {
      toastContributionApiFailure(
        "fetchDataProductContribution",
        tr("Unable to load data"),
        tr("ppl.validation.errors.dataProductContributionsFetchFailed", { defaultValue: "Unable to load Data Product contributions." }),
        "",
        dataProductContributionsError?.message
      );
    }
  }, [dataProductContributionsResponse, dataProductContributionsError, selectedAssetType]);
  useEffect(() => {
    // Data Product does not use fetchValidatorStatus — skip error toasts for this type.
    if (selectedAssetType === "dataproduct") return;
    const payload = validatorStatusResponse?.fetchValidatorStatus;
    if (Number(payload?.statusCode) === 200) return;
    if (payload) {
      toastContributionApiFailure(
        "fetchValidatorStatus",
        tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
        tr("ppl.validation.errors.validatorStatusFetchFailed", { defaultValue: "Unable to load validation status." }),
        payload?.statusMessage
      );
    } else if (validatorStatusError) {
      toastContributionApiFailure(
        "fetchValidatorStatus",
        tr("ppl.registerActivate.validation.failedTitle", { defaultValue: "Validation failed" }),
        tr("ppl.validation.errors.validatorStatusFetchFailed", { defaultValue: "Unable to load validation status." }),
        "",
        validatorStatusError?.message
      );
    }
  }, [validatorStatusResponse, validatorStatusError, selectedAssetType]);

  useEffect(() => {
  if (agentAuthenticationLoading) return;

  const response = agentAuthenticationData?.agentAuthentications;
  if (agentAuthenticationError) {
    toast({
      title: tr("ppl.validation.toasts.authFetchFailedTitle", { defaultValue: "Unable to load data" }),
      description: tr("ppl.validation.toasts.authFetchFailedDesc", { defaultValue: "Failed to fetch the agent authentications data." }),
      variant: "destructive",
    });
    return;
  }

  if (Number(response?.statusCode) === 200) {
    setAgentAuthData(response?.data || []);
  } else if (response) {
    toast({
      title: tr("ppl.validation.toasts.authFetchFailedTitle", { defaultValue: "Unable to load data" }),
      description: tr("ppl.validation.toasts.authFetchFailedDesc", { defaultValue: "Failed to fetch the agent authentications data." }),
      variant: "destructive",
    });
  }
}, [agentAuthenticationData, agentAuthenticationError, agentAuthenticationLoading, toast, tr]);

  const mappedReviewItems = useMemo(() => {
    return rawContributionRows.map((row, index) => {
      const backendStatus = normalizeBackendStatus(row?.contributionStatus);
      const reviewStatus = mapBackendStatusToReviewStatus(backendStatus);
      const runtimeName = String(
        row?.runtime
        || row?.runtimeName
        || row?.runtimeEnvironment
        || row?.runtimeType
        || ""
      ).trim();
      const deployed = normalizeBoolean(row?.deployed);
      const published = normalizeBoolean(row?.published);
      const showAsDeployed = selectedAssetType === "skill"
        ? (deployed && published)
        : deployed;
      const skillRawValidationSignal = String(
        row?.result ??
        row?.validationResult ??
        row?.validatorResult ??
        row?.validatorStatus ??
        row?.validationStatus ??
        ""
      ).trim();
      const skillCheckStatus = deriveSkillCheckStatus(skillRawValidationSignal, backendStatus);
    const checks = selectedAssetType === "skill"
        ? [{
          field: tr("ppl.validation.skill.singleValidationLabel", { defaultValue: "Skill Validation" }),
          status: skillCheckStatus,
          message: String(
            row?.validationMessage ||
            row?.validatorMessage ||
            row?.statusMessage ||
            skillRawValidationSignal ||
            row?.contributionStatus ||
            ""
          ).trim() || "Status not available",
          category: "Validation",
        }]
        : selectedAssetType === "mcp"
          ? [{
            field: tr("ppl.validation.mcp.singleValidationLabel", { defaultValue: "MCP Validation" }),
            status: deriveGenericCheckStatusFromBackend(backendStatus),
            message: String(row?.statusMessage || row?.contributionStatus || "").trim() || "Status not available",
            category: tr("ppl.validation.category.validation", { defaultValue: "Validation" }),
          }]
          : selectedAssetType === "plugin"
            ? [{
              field: tr("ppl.validation.plugin.singleValidationLabel", { defaultValue: "Plugin Validation" }),
              status: deriveGenericCheckStatusFromBackend(backendStatus),
              message: String(row?.statusMessage || row?.result || row?.contributionStatus || "").trim() || "Status not available",
              category: tr("ppl.validation.category.validation", { defaultValue: "Validation" }),
            }]
            : (row?.data || []).map((validator, validatorIndex) => {
        const validatorStatus = String(validator?.validatorStatus || "").trim();
        return {
          field: validator?.validatorName || `Validation ${validatorIndex + 1}`,
          status: mapValidatorStatusToCheckStatus(validatorStatus),
          message: validatorStatus || tr("ppl.validation.validationStatus.notAvailable", { defaultValue: "Status not available" }),
          category: tr("ppl.validation.category.validation", { defaultValue: "Validation" }),
        };
      });
      const complianceScore = getComplianceScoreFromReviewStatus(reviewStatus);
      const mappedType = selectedAssetType === "mcp"
        ? String(row?.mcpType || "mcp").trim().toLowerCase()
        : selectedAssetType === "skill"
          ? (String(row?.skillType || "source_code").trim().toLowerCase().includes("source") ? "source" : String(row?.skillType || "").trim().toLowerCase())
        : selectedAssetType === "plugin"
          ? (() => {
            const rawPluginType = String(row?.pluginType || "platform_specific").trim().toLowerCase();
            if (!rawPluginType) return "platform_specific";
            if (rawPluginType === "platformspecific" || rawPluginType === "platform_specific" || rawPluginType === "platform-specific") {
              return "platform_specific";
            }
            if (rawPluginType === "generic") return "generic";
            return rawPluginType.replace(/[\s-]+/g, "_");
          })()
        : selectedAssetType === "dataproduct"
          ? String(row?.dataProductType || "dataproduct").trim().toLowerCase() || "dataproduct"
        : (() => {
          const rawType = String(row?.agentType || "").trim().toLowerCase();
          if (!rawType) return "agent";
          return rawType.includes("source") ? "source" : rawType;
        })();
      return {
        id: String(
          selectedAssetType === "mcp"
            ? (row?.id || row?.assetId || index)
            : selectedAssetType === "skill"
              ? (row?.id || row?.contributionId || row?.assetId || index)
              : selectedAssetType === "plugin"
                ? (row?.id || row?.contributionId || row?.assetId || index)
              : selectedAssetType === "dataproduct"
                ? (row?.contributionId || row?.id || row?.assetId || index)
              : (row?.contributionId || row?.agentId || index)
        ),
        contributionId: String(selectedAssetType === "mcp" ? (row?.id || "") : (row?.contributionId || row?.id || "")),
        asset_id: String(selectedAssetType === "dataproduct" ? (row?.assetId || row?.id || "") : selectedAssetType === "plugin" ? (row?.assetId || row?.id || "") : (row?.agentId || "")),
        runtime: String(row?.runtime || row?.agentRuntimeType || row?.runtimeType || ""),
        has_ui: row?.has_ui ?? row?.hasUi ?? false,
        agentasmcp: row?.agentasmcp ?? row?.agentAsMcp ?? false,
        integrations: row?.integrations || [],
        rating: row?.rating || 0,
        badges: row?.badges || [],
        usageCount: row?.usageCount || 0,
        rawRow: row,
        agentId: selectedAssetType === "mcp" ? row?.assetId : selectedAssetType === "skill" ? (row?.id ?? row?.assetId) : selectedAssetType === "plugin" ? (row?.id ?? row?.assetId) : selectedAssetType === "dataproduct" ? (row?.id ?? row?.assetId) : row?.agentId,
        agentType: selectedAssetType === "mcp" ? row?.mcpType : selectedAssetType === "skill" ? row?.skillType : selectedAssetType === "plugin" ? row?.pluginType : selectedAssetType === "dataproduct" ? row?.dataProductType : row?.agentType,
        assetType: selectedAssetType,
        branch: row?.branch,
        repo_url: String(row?.repo_url ?? row?.repoUrl ?? "").trim(),
        name: String(row?.name ?? row?.agentName ?? "").trim(),
        backendStatus,
        dataProductId: selectedAssetType === "dataproduct"
          ? Number.parseInt(String(row?.dataProductId ?? row?.id ?? "").trim(), 10)
          : null,
        agentName: String(row?.name || "").trim() || tr("common.unknown", { defaultValue: "Unknown" }),
        contributor: selectedAssetType === "mcp" || selectedAssetType === "skill" || selectedAssetType === "plugin" || selectedAssetType === "dataproduct" ? (row?.publisher || "—") : (row?.createdBy || "—"),
        department: String(row?.departmentName || "").trim() || "—",
        submittedAt: "",
        status: reviewStatus,
        type: getContributionTypeDisplayLabel(mappedType, tr),
        complianceScore,
        scoreLabel: `${complianceScore}%`,
        riskLevel: getRiskLevelFromBackendStatus(backendStatus),
        deploymentStatus: selectedAssetType === "dataproduct" || selectedAssetType === "plugin" ? undefined : (showAsDeployed ? "completed" : undefined),
        deploymentRuntime: selectedAssetType === "dataproduct" || selectedAssetType === "plugin" ? "" : (showAsDeployed ? runtimeName : ""),
        published,
        mergeRef: row?.mergeRef || null,
        runtimeName,
        checks,
      };
    });
  }, [rawContributionRows, selectedAssetType, tr]);
  const runtimeOptions = useMemo(() => {
    const rows = runtimesResponse?.fetchRuntimes?.data;
    if (!Array.isArray(rows)) return [];
    return rows.filter((runtime) => runtime?.isActive !== false);
  }, [runtimesResponse]);
  useEffect(() => {
    const normalized = String(new URLSearchParams(location.search).get("assetType") || "agent").trim().toLowerCase();
    const nextAssetType = normalized === "mcp" ? "mcp" : normalized === "skill" ? "skill" : normalized === "dataproduct" ? "dataproduct" : normalized === "plugin" ? "plugin" : "agent";
    setSelectedAssetType(nextAssetType);
  }, [location.search]);
  useEffect(() => {
    if (!activeAssetTypeOptions.length) return;
    const availableValues = new Set(activeAssetTypeOptions.map((option) => option.value));
    if (!availableValues.has(selectedAssetType)) {
      setSelectedAssetType(activeAssetTypeOptions[0].value);
    }
  }, [activeAssetTypeOptions, selectedAssetType]);
  const reviewItemsAssetTypeRef = useRef(selectedAssetType);
  useEffect(() => {
    const assetTypeChanged = reviewItemsAssetTypeRef.current !== selectedAssetType;
    reviewItemsAssetTypeRef.current = selectedAssetType;
    setReviewItems((prev) => {
      // Keep the already-rendered rows during a same-asset background refetch. The list
      // queries use fetchPolicy "no-cache", so an action-triggered refetch momentarily
      // empties the data — syncing that empty result would blank the table (white flash /
      // height collapse). Sync normally on asset-type change, once data arrives, or when
      // the refetch has finished.
      if (!assetTypeChanged && contributionsLoading && mappedReviewItems.length === 0 && prev.length > 0) {
        return prev;
      }
      return mappedReviewItems;
    });
  }, [mappedReviewItems, contributionsLoading, selectedAssetType]);
  useEffect(() => {
    if (!activateItem || selectedAssetType !== "agent") return;
    fetchRuntimesForActivate({
      variables: {
        lang: selectedLanguage,
      },
    });
  }, [activateItem, selectedAssetType, fetchRuntimesForActivate, selectedLanguage]);

  const filtered = reviewItems.filter(item => {
    if (statusFilter !== '_all' && item.status !== statusFilter) return false;
    if (search) { const q = search.toLowerCase(); return item.agentName.toLowerCase().includes(q) || item.contributor.toLowerCase().includes(q) || item.department.toLowerCase().includes(q); }
    return true;
  });
  const deployedAgentNameCounts = useMemo(() => {
    const counts = new Map();
    reviewItems
      .filter((entry) => isDeployedAgentType(entry))
      .forEach((entry) => {
        const normalizedName = String(entry?.agentName || entry?.name || "").trim().toLowerCase();
        if (!normalizedName) return;
        counts.set(normalizedName, (counts.get(normalizedName) || 0) + 1);
      });
    return counts;
  }, [reviewItems]);
  const byStatusFromCountQuery = useMemo(() => {
    const counts = countResponse?.fetchContributionCount?.data || [];
    return Object.fromEntries(
      counts.map((item) => [normalizeBackendStatus(item?.status), Number(item?.count || 0)])
    );
  }, [countResponse]);
  const inReviewCountFromQuery = Number(byStatusFromCountQuery.in_review || 0);
  const refreshReviewPageData = async () => {
    const refetchCalls = [refetchCount()];
      if (selectedAssetType === "mcp") {
      refetchCalls.push(refetchMcpContributions());
      } else if (selectedAssetType === "skill") {
        refetchCalls.push(refetchSkillContributions());
      } else if (selectedAssetType === "plugin") {
        refetchCalls.push(refetchPluginContributions());
      } else if (selectedAssetType === "dataproduct") {
        refetchCalls.push(refetchDataProductContributions());
    } else {
      refetchCalls.push(refetchAgentContributions());
    }
    await Promise.all(refetchCalls);
  };

  const stats = useMemo(() => {
    return {
      total: Number(countResponse?.fetchContributionCount?.totalCount ?? 0),
      approved: Number(byStatusFromCountQuery.approved || 0),
      rejected: Number(byStatusFromCountQuery.rejected || 0),
      needsChanges: Number(byStatusFromCountQuery.needs_changes || 0),
    };
  }, [countResponse, byStatusFromCountQuery]);

  const getRiskBadge = (risk) => {
    switch (risk) {
      case 'low': return <Badge variant="outline" className="text-emerald-500 border-emerald-500/30 bg-emerald-500/10">{tr("ppl.myAgents.risk.low", { defaultValue: "Low" })}</Badge>;
      case 'medium': return <Badge variant="outline" className="text-amber-500 border-amber-500/30 bg-amber-500/10">{tr("ppl.myAgents.risk.medium", { defaultValue: "Medium" })}</Badge>;
      case 'high': return <Badge variant="outline" className="text-destructive border-destructive/30 bg-destructive/10">{tr("ppl.myAgents.risk.high", { defaultValue: "High" })}</Badge>;
      default: return null;
    }
  };

  const openReviewDetail = (item) => {
    setReviewDetailItem(item);
    const rowDataProductType = String(item?.dataProductType || item?.agentType || "").trim().toLowerCase();
    const isDataProduct =
      selectedAssetType === "dataproduct" ||
      String(item?.assetType || "").trim().toLowerCase() === "dataproduct" ||
      rowDataProductType === "dataproduct" ||
      rowDataProductType === "data product";
    // Skill and Data Product do not use fetchValidatorStatus — open details from row data only.
    if (selectedAssetType === "skill" || selectedAssetType === "mcp" || selectedAssetType === "plugin" || isDataProduct) return;
    const contributionId = String(item?.contributionId || "").trim();
    if (!contributionId) return;
    fetchValidatorStatus({ variables: { contributionId } });
  };

  const handleDeploy = async (item, runtime) => {
    const runtimeName = String(runtime?.runtimeName || runtime?.runtimeId || "").trim();
    const namespace = String(runtime?.namespace || "").trim();
    const regcredName = getRuntimeImageSecret(runtime);
    const agentId = Number(item?.agentId);
    if (!runtimeName || !namespace || !regcredName || !Number.isFinite(agentId) || agentId <= 0) {
      toast({
        title: tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
        description: tr("ppl.validation.toasts.activationFailedDesc", { defaultValue: "Unable to activate contribution." }),
        variant: "destructive",
      });
      return;
    }
    setIsDeployingFromModal(true);
    setReviewItems((prev) => prev.map((entry) => (
      entry.id === item.id
        ? { ...entry, status: "approved", deploymentStatus: "deploying", deploymentRuntime: runtimeName }
        : entry
    )));
    setActivateItem(null);
    setReviewDetailItem(null);
    toast({
      title: tr("ppl.validation.toasts.deploying", {
        defaultValue: "Deploying {{agent}} to {{runtime}}",
        agent: item.agentName,
        runtime: runtimeName,
      }),
    });
    try {
      const response = await activateAgentContributionMutation({
        variables: {
          agentId,
          namespace,
          regcredName,
          runtimeName,
          contributionId: String(item?.contributionId || "").trim() || null,
          input: {
            agentId,
            namespace,
            regcredName,
            runtimeName,
            contributionId: String(item?.contributionId || "").trim() || null,
          },
        },
      });
      const payload = response?.data?.activateAgentContribution;
      const nestedPayload =
        payload?.data && typeof payload.data === "object" && !Array.isArray(payload.data)
          ? payload.data
          : null;
      const normalizedStatus = String(
        payload?.status ??
        nestedPayload?.status ??
        payload?.deployStatus ??
        nestedPayload?.deployStatus ??
        ""
      ).trim().toLowerCase();
      const statusCodeRaw =
        payload?.statusCode ??
        nestedPayload?.statusCode ??
        payload?.code ??
        nestedPayload?.code;
      const statusCode = Number(statusCodeRaw);
      const isSuccess =
        statusCode === 200 ||
        statusCode === 201 ||
        ["success", "succeeded", "completed", "ok", "deployed"].includes(normalizedStatus);
      const resolvedMessage = String(
        payload?.statusDetails ??
        nestedPayload?.statusDetails ??
        payload?.statusMessage ??
        nestedPayload?.statusMessage ??
        payload?.message ??
        nestedPayload?.message ??
        ""
      ).trim();
      toast({
        title: isSuccess
          ? tr("ppl.validation.toasts.deployed", { defaultValue: "{{agent}} deployed successfully!", agent: item.agentName })
          : tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
        description: resolvedMessage || (isSuccess
          ? tr("ppl.validation.toasts.deployedSuccessDesc", { defaultValue: "Activated successfully." })
          : tr("ppl.validation.toasts.activationFailedDesc", { defaultValue: "Unable to activate contribution." })),
        variant: isSuccess ? "default" : "destructive",
      });
      if (isSuccess) {
        await Promise.all([refetchAgentContributions(), refetchCount()]);
        if (selectedAssetType === "agent") {
          refetchAllAgents();
        }else if (selectedAssetType === "skill") {
          refetchAllSkills();
        }else if (selectedAssetType === "mcp") {
          refetchAllMcps();
        }
        const targetLanguages = languageOptions.map((lang) => `${lang.id}-${lang.label}`);
        // it is fire-and-forget api call, and it won't block the activation flow.
        void manifestLanguageTranslationMutation({
          variables: {
            contributionId: String(item?.contributionId || "").trim() || null,
            assetType: selectedAssetType,
            targetLanguage: targetLanguages
          },
        }).catch(() => {});
      } else {
        setReviewItems((prev) => prev.map((entry) => (
          entry.id === item.id ? { ...entry, deploymentStatus: "failed" } : entry
        )));
      }
    } catch (error) {
      setReviewItems((prev) => prev.map((entry) => (
        entry.id === item.id ? { ...entry, deploymentStatus: "failed" } : entry
      )));
      toast({
        title: tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
        description: error?.message || tr("ppl.validation.toasts.activationFailedDesc", { defaultValue: "Unable to activate contribution." }),
        variant: "destructive",
      });
    } finally {
      setIsDeployingFromModal(false);
    }
  };

  const handleReject = async (item) => {
    if (!ensureReviewerRanAgent(item)) return;
    setActionLoading(true);
    setRejectingRowId(item?.id || null);
    try {
      if (selectedAssetType === "dataproduct") {
        const dataProductId = Number.parseInt(
          String(item?.dataProductId ?? item?.rawRow?.dataProductId ?? item?.rawRow?.id ?? item?.agentId ?? item?.id ?? "").trim(),
          10
        );
        if (!Number.isFinite(dataProductId)) {
          throw new Error(tr("ppl.validation.errors.missingDataProductId", { defaultValue: "Unable to identify Data Product ID." }));
        }
        const response = await updateDataProductContributionStatus({
          variables: {
            dataProductId,
            status: "rejected",
          },
        });
        const payload = response?.data?.updateDataProductContributionStatus;
        if (!payload) {
          throw new Error(tr("ppl.validation.errors.dataProductStatusMissingResponse", {
            defaultValue: "Data Product status update response is missing.",
          }));
        }
        const isSuccess = Number(payload?.statusCode) === 200;
        toast({
          title: isSuccess
            ? tr("ppl.registerActivate.dashboard.toasts.rejected.title", { defaultValue: "Contribution rejected" })
            : tr("ppl.registerActivate.dashboard.toasts.rejectionFailed.title", { defaultValue: "Rejection failed" }),
          description:
            String(payload?.statusMessage || payload?.statusDetails || "").trim() ||
            (isSuccess
              ? tr("ppl.registerActivate.dashboard.toasts.rejected.desc", { defaultValue: "Rejected successfully." })
              : tr("ppl.registerActivate.dashboard.toasts.rejectionFailed.desc", { defaultValue: "Unable to reject contribution." })),
          variant: isSuccess ? "default" : "destructive",
        });
        if (isSuccess) {
          try {
            await refreshReviewPageData();
          } catch {
            toast({
              title: tr("Unable to refresh data"),
              description: tr("ppl.validation.errors.dataProductRefreshFailed", {
                defaultValue: "Action succeeded, but list refresh failed.",
              }),
              variant: "destructive",
            });
          }
          setReviewDetailItem(null);
        }
        return;
      }
      if (selectedAssetType === "mcp") {
        const mcpId = Number(item?.contributionId || item?.id);
        if (!Number.isFinite(mcpId) || mcpId <= 0) {
          throw new Error(tr("ppl.validation.toasts.mcpStatusInvalidId", { defaultValue: "Invalid MCP contribution ID." }));
        }
        const response = await updateMcpStatusContributionMutation({
          variables: {
            id: mcpId,
            status: "rejected",
          },
        });
        const payload = response?.data?.updateMcpStatusContribution;
        const isSuccess = String(payload?.status || "").toLowerCase() === "success";
        toast({
          title: isSuccess
            ? tr("ppl.registerActivate.dashboard.toasts.rejected.title", { defaultValue: "Contribution rejected" })
            : tr("ppl.registerActivate.dashboard.toasts.rejectionFailed.title", { defaultValue: "Rejection failed" }),
          description: payload?.statusMessage || (isSuccess
            ? tr("ppl.registerActivate.dashboard.toasts.rejected.desc", { defaultValue: "Rejected successfully." })
            : tr("ppl.registerActivate.dashboard.toasts.rejectionFailed.desc", { defaultValue: "Unable to reject contribution." })),
          variant: isSuccess ? "default" : "destructive",
        });
        if (isSuccess) {
          await refreshReviewPageData();
          setReviewDetailItem(null);
        }
        return;
      }
      if (selectedAssetType === "skill") {
        const skillId = Number(item?.agentId || item?.id);
        if (!Number.isFinite(skillId) || skillId <= 0) {
          throw new Error(tr("ppl.validation.toasts.skillStatusInvalidId", { defaultValue: "Invalid Skill contribution ID." }));
        }
        const response = await rejectSkillContributionMutation({
          variables: {
            skillId,
          },
        });
        const payload = response?.data?.rejectSkillContribution;
        const isSuccess = payload?.statusCode === 200;
        toast({
          title: isSuccess
            ? tr("ppl.registerActivate.dashboard.toasts.rejected.title", { defaultValue: "Contribution rejected" })
            : tr("ppl.registerActivate.dashboard.toasts.rejectionFailed.title", { defaultValue: "Rejection failed" }),
          description: payload?.statusMessage || (isSuccess
            ? tr("ppl.registerActivate.dashboard.toasts.rejected.desc", { defaultValue: "Rejected successfully." })
            : tr("ppl.registerActivate.dashboard.toasts.rejectionFailed.desc", { defaultValue: "Unable to reject contribution." })),
          variant: isSuccess ? "default" : "destructive",
        });
        if (isSuccess) {
          await refreshReviewPageData();
          setReviewDetailItem(null);
        }
        return;
      }
      if (selectedAssetType === "plugin") {
        const pluginId = Number(item?.agentId || item?.id);
        if (!Number.isFinite(pluginId) || pluginId <= 0) {
          throw new Error(tr("ppl.validation.toasts.pluginStatusInvalidId", { defaultValue: "Invalid Plugin contribution ID." }));
        }
        const response = await rejectPluginContributionMutation({
          variables: {
            pluginId,
          },
        });
        const payload = response?.data?.rejectPluginContribution;
        const isSuccess = Number(payload?.statusCode) === 200;
        toast({
          title: isSuccess
            ? tr("ppl.registerActivate.dashboard.toasts.rejected.title", { defaultValue: "Contribution rejected" })
            : tr("ppl.registerActivate.dashboard.toasts.rejectionFailed.title", { defaultValue: "Rejection failed" }),
          description: payload?.statusMessage || (isSuccess
            ? tr("ppl.registerActivate.dashboard.toasts.rejected.desc", { defaultValue: "Rejected successfully." })
            : tr("ppl.registerActivate.dashboard.toasts.rejectionFailed.desc", { defaultValue: "Unable to reject contribution." })),
          variant: isSuccess ? "default" : "destructive",
        });
        if (isSuccess) {
          await refreshReviewPageData();
          setReviewDetailItem(null);
        }
        return;
      }
      const response = await rejectContributionMutation({
        variables: {
          agentId: Number(item.agentId),
          mergeRef: item.mergeRef || null,
          name: item.agentName || null,
        },
      });
      const payload = response?.data?.rejectContribution;
      const isSuccess = payload?.statusCode === 200;
      toast({
        title: isSuccess
          ? tr("ppl.registerActivate.dashboard.toasts.rejected.title", { defaultValue: "Contribution rejected" })
          : tr("ppl.registerActivate.dashboard.toasts.rejectionFailed.title", { defaultValue: "Rejection failed" }),
        description: payload?.statusMessage || (isSuccess
          ? tr("ppl.registerActivate.dashboard.toasts.rejected.desc", { defaultValue: "Rejected successfully." })
          : tr("ppl.registerActivate.dashboard.toasts.rejectionFailed.desc", { defaultValue: "Unable to reject contribution." })),
        variant: isSuccess ? "default" : "destructive",
      });
      if (isSuccess) {
        await refreshReviewPageData();
        setReviewDetailItem(null);
      }
    } catch (error) {
      toast({
        title: tr("ppl.registerActivate.dashboard.toasts.rejectionFailed.title", { defaultValue: "Rejection failed" }),
        description: error?.message || tr("ppl.registerActivate.dashboard.toasts.rejectionFailed.desc", { defaultValue: "Unable to reject contribution." }),
        variant: "destructive",
      });
    } finally {
      setRejectingRowId(null);
      setActionLoading(false);
    }
  };
  const handleApprove = async (item) => {
    if (!ensureReviewerRanAgent(item)) return;
    setActionLoading(true);
    setApprovingRowId(item?.id || null);
    try {
      if (selectedAssetType === "dataproduct") {
        const dataProductId = Number.parseInt(
          String(item?.dataProductId ?? item?.rawRow?.dataProductId ?? item?.rawRow?.id ?? item?.agentId ?? item?.id ?? "").trim(),
          10
        );
        if (!Number.isFinite(dataProductId)) {
          throw new Error(tr("ppl.validation.errors.missingDataProductId", { defaultValue: "Unable to identify Data Product ID." }));
        }
        const response = await updateDataProductContributionStatus({
          variables: {
            dataProductId,
            status: "approved",
          },
        });
        const payload = response?.data?.updateDataProductContributionStatus;
        if (!payload) {
          throw new Error(tr("ppl.validation.errors.dataProductStatusMissingResponse", {
            defaultValue: "Data Product status update response is missing.",
          }));
        }
        const isSuccess = Number(payload?.statusCode) === 200;
        toast({
          title: isSuccess
            ? tr("ppl.registerActivate.dashboard.toasts.approved.title", { defaultValue: "Contribution approved" })
            : tr("ppl.registerActivate.dashboard.toasts.approvalFailed.title", { defaultValue: "Approval failed" }),
          description:
            String(payload?.statusMessage || payload?.statusDetails || "").trim() ||
            (isSuccess
              ? tr("ppl.registerActivate.dashboard.toasts.approved.desc", { defaultValue: "Approved successfully." })
              : tr("ppl.registerActivate.dashboard.toasts.approvalFailed.desc", { defaultValue: "Unable to approve contribution." })),
          variant: isSuccess ? "default" : "destructive",
        });
        if (isSuccess) {
          try {
            await refreshReviewPageData();
          } catch {
            toast({
              title: tr("Unable to refresh data"),
              description: tr("ppl.validation.errors.dataProductRefreshFailed", {
                defaultValue: "Action succeeded, but list refresh failed.",
              }),
              variant: "destructive",
            });
          }
          setReviewDetailItem(null);
        }
        return;
      }
      if (selectedAssetType === "mcp") {
        const mcpId = Number(item?.contributionId || item?.id);
        if (!Number.isFinite(mcpId) || mcpId <= 0) {
          throw new Error(tr("ppl.validation.toasts.mcpStatusInvalidId", { defaultValue: "Invalid MCP contribution ID." }));
        }
        const response = await updateMcpStatusContributionMutation({
          variables: {
            id: mcpId,
            status: "approved",
          },
        });
        const payload = response?.data?.updateMcpStatusContribution;
        const isSuccess = String(payload?.status || "").toLowerCase() === "success";
        toast({
          title: isSuccess
            ? tr("ppl.registerActivate.dashboard.toasts.approved.title", { defaultValue: "Contribution approved" })
            : tr("ppl.registerActivate.dashboard.toasts.approvalFailed.title", { defaultValue: "Approval failed" }),
          description: payload?.statusMessage || (isSuccess
            ? tr("ppl.registerActivate.dashboard.toasts.approved.desc", { defaultValue: "Approved successfully." })
            : tr("ppl.registerActivate.dashboard.toasts.approvalFailed.desc", { defaultValue: "Unable to approve contribution." })),
          variant: isSuccess ? "default" : "destructive",
        });
        if (isSuccess) {
          await refreshReviewPageData();
          setReviewDetailItem(null);
        }
        return;
      }
      if (selectedAssetType === "skill") {
        const skillId = Number(item?.agentId || item?.id);
        if (!Number.isFinite(skillId) || skillId <= 0) {
          throw new Error(tr("ppl.validation.toasts.skillStatusInvalidId", { defaultValue: "Invalid Skill contribution ID." }));
        }
        const response = await approveSkillContributionMutation({
          variables: {
            skillId,
          },
        });
        const payload = response?.data?.approveSkillContribution;
        const isSuccess = payload?.statusCode === 200;
        toast({
          title: isSuccess
            ? tr("ppl.registerActivate.dashboard.toasts.approved.title", { defaultValue: "Contribution approved" })
            : tr("ppl.registerActivate.dashboard.toasts.approvalFailed.title", { defaultValue: "Approval failed" }),
          description: payload?.statusMessage || (isSuccess
            ? tr("ppl.registerActivate.dashboard.toasts.approved.desc", { defaultValue: "Approved successfully." })
            : tr("ppl.registerActivate.dashboard.toasts.approvalFailed.desc", { defaultValue: "Unable to approve contribution." })),
          variant: isSuccess ? "default" : "destructive",
        });
        if (isSuccess) {
          await refreshReviewPageData();
          setReviewDetailItem(null);
        }
        return;
      }
      if (selectedAssetType === "plugin") {
        const pluginId = Number(item?.agentId || item?.id);
        if (!Number.isFinite(pluginId) || pluginId <= 0) {
          throw new Error(tr("ppl.validation.toasts.pluginStatusInvalidId", { defaultValue: "Invalid Plugin contribution ID." }));
        }
        const response = await approvePluginContributionMutation({
          variables: {
            pluginId,
          },
        });
        const payload = response?.data?.approvePluginContribution;
        const isSuccess = Number(payload?.statusCode) === 200;
        toast({
          title: isSuccess
            ? tr("ppl.registerActivate.dashboard.toasts.approved.title", { defaultValue: "Contribution approved" })
            : tr("ppl.registerActivate.dashboard.toasts.approvalFailed.title", { defaultValue: "Approval failed" }),
          description: payload?.statusMessage || (isSuccess
            ? tr("ppl.registerActivate.dashboard.toasts.approved.desc", { defaultValue: "Approved successfully." })
            : tr("ppl.registerActivate.dashboard.toasts.approvalFailed.desc", { defaultValue: "Unable to approve contribution." })),
          variant: isSuccess ? "default" : "destructive",
        });
        if (isSuccess) {
          setPluginApprovedRowIds((prev) => ({ ...prev, [item.id]: true }));
          await refreshReviewPageData();
        }
        return;
      }
      if (isDeployedAgentInReview(item)) {
        const agentIdNum = Number(item.agentId);
        if (!Number.isFinite(agentIdNum) || agentIdNum <= 0) {
          toast({
            title: tr("ppl.registerActivate.dashboard.toasts.approvalFailed.title", { defaultValue: "Approval failed" }),
            description: tr("ppl.registerActivate.dashboard.toasts.approvalFailed.desc", {
              defaultValue: "Unable to approve contribution.",
            }),
            variant: "destructive",
          });
          return;
        }
        const response = await approveDeployedAgentContribution({
          variables: {
            agentId: agentIdNum,
            branch: item?.branch || "",
          },
        });
        const gqlErrors = response?.errors;
        if (Array.isArray(gqlErrors) && gqlErrors.length > 0) {
          toast({
            title: tr("ppl.registerActivate.dashboard.toasts.approvalFailed.title", { defaultValue: "Approval failed" }),
            description:
              gqlErrors.map((e) => e?.message).filter(Boolean).join("; ") ||
              tr("ppl.registerActivate.dashboard.toasts.approvalFailed.desc", {
                defaultValue: "Unable to approve contribution.",
              }),
            variant: "destructive",
          });
          return;
        }
        const payload = response?.data?.updateApproveStatus;
        if (payload == null || typeof payload !== "object") {
          toast({
            title: tr("ppl.registerActivate.dashboard.toasts.approvalFailed.title", { defaultValue: "Approval failed" }),
            description: tr("ppl.registerActivate.dashboard.toasts.approvalFailed.desc", {
              defaultValue: "Unable to approve contribution.",
            }),
            variant: "destructive",
          });
          return;
        }
        const isSuccess = Number(payload?.statusCode) === 200;
        if (!isSuccess) {
          toast({
            title: tr("ppl.registerActivate.dashboard.toasts.approvalFailed.title", { defaultValue: "Approval failed" }),
            description:
              String(payload?.statusMessage || "").trim() ||
              tr("ppl.registerActivate.dashboard.toasts.approvalFailed.desc", {
                defaultValue: "Unable to approve contribution.",
              }),
            variant: "destructive",
          });
          return;
        }
        let publishResponse;
        try {
          publishResponse = await publishPackagedAgentContribution({
            variables: { agentId: agentIdNum },
          });
        } catch (publishErr) {
          await refreshReviewPageData();
          toast({
            title: tr("ppl.validation.deployedApprove.publishFailedTitle", {
              defaultValue: "Publish failed",
            }),
            description:
              publishErr?.message ||
              tr("ppl.validation.deployedApprove.publishFailedDesc", {
                defaultValue: "Approval succeeded, but publishing failed. Try again or contact support.",
              }),
            variant: "destructive",
          });
          return;
        }
        const publishGqlErrors = publishResponse?.errors;
        if (Array.isArray(publishGqlErrors) && publishGqlErrors.length > 0) {
          await refreshReviewPageData();
          toast({
            title: tr("ppl.validation.deployedApprove.publishFailedTitle", {
              defaultValue: "Publish failed",
            }),
            description:
              publishGqlErrors.map((e) => e?.message).filter(Boolean).join("; ") ||
              tr("ppl.validation.deployedApprove.publishFailedDesc", {
                defaultValue: "Approval succeeded, but publishing failed. Try again or contact support.",
              }),
            variant: "destructive",
          });
          return;
        }
        const publishPayload = publishResponse?.data?.packageUpdateDeployStatus;
        if (publishPayload == null || typeof publishPayload !== "object") {
          await refreshReviewPageData();
          toast({
            title: tr("ppl.validation.deployedApprove.publishFailedTitle", {
              defaultValue: "Publish failed",
            }),
            description: tr("ppl.validation.deployedApprove.publishFailedDesc", {
              defaultValue: "Approval succeeded, but publishing failed. Try again or contact support.",
            }),
            variant: "destructive",
          });
          return;
        }
        const publishOk = Number(publishPayload?.statusCode) === 200;
        if (!publishOk) {
          await refreshReviewPageData();
          toast({
            title: tr("ppl.validation.deployedApprove.publishFailedTitle", {
              defaultValue: "Publish failed",
            }),
            description:
              String(publishPayload?.statusMessage || "").trim() ||
              tr("ppl.validation.deployedApprove.publishFailedDesc", {
                defaultValue: "Approval succeeded, but publishing failed. Try again or contact support.",
              }),
            variant: "destructive",
          });
          return;
        }
        const deployedAgentName = String(item?.agentName || item?.name || "").trim().toLowerCase();
        const hasAnotherDeployedEntryWithSameName =
          Boolean(deployedAgentName) && (deployedAgentNameCounts.get(deployedAgentName) || 0) > 1;
        let vectorResponse;
        try {
          vectorResponse = await addAgentToVectorStore({
            variables: hasAnotherDeployedEntryWithSameName
              ? { agentId: agentIdNum, updated: true }
              : { agentId: agentIdNum },
          });
        } catch (vectorErr) {
          await refreshReviewPageData();
          toast({
            title: tr("ppl.validation.deployedApprove.vectorStoreFailedTitle", {
              defaultValue: "Vector store failed",
            }),
            description:
              vectorErr?.message ||
              tr("ppl.validation.deployedApprove.vectorStoreFailedDesc", {
                defaultValue:
                  "Approval and publish succeeded, but adding the manifest to the vector store failed. Try again or contact support.",
              }),
            variant: "destructive",
          });
          return;
        }
        const vectorGqlErrors = vectorResponse?.errors;
        if (Array.isArray(vectorGqlErrors) && vectorGqlErrors.length > 0) {
          await refreshReviewPageData();
          toast({
            title: tr("ppl.validation.deployedApprove.vectorStoreFailedTitle", {
              defaultValue: "Vector store failed",
            }),
            description:
              vectorGqlErrors.map((e) => e?.message).filter(Boolean).join("; ") ||
              tr("ppl.validation.deployedApprove.vectorStoreFailedDesc", {
                defaultValue:
                  "Approval and publish succeeded, but adding the manifest to the vector store failed. Try again or contact support.",
              }),
            variant: "destructive",
          });
          return;
        }
        const vectorPayload = vectorResponse?.data?.approveDeployedAgent;
        if (vectorPayload == null || typeof vectorPayload !== "object") {
          await refreshReviewPageData();
          toast({
            title: tr("ppl.validation.deployedApprove.vectorStoreFailedTitle", {
              defaultValue: "Vector store failed",
            }),
            description: tr("ppl.validation.deployedApprove.vectorStoreFailedDesc", {
              defaultValue:
                "Approval and publish succeeded, but adding the manifest to the vector store failed. Try again or contact support.",
            }),
            variant: "destructive",
          });
          return;
        }
        const vectorOk = Number(vectorPayload?.statusCode) === 200;
        if (!vectorOk) {
          await refreshReviewPageData();
          toast({
            title: tr("ppl.validation.deployedApprove.vectorStoreFailedTitle", {
              defaultValue: "Vector store failed",
            }),
            description:
              String(vectorPayload?.statusMessage || "").trim() ||
              tr("ppl.validation.deployedApprove.vectorStoreFailedDesc", {
                defaultValue:
                  "Approval and publish succeeded, but adding the manifest to the vector store failed. Try again or contact support.",
              }),
            variant: "destructive",
          });
          return;
        }
        toast({
          title: tr("ppl.validation.deployedApprove.deployedAgentFullSuccessTitle", { defaultValue: "Successful" }),
          description: String(vectorPayload?.statusMessage || publishPayload?.statusMessage || "").trim() || undefined,
          variant: "default",
        });
        await refreshReviewPageData();
        setReviewDetailItem(null);
        return;
      }
      if (isPackagedAgentType(item)) {
        const agentIdNum = Number(item.agentId);
        if (!Number.isFinite(agentIdNum) || agentIdNum <= 0) {
          toast({
            title: tr("ppl.registerActivate.dashboard.toasts.approvalFailed.title", { defaultValue: "Approval failed" }),
            description: tr("ppl.registerActivate.dashboard.toasts.approvalFailed.desc", {
              defaultValue: "Unable to approve contribution.",
            }),
            variant: "destructive",
          });
          return;
        }
        const response = await approvePackagedAgentContribution({
          variables: {
            agentId: agentIdNum,
            branch: item?.branch || "",
          },
        });
        const gqlErrors = response?.errors;
        if (Array.isArray(gqlErrors) && gqlErrors.length > 0) {
          toast({
            title: tr("ppl.registerActivate.dashboard.toasts.approvalFailed.title", { defaultValue: "Approval failed" }),
            description:
              gqlErrors.map((e) => e?.message).filter(Boolean).join("; ") ||
              tr("ppl.registerActivate.dashboard.toasts.approvalFailed.desc", {
                defaultValue: "Unable to approve contribution.",
              }),
            variant: "destructive",
          });
          return;
        }
        const payload = response?.data?.packageUpdateApproveStatus;
        if (payload == null || typeof payload !== "object") {
          toast({
            title: tr("ppl.registerActivate.dashboard.toasts.approvalFailed.title", { defaultValue: "Approval failed" }),
            description: tr("ppl.registerActivate.dashboard.toasts.approvalFailed.desc", {
              defaultValue: "Unable to approve contribution.",
            }),
            variant: "destructive",
          });
          return;
        }
        const isSuccess = Number(payload?.statusCode) === 200;
        toast({
          title: isSuccess
            ? tr("ppl.registerActivate.dashboard.toasts.approved.title", { defaultValue: "Contribution approved" })
            : tr("ppl.registerActivate.dashboard.toasts.approvalFailed.title", { defaultValue: "Approval failed" }),
          description:
            String(payload?.statusMessage || "").trim() ||
            (isSuccess
              ? tr("ppl.registerActivate.dashboard.toasts.approved.desc", { defaultValue: "Approved successfully." })
              : tr("ppl.registerActivate.dashboard.toasts.approvalFailed.desc", {
                  defaultValue: "Unable to approve contribution.",
                })),
          variant: isSuccess ? "default" : "destructive",
        });
        if (isSuccess) {
          setPackagedApprovedRowIds((prev) => ({ ...prev, [item.id]: true }));
          await refreshReviewPageData();
        }
        return;
      }
      const response = await approveContributionMutation({
        variables: {
          agentId: Number(item.agentId),
          mergeRef: item.mergeRef || null,
          name: item.agentName || null,
        },
      });
      const payload = response?.data?.approveContribution;
      const isSuccess = payload?.statusCode === 200;
      toast({
        title: isSuccess
          ? tr("ppl.registerActivate.dashboard.toasts.approved.title", { defaultValue: "Contribution approved" })
          : tr("ppl.registerActivate.dashboard.toasts.approvalFailed.title", { defaultValue: "Approval failed" }),
        description: payload?.statusMessage || (isSuccess
          ? tr("ppl.registerActivate.dashboard.toasts.approved.desc", { defaultValue: "Approved successfully." })
          : tr("ppl.registerActivate.dashboard.toasts.approvalFailed.desc", { defaultValue: "Unable to approve contribution." })),
        variant: isSuccess ? "default" : "destructive",
      });
      if (isSuccess) {
        await refreshReviewPageData();
        setReviewDetailItem(null);
      }
    } catch (error) {
      const packagedOrDeployedApproveFailed =
        selectedAssetType === "agent" && item && (isPackagedAgentType(item) || isDeployedAgentInReview(item));
      toast({
        title: tr("ppl.registerActivate.dashboard.toasts.approvalFailed.title", { defaultValue: "Approval failed" }),
        description: packagedOrDeployedApproveFailed
          ? tr("ppl.registerActivate.dashboard.toasts.approvalFailed.desc", { defaultValue: "Unable to approve contribution." })
          : error?.message || tr("ppl.registerActivate.dashboard.toasts.approvalFailed.desc", { defaultValue: "Unable to approve contribution." }),
        variant: "destructive",
      });
    } finally {
      setApprovingRowId(null);
      setActionLoading(false);
    }
  };
  const handleNeedsChange = async (item) => {
    if (!ensureReviewerRanAgent(item)) return;
    setActionLoading(true);
    setNeedsChangingRowId(item?.id || null);
    try {
      if (selectedAssetType === "dataproduct") {
        const dataProductId = Number.parseInt(
          String(item?.dataProductId ?? item?.rawRow?.dataProductId ?? item?.rawRow?.id ?? item?.agentId ?? item?.id ?? "").trim(),
          10
        );
        if (!Number.isFinite(dataProductId)) {
          throw new Error(tr("ppl.validation.errors.missingDataProductId", { defaultValue: "Unable to identify Data Product ID." }));
        }
        const response = await updateDataProductContributionStatus({
          variables: {
            dataProductId,
            status: "needs_changes",
          },
        });
        const payload = response?.data?.updateDataProductContributionStatus;
        if (!payload) {
          throw new Error(tr("ppl.validation.errors.dataProductStatusMissingResponse", {
            defaultValue: "Data Product status update response is missing.",
          }));
        }
        const isSuccess = Number(payload?.statusCode) === 200;
        toast({
          title: isSuccess
            ? tr("ppl.validation.toasts.needsChanges", {
              defaultValue: "Marked as Needs Changes: {{agent}}",
              agent: item.agentName,
            })
            : tr("ppl.validation.toasts.needsChangesFailed", { defaultValue: "Needs Changes update failed" }),
          description:
            String(payload?.statusMessage || payload?.statusDetails || "").trim() ||
            (isSuccess
              ? tr("ppl.validation.toasts.needsChangesSuccessDesc", { defaultValue: "Status updated successfully." })
              : tr("ppl.validation.toasts.needsChangesFailedDesc", { defaultValue: "Unable to update status." })),
          variant: isSuccess ? "default" : "destructive",
        });
        if (isSuccess) {
          try {
            await refreshReviewPageData();
          } catch {
            toast({
              title: tr("Unable to refresh data"),
              description: tr("ppl.validation.errors.dataProductRefreshFailed", {
                defaultValue: "Action succeeded, but list refresh failed.",
              }),
              variant: "destructive",
            });
          }
          setReviewDetailItem(null);
        }
        return;
      }
      if (selectedAssetType === "mcp") {
        const mcpId = Number(item?.contributionId || item?.id);
        if (!Number.isFinite(mcpId) || mcpId <= 0) {
          throw new Error(tr("ppl.validation.toasts.mcpStatusInvalidId", { defaultValue: "Invalid MCP contribution ID." }));
        }
        const response = await updateMcpStatusContributionMutation({
          variables: {
            id: mcpId,
            status: "needs_changes",
          },
        });
        const payload = response?.data?.updateMcpStatusContribution;
        const isSuccess = String(payload?.status || "").toLowerCase() === "success";
        toast({
          title: isSuccess
            ? tr("ppl.validation.toasts.needsChanges", {
              defaultValue: "Marked as Needs Changes: {{agent}}",
              agent: item.agentName,
            })
            : tr("ppl.validation.toasts.needsChangesFailed", { defaultValue: "Needs Changes update failed" }),
          description: payload?.statusMessage || (isSuccess
            ? tr("ppl.validation.toasts.needsChangesSuccessDesc", { defaultValue: "Status updated successfully." })
            : tr("ppl.validation.toasts.needsChangesFailedDesc", { defaultValue: "Unable to update status." })),
          variant: isSuccess ? "default" : "destructive",
        });
        if (isSuccess) {
          await refreshReviewPageData();
          setReviewDetailItem(null);
        }
        return;
      }
      if (selectedAssetType === "skill") {
        const skillId = Number(item?.agentId || item?.id);
        if (!Number.isFinite(skillId) || skillId <= 0) {
          throw new Error(tr("ppl.validation.toasts.skillStatusInvalidId", { defaultValue: "Invalid Skill contribution ID." }));
        }
        const response = await needsChangesSkillContributionMutation({
          variables: {
            skillId,
          },
        });
        const payload = response?.data?.needsChangesSkillContribution;
        const isSuccess = payload?.statusCode === 200;
        toast({
          title: isSuccess
            ? tr("ppl.validation.toasts.needsChanges", {
              defaultValue: "Marked as Needs Changes: {{agent}}",
              agent: item.agentName,
            })
            : tr("ppl.validation.toasts.needsChangesFailed", { defaultValue: "Needs Changes update failed" }),
          description: payload?.statusMessage || (isSuccess
            ? tr("ppl.validation.toasts.needsChangesSuccessDesc", { defaultValue: "Status updated successfully." })
            : tr("ppl.validation.toasts.needsChangesFailedDesc", { defaultValue: "Unable to update status." })),
          variant: isSuccess ? "default" : "destructive",
        });
        if (isSuccess) {
          await refreshReviewPageData();
          setReviewDetailItem(null);
        }
        return;
      }
      if (selectedAssetType === "plugin") {
        const pluginId = Number(item?.agentId || item?.id);
        if (!Number.isFinite(pluginId) || pluginId <= 0) {
          throw new Error(tr("ppl.validation.toasts.pluginStatusInvalidId", { defaultValue: "Invalid Plugin contribution ID." }));
        }
        const response = await needsChangesPluginContributionMutation({
          variables: {
            pluginId,
          },
        });
        const payload = response?.data?.needsChangesPluginContribution;
        const isSuccess = Number(payload?.statusCode) === 200;
        toast({
          title: isSuccess
            ? tr("ppl.validation.toasts.needsChanges", {
              defaultValue: "Marked as Needs Changes: {{agent}}",
              agent: item.agentName,
            })
            : tr("ppl.validation.toasts.needsChangesFailed", { defaultValue: "Needs Changes update failed" }),
          description: payload?.statusMessage || (isSuccess
            ? tr("ppl.validation.toasts.needsChangesSuccessDesc", { defaultValue: "Status updated successfully." })
            : tr("ppl.validation.toasts.needsChangesFailedDesc", { defaultValue: "Unable to update status." })),
          variant: isSuccess ? "default" : "destructive",
        });
        if (isSuccess) {
          await refreshReviewPageData();
          setReviewDetailItem(null);
        }
        return;
      }
      const response = await needsChangesContributionMutation({
        variables: {
          agentId: Number(item.agentId),
        },
      });
      const payload = response?.data?.needsChangesContribution;
      const isSuccess = payload?.statusCode === 200;
      toast({
        title: isSuccess
          ? tr("ppl.validation.toasts.needsChanges", {
            defaultValue: "Marked as Needs Changes: {{agent}}",
            agent: item.agentName,
          })
          : tr("ppl.validation.toasts.needsChangesFailed", { defaultValue: "Needs Changes update failed" }),
        description: payload?.statusMessage || (isSuccess
          ? tr("ppl.validation.toasts.needsChangesSuccessDesc", { defaultValue: "Status updated successfully." })
          : tr("ppl.validation.toasts.needsChangesFailedDesc", { defaultValue: "Unable to update status." })),
        variant: isSuccess ? "default" : "destructive",
      });
      if (isSuccess) {
        await refreshReviewPageData();
        setReviewDetailItem(null);
      }
    } catch (error) {
      toast({
        title: tr("ppl.validation.toasts.needsChangesFailed", { defaultValue: "Needs Changes update failed" }),
        description: error?.message || tr("ppl.validation.toasts.needsChangesFailedDesc", { defaultValue: "Unable to update status." }),
        variant: "destructive",
      });
    } finally {
      setNeedsChangingRowId(null);
      setActionLoading(false);
    }
  };
  const handleDeactivate = (item) => {
    setReviewItems((prev) => prev.map((i) => i.id === item.id ? { ...i, deploymentStatus: undefined, deploymentRuntime: "" } : i));
    toast({
      title: tr("ppl.validation.toasts.deactivated", {
        defaultValue: "Deactivated: {{agent}}",
        agent: item.agentName,
      }),
    });
  };

  const handleApproveActivate = async(item) => {
    if (selectedAssetType === "dataproduct") {
      const normalizedStatus = String(item?.backendStatus || item?.status || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
      if (normalizedStatus !== "approved") {
        toast({
          title: tr("Unable to process action"),
          description: tr("ppl.validation.errors.dataProductActivateOnlyApproved", {
            defaultValue: "Activate is allowed only for approved Data Products.",
          }),
          variant: "destructive",
        });
        return;
      }
      const dataProductId = Number.parseInt(
        String(item?.dataProductId ?? item?.rawRow?.dataProductId ?? item?.rawRow?.id ?? item?.agentId ?? item?.id ?? "").trim(),
        10
      );
      if (!Number.isFinite(dataProductId)) {
        toast({
          title: tr("Unable to process action"),
          description: tr("ppl.validation.errors.missingDataProductId", { defaultValue: "Unable to identify Data Product ID." }),
          variant: "destructive",
        });
        return;
      }
      setActionLoading(true);
      setActivatingRowId(item?.id || null);
      try {
        const response = await activateDataProductContribution({
          variables: {
            dataProductId,
          },
        });
        const payload = response?.data?.activateDataProductContribution;
        if (!payload) {
          throw new Error(tr("ppl.validation.errors.dataProductActivateMissingResponse", {
            defaultValue: "Data Product activation response is missing.",
          }));
        }
        const isSuccess = Number(payload?.statusCode) === 200;
        toast({
          title: isSuccess
            ? tr("ppl.validation.toasts.activatedSuccess", { defaultValue: "Activated successfully" })
            : tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
          description:
            String(payload?.statusMessage || payload?.statusDetails || "").trim() ||
            (isSuccess
              ? tr("ppl.validation.toasts.deployedSuccessDesc", { defaultValue: "Activated successfully." })
              : tr("ppl.validation.toasts.activationFailedDesc", { defaultValue: "Unable to activate contribution." })),
          variant: isSuccess ? "default" : "destructive",
        });
        if (isSuccess) {
          setDataProductActivatedRowIds((prev) => ({ ...prev, [item.id]: true }));
          try {
            await refreshReviewPageData();
          } catch {
            toast({
              title: tr("Unable to refresh data"),
              description: tr("ppl.validation.errors.dataProductRefreshFailed", {
                defaultValue: "Action succeeded, but list refresh failed.",
              }),
              variant: "destructive",
            });
          }
          setReviewDetailItem(null);
        }
      } catch (error) {
        toast({
          title: tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
          description: error?.message || tr("ppl.validation.toasts.activationFailedDesc", { defaultValue: "Unable to activate contribution." }),
          variant: "destructive",
        });
      } finally {
        setActivatingRowId(null);
        setActionLoading(false);
      }
      return;
    }
    if (selectedAssetType === "mcp") {
      const mcpId = Number(item?.contributionId || item?.id);
      if (!Number.isFinite(mcpId) || mcpId <= 0) {
        toast({
          title: tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
          description: tr("ppl.validation.toasts.mcpStatusInvalidId", { defaultValue: "Invalid MCP contribution ID." }),
          variant: "destructive",
        });
        return;
      }
      setActionLoading(true);
      setActivatingRowId(item?.id || null);
      setReviewItems((prev) => prev.map((i) => (
        i.id === item.id ? { ...i, deploymentStatus: "deploying" } : i
      )));
      activateMcpContributionMutation({
        variables: { id: mcpId },
      })
        .then(async (response) => {
          const payload = response?.data?.activateMcpContribution;
          const isSuccess = String(payload?.status || "").toLowerCase() === "success";
          toast({
            title: isSuccess
              ? tr("ppl.validation.toasts.deployed", { defaultValue: "{{agent}} deployed successfully!", agent: item.agentName })
              : tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
            description: payload?.statusMessage || (isSuccess
              ? tr("ppl.validation.toasts.deployedSuccessDesc", { defaultValue: "Activated successfully." })
              : tr("ppl.validation.toasts.activationFailedDesc", { defaultValue: "Unable to activate contribution." })),
            variant: isSuccess ? "default" : "destructive",
          });
          if (isSuccess) {
            await refreshReviewPageData();
            setReviewDetailItem(null);
          } else {
            setReviewItems((prev) => prev.map((i) => (
              i.id === item.id ? { ...i, deploymentStatus: undefined } : i
            )));
          }
        })
        .catch((error) => {
          setReviewItems((prev) => prev.map((i) => (
            i.id === item.id ? { ...i, deploymentStatus: undefined } : i
          )));
          toast({
            title: tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
            description: error?.message || tr("ppl.validation.toasts.activationFailedDesc", { defaultValue: "Unable to activate contribution." }),
            variant: "destructive",
          });
        })
        .finally(() => {
          setActivatingRowId(null);
          setActionLoading(false);
        });
      return;
    }
    if (selectedAssetType === "skill") {
      const skillId = Number(item?.agentId || item?.id);
      if (!Number.isFinite(skillId) || skillId <= 0) {
        toast({
          title: tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
          description: tr("ppl.validation.toasts.skillStatusInvalidId", { defaultValue: "Invalid Skill contribution ID." }),
          variant: "destructive",
        });
        return;
      }
      setActionLoading(true);
      setActivatingRowId(item?.id || null);
      setReviewItems((prev) => prev.map((i) => (
        i.id === item.id ? { ...i, deploymentStatus: "deploying" } : i
      )));
      activateSkillContributionMutation({
        variables: { skillId },
      })
        .then(async (response) => {
          const payload = response?.data?.activateSkillContribution;
          const isSuccess = payload?.statusCode === 200;
          toast({
            title: isSuccess
              ? tr("ppl.validation.toasts.deployed", { defaultValue: "{{agent}} deployed successfully!", agent: item.agentName })
              : tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
            description: payload?.statusMessage || (isSuccess
              ? tr("ppl.validation.toasts.deployedSuccessDesc", { defaultValue: "Activated successfully." })
              : tr("ppl.validation.toasts.activationFailedDesc", { defaultValue: "Unable to activate contribution." })),
            variant: isSuccess ? "default" : "destructive",
          });
          if (isSuccess) {
            await refreshReviewPageData();
            setReviewDetailItem(null);
          } else {
            setReviewItems((prev) => prev.map((i) => (
              i.id === item.id ? { ...i, deploymentStatus: undefined } : i
            )));
          }
        })
        .catch((error) => {
          setReviewItems((prev) => prev.map((i) => (
            i.id === item.id ? { ...i, deploymentStatus: undefined } : i
          )));
          toast({
            title: tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
            description: error?.message || tr("ppl.validation.toasts.activationFailedDesc", { defaultValue: "Unable to activate contribution." }),
            variant: "destructive",
          });
        })
        .finally(() => {
          setActivatingRowId(null);
          setActionLoading(false);
        });
      return;
    }
    if (selectedAssetType === "plugin") {
      const pluginId = Number(item?.agentId || item?.id);
      if (!Number.isFinite(pluginId) || pluginId <= 0) {
        toast({
          title: tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
          description: tr("ppl.validation.toasts.pluginStatusInvalidId", { defaultValue: "Invalid Plugin contribution ID." }),
          variant: "destructive",
        });
        return;
      }
      setActionLoading(true);
      setActivatingRowId(item?.id || null);
      try {
        const response = await activatePluginContributionMutation({
          variables: { pluginId },
        });
        const payload = response?.data?.activatePluginContribution;
        const isSuccess = Number(payload?.statusCode) === 200;
        toast({
          title: isSuccess
            ? tr("ppl.validation.toasts.deployed", { defaultValue: "{{agent}} deployed successfully!", agent: item.agentName })
            : tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
          description: payload?.statusMessage || (isSuccess
            ? tr("ppl.validation.toasts.deployedSuccessDesc", { defaultValue: "Activated successfully." })
            : tr("ppl.validation.toasts.activationFailedDesc", { defaultValue: "Unable to activate contribution." })),
          variant: isSuccess ? "default" : "destructive",
        });
        if (isSuccess) {
          setPluginPublishedRowIds((prev) => ({ ...prev, [item.id]: true }));
          setReviewItems((prev) => prev.map((entry) => (
            entry.id === item.id ? { ...entry, status: "approved", backendStatus: "approved", published: true } : entry
          )));
          await refreshReviewPageData();
          setReviewDetailItem(null);
        }
      } catch (error) {
        toast({
          title: tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
          description: error?.message || tr("ppl.validation.toasts.activationFailedDesc", { defaultValue: "Unable to activate contribution." }),
          variant: "destructive",
        });
      } finally {
        setActivatingRowId(null);
        setActionLoading(false);
      }
      return;
    }
    if (isDeployedAgentType(item)) {
      return;
    }
    setReviewDetailItem(null);
    if (isPackagedAgentType(item)) {
      const canPackagedDeploy = packagedApprovedRowIds[item.id] || item.status === "approved";
      if (!canPackagedDeploy) {
        toast({
          title: tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
          description: tr("ppl.validation.packagedActivate.approveFirst", {
            defaultValue: "Approve this packaged agent before activating.",
          }),
          variant: "destructive",
        });
        return;
      }
      const repoUrl = String(item?.repo_url ?? item?.repoUrl ?? "").trim();
      const branch = String(item?.branch ?? "").trim();
      const namespace = String(item?.name ?? "").trim();
      const agentName = String(item?.name ?? item?.agentName ?? "").trim();

      const matchedAuth = agentAuthData.find((data) => {
        const sameType = normalizeValue(data?.agentType) === "packaged";
        const sameAgentId =
          Number(data?.agentId) > 0 &&
          Number(item?.agentId) > 0 &&
          Number(data?.agentId) === Number(item?.agentId);
        const sameAgentName =
          normalizeValue(data?.agentName) === normalizeValue(item?.name || item?.agentName);

        return sameType && (sameAgentId || sameAgentName);
      });

      const authType = String(matchedAuth?.authType ?? "").trim();

      if (!repoUrl) {
        toast({
          title: tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
          description: tr("ppl.validation.packagedDeploy.missingRepoUrl", {
            defaultValue: "Repository URL is required to deploy.",
          }),
          variant: "destructive",
        });
        return;
      }

      if (!branch) {
        toast({
          title: tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
          description: tr("ppl.validation.packagedDeploy.missingBranch", {
            defaultValue: "Branch is required to deploy.",
          }),
          variant: "destructive",
        });
        return;
      }

      if (!namespace) {
        toast({
          title: tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
          description: tr("ppl.validation.packagedDeploy.missingNamespace", {
            defaultValue: "Namespace is required to deploy.",
          }),
          variant: "destructive",
        });
        return;
      }

      if (!agentName) {
        toast({
          title: tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
          description: tr("ppl.validation.packagedDeploy.missingAgentName", {
            defaultValue: "Agent name is required to deploy.",
          }),
          variant: "destructive",
        });
        return;
      }

      if (!authType) {
        toast({
          title: tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
          description: tr("ppl.validation.packagedDeploy.missingAuthType", {
            defaultValue: "Authentication type is required to deploy.",
          }),
          variant: "destructive",
        });
        return;
      }
      setActionLoading(true);
      setActivatingRowId(item?.id || null);
      setReviewItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, deploymentStatus: "deploying" } : i))
      );
      const packagedDeployFailedToast = () => {
        toast({
          title: tr("common.error", { defaultValue: "Failed" }),
          description: tr("ppl.validation.packagedDeploy.deployFailed", {
            defaultValue: "Failed to deploy the agent",
          }),
          variant: "destructive",
        });
      };
      try {
        let response;
        try {
          response = await deployPackagedAgent({
            variables: { input: {
              repoUrl: `${repoUrl}.git`,
              branch,
              namespace,
              agentName,
              authType,
            } },
          });
        } catch {
          packagedDeployFailedToast();
          setReviewItems((prev) =>
            prev.map((i) => (i.id === item.id ? { ...i, deploymentStatus: undefined } : i))
          );
          return;
        }
        const gqlErrors = response?.errors;
        if (Array.isArray(gqlErrors) && gqlErrors.length > 0) {
          throw new Error(gqlErrors.map((e) => e?.message).filter(Boolean).join("; "));
        }
        const payload = response?.data?.packageDeployment;
        if (payload == null || typeof payload !== "object") {
          toast({
            title: tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
            description: tr("ppl.validation.toasts.activationFailedDesc", {
              defaultValue: "Unable to activate contribution.",
            }),
            variant: "destructive",
          });
          setReviewItems((prev) =>
            prev.map((i) => (i.id === item.id ? { ...i, deploymentStatus: undefined } : i))
          );
          return;
        }
        const deployOk = Number(payload?.statusCode) === 200;
        if (!deployOk) {
          toast({
            title: tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
            description:
              String(payload?.statusMessage || "").trim() ||
              tr("ppl.validation.toasts.activationFailedDesc", { defaultValue: "Unable to activate contribution." }),
            variant: "destructive",
          });
          setReviewItems((prev) =>
            prev.map((i) => (i.id === item.id ? { ...i, deploymentStatus: undefined } : i))
          );
          return;
        }
        const agentIdForPublish = Number(item?.agentId);
        if (!Number.isFinite(agentIdForPublish) || agentIdForPublish <= 0) {
          toast({
            title: tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
            description: tr("ppl.validation.toasts.activationFailedDesc", {
              defaultValue: "Unable to activate contribution.",
            }),
            variant: "destructive",
          });
          setReviewItems((prev) =>
            prev.map((i) => (i.id === item.id ? { ...i, deploymentStatus: undefined } : i))
          );
          return;
        }
        toast({
          title: tr("common.success", { defaultValue: "Success" }),
          description: tr("ppl.validation.packagedDeploy.deployInProgress", {
            defaultValue: "Agent deployment in progress. This may take a few minutes to complete.",
          }),
          variant: "default",
        });
        try {
          await addAgentToVectorStore({ variables: { agentId: agentIdForPublish } });
        } catch {
          /* non-blocking: always continue to publish */
        }
        let publishResponse;
        try {
          publishResponse = await publishPackagedAgentContribution({
            variables: { agentId: agentIdForPublish },
          });
        } catch (publishErr) {
          setReviewItems((prev) =>
            prev.map((i) => (i.id === item.id ? { ...i, deploymentStatus: undefined } : i))
          );
          toast({
            title: tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
            description:
              publishErr?.message ||
              tr("ppl.validation.toasts.activationFailedDesc", { defaultValue: "Unable to activate contribution." }),
            variant: "destructive",
          });
          return;
        }
        const publishGqlErrors = publishResponse?.errors;
        if (Array.isArray(publishGqlErrors) && publishGqlErrors.length > 0) {
          setReviewItems((prev) =>
            prev.map((i) => (i.id === item.id ? { ...i, deploymentStatus: undefined } : i))
          );
          toast({
            title: tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
            description:
              publishGqlErrors.map((e) => e?.message).filter(Boolean).join("; ") ||
              tr("ppl.validation.toasts.activationFailedDesc", { defaultValue: "Unable to activate contribution." }),
            variant: "destructive",
          });
          return;
        }
        const publishPayload = publishResponse?.data?.packageUpdateDeployStatus;
        if (publishPayload == null || typeof publishPayload !== "object") {
          setReviewItems((prev) =>
            prev.map((i) => (i.id === item.id ? { ...i, deploymentStatus: undefined } : i))
          );
          toast({
            title: tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
            description: tr("ppl.validation.toasts.activationFailedDesc", {
              defaultValue: "Unable to activate contribution.",
            }),
            variant: "destructive",
          });
          return;
        }
        const publishOk = Number(publishPayload?.statusCode) === 200;
        if (!publishOk) {
          setReviewItems((prev) =>
            prev.map((i) => (i.id === item.id ? { ...i, deploymentStatus: undefined } : i))
          );
          toast({
            title: tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
            description:
              String(publishPayload?.statusMessage || "").trim() ||
              tr("ppl.validation.toasts.activationFailedDesc", { defaultValue: "Unable to activate contribution." }),
            variant: "destructive",
          });
          return;
        }
        toast({
          title: tr("ppl.validation.toasts.deployed", { defaultValue: "{{agent}} deployed successfully!", agent: item.agentName }),
          description:
            String(publishPayload?.statusMessage || "").trim() ||
            tr("ppl.validation.toasts.deployedSuccessDesc", { defaultValue: "Activated successfully." }),
          variant: "default",
        });
        await refreshReviewPageData();
        setReviewItems((prev) =>
          prev.map((i) => (i.id === item.id ? { ...i, deploymentStatus: "completed" } : i))
        );
      } catch (error) {
        setReviewItems((prev) =>
          prev.map((i) => (i.id === item.id ? { ...i, deploymentStatus: undefined } : i))
        );
        toast({
          title: tr("ppl.validation.toasts.activationFailed", { defaultValue: "Activation failed" }),
          description:
            error?.message ||
            tr("ppl.validation.toasts.activationFailedDesc", { defaultValue: "Unable to activate contribution." }),
          variant: "destructive",
        });
      } finally {
        setActivatingRowId(null);
        setActionLoading(false);
      }
      return;
    }
    setActivateItem(item);
  };
  const mapRuntimeType = (runtime) => {
  const r = String(runtime || "").toLowerCase();

  if (r.includes("external")) return "external";
  if (r.includes("hosted")) return "hosted";
  if (r.includes("packaged")) return "packaged";

  return runtime;
};

  return (
    <div className="riai-background space-y-6">
      <div>
        <h1 className="riai-header pb-1 text-[2.6rem] font-light leading-[1.16] tracking-[-0.035em] md:text-[2rem]">{tr("ppl.validation.title", { defaultValue: "Review Dashboard" })}</h1>
        <p className="text-muted-foreground">{tr("ppl.validation.subtitle", { defaultValue: "Review and activate contributed assets" })}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        {[
          { key: 'total', label: tr("ppl.validation.summary.total", { defaultValue: "Total Reviews" }), val: stats.total, icon: FileCheck, color: 'text-primary', bg: 'bg-primary/10' },
          { key: 'approved', label: tr("ppl.validation.summary.approved", { defaultValue: "Approved" }), val: stats.approved, icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
          { key: 'rejected', label: tr("ppl.validation.summary.rejected", { defaultValue: "Rejected" }), val: stats.rejected, icon: XCircle, color: 'text-destructive', bg: 'bg-destructive/10' },
          { key: 'needsChanges', label: tr("ppl.validation.summary.needsChanges", { defaultValue: "Needs Changes" }), val: stats.needsChanges, icon: AlertTriangle, color: 'text-blue-500', bg: 'bg-blue-500/10' },
        ].map(m => (
          <Card key={m.key}>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${m.bg}`}><m.icon className={`h-5 w-5 ${m.color}`} /></div>
                <div><p className={`text-2xl font-bold ${m.color}`}>{m.val}</p><p className="text-sm text-muted-foreground">{m.label}</p></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileCheck className="h-5 w-5" />
                {tr("ppl.validation.reviewQueue.title", { defaultValue: "Review Queue" })}
              </CardTitle>
              <CardDescription>
                {tr("ppl.validation.reviewQueue.itemsToReview", {
                  defaultValue: "{{count}} items to review",
                  count: inReviewCountFromQuery,
                })}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-[300px]">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder={tr("ppl.validation.searchPlaceholder", { defaultValue: "Search..." })} value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v)}>
              <SelectTrigger className="w-[180px] bg-background"><SelectValue placeholder={tr("common.status", { defaultValue: "Status" })} /></SelectTrigger>
              <SelectContent className="bg-card">
                <SelectItem value="_all">{tr("ppl.validation.statusFilter.all", { defaultValue: "All Statuses" })}</SelectItem>
                <SelectItem value="pending">{tr("ppl.validation.summary.pending", { defaultValue: "Pending" })}</SelectItem>
                <SelectItem value="approved">{tr("ppl.validation.summary.approved", { defaultValue: "Approved" })}</SelectItem>
                <SelectItem value="rejected">{tr("ppl.validation.summary.rejected", { defaultValue: "Rejected" })}</SelectItem>
                <SelectItem value="needs_changes">{tr("ppl.validation.summary.needsChanges", { defaultValue: "Needs Changes" })}</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={selectedAssetType}
              onValueChange={(value) => {
                const normalized = String(value || "").trim().toLowerCase();
                setSelectedAssetType(normalized || "agent");
              }}
            >
              <SelectTrigger className="w-[150px] bg-background">
                <SelectValue placeholder={tr("common.assetType", { defaultValue: "Asset Type" })} />
              </SelectTrigger>
              <SelectContent className="bg-card">
                {activeAssetTypeOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <ScrollArea className="rounded-md border h-[440px] w-full">
            {(() => {
              const isPluginAssetSelected = selectedAssetType === "plugin";
              const showDeploymentColumn = selectedAssetType !== "dataproduct";
              const tableColSpan = showDeploymentColumn ? 9 : 8;
              return (
            <Table className="min-w-[1200px]">
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-[320px]">{tr("common.asset", { defaultValue: "Asset" })}</TableHead><TableHead>{tr("common.contributor", { defaultValue: "Contributor" })}</TableHead><TableHead>{tr("common.department", { defaultValue: "Department" })}</TableHead>
                  <TableHead>{tr("common.type", { defaultValue: "Type" })}</TableHead><TableHead>{tr("ppl.validation.summary.score", { defaultValue: "Score" })}</TableHead><TableHead>{tr("common.risk", { defaultValue: "Risk" })}</TableHead>
                  <TableHead>{tr("common.status", { defaultValue: "Status" })}</TableHead>{showDeploymentColumn ? <TableHead>{isPluginAssetSelected ? tr("common.publication", { defaultValue: "Publication" }) : tr("common.deployment", { defaultValue: "Deployment" })}</TableHead> : null}<TableHead className="text-right">{tr("common.actions", { defaultValue: "Actions" })}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {contributionsLoading && filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={tableColSpan} className="py-10">
                      <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {tr("ppl.validation.loading", { defaultValue: "Loading contributions..." })}
                      </div>
                    </TableCell>
                  </TableRow>
                )}
                {filtered.map(item => {
                  const sc = statusConfig[item.status];
                  const statusLabel = sc ? tr(sc.labelKey, { defaultValue: sc.defaultLabel }) : item.status;
                  const isApproving = approvingRowId === item.id;
                  const isRejecting = rejectingRowId === item.id;
                  const isNeedsChanging = needsChangingRowId === item.id;
                  const isActivating = activatingRowId === item.id;
                  const isDataProductAsset = selectedAssetType === "dataproduct";
                  const isPluginAsset = selectedAssetType === "plugin";
                  const isDataProductActivated = isDataProductAsset && Boolean(dataProductActivatedRowIds[item.id]);
                  const isPluginApprovedForActivation = isPluginAsset && Boolean(pluginApprovedRowIds[item.id]);
                  const isPluginPublished =
                    isPluginAsset &&
                    ((item?.published === true || String(item?.published).trim().toLowerCase() === "true") ||
                      Boolean(pluginPublishedRowIds[item.id]));
                  const normalizedDataProductStatus = String(item?.backendStatus || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
                  const isDataProductApproved = normalizedDataProductStatus === "approved";
                  const isDataProductPublished = item?.published === true || String(item?.published).trim().toLowerCase() === "true";
                  const showDataProductDeactivateOnly =
                    isDataProductAsset && ((isDataProductApproved && isDataProductPublished) || isDataProductActivated);
                  const parsedDataProductId = Number.parseInt(
                    String(item?.dataProductId ?? item?.rawRow?.dataProductId ?? item?.rawRow?.id ?? item?.agentId ?? item?.id ?? "").trim(),
                    10
                  );
                  const hasValidDataProductId = Number.isFinite(parsedDataProductId);
                  const disableDataProductStatusActions =
                    !hasValidDataProductId ||
                    actionLoading ||
                    isApproving ||
                    isRejecting ||
                    isNeedsChanging ||
                    isActivating ||
                    isDataProductApproved;
                  const disableDataProductActivate =
                    !hasValidDataProductId ||
                    actionLoading ||
                    isApproving ||
                    isRejecting ||
                    isNeedsChanging ||
                    isActivating ||
                    !isDataProductApproved;
                  const isReviewerRunOnly = isReviewerRunAgentOnly(item);
                  const hasRunAgentOnce = !!runAgentClickedRowIds[item.id];
                  const disableReviewActions =
                    isReviewerRunOnly && !hasRunAgentOnce;
                  return (
                    <TableRow key={item.id} className="hover:bg-muted/30">
                      <TableCell className="font-medium min-w-[320px]">{item.agentName}</TableCell>
                      <TableCell>{item.contributor}</TableCell>
                      <TableCell>{item.department}</TableCell>
                      <TableCell><Badge variant="outline">{getContributionTypeDisplayLabel(item.type, tr)}</Badge></TableCell>
                      <TableCell>
                        <span className={`text-xs font-semibold ${item.complianceScore >= 80 ? 'text-emerald-500' : item.complianceScore >= 50 ? 'text-amber-500' : 'text-destructive'}`}>
                          {item.scoreLabel}
                        </span>
                      </TableCell>
                      <TableCell>{getRiskBadge(item.riskLevel)}</TableCell>
                      <TableCell>
                        <Badge
                          variant={sc.variant}
                          className={item.status === "needs_changes" ? "text-amber-700 border-amber-400/40 bg-amber-400/15" : ""}
                        >
                          <sc.icon className="h-3 w-3 mr-1" />
                          {statusLabel}
                        </Badge>
                      </TableCell>
                      {showDeploymentColumn ? (
                        <TableCell>
                          {isPluginAsset ? (
                            isPluginPublished ? (
                              <div className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600">
                                <CheckCircle2 className="h-3 w-3" />
                                {tr("common.published", { defaultValue: "Published" })}
                              </div>
                            ) : isActivating ? (
                              <div className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-blue-600">
                                <Loader2 className="h-3 w-3 animate-spin" />
                                {tr("common.publishing", { defaultValue: "Publishing..." })}
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">{tr("common.notPublished", { defaultValue: "Not published" })}</span>
                            )
                          ) : item.deploymentStatus ? <DeploymentProgress status={item.deploymentStatus} /> : item.status === 'approved' ? <span className="text-xs text-muted-foreground">{tr("ppl.validation.deployment.notDeployed", { defaultValue: "Not deployed" })}</span> : <span className="text-xs text-muted-foreground">—</span>}
                        </TableCell>
                      ) : null}
                      <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => openReviewDetail(item)}><Eye className="h-4 w-4" /></Button>

                          {isDataProductAsset && hasAdminOrReviewerRole && showDataProductDeactivateOnly && (
                            <TooltipProvider delayDuration={0}>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span className="inline-flex">
                                    <Button
                                      size="sm"
                                      variant="secondary"
                                      className="h-8 text-xs gap-1 opacity-60 cursor-not-allowed pointer-events-none"
                                      disabled
                                    >
                                      <XCircle className="h-3.5 w-3.5" />
                                      {tr("common.deactivate", { defaultValue: "Deactivate" })}
                                    </Button>
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>{tr("common.comingSoon", { defaultValue: "Coming soon" })}</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          )}

                          {isDataProductAsset && hasAdminOrReviewerRole && !showDataProductDeactivateOnly && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 min-w-[7rem] text-xs gap-1 text-emerald-600 border-emerald-500/40 hover:bg-emerald-500/10"
                                onClick={() => handleApprove(item)}
                                disabled={disableDataProductStatusActions}
                              >
                                {isApproving ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    {tr("ppl.registerActivate.dashboard.actions.approving", { defaultValue: "Approving..." })}
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    {tr("common.approve", { defaultValue: "Approve" })}
                                  </>
                                )}
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 min-w-[7rem] text-xs gap-1 text-destructive border-destructive/30 hover:bg-destructive/10"
                                onClick={() => handleReject(item)}
                                disabled={disableDataProductStatusActions}
                              >
                                {isRejecting ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    {tr("ppl.registerActivate.dashboard.actions.rejecting", { defaultValue: "Rejecting..." })}
                                  </>
                                ) : (
                                  <>
                                    <XCircle className="h-3.5 w-3.5" />
                                    {tr("common.reject", { defaultValue: "Reject" })}
                                  </>
                                )}
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 min-w-[7rem] text-xs gap-1 text-amber-600 border-amber-500/40 hover:bg-amber-500/10"
                                onClick={() => handleNeedsChange(item)}
                                disabled={disableDataProductStatusActions}
                              >
                                {isNeedsChanging ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    {tr("ppl.registerActivate.dashboard.actions.updating", { defaultValue: "Updating..." })}
                                  </>
                                ) : (
                                  <>
                                    <AlertTriangle className="h-3.5 w-3.5" />
                                    {tr("ppl.validation.reviewStatus.needs_changes", { defaultValue: "Needs Changes" })}
                                  </>
                                )}
                              </Button>
                              <Button
                                size="sm"
                                className="riai-button-color min-w-[7rem] h-8 text-xs gap-1"
                                onClick={() => handleApproveActivate(item)}
                                disabled={disableDataProductActivate}
                              >
                                {isActivating ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    {tr("common.activating", { defaultValue: "Activating..." })}
                                  </>
                                ) : (
                                  <>
                                    <Rocket className="h-3.5 w-3.5" />
                                    {tr("common.activate", { defaultValue: "Activate" })}
                                  </>
                                )}
                              </Button>
                            </>
                          )}

                          {!isDataProductAsset && isReviewerRunOnly && (
                            <Button
                              size="sm"
                              className="h-8 min-w-[7rem] text-xs gap-1 riai-button-color"
                              onClick={() => handleRunAgent(item)}
                            >
                              <Play className="h-3.5 w-3.5" />
                              {tr("common.runAgent", { defaultValue: "Run Agent" })}
                            </Button>
                          )}

                          {!isDataProductAsset && hasAdminOrReviewerRole &&
                            item.backendStatus === "in_review" &&
                            !(isPackagedAgentType(item) && packagedApprovedRowIds[item.id]) &&
                            !isPluginApprovedForActivation && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 min-w-[7rem] text-xs gap-1 text-emerald-600 border-emerald-500/40 hover:bg-emerald-500/10"
                                onClick={() => handleApprove(item)}
                                disabled={actionLoading || isApproving || disableReviewActions}
                              >
                                {isApproving ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    {tr("ppl.registerActivate.dashboard.actions.approving", { defaultValue: "Approving..." })}
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    {tr("common.approve", { defaultValue: "Approve" })}
                                  </>
                                )}
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 min-w-[7rem] text-xs gap-1 text-destructive border-destructive/30 hover:bg-destructive/10"
                                onClick={() => handleReject(item)}
                                disabled={actionLoading || isRejecting || disableReviewActions}
                              >
                                {isRejecting ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    {tr("ppl.registerActivate.dashboard.actions.rejecting", { defaultValue: "Rejecting..." })}
                                  </>
                                ) : (
                                  <>
                                    <XCircle className="h-3.5 w-3.5" />
                                    {tr("common.reject", { defaultValue: "Reject" })}
                                  </>
                                )}
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 min-w-[7rem] text-xs gap-1 text-amber-600 border-amber-500/40 hover:bg-amber-500/10"
                                onClick={() => handleNeedsChange(item)}
                                disabled={actionLoading || isNeedsChanging || disableReviewActions}
                              >
                                {isNeedsChanging ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    {tr("ppl.registerActivate.dashboard.actions.updating", { defaultValue: "Updating..." })}
                                  </>
                                ) : (
                                  <>
                                    <AlertTriangle className="h-3.5 w-3.5" />
                                    {tr("ppl.validation.reviewStatus.needs_changes", { defaultValue: "Needs Changes" })}
                                  </>
                                )}
                              </Button>
                            </>
                          )}

                          {!isDataProductAsset && hasAdminOrReviewerRole &&
                            item.backendStatus === "in_review" &&
                            ((isPackagedAgentType(item) && packagedApprovedRowIds[item.id]) ||
                              isDeployedAgentInReview(item) ||
                              isPluginApprovedForActivation) && (
                            <Button
                              size="sm"
                              variant={isDeployedAgentInReview(item) ? "secondary" : "default"}
                              className={`riai-button-color min-w-[7rem] h-8 text-xs gap-1${isDeployedAgentInReview(item) ? " opacity-60 cursor-not-allowed" : ""}`}
                              onClick={() => handleApproveActivate(item)}
                              disabled={
                                actionLoading ||
                                isActivating ||
                                isDeployedAgentInReview(item) ||
                                addAgentToVectorStoreLoading ||
                                approveDeployedAgentContributionLoading ||
                                approvePackagedAgentContributionLoading ||
                                deployPackagedAgentLoading ||
                                publishPackagedAgentContributionLoading
                              }
                            >
                              {isActivating ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  {tr("common.activating", { defaultValue: "Activating..." })}
                                </>
                              ) : (
                                <>
                                  <Rocket className="h-3.5 w-3.5" />
                                  {tr("common.activate", { defaultValue: "Activate" })}
                                </>
                              )}
                            </Button>
                          )}

                          {!isDataProductAsset && hasAdminOrReviewerRole && item.status === "approved" && (
                            (selectedAssetType === "agent" || selectedAssetType === "skill") ? (
                              item.deploymentStatus === "completed" ? (
                                selectedAssetType === "skill" ? null : (
                                  <Button
                                    size="sm"
                                    variant={selectedAssetType === "agent" && (isDeployedAgentType(item) || isSourceCodeAgentType(item)) ? "secondary" : undefined}
                                    className={
                                      selectedAssetType === "agent" && (isDeployedAgentType(item) || isSourceCodeAgentType(item))
                                        ? "h-8 min-w-[7rem] text-xs gap-1 opacity-60 cursor-not-allowed"
                                        : "h-8 min-w-[7rem] text-xs gap-1 bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    }
                                    onClick={() => handleDeactivate(item)}
                                    disabled={actionLoading || (selectedAssetType === "agent" && (isDeployedAgentType(item) || isSourceCodeAgentType(item)))}
                                  >
                                    <XCircle className="h-3.5 w-3.5" />
                                    {tr("common.deactivate", { defaultValue: "Deactivate" })}
                                  </Button>
                                )
                              ) : (
                                <Button
                                  size="sm"
                                  variant={selectedAssetType === "agent" && isDeployedAgentType(item) ? "secondary" : "default"}
                                  className={`riai-button-color min-w-[7rem] h-8 text-xs gap-1${selectedAssetType === "agent" && isDeployedAgentType(item) ? " opacity-60 cursor-not-allowed" : ""}`}
                                  onClick={() => handleApproveActivate(item)}
                                  disabled={
                                    actionLoading ||
                                    isActivating ||
                                    (selectedAssetType === "agent" && isDeployedAgentType(item)) ||
                                    addAgentToVectorStoreLoading ||
                                    deployPackagedAgentLoading ||
                                    publishPackagedAgentContributionLoading ||
                                    approveDeployedAgentContributionLoading ||
                                    approvePackagedAgentContributionLoading
                                  }
                                >
                                  {isActivating ? (
                                    <>
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      {tr("common.activating", { defaultValue: "Activating..." })}
                                    </>
                                  ) : (
                                    <>
                                      <Rocket className="h-3.5 w-3.5" />
                                      {tr("common.activate", { defaultValue: "Activate" })}
                                    </>
                                  )}
                                </Button>
                              )
                            ) : (
                              (selectedAssetType === "plugin" ? !isPluginPublished : item.deploymentStatus !== "completed") && (
                                <Button
                                  size="sm"
                                  variant={isDeployedAgentType(item) ? "secondary" : "default"}
                                  className={`riai-button-color min-w-[7rem] h-8 text-xs gap-1${isDeployedAgentType(item) ? " opacity-60 cursor-not-allowed" : ""}`}
                                  onClick={() => handleApproveActivate(item)}
                                  disabled={
                                    actionLoading ||
                                    isActivating ||
                                    isDeployedAgentType(item) ||
                                    addAgentToVectorStoreLoading ||
                                    approveDeployedAgentContributionLoading ||
                                    approvePackagedAgentContributionLoading ||
                                    deployPackagedAgentLoading ||
                                    publishPackagedAgentContributionLoading
                                  }
                                >
                                  {isActivating ? (
                                    <>
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      {tr("common.activating", { defaultValue: "Activating..." })}
                                    </>
                                  ) : (
                                    <>
                                      <Rocket className="h-3.5 w-3.5" />
                                      {tr("common.activate", { defaultValue: "Activate" })}
                                    </>
                                  )}
                                </Button>
                              )
                            )
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {!contributionsLoading && filtered.length === 0 && (
                  <TableRow><TableCell colSpan={tableColSpan} className="text-center py-12"><Filter className="mx-auto h-8 w-8 text-muted-foreground mb-2" /><p className="text-sm text-muted-foreground">{tr("ppl.validation.emptyState", { defaultValue: "No items match your filters" })}</p></TableCell></TableRow>
                )}
              </TableBody>
            </Table>
              );
            })()}
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </CardContent>
      </Card>

      <AnimatePresence>
        {activateItem && (
          <ActivateModal
            item={activateItem}
            runtimeOptions={runtimeOptions}
            runtimesLoading={runtimesLoading}
            deploying={isDeployingFromModal}
            onClose={() => setActivateItem(null)}
            onDeploy={handleDeploy}
          />
        )}
        {reviewDetailItem && (
          <ReviewDetailPanel
            item={reviewDetailItem}
            onClose={() => setReviewDetailItem(null)}
            selectedAssetType={selectedAssetType}
            hasAdminRole={hasAdminOrReviewerRole}
            validatorStatusLoading={selectedAssetType === "dataproduct" || selectedAssetType === "skill" || selectedAssetType === "mcp" || selectedAssetType === "plugin" ? false : validatorStatusLoading}
            validators={selectedAssetType === "skill" || selectedAssetType === "mcp" || selectedAssetType === "plugin" || selectedAssetType === "dataproduct" ? [] : (validatorStatusResponse?.fetchValidatorStatus?.data?.validators || [])}
            onApprove={handleApprove}
            onReject={handleReject}
            onNeedsChange={handleNeedsChange}
            onActivate={handleApproveActivate}
            onDeactivate={handleDeactivate}
            actionLoading={actionLoading || addAgentToVectorStoreLoading}
            packagedApprovedRowIds={packagedApprovedRowIds}
            dataProductActivatedRowIds={dataProductActivatedRowIds}
            pluginApprovedRowIds={pluginApprovedRowIds}
            pluginPublishedRowIds={pluginPublishedRowIds}
            disableReviewActions={
              isReviewerRunAgentOnly(reviewDetailItem) &&
              !runAgentClickedRowIds[reviewDetailItem?.id]
            }
          />
        )}
                {runningAgent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-background"
          >
            {chatLoadHintStage !== "idle" && (
              <div className="absolute inset-0 z-[85] flex items-center justify-center pointer-events-none">
                <div className="pointer-events-auto mx-4 max-w-md rounded-2xl border border-border bg-card px-6 py-5 text-center shadow-xl">
                  <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-primary/10">
                    {chatLoadHintStage === "loading" ? (
                      <Loader2 className="h-5 w-5 animate-spin text-primary" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-amber-500" />
                    )}
                  </div>

                  <h3 className="text-sm font-semibold text-foreground">
                    {chatLoadHintStage === "loading"
                      ? tr("ppl.validation.chat.connectingTitle", {
                          defaultValue: "Connecting to the agent",
                        })
                      : tr("ppl.validation.chat.unavailableTitle", {
                          defaultValue: "Agent chat is not available right now",
                        })}
                  </h3>

                  <p className="mt-2 text-xs leading-5 text-muted-foreground">
                    {chatLoadHintStage === "loading"
                      ? tr("ppl.validation.chat.connectingDesc", {
                          defaultValue:
                            "We are opening the agent chat. If the screen stays blank, the agent may still be starting.",
                        })
                      : tr("ppl.validation.chat.unavailableDesc", {
                          defaultValue:
                            "The agent is taking longer than expected to respond. Please close this window and try connecting to the agent again later.",
                        })}
                  </p>

                  {chatLoadHintStage === "slow" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-4 h-8 text-xs"
                      onClick={() => setRunningAgent(null)}
                    >
                      <X className="mr-1 h-3.5 w-3.5" />
                      {tr("common.close", { defaultValue: "Close" })}
                    </Button>
                  )}
                </div>
              </div>
            )}

            <AgentChatCanvas1
              agent={runningAgent}
              onClose={() => setRunningAgent(null)}
            />
          </motion.div>
          )}
      </AnimatePresence>
    </div>
  );
}
