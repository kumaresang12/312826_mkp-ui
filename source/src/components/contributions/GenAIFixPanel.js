import React from "react";
import { useState } from 'react';
import { Sparkles, AlertCircle, AlertTriangle, ExternalLink, RefreshCw, UserPlus, MessageSquare, Copy, Check } from 'lucide-react';
import { useTranslation } from "react-i18next";
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { getFailureReasonLabel } from '@/data/contributions';
import { useToast } from '@/hooks/use-toast';

export function GenAIFixPanel({ failure, onResubmit, onAssign, onRequestReview }) {
  const [copied, setCopied] = useState(false);
  const { t: tr } = useTranslation();
  const { toast } = useToast();

  const handleCopyCode = () => {
    if (failure.genAIFix.codeSnippet) {
      navigator.clipboard.writeText(failure.genAIFix.codeSnippet);
      setCopied(true);
      toast({
        title: tr("ppl.registerActivate.genAiFixPanel.toast.codeCopiedTitle", { defaultValue: "Code copied" }),
        description: tr("ppl.registerActivate.genAiFixPanel.toast.codeCopiedDescription", {
          defaultValue: "The code snippet has been copied to your clipboard.",
        }),
      });
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
        {failure.severity === 'critical' ? <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" /> : <AlertTriangle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant={failure.severity === 'critical' ? 'destructive' : 'secondary'} className={cn(failure.severity === 'warning' && "bg-amber-500 text-amber-950")}>{getFailureReasonLabel(failure.reason, tr)}</Badge>
            <span className="text-xs text-muted-foreground">
              {tr("ppl.registerActivate.dashboard.genAiFix.failedOnDate", {
                defaultValue: "Failed on {{date}}",
                date: new Date(failure.timestamp).toLocaleDateString(),
              })}
            </span>
          </div>
          <p className="text-sm text-foreground">{failure.description}</p>
        </div>
      </div>

      <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/20"><Sparkles className="h-4 w-4 text-primary" /></div>
          <div>
            <h4 className="font-semibold text-foreground">
              {tr("ppl.registerActivate.genAiFixPanel.title", { defaultValue: "GenAI Fix Recommendation" })}
            </h4>
            <p className="text-xs text-muted-foreground">
              {tr("ppl.registerActivate.genAiFixPanel.subtitle", {
                defaultValue: "AI-powered analysis and suggested fix",
              })}
            </p>
          </div>
        </div>
        <p className="text-sm font-medium text-foreground">{failure.genAIFix.summary}</p>
        <Separator />
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2"><h5 className="text-sm font-semibold text-destructive flex items-center gap-1.5"><AlertCircle className="h-4 w-4" />{tr("ppl.registerActivate.genAiFixPanel.sections.whatIsWrong", { defaultValue: "What is Wrong" })}</h5><p className="text-sm text-muted-foreground">{failure.genAIFix.whatIsWrong}</p></div>
          <div className="space-y-2"><h5 className="text-sm font-semibold text-amber-600 flex items-center gap-1.5"><AlertTriangle className="h-4 w-4" />{tr("ppl.registerActivate.genAiFixPanel.sections.whyItFailed", { defaultValue: "Why it Failed" })}</h5><p className="text-sm text-muted-foreground">{failure.genAIFix.whyItFailed}</p></div>
          <div className="space-y-2"><h5 className="text-sm font-semibold text-emerald-600 flex items-center gap-1.5"><Check className="h-4 w-4" />{tr("ppl.registerActivate.genAiFixPanel.sections.howToFix", { defaultValue: "How to Fix" })}</h5><p className="text-sm text-muted-foreground">{failure.genAIFix.howToFix}</p></div>
        </div>
        {failure.genAIFix.codeSnippet && (
          <div className="space-y-2">
            <div className="flex items-center justify-between"><h5 className="text-sm font-semibold text-foreground">{tr("ppl.registerActivate.genAiFixPanel.sections.suggestedCode", { defaultValue: "Suggested Code" })}</h5>
              <Button variant="ghost" size="sm" className="h-7 gap-1.5 text-xs" onClick={handleCopyCode}>{copied ? <><Check className="h-3.5 w-3.5" />{tr("ppl.registerActivate.genAiFixPanel.actions.copied", { defaultValue: "Copied" })}</> : <><Copy className="h-3.5 w-3.5" />{tr("ppl.registerActivate.genAiFixPanel.actions.copyCode", { defaultValue: "Copy Code" })}</>}</Button>
            </div>
            <pre className="rounded-lg bg-muted/70 p-3 overflow-x-auto text-xs font-mono text-foreground"><code>{failure.genAIFix.codeSnippet}</code></pre>
          </div>
        )}
        {failure.genAIFix.documentationLink && (
          <a href={failure.genAIFix.documentationLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"><ExternalLink className="h-3.5 w-3.5" />{tr("ppl.registerActivate.genAiFixPanel.actions.viewDocumentation", { defaultValue: "View Documentation" })}</a>
        )}
      </div>

      <div className="flex items-center gap-2 pt-2">
        <Button size="sm" className="gap-1.5" onClick={onResubmit}><RefreshCw className="h-4 w-4" />{tr("ppl.registerActivate.genAiFixPanel.actions.resubmitWithFixes", { defaultValue: "Re-submit with Fixes" })}</Button>
        <Button variant="outline" size="sm" className="gap-1.5" onClick={onAssign}><UserPlus className="h-4 w-4" />{tr("ppl.registerActivate.genAiFixPanel.actions.assignToOwner", { defaultValue: "Assign to Owner" })}</Button>
        <Button variant="outline" size="sm" className="gap-1.5" onClick={onRequestReview}><MessageSquare className="h-4 w-4" />{tr("ppl.registerActivate.genAiFixPanel.actions.requestReview", { defaultValue: "Request Review" })}</Button>
      </div>
    </div>
  );
}
