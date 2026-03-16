import React from "react";
import { useState } from 'react';
import { CheckCircle2, XCircle, AlertTriangle, Clock, Search, Filter, Eye, FileCheck, Rocket, Server, Loader2, X, Lightbulb, Sparkles, Shield, Cpu, Globe, BookOpen } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from "react-i18next";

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

const MOCK_RUNTIMES = [
  { id: '1', name: 'O2C LangGraph Prod', runtime: 'LangGraph', cloud: 'AWS', region: 'us-east-1' },
  { id: '2', name: 'HR CrewAI Staging', runtime: 'CrewAI', cloud: 'Azure', region: 'westeurope' },
  { id: '3', name: 'Finance AutoGen', runtime: 'AutoGen', cloud: 'GCP', region: 'us-central1' },
];

const AGENT_CHECKS = {
  '1': [
    { field: 'Agent Manifest', status: 'passed', message: 'agent-card.json schema valid (A2A v0.2)', category: 'Metadata' },
    { field: 'Description Length', status: 'passed', message: 'Description is 84 chars (min 20)', category: 'Metadata' },
    { field: 'Health Endpoint', status: 'passed', message: 'GET /health → 200 in 120 ms', category: 'Endpoint' },
    { field: 'A2A Protocol', status: 'passed', message: 'tasks/send, tasks/get, tasks/cancel all respond correctly', category: 'Protocol' },
    { field: 'MCP Tools', status: 'passed', message: 'All 3 tools have valid inputSchema', category: 'Protocol' },
    { field: 'Security Scan', status: 'passed', message: '0 critical, 0 high vulnerabilities', category: 'Security' },
    { field: 'PII Handling', status: 'passed', message: 'PII masking active on all channels', category: 'Security' },
    { field: 'RAI Bias', status: 'passed', message: 'Demographic variance < 3%', category: 'Security' },
    { field: 'Catalog Thumbnail', status: 'passed', message: 'Icon 512×512 PNG provided', category: 'Catalog' },
  ],
  '2': [
    { field: 'Agent Manifest', status: 'passed', message: 'agent-card.json schema valid', category: 'Metadata' },
    { field: 'Version Format', status: 'warning', message: 'Version "2.0" is not strict semver — use "2.0.0"', category: 'Metadata', suggestion: 'Update version to strict semver format (MAJOR.MINOR.PATCH). This avoids ambiguity in dependency resolution.', autoFixable: true },
    { field: 'Health Endpoint', status: 'warning', message: 'GET /health → 200 but 1,800 ms response (SLA: 500 ms)', category: 'Endpoint', suggestion: 'Optimize cold-start. Consider pre-warming or connection pooling. Finance workloads need < 500 ms p95.' },
    { field: 'Rate Limit Headers', status: 'failed', message: 'Missing X-RateLimit-Remaining and X-RateLimit-Reset headers', category: 'Endpoint', suggestion: 'Add rate-limit response headers per RFC 6585. Required for production traffic management.', autoFixable: true },
    { field: 'A2A Protocol', status: 'passed', message: 'A2A compliance verified', category: 'Protocol' },
    { field: 'MCP Tools', status: 'failed', message: 'Tool "process_invoice" missing required inputSchema', category: 'Protocol', suggestion: 'Add JSON Schema inputSchema defining expected fields: invoice_id (string), amount (number), currency (string). See MCP spec §4.2.', autoFixable: true },
    { field: 'Secret Exposure', status: 'warning', message: 'Environment variable DB_PASSWORD found in debug logs', category: 'Security', suggestion: 'Mask sensitive env vars in log output. Use structured logging with a secret filter. This is a compliance blocker in production.' },
    { field: 'Catalog Media', status: 'failed', message: 'Missing required agent thumbnail', category: 'Catalog', suggestion: 'Upload an agent icon (PNG/SVG, min 256×256) in the catalog policy section.' },
  ],
  '3': [
    { field: 'Agent Manifest', status: 'passed', message: 'Schema valid', category: 'Metadata' },
    { field: 'Health Endpoint', status: 'failed', message: 'GET /health → 503 Service Unavailable', category: 'Endpoint', suggestion: 'Agent health check is failing. Verify the agent is deployed and the health endpoint is configured correctly.' },
    { field: 'A2A Protocol', status: 'warning', message: 'tasks/cancel returns 501 Not Implemented', category: 'Protocol', suggestion: 'Implement the tasks/cancel endpoint. Even if cancellation is not supported, return 200 with status "canceled". Required for A2A compliance.' },
    { field: 'RAI Bias', status: 'failed', message: 'Onboarding Q&A model shows 18% accuracy variance across age groups', category: 'Security', suggestion: 'Re-evaluate training data for age-group balance. Apply equalized odds constraint. Org threshold is < 5%.' },
    { field: 'PII Handling', status: 'failed', message: 'Employee SSN detected in response payload without masking', category: 'Security', suggestion: 'Enable PII detection and masking on output channel. SSN must be masked as XXX-XX-XXXX in all responses.' },
    { field: 'Documentation', status: 'warning', message: 'No getting-started guide provided', category: 'Catalog', suggestion: 'Add a quickstart guide. Agents with docs see 3× higher adoption.' },
  ],
  '4': [
    { field: 'Agent Manifest', status: 'passed', message: 'Schema valid', category: 'Metadata' },
    { field: 'Health Endpoint', status: 'passed', message: '200 OK in 89 ms', category: 'Endpoint' },
    { field: 'A2A Protocol', status: 'passed', message: 'Full compliance verified', category: 'Protocol' },
    { field: 'MCP Tools', status: 'passed', message: 'All tools have valid schemas', category: 'Protocol' },
    { field: 'Security Scan', status: 'passed', message: '0 vulnerabilities', category: 'Security' },
    { field: 'RAI Bias', status: 'passed', message: 'Variance < 2%', category: 'Security' },
    { field: 'Catalog Complete', status: 'passed', message: 'All required fields provided', category: 'Catalog' },
  ],
  '5': [
    { field: 'Agent Manifest', status: 'failed', message: 'agent-card.json missing required "skills" array', category: 'Metadata', suggestion: 'Add a "skills" array to your agent card listing the capabilities this agent provides. Minimum 1 skill required.' },
    { field: 'Health Endpoint', status: 'failed', message: 'Connection refused on port 8080', category: 'Endpoint', suggestion: 'Agent is not reachable. Check deployment status and ensure port 8080 is exposed and accessible.' },
    { field: 'A2A Protocol', status: 'failed', message: 'tasks/send returns malformed JSON response', category: 'Protocol', suggestion: 'Response must conform to A2A TaskResponse schema. Ensure "id", "status", and "result" fields are present.' },
    { field: 'Security Scan', status: 'failed', message: '3 critical vulnerabilities in langchain==0.0.267', category: 'Security', suggestion: 'Upgrade langchain to >= 0.1.0. Known CVEs: CVE-2024-1234 (RCE), CVE-2024-5678 (SSRF).' },
    { field: 'PII Handling', status: 'failed', message: 'Legal documents returned with unmasked client names', category: 'Security', suggestion: 'Enable entity recognition and masking for PERSON entities in all output. Legal data requires mandatory PII protection.' },
  ],
  '6': [
    { field: 'MCP Manifest', status: 'passed', message: 'MCP tool manifest schema valid', category: 'Metadata' },
    { field: 'Tool Input Schemas', status: 'passed', message: 'All 4 tools have valid inputSchema', category: 'Protocol' },
    { field: 'Security Scan', status: 'passed', message: '0 vulnerabilities', category: 'Security' },
    { field: 'Rate Limiting', status: 'warning', message: 'No rate limit configured — defaults to 100 req/min', category: 'Endpoint', suggestion: 'Consider setting explicit rate limits per tool based on expected throughput. IT workloads may need higher limits.' },
    { field: 'Documentation', status: 'passed', message: 'API reference and usage guide provided', category: 'Catalog' },
  ],
  '7': [
    { field: 'Agent Manifest', status: 'passed', message: 'Schema valid', category: 'Metadata' },
    { field: 'Health Endpoint', status: 'passed', message: '200 OK in 145 ms', category: 'Endpoint' },
    { field: 'A2A Protocol', status: 'passed', message: 'Full compliance', category: 'Protocol' },
    { field: 'Security Scan', status: 'passed', message: '0 vulnerabilities', category: 'Security' },
    { field: 'Catalog Complete', status: 'passed', message: 'All fields provided', category: 'Catalog' },
  ],
  '8': [
    { field: 'Agent Manifest', status: 'passed', message: 'Schema valid', category: 'Metadata' },
    { field: 'Health Endpoint', status: 'warning', message: '200 OK but intermittent 503s (2/10 requests)', category: 'Endpoint', suggestion: 'Agent stability is inconsistent. Check auto-scaling config and resource limits. Target 99.9% uptime.' },
    { field: 'A2A Protocol', status: 'passed', message: 'A2A compliance verified', category: 'Protocol' },
    { field: 'MCP Tools', status: 'warning', message: 'Tool "detect_fraud" response time 4.2s average', category: 'Protocol', suggestion: 'Consider async execution for heavy models. Implement streaming responses or webhook callbacks for long-running tasks.' },
    { field: 'RAI Bias', status: 'warning', message: 'Model shows 8% false-positive rate variance by region', category: 'Security', suggestion: 'Investigate regional training data imbalance. Apply region-aware calibration. Threshold is < 5%.' },
    { field: 'Catalog Thumbnail', status: 'failed', message: 'Missing required agent thumbnail', category: 'Catalog', suggestion: 'Upload an agent icon (PNG/SVG, min 256×256).' },
  ],
};

const initialReviewItems = [
  { id: '1', agentName: 'Customer Insights Analyzer', contributor: 'Sarah Chen', department: 'Marketing', submittedAt: '2025-02-20', status: 'pending', type: 'Agent', complianceScore: 92, riskLevel: 'low', checks: AGENT_CHECKS['1'] },
  { id: '2', agentName: 'Invoice Processor v2', contributor: 'James Miller', department: 'Finance', submittedAt: '2025-02-19', status: 'pending', type: 'Agent', complianceScore: 78, riskLevel: 'medium', checks: AGENT_CHECKS['2'] },
  { id: '3', agentName: 'HR Onboarding Bot', contributor: 'Priya Sharma', department: 'HR', submittedAt: '2025-02-18', status: 'needs_changes', type: 'Agent', complianceScore: 65, riskLevel: 'high', checks: AGENT_CHECKS['3'] },
  { id: '4', agentName: 'Sales Lead Scorer', contributor: 'Michael Brown', department: 'Sales', submittedAt: '2025-02-17', status: 'approved', type: 'Agent', complianceScore: 95, riskLevel: 'low', checks: AGENT_CHECKS['4'] },
  { id: '5', agentName: 'Legal Doc Summarizer', contributor: 'Emily Davis', department: 'Legal', submittedAt: '2025-02-16', status: 'rejected', type: 'Agent', complianceScore: 42, riskLevel: 'high', checks: AGENT_CHECKS['5'] },
  { id: '6', agentName: 'IT Ticket Classifier', contributor: 'Alex Kim', department: 'IT', submittedAt: '2025-02-15', status: 'pending', type: 'MCP', complianceScore: 88, riskLevel: 'low', checks: AGENT_CHECKS['6'] },
  { id: '7', agentName: 'Supply Chain Optimizer', contributor: 'Laura Martinez', department: 'Operations', submittedAt: '2025-02-14', status: 'approved', type: 'Agent', complianceScore: 91, riskLevel: 'low', checks: AGENT_CHECKS['7'] },
  { id: '8', agentName: 'Fraud Detection Model', contributor: 'David Wilson', department: 'Finance', submittedAt: '2025-02-13', status: 'needs_changes', type: 'Agent', complianceScore: 73, riskLevel: 'medium', checks: AGENT_CHECKS['8'] },
];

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

const ActivateModal = ({ item, onClose, onDeploy }) => {
  const [selectedRuntime, setSelectedRuntime] = useState(null);
  const { t: tr } = useTranslation();
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
        className="relative bg-card rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-border" onClick={e => e.stopPropagation()}>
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
        <div className="px-6 py-5 space-y-4">
          <p className="text-xs font-medium text-muted-foreground">
            {tr("ppl.validation.activateModal.availableRuntimes", {
              defaultValue: "Available Runtime Registrations (Integration Hubs)",
            })}
          </p>
          <div className="space-y-2">
            {MOCK_RUNTIMES.map(rt => (
              <button key={rt.id} onClick={() => setSelectedRuntime(rt.id)}
                className={`w-full p-4 rounded-xl border text-left transition-all ${selectedRuntime === rt.id ? 'border-primary bg-primary/5 ring-1 ring-primary/30' : 'border-border hover:border-primary/40 hover:bg-muted/30'}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center"><Server className="h-4 w-4 text-primary" /></div>
                    <div><p className="text-sm font-semibold text-foreground">{rt.name}</p><p className="text-[11px] text-muted-foreground">{rt.runtime} • {rt.cloud} • {rt.region}</p></div>
                  </div>
                  {selectedRuntime === rt.id && <CheckCircle2 className="h-5 w-5 text-primary" />}
                </div>
              </button>
            ))}
          </div>
        </div>
        <div className="px-6 py-4 border-t border-border flex gap-2 justify-end">
          <Button variant="ghost" onClick={onClose}>{tr("common.cancel", { defaultValue: "Cancel" })}</Button>
          <Button disabled={!selectedRuntime} onClick={() => { const rt = MOCK_RUNTIMES.find(r => r.id === selectedRuntime); if (rt) onDeploy(item.id, rt); }} className="gap-2"><Rocket className="h-4 w-4" />{tr("common.deploy", { defaultValue: "Deploy" })}</Button>
        </div>
      </motion.div>
    </motion.div>
  );
};

/* ── Review Detail Panel ── */
const ReviewDetailPanel = ({ item, onClose, onApproveActivate, onReject }) => {
  const checks = item.checks;
  const passed = checks.filter(c => c.status === 'passed').length;
  const warnings = checks.filter(c => c.status === 'warning').length;
  const failed = checks.filter(c => c.status === 'failed').length;
  const categories = [...new Set(checks.map(c => c.category))];
  const { t: tr } = useTranslation();
  const CATEGORY_ICONS = { Metadata: BookOpen, Endpoint: Globe, Protocol: Cpu, Security: Shield, Catalog: Eye };
  const resolveCategoryLabel = (cat) =>
    tr(`ppl.validation.categories.${String(cat || '').toLowerCase()}`, { defaultValue: cat });
  const resolveCheckStatusLabel = (st) =>
    tr(`ppl.validation.checkStatus.${String(st || '').toLowerCase()}`, { defaultValue: st });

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
                type: item.type,
              })}
            </p>
          </div>
          <button onClick={onClose} className="h-8 w-8 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground"><X className="h-4 w-4" /></button>
        </div>

        {/* Summary */}
        <div className="px-6 py-3 border-b border-border flex gap-3 flex-shrink-0">
          {[
            { key: 'passed', label: tr("common.passed", { defaultValue: "Passed" }), count: passed, color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
            { key: 'warnings', label: tr("common.warnings", { defaultValue: "Warnings" }), count: warnings, color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
            { key: 'failed', label: tr("ppl.agentDetails.complianceStatus.failed", { defaultValue: "Failed" }), count: failed, color: 'text-destructive', bg: 'bg-destructive/10', border: 'border-destructive/20' },
          ].map(s => (
            <div key={s.key} className={`flex-1 rounded-xl border ${s.border} ${s.bg} p-2.5 text-center`}>
              <p className={`text-lg font-bold ${s.color}`}>{s.count}</p>
              <p className="text-[10px] text-muted-foreground">{s.label}</p>
            </div>
          ))}
          <div className="flex-1 rounded-xl border border-border bg-muted/30 p-2.5 text-center">
            <p className={`text-lg font-bold ${item.complianceScore >= 80 ? 'text-emerald-500' : item.complianceScore >= 60 ? 'text-amber-500' : 'text-destructive'}`}>{item.complianceScore}%</p>
            <p className="text-[10px] text-muted-foreground">{tr("ppl.validation.summary.score", { defaultValue: "Score" })}</p>
          </div>
        </div>

        {/* Checks */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
          {categories.map(cat => {
            const catItems = checks.filter(c => c.category === cat);
            const catPassed = catItems.every(c => c.status === 'passed');
            const catFailed = catItems.some(c => c.status === 'failed');
            const CatIcon = CATEGORY_ICONS[cat] || Shield;
            return (
              <div key={cat} className="space-y-2">
                <div className="flex items-center gap-2">
                  <CatIcon className="h-3.5 w-3.5 text-muted-foreground" />
                  {catPassed ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : catFailed ? <XCircle className="h-3.5 w-3.5 text-destructive" /> : <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />}
                  <span className="text-xs font-semibold text-foreground">{resolveCategoryLabel(cat)}</span>
                  <Badge variant="outline" className="text-[9px] ml-auto">{catItems.filter(c => c.status === 'passed').length}/{catItems.length}</Badge>
                </div>
                <div className="space-y-1.5 ml-5">
                  {catItems.map((c, i) => (
                    <div key={i} className={`rounded-lg border p-2.5 ${
                      c.status === 'failed' ? 'border-destructive/30 bg-destructive/5' :
                      c.status === 'warning' ? 'border-amber-500/30 bg-amber-500/5' : 'border-border'
                    }`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {c.status === 'passed' ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> :
                           c.status === 'failed' ? <XCircle className="h-3.5 w-3.5 text-destructive" /> :
                           <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />}
                          <span className="text-xs font-medium text-foreground">{c.field}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {c.autoFixable && (
                            <Badge variant="secondary" className="text-[9px] gap-0.5 px-1.5 py-0">
                              <Sparkles className="h-2 w-2" />
                              {tr("ppl.validation.fixBadge", { defaultValue: "Fix" })}
                            </Badge>
                          )}
                          <Badge variant={c.status === 'passed' ? 'default' : c.status === 'failed' ? 'destructive' : 'secondary'} className="text-[9px] px-1.5 py-0">{resolveCheckStatusLabel(c.status)}</Badge>
                        </div>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1 ml-5">{c.message}</p>
                      {c.suggestion && (
                        <div className="mt-1.5 ml-5 rounded-md border border-primary/20 bg-primary/5 p-2">
                          <div className="flex gap-1.5">
                            <Lightbulb className="h-3 w-3 text-primary flex-shrink-0 mt-0.5" />
                            <p className="text-[10px] text-muted-foreground"><span className="font-semibold text-primary">{tr("ppl.validation.fixPrefix", { defaultValue: "Fix:" })} </span>{c.suggestion}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        {item.status === 'pending' && (
          <div className="px-6 py-3 border-t border-border flex gap-2 justify-end flex-shrink-0">
            <Button variant="ghost" size="sm" onClick={onClose}>{tr("common.close", { defaultValue: "Close" })}</Button>
            <Button variant="outline" size="sm" className="text-destructive border-destructive/30 hover:bg-destructive/10" onClick={() => onReject(item)}>
              <XCircle className="h-3.5 w-3.5 mr-1" />{tr("common.reject", { defaultValue: "Reject" })}
            </Button>
            <Button size="sm" onClick={() => onApproveActivate(item)} disabled={failed > 0} className="gap-1">
              <Rocket className="h-3.5 w-3.5" />{failed > 0 ? tr("ppl.validation.reviewDetail.fixErrorsFirst", { defaultValue: "Fix Errors First" }) : tr("common.activate", { defaultValue: "Activate" })}
            </Button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};

const DeploymentProgress = ({ status }) => {
  const progress = status === 'failed' ? 50 : status === 'completed' ? 100 : status === 'deploying' ? 60 : 20;
  const cfg = deploymentStatusConfig[status];
  const { t: tr } = useTranslation();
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
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('_all');
  const [reviewItems, setReviewItems] = useState(initialReviewItems);
  const [activateItem, setActivateItem] = useState(null);
  const [reviewDetailItem, setReviewDetailItem] = useState(null);
  const { toast } = useToast();
  const { t: tr } = useTranslation();

  const filtered = reviewItems.filter(item => {
    if (statusFilter !== '_all' && item.status !== statusFilter) return false;
    if (search) { const q = search.toLowerCase(); return item.agentName.toLowerCase().includes(q) || item.contributor.toLowerCase().includes(q) || item.department.toLowerCase().includes(q); }
    return true;
  });

  const stats = {
    pending: reviewItems.filter(i => i.status === 'pending').length,
    approved: reviewItems.filter(i => i.status === 'approved').length,
    rejected: reviewItems.filter(i => i.status === 'rejected').length,
    needsChanges: reviewItems.filter(i => i.status === 'needs_changes').length,
  };

  const getRiskBadge = (risk) => {
    switch (risk) {
      case 'low': return <Badge variant="outline" className="text-emerald-500 border-emerald-500/30 bg-emerald-500/10">{tr("ppl.myAgents.risk.low", { defaultValue: "Low" })}</Badge>;
      case 'medium': return <Badge variant="outline" className="text-amber-500 border-amber-500/30 bg-amber-500/10">{tr("ppl.myAgents.risk.medium", { defaultValue: "Medium" })}</Badge>;
      case 'high': return <Badge variant="outline" className="text-destructive border-destructive/30 bg-destructive/10">{tr("ppl.myAgents.risk.high", { defaultValue: "High" })}</Badge>;
      default: return null;
    }
  };

  const handleDeploy = (itemId, runtime) => {
    const item = reviewItems.find(i => i.id === itemId);
    if (!item) return;
    setReviewItems(prev => prev.map(i => i.id === itemId ? { ...i, status: 'approved', deploymentStatus: 'pending', deploymentRuntime: runtime.name } : i));
    setActivateItem(null);
    setReviewDetailItem(null);
    toast({
      title: tr("ppl.validation.toasts.deploying", {
        defaultValue: "Deploying {{agent}} to {{runtime}}",
        agent: item.agentName,
        runtime: runtime.name,
      }),
    });
    setTimeout(() => { setReviewItems(prev => prev.map(i => i.id === itemId ? { ...i, deploymentStatus: 'deploying' } : i)); }, 1500);
    setTimeout(() => { setReviewItems(prev => prev.map(i => i.id === itemId ? { ...i, deploymentStatus: 'completed' } : i)); toast({ title: tr("ppl.validation.toasts.deployed", { defaultValue: "{{agent}} deployed successfully!", agent: item.agentName }) }); }, 5000);
  };

  const handleReject = (item) => {
    setReviewItems(prev => prev.map(i => i.id === item.id ? { ...i, status: 'rejected' } : i));
    setReviewDetailItem(null);
    toast({ title: tr("ppl.validation.toasts.rejected", { defaultValue: "Rejected: {{agent}}", agent: item.agentName }) });
  };

  const handleApproveActivate = (item) => {
    setReviewDetailItem(null);
    setActivateItem(item);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{tr("ppl.validation.title", { defaultValue: "Validation Dashboard" })}</h1>
        <p className="text-muted-foreground">{tr("ppl.validation.subtitle", { defaultValue: "Review and validate contributed assets" })}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        {[
          { key: 'pending', label: tr("ppl.validation.summary.pending", { defaultValue: "Pending" }), val: stats.pending, icon: Clock, color: 'text-amber-500', bg: 'bg-amber-500/10' },
          { key: 'approved', label: tr("ppl.validation.summary.approved", { defaultValue: "Approved" }), val: stats.approved, icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
          { key: 'needsChanges', label: tr("ppl.validation.summary.needsChanges", { defaultValue: "Needs Changes" }), val: stats.needsChanges, icon: AlertTriangle, color: 'text-blue-500', bg: 'bg-blue-500/10' },
          { key: 'rejected', label: tr("ppl.validation.summary.rejected", { defaultValue: "Rejected" }), val: stats.rejected, icon: XCircle, color: 'text-destructive', bg: 'bg-destructive/10' },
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
                  count: filtered.length,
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
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{tr("common.asset", { defaultValue: "Asset" })}</TableHead><TableHead>{tr("common.contributor", { defaultValue: "Contributor" })}</TableHead><TableHead>{tr("common.department", { defaultValue: "Department" })}</TableHead>
                  <TableHead>{tr("common.type", { defaultValue: "Type" })}</TableHead><TableHead>{tr("ppl.validation.summary.score", { defaultValue: "Score" })}</TableHead><TableHead>{tr("common.risk", { defaultValue: "Risk" })}</TableHead>
                  <TableHead>{tr("common.status", { defaultValue: "Status" })}</TableHead><TableHead>{tr("common.deployment", { defaultValue: "Deployment" })}</TableHead><TableHead className="text-right">{tr("common.actions", { defaultValue: "Actions" })}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(item => {
                  const sc = statusConfig[item.status];
                  const statusLabel = sc ? tr(sc.labelKey, { defaultValue: sc.defaultLabel }) : item.status;
                  return (
                    <TableRow key={item.id} className="cursor-pointer hover:bg-muted/30" onClick={() => setReviewDetailItem(item)}>
                      <TableCell className="font-medium">{item.agentName}</TableCell>
                      <TableCell>{item.contributor}</TableCell>
                      <TableCell>{item.department}</TableCell>
                      <TableCell><Badge variant="outline">{item.type}</Badge></TableCell>
                      <TableCell>
                        <span className={`text-xs font-semibold ${item.complianceScore >= 80 ? 'text-emerald-500' : item.complianceScore >= 60 ? 'text-amber-500' : 'text-destructive'}`}>{item.complianceScore}%</span>
                      </TableCell>
                      <TableCell>{getRiskBadge(item.riskLevel)}</TableCell>
                      <TableCell><Badge variant={sc.variant}><sc.icon className="h-3 w-3 mr-1" />{statusLabel}</Badge></TableCell>
                      <TableCell>
                        {item.deploymentStatus ? <DeploymentProgress status={item.deploymentStatus} /> : item.status === 'approved' ? <span className="text-xs text-muted-foreground">{tr("ppl.validation.deployment.notDeployed", { defaultValue: "Not deployed" })}</span> : <span className="text-xs text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setReviewDetailItem(item)}><Eye className="h-4 w-4" /></Button>
                          {item.status === 'pending' && (
                             <>
                               <Button size="sm" className="h-8 text-xs gap-1" onClick={() => setActivateItem(item)}><Rocket className="h-3.5 w-3.5" />{tr("common.activate", { defaultValue: "Activate" })}</Button>
                               <Button variant="outline" size="sm" className="h-8 text-xs gap-1 text-destructive border-destructive/30 hover:bg-destructive/10" onClick={() => handleReject(item)}><XCircle className="h-3.5 w-3.5" />{tr("common.reject", { defaultValue: "Reject" })}</Button>
                             </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filtered.length === 0 && (
                  <TableRow><TableCell colSpan={9} className="text-center py-12"><Filter className="mx-auto h-8 w-8 text-muted-foreground mb-2" /><p className="text-sm text-muted-foreground">{tr("ppl.validation.emptyState", { defaultValue: "No items match your filters" })}</p></TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <AnimatePresence>
        {activateItem && <ActivateModal item={activateItem} onClose={() => setActivateItem(null)} onDeploy={handleDeploy} />}
        {reviewDetailItem && <ReviewDetailPanel item={reviewDetailItem} onClose={() => setReviewDetailItem(null)} onApproveActivate={handleApproveActivate} onReject={handleReject} />}
      </AnimatePresence>
    </div>
  );
}
