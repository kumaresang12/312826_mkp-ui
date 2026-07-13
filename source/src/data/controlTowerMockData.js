// Control Tower Mock Data — structured for API replacement

// ── Helpers ──
const uuid = (i) => `ct-${String(i).padStart(8, "0")}`;
const mins = (m) => new Date(Date.now() - m * 60000).toISOString();
const hours = (h) => new Date(Date.now() - h * 3600000).toISOString();

export const ctTenants = ["ppl-electric", "ri-energy", "ppl-corp", "narragansett", "safeguard-sci"];
export const ctRegions = ["us-east-1", "us-west-2", "eu-west-1", "ap-southeast-1"];

// ── 1) Product Health ──
export const productHealth = [
  { product: "Integration Hub", status: "healthy", last_updated: mins(2), detail: "All runs nominal" },
  { product: "Connectors", status: "degraded", last_updated: mins(5), detail: "Salesforce throttling detected" },
  { product: "Tools", status: "healthy", last_updated: mins(3), detail: "Error rate within SLO" },
  { product: "Enterprise Memory", status: "healthy", last_updated: mins(1), detail: "P99 < 200ms" },
  { product: "Marketplace", status: "healthy", last_updated: mins(8), detail: "All assets available" },
];

// ── SLOs ──
export const ctSLOs = [
  { name: "Run Success Rate", product: "Hub", target: "≥ 99%", current: 97.3, unit: "%", status: "warn" },
  { name: "Connector Availability", product: "Connectors", target: "≥ 99.5%", current: 99.7, unit: "%", status: "ok" },
  { name: "Tool Error Rate", product: "Tools", target: "< 2%", current: 1.4, unit: "%", status: "ok" },
  { name: "Memory P99 Latency", product: "Memory", target: "< 250ms", current: 187, unit: "ms", status: "ok" },
];

// ── Key Metrics ──
export const keyMetrics = {
  total_runs: 12480,
  total_connector_calls: 87200,
  total_tool_invocations: 64300,
  policy_denials: 42,
  residency_denials: 3,
};

// ── Anomalies ──
export const anomalies = [
  { id: "an-1", rule: "connector-deny-spike", detected_at: mins(8), severity: "critical", summary: "Salesforce denials +320% in 1h", link_section: "connectors", type: "connector denials" },
  { id: "an-2", rule: "tool-failure-spike", detected_at: mins(22), severity: "high", summary: "OpenAI.complete error rate 4.2% (SLO: <2%)", link_section: "tools", type: "tool failures" },
  { id: "an-3", rule: "export-denied-spike", detected_at: mins(35), severity: "warning", summary: "Export-denied events +150% for ppl-electric", link_section: "tools", type: "export denials" },
  { id: "an-4", rule: "p99-latency-regression", detected_at: mins(45), severity: "warning", summary: "Memory P99 latency 310ms in eu-west-1 (target <250ms)", link_section: "memory", type: "latency regression" },
  { id: "an-5", rule: "connector-deny-spike", detected_at: hours(1.5), severity: "high", summary: "DocuSign 429 throttle count +200%", link_section: "connectors", type: "connector denials" },
  { id: "an-6", rule: "tool-failure-spike", detected_at: hours(2), severity: "warning", summary: "SAP.readInvoice timeout errors spike", link_section: "tools", type: "tool failures" },
  { id: "an-7", rule: "p99-latency-regression", detected_at: hours(3), severity: "info", summary: "Memory P95 elevated in ap-southeast-1", link_section: "memory", type: "latency regression" },
  { id: "an-8", rule: "connector-deny-spike", detected_at: hours(4), severity: "warning", summary: "Slack connector residency denial for narragansett", link_section: "connectors", type: "connector denials" },
  { id: "an-9", rule: "export-denied-spike", detected_at: hours(5), severity: "info", summary: "Bulk export attempted by safeguard-sci (rate limited)", link_section: "tools", type: "export denials" },
  { id: "an-10", rule: "tool-failure-spike", detected_at: hours(6), severity: "info", summary: "Postgres.query slow query alerts (>5s)", link_section: "tools", type: "tool failures" },
];

// ── 2) Runs ──
const wfIds = ["wf-invoice-process", "wf-order-fulfill", "wf-kyc-verify", "wf-data-sync", "wf-report-gen", "wf-outage-dispatch", "wf-meter-read", "wf-billing-cycle"];
export const ctRuns = Array.from({ length: 120 }, (_, i) => {
  const isFailed = i < 25;
  return {
    run_id: uuid(i + 1),
    workflow_id: wfIds[i % 8],
    status: isFailed ? "failed" : i < 30 ? "running" : i < 35 ? "cancelled" : "succeeded",
    tenant_id: ctTenants[i % 5],
    region: ctRegions[i % 4],
    trace_id: `trace-${uuid(i + 1)}`,
    started_at: mins(i * 5 + 2),
    failed_at: isFailed ? mins(i * 5) : null,
    duration_ms: isFailed ? 800 + Math.random() * 12000 : !isFailed && i >= 35 ? 1200 + Math.random() * 25000 : null,
  };
});

// ── 3) Connectors ──
export const connectorEvents = [
  { connector_id: "salesforce", version: "v3.0", invocations: 18700, failures: 412, failure_rate: 2.2, throttle_429: 89, last_error: "429 Too Many Requests", health: "degraded", sparkline: [90, 92, 88, 95, 100, 98, 88] },
  { connector_id: "stripe", version: "v4.2", invocations: 12400, failures: 31, failure_rate: 0.25, throttle_429: 5, last_error: null, health: "healthy", sparkline: [99, 99, 100, 99, 99, 100, 99] },
  { connector_id: "aws-s3", version: "v2.0", invocations: 22100, failures: 12, failure_rate: 0.05, throttle_429: 0, last_error: null, health: "healthy", sparkline: [100, 100, 99, 100, 100, 100, 100] },
  { connector_id: "slack", version: "v1.4", invocations: 8300, failures: 156, failure_rate: 1.88, throttle_429: 42, last_error: "Rate limited", health: "degraded", sparkline: [96, 95, 97, 94, 98, 96, 95] },
  { connector_id: "docusign", version: "v2.1", invocations: 3400, failures: 68, failure_rate: 2.0, throttle_429: 28, last_error: "Envelope creation timeout", health: "degraded", sparkline: [97, 96, 98, 95, 97, 96, 98] },
  { connector_id: "sap-erp", version: "v1.2", invocations: 9800, failures: 44, failure_rate: 0.45, throttle_429: 3, last_error: null, health: "healthy", sparkline: [99, 100, 99, 99, 100, 99, 99] },
  { connector_id: "servicenow", version: "v2.3", invocations: 5600, failures: 22, failure_rate: 0.39, throttle_429: 1, last_error: null, health: "healthy", sparkline: [100, 99, 100, 100, 99, 100, 100] },
  { connector_id: "azure-blob", version: "v1.1", invocations: 7200, failures: 8, failure_rate: 0.11, throttle_429: 0, last_error: null, health: "healthy", sparkline: [100, 100, 100, 100, 100, 100, 100] },
];

export const connectorDenials = [
  { timestamp: mins(3), tenant_id: "ppl-electric", connector_id: "salesforce", operation: "createLead", reason: "policy_denied" },
  { timestamp: mins(12), tenant_id: "narragansett", connector_id: "slack", operation: "postMessage", reason: "residency_denied" },
  { timestamp: mins(18), tenant_id: "ri-energy", connector_id: "docusign", operation: "sendEnvelope", reason: "policy_denied" },
  { timestamp: mins(28), tenant_id: "ppl-corp", connector_id: "salesforce", operation: "updateAccount", reason: "error" },
  { timestamp: mins(40), tenant_id: "safeguard-sci", connector_id: "stripe", operation: "createCharge", reason: "policy_denied" },
  { timestamp: hours(1), tenant_id: "ppl-electric", connector_id: "sap-erp", operation: "readInvoice", reason: "error" },
  { timestamp: hours(1.5), tenant_id: "ri-energy", connector_id: "slack", operation: "postMessage", reason: "residency_denied" },
  { timestamp: hours(2), tenant_id: "ppl-corp", connector_id: "docusign", operation: "getEnvelope", reason: "error" },
];

// ── 4) Tools ──
export const toolEvents = [
  { tool_id: "SAP.readInvoice", version: "v2.1", invocations: 14200, errors: 128, error_rate: 0.9 },
  { tool_id: "OpenAI.complete", version: "v1.3", invocations: 21800, errors: 916, error_rate: 4.2 },
  { tool_id: "Postgres.query", version: "v1.0", invocations: 28400, errors: 85, error_rate: 0.3 },
  { tool_id: "PDF.extract", version: "v2.0", invocations: 6700, errors: 134, error_rate: 2.0 },
  { tool_id: "GIS.locate", version: "v1.5", invocations: 4300, errors: 22, error_rate: 0.51 },
  { tool_id: "SCADA.readTelemetry", version: "v3.0", invocations: 8900, errors: 45, error_rate: 0.51 },
  { tool_id: "OMS.getOutage", version: "v2.2", invocations: 3200, errors: 16, error_rate: 0.5 },
  { tool_id: "AMI.meterRead", version: "v1.1", invocations: 5800, errors: 29, error_rate: 0.5 },
];

export const exportDenied = [
  { timestamp: mins(7), tenant_id: "ppl-electric", tool_id: "PDF.extract", artifact_ref: "doc-2024-0892", reason: "PII detected in output" },
  { timestamp: mins(20), tenant_id: "ri-energy", tool_id: "Postgres.query", artifact_ref: "query-result-4421", reason: "Export size exceeds limit" },
  { timestamp: mins(38), tenant_id: "safeguard-sci", tool_id: "OpenAI.complete", artifact_ref: "completion-8823", reason: "Content policy violation" },
  { timestamp: hours(1), tenant_id: "ppl-corp", tool_id: "SAP.readInvoice", artifact_ref: "invoice-batch-112", reason: "Residency policy" },
  { timestamp: hours(2), tenant_id: "narragansett", tool_id: "PDF.extract", artifact_ref: "doc-2024-1024", reason: "PII detected in output" },
];

export const exportDeniedTrend = Array.from({ length: 7 }, (_, i) => ({
  day: `Day ${i + 1}`,
  count: 2 + Math.floor(Math.random() * 6),
}));

// ── 5) Memory ──
export const memoryLatency = [
  { region: "us-east-1", p50: 42, p95: 120, p99: 187, sparkline: [40, 45, 42, 38, 44, 41, 42] },
  { region: "us-west-2", p50: 48, p95: 135, p99: 210, sparkline: [50, 46, 52, 48, 45, 50, 48] },
  { region: "eu-west-1", p50: 65, p95: 190, p99: 310, sparkline: [60, 68, 72, 65, 70, 80, 65] },
  { region: "ap-southeast-1", p50: 55, p95: 160, p99: 245, sparkline: [52, 58, 55, 60, 54, 56, 55] },
];

export const memoryDenials = [
  { timestamp: mins(10), tenant_id: "ppl-electric", operation: "vector_search", reason: "Namespace access denied" },
  { timestamp: mins(25), tenant_id: "narragansett", operation: "retrieval", reason: "Index not available in region" },
  { timestamp: mins(50), tenant_id: "ri-energy", operation: "vector_search", reason: "Rate limit exceeded" },
  { timestamp: hours(1.5), tenant_id: "ppl-corp", operation: "retrieval", reason: "Namespace access denied" },
];

export const memoryDenyTrend = Array.from({ length: 7 }, (_, i) => ({
  day: `Day ${i + 1}`,
  denials: 1 + Math.floor(Math.random() * 5),
}));

export const versionSwitches = [
  { timestamp: mins(30), tenant_id: "ppl-electric", previous_version: "embed-v2.1", new_version: "embed-v2.2", component: "Embedding Model" },
  { timestamp: hours(2), tenant_id: "ri-energy", previous_version: "idx-v3.0", new_version: "idx-v3.1", component: "Vector Index" },
  { timestamp: hours(6), tenant_id: "ppl-corp", previous_version: "embed-v2.0", new_version: "embed-v2.2", component: "Embedding Model" },
  { timestamp: hours(12), tenant_id: "narragansett", previous_version: "idx-v2.8", new_version: "idx-v3.1", component: "Vector Index" },
];

// ── 6) Tenant Posture ──
export const tenantPostures = ctTenants.map((t, i) => ({
  tenant_id: t,
  region: ctRegions[i % 4],
  enabled_connectors: ["salesforce", "aws-s3", "sap-erp", ...(i % 2 === 0 ? ["slack", "docusign"] : ["servicenow"])],
  installed_assets: [
    { name: "Invoice Processor", version: "v3.2.1", status: "active" },
    { name: "KYC Verifier", version: "v1.5.3", status: "active" },
    { name: "Data Sync Agent", version: "v4.0.0", status: i === 3 ? "deprecated" : "active" },
    ...(i < 3 ? [{ name: "Outage Dispatcher", version: "v2.1.0", status: "active" }] : []),
  ],
  active_tools: [
    { tool_id: "SAP.readInvoice", version: "v2.1" },
    { tool_id: "Postgres.query", version: "v1.0" },
    { tool_id: "OpenAI.complete", version: "v1.3" },
    ...(i < 3 ? [{ tool_id: "SCADA.readTelemetry", version: "v3.0" }] : []),
  ],
  memory_settings: { model: "embed-v2.2", index_version: i < 2 ? "idx-v3.1" : "idx-v3.0" },
  hub_settings: { concurrency_limit: 20, concurrency_used: 3 + i * 2, budget_limit: 10000, budget_used: 3200 + i * 1400 },
  scheduled_workflows_paused: i === 4,
}));

// ── 7) Evidence Exports ──
export const evidenceExports = [
  { export_id: "exp-001", type: "Audit Timeline", format: "JSON", requested_at: mins(15), status: "completed", download_url: "#" },
  { export_id: "exp-002", type: "Residency Denials", format: "CSV", requested_at: mins(45), status: "completed", download_url: "#" },
  { export_id: "exp-003", type: "Access Control Changes", format: "JSON", requested_at: hours(2), status: "completed", download_url: "#" },
  { export_id: "exp-004", type: "What is Installed", format: "CSV", requested_at: hours(5), status: "failed", download_url: null },
  { export_id: "exp-005", type: "Audit Timeline", format: "JSON", requested_at: hours(12), status: "completed", download_url: "#" },
];

export const exportBundleTypes = [
  { type: "Audit Timeline", description: "Last 30 days: config changes, approvals, invocations" },
  { type: "Residency Denials", description: "All residency denial events with tenant and region context" },
  { type: "Access Control Changes", description: "Role assignments, permission changes, API key rotations" },
  { type: "What is Installed", description: "Tenant → assets, connectors, tools with version and status" },
];

// ── 10) Governance ──
export const governanceCoverage = [
  { control: "Budget limits configured", tenants_compliant: 5, tenants_total: 5 },
  { control: "Allowlists configured", tenants_compliant: 4, tenants_total: 5 },
  { control: "Concurrency limits set", tenants_compliant: 5, tenants_total: 5 },
  { control: "Residency policies enabled", tenants_compliant: 3, tenants_total: 5 },
  { control: "Human-in-the-Loop for high-risk", tenants_compliant: 4, tenants_total: 5 },
  { control: "Audit logging enabled", tenants_compliant: 5, tenants_total: 5 },
];

export const versionsInstalled = [
  { asset: "Invoice Processor", type: "asset", version: "v3.2.1", tenants_using: 5, supported: true, deprecation_date: null },
  { asset: "KYC Verifier", type: "asset", version: "v1.5.3", tenants_using: 5, supported: true, deprecation_date: null },
  { asset: "Data Sync Agent", type: "asset", version: "v4.0.0", tenants_using: 4, supported: true, deprecation_date: null },
  { asset: "Data Sync Agent", type: "asset", version: "v3.8.2", tenants_using: 1, supported: false, deprecation_date: "2025-03-01" },
  { asset: "Salesforce Connector", type: "connector", version: "v3.0", tenants_using: 5, supported: true, deprecation_date: null },
  { asset: "DocuSign Connector", type: "connector", version: "v2.1", tenants_using: 3, supported: true, deprecation_date: null },
  { asset: "DocuSign Connector", type: "connector", version: "v1.8", tenants_using: 1, supported: false, deprecation_date: "2025-06-30" },
  { asset: "OpenAI.complete", type: "tool", version: "v1.3", tenants_using: 5, supported: true, deprecation_date: null },
  { asset: "SAP.readInvoice", type: "tool", version: "v2.1", tenants_using: 5, supported: true, deprecation_date: null },
];

// ── 11) Cost / Usage ──
export const costUsage = ctTenants.map((t, i) => ({
  tenant_id: t,
  region: ctRegions[i % 4],
  run_count: 1800 + i * 620,
  connector_calls: 12000 + i * 3400,
  tool_calls: 8400 + i * 2200,
  budget_used: 3200 + i * 1400,
  budget_limit: 10000,
}));

// ── 9) Run Timeline ──
export const getRunTimeline = (runId) => {
  const run = ctRuns.find(r => r.run_id === runId);
  if (!run) return [];
  const base = new Date(run.started_at).getTime();
  return [
    { timestamp: new Date(base).toISOString(), source: "Hub", event_type: "hub.run.created", summary: "Run created and queued", trace_id: run.trace_id, run_id: run.run_id },
    { timestamp: new Date(base + 200).toISOString(), source: "Hub", event_type: "hub.run.started", step_id: "step-1", summary: "Run started — validate-input", trace_id: run.trace_id, run_id: run.run_id },
    { timestamp: new Date(base + 1200).toISOString(), source: "Tools", event_type: "tool.invoked", step_id: "step-1", invocation_id: "inv-001", summary: "SAP.readInvoice invoked", trace_id: run.trace_id, run_id: run.run_id },
    { timestamp: new Date(base + 3500).toISOString(), source: "Tools", event_type: "tool.completed", step_id: "step-1", invocation_id: "inv-001", summary: "SAP.readInvoice completed (2.3s)", trace_id: run.trace_id, run_id: run.run_id },
    { timestamp: new Date(base + 4000).toISOString(), source: "Hub", event_type: "hub.step.completed", step_id: "step-1", summary: "Step validate-input completed", trace_id: run.trace_id, run_id: run.run_id },
    { timestamp: new Date(base + 4200).toISOString(), source: "Connectors", event_type: "connector.invoked", step_id: "step-2", invocation_id: "inv-002", summary: "Salesforce.createLead invoked", trace_id: run.trace_id, run_id: run.run_id },
    { timestamp: new Date(base + 6800).toISOString(), source: "Connectors", event_type: run.status === "failed" ? "connector.failed" : "connector.completed", step_id: "step-2", invocation_id: "inv-002", summary: run.status === "failed" ? "Salesforce.createLead failed: 429 Too Many Requests" : "Salesforce.createLead completed", trace_id: run.trace_id, run_id: run.run_id },
    { timestamp: new Date(base + 7000).toISOString(), source: "Memory", event_type: "memory.search", step_id: "step-3", summary: "Vector search for context enrichment", trace_id: run.trace_id, run_id: run.run_id },
    { timestamp: new Date(base + 7500).toISOString(), source: "Memory", event_type: "memory.result", step_id: "step-3", summary: "Retrieved 12 context chunks (p99: 45ms)", trace_id: run.trace_id, run_id: run.run_id },
    { timestamp: new Date(base + 8000).toISOString(), source: "Hub", event_type: run.status === "failed" ? "hub.run.failed" : "hub.run.completed", summary: run.status === "failed" ? "Run failed — connector error" : "Run completed successfully", trace_id: run.trace_id, run_id: run.run_id },
  ];
};

// ── Run failure aggregations ──
export const failuresByRegion = ctRegions.map(r => {
  const regionRuns = ctRuns.filter(run => run.region === r);
  const failed = regionRuns.filter(run => run.status === "failed").length;
  const succeeded = regionRuns.filter(run => run.status === "succeeded").length;
  return { region: r, failures: failed, successes: succeeded, rate: regionRuns.length ? ((failed / regionRuns.length) * 100).toFixed(1) : "0" };
});

export const failuresByTenant = ctTenants.map(t => {
  const tenantRuns = ctRuns.filter(run => run.tenant_id === t);
  const failed = tenantRuns.filter(run => run.status === "failed").length;
  return { tenant: t, failures: failed, total: tenantRuns.length, rate: tenantRuns.length ? ((failed / tenantRuns.length) * 100).toFixed(1) : "0" };
});

export const failuresByWorkflow = wfIds.map(w => {
  const wfRuns = ctRuns.filter(run => run.workflow_id === w);
  const failed = wfRuns.filter(run => run.status === "failed").length;
  const lastFail = wfRuns.filter(run => run.status === "failed").sort((a, b) => (b.failed_at || "").localeCompare(a.failed_at || ""))[0];
  return { workflow_id: w, failures: failed, total: wfRuns.length, last_failure: lastFail?.failed_at || null };
});
