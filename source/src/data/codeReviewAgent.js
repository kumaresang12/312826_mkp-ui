export const codeReviewAgent=
{
  "assetType": "Agent",
  "contributionType": "Deployed",
  "stepName": "Code Review Agent",
  "description": "Code Review Agent is an agent designed for engineering teams responsible for reviewing pull requests, improving code quality, and accelerating software delivery across development environments. The agent standardizes review workflows by applying reusable analysis patterns for code changes, syntax checks, functional logic validation, ALM reference detection, and structured feedback generation, enabling teams to complete reviews with greater consistency and reduced manual effort. By combining automated inspection with contextual PR analysis, it helps teams move faster from submitted code to merge-ready changes.\n\nIntegrated with common source code management platforms, the agent automates key review and validation activities by checking code diffs, pull request comments, linked work items, basic compliance signals, and review context before approval decisions are made. It supports both guided usage during active review cycles and asynchronous execution through repeatable checks and recommended remediation actions. All comments and recommendations are trace-logged to support governance, audit readiness, and continuous improvement across code review and pull request quality workflows.",
  "version": "1.1.0",
  "publisher": "AI Platform Team Moulya Rangaswamy Gowda",
  "license": "Proprietary",
  "lastUpdated": "2026-03-11",
  "domain": [
    "GenWizard"
  ],
  "department": "GenWizard",
  "capabilities": [
    "Security",
    "Accenture Verified",
    "Audit Enabled"
  ],
  "integration": [
    "GitHub",
    "GitLab",
    "Azure DevOps"
  ],
  "category": [
    {
      "name": "Accenture Tools",
      "values": [
        "GenWizard"
      ]
    }
  ],
  "usecases": [
    {
      "title": "Pull Request Review Automation",
      "description": "Analyzes pull requests, reviews code changes, and generates structured feedback to improve review quality and speed."
    },
    {
      "title": "Syntax and Logic Validation",
      "description": "Detects syntax issues, risky logic patterns, and potential functional concerns before code is approved."
    },
    {
      "title": "ALM Reference Detection",
      "description": "Identifies linked work items, ticket references, and review context from PR comments and metadata."
    },
    {
      "title": "Automated Reviewer Collaboration",
      "description": "Posts review comments directly on pull requests to improve collaboration and reduce manual follow-up effort."
    }
  ],
  "roiAndValue": {
    "businessOutcomes": {
      "expectedBusinessOutcome": "Faster code reviews",
      "problemBeingSolved": "Slow review turnaround"
    },
    "currentBaseline": {
      "monthlyManualCost": "$12,800",
      "monthlyManualHours": "540 hours"
    },
    "pricing": {
      "pricingModel": "Usage-based",
      "basePrice": "$0",
      "pricePerRun": "$0.08",
      "timeSavedPerRun": "8 minutes",
      "estimatedRunsPerMonth": "4000",
      "estimatedMonthlyPrice": "$320",
      "benefits": {
        "label": "Enterprise Tier",
        "value": [
          "Unlimited users",
          "24/7 support"
        ]
      },
      "costBreakdown": {
        "compute": "36%",
        "apiCalls": "30%",
        "storage": "14%",
        "support": "20%"
      }
    },
    "roi": {
      "roiImpactSummary": "Based on 4,000 runs to date, Code Review Agent has delivered measurable value by reducing manual pull request review effort, improving comment consistency, and accelerating feedback cycles across engineering teams. By standardizing review practices and automating first-pass code analysis, the agent helps teams identify issues earlier with less friction and less rework. The automation of pull request review workflows contributes to stronger quality governance, improved developer productivity, and better release confidence across software delivery programs.",
      "monthlyCostSaved": "$12,800",
      "hoursSavedPerMonth": "540 hours",
      "calculatedRoi": "Strong ROI",
      "errorReduction": "79%",
      "paybackPeriod": "2 months",
      "adoptionRate": "58%",
      "satisfaction": "4.8/5.0"
    }
  },
  "validations": {
    "audience": [
      "Internal"
    ],
    "complianceChecks": [
      {
        "name": "A2A Compliance Agent",
        "status": "passed",
        "version": "v2.1",
        "last_audit": "2026-02-25"
      }
    ]
  },
  "catalogPolicies": {
    "media": {
      "coverImage": "s3://dummy-marketplace-assets/code-review-agent/media/cover-image.png",
      "galleryImages": [
        "s3://dummy-marketplace-assets/code-review-agent/media/gallery-01.png"
      ],
      "demoVideo": "s3://dummy-marketplace-assets/code-review-agent/media/demo-video.mp4",
      "architecturalDiagram": "s3://dummy-marketplace-assets/code-review-agent/media/architecture-diagram.png"
    },
    "documentation": {
      "wiki": "s3://dummy-marketplace-assets/code-review-agent/documentation/wiki-reference.txt",
      "userGuide": "s3://dummy-marketplace-assets/code-review-agent/documentation/user-guide.pdf",
      "apiDocumentation": "s3://dummy-marketplace-assets/code-review-agent/documentation/api-documentation.pdf"
    },
    "metricsandAnalytics": {
      "roiMetrics": "s3://dummy-marketplace-assets/code-review-agent/metrics/roi-metrics.json",
      "usageMetrics": "s3://dummy-marketplace-assets/code-review-agent/metrics/usage-metrics.json",
      "slaDefinitions": "s3://dummy-marketplace-assets/code-review-agent/documentation/sla-definitions.pdf",
      "costModel": "s3://dummy-marketplace-assets/code-review-agent/documentation/cost-model.xlsx"
    },
    "metaData": {
      "tagsAndkeywords": "code review, automation, PR",
      "ownerContact": "ai-platform-team@companydomain.com",
      "supportChannel": "s3://dummy-marketplace-assets/code-review-agent/support/support-channel.txt"
    }
  },
  "performance_stats": [
    {
      "label": "Accuracy",
      "value": "97.4%"
    },
    {
      "label": "Speed",
      "value": "1.8s"
    },
    {
      "label": "Reliability",
      "value": "98.1%"
    }
  ],
  "usage": {
    "rating": "4.8/5.0",
    "total_runs": "4000"
  },
  "source": {
    "repoUrl": "https://gitlab.companydomain.com/contribution/code-review-agent",
    "branch": "release/v1.1.0",
    "commit": "NA",
    "artifactPath": "NA"
  },
  "dependencies": {
    "agents": [],
    "tools": [],
    "packages": {
      "python": []
    }
  },
  "runtime": {
    "runtime_name": "Python",
    "language": "Python",
    "python_version": "3.10",
    "main_module": "app.main",
    "port": 8080,
    "image": {
      "ref": "registry.companydomain.com/code-review-agent:1.1.0",
      "resources": {
        "cpu": "500m",
        "memory": "512Mi"
      },
      "timeouts": {
        "invoke_seconds": "30"
      },
      "concurrency": {
        "max_in_flight": "100"
      }
    },
    "runtime_platforms": {
      "supported": [
        "AWS Bedrock"
      ],
      "selected": "AWS Bedrock"
    }
  },
  "input_output": {
    "input": {
      "methods": [
        "GET",
        "POST"
      ],
      "content_type": "application/json",
      "input_prompt": {
        "chat_test": {
          "endpoint": "/protected/agent/code_review_agent",
          "method": "POST",
          "request_body": {
            "message": "Review this pull request and provide structured feedback"
          }
        }
      },
      "input_parameters": {
        "required": [
          {
            "name": "message",
            "type": "String",
            "description": "Code review request"
          }
        ],
        "optional": [
          {
            "name": "user_id",
            "type": "string",
            "description": "User ID",
            "pattern": "^[a-zA-Z0-9-_]{1,128}$",
            "default": "NA",
            "schema": "string",
            "min": "1",
            "max": "128"
          }
        ]
      }
    },
    "output": {
      "output_schema": {
        "type": "object",
        "properties": {
          "response": {
            "type": "string",
            "description": "Agent response containing code review findings, pull request feedback, or remediation guidance."
          },
          "metadata": {
            "type": "object",
            "description": "Additional metadata about the response, such as execution details, confidence scores, or trace information."
          }
        },
        "required": [
          "response"
        ]
      }
    }
  },
  "packaging": {
    "entrypoint": {
      "type": "NA",
      "route": "NA",
      "health_route": "NA"
    },
    "configuration": {
      "parameters": []
    },
    "secrets": {
      "required": []
    }
  },
  "deployment": {
    "service_endpoint": {
      "base_url": "https://kubernetescartridgefactory.gvsmb.com/code-review/mcp",
      "protocol": "https",
      "port": "443",
      "timeout": {
        "connect_seconds": "10",
        "read_seconds": "60"
      },
      "retry_policy": {
        "max_attempts": "3",
        "backoff_multiplier": "2",
        "initial_delay_seconds": "1"
      }
    },
    "invocation_endpoint": {
      "type": "http",
      "route": "/code-review/mcp"
    },
    "rate_limit": {
      "requests_per_minute": "120",
      "requests_per_hour": "5000",
      "requests_per_day": "50000",
      "burst_limit": "20",
      "throttle_on_exceed": "true"
    },
    "error_handling": {
      "retryable_status_codes": [
        429,
        500,
        503
      ],
      "non_retryable_status_codes": [
        400,
        401,
        403,
        404
      ],
      "error_mapping": {
        "400": "Bad request handling.",
        "401": "Unauthorized handling.",
        "403": "Forbidden handling.",
        "404": "Not found handling.",
        "429": "Rate limit handling.",
        "500": "Server error handling.",
        "503": "Unavailable handling."
      }
    },
    "health": {
      "readiness": {
        "path": "/health/ready",
        "method": "GET",
        "initial_delay_seconds": "10",
        "timeout_seconds": "5",
        "expected_status_code": "200"
      },
      "liveness": {
        "path": "/health/live",
        "method": "GET",
        "period_seconds": "30",
        "timeout_seconds": "5",
        "failure_threshold": "3"
      }
    },
    "hasUI": {
      "enabled": false,
      "config": {
        "authentication": {
          "type": "oauth2",
          "required": true,
          "headerName": "Authorization",
          "prefix": "Bearer",
          "tokenEndpoint": "https://kubernetescartridgefactory.gvsmb.com/auth/token",
          "alternativeSchemes": [
            {
              "type": "api-key",
              "location": "header",
              "headerName": "X-API-Key"
            },
            {
              "type": "oauth2",
              "location": "header",
              "headerName": "Authorization",
              "tokenEndpoint": "https://kubernetescartridgefactory.gvsmb.com/auth/token",
              "grantType": "client_credentials",
              "scope": "agent:read agent:write"
            }
          ]
        }
      }
    }
  },
  "environment": {
    "provider": "AWS Bedrock",
    "endpoint": "https://bedrock-runtime.amazonaws.com",
    "api_key": "Environment variable: BEDROCK_API_KEY",
    "model_deployment": "claude-sonnet",
    "api_version": "2023-05-31",
    "configuration": {
      "temperature": "0.2",
      "max_tokens": "800"
    }
  },
  "permissions": {
    "network": {
      "default_deny": true,
      "allow": [
        "https://kubernetescartridgefactory.gvsmb.com",
        "https://bedrock-runtime.amazonaws.com"
      ]
    },
    "data": {
      "classification": [
        "Internal",
        "Confidential"
      ],
      "retention_days": "30",
      "log_redaction": [
        "user_id",
        "access_token"
      ],
      "encryption": {
        "in_transit": "true",
        "at_rest": "true"
      }
    }
  },
  "observability": {
    "logging": {
      "level": "INFO",
      "framework": "Python logging"
    },
    "metrics": {
      "enabled": true
    },
    "tracing": {
      "enabled": true
    }
  },
  "monitoring": {
    "metrics_endpoint": "https://kubernetescartridgefactory.gvsmb.com/code-review/metrics",
    "logs_endpoint": "https://kubernetescartridgefactory.gvsmb.com/code-review/logs",
    "tracing_enabled": true,
    "alerting": {
      "enabled": true,
      "thresholds": {
        "error_rate": "5%",
        "response_time": "2s",
        "availability": "99.9%"
      }
    }
  }
}