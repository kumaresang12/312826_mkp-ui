import React from "react";

/**
 * Strict schema validation for Deployed Agent main manifest uploads.
 *
 * Validates the uploaded manifest against the exact key structure of the
 * downloadable template (deployedagentmanifesttemplate.txt).
 *
 * Scope: Deployed Agent flow ONLY.
 * Does NOT affect: A2A uploads, MCP uploads, other contribution flows,
 *   hostedagentmanifesttemplate.json generation, API/object-store flows.
 */

/**
 * Allowed key structure for uploaded Deployed Agent main manifests.
 * Mirrors deployedagentmanifesttemplate.txt exactly — this is the single
 * source of truth for which keys are permitted.
 *
 * Rules derived from this schema:
 *  - Every key present here is REQUIRED in the upload.
 *  - Any key NOT present here is FORBIDDEN.
 *  - Object values → upload must provide an object (not array, not null, not primitive).
 *  - Array values  → upload must provide an array; items must match the template item shape.
 *  - Primitive values ("", 0, true) → upload must provide a primitive (not object/array).
 *    String-vs-number-vs-boolean mismatches at leaf level are NOT flagged (lenient).
 */
const DEPLOYED_AGENT_UPLOAD_SCHEMA = {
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
        // null = optional key: presence is not required. If present, items are validated
        // separately in validateManifestAgainstTemplate using DEPLOYED_AGENT_OPTIONAL_PARAM_ITEM_SCHEMA.
        optional: null,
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

/**
 * Expected key structure for items inside input_output.input.input_parameters.optional.
 * Applied only when the optional array is PRESENT in the uploaded manifest.
 * Mirrors the optional item shape from deployedagentmanifesttemplate.txt.
 */
const DEPLOYED_AGENT_OPTIONAL_PARAM_ITEM_SCHEMA = {
  name: "",
  type: "",
  description: "",
  pattern: "",
  default: "",
  schema: "",
  min: "",
  max: "",
};

/**
 * Dot-paths whose value is a free-form object (dictionary). For these paths the
 * uploaded value must be a valid object (not null, array, or primitive), but the
 * inner keys are NOT compared against the template. This lets users provide any
 * number of custom header entries.
 *
 * Applies only to the MCP and A2A `authentication.headers` objects — paths that
 * never occur in the main Deployed Agent manifest schema, so main manifest and
 * other flows are unaffected.
 */
const FLEXIBLE_OBJECT_PATHS = new Set([
  "deployment.agentAsMCP.server.authentication.headers",
  "deployment.agentAsA2A.server.authentication.headers",
]);

/**
 * Returns the structural kind of a schema node:
 *   "array"  → Array.isArray(value)
 *   "object" → non-null object (not array)
 *   primitive typeof otherwise ("string" | "number" | "boolean")
 */
function schemaKind(value) {
  if (Array.isArray(value)) return "array";
  if (value !== null && typeof value === "object") return "object";
  return typeof value;
}

/**
 * Paths where only object-shape should be validated (keys inside are flexible).
 * Missing-key validation still applies at parent level because these paths are
 * present in the schema and recursed only when uploaded path exists.
 */
const FLEXIBLE_OBJECT_PATHS = new Set([
  "deployment.agentAsA2A.server.authentication.headers",
  "deployment.agentAsMCP.server.authentication.headers",
]);

/**
 * Recursively walks `uploaded` against `schema`, accumulating:
 *   extraKeys  — keys in upload that are not in the schema
 *   missingKeys — keys in schema that are absent from the upload
 *   typeErrors  — structural type mismatches (object/array vs scalar, etc.)
 *
 * @param {*}        uploaded   - Value from the uploaded manifest at this path.
 * @param {*}        schema     - Schema node for this path.
 * @param {string}   path       - Dot-path prefix for error messages ("" at root).
 * @param {string[]} extraKeys  - Accumulator: extra key paths.
 * @param {string[]} missingKeys - Accumulator: missing key paths.
 * @param {{path:string,expected:string,got:string}[]} typeErrors - Accumulator.
 */
function collectIssues(uploaded, schema, path, extraKeys, missingKeys, typeErrors) {
  const kind = schemaKind(schema);

  // ── Array ────────────────────────────────────────────────────────────────
  if (kind === "array") {
    if (!Array.isArray(uploaded)) {
      typeErrors.push({
        path,
        expected: "array",
        got: uploaded === null ? "null" : typeof uploaded,
      });
      return;
    }

    const itemSchema = schema[0];
    // Empty schema array or empty upload — nothing to validate further.
    if (itemSchema === undefined || uploaded.length === 0) return;

    const itemKind = schemaKind(itemSchema);

    uploaded.forEach((item, idx) => {
      const itemPath = `${path}[${idx}]`;

      if (itemKind === "object") {
        // Each uploaded item must be an object matching the item schema.
        if (typeof item !== "object" || Array.isArray(item) || item === null) {
          typeErrors.push({
            path: itemPath,
            expected: "object",
            got: item === null ? "null" : Array.isArray(item) ? "array" : typeof item,
          });
          return;
        }

        const schemaKeys = Object.keys(itemSchema);
        const uploadedItemKeys = Object.keys(item);

        // Extra keys inside array object item
        uploadedItemKeys.forEach((k) => {
          if (!schemaKeys.includes(k)) {
            extraKeys.push(`${itemPath}.${k}`);
          }
        });

        // Missing keys inside array object item
        schemaKeys.forEach((k) => {
          if (!uploadedItemKeys.includes(k)) {
            missingKeys.push(`${itemPath}.${k}`);
          }
        });

        // Recurse into matching keys
        schemaKeys.forEach((k) => {
          if (k in item) {
            collectIssues(
              item[k],
              itemSchema[k],
              `${itemPath}.${k}`,
              extraKeys,
              missingKeys,
              typeErrors
            );
          }
        });
      } else {
        // Array of primitives — only reject if an object/array was provided where a scalar is expected.
        if (typeof item === "object") {
          typeErrors.push({
            path: itemPath,
            expected: itemKind,
            got: item === null ? "null" : Array.isArray(item) ? "array" : "object",
          });
        }
      }
    });
    return;
  }

  // ── Object ───────────────────────────────────────────────────────────────
  if (kind === "object") {
    if (FLEXIBLE_OBJECT_PATHS.has(path)) {
      if (typeof uploaded !== "object" || Array.isArray(uploaded) || uploaded === null) {
        typeErrors.push({
          path,
          expected: "object",
          got: uploaded === null ? "null" : Array.isArray(uploaded) ? "array" : typeof uploaded,
        });
      }
      return;
    }

    if (typeof uploaded !== "object" || Array.isArray(uploaded) || uploaded === null) {
      typeErrors.push({
        path,
        expected: "object",
        got: uploaded === null ? "null" : Array.isArray(uploaded) ? "array" : typeof uploaded,
      });
      return;
    }

    // Free-form object (e.g. headers dictionary): the value is confirmed to be a
    // valid object above; skip inner-key comparison so any custom keys are allowed.
    if (FLEXIBLE_OBJECT_PATHS.has(path)) {
      return;
    }

    const schemaKeys = Object.keys(schema);
    const uploadedKeys = Object.keys(uploaded);

    // Extra keys
    uploadedKeys.forEach((k) => {
      const fullKey = path ? `${path}.${k}` : k;
      if (!schemaKeys.includes(k)) {
        extraKeys.push(fullKey);
      }
    });

    // Missing keys — skip schema keys whose value is null (optional/ignored)
    schemaKeys.forEach((k) => {
      if (schema[k] === null) return;
      const fullKey = path ? `${path}.${k}` : k;
      if (!uploadedKeys.includes(k)) {
        missingKeys.push(fullKey);
      }
    });

    // Recurse into keys present in both — skip null schema keys
    schemaKeys.forEach((k) => {
      if (schema[k] === null) return;
      if (k in uploaded) {
        const childPath = path ? `${path}.${k}` : k;
        collectIssues(uploaded[k], schema[k], childPath, extraKeys, missingKeys, typeErrors);
      }
    });
    return;
  }

  // ── Primitive ─────────────────────────────────────────────────────────────
  // Only flag structural mismatches (object/array where a scalar is expected).
  // String-vs-number-vs-boolean differences at leaf level are intentionally ignored.
  if (uploaded !== null && uploaded !== undefined && typeof uploaded === "object") {
    typeErrors.push({
      path,
      expected: kind,
      got: Array.isArray(uploaded) ? "array" : "object",
    });
  }
}

/**
 * Validates an uploaded Deployed Agent manifest against the downloadable
 * template schema (`DEPLOYED_AGENT_UPLOAD_SCHEMA`).
 *
 * Call this ONLY for new-format manifests (those that contain `agentName`).
 * Does NOT mutate either argument.
 *
 * @param {object} uploadedManifest - Parsed, comment-free manifest object.
 * @returns {{
 *   isValid: boolean,
 *   extraKeys: string[],
 *   missingKeys: string[],
 *   typeErrors: { path: string, expected: string, got: string }[]
 * }}
 */
export function validateManifestAgainstTemplate(uploadedManifest) {
  const extraKeys = [];
  const missingKeys = [];
  const typeErrors = [];

  if (!uploadedManifest || typeof uploadedManifest !== "object" || Array.isArray(uploadedManifest)) {
    return {
      isValid: false,
      extraKeys: [],
      missingKeys: [],
      typeErrors: [
        {
          path: "(root)",
          expected: "object",
          got: uploadedManifest === null ? "null" : typeof uploadedManifest,
        },
      ],
    };
  }

  collectIssues(uploadedManifest, DEPLOYED_AGENT_UPLOAD_SCHEMA, "", extraKeys, missingKeys, typeErrors);

  // Special case: input_output.input.input_parameters.optional is allowed to be absent.
  // However, if it IS present, validate that it is an array and that every item matches
  // DEPLOYED_AGENT_OPTIONAL_PARAM_ITEM_SCHEMA (no extra keys, no missing keys).
  try {
    const inputParams = uploadedManifest?.input_output?.input?.input_parameters;
    if (
      inputParams !== null &&
      inputParams !== undefined &&
      typeof inputParams === "object" &&
      !Array.isArray(inputParams) &&
      "optional" in inputParams
    ) {
      const optionalVal = inputParams.optional;
      const optionalPath = "input_output.input.input_parameters.optional";
      if (!Array.isArray(optionalVal)) {
        typeErrors.push({
          path: optionalPath,
          expected: "array",
          got: optionalVal === null ? "null" : typeof optionalVal,
        });
      } else {
        optionalVal.forEach((item, idx) => {
          collectIssues(
            item,
            DEPLOYED_AGENT_OPTIONAL_PARAM_ITEM_SCHEMA,
            `${optionalPath}[${idx}]`,
            extraKeys,
            missingKeys,
            typeErrors
          );
        });
      }
    }
  } catch {
    // Best-effort guard — do not break validation on unexpected structures.
  }

  return {
    isValid: extraKeys.length === 0 && missingKeys.length === 0 && typeErrors.length === 0,
    extraKeys,
    missingKeys,
    typeErrors,
  };
}

/**
 * Converts a `validateManifestAgainstTemplate` result into user-readable
 * error strings suitable for `setManifestErrors`.
 *
 * Returns an array of strings (empty when `result.isValid === true`).
 *
 * @param {{ extraKeys: string[], missingKeys: string[], typeErrors: {path:string,expected:string,got:string}[] }} result
 * @param {Function} tr - i18next `t` translation function.
 * @returns {string[]}
 */
export function formatManifestSchemaErrors(result, tr) {
  const errors = [];

  if (result.extraKeys.length > 0) {
    const shown = result.extraKeys.slice(0, 5).join(", ");
    const more = result.extraKeys.length > 5 ? ", ..." : "";
    errors.push(
      tr("ppl.registerActivate.manifest.errors.strictExtraKeys", {
        defaultValue: `The uploaded manifest contains unsupported fields: ${shown}${more}. Please use only the fields from the Deployed Agent manifest template.`,
      })
    );
  }

  if (result.missingKeys.length > 0) {
    const shown = result.missingKeys.slice(0, 5).join(", ");
    const more = result.missingKeys.length > 5 ? ", ..." : "";
    errors.push(
      tr("ppl.registerActivate.manifest.errors.strictMissingKeys", {
        defaultValue: `The uploaded manifest is missing required fields: ${shown}${more}.`,
      })
    );
  }

  if (result.typeErrors.length > 0) {
    const shown = result.typeErrors
      .slice(0, 3)
      .map((e) => `${e.path} (expected ${e.expected}, got ${e.got})`)
      .join("; ");
    const more = result.typeErrors.length > 3 ? "; ..." : "";
    errors.push(
      tr("ppl.registerActivate.manifest.errors.strictTypeErrors", {
        defaultValue: `The uploaded manifest has incorrect field types: ${shown}${more}. Check the Deployed Agent manifest template.`,
      })
    );
  }

  return errors;
}

/** Maximum number of individual field paths shown in the validation popup per section. */
const MAX_ERRORS_IN_POPUP = 20;

/**
 * Builds the toast payload shown when uploaded manifest schema validation fails.
 * Returns { title, description (ReactElement), variant } ready to pass to toast().
 *
 * @param {{ extraKeys: string[], missingKeys: string[], typeErrors: {path:string,expected:string,got:string}[] }} schemaResult
 * @param {Function} tr - i18next `t` translation function.
 * @returns {{ title: string, description: React.ReactNode, variant: string }}
 */
export function buildManifestValidationPopup(schemaResult, tr) {
  const sections = [];

  if (schemaResult.extraKeys.length > 0) {
    const shown = schemaResult.extraKeys.slice(0, MAX_ERRORS_IN_POPUP);
    const remaining = schemaResult.extraKeys.length - shown.length;
    sections.push({
      heading: tr("ppl.registerActivate.manifest.popup.extraHeading", {
        defaultValue: "Unsupported fields found",
      }),
      message: tr("ppl.registerActivate.manifest.popup.extraMsg", {
        defaultValue:
          "The uploaded manifest contains fields that are not part of the Deployed Agent manifest format.",
      }),
      items: shown,
      remaining,
    });
  }

  if (schemaResult.missingKeys.length > 0) {
    const shown = schemaResult.missingKeys.slice(0, MAX_ERRORS_IN_POPUP);
    const remaining = schemaResult.missingKeys.length - shown.length;
    sections.push({
      heading: tr("ppl.registerActivate.manifest.popup.missingHeading", {
        defaultValue: "Required fields missing",
      }),
      message: tr("ppl.registerActivate.manifest.popup.missingMsg", {
        defaultValue:
          "The uploaded manifest is missing required fields needed for the Deployed Agent manifest format.",
      }),
      items: shown,
      remaining,
    });
  }

  if (schemaResult.typeErrors.length > 0) {
    const shown = schemaResult.typeErrors.slice(0, MAX_ERRORS_IN_POPUP);
    const remaining = schemaResult.typeErrors.length - shown.length;
    sections.push({
      heading: tr("ppl.registerActivate.manifest.popup.typeHeading", {
        defaultValue: "Invalid field format",
      }),
      message: tr("ppl.registerActivate.manifest.popup.typeMsg", {
        defaultValue: "Some fields have an invalid value type or structure.",
      }),
      items: shown.map((e) => `${e.path} (expected ${e.expected}, got ${e.got})`),
      remaining,
    });
  }

  const description = React.createElement(
    "div",
    { className: "mt-1 max-h-72 overflow-y-auto space-y-3 text-sm pr-1" },
    React.createElement(
      "p",
      { className: "text-xs opacity-80 pb-1" },
      tr("ppl.registerActivate.manifest.popup.intro", {
        defaultValue:
          "The uploaded manifest does not match the Deployed Agent manifest template. Please update only values and do not add, remove, or rename keys.",
      })
    ),
    sections.map((section, si) =>
      React.createElement(
        "div",
        { key: si, className: "space-y-1" },
        React.createElement("p", { className: "font-semibold" }, section.heading),
        React.createElement(
          "p",
          { className: "text-xs opacity-80" },
          section.message
        ),
        React.createElement(
          "ul",
          { className: "mt-1 space-y-0.5" },
          section.items.map((item, ii) =>
            React.createElement(
              "li",
              { key: ii, className: "font-mono text-xs break-all" },
              `\u2022 ${item}`
            )
          ),
          section.remaining > 0 &&
            React.createElement(
              "li",
              { className: "text-xs italic opacity-70" },
              tr("ppl.registerActivate.manifest.popup.andMore", {
                defaultValue: `And ${section.remaining} more…`,
                count: section.remaining,
              })
            )
        )
      )
    )
  );

  return {
    title: tr("ppl.registerActivate.manifest.popup.title", {
      defaultValue: "Manifest validation failed",
    }),
    description,
    variant: "destructive",
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// MCP template strict validation
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Exact key schema for the MCP agent upload template.
 * Mirrors mcp_agent_template.json exactly.
 */
const MCP_AGENT_UPLOAD_SCHEMA = {
  deployment: {
    agentAsMCP: {
      enabled: "",
      server: {
        url: "",
        authentication: {
          enabled: "",
          type: "",
          headers: {},
        },
        timeout: {
          connect_seconds: 0,
          read_seconds: 0,
        },
      },
    },
  },
};

/**
 * Validates an uploaded MCP agent JSON file against the MCP template schema.
 *
 * @param {*} uploaded - Parsed JSON object from the uploaded file.
 * @returns {{ isValid: boolean, extraKeys: string[], missingKeys: string[], typeErrors: Array }}
 */
export function validateMcpAgentTemplate(uploaded) {
  const extraKeys = [];
  const missingKeys = [];
  const typeErrors = [];

  if (!uploaded || typeof uploaded !== "object" || Array.isArray(uploaded)) {
    return {
      isValid: false,
      extraKeys: [],
      missingKeys: [],
      typeErrors: [
        {
          path: "(root)",
          expected: "object",
          got: uploaded === null ? "null" : typeof uploaded,
        },
      ],
    };
  }

  collectIssues(uploaded, MCP_AGENT_UPLOAD_SCHEMA, "", extraKeys, missingKeys, typeErrors);

  return {
    isValid: extraKeys.length === 0 && missingKeys.length === 0 && typeErrors.length === 0,
    extraKeys,
    missingKeys,
    typeErrors,
  };
}

/**
 * Converts a `validateMcpAgentTemplate` result into user-readable error strings.
 *
 * @param {{ extraKeys: string[], missingKeys: string[], typeErrors: Array }} result
 * @param {Function} tr
 * @returns {string[]}
 */
export function formatMcpTemplateErrors(result, tr) {
  const errors = [];

  if (result.extraKeys.length > 0) {
    const shown = result.extraKeys.slice(0, 5).join(", ");
    const more = result.extraKeys.length > 5 ? ", ..." : "";
    errors.push(
      tr("ppl.registerActivate.basic.errors.mcpExtraKeys", {
        defaultValue: `MCP JSON contains unsupported fields: ${shown}${more}. Use only the fields from the MCP agent template.`,
      })
    );
  }

  if (result.missingKeys.length > 0) {
    const shown = result.missingKeys.slice(0, 5).join(", ");
    const more = result.missingKeys.length > 5 ? ", ..." : "";
    errors.push(
      tr("ppl.registerActivate.basic.errors.mcpMissingKeys", {
        defaultValue: `MCP JSON is missing required fields: ${shown}${more}.`,
      })
    );
  }

  if (result.typeErrors.length > 0) {
    const shown = result.typeErrors
      .slice(0, 3)
      .map((e) => `${e.path} (expected ${e.expected}, got ${e.got})`)
      .join("; ");
    const more = result.typeErrors.length > 3 ? "; ..." : "";
    errors.push(
      tr("ppl.registerActivate.basic.errors.mcpTypeErrors", {
        defaultValue: `MCP JSON has incorrect field types: ${shown}${more}.`,
      })
    );
  }

  return errors;
}

/**
 * Builds the toast popup payload for MCP template validation failure.
 *
 * @param {{ extraKeys: string[], missingKeys: string[], typeErrors: Array }} schemaResult
 * @param {Function} tr
 * @returns {{ title: string, description: React.ReactNode, variant: string }}
 */
export function buildMcpTemplateValidationPopup(schemaResult, tr) {
  const sections = [];

  if (schemaResult.extraKeys.length > 0) {
    const shown = schemaResult.extraKeys.slice(0, MAX_ERRORS_IN_POPUP);
    const remaining = schemaResult.extraKeys.length - shown.length;
    sections.push({
      heading: tr("ppl.registerActivate.manifest.popup.extraHeading", {
        defaultValue: "Unsupported fields found",
      }),
      message: tr("ppl.registerActivate.basic.mcpPopup.extraMsg", {
        defaultValue: "The uploaded MCP JSON contains fields that are not part of the MCP agent template.",
      }),
      items: shown,
      remaining,
    });
  }

  if (schemaResult.missingKeys.length > 0) {
    const shown = schemaResult.missingKeys.slice(0, MAX_ERRORS_IN_POPUP);
    const remaining = schemaResult.missingKeys.length - shown.length;
    sections.push({
      heading: tr("ppl.registerActivate.manifest.popup.missingHeading", {
        defaultValue: "Required fields missing",
      }),
      message: tr("ppl.registerActivate.basic.mcpPopup.missingMsg", {
        defaultValue: "The uploaded MCP JSON is missing required fields.",
      }),
      items: shown,
      remaining,
    });
  }

  if (schemaResult.typeErrors.length > 0) {
    const shown = schemaResult.typeErrors.slice(0, MAX_ERRORS_IN_POPUP);
    const remaining = schemaResult.typeErrors.length - shown.length;
    sections.push({
      heading: tr("ppl.registerActivate.manifest.popup.typeHeading", {
        defaultValue: "Invalid field format",
      }),
      message: tr("ppl.registerActivate.basic.mcpPopup.typeMsg", {
        defaultValue: "Some fields have an invalid value type or structure.",
      }),
      items: shown.map((e) => `${e.path} (expected ${e.expected}, got ${e.got})`),
      remaining,
    });
  }

  const description = React.createElement(
    "div",
    { className: "mt-1 max-h-72 overflow-y-auto space-y-3 text-sm pr-1" },
    sections.map((section, si) =>
      React.createElement(
        "div",
        { key: si, className: "space-y-1" },
        React.createElement("p", { className: "font-semibold" }, section.heading),
        React.createElement("p", { className: "text-xs opacity-80" }, section.message),
        React.createElement(
          "ul",
          { className: "mt-1 space-y-0.5" },
          section.items.map((item, ii) =>
            React.createElement("li", { key: ii, className: "font-mono text-xs break-all" }, `\u2022 ${item}`)
          ),
          section.remaining > 0 &&
            React.createElement(
              "li",
              { className: "text-xs italic opacity-70" },
              tr("ppl.registerActivate.manifest.popup.andMore", {
                defaultValue: `And ${section.remaining} more\u2026`,
                count: section.remaining,
              })
            )
        )
      )
    )
  );

  return {
    title: tr("ppl.registerActivate.basic.mcpPopup.title", {
      defaultValue: "MCP agent JSON validation failed",
    }),
    description,
    variant: "destructive",
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// A2A template strict validation
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Exact key schema for the A2A config upload template.
 * Mirrors a2a_config_template.json exactly.
 */
const A2A_CONFIG_UPLOAD_SCHEMA = {
  deployment: {
    agentAsA2A: {
      enabled: true,
      server: {
        agent_card_path_url: "",
        authentication: {
          enabled: true,
          type: "",
          headers: {},
        },
      },
    },
  },
};

/**
 * Validates an uploaded A2A config JSON file against the A2A template schema.
 *
 * @param {*} uploaded - Parsed JSON object from the uploaded file.
 * @returns {{ isValid: boolean, extraKeys: string[], missingKeys: string[], typeErrors: Array }}
 */
export function validateA2aConfigTemplate(uploaded) {
  const extraKeys = [];
  const missingKeys = [];
  const typeErrors = [];

  if (!uploaded || typeof uploaded !== "object" || Array.isArray(uploaded)) {
    return {
      isValid: false,
      extraKeys: [],
      missingKeys: [],
      typeErrors: [
        {
          path: "(root)",
          expected: "object",
          got: uploaded === null ? "null" : typeof uploaded,
        },
      ],
    };
  }

  collectIssues(uploaded, A2A_CONFIG_UPLOAD_SCHEMA, "", extraKeys, missingKeys, typeErrors);

  return {
    isValid: extraKeys.length === 0 && missingKeys.length === 0 && typeErrors.length === 0,
    extraKeys,
    missingKeys,
    typeErrors,
  };
}

/**
 * Converts a `validateA2aConfigTemplate` result into user-readable error strings.
 *
 * @param {{ extraKeys: string[], missingKeys: string[], typeErrors: Array }} result
 * @param {Function} tr
 * @returns {string[]}
 */
export function formatA2aTemplateErrors(result, tr) {
  const errors = [];

  if (result.extraKeys.length > 0) {
    const shown = result.extraKeys.slice(0, 5).join(", ");
    const more = result.extraKeys.length > 5 ? ", ..." : "";
    errors.push(
      tr("ppl.registerActivate.basic.errors.a2aExtraKeys", {
        defaultValue: `A2A JSON contains unsupported fields: ${shown}${more}. Use only the fields from the A2A config template.`,
      })
    );
  }

  if (result.missingKeys.length > 0) {
    const shown = result.missingKeys.slice(0, 5).join(", ");
    const more = result.missingKeys.length > 5 ? ", ..." : "";
    errors.push(
      tr("ppl.registerActivate.basic.errors.a2aMissingKeys", {
        defaultValue: `A2A JSON is missing required fields: ${shown}${more}.`,
      })
    );
  }

  if (result.typeErrors.length > 0) {
    const shown = result.typeErrors
      .slice(0, 3)
      .map((e) => `${e.path} (expected ${e.expected}, got ${e.got})`)
      .join("; ");
    const more = result.typeErrors.length > 3 ? "; ..." : "";
    errors.push(
      tr("ppl.registerActivate.basic.errors.a2aTypeErrors", {
        defaultValue: `A2A JSON has incorrect field types: ${shown}${more}.`,
      })
    );
  }

  return errors;
}

/**
 * Builds the toast popup payload for A2A template validation failure.
 *
 * @param {{ extraKeys: string[], missingKeys: string[], typeErrors: Array }} schemaResult
 * @param {Function} tr
 * @returns {{ title: string, description: React.ReactNode, variant: string }}
 */
export function buildA2aTemplateValidationPopup(schemaResult, tr) {
  const sections = [];

  if (schemaResult.extraKeys.length > 0) {
    const shown = schemaResult.extraKeys.slice(0, MAX_ERRORS_IN_POPUP);
    const remaining = schemaResult.extraKeys.length - shown.length;
    sections.push({
      heading: tr("ppl.registerActivate.manifest.popup.extraHeading", {
        defaultValue: "Unsupported fields found",
      }),
      message: tr("ppl.registerActivate.basic.a2aPopup.extraMsg", {
        defaultValue: "The uploaded A2A JSON contains fields that are not part of the A2A config template.",
      }),
      items: shown,
      remaining,
    });
  }

  if (schemaResult.missingKeys.length > 0) {
    const shown = schemaResult.missingKeys.slice(0, MAX_ERRORS_IN_POPUP);
    const remaining = schemaResult.missingKeys.length - shown.length;
    sections.push({
      heading: tr("ppl.registerActivate.manifest.popup.missingHeading", {
        defaultValue: "Required fields missing",
      }),
      message: tr("ppl.registerActivate.basic.a2aPopup.missingMsg", {
        defaultValue: "The uploaded A2A JSON is missing required fields.",
      }),
      items: shown,
      remaining,
    });
  }

  if (schemaResult.typeErrors.length > 0) {
    const shown = schemaResult.typeErrors.slice(0, MAX_ERRORS_IN_POPUP);
    const remaining = schemaResult.typeErrors.length - shown.length;
    sections.push({
      heading: tr("ppl.registerActivate.manifest.popup.typeHeading", {
        defaultValue: "Invalid field format",
      }),
      message: tr("ppl.registerActivate.basic.a2aPopup.typeMsg", {
        defaultValue: "Some fields have an invalid value type or structure.",
      }),
      items: shown.map((e) => `${e.path} (expected ${e.expected}, got ${e.got})`),
      remaining,
    });
  }

  const description = React.createElement(
    "div",
    { className: "mt-1 max-h-72 overflow-y-auto space-y-3 text-sm pr-1" },
    sections.map((section, si) =>
      React.createElement(
        "div",
        { key: si, className: "space-y-1" },
        React.createElement("p", { className: "font-semibold" }, section.heading),
        React.createElement("p", { className: "text-xs opacity-80" }, section.message),
        React.createElement(
          "ul",
          { className: "mt-1 space-y-0.5" },
          section.items.map((item, ii) =>
            React.createElement("li", { key: ii, className: "font-mono text-xs break-all" }, `\u2022 ${item}`)
          ),
          section.remaining > 0 &&
            React.createElement(
              "li",
              { className: "text-xs italic opacity-70" },
              tr("ppl.registerActivate.manifest.popup.andMore", {
                defaultValue: `And ${section.remaining} more\u2026`,
                count: section.remaining,
              })
            )
        )
      )
    )
  );

  return {
    title: tr("ppl.registerActivate.basic.a2aPopup.title", {
      defaultValue: "A2A config JSON validation failed",
    }),
    description,
    variant: "destructive",
  };
}
