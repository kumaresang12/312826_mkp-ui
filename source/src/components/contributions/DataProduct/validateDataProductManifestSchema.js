import React from "react";

/**
 * Data Product Manifest Strict Schema
 */
const DATA_PRODUCT_SCHEMA = {
  "assetType": "data-product",
  "contributionType": "Data-Product",
  "name": "",
  "description": "",
  "dataProductType": "",
  "valueProposition": "",
  "refresh": {
    "frequency": "",
    "customFrequency": ""
  },
  "version": "",
  "publisher": "",
  "license": "",
  "lastUpdated": "",
  "domain": [
    ""
  ],
  "department": "",
  "classification": {
    "industry": [
      ""
    ],
    "function": "",
    "dataType": [
      ""
    ],
    "reinventionPartner": ""
  },
  "audience": {
    "consumers": "",
    "usecases": [
      {
        "title": "",
        "description": ""
      }
    ]
  },
  "schema": {
    "dataElements": [
      {
        "businessTerm": "",
        "criticalDataElement": false,
        "systemOfRecord": "",
        "defaultValue": "",
        "validValues": "",
        "derived": false,
        "description": ""
      }
    ],
    "dataQualityRules": [
      {
        "elementName": "",
        "description": "",
        "attributeType": "",
        "pii": false,
        "sourceSystem": "",
        "dimension": "",
        "rule": ""
      }
    ],
    "lineage": [
      {
        "sourceSystem": "",
        "sourceSchema": "",
        "sourceTable": "",
        "sourceField": "",
        "sourceFunctionalName": "",
        "sourceMetricName": "",
        "sourceDataType": "",
        "sourcePrecision": "",
        "sourceIsKey": false,
        "sourceNotNull": false,
        "transformationLogic": "",
        "errorHandling": "",
        "joinKey": "",
        "transformationComments": "",
        "targetSchema": "",
        "targetTable": "",
        "targetBusinessFieldName": "",
        "targetTechnicalFieldName": "",
        "targetDescription": "",
        "targetTechnicalAlias": "",
        "targetFormat": "",
        "targetLength": "",
        "targetDataType": "",
        "targetPrecision": "",
        "targetIsKey": false,
        "targetNotNull": false,
        "pii": false,
        "piiHandling": "",
        "securityComments": ""
      }
    ],
    "metrics": [
      {
        "name": "",
        "category": "",
        "description": "",
        "granularity": "",
        "derivedFrom": "",
        "computationLogic": ""
      }
    ]
  },
  "governance": {
    "dataProductOwnerEnterpriseId": "",
    "dataOwnerEnterpriseId": "",
    "dataStewardEnterpriseId": "",
    "credentialed": "",
    "sensitiveDataTypes": [
      ""
    ],
    "status": ""
  }

};

function schemaKind(value) {
  if (Array.isArray(value)) return "array";
  if (value !== null && typeof value === "object") return "object";
  return typeof value;
}

function collectIssues(uploaded, schema, path, extraKeys, missingKeys, typeErrors) {
  const kind = schemaKind(schema);

  if (kind === "array") {
    if (!Array.isArray(uploaded)) {
      typeErrors.push({ path, expected: "array", got: typeof uploaded });
      return;
    }

    const itemSchema = schema[0];

    if (!itemSchema || uploaded.length === 0) return;

    uploaded.forEach((item, idx) => {
      const itemPath = `${path}[${idx}]`;

      collectIssues(item, itemSchema, itemPath, extraKeys, missingKeys, typeErrors);
      
    });

    return;
  }

  if (kind === "object") {
    if (typeof uploaded !== "object" || uploaded === null || Array.isArray(uploaded)) {
      typeErrors.push({ path, expected: "object", got: Array.isArray(uploaded) ? "array" : typeof uploaded });
      return;
    }

    const schemaKeys = Object.keys(schema);
    const uploadedKeys = Object.keys(uploaded);

    uploadedKeys.forEach((k) => {
      if (
        path.includes("schema.lineage") ||
        path.includes("schema.metrics")
      ) {
        return; 
      }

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
    uploaded === null ? "null" : Array.isArray(uploaded) ? "array" : typeof uploaded;

  const expectedType = kind;

  if (actualType !== expectedType) {
    typeErrors.push({
      path,
      expected: expectedType,
      got: actualType,
    });
  }
}

export function validateDataProductTemplate(uploadedManifest) {
  const extraKeys = [];
  const missingKeys = [];
  const typeErrors = [];

  if (!uploadedManifest || typeof uploadedManifest !== "object") {
    return {
      isValid: false,
      extraKeys: [],
      missingKeys: [],
      typeErrors: [{ path: "(root)", expected: "object", got: typeof uploadedManifest }]
    };
  }

  collectIssues(uploadedManifest, DATA_PRODUCT_SCHEMA, "", extraKeys, missingKeys, typeErrors);

    if (
      !uploadedManifest.assetType ||
      uploadedManifest.assetType.trim() === ""
    ) {
      typeErrors.push({
        path: "assetType",
        expected: "data-product",
        got: "empty"
      });
    }
    else if (
      uploadedManifest.assetType.toLowerCase() !== "data-product"
    ) {
      typeErrors.push({
        path: "assetType",
        expected: "data-product",
        got: uploadedManifest.assetType
      });
    }

    if (
      !uploadedManifest.contributionType ||
      uploadedManifest.contributionType.trim() === ""
    ) {
      typeErrors.push({
        path: "contributionType",
        expected: "Data-Product",
        got: "empty"
      });
    }
    else if (
      uploadedManifest.contributionType.toLowerCase() !== "data-product"
    ) {
      typeErrors.push({
        path: "contributionType",
        expected: "Data-Product",
        got: uploadedManifest.contributionType
      });
    }
  return {
    isValid: extraKeys.length === 0 && missingKeys.length === 0 && typeErrors.length === 0,
    extraKeys,
    missingKeys,
    typeErrors
  };
}

export function formatDataProductTemplateErrors(result, tr) {
  const errors = [];

  if (result.extraKeys.length > 0) {
    errors.push(`Unsupported fields: ${result.extraKeys.slice(0, 5).join(", ")}`);
  }

  if (result.missingKeys.length > 0) {
    errors.push(`Missing fields: ${result.missingKeys.slice(0, 5).join(", ")}`);
  }

  if (result.typeErrors.length > 0) {
    errors.push(
      `Invalid types: ${result.typeErrors
        .slice(0, 3)
        .map((e) => `${e.path}`)
        .join(", ")}`
    );
  }

  return errors;
}

export function buildDataProductTemplateValidationPopup(result, tr) {
  const sections = [];

  if (result.missingKeys.length > 0) {
    sections.push({
      title: "Required fields missing",
      description:
        "The uploaded manifest is missing required fields needed for the Data Product manifest format.",
      items: result.missingKeys,
    });
  }

  if (result.extraKeys.length > 0) {
    sections.push({
      title: "Unsupported fields found",
      description:
        "The uploaded manifest contains fields that are not part of the Data Product manifest format.",
      items: result.extraKeys,
    });
  }

  if (result.typeErrors.length > 0) {
    sections.push({
      title: "Invalid field format",
      description: "Some fields have incorrect types or structure.",
      items: result.typeErrors.map(
        (e) => `${e.path} (expected ${e.expected}, got ${e.got})`
      ),
    });
  }

  const description = React.createElement(
    "div",
    { className: "space-y-4 text-sm" },

    React.createElement(
      "p",
      { className: "opacity-90" },
      "The uploaded manifest does not match the Data Product manifest template. Please update only values and do not add, remove, or rename keys."
    ),

    sections.map((section, index) =>
      React.createElement(
        "div",
        { key: index, className: "space-y-1" },

        React.createElement(
          "p",
          { className: "font-semibold text-destructive" },
          section.title
        ),

        React.createElement(
          "p",
          { className: "text-xs opacity-80" },
          section.description
        ),

        React.createElement(
          "ul",
          { className: "ml-4 list-disc text-xs font-mono" },
          section.items.map((item, i) =>
            React.createElement("li", { key: i }, item)
          )
        )
      )
    )
  );

  return {
    title: "Manifest validation failed",
    description,
    variant: "destructive",
  };
}

 
