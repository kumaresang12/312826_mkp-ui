import React from "react";
import { FileJson, Server, Code, Clock, CheckCircle2, XCircle, AlertTriangle, Loader2, FileText, Eye, RefreshCw, MessageSquare, Sparkles } from 'lucide-react';
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { getContributionTypeLabel, getStatusLabel, getFailureReasonLabel } from '@/data/contributions';

const getStatusIcon = (s) => {
  if (s === 'approved') return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
  if (s === 'failed') return <XCircle className="h-4 w-4 text-destructive" />;
  if (s === 'stuck') return <AlertTriangle className="h-4 w-4 text-amber-500" />;
  if (s === 'validating') return <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />;
  return <FileText className="h-4 w-4 text-muted-foreground" />;
};

const getTypeIcon = (t) => {
  if (t === 'manifest') return <FileJson className="h-4 w-4" />;
  if (t === 'deployed') return <Server className="h-4 w-4" />;
  return <Code className="h-4 w-4" />;
};

const formatDuration = (h, tr) => {
  if (h < 24) {
    return tr("ppl.registerActivate.contributionCard.duration.hours", {
      defaultValue: "{{hours}}h",
      hours: h,
    });
  }

  return tr("ppl.registerActivate.contributionCard.duration.daysHours", {
    defaultValue: "{{days}}d{{hoursPart}}",
    days: Math.floor(h / 24),
    hoursPart: h % 24 ? ` ${h % 24}h` : "",
  });
};

export function ContributionCard({ contribution: c, onViewFix, onResubmit, onRequestReview }) {
  const { t: tr } = useTranslation();
  const hasFail = c.status === 'failed' || c.status === 'stuck';
  return (
    <Card className={cn("transition-all hover:shadow-md", hasFail && "border-l-4", c.status === 'failed' && "border-l-destructive", c.status === 'stuck' && "border-l-amber-500")}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">{getStatusIcon(c.status)}<CardTitle className="text-base">{c.agentName}</CardTitle></div>
          <Badge variant={c.status === 'approved' ? 'default' : c.status === 'failed' ? 'destructive' : 'secondary'} className={cn(c.status === 'approved' && "bg-emerald-500", c.status === 'stuck' && "bg-amber-500 text-amber-950")}>{getStatusLabel(c.status)}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">{tr("ppl.registerActivate.contributionCard.fields.version", { defaultValue: "Version" })}</span><span className="font-medium">v{c.version}</span></div>
        <div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">{tr("ppl.registerActivate.contributionCard.fields.type", { defaultValue: "Type" })}</span><div className="flex items-center gap-1.5">{getTypeIcon(c.contributionType)}<span>{getContributionTypeLabel(c.contributionType)}</span></div></div>
        <div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">{tr("ppl.registerActivate.contributionCard.fields.owner", { defaultValue: "Owner" })}</span><span>{c.owner}</span></div>
        <div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">{tr("ppl.registerActivate.contributionCard.fields.duration", { defaultValue: "Duration" })}</span><span className={cn(c.durationInStatus > 72 && "text-amber-600 font-medium", c.durationInStatus > 120 && "text-destructive font-medium")}>{formatDuration(c.durationInStatus, tr)}</span></div>
        {c.failure && (<><Separator /><div className="space-y-2"><Badge variant={c.failure.severity === 'critical' ? 'destructive' : 'outline'} className="text-xs">{getFailureReasonLabel(c.failure.reason)}</Badge><p className="text-xs text-muted-foreground line-clamp-2">{c.failure.description}</p><div className="flex items-center gap-1.5 text-xs text-primary"><Sparkles className="h-3.5 w-3.5" /><span className="font-medium">{tr("ppl.registerActivate.contributionCard.genAiFixAvailable", { defaultValue: "GenAI fix available" })}</span></div></div></>)}
        <Separator />
        <div className="flex flex-wrap gap-1.5">
          {hasFail && <><Button variant="outline" size="sm" className="h-7 gap-1 text-xs flex-1" onClick={onViewFix}><Eye className="h-3.5 w-3.5" />{tr("ppl.registerActivate.contributionCard.actions.viewFix", { defaultValue: "View Fix" })}</Button><Button variant="outline" size="sm" className="h-7 gap-1 text-xs flex-1" onClick={onResubmit}><RefreshCw className="h-3.5 w-3.5" />{tr("ppl.registerActivate.contributionCard.actions.resubmit", { defaultValue: "Resubmit" })}</Button></>}
          {(c.status === 'validating' || c.status === 'submitted') && <Button variant="outline" size="sm" className="h-7 gap-1 text-xs w-full" onClick={onRequestReview}><MessageSquare className="h-3.5 w-3.5" />{tr("ppl.registerActivate.contributionCard.actions.requestReview", { defaultValue: "Request Review" })}</Button>}
          {c.status === 'approved' && <div className="w-full text-center text-xs text-muted-foreground">{tr("ppl.registerActivate.contributionCard.actions.noneRequired", { defaultValue: "No actions required" })}</div>}
        </div>
      </CardContent>
    </Card>
  );
}
