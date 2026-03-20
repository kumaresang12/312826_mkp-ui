import React, { useMemo, useState } from 'react';
import { useMutation, useQuery } from "@apollo/client/react";
import { useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { Building2, CheckCircle2, XCircle, Clock, Filter, Download, Search, RefreshCw, CircleCheck, Loader2 } from 'lucide-react';
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { fetchContributionByDepartment, fetchContributionCount, fetchContributions } from "@/helpers/GraphQL/Queries";
import { approveContribution, rejectContribution } from "@/helpers/GraphQL/Mutations";
import { encryptWithKeyIvAES } from '@/helpers/util-common';
import { DepartmentSummaryCard } from './DepartmentSummaryCard';
import { ContributionStatusTable } from './ContributionStatusTable';

const statusOptions = [
  { value: '_all', labelKey: 'ppl.registerActivate.dashboard.filters.status.all', defaultLabel: 'All Statuses' },
  { value: 'not_started', labelKey: 'ppl.registerActivate.dashboard.status.not_started', defaultLabel: 'Not Started' },
  { value: 'validating', labelKey: 'ppl.registerActivate.dashboard.status.validating', defaultLabel: 'Validating' },
  { value: 'in_review', labelKey: 'ppl.registerActivate.dashboard.status.in_review', defaultLabel: 'In Review' },
  { value: 'validated', labelKey: 'ppl.registerActivate.dashboard.status.validated', defaultLabel: 'Validated' },
  { value: 'approved', labelKey: 'ppl.registerActivate.dashboard.status.approved', defaultLabel: 'Approved' },
  { value: 'failed', labelKey: 'ppl.registerActivate.dashboard.status.failed', defaultLabel: 'Failed' },
  { value: 'rejected', labelKey: 'ppl.registerActivate.dashboard.status.rejected', defaultLabel: 'Rejected' },
];

const failureTypeOptions = [
  { value: '_all', labelKey: 'ppl.registerActivate.dashboard.filters.failure.all', defaultLabel: 'All Failure Types' },
  { value: 'a2a_non_compliance', labelKey: 'ppl.registerActivate.dashboard.failureTypes.a2a_non_compliance', defaultLabel: 'A2A Non-Compliance' },
  { value: 'mcp_non_compliance', labelKey: 'ppl.registerActivate.dashboard.failureTypes.mcp_non_compliance', defaultLabel: 'MCP Non-Compliance' },
  { value: 'security_vulnerability', labelKey: 'ppl.registerActivate.dashboard.failureTypes.security_vulnerability', defaultLabel: 'Security Vulnerability' },
  { value: 'responsible_ai_violation', labelKey: 'ppl.registerActivate.dashboard.failureTypes.responsible_ai_violation', defaultLabel: 'Responsible AI Violation' },
  { value: 'build_failure', labelKey: 'ppl.registerActivate.dashboard.failureTypes.build_failure', defaultLabel: 'Build Failure' },
  { value: 'deployment_failure', labelKey: 'ppl.registerActivate.dashboard.failureTypes.deployment_failure', defaultLabel: 'Deployment Failure' },
];

export function ContributionDashboard() {
  const { t: tr } = useTranslation();
  const [selectedDept, setSelectedDept] = useState('_all');
  const [selectedStatus, setSelectedStatus] = useState('_all');
  const [selectedFailure, setSelectedFailure] = useState('_all');
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const { groups = [] } = useSelector((state) => state.UserReducer);
  const usergroups = groups ;
  const { toast } = useToast();
  const [approveContributionMutation] = useMutation(approveContribution);
  const [rejectContributionMutation] = useMutation(rejectContribution);
  const hasEncryptionConfig = Boolean(window?._env_?.MYWD_IV && window?._env_?.MYWD_KEY);
  const encodeContributionIdForUrl = (value) => {
    const raw = String(value || "");
    if (!raw) return "";
    if (hasEncryptionConfig) return encryptWithKeyIvAES(raw);
    try {
      return btoa(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    } catch {
      return raw;
    }
  };
  const { data: countResponse, loading: countLoading, refetch: refetchCount } = useQuery(fetchContributionCount, { fetchPolicy: "no-cache" });
  const { data: departmentResponse, loading: departmentLoading, refetch: refetchDepartment } = useQuery(fetchContributionByDepartment, { fetchPolicy: "no-cache" });
  const { data: contributionsResponse, loading: contributionsLoading, refetch: refetchContributions } = useQuery(fetchContributions, {
    variables: {
      agentName: search || null,
      departments: selectedDept !== "_all" ? [selectedDept] : null,
      statuses: selectedStatus !== "_all" ? [selectedStatus] : null,
      failureTypes: selectedFailure !== "_all" ? [selectedFailure] : null,
    },
    fetchPolicy: "no-cache",
  });
  const departmentRows = departmentResponse?.fetchContributionByDepartment?.data || [];
  const contributionRows = contributionsResponse?.fetchContributions?.data || [];

  const stats = useMemo(() => {
    const countData = countResponse?.fetchContributionCount?.data || [];
    const byStatus = Object.fromEntries(countData.map((item) => [item.status, item.count]));
    return {
      total: countResponse?.fetchContributionCount?.totalCount || 0,
      approved: byStatus.approved || 0,
      inReview: byStatus.in_review || 0,
      validating: byStatus.validating || 0,
      failed: byStatus.failed || 0,
      validated: byStatus.validated || 0,
    };
  }, [countResponse]);

  const filtered = useMemo(() => contributionRows.map((row) => ({
    id: String(row.contributionId),
    contributionId: row.contributionId,
    agentId: row.agentId,
    agentName: row.name,
    version: row.version,
    contributionType: (row.agentType || "").toLowerCase().includes("source") ? "source" : "manifest",
    status: row.contributionStatus,
    durationInStatus: row.duration || 0,
    owner: row.createdBy || "Unknown",
    department: row.departmentName || "Unknown",
    data: row.data || [],
    mergeRef: row.mergeRef,
    enabledUser: row.enabledUser,
    enabledForUser: row.enabledForUser,
  })), [contributionRows]);

  const departmentOptions = useMemo(() => {
    if (!Array.isArray(usergroups)) return [];
    return [...new Set(
      usergroups
        .map((group) => String(group || "").replace(/^\/+/, "").trim())
        .filter(Boolean)
    )];
  }, [usergroups]);

  const departmentSummaries = useMemo(() => departmentRows.map((item) => {
    const statusMap = Object.fromEntries((item.statuses || []).map((s) => [s.status, s.count]));
    return {
      department: item.departmentName,
      total: item.totalCount || 0,
      approved: statusMap.approved || 0,
      inReview: statusMap.in_review || 0,
      failed: statusMap.failed || 0,
      validated: statusMap.validated || 0,
      trend: 'stable',
      trendPercentage: 0,
    };
  }), [departmentRows]);

  const action = (msg) => toast({ title: msg });
  const handleRequestReview = (contribution) => {
    const rawContributionId = String(contribution?.contributionId || "").trim();
    if (!rawContributionId) {
      toast({
        title: tr("ppl.registerActivate.dashboard.toasts.openValidationFailed.title", { defaultValue: "Unable to open validation" }),
        description: tr("ppl.registerActivate.dashboard.toasts.openValidationFailed.desc", { defaultValue: "Contribution id is missing." }),
        variant: "destructive",
      });
      return;
    }

    const encodedContributionId = encodeURIComponent(encodeContributionIdForUrl(rawContributionId));

    const pathPrefix = location.pathname.includes("/register")
      ? location.pathname.split("/register")[0]
      : "";
    navigate(`${pathPrefix}/register/asset/agent/catalog/sourcecode/validation:${encodedContributionId}`);
  };

  const handleApprove = async (contribution) => {
    try {
      const response = await approveContributionMutation({
        variables: {
          agentId: Number(contribution.agentId),
          mergeRef: contribution.mergeRef || null,
          name: contribution.agentName || null,
        },
      });
      const payload = response?.data?.approveContribution;
      const isSuccess = payload?.statusCode === 200;
      const toastRef = toast({
        title: isSuccess
          ? tr("ppl.registerActivate.dashboard.toasts.approved.title", { defaultValue: "Contribution approved" })
          : tr("ppl.registerActivate.dashboard.toasts.approvalFailed.title", { defaultValue: "Approval failed" }),
        description: payload?.statusMessage || (isSuccess
          ? tr("ppl.registerActivate.dashboard.toasts.approved.desc", { defaultValue: "Approved successfully." })
          : tr("ppl.registerActivate.dashboard.toasts.approvalFailed.desc", { defaultValue: "Unable to approve contribution." })),
        variant: isSuccess ? "default" : "destructive",
        duration: 2000,
      });

      if (isSuccess) {
        setTimeout(async () => {
          toastRef.dismiss();
          await Promise.all([refetchContributions(), refetchCount(), refetchDepartment()]);
        }, 2100);
      }
    } catch (error) {
      toast({
        title: tr("ppl.registerActivate.dashboard.toasts.approvalFailed.title", { defaultValue: "Approval failed" }),
        description: error?.message || tr("ppl.registerActivate.dashboard.toasts.approvalFailed.desc", { defaultValue: "Unable to approve contribution." }),
        variant: "destructive",
      });
    }
  };
  const handleActivate = (contribution, runtime) => {
    const runtimeName =
      runtime?.name ||
      tr("ppl.registerActivate.dashboard.toasts.activating.fallbackRuntime", { defaultValue: "selected runtime" });
    toast({
      title: tr("ppl.registerActivate.dashboard.toasts.activating.title", {
        defaultValue: "Activating {{name}}",
        name: contribution?.agentName || tr("ppl.registerActivate.dashboard.toasts.activating.fallbackName", { defaultValue: "contribution" }),
      }),
      description: tr("ppl.registerActivate.dashboard.toasts.activating.desc", {
        defaultValue: "Deploying to {{runtime}}.",
        runtime: runtimeName,
      }),
    });
  };
  const handleReject = async (contribution) => {
    try {
      const response = await rejectContributionMutation({
        variables: {
          agentId: Number(contribution.agentId),
          mergeRef: contribution.mergeRef || null,
          name: contribution.agentName || null,
        },
      });
      const payload = response?.data?.rejectContribution;
      const isSuccess = payload?.statusCode === 200;
      const toastRef = toast({
        title: isSuccess
          ? tr("ppl.registerActivate.dashboard.toasts.rejected.title", { defaultValue: "Contribution rejected" })
          : tr("ppl.registerActivate.dashboard.toasts.rejectionFailed.title", { defaultValue: "Rejection failed" }),
        description: payload?.statusMessage || (isSuccess
          ? tr("ppl.registerActivate.dashboard.toasts.rejected.desc", { defaultValue: "Rejected successfully." })
          : tr("ppl.registerActivate.dashboard.toasts.rejectionFailed.desc", { defaultValue: "Unable to reject contribution." })),
        variant: isSuccess ? "default" : "destructive",
        duration: 2000,
      });

      if (isSuccess) {
        setTimeout(async () => {
          toastRef.dismiss();
          await Promise.all([refetchContributions(), refetchCount(), refetchDepartment()]);
        }, 2100);
      }
    } catch (error) {
      toast({
        title: tr("ppl.registerActivate.dashboard.toasts.rejectionFailed.title", { defaultValue: "Rejection failed" }),
        description: error?.message || tr("ppl.registerActivate.dashboard.toasts.rejectionFailed.desc", { defaultValue: "Unable to reject contribution." }),
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-6">
        {[{ label: tr('ppl.registerActivate.dashboard.stats.total', { defaultValue: 'Total' }), val: stats.total, icon: Building2, color: 'text-primary', bg: 'bg-primary/10' },
          { label: tr('ppl.registerActivate.dashboard.status.approved', { defaultValue: 'Approved' }), val: stats.approved, icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
          { label: tr('ppl.registerActivate.dashboard.status.in_review', { defaultValue: 'In Review' }), val: stats.inReview, icon: Clock, color: 'text-blue-500', bg: 'bg-blue-500/10' },
          { label: tr('ppl.registerActivate.dashboard.status.validating', { defaultValue: 'Validating' }), val: stats.validating, icon: Loader2, color: 'text-blue-500', bg: 'bg-blue-500/10', spin: true },
          { label: tr('ppl.registerActivate.dashboard.status.failed', { defaultValue: 'Failed' }), val: stats.failed, icon: XCircle, color: 'text-destructive', bg: 'bg-destructive/10' },
          { label: tr('ppl.registerActivate.dashboard.status.validated', { defaultValue: 'Validated' }), val: stats.validated, icon: CircleCheck, color: 'text-blue-500', bg: 'bg-blue-500/10' },
        ].map(m => (
          <Card key={m.label}><CardContent className="pt-6"><div className="flex items-center gap-3"><div className={`flex h-10 w-10 items-center justify-center rounded-lg ${m.bg}`}><m.icon className={`h-5 w-5 ${m.color} ${m.spin ? 'animate-spin' : ''}`} /></div><div><p className={`text-2xl font-bold ${m.color}`}>{m.val}</p><p className="text-sm text-muted-foreground">{m.label}</p></div></div></CardContent></Card>
        ))}
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {tr("ppl.registerActivate.dashboard.departmentOverview.title", { defaultValue: "Department Overview" })}
            </h2>
            <p className="text-sm text-muted-foreground">
              {tr("ppl.registerActivate.dashboard.departmentOverview.subtitle", { defaultValue: "Contribution health by department" })}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => action(tr("ppl.registerActivate.dashboard.toasts.exporting", { defaultValue: "Exporting..." }))}
          >
            <Download className="h-4 w-4" />
            {tr("ppl.registerActivate.dashboard.departmentOverview.export", { defaultValue: "Export" })}
          </Button>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {departmentSummaries.map(s => <DepartmentSummaryCard key={s.department} summary={s} isSelected={selectedDept === s.department} onClick={() => setSelectedDept(selectedDept === s.department ? '_all' : s.department)} />)}
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{tr("ppl.registerActivate.dashboard.contributionStatus.title", { defaultValue: "Contribution Status" })}</CardTitle>
              <CardDescription>
                {tr("ppl.registerActivate.dashboard.contributionStatus.count", {
                  defaultValue: "{{count}} contributions",
                  count: filtered.length,
                })}
                {selectedDept !== '_all' && tr("ppl.registerActivate.dashboard.contributionStatus.inDepartment", { defaultValue: " in {{department}}", department: selectedDept })}
              </CardDescription>
            </div>
            <div className="text-xs text-muted-foreground">{(countLoading || departmentLoading || contributionsLoading) ? tr("common.loading", { defaultValue: "Loading..." }) : ""}</div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px] max-w-[300px]">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={tr("ppl.registerActivate.dashboard.filters.searchPlaceholder", { defaultValue: "Search agents..." })}
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={selectedDept} onValueChange={setSelectedDept}>
              <SelectTrigger className="w-[180px] bg-background">
                <SelectValue placeholder={tr("common.department", { defaultValue: "Department" })} />
              </SelectTrigger>
              <SelectContent className="bg-card">
                <SelectItem value="_all">{tr("ppl.registerActivate.dashboard.filters.department.all", { defaultValue: "All Departments" })}</SelectItem>
                {departmentOptions.map((department) => <SelectItem key={department} value={department}>{department}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={selectedStatus} onValueChange={(v) => setSelectedStatus(v)}>
              <SelectTrigger className="w-[160px] bg-background">
                <SelectValue placeholder={tr("common.status", { defaultValue: "Status" })} />
              </SelectTrigger>
              <SelectContent className="bg-card">
                {statusOptions.map(o => <SelectItem key={o.value} value={o.value}>{tr(o.labelKey, { defaultValue: o.defaultLabel })}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={selectedFailure} onValueChange={(v) => setSelectedFailure(v)}>
              <SelectTrigger className="w-[200px] bg-background">
                <SelectValue placeholder={tr("ppl.registerActivate.dashboard.filters.failure.placeholder", { defaultValue: "Failure Type" })} />
              </SelectTrigger>
              <SelectContent className="bg-card">
                {failureTypeOptions.map(o => <SelectItem key={o.value} value={o.value}>{tr(o.labelKey, { defaultValue: o.defaultLabel })}</SelectItem>)}
              </SelectContent>
            </Select>
            {(selectedDept !== '_all' || selectedStatus !== '_all' || selectedFailure !== '_all' || search) && (
              <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => { setSelectedDept('_all'); setSelectedStatus('_all'); setSelectedFailure('_all'); setSearch(''); }}>
                <RefreshCw className="h-4 w-4" />
                {tr("ppl.registerActivate.dashboard.filters.clear", { defaultValue: "Clear" })}
              </Button>
            )}
          </div>
          <ContributionStatusTable
            contributions={filtered}
            isLoading={contributionsLoading}
            onViewFix={(c) => action(tr("ppl.registerActivate.dashboard.toasts.viewingFix", { defaultValue: "Viewing fix for {{name}}", name: c.agentName }))}
            onResubmit={(c) => action(tr("ppl.registerActivate.dashboard.toasts.resubmitting", { defaultValue: "Resubmitting {{name}}", name: c.agentName }))}
            onRequestReview={handleRequestReview}
            onApprove={handleApprove}
            onReject={handleReject}
            onActivate={handleActivate}
          />
          {!contributionsLoading && filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-4">
                <Filter className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="font-semibold text-foreground">
                {tr("ppl.registerActivate.dashboard.empty.title", { defaultValue: "No contributions found" })}
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                {tr("ppl.registerActivate.dashboard.empty.subtitle", { defaultValue: "Try adjusting your filters." })}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
