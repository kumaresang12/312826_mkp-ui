import React, { useMemo, useState } from 'react';
import { useLazyQuery } from "@apollo/client/react";
import { useSelector } from 'react-redux';
import { FileJson, Server, Code, Clock, CheckCircle2, XCircle, Loader2, FileText, ChevronDown, ChevronUp, Eye, RefreshCw, MessageSquare, CircleCheck, Circle, Sparkles, Rocket } from 'lucide-react';
import { useTranslation } from "react-i18next";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { getContributionTypeLabel, getStatusLabel } from '@/data/contributions';
import { fetchDataHubFileContent } from "@/helpers/GraphQL/Queries";

const getStatusIcon = (s) => {
  const normalizedStatus = String(s || '').toLowerCase().replace(/[\s-]+/g, '_');
  if (normalizedStatus === 'approved') return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
  if (normalizedStatus === 'validated') return <CircleCheck className="h-4 w-4 text-blue-500" />;
  if (normalizedStatus === 'failed' || normalizedStatus === 'rejected') return <XCircle className="h-4 w-4 text-destructive" />;
  if (normalizedStatus === 'validating') return <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />;
  if (normalizedStatus === 'in_review') return <Clock className="h-4 w-4 text-blue-500" />;
  if (normalizedStatus === 'not_started') return <Circle className="h-4 w-4 text-muted-foreground" />;
  return <FileText className="h-4 w-4 text-muted-foreground" />;
};

const getTypeIcon = (t) => {
  if (t === 'manifest') return <FileJson className="h-4 w-4" />;
  if (t === 'deployed') return <Server className="h-4 w-4" />;
  return <Code className="h-4 w-4" />;
};

const getDurationHours = (value) => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const raw = String(value ?? '').trim();
  if (!raw) return 0;

  const asNumber = Number.parseFloat(raw);
  if (Number.isFinite(asNumber)) return asNumber;

  const dayMatch = raw.match(/(\d+(?:\.\d+)?)\s*day/i);
  const hourMatch = raw.match(/(\d+(?:\.\d+)?)\s*hour/i);
  const days = dayMatch ? Number.parseFloat(dayMatch[1]) : 0;
  const hours = hourMatch ? Number.parseFloat(hourMatch[1]) : 0;
  return (Number.isFinite(days) ? days * 24 : 0) + (Number.isFinite(hours) ? hours : 0);
};

const formatDuration = (value) => {
  if (typeof value === 'string' && Number.isNaN(Number.parseFloat(value))) {
    return value.trim() || '0h';
  }
  const h = getDurationHours(value);
  if (!Number.isFinite(h)) return '0h';
  return h < 24 ? `${h}h` : `${Math.floor(h / 24)}d${h % 24 ? ` ${h % 24}h` : ''}`;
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

export function ContributionStatusTable({ contributions, isLoading = false, onViewFix, onResubmit, onRequestReview, onApprove, onReject, onActivate }) {
  const { t: tr } = useTranslation();
  const { roles = [] } = useSelector((state) => state.UserReducer);
  const userrole = roles;
  const effectiveRoles = useMemo(() => {
    const normalizedRoles = Array.isArray(roles) ? roles : [];
    const normalizedUserRole = Array.isArray(userrole) ? userrole : [userrole];
    return [...normalizedRoles, ...normalizedUserRole].filter(Boolean);
  }, [roles, userrole]);

  const hasAdminRole = useMemo(() => {
    if (Array.isArray(effectiveRoles)) {
      return effectiveRoles.some((role) => String(role).trim().toLowerCase() === 'admin');
    }
    if (typeof effectiveRoles === 'string') {
      return effectiveRoles.trim().toLowerCase() === 'admin';
    }
    return false;
  }, [effectiveRoles]);

  const hasContributorRole = useMemo(() => {
    if (Array.isArray(effectiveRoles)) {
      return effectiveRoles.some((role) => String(role).trim().toLowerCase() === 'contributor');
    }
    if (typeof effectiveRoles === 'string') {
      return effectiveRoles.trim().toLowerCase() === 'contributor';
    }
    return false;
  }, [effectiveRoles]);

  const [expanded, setExpanded] = useState(new Set());
  const [selectedValidationMap, setSelectedValidationMap] = useState({});
  const [reportStateMap, setReportStateMap] = useState({});
  const [approvingRowId, setApprovingRowId] = useState(null);
  const [rejectingRowId, setRejectingRowId] = useState(null);
  const [activateContribution, setActivateContribution] = useState(null);
  const [selectedRuntimeId, setSelectedRuntimeId] = useState("");
  const [getReport] = useLazyQuery(fetchDataHubFileContent, { fetchPolicy: "no-cache" });
  const failedToFetchReportMessage = tr("ppl.registerActivate.dashboard.table.failedToFetchReport", { defaultValue: "Failed to fetch report" });
  const activateRuntimes = [
    { id: '1', name: 'O2C LangGraph Prod', runtime: 'LangGraph', cloud: 'AWS', region: 'us-east-1' },
    { id: '2', name: 'HR CrewAI Staging', runtime: 'CrewAI', cloud: 'Azure', region: 'westeurope' },
    { id: '3', name: 'Finance AutoGen', runtime: 'AutoGen', cloud: 'GCP', region: 'us-central1' },
  ];
  const toggle = (id) => setExpanded(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const hasFail = (c) => {
    const normalizedStatus = String(c?.status || '').toLowerCase().replace(/[\s-]+/g, '_');
    return normalizedStatus === 'failed' || normalizedStatus === 'rejected';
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
      const isSuccess = payload?.statusCode === 200 && payload?.data;
      if (!isSuccess) {
        setReportStateMap((prev) => ({
          ...prev,
          [contributionId]: {
            loading: false,
            error: failedToFetchReportMessage,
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
          data: payload.data,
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
    if (isOpen || !hasFail(contribution)) return;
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
  const handleApproveClick = async (contribution) => {
    const isRowEnabled = contribution?.enabledForUser !== false;
    if (!isRowEnabled) return;
    const rowId = contribution.id;
    setApprovingRowId(rowId);
    try {
      await onApprove?.(contribution);
    } finally {
      setApprovingRowId((prev) => (prev === rowId ? null : prev));
    }
  };
  const handleRejectClick = async (contribution) => {
    const isRowEnabled = contribution?.enabledForUser !== false;
    if (!isRowEnabled) return;
    const rowId = contribution.id;
    setRejectingRowId(rowId);
    try {
      await onReject?.(contribution);
    } finally {
      setRejectingRowId((prev) => (prev === rowId ? null : prev));
    }
  };
  const handleOpenActivate = (contribution) => {
    const isRowEnabled = contribution?.enabledForUser !== false;
    if (!isRowEnabled) return;
    setActivateContribution(contribution);
    setSelectedRuntimeId("");
  };
  const handleCloseActivate = () => {
    setActivateContribution(null);
    setSelectedRuntimeId("");
  };
  const handleDeployActivate = () => {
    const selectedRuntime = activateRuntimes.find((runtime) => runtime.id === selectedRuntimeId) || null;
    onActivate?.(activateContribution, selectedRuntime);
    handleCloseActivate();
  };

  return (
    <div className="rounded-lg border bg-card">
      <Table>
        <TableHeader><TableRow>
          <TableHead className="w-[40px]"></TableHead>
          <TableHead>{tr("common.agent", { defaultValue: "Agent" })}</TableHead>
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
                  const durationHours = getDurationHours(c.durationInStatus);
                  const canRequestReview = normalizedStatus === 'validated' && hasContributorRole;
                  const canApprove = normalizedStatus === 'in_review' && hasAdminRole;
                  const canActivate = normalizedStatus === 'approved' && hasAdminRole;
                  const isApproving = approvingRowId === c.id;
                  const isRejecting = rejectingRowId === c.id;
                  return (
                    <TableRow className={cn("transition-colors", hasFail(c) && "bg-destructive/5", expanded.has(c.id) && "border-b-0", !isRowEnabled && "opacity-60")}>
                      <TableCell>{hasFail(c) && isRowEnabled && <CollapsibleTrigger asChild><Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => handleToggle(c)}>{expanded.has(c.id) ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</Button></CollapsibleTrigger>}</TableCell>
                      <TableCell><div className="flex flex-col"><span className="font-medium text-foreground">{c.agentName}</span><span className="text-xs text-muted-foreground">v{c.version}</span></div></TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getTypeIcon(c.contributionType)}
                          <span className="text-sm">
                            {tr(`ppl.registerActivate.dashboard.contributionTypes.${normalizedType}`, {
                              defaultValue: getContributionTypeLabel(c.contributionType) || String(c.contributionType || ""),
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
                              defaultValue: getStatusLabel(c.status) || String(c.status || ""),
                            })}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell><div className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-muted-foreground" /><span className={cn("text-sm", durationHours > 72 && "text-amber-600 font-medium", durationHours > 120 && "text-destructive font-medium")}>{formatDuration(c.durationInStatus)}</span></div></TableCell>
                      <TableCell><span className="text-sm text-muted-foreground">{c.owner}</span></TableCell>
                      <TableCell className="text-right"><div className="flex items-center justify-end gap-1">
                        {hasFail(c) && (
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
                        {canRequestReview && (
                          <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" disabled={!isRowEnabled} onClick={() => onRequestReview?.(c)}>
                            <MessageSquare className="h-3.5 w-3.5" />
                            {tr("ppl.registerActivate.dashboard.actions.requestReview", { defaultValue: "Request Review" })}
                          </Button>
                        )}
                        {canApprove && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 text-xs gap-1 text-emerald-600 border-emerald-500/40 hover:bg-emerald-500/10"
                              disabled={!isRowEnabled || isApproving}
                              onClick={() => handleApproveClick(c)}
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
                              className="h-8 text-xs gap-1 text-destructive border-destructive/30 hover:bg-destructive/10"
                              disabled={!isRowEnabled || isRejecting}
                              onClick={() => handleRejectClick(c)}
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
                          </>
                        )}
                        {canActivate && (
                          <Button size="sm" className="h-8 text-xs gap-1" disabled={!isRowEnabled} onClick={() => handleOpenActivate(c)}>
                            <Rocket className="h-3.5 w-3.5" />
                            {tr("common.activate", { defaultValue: "Activate" })}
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
      <Dialog open={Boolean(activateContribution)} onOpenChange={(open) => { if (!open) handleCloseActivate(); }}>
        <DialogContent className="max-w-lg overflow-hidden">
          <DialogHeader>
            <DialogTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Rocket className="h-4 w-4 text-primary" />
              {tr("ppl.validation.activateModal.title", { defaultValue: "Activate" })}
            </DialogTitle>
            <DialogDescription>
              {tr("ppl.validation.activateModal.subtitle", {
                defaultValue: 'Select a runtime to deploy "{{name}}"',
                name:
                  activateContribution?.agentName ||
                  tr("ppl.registerActivate.dashboard.activateModal.fallbackContribution", {
                    defaultValue: "this contribution",
                  }),
              })}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {activateRuntimes.map((runtime) => (
              <button
                key={runtime.id}
                type="button"
                onClick={() => setSelectedRuntimeId(runtime.id)}
                className={cn(
                  "w-full p-4 rounded-xl border text-left transition-all",
                  selectedRuntimeId === runtime.id
                    ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                    : "border-border hover:border-primary/40 hover:bg-muted/30"
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Server className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{runtime.name}</p>
                      <p className="text-[11px] text-muted-foreground">{runtime.runtime} • {runtime.cloud} • {runtime.region}</p>
                    </div>
                  </div>
                  {selectedRuntimeId === runtime.id && <CheckCircle2 className="h-5 w-5 text-primary" />}
                </div>
              </button>
            ))}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={handleCloseActivate}>{tr("common.cancel", { defaultValue: "Cancel" })}</Button>
            <Button disabled={!selectedRuntimeId} onClick={handleDeployActivate} className="gap-2">
              <Rocket className="h-4 w-4" />
              {tr("common.deploy", { defaultValue: "Deploy" })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
