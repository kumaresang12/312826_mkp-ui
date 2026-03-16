export const mockContributions = [
  {
    id: 'contrib-001', agentName: 'Email Classifier Agent', version: '1.0.0', department: 'Marketing',
    owner: 'Sarah Chen', contributionType: 'manifest', status: 'approved',
    submittedAt: '2025-01-20T10:00:00Z', lastUpdated: '2025-01-21T14:30:00Z', durationInStatus: 0,
  },
  {
    id: 'contrib-002', agentName: 'Customer Sentiment Analyzer', version: '2.1.0', department: 'Marketing',
    owner: 'James Wilson', contributionType: 'deployed', status: 'validating',
    submittedAt: '2025-01-25T09:00:00Z', lastUpdated: '2025-01-25T11:00:00Z', durationInStatus: 4,
  },
  {
    id: 'contrib-003', agentName: 'Invoice Processing Bot', version: '1.5.2', department: 'Finance',
    owner: 'Michael Brown', contributionType: 'source', status: 'failed',
    submittedAt: '2025-01-22T08:00:00Z', lastUpdated: '2025-01-23T16:00:00Z', durationInStatus: 32,
    failure: {
      reason: 'security_vulnerability', severity: 'critical',
      description: 'SQL injection vulnerability detected in query builder module',
      timestamp: '2025-01-23T16:00:00Z',
      genAIFix: {
        summary: 'Replace raw SQL queries with parameterized queries to prevent SQL injection attacks.',
        whatIsWrong: 'The agent constructs SQL queries by concatenating user input directly into the query string in the queryBuilder.ts module.',
        whyItFailed: 'Security scans detected potential SQL injection vectors that violate enterprise security standards.',
        howToFix: 'Replace string concatenation with parameterized queries using the database driver\'s built-in escaping mechanisms.',
        codeSnippet: `// Before (vulnerable)\nconst query = \`SELECT * FROM invoices WHERE id = '\${userId}'\`;\n\n// After (secure)\nconst query = 'SELECT * FROM invoices WHERE id = $1';\nconst result = await db.query(query, [userId]);`,
        documentationLink: 'https://docs.enterprise.com/security/sql-injection-prevention',
      },
    },
  },
  {
    id: 'contrib-004', agentName: 'Report Generator', version: '3.0.0', department: 'Finance',
    owner: 'Lisa Park', contributionType: 'manifest', status: 'approved',
    submittedAt: '2025-01-18T14:00:00Z', lastUpdated: '2025-01-19T10:00:00Z', durationInStatus: 0,
  },
  {
    id: 'contrib-005', agentName: 'Compliance Checker', version: '1.2.0', department: 'Legal',
    owner: 'David Kim', contributionType: 'deployed', status: 'stuck',
    submittedAt: '2025-01-15T11:00:00Z', lastUpdated: '2025-01-20T09:00:00Z', durationInStatus: 120,
    failure: {
      reason: 'a2a_non_compliance', severity: 'warning',
      description: 'Agent-to-Agent protocol version mismatch detected',
      timestamp: '2025-01-20T09:00:00Z',
      genAIFix: {
        summary: 'Upgrade A2A protocol handler to version 2.0 for enterprise mesh compatibility.',
        whatIsWrong: 'The agent is using A2A protocol version 1.3, which is deprecated.',
        whyItFailed: 'Protocol version validation failed during the A2A compliance check.',
        howToFix: 'Update the A2A dependency in your manifest and implement the new message schema.',
        codeSnippet: `// Update manifest.json\n{\n  "protocols": {\n    "a2a": {\n      "version": "2.0.0",\n      "capabilities": ["invoke", "stream", "batch"]\n    }\n  }\n}`,
        documentationLink: 'https://docs.enterprise.com/a2a/migration-guide-v2',
      },
    },
  },
  {
    id: 'contrib-006', agentName: 'Contract Reviewer', version: '2.0.1', department: 'Legal',
    owner: 'Emily Johnson', contributionType: 'source', status: 'validating',
    submittedAt: '2025-01-26T08:30:00Z', lastUpdated: '2025-01-26T10:00:00Z', durationInStatus: 2,
  },
  {
    id: 'contrib-007', agentName: 'Log Analyzer', version: '1.1.0', department: 'Engineering',
    owner: 'Alex Thompson', contributionType: 'manifest', status: 'failed',
    submittedAt: '2025-01-24T13:00:00Z', lastUpdated: '2025-01-25T08:00:00Z', durationInStatus: 19,
    failure: {
      reason: 'mcp_non_compliance', severity: 'critical',
      description: 'Missing required MCP capability declarations',
      timestamp: '2025-01-25T08:00:00Z',
      genAIFix: {
        summary: 'Add complete MCP capability declarations including resource scopes and authentication requirements.',
        whatIsWrong: 'The agent manifest is missing required MCP capability declarations.',
        whyItFailed: 'MCP compliance validation requires all agents to declare their capabilities explicitly.',
        howToFix: 'Add the complete MCP capability block to your manifest.',
        codeSnippet: `// Add to manifest.json\n{\n  "mcp": {\n    "version": "1.0.0",\n    "capabilities": {\n      "resources": { "read": ["logs/*"], "write": [] },\n      "tools": [{ "name": "analyze_logs", "inputSchema": { "type": "object" } }]\n    }\n  }\n}`,
        documentationLink: 'https://docs.enterprise.com/mcp/capabilities',
      },
    },
  },
  {
    id: 'contrib-008', agentName: 'CI/CD Pipeline Agent', version: '4.2.0', department: 'Engineering',
    owner: 'Chris Martinez', contributionType: 'deployed', status: 'approved',
    submittedAt: '2025-01-19T09:00:00Z', lastUpdated: '2025-01-20T11:00:00Z', durationInStatus: 0,
  },
  {
    id: 'contrib-009', agentName: 'Performance Monitor', version: '1.0.0', department: 'Engineering',
    owner: 'Rachel Green', contributionType: 'source', status: 'stuck',
    submittedAt: '2025-01-10T10:00:00Z', lastUpdated: '2025-01-18T14:00:00Z', durationInStatus: 196,
    failure: {
      reason: 'build_failure', severity: 'critical',
      description: 'Build process failed due to unresolved dependencies',
      timestamp: '2025-01-18T14:00:00Z',
      genAIFix: {
        summary: 'Resolve missing npm dependencies and update package.json with correct version constraints.',
        whatIsWrong: 'The build process cannot resolve several npm packages.',
        whyItFailed: 'The CI/CD pipeline failed during the dependency installation phase.',
        howToFix: 'Update your package.json with the correct package versions.',
        codeSnippet: `// Update package.json\n{\n  "dependencies": {\n    "@enterprise/metrics-sdk": "^3.1.2",\n    "@enterprise/logger": "^2.6.0"\n  }\n}`,
        documentationLink: 'https://docs.enterprise.com/npm/registry-setup',
      },
    },
  },
  {
    id: 'contrib-010', agentName: 'Ticket Triage Bot', version: '2.3.0', department: 'IT',
    owner: 'Kevin Lee', contributionType: 'manifest', status: 'approved',
    submittedAt: '2025-01-23T15:00:00Z', lastUpdated: '2025-01-24T09:00:00Z', durationInStatus: 0,
  },
  {
    id: 'contrib-011', agentName: 'Password Reset Assistant', version: '1.0.0', department: 'IT',
    owner: 'Nancy White', contributionType: 'deployed', status: 'failed',
    submittedAt: '2025-01-21T11:00:00Z', lastUpdated: '2025-01-22T16:00:00Z', durationInStatus: 29,
    failure: {
      reason: 'responsible_ai_violation', severity: 'critical',
      description: 'Missing user consent mechanisms for PII handling',
      timestamp: '2025-01-22T16:00:00Z',
      genAIFix: {
        summary: 'Implement explicit user consent collection before processing PII.',
        whatIsWrong: 'The agent processes user email addresses and phone numbers without explicit consent.',
        whyItFailed: 'Responsible AI compliance check failed due to missing consent mechanisms.',
        howToFix: 'Add a consent collection step before processing PII.',
        codeSnippet: `async function handlePasswordReset(userId: string) {\n  const consent = await consentService.checkConsent(userId, 'pii_processing');\n  if (!consent.granted) {\n    return { requiresConsent: true, consentUrl: \`/consent?scope=pii_processing\` };\n  }\n  return processPasswordReset(userId);\n}`,
      },
    },
  },
  {
    id: 'contrib-012', agentName: 'Asset Inventory Agent', version: '1.4.0', department: 'IT',
    owner: 'Tom Harris', contributionType: 'source', status: 'submitted',
    submittedAt: '2025-01-27T08:00:00Z', lastUpdated: '2025-01-27T08:00:00Z', durationInStatus: 1,
  },
];

export const mockDepartmentSummaries = [
  { department: 'Engineering', total: 3, approved: 1, inReview: 0, failed: 1, stuck: 1, trend: 'down', trendPercentage: 15 },
  { department: 'Marketing', total: 2, approved: 1, inReview: 1, failed: 0, stuck: 0, trend: 'up', trendPercentage: 25 },
  { department: 'Finance', total: 2, approved: 1, inReview: 0, failed: 1, stuck: 0, trend: 'stable', trendPercentage: 0 },
  { department: 'Legal', total: 2, approved: 0, inReview: 1, failed: 0, stuck: 1, trend: 'down', trendPercentage: 10 },
  { department: 'IT', total: 3, approved: 1, inReview: 1, failed: 1, stuck: 0, trend: 'up', trendPercentage: 33 },
  { department: 'HR', total: 2, approved: 1, inReview: 1, failed: 0, stuck: 0, trend: 'up', trendPercentage: 50 },
  { department: 'Sales', total: 1, approved: 1, inReview: 0, failed: 0, stuck: 0, trend: 'stable', trendPercentage: 0 },
  { department: 'Operations', total: 1, approved: 0, inReview: 1, failed: 0, stuck: 0, trend: 'up', trendPercentage: 100 },
];

export const departments = ['Engineering', 'Marketing', 'Finance', 'Legal', 'IT', 'HR', 'Sales', 'Operations'];
export const domains = ['Insurance', 'Banking', 'Healthcare', 'Technology', 'Retail', 'Manufacturing'];

export const getFailureReasonLabel = (reason) => {
  const labels = {
    a2a_non_compliance: 'A2A Non-Compliance',
    mcp_non_compliance: 'MCP Non-Compliance',
    security_vulnerability: 'Security Vulnerability',
    responsible_ai_violation: 'Responsible AI Violation',
    manifest_validation_error: 'Manifest Validation Error',
    build_failure: 'Build Failure',
    deployment_failure: 'Deployment Failure',
  };
  return labels[reason];
};

export const getContributionTypeLabel = (type) => {
  const labels = { manifest: 'Manifest', deployed: 'Deployed', source: 'Source-based', source_code: 'Source-based', packaged_agent: 'Packaged Agent' };
  return labels[type];
};

export const getStatusLabel = (status) => {
  const labels = {
    submitted: 'Submitted',
    validating: 'Validating',
    in_review: 'In Review',
    validated: 'Validated',
    approved: 'Approved',
    failed: 'Failed',
    not_started: 'Not Started',
    in_progress: 'In Progress',
    stuck: 'Stuck',
  };
  return labels[status];
};
