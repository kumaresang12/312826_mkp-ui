export const departments = ['Engineering', 'Marketing', 'Finance', 'Legal', 'IT', 'HR', 'Sales', 'Operations'];
export const domains = ['Insurance', 'Banking', 'Healthcare', 'Technology', 'Retail', 'Manufacturing'];

export const getFailureReasonLabel = (reason, tr) => {
  if (!tr) {
    // Fallback for when tr is not provided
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
  }
  return tr(`ppl.registerActivate.dashboard.failureTypes.${reason}`);
};

export const getContributionTypeLabel = (type, tr) => {
  if (!tr) {
    // Fallback for when tr is not provided
    const labels = { manifest: 'Manifest', deployed: 'Deployed', source: 'Source-based', source_code: 'Source-based', packaged_agent: 'Packaged Agent', agent: 'Agent', mcp: 'MCP' };
    return labels[type];
  }
  return tr(`ppl.registerActivate.dashboard.contributionTypes.${type}`);
};

export const getStatusLabel = (status, tr) => {
  if (!tr) {
    // Fallback for when tr is not provided
    const labels = {
      submitted: 'Submitted',
      validating: 'Validating',
      in_review: 'In Review',
      validated: 'Validated',
      packaged: 'Packaged',
      approved: 'Approved',
      failed: 'Failed',
      rejected: 'Rejected',
      needs_changes: 'Needs Changes',
      draft: 'Draft',
      not_started: 'Not Started',
      in_progress: 'In Progress',
      stuck: 'Stuck',
    };
    return labels[status];
  }
  return tr(`ppl.registerActivate.dashboard.status.${status}`);
};
