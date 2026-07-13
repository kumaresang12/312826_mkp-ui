// Integration Hub Mock Data — structured for easy swap to real APIs

// -- Tenants & Regions --
export const tenants = ["acme-corp", "globex-inc", "initech", "umbrella-co", "wayne-ent"];
export const regions = ["us-east-1", "us-west-2", "eu-west-1", "ap-southeast-1"];

// -- Helpers --
const uuid = (i) => `a1b2c3d4-e5f6-7890-abcd-${String(i).padStart(12, "0")}`;
const hours = (h) => new Date(Date.now() - h * 3600000).toISOString();
const mins = (m) => new Date(Date.now() - m * 60000).toISOString();

// -- Runs --
export const runs = Array.from({ length: 80 }, (_, i) => {
  const s = i < 5 ? "queued" : i < 12 ? "running" : i < 55 ? "succeeded" : i < 68 ? "failed" : i < 74 ? "cancelled" : "timed_out";
  const dur = s === "succeeded" ? 1200 + Math.random() * 28000 : s === "failed" ? 800 + Math.random() * 15000 : null;
  return {
    run_id: uuid(i + 1),
    workflow_id: `wf-${["invoice-process", "order-fulfill", "kyc-verify", "data-sync", "report-gen"][i % 5]}`,
    status: s,
    tenant_id: tenants[i % 5],
    region: regions[i % 4],
    created_at: mins(i * 7 + 3),
    started_at: s === "queued" ? null : mins(i * 7 + 2),
    completed_at: ["succeeded", "failed", "cancelled", "timed_out"].includes(s) ? mins(i * 7) : null,
    duration_ms: dur ? Math.round(dur) : null,
  };
});

// -- Steps --
const stepTypes = ["tool.call", "connector.call", "transform", "policy.check", "human.approval"];
export const steps = runs.flatMap((r, ri) =>
  Array.from({ length: 3 + (ri % 4) }, (_, si) => {
    const st = si === 0 && r.status === "failed" ? "failed" : si === 1 && ri % 7 === 0 ? "retrying" : "completed";
    return {
      step_id: `${r.run_id}-s${si}`,
      run_id: r.run_id,
      step_type: stepTypes[si % 5],
      name: [`validate-input`, `fetch-data`, `apply-transform`, `check-policy`, `await-approval`][si % 5],
      status: st,
      started_at: r.started_at || r.created_at,
      completed_at: st === "completed" ? mins(ri * 7 + 1) : null,
      duration_ms: st === "completed" ? 200 + Math.round(Math.random() * 5000) : null,
      policy_denied: si % 5 === 3 && ri % 11 === 0,
      budget_exceeded: ri % 17 === 0,
      error: st === "failed" ? "Connection timeout after 30s" : undefined,
    };
  })
);

// -- Events --
export const events = runs.slice(0, 30).flatMap((r, i) => [
  { event_type: "hub.run.created", timestamp: r.created_at, trace_id: `tr-${i}`, run_id: r.run_id },
  { event_type: r.status === "failed" ? "hub.run.failed" : "hub.run.completed", timestamp: r.completed_at || mins(i), trace_id: `tr-${i}`, run_id: r.run_id },
  ...(i % 5 === 0 ? [{ event_type: "hub.policy.denied", timestamp: mins(i * 3), trace_id: `tr-${i}`, run_id: r.run_id, step_id: `${r.run_id}-s3`, details: "Budget limit exceeded" }] : []),
]);

// -- Workflows --
export const workflows = [
  { workflow_id: "wf-invoice-process", latest_version: "v3.2.1", last_run: mins(12), run_count: 1842, success_count: 1790, fail_count: 52 },
  { workflow_id: "wf-order-fulfill", latest_version: "v2.8.0", last_run: mins(5), run_count: 3210, success_count: 3140, fail_count: 70 },
  { workflow_id: "wf-kyc-verify", latest_version: "v1.5.3", last_run: mins(22), run_count: 967, success_count: 920, fail_count: 47 },
  { workflow_id: "wf-data-sync", latest_version: "v4.0.0", last_run: mins(2), run_count: 5430, success_count: 5380, fail_count: 50 },
  { workflow_id: "wf-report-gen", latest_version: "v1.1.0", last_run: mins(45), run_count: 412, success_count: 400, fail_count: 12 },
  { workflow_id: "wf-etl-pipeline", latest_version: "v2.3.1", last_run: mins(8), run_count: 2100, success_count: 2050, fail_count: 50 },
  { workflow_id: "wf-alert-routing", latest_version: "v1.0.4", last_run: mins(18), run_count: 780, success_count: 765, fail_count: 15 },
  { workflow_id: "wf-compliance-scan", latest_version: "v3.0.0", last_run: mins(30), run_count: 1320, success_count: 1290, fail_count: 30 },
];

// -- Tenants --
export const hubTenants = tenants.map((t, i) => ({
  tenant_id: t,
  region: regions[i % 4],
  run_count: 800 + i * 320,
  concurrency_used: 3 + i * 2,
  concurrency_limit: 20,
  budget_used: 4200 + i * 1100,
  budget_limit: 10000,
  allowlist_summary: `${5 + i} tools, ${3 + i} connectors`,
}));

// -- Integrations --
export const integrations = [
  { name: "SAP.readInvoice", type: "tool", version: "v2.1", invocations: 12400, success_pct: 99.2, errors: 99 },
  { name: "Salesforce.createLead", type: "connector", version: "v3.0", invocations: 8700, success_pct: 97.8, errors: 191, throttle_429: 34, server_5xx: 12 },
  { name: "Stripe.charge", type: "connector", version: "v4.2", invocations: 6200, success_pct: 99.5, errors: 31, throttle_429: 8, server_5xx: 2 },
  { name: "OpenAI.complete", type: "tool", version: "v1.3", invocations: 15600, success_pct: 98.1, errors: 296 },
  { name: "AWS.S3.putObject", type: "connector", version: "v2.0", invocations: 9800, success_pct: 99.9, errors: 10, throttle_429: 0, server_5xx: 1 },
  { name: "Postgres.query", type: "tool", version: "v1.0", invocations: 21000, success_pct: 99.7, errors: 63 },
  { name: "Slack.postMessage", type: "connector", version: "v1.4", invocations: 4300, success_pct: 98.6, errors: 60, throttle_429: 22, server_5xx: 0 },
  { name: "DocuSign.sendEnvelope", type: "connector", version: "v2.1", invocations: 1800, success_pct: 97.2, errors: 50, throttle_429: 15, server_5xx: 5 },
];

// -- Alerts --
export const alerts = [
  { id: "alt-1", title: "High failure rate on wf-kyc-verify", severity: "critical", triggered_at: mins(8), status: "firing", type: "high failure rate", runbook_url: "#" },
  { id: "alt-2", title: "Queue backlog > 500 in us-east-1", severity: "warning", triggered_at: mins(22), status: "firing", type: "queue backlog", runbook_url: "#" },
  { id: "alt-3", title: "Connector throttle: Salesforce 429s spike", severity: "warning", triggered_at: mins(45), status: "acknowledged", type: "connector throttle" },
  { id: "alt-4", title: "Worker pool eu-west-1 at 95% utilization", severity: "warning", triggered_at: hours(2), status: "resolved", type: "worker down" },
  { id: "alt-5", title: "Residency violation detected for umbrella-co", severity: "critical", triggered_at: mins(15), status: "firing", type: "residency" },
];

// -- SLOs --
export const slos = [
  { name: "Run Success Rate", target: "≥ 99%", current: 97.1, unit: "%", status: "warn" },
  { name: "P99 Run Latency", target: "< 30s", current: 24.3, unit: "s", status: "ok" },
  { name: "Queue Drain Time", target: "< 5 min", current: 3.2, unit: "min", status: "ok" },
  { name: "Worker Availability", target: "≥ 99.9%", current: 99.95, unit: "%", status: "ok" },
];

// -- Policy Denials --
export const policyDenials = [
  { timestamp: mins(5), tenant_id: "umbrella-co", workflow_id: "wf-data-sync", step: "connector.call", reason: "Region residency violation" },
  { timestamp: mins(18), tenant_id: "initech", workflow_id: "wf-invoice-process", step: "tool.call", reason: "Budget limit exceeded" },
  { timestamp: mins(34), tenant_id: "acme-corp", workflow_id: "wf-kyc-verify", step: "policy.check", reason: "Tool not in allowlist" },
  { timestamp: mins(55), tenant_id: "globex-inc", workflow_id: "wf-order-fulfill", step: "connector.call", reason: "Rate limit policy" },
  { timestamp: hours(1.5), tenant_id: "wayne-ent", workflow_id: "wf-report-gen", step: "policy.check", reason: "Budget limit exceeded" },
  { timestamp: hours(3), tenant_id: "umbrella-co", workflow_id: "wf-etl-pipeline", step: "tool.call", reason: "Concurrency limit reached" },
];

// -- Queues --
export const queues = [
  { queue: "default", region: "us-east-1", depth: 142, sparkline: [80, 95, 110, 130, 142, 138, 142] },
  { queue: "default", region: "us-west-2", depth: 67, sparkline: [40, 55, 60, 58, 65, 63, 67] },
  { queue: "priority", region: "us-east-1", depth: 12, sparkline: [5, 8, 10, 14, 11, 9, 12] },
  { queue: "default", region: "eu-west-1", depth: 89, sparkline: [50, 60, 72, 80, 85, 91, 89] },
  { queue: "default", region: "ap-southeast-1", depth: 34, sparkline: [20, 22, 28, 30, 32, 35, 34] },
];

// -- Worker Pools --
export const workerPools = [
  { name: "Tool Workers (us-east-1)", healthy: 18, busy: 14, total: 20 },
  { name: "Connector Workers (us-east-1)", healthy: 12, busy: 10, total: 12 },
  { name: "Tool Workers (eu-west-1)", healthy: 10, busy: 7, total: 10 },
  { name: "Connector Workers (eu-west-1)", healthy: 8, busy: 6, total: 8 },
  { name: "Tool Workers (us-west-2)", healthy: 6, busy: 3, total: 6 },
  { name: "Connector Workers (ap-southeast-1)", healthy: 4, busy: 2, total: 4 },
];

// -- Time series for charts --
export const runVolume24h = Array.from({ length: 24 }, (_, i) => ({
  hour: `${23 - i}h ago`,
  succeeded: 30 + Math.floor(Math.random() * 20),
  failed: 2 + Math.floor(Math.random() * 6),
  cancelled: Math.floor(Math.random() * 3),
})).reverse();

export const policyDenialTrend = Array.from({ length: 7 }, (_, i) => ({
  day: `Day ${i + 1}`,
  denials: 3 + Math.floor(Math.random() * 8),
  budget_exceeded: 1 + Math.floor(Math.random() * 4),
}));

export const retryTrend = Array.from({ length: 24 }, (_, i) => ({
  hour: `${23 - i}h`,
  retries: Math.floor(Math.random() * 12),
})).reverse();

// -- AFAL stats --
export const afalStats = {
  requests: 2340,
  success: 2280,
  validation_errors: 60,
  last_errors: [
    { timestamp: mins(12), error: "Invalid step reference: step_7 not found in DAG" },
    { timestamp: mins(35), error: "Circular dependency detected between transform_a and transform_b" },
    { timestamp: hours(1), error: "Unknown tool type: custom.legacy_v1" },
  ],
};

// -- Top failing steps --
export const topFailingSteps = [
  { name: "fetch-data", type: "connector.call", failure_count: 47, last_failure: mins(8) },
  { name: "check-policy", type: "policy.check", failure_count: 32, last_failure: mins(15) },
  { name: "validate-input", type: "tool.call", failure_count: 28, last_failure: mins(22) },
  { name: "apply-transform", type: "transform", failure_count: 19, last_failure: mins(40) },
  { name: "await-approval", type: "human.approval", failure_count: 11, last_failure: hours(1.2) },
];

// -- Step outcomes by type --
export const stepOutcomesByType = stepTypes.map(t => ({
  type: t,
  completed: 200 + Math.floor(Math.random() * 300),
  failed: 5 + Math.floor(Math.random() * 30),
  retrying: Math.floor(Math.random() * 10),
  timed_out: Math.floor(Math.random() * 5),
}));
