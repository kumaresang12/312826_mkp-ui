import React, { useMemo, useState } from 'react';
import { useLazyQuery } from "@apollo/client/react";
import { useSelector } from 'react-redux';
import { FileJson, Server, Code, Clock, CheckCircle2, XCircle, Loader2, FileText, ChevronDown, ChevronUp, Eye, RefreshCw, MessageSquare, CircleCheck, Circle, Sparkles, AlertTriangle } from 'lucide-react';
import { useTranslation } from "react-i18next";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';
import { getContributionTypeLabel, getStatusLabel } from '@/data/contributions';
import { fetchDataHubFileContent, AGENT_AUTHENTICATION_BY_AGENT_NAME } from "@/helpers/GraphQL/Queries";
import { useMutation } from "@apollo/client/react";
import {
  PACKAGED_AGENT_UPDATE_AGENT_AUTHENTICATION,
} from "@/helpers/GraphQL/Mutations";
import { Edit2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";

const getStatusIcon = (s) => {
  const normalizedStatus = String(s || '').toLowerCase().replace(/[\s-]+/g, '_');
  if (normalizedStatus === 'approved') return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
  if (normalizedStatus === 'validated') return <CircleCheck className="h-4 w-4 text-blue-500" />;
  if (normalizedStatus === 'packaged') return <FileJson className="h-4 w-4 text-violet-500" />;
  if (normalizedStatus === 'failed' || normalizedStatus === 'rejected') return <XCircle className="h-4 w-4 text-destructive" />;
  if (normalizedStatus === 'needs_changes') return <AlertTriangle className="h-4 w-4 text-blue-500" />;
  if (normalizedStatus === 'validating') return <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />;
  if (normalizedStatus === 'in_review') return <Clock className="h-4 w-4 text-blue-500" />;
  if (normalizedStatus === 'not_started') return <Circle className="h-4 w-4 text-muted-foreground" />;
  return <FileText className="h-4 w-4 text-muted-foreground" />;
};

const getTypeIcon = (t) => {
  if (t === 'packaged') return <FileJson className="h-4 w-4" />;
  if (t === 'deployed') return <Server className="h-4 w-4" />;
  return <Code className="h-4 w-4" />;
};

const getDurationHours = (value) => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const raw = String(value ?? '').trim();
  if (!raw) return 0;

  // Prefer textual patterns like "1 days 8 hours" over parseFloat("1 days...") === 1.
  const dayMatch = raw.match(/(\d+(?:\.\d+)?)\s*d(?:ays?)?\b/i) || raw.match(/(\d+(?:\.\d+)?)\s*day/i);
  const hourMatch = raw.match(/(\d+(?:\.\d+)?)\s*h(?:ours?)?\b/i) || raw.match(/(\d+(?:\.\d+)?)\s*hour/i);
  const days = dayMatch ? Number.parseFloat(dayMatch[1]) : 0;
  const hours = hourMatch ? Number.parseFloat(hourMatch[1]) : 0;
  const parsedFromWords = (Number.isFinite(days) ? days * 24 : 0) + (Number.isFinite(hours) ? hours : 0);
  if (parsedFromWords > 0 || dayMatch || hourMatch) return parsedFromWords;

  const asNumber = Number.parseFloat(raw);
  if (Number.isFinite(asNumber)) return asNumber;

  return 0;
};

const formatDuration = (value, tr) => {
  if (typeof value === 'string' && Number.isNaN(Number.parseFloat(value))) {
    return value.trim() || tr("ppl.registerActivate.dashboard.table.duration.zeroHours", { defaultValue: '0h' });
  }
  const h = getDurationHours(value);
  if (!Number.isFinite(h)) {
    return tr("ppl.registerActivate.dashboard.table.duration.zeroHours", { defaultValue: '0h' });
  }
  if (h < 24) {
    return tr("ppl.registerActivate.dashboard.table.duration.hours", {
      defaultValue: "{{hours}}h",
      hours: h,
    });
  }
  return tr("ppl.registerActivate.dashboard.table.duration.daysHours", {
    defaultValue: "{{days}}d{{hoursPart}}",
    days: Math.floor(h / 24),
    hoursPart: h % 24 ? ` ${h % 24}h` : "",
  });
};

const normalizeDeepJson = (value, depth = 0) => {
  if (depth > 25) return value;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return value;
    try {
      const parsed = JSON.parse(trimmed);
      return normalizeDeepJson(parsed, depth + 1);
    } catch {
      return value;
    }
  }
  if (Array.isArray(value)) {
    return value.map((item) => normalizeDeepJson(item, depth + 1));
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, normalizeDeepJson(item, depth + 1)])
    );
  }
  return value;
};
const normalizeReportPayload = (rawData, tr) => {
  const normalized = normalizeDeepJson(rawData);
  if (normalized == null) return null;
  if (typeof normalized === "string") {
    const text = normalized.trim();
    if (!text) return null;
    return {
      name: tr("ppl.registerActivate.dashboard.genAiFix.fallbackReportName", { defaultValue: "Report" }),
      summary: text,
      checks: text,
    };
  }
  if (Array.isArray(normalized)) {
    if (normalized.length === 0) return null;
    return {
      name: tr("ppl.registerActivate.dashboard.genAiFix.fallbackReportName", { defaultValue: "Report" }),
      summary: "",
      checks: normalized,
    };
  }
  if (typeof normalized !== "object") return null;
  const nestedCandidate = normalized.report ?? normalized.data ?? normalized.content ?? normalized.fileContent;
  const nestedNormalized = nestedCandidate != null ? normalizeDeepJson(nestedCandidate) : null;
  const base =
    nestedNormalized && typeof nestedNormalized === "object" && !Array.isArray(nestedNormalized)
      ? nestedNormalized
      : normalized;
  const fallbackSummary =
    typeof nestedNormalized === "string"
      ? nestedNormalized
      : String(base?.summary ?? base?.description ?? base?.message ?? "").trim();
  const fallbackChecks =
    base?.checks ??
    base?.findings ??
    base?.details ??
    (Array.isArray(nestedNormalized) ? nestedNormalized : null) ??
    (typeof nestedNormalized === "string" ? nestedNormalized : null);
  return {
    ...base,
    name:
      String(base?.name ?? base?.reportName ?? base?.title ?? "").trim() ||
      tr("ppl.registerActivate.dashboard.genAiFix.fallbackReportName", { defaultValue: "Report" }),
    summary: fallbackSummary,
    checks: fallbackChecks,
  };
};

export function ContributionStatusTable({ user, contributions, isLoading = false, onViewFix, onResubmit, onPackage, onRequestReview, onValidate, requestReviewLoading = false, selectedAssetType = "agent" }) {
  const { t: tr } = useTranslation();
  const { toast } = useToast();
  const { roles = [] } = useSelector((state) => state.UserReducer || {});
  const userrole = roles;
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
  const effectiveRoles = useMemo(() => {
    const normalizedUserRole = Array.isArray(userrole) ? userrole : [userrole];
    return normalizedUserRole.filter(Boolean);
  }, [userrole]);

  const hasContributorRole = useMemo(() => {
    const check = (role) => hasMarketplaceScopedRole(role, "contributor");
    if (Array.isArray(effectiveRoles)) {
      return effectiveRoles.some(check);
    }
    if (typeof effectiveRoles === 'string') {
      return check(effectiveRoles);
    }
    return false;
  }, [effectiveRoles]);

  const hasAdminRole = useMemo(() => {
    if (Array.isArray(effectiveRoles)) {
      return effectiveRoles.some((role) => hasMarketplaceScopedRole(role, "admin"));
    }
    if (typeof effectiveRoles === 'string') {
      return hasMarketplaceScopedRole(effectiveRoles, "admin");
    }
    return false;
  }, [effectiveRoles]);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [originalEditData, setOriginalEditData] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [editData, setEditData] = useState({
    agentAuthenticationId: null,
    mcpAuthenticationType: "",
    mcpBearerToken: "",
    mcpJwtToken: "",
    mcpOAuthClientId: "",
    mcpOAuthClientSecret: "",
    mcpOAuthClientScope: "",
    mcpOAuthTokenUrl: "",
  });
  const handleEditClick = async (contribution) => {
    
    try {
      const response = await getAgentAuthentication({
        variables: {
          agentName: contribution.agentName,
        },
      });
      const apiResponse = response?.data?.agentAuthenticationByAgentName;
      if (apiResponse?.statusCode !== 200) {
        alert(
          apiResponse?.statusMessage ||
          "Failed to fetch authentication details."
        );
        return;
      }
      const authData = response?.data?.agentAuthenticationByAgentName?.data;
      if (!authData) {
        alert("No authentication details found for this agent.");
        return;
      }
      const authType = String(authData?.authType || "").trim().toLowerCase();
      const formData = {
        agentAuthenticationId: authData?.agentAuthenticationId,
        mcpAuthenticationType: authType,
        mcpBearerToken:
          authType === "bearer" || authType === "api_key"
            ? authData?.token || ""
            : "",
        mcpJwtToken:
          authType === "jwt"
            ? authData?.token || ""
            : "",
        mcpOAuthClientId:
          authType === "oauth"
            ? authData?.clientId || ""
            : "",
        mcpOAuthClientSecret:
          authType === "oauth"
            ? authData?.clientSecret || ""
            : "",
        mcpOAuthTokenUrl:
          authType === "oauth"
            ? authData?.tokenEndpoint || ""
            : "",
      };
      setEditData(formData);
      setOriginalEditData(formData);
      setIsEditModalOpen(true);
        } catch (error) {
          console.error("Failed to fetch authentication data", error);

          alert(
            error?.message ||
            "Unable to fetch authentication details. Please try again later."
          );

          return;
        }
      };

  const [expanded, setExpanded] = useState(new Set());
  const [selectedValidationMap, setSelectedValidationMap] = useState({});
  const [reportStateMap, setReportStateMap] = useState({});
  const [getReport] = useLazyQuery(fetchDataHubFileContent, { fetchPolicy: "no-cache" });
  const [getAgentAuthentication] = useLazyQuery(
    AGENT_AUTHENTICATION_BY_AGENT_NAME,
    {
      fetchPolicy: "no-cache",
    }
  );
  const [updateAgentAuthentication] = useMutation(
    PACKAGED_AGENT_UPDATE_AGENT_AUTHENTICATION
  );
  const failedToFetchReportMessage = tr("ppl.registerActivate.dashboard.table.failedToFetchReport", { defaultValue: "Failed to fetch report" });
  const toggle = (id) => setExpanded(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const canExpandForReport = (c) => {
    if (String(selectedAssetType || "").trim().toLowerCase() === "skill") {
      return false;
    }
    const normalizedStatus = String(c?.status || '').toLowerCase().replace(/[\s-]+/g, '_');
    return normalizedStatus === 'failed';
  };
  const normalizeIdentity = (value) => String(value || "").trim().toLowerCase();
  const currentUser = normalizeIdentity(user);
  const isOwnerMatch = (owner) => {
    const normalizedOwner = normalizeIdentity(owner);
    if (!normalizedOwner || !currentUser) return false;
    // Admins can operate on any contribution.
    if (hasAdminRole) return true;
    return normalizedOwner === currentUser;
  };
  const isOwnerMatched = (owner) => {
    const normalizedOwner = normalizeIdentity(owner);
    if (!normalizedOwner || !currentUser) return false;
    return normalizedOwner === currentUser;
  };
  const handleReportDisplay = async (contributionId, validationId) => {
    const filePath = `contribution/agent/${contributionId}/validations/${validationId}/report.json`;
    setReportStateMap((prev) => ({ ...prev, [contributionId]: { loading: true, error: "", data: null } }));
    try {
      const response = await getReport({
        variables: {
          filePath,
          fileName: "report.json",
        },
      });
      const payload = response?.data?.fetchDataHubFileContent;
      const parsedReport = normalizeReportPayload(payload?.data, tr);
      const isSuccess = Number(payload?.statusCode) === 200 && parsedReport;
      if (!isSuccess) {
        const resolvedMessage = String(payload?.statusMessage || "").trim() || failedToFetchReportMessage;
        setReportStateMap((prev) => ({
          ...prev,
          [contributionId]: {
            loading: false,
            error: resolvedMessage,
            data: null,
          },
        }));
        return;
      }
      setReportStateMap((prev) => ({
        ...prev,
        [contributionId]: {
          loading: false,
          error: "",
          data: parsedReport,
        },
      }));
    } catch {
      setReportStateMap((prev) => ({
        ...prev,
        [contributionId]: {
          loading: false,
          error: failedToFetchReportMessage,
          data: null,
        },
      }));
    }
  };
  const handleToggle = async (contribution) => {
    const isRowEnabled = contribution?.enabledForUser !== false;
    if (!isRowEnabled) return;
    const id = contribution.id;
    const isOpen = expanded.has(id);
    toggle(id);
    if (isOpen || !canExpandForReport(contribution)) return;
    const firstValidation = contribution?.data?.[0];
    const validationId = firstValidation?.id || firstValidation?.validationId;
    if (!validationId) return;
    setSelectedValidationMap((prev) => ({ ...prev, [id]: validationId }));
    await handleReportDisplay(contribution.contributionId, validationId);
  };
  const handleSwitchValidation = async (contribution, validation) => {
    const isRowEnabled = contribution?.enabledForUser !== false;
    if (!isRowEnabled) return;
    const validationId = validation?.id || validation?.validationId;
    if (!validationId) return;
    setSelectedValidationMap((prev) => ({ ...prev, [contribution.id]: validationId }));
    await handleReportDisplay(contribution.contributionId, validationId);
  };
  const handleUpdateAuthentication = async () => {
    if (!editData.agentAuthenticationId) {
      alert("Authentication Id not found.");
      return;
    }
    setIsUpdating(true);
    toast({
      title: "Submitting",
      description: "Authentication details are being updated. Please wait...",
    });
    try {
      await updateAgentAuthentication({
        variables: {
          agentAuthenticationId:
            editData.agentAuthenticationId,
          input: {
            authType:
              editData.mcpAuthenticationType,
            token:
              editData.mcpAuthenticationType === "jwt"
                ? editData.mcpJwtToken
                : editData.mcpBearerToken,
            clientId:
              editData.mcpOAuthClientId,
            clientSecret:
              editData.mcpOAuthClientSecret,
            tokenEndpoint:
              editData.mcpOAuthTokenUrl,
            scope:
              editData.mcpOAuthClientScope,
          },
        },
      });
      toast({
        title: "Success",
        description: "Authentication details updated successfully.",
      });
      setIsUpdating(false);
      setIsEditModalOpen(false);
    } catch (error) {
        console.error(error);
        setIsUpdating(false);
        toast({
          title: "Error",
          description: "Failed to update authentication details.",
        });
      }
  };
  const isFormChanged = JSON.stringify(editData) !== JSON.stringify(originalEditData);
  return (
    <div className="rounded-lg border bg-card">
      <Table>
        <TableHeader><TableRow>
          <TableHead className="w-[40px]"></TableHead>
          <TableHead>{tr("common.asset", { defaultValue: "Asset" })}</TableHead>
          <TableHead>{tr("common.type", { defaultValue: "Type" })}</TableHead>
          <TableHead>{tr("common.status", { defaultValue: "Status" })}</TableHead>
          <TableHead>{tr("common.duration", { defaultValue: "Duration" })}</TableHead>
          <TableHead>{tr("common.owner", { defaultValue: "Owner" })}</TableHead>
          <TableHead className="text-right">{tr("common.actions", { defaultValue: "Actions" })}</TableHead>
        </TableRow></TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={7} className="py-10">
                <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {tr("ppl.registerActivate.dashboard.table.loading", { defaultValue: "Loading contributions..." })}
                </div>
              </TableCell>
            </TableRow>
          ) : contributions.map(c => (
            <Collapsible key={c.id} asChild open={expanded.has(c.id) && c.enabledForUser !== false}>
              <>
                {(() => {
                  const isRowEnabled = c.enabledForUser !== false;
                  const normalizedStatus = String(c.status || '')
                    .toLowerCase()
                    .replace(/[\s-]+/g, '_');
                  const normalizedType = String(c.contributionType || '')
                    .toLowerCase()
                    .replace(/[\s-]+/g, '_');
                  const isSkillAsset = String(selectedAssetType || "").trim().toLowerCase() === "skill";
                  const reviewTargetId = Number(isSkillAsset ? c.id : c.agentId);
                  const durationHours = getDurationHours(c.durationInStatus);
                  const ownerMatched = isOwnerMatch(c.owner);
                  const owner_Matched = isOwnerMatched(c.owner);
                  const canEdit = normalizedType === "deployed" && owner_Matched;
                  const canPackage = !isSkillAsset && normalizedStatus === 'validated' && hasContributorRole && ownerMatched;
                  const canRequestReview = (
                    isSkillAsset
                      ? (
                        // Source skills: keep existing "validated" behavior.
                        normalizedStatus === "validated" ||
                        // Deployed skills: allow review right after save from dashboard.
                        ((normalizedType === "deployed" || normalizedType === "deployed_skill") &&
                          ["saved", "draft", "submitted"].includes(normalizedStatus))
                      )
                      : normalizedStatus === 'packaged'
                  ) && hasContributorRole
                    && (isSkillAsset || ownerMatched)
                    && Number.isFinite(reviewTargetId)
                    && reviewTargetId > 0
                    && (isSkillAsset || (
                      String(c.branch || "").trim().length > 0 &&
                      String(c.agentName || "").trim().length > 0
                    ));
                  const canFixActions = normalizedStatus === 'needs_changes' && hasContributorRole && ownerMatched;
                  const canValidate = normalizedStatus === "submitted"
                    && normalizedType === "source"
                    && hasContributorRole
                    && ownerMatched
                    && String(c.contributionId || "").trim().length > 0;
                  return (
                    <TableRow className={cn("transition-colors", canExpandForReport(c) && "bg-destructive/5", expanded.has(c.id) && "border-b-0", !isRowEnabled && "opacity-60")}>
                      <TableCell>{canExpandForReport(c) && isRowEnabled && <CollapsibleTrigger asChild><Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => handleToggle(c)}>{expanded.has(c.id) ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</Button></CollapsibleTrigger>}</TableCell>
                      <TableCell><div className="flex flex-col"><span className="font-medium text-foreground">{c.agentName}</span><span className="text-xs text-muted-foreground">v{c.version}</span></div></TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getTypeIcon(normalizedType)}
                          <span className="text-sm">
                            {tr(`ppl.registerActivate.dashboard.contributionTypes.${normalizedType}`, {
                              defaultValue: getContributionTypeLabel(c.contributionType, tr) || String(c.contributionType || ""),
                            })}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getStatusIcon(c.status)}
                          <Badge
                            variant={normalizedStatus === 'approved' ? 'default' : (normalizedStatus === 'failed' || normalizedStatus === 'rejected') ? 'destructive' : 'secondary'}
                            className={cn(normalizedStatus === 'approved' && "bg-emerald-500")}
                          >
                            {tr(`ppl.registerActivate.dashboard.status.${normalizedStatus}`, {
                              defaultValue: getStatusLabel(c.status, tr) || String(c.status || ""),
                            })}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell><div className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-muted-foreground" /><span className={cn("text-sm", durationHours > 72 && "text-amber-600 font-medium", durationHours > 120 && "text-destructive font-medium")}>{formatDuration(c.durationInStatus, tr)}</span></div></TableCell>
                      <TableCell><span className="text-sm text-muted-foreground">{c.owner}</span></TableCell>
                      <TableCell className="text-right"><div className="flex items-center justify-end gap-1">
                          {/* Edit button */}
                        {canEdit && (<div className="group relative inline-flex">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => handleEditClick(c)}
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </Button>

                          <div className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 rounded-md border border-border bg-background px-2 py-1 text-[10px] text-muted-foreground opacity-0 shadow-md transition-opacity whitespace-nowrap group-hover:opacity-100 z-10">
                            {tr("common.edit", { defaultValue: "Edit" })}
                          </div>
                        </div>)}
                        {canFixActions && (
                          <>
                            <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" disabled={!isRowEnabled} onClick={() => onViewFix?.(c)}>
                              <Eye className="h-3.5 w-3.5" />
                              {tr("ppl.registerActivate.dashboard.actions.viewFix", { defaultValue: "View Fix" })}
                            </Button>
                            <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" disabled={!isRowEnabled} onClick={() => onResubmit?.(c)}>
                              <RefreshCw className="h-3.5 w-3.5" />
                              {tr("ppl.registerActivate.dashboard.actions.resubmit", { defaultValue: "Resubmit" })}
                            </Button>
                          </>
                        )}
                        {canPackage && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 gap-1 text-xs"
                            disabled={!isRowEnabled}
                            onClick={() => onPackage?.(c)}
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            {tr("ppl.registerActivate.dashboard.actions.package", { defaultValue: "Package" })}
                          </Button>
                        )}
                        {canRequestReview && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 gap-1 text-xs"
                            disabled={!isRowEnabled || requestReviewLoading}
                            onClick={() => onRequestReview?.(c)}
                          >
                            {requestReviewLoading ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <MessageSquare className="h-3.5 w-3.5" />
                            )}
                            {requestReviewLoading
                              ? tr("ppl.registerActivate.review.submitting", { defaultValue: "Submitting..." })
                              : isSkillAsset
                                ? tr("common.review", { defaultValue: "Review" })
                                : tr("ppl.registerActivate.dashboard.actions.requestReview", { defaultValue: "Request Review" })}
                          </Button>
                        )}
                        {canValidate && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 gap-1 text-xs"
                            disabled={!isRowEnabled}
                            onClick={() => onValidate?.(c)}
                          >
                            <CircleCheck className="h-3.5 w-3.5" />
                            {tr("common.validate", { defaultValue: "Validate" })}
                          </Button>
                        )}
                      </div></TableCell>
                    </TableRow>
                  );
                })()}
                <CollapsibleContent asChild>
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    <TableCell colSpan={7} className="p-4">
                      <div className="space-y-4">
                        <div className="flex flex-wrap gap-2">
                          {(c.data || []).map((validator) => {
                            const validationId = validator?.id || validator?.validationId;
                            const isSelected = selectedValidationMap[c.id] === validationId;
                            const validatorStatus = String(validator?.validatorStatus || validator?.status || '').toLowerCase();
                            const isFailedValidator = validatorStatus.includes('fail');
                            const isPassedValidator = validatorStatus.includes('pass') || validatorStatus.includes('approved') || validatorStatus.includes('validated');
                            return (
                              <Button
                                key={String(validationId)}
                                size="sm"
                                variant="outline"
                                className={cn(
                                  "h-8 rounded-full px-3 text-xs font-semibold",
                                  isFailedValidator && isSelected && "border-red-600 bg-red-600 text-white hover:bg-red-600 hover:text-white",
                                  isFailedValidator && !isSelected && "border-red-200 bg-red-50 text-red-700 hover:bg-red-100 hover:text-red-700",
                                  isPassedValidator && isSelected && "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-600 hover:text-white",
                                  isPassedValidator && !isSelected && "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-700",
                                  !isFailedValidator && !isPassedValidator && isSelected && "border-muted-foreground bg-muted-foreground text-white hover:bg-muted-foreground hover:text-white",
                                  !isFailedValidator && !isPassedValidator && !isSelected && "border-border bg-transparent text-foreground hover:bg-muted/30"
                                )}
                                disabled={c.enabledForUser === false}
                                onClick={() => handleSwitchValidation(c, validator)}
                              >
                                {validator.validatorName}
                              </Button>
                            );
                          })}
                        </div>
                        {(reportStateMap[c.contributionId]?.loading || reportStateMap[c.contributionId]?.error || reportStateMap[c.contributionId]?.data) && (
                          <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-4">
                            <div className="flex items-start gap-3">
                              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/20">
                                <Sparkles className="h-4 w-4 text-primary" />
                              </div>
                              <div>
                                <h4 className="font-semibold text-foreground">
                                  {tr("ppl.registerActivate.dashboard.genAiFix.title", { defaultValue: "GenAI Fix Recommendation" })}
                                </h4>
                                <p className="text-xs text-muted-foreground">
                                  {tr("ppl.registerActivate.dashboard.genAiFix.subtitle", {
                                    defaultValue: "AI-powered analysis and suggested fix",
                                  })}
                                </p>
                              </div>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {tr("ppl.registerActivate.dashboard.genAiFix.body", {
                                defaultValue: "Validation results available here",
                              })}
                            </p>
                            <div>
                              {reportStateMap[c.contributionId]?.loading ? (
                                <p className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground">
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                  {tr("ppl.registerActivate.dashboard.genAiFix.loadingReport", {
                                    defaultValue: "Loading report...",
                                  })}
                                </p>
                              ) : reportStateMap[c.contributionId]?.error ? (
                                <p className="text-sm font-medium text-destructive">{failedToFetchReportMessage}</p>
                              ) : (
                                <div className="space-y-4">
                                  <div className="rounded-md border bg-card p-3">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                      {tr("common.name", { defaultValue: "Name" })}
                                    </p>
                                    <p className="mt-1 text-sm font-medium text-foreground">
                                      {reportStateMap[c.contributionId]?.data?.name ||
                                        tr("ppl.registerActivate.dashboard.genAiFix.fallbackReportName", {
                                          defaultValue: "Report",
                                        })}
                                    </p>
                                  </div>
                                  <div className="rounded-md border bg-card p-3">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                      {tr("ppl.registerActivate.dashboard.genAiFix.summaryLabel", {
                                        defaultValue: "Summary",
                                      })}
                                    </p>
                                    <p className="mt-1 text-sm text-foreground">
                                      {reportStateMap[c.contributionId]?.data?.summary ||
                                        tr("ppl.registerActivate.dashboard.genAiFix.noSummary", {
                                          defaultValue: "No summary available.",
                                        })}
                                    </p>
                                  </div>
                                  {(() => {
                                    const rawChecks = reportStateMap[c.contributionId]?.data?.checks;
                                    const parsedChecks = normalizeDeepJson(rawChecks);
                                    const hasChecks =
                                      (Array.isArray(parsedChecks) && parsedChecks.length > 0) ||
                                      (parsedChecks && typeof parsedChecks === "object" && !Array.isArray(parsedChecks) && Object.keys(parsedChecks).length > 0) ||
                                      (typeof parsedChecks === "string" && parsedChecks.trim().length > 0);
                                    if (!hasChecks) return null;
                                    const checksAsText =
                                      typeof parsedChecks === "string" ? parsedChecks : JSON.stringify(parsedChecks, null, 2);
                                    return (
                                      <div className="rounded-md border bg-card p-3 space-y-3">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                          {tr("ppl.registerActivate.dashboard.genAiFix.checksLabel", {
                                            defaultValue: "Checks",
                                          })}
                                        </p>
                                        <pre className="rounded-md border bg-muted/20 p-3 text-xs whitespace-pre-wrap">{checksAsText}</pre>
                                      </div>
                                    );
                                  })()}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                </CollapsibleContent>
              </>
            </Collapsible>
          ))}
        </TableBody>
      </Table>
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent
          className="max-w-2xl"
          onInteractOutside={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>Edit Authentication</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Authentication Type */}
            <div className="space-y-2">
              <Label>Authentication Type</Label>
              <Input
                value={editData.mcpAuthenticationType || ""}
                disabled
                className="bg-gray-100 text-black border-gray-300 opacity-100 disabled:opacity-100 disabled:text-black disabled:bg-gray-100"
              />
            </div>
            {/* API Key */}
            {(editData.mcpAuthenticationType === "api_key") && (
              <div className="space-y-2">
                <Label>API Key</Label>
                <Input
                  value={editData.mcpBearerToken}
                  onChange={(e) =>
                    setEditData((prev) => ({
                      ...prev,
                      mcpBearerToken: e.target.value,
                    }))
                  }
                  placeholder="Enter API Key"
                />
              </div>
            )}
            {/* Bearer Token */}
            {(editData.mcpAuthenticationType === "bearer") && (
              <div className="space-y-2">
                <Label>Bearer Token</Label>
                <Input
                  value={editData.mcpBearerToken}
                  onChange={(e) =>
                    setEditData((prev) => ({
                      ...prev,
                      mcpBearerToken: e.target.value,
                    }))
                  }
                  placeholder="Enter Bearer Token"
                />
              </div>
            )}
            {/* JWT */}
            {editData.mcpAuthenticationType === "jwt" && (
              <div className="space-y-2">
                <Label>JWT</Label>
                <Input
                  value={editData.mcpJwtToken}
                  onChange={(e) =>
                    setEditData((prev) => ({
                      ...prev,
                      mcpJwtToken: e.target.value,
                    }))
                  }
                  placeholder="Enter JWT"
                />
              </div>
            )}
            {/* OAuth */}
            {editData.mcpAuthenticationType === "oauth" && (
              <div className="space-y-2">
                <Label>Client ID</Label>
                <Input
                  value={editData.mcpOAuthClientId}
                  placeholder="Client ID"
                  onChange={(e) =>
                    setEditData((prev) => ({
                      ...prev,
                      mcpOAuthClientId: e.target.value,
                    }))
                  }
                />
                <Label>Client Secret</Label>
                <Input
                  value={editData.mcpOAuthClientSecret}
                  placeholder="Client Secret"
                  onChange={(e) =>
                    setEditData((prev) => ({
                      ...prev,
                      mcpOAuthClientSecret: e.target.value,
                    }))
                  }
                />
                <Label>Client Scope</Label>
                <Input
                  value={editData.mcpOAuthClientScope}
                  placeholder="Client Scope"
                  onChange={(e) =>
                    setEditData((prev) => ({
                      ...prev,
                      mcpOAuthClientScope: e.target.value,
                    }))
                  }
                />
                <Label>Token URL</Label>
                <Input
                  value={editData.mcpOAuthTokenUrl}
                  placeholder="https://..."
                  onChange={(e) =>
                    setEditData((prev) => ({
                      ...prev,
                      mcpOAuthTokenUrl: e.target.value,
                    }))
                  }
                />
              </div>
            )}
          </div>
          <div className="flex justify-end pt-3">
            <Button
              type="button"
              className="riai-button-color"
              onClick={handleUpdateAuthentication}
              disabled={!isFormChanged || isUpdating}
            >
              {isUpdating ? (
                <>
                  {/*<Loader2 className="mr-2 h-4 w-4 animate-spin" />*/}
                  Submitting...
                </>
              ) : (
                "Submit"
              )}
            </Button>
          </div>
          
        </DialogContent>
      </Dialog>
    </div>
  );
}