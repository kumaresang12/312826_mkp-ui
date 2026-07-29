import React from "react";
import deployedAgentBetaManifestTemplate from "@/helpers/asset/files/deployed-agent-beta-manifest-template.json";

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

  const actualType =
    uploaded === null
      ? "null"
      : Array.isArray(uploaded)
      ? "array"
      : typeof uploaded;

  if (actualType !== kind) {
    typeErrors.push({
      path,
      expected: kind,
      got: actualType,
    });
  }
}

export function validateDeployedAgentBetaManifest(uploadedManifest) {
  const extraKeys = [];
  const missingKeys = [];
  const typeErrors = [];

  collectIssues(
    uploadedManifest,
    deployedAgentBetaManifestTemplate,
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