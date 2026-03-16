/**
 * @typedef {'manifest' | 'deployed' | 'source'} ContributionMode
 * @typedef {'agents' | 'mcp' | 'products' | 'skills' | 'methods'} AssetType
 * @typedef {'internal' | 'consumer'} AudienceType
 *
 * @typedef {Object} ValidationResult
 * @property {string} field
 * @property {'passed' | 'failed' | 'warning'} status
 * @property {string} message
 *
 * @typedef {'submitted' | 'validating' | 'approved' | 'failed' | 'stuck'} ContributionStatus
 * @typedef {'manifest' | 'deployed' | 'source'} ContributionType
 * @typedef {'a2a_non_compliance' | 'mcp_non_compliance' | 'security_vulnerability' | 'responsible_ai_violation' | 'manifest_validation_error' | 'build_failure' | 'deployment_failure'} FailureReason
 * @typedef {'critical' | 'warning'} SeverityLevel
 *
 * @typedef {Object} GenAIFixRecommendation
 * @property {string} summary
 * @property {string} whatIsWrong
 * @property {string} whyItFailed
 * @property {string} howToFix
 * @property {string=} codeSnippet
 * @property {string=} documentationLink
 *
 * @typedef {Object} ContributionFailure
 * @property {FailureReason} reason
 * @property {SeverityLevel} severity
 * @property {string} description
 * @property {string} timestamp
 * @property {GenAIFixRecommendation} genAIFix
 *
 * @typedef {Object} Contribution
 * @property {string} id
 * @property {string} agentName
 * @property {string} version
 * @property {string} department
 * @property {string} owner
 * @property {ContributionType} contributionType
 * @property {ContributionStatus} status
 * @property {string} submittedAt
 * @property {string} lastUpdated
 * @property {number} durationInStatus
 * @property {ContributionFailure=} failure
 *
 * @typedef {Object} DepartmentSummary
 * @property {string} department
 * @property {number} total
 * @property {number} approved
 * @property {number} inReview
 * @property {number} failed
 * @property {number} stuck
 * @property {'up' | 'down' | 'stable'} trend
 * @property {number} trendPercentage
 *
 * @typedef {'not_started' | 'pending' | 'passed' | 'failed'} ComplianceCheckStatus
 *
 * @typedef {Object} ComplianceCheck
 * @property {string} id
 * @property {string} name
 * @property {string} description
 * @property {boolean} mandatory
 * @property {AudienceType[]} appliesTo
 * @property {ComplianceCheckStatus} status
 * @property {'blocker' | 'warning' | 'advisory'} severity
 * @property {string} category
 * @property {string=} fixSuggestion
 * @property {string=} docsUrl
 * @property {string=} failureReason
 */
export {};
