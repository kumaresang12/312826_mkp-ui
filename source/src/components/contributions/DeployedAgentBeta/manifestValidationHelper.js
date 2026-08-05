import React from "react";
const DEPLOYED_AGENT_BETA_SCHEMA = {
  agentName: "",
  description: "",
  license: "",
  capabilities: [""],
  integration: [""],
  usecases: [
    {
      title: "",
      description: "",
    },
  ],
  input_output: {
    input: {
      methods: [""],
      content_type: "",
      sample_request: {
        method: "",
        request_body: {
          message: "",
        },
      },
      input_parameters: {
        required: [
          {
            name: "",
            type: "",
            description: "",
          },
        ],
        optional: [
          {
            name: "",
            type: "",
            description: "",
            pattern: "",
            default: "",
            schema: "",
            min: "",
            max: "",
          },
        ],
      },
    },
    output: {
      output_schema: {
        properties: {
          response: {
            type: "",
            description: "",
          },
          metadata: {
            type: "",
            description: "",
          },
        },
        required: [""],
      },
    },
  },
  deployment: {
    url: "",
    communication_protocol: "", 
    a2a_version: "", 
    a2a_agent_card_url: "", 
    method: "",
    hasUI: {
      enabled: "",
      config: {
        authentication: {
          type: "",
          prefix: "",
        },
      },
    },
  },
};

function schemaKind(value) {
  if (Array.isArray(value)) return "array";
  if (value !== null && typeof value === "object") return "object";
  return typeof value;
}

function collectIssues(
  uploaded,
  schema,
  path,
  extraKeys,
  missingKeys,
  typeErrors
) {
  const kind = schemaKind(schema);
  if (kind === "array") {
    if (!Array.isArray(uploaded)) {
      typeErrors.push({
        path,
        expected: "array",
        got: typeof uploaded,
      });
      return;
    }
    const itemSchema = schema[0];
    if (!itemSchema || uploaded.length === 0) {
      return;
    }
    uploaded.forEach((item, index) => {
      collectIssues(
        item,
        itemSchema,
        `${path}[${index}]`,
        extraKeys,
        missingKeys,
        typeErrors
      );
    });
    return;
  }
  if (kind === "object") {
    if (
      typeof uploaded !== "object" ||
      uploaded === null ||
      Array.isArray(uploaded)
    ) {
      typeErrors.push({
        path,
        expected: "object",
        got: typeof uploaded,
      });
      return;
    }
    const schemaKeys = Object.keys(schema);
    const uploadedKeys = Object.keys(uploaded);
    uploadedKeys.forEach((k) => {
      if (!schemaKeys.includes(k)) {
        extraKeys.push(path ? `${path}.${k}` : k);
      }
    });
    schemaKeys.forEach((k) => {
      if (!uploadedKeys.includes(k)) {
        missingKeys.push(path ? `${path}.${k}` : k);
      }
    });
    schemaKeys.forEach((k) => {
      if (k in uploaded) {
        collectIssues(
          uploaded[k],
          schema[k],
          path ? `${path}.${k}` : k,
          extraKeys,
          missingKeys,
          typeErrors
        );
      }
    });
    return;
  }

  // Only reject object/array mismatches.
  // Allow string/number/boolean at leaf level.
  if (
    uploaded !== null &&
    uploaded !== undefined &&
    typeof uploaded === "object"
  ) {
    typeErrors.push({
      path,
      expected: kind,
      got: Array.isArray(uploaded)
        ? "array"
        : "object",
    });
  }
}

export function validateDeployedAgentBetaManifest(uploadedManifest) {
  const extraKeys = [];
  const missingKeys = [];
  const typeErrors = [];

  collectIssues(
    uploadedManifest,
    DEPLOYED_AGENT_BETA_SCHEMA,
    "",
    extraKeys,
    missingKeys,
    typeErrors
  );

  return {
    isValid:
      extraKeys.length === 0 &&
      missingKeys.length === 0 &&
      typeErrors.length === 0,
    extraKeys,
    missingKeys,
    typeErrors,
  };
}