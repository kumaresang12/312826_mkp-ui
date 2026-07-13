import React, { useState } from 'react';
import { ShieldCheck, AlertTriangle, CheckCircle2, Info, Lock, ChevronDown, ChevronRight, Lightbulb, ExternalLink } from 'lucide-react';
import { useTranslation } from "react-i18next";
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';

export const defaultComplianceChecks = [
  { id: 'a2a', name: 'A2A Protocol', description: 'Agent-to-Agent communication protocol compliance', mandatory: true, appliesTo: ['internal', 'consumer'], status: 'not_started', severity: 'blocker', category: 'protocol', fixSuggestion: 'Implement the A2A protocol interface and ensure all inter-agent messages follow the standard schema.' },
  { id: 'security', name: 'Security Review', description: 'Security vulnerability assessment and penetration testing', mandatory: true, appliesTo: ['internal', 'consumer'], status: 'not_started', severity: 'blocker', category: 'security', fixSuggestion: 'Complete the security checklist: input validation, authentication, authorization, and data encryption.' },
  { id: 'mcp', name: 'MCP Compliance', description: 'Message Control Protocol standards validation', mandatory: true, appliesTo: ['internal', 'consumer'], status: 'not_started', severity: 'blocker', category: 'protocol', fixSuggestion: 'Ensure all MCP endpoints implement required request/response schemas and error handling.' },
  { id: 'responsible_ai', name: 'Responsible AI', description: 'Ethical AI guidelines, bias detection, and fairness checks', mandatory: true, appliesTo: ['consumer'], status: 'not_started', severity: 'blocker', category: 'safety', fixSuggestion: 'Run bias detection tests, implement fairness metrics, and document AI decision-making.' },
  { id: 'data_privacy', name: 'Data Privacy (GDPR/CCPA)', description: 'Consumer data handling, consent management, and privacy compliance', mandatory: true, appliesTo: ['consumer'], status: 'not_started', severity: 'blocker', category: 'privacy', fixSuggestion: 'Implement consent flows, data retention policies, and user data export/deletion.' },
  { id: 'content_safety', name: 'Content Safety', description: 'Output filtering, harmful content prevention, and response guardrails', mandatory: true, appliesTo: ['consumer'], status: 'not_started', severity: 'blocker', category: 'safety', fixSuggestion: 'Implement content filtering, add output validation, and configure response guardrails.' },
  { id: 'accessibility', name: 'Accessibility (WCAG 2.1)', description: 'Web accessibility guidelines compliance', mandatory: true, appliesTo: ['consumer'], status: 'not_started', severity: 'blocker', category: 'accessibility', fixSuggestion: 'Add ARIA labels, ensure keyboard navigation, and meet color contrast requirements.' },
  { id: 'rate_limiting', name: 'Rate Limiting & Abuse Prevention', description: 'Protection against misuse and overload scenarios', mandatory: true, appliesTo: ['consumer'], status: 'not_started', severity: 'blocker', category: 'security', fixSuggestion: 'Configure rate limits per user/IP and add circuit breakers.' },
  { id: 'user_escalation', name: 'User Escalation & Fallback', description: 'Human escalation paths and graceful degradation', mandatory: false, appliesTo: ['consumer'], status: 'not_started', severity: 'warning', category: 'safety', fixSuggestion: 'Implement "talk to human" triggers and add escalation workflows.' },
  { id: 'explainability', name: 'Explainability & Transparency', description: 'AI decision explanation capabilities', mandatory: false, appliesTo: ['consumer'], status: 'not_started', severity: 'advisory', category: 'safety', fixSuggestion: 'Add "why did I get this response" and document AI capabilities.' },
];

const localizeComplianceCheck = (check, tr) => {
  const id = String(check?.id || "").trim();
  if (!id) return check;

  return {
    ...check,
    name: tr(`ppl.registerActivate.complianceChecks.defaults.${id}.name`, {
      defaultValue: check?.name || "",
    }),
    description: tr(`ppl.registerActivate.complianceChecks.defaults.${id}.description`, {
      defaultValue: check?.description || "",
    }),
    fixSuggestion: tr(`ppl.registerActivate.complianceChecks.defaults.${id}.fixSuggestion`, {
      defaultValue: check?.fixSuggestion || "",
    }),
  };
};

export function ComplianceCheckList({ audience, checks = defaultComplianceChecks }) {
  const { t: tr } = useTranslation();
  const normalizeAudience = (value) => {
    const normalized = String(value || "").trim().toLowerCase();
    if (normalized === "consumer-facing" || normalized === "consumer_facing" || normalized === "consumer" || normalized === "external")
      return "consumer-facing";
    if (normalized === "internal") return "internal";
    return normalized;
  };
  const selectedAudience = (Array.isArray(audience) ? audience : (audience ? [audience] : [])).map(normalizeAudience);
  const localizedChecks = checks.map((check) => localizeComplianceCheck(check, tr));
  const applicable = localizedChecks.filter(c => (c.appliesTo || []).map(normalizeAudience).some((a) => selectedAudience.includes(a)));
  const mandatory = applicable.filter(c => c.mandatory);
  const optional = applicable.filter(c => !c.mandatory);
  const passedCount = applicable.filter(c => c.status === 'passed').length;
  const failedCount = applicable.filter(c => c.status === 'failed').length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-primary" />
          <span className="text-base font-semibold">
            {tr("ppl.registerActivate.complianceChecks.title", { defaultValue: "Compliance Checks" })}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {passedCount > 0 && (
            <Badge variant="secondary" className="gap-1 bg-emerald-500/10 text-emerald-700">
              <CheckCircle2 className="h-3 w-3" />
              {tr("ppl.registerActivate.complianceChecks.passedCount", {
                defaultValue: "{{count}} passed",
                count: passedCount,
              })}
            </Badge>
          )}
          {failedCount > 0 && (
            <Badge variant="destructive" className="gap-1">
              <AlertTriangle className="h-3 w-3" />
              {tr("ppl.registerActivate.complianceChecks.failedCount", {
                defaultValue: "{{count}} failed",
                count: failedCount,
              })}
            </Badge>
          )}
        </div>
      </div>
      {selectedAudience.includes('consumer-facing') && (
        <div className="flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600" />
          <div className="text-sm">
            <p className="font-medium text-amber-700">
              {tr("ppl.registerActivate.complianceChecks.consumerBanner.title", { defaultValue: "Consumer-Facing Asset" })}
            </p>
            <p className="mt-1 text-amber-600/80">
              {tr("ppl.registerActivate.complianceChecks.consumerBanner.subtitle", {
                defaultValue: "Enhanced compliance and safety checks required before deployment.",
              })}
            </p>
          </div>
        </div>
      )}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-destructive" />
          <span className="text-sm font-medium text-foreground">
            {tr("ppl.registerActivate.complianceChecks.mandatory.title", { defaultValue: "Mandatory Checks" })}
          </span>
          <Badge variant="destructive" className="text-xs">
            {tr("ppl.registerActivate.complianceChecks.mandatory.badge", { defaultValue: "Blockers" })}
          </Badge>
        </div>
        <div className="space-y-2">{mandatory.map(c => <ComplianceCheckItem key={c.id} check={c} />)}</div>
      </div>
      {optional.length > 0 && (
        <>
          <Separator />
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">
                {tr("ppl.registerActivate.complianceChecks.optional.title", { defaultValue: "Optional Checks" })}
              </span>
              <Badge variant="outline" className="text-xs">
                {tr("ppl.registerActivate.complianceChecks.optional.badge", { defaultValue: "Recommended" })}
              </Badge>
            </div>
            <div className="space-y-2">{optional.map(c => <ComplianceCheckItem key={c.id} check={c} isOptional />)}</div>
          </div>
        </>
      )}
    </div>
  );
}

function ComplianceCheckItem({ check, isOptional = false }) {
  const { t: tr } = useTranslation();
  const [isOpen, setIsOpen] = useState(check.status === 'failed');
  const statusConfig = {
    not_started: {
      color: 'text-muted-foreground',
      bg: 'bg-muted',
      label: tr("ppl.registerActivate.complianceChecks.status.not_started", {
        defaultValue: 'Pending Review',
      }),
    },
    pending: {
      color: 'text-amber-600',
      bg: 'bg-amber-500/10',
      label: tr("ppl.registerActivate.complianceChecks.status.pending", {
        defaultValue: 'In Progress',
      }),
    },
    passed: {
      color: 'text-emerald-600',
      bg: 'bg-emerald-500/10',
      label: tr("ppl.registerActivate.complianceChecks.status.passed", {
        defaultValue: 'Passed',
      }),
    },
    failed: {
      color: 'text-destructive',
      bg: 'bg-destructive/10',
      label: tr("ppl.registerActivate.complianceChecks.status.failed", {
        defaultValue: 'Failed',
      }),
    },
  };
  const config = statusConfig[check.status];

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <div className={cn("rounded-lg border transition-colors", isOptional ? "border-dashed" : "border-solid", check.status === 'failed' && "border-destructive/50 bg-destructive/5")}>
        <CollapsibleTrigger asChild>
          <div className="flex cursor-pointer items-center justify-between p-3 hover:bg-muted/50">
            <div className="flex items-center gap-3">
              <div className={cn("flex h-8 w-8 items-center justify-center rounded-md", config.bg)}><ShieldCheck className={cn("h-4 w-4", config.color)} /></div>
              <div><p className="text-sm font-medium text-foreground">{check.name}</p><p className="text-xs text-muted-foreground">{check.description}</p></div>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                variant={check.status === 'passed' ? 'default' : 'secondary'}
                className={cn("text-xs whitespace-nowrap", check.status === 'passed' && "bg-emerald-500", check.status === 'failed' && "bg-destructive")}
              >
                {tr(`ppl.registerActivate.complianceChecks.status.${check.status}`, {
                  defaultValue: config.label,
                })}
              </Badge>
              {isOpen ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
            </div>
          </div>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="border-t border-border/50 bg-muted/30 p-3 space-y-3">
            {check.fixSuggestion && (
              <div className="flex items-start gap-2 rounded-md bg-primary/5 p-2">
                <Lightbulb className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
                <div className="text-sm">
                  <p className="font-medium text-primary">
                    {tr("ppl.registerActivate.complianceChecks.howToFix", { defaultValue: "How to Fix" })}
                  </p>
                  <p className="text-muted-foreground">{check.fixSuggestion}</p>
                </div>
              </div>
            )}
            {check.docsUrl && (
              <Button variant="link" size="sm" className="h-auto p-0 text-xs">
                <ExternalLink className="mr-1 h-3 w-3" />
                {tr("ppl.registerActivate.complianceChecks.viewDocumentation", { defaultValue: "View Documentation" })}
              </Button>
            )}
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}
