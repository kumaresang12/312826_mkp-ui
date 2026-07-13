import React from "react";
import { Building2, TrendingUp, TrendingDown, Minus, CheckCircle2, Clock, XCircle, CircleCheck } from 'lucide-react';
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

export function DepartmentSummaryCard({ summary, onClick, isSelected }) {
  const { t: tr } = useTranslation();
  const approvalRate = summary.total > 0 ? Math.round((summary.approved / summary.total) * 100) : 0;
  const hasIssues = summary.failed > 0;
  const departmentName = summary.department || tr("ppl.registerActivate.dashboard.departmentSummary.unknownDepartment", { defaultValue: "Unknown Department" });
  const trendLabel = summary.trend !== 'stable'
    ? tr("ppl.registerActivate.dashboard.departmentSummary.trendPercentage", {
      defaultValue: "{{value}}%",
      value: summary.trendPercentage,
    })
    : tr("ppl.registerActivate.dashboard.departmentSummary.stable", { defaultValue: "Stable" });
  const getTrendIcon = () => {
    if (summary.trend === 'up') return <TrendingUp className="h-4 w-4 text-emerald-500" />;
    if (summary.trend === 'down') return <TrendingDown className="h-4 w-4 text-destructive" />;
    return <Minus className="h-4 w-4 text-muted-foreground" />;
  };

  return (
    <Card className={cn("cursor-pointer transition-all hover:border-primary hover:shadow-md", isSelected && "border-primary ring-2 ring-primary/20", hasIssues && "border-l-4 border-l-amber-500")} onClick={onClick}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10"><Building2 className="h-4 w-4 text-primary" /></div>
            <CardTitle className="text-base">{departmentName}</CardTitle>
          </div>
          <div className="flex items-center gap-1 text-sm">
            {getTrendIcon()}
            <span className={cn("font-medium", summary.trend === 'up' && "text-emerald-500", summary.trend === 'down' && "text-destructive", summary.trend === 'stable' && "text-muted-foreground")}>
              {trendLabel}
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            {tr("ppl.registerActivate.dashboard.departmentSummary.totalContributions", { defaultValue: "Total Contributions" })}
          </span>
          <span className="font-semibold text-foreground">{summary.total}</span>
        </div>
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              {tr("ppl.registerActivate.dashboard.departmentSummary.approvalRate", { defaultValue: "Approval Rate" })}
            </span>
            <span className="font-medium text-foreground">{approvalRate}%</span>
          </div>
          <Progress value={approvalRate} className="h-1.5" />
        </div>
        <div className="grid grid-cols-4 gap-2 pt-1">
          <div
            className="flex flex-col items-center rounded-lg bg-emerald-500/10 p-1.5"
            title={tr("ppl.registerActivate.dashboard.status.approved", { defaultValue: "Approved" })}
            aria-label={tr("ppl.registerActivate.dashboard.status.approved", { defaultValue: "Approved" })}
          ><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /><span className="mt-0.5 text-xs font-semibold text-emerald-600">{summary.approved}</span></div>
          <div
            className="flex flex-col items-center rounded-lg bg-blue-500/10 p-1.5"
            title={tr("ppl.registerActivate.dashboard.status.in_review", { defaultValue: "In Review" })}
            aria-label={tr("ppl.registerActivate.dashboard.status.in_review", { defaultValue: "In Review" })}
          ><Clock className="h-3.5 w-3.5 text-blue-500" /><span className="mt-0.5 text-xs font-semibold text-blue-600">{summary.inReview}</span></div>
          <div
            className="flex flex-col items-center rounded-lg bg-destructive/10 p-1.5"
            title={tr("ppl.registerActivate.dashboard.status.failed", { defaultValue: "Failed" })}
            aria-label={tr("ppl.registerActivate.dashboard.status.failed", { defaultValue: "Failed" })}
          ><XCircle className="h-3.5 w-3.5 text-destructive" /><span className="mt-0.5 text-xs font-semibold text-destructive">{summary.failed}</span></div>
          <div
            className="flex flex-col items-center rounded-lg bg-blue-500/10 p-1.5"
            title={tr("ppl.registerActivate.dashboard.status.validated", { defaultValue: "Validated" })}
            aria-label={tr("ppl.registerActivate.dashboard.status.validated", { defaultValue: "Validated" })}
          ><CircleCheck className="h-3.5 w-3.5 text-blue-500" /><span className="mt-0.5 text-xs font-semibold text-blue-600">{summary.validated}</span></div>
        </div>
      </CardContent>
    </Card>
  );
}
