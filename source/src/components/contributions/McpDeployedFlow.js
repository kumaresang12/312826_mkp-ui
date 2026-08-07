import React, { useEffect, useMemo, useRef, useState } from "react";
import { useMutation } from "@apollo/client/react";
import { Download, FileUp, Trash2 } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import deployedMcpTemplate from "@/helpers/asset/files/deployedmcp-manifest-template.clean.json";
import deployedSkillTemplate from "@/helpers/asset/files/deployedskill-manifest-template.clean.json";
import {
  reviewMcpContribution,
  reviewSkillContribution,
  saveMcpContribution,
  saveSkillContribution,
  uploadMcpWiki,
  validateDeployedMcpContribution,
  validateDeployedSkillContribution,
} from "@/helpers/GraphQL/Mutations";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useSelector } from "react-redux";

const MCP_TABS = ["technical", "basic", "connection-details", "validate-connection"];
const MCP_TABS_WITH_CATALOG_POLICY = [...MCP_TABS, "catalog-policy"];
const MCP_TRANSPORT_OPTIONS = ["http", "streamable-http"];
const DEFAULT_MCP_TRANSPORT = "streamable-http";
const SKILL_REQUEST_PROTOCOL_OPTIONS = ["rest"];
const DEFAULT_SKILL_REQUEST_PROTOCOL = "rest";
const CAPABILITY_MAX_LENGTH = 50;
const BASIC_NAME_MAX_LENGTH = 50;
const BASIC_NAME_ALLOWED_PATTERN = /^[A-Za-z0-9-]+(?:[ _-][A-Za-z0-9-]+)*$/;
const SKILL_SETTINGS_DEFAULTS = {
  requestTimeout: "10",
  connectionTimeout: "10",
  retryAttempts: "1",
  retryDelay: "1",
  maxConnections: "2",
};
const HTTP_METHOD_OPTIONS = ["GET", "POST", "PUT", "PATCH", "DELETE"];
const SKILL_INVOKE_METHOD_OPTIONS = ["GET", "POST"];
const SKILL_HEALTH_DISCOVERY_METHOD_OPTIONS = ["GET"];
const MCP_AUTH_TYPE_OPTIONS = ["bearer", "api_key", "oauth2", "basic", "none"];
const withRequiredAsterisk = (label, required = true) => {
  const text = String(label || "").trimEnd();
  if (!required) return text;
  return text.endsWith("*") ? text : `${text} *`;
};

const INITIAL_BASIC = {
  name: "",
  version: "",
  description: "",
  domains: [],
  departmentId: "",
  executable: "no",
  capabilities: [],
};

const INITIAL_CONNECTION_DETAILS = {
  endpoint: "",
  baseUrl: "",
  transport: DEFAULT_MCP_TRANSPORT,
  invokeEndpoint: "",
  invokeMethod: "POST",
  inputSchema: "",
  outputSchema: "",
  healthEndpoint: "",
  healthMethod: "GET",
  discoveryEndpoint: "",
  discoveryMethod: "GET",
  authType: "none",
  apiKeyHeader: "X-API-Key",
  bearerEnvKey: "",
  apiKeyEnv: "",
  basicUsernameEnv: "",
  basicPasswordEnv: "",
  oauth2TokenEndpoint: "",
  oauth2ClientIdEnv: "",
  oauth2ClientSecretEnv: "",
  oauth2Scopes: [],
  oauth2ScopeInput: "",
  customHeaders: [{ key: "", value: "" }],
  environment: [{ key: "", value: "" }],
  settings: {
    connectionTimeout: "",
    requestTimeout: "",
    retryAttempts: "",
    retryDelay: "",
    maxConnections: "",
  },
};
const getInitialConnectionDetails = (isSkillFlow) => ({
  ...INITIAL_CONNECTION_DETAILS,
  transport: isSkillFlow ? DEFAULT_SKILL_REQUEST_PROTOCOL : DEFAULT_MCP_TRANSPORT,
  settings: { ...INITIAL_CONNECTION_DETAILS.settings },
});
const buildConnectionValidationSignature = (connectionDetails, basicInfo = null, includeBasicInfo = false) => JSON.stringify({
  endpoint: String(connectionDetails?.endpoint || "").trim(),
  baseUrl: String(connectionDetails?.baseUrl || "").trim(),
  transport: String(connectionDetails?.transport || "").trim(),
  invokeEndpoint: String(connectionDetails?.invokeEndpoint || "").trim(),
  invokeMethod: String(connectionDetails?.invokeMethod || "").trim(),
  inputSchema: String(connectionDetails?.inputSchema || "").trim(),
  outputSchema: String(connectionDetails?.outputSchema || "").trim(),
  healthEndpoint: String(connectionDetails?.healthEndpoint || "").trim(),
  healthMethod: String(connectionDetails?.healthMethod || "").trim(),
  discoveryEndpoint: String(connectionDetails?.discoveryEndpoint || "").trim(),
  discoveryMethod: String(connectionDetails?.discoveryMethod || "").trim(),
  authType: String(connectionDetails?.authType || "").trim(),
  apiKeyHeader: String(connectionDetails?.apiKeyHeader || "").trim(),
  bearerEnvKey: String(connectionDetails?.bearerEnvKey || "").trim(),
  apiKeyEnv: String(connectionDetails?.apiKeyEnv || "").trim(),
  basicUsernameEnv: String(connectionDetails?.basicUsernameEnv || "").trim(),
  basicPasswordEnv: String(connectionDetails?.basicPasswordEnv || "").trim(),
  oauth2TokenEndpoint: String(connectionDetails?.oauth2TokenEndpoint || "").trim(),
  oauth2ClientIdEnv: String(connectionDetails?.oauth2ClientIdEnv || "").trim(),
  oauth2ClientSecretEnv: String(connectionDetails?.oauth2ClientSecretEnv || "").trim(),
  oauth2Scopes: Array.isArray(connectionDetails?.oauth2Scopes)
    ? connectionDetails.oauth2Scopes.map((scope) => String(scope || "").trim())
    : [],
  customHeaders: Array.isArray(connectionDetails?.customHeaders)
    ? connectionDetails.customHeaders.map((item) => ({
      key: String(item?.key || "").trim(),
      value: String(item?.value || "").trim(),
    }))
    : [],
  environment: Array.isArray(connectionDetails?.environment)
    ? connectionDetails.environment.map((item) => ({
      key: String(item?.key || "").trim(),
      value: String(item?.value || "").trim(),
    }))
    : [],
  settings: {
    connectionTimeout: String(connectionDetails?.settings?.connectionTimeout || "").trim(),
    requestTimeout: String(connectionDetails?.settings?.requestTimeout || "").trim(),
    retryAttempts: String(connectionDetails?.settings?.retryAttempts || "").trim(),
    retryDelay: String(connectionDetails?.settings?.retryDelay || "").trim(),
    maxConnections: String(connectionDetails?.settings?.maxConnections || "").trim(),
  },
  basicInfo: includeBasicInfo ? {
    name: String(basicInfo?.name || "").trim(),
    version: String(basicInfo?.version || "").trim(),
    description: String(basicInfo?.description || "").trim(),
    domains: Array.isArray(basicInfo?.domains) ? basicInfo.domains.map((domain) => String(domain || "").trim()) : [],
    departmentId: String(basicInfo?.departmentId || "").trim(),
    executable: String(basicInfo?.executable || "").trim().toLowerCase(),
    capabilities: Array.isArray(basicInfo?.capabilities)
      ? basicInfo.capabilities.map((capability) => String(capability || "").trim())
      : [],
  } : null,
});

const isSchemaPropertiesPath = (pathParts) =>
  Array.isArray(pathParts)
  && pathParts.length === 2
  && pathParts[1] === "properties"
  && (pathParts[0] === "input_schema" || pathParts[0] === "output_schema");

const isSubsetOfTemplate = (templateObj, dataObj, options = {}, pathParts = []) => {
  if (Array.isArray(dataObj)) return Array.isArray(templateObj);
  if (dataObj && typeof dataObj === "object") {
    if (!templateObj || typeof templateObj !== "object" || Array.isArray(templateObj)) return false;
    if (options?.allowFlexibleSchemaProperties && isSchemaPropertiesPath(pathParts)) {
      return true;
    }
    return Object.keys(dataObj).every((key) => (
      isSubsetOfTemplate(templateObj[key], dataObj[key], options, [...pathParts, key])
    ));
  }
  return templateObj !== undefined;
};
const normalizeToolDetails = (toolDetailsRaw) => {
  if (!Array.isArray(toolDetailsRaw)) return [];
  return toolDetailsRaw.map((tool) => ({
    name: String(tool?.name || "").trim(),
    description: String(tool?.description || "").trim(),
  }));
};
const getLocalizedSkillValidationSuccessMessage = (message, tr) => {
  const rawMessage = String(message || "").trim();
  const fallbackMessage = tr("ppl.registerActivate.skill.validate.successDesc", {
    defaultValue: "Skill validation completed successfully.",
  });
  if (!rawMessage) return fallbackMessage;
  const normalizedMessage = rawMessage.toLowerCase();
  const genericSuccessMessages = [
    "deployed skill validation completed",
    "skill validation completed",
    "skill validation completed successfully",
  ];
  if (genericSuccessMessages.includes(normalizedMessage)) {
    return fallbackMessage;
  }
  return rawMessage;
};
const getLocalizedSaveErrorMessage = (details, message, tr) => {
  const rawDetails = String(details || "").trim();
  const rawMessage = String(message || "").trim();
  const duplicatePatterns = [
    /already been taken/i,
    /has already been taken/i,
    /duplicate/i,
  ];
  if (duplicatePatterns.some((pattern) => pattern.test(rawDetails) || pattern.test(rawMessage))) {
    return tr("ppl.registerActivate.save.duplicateDesc", {
      defaultValue: "A contribution with the same name or path already exists.",
    });
  }
  return rawDetails || rawMessage;
};
const stripJsonComments = (jsonLike) => {
  const input = String(jsonLike || "");
  let output = "";
  let i = 0;
  let inString = false;
  let escape = false;
  while (i < input.length) {
    const ch = input[i];
    const next = input[i + 1];
    if (inString) {
      output += ch;
      if (escape) {
        escape = false;
      } else if (ch === "\\") {
        escape = true;
      } else if (ch === "\"") {
        inString = false;
      }
      i += 1;
      continue;
    }
    if (ch === "\"") {
      inString = true;
      output += ch;
      i += 1;
      continue;
    }
    if (ch === "/" && next === "/") {
      i += 2;
      while (i < input.length && input[i] !== "\n" && input[i] !== "\r") i += 1;
      continue;
    }
    if (ch === "/" && next === "*") {
      i += 2;
      while (i < input.length && !(input[i] === "*" && input[i + 1] === "/")) i += 1;
      i += 2;
      continue;
    }
    output += ch;
    i += 1;
  }
  return output;
};
const removeManifestCommentKeys = (value) => {
  if (Array.isArray(value)) {
    return value.map(removeManifestCommentKeys);
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => {
          const normalized = String(key || "").trim().toLowerCase();
          return !(normalized === "__comments" || normalized.startsWith("__comment"));
        })
        .map(([key, inner]) => [key, removeManifestCommentKeys(inner)])
    );
  }
  return value;
};
const parseManifestFromValidation = (manifestLike) => {
  if (manifestLike && typeof manifestLike === "object" && !Array.isArray(manifestLike)) {
    return removeManifestCommentKeys(manifestLike);
  }
  let current = manifestLike;
  for (let i = 0; i < 3; i += 1) {
    if (current && typeof current === "object" && !Array.isArray(current)) {
      return removeManifestCommentKeys(current);
    }
    if (typeof current !== "string") return null;
    const text = String(current || "").trim();
    if (!text) return null;
    try {
      current = JSON.parse(stripJsonComments(text));
      continue;
    } catch {
      return null;
    }
  }
  return null;
};
const normalizeManifestCategory = (categories) => {
  if (Array.isArray(categories) && categories.length > 0) {
    return categories
      .map((entry) => {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) return null;
        return {
          name: String(entry.name || "").trim(),
          values: Array.isArray(entry.values)
            ? entry.values.map((value) => String(value || "").trim()).filter(Boolean)
            : [],
        };
      })
      .filter(Boolean);
  }
  return [{ name: "", values: [] }];
};

const normalizeContributionUser = (value) => {
  const raw = String(value || "").trim();
  if (!raw) return "";
  const withoutDomain = raw.includes("@") ? raw.split("@")[0] : raw;
  return String(withoutDomain || "").trim();
};
const normalizeContributionId = (value) => {
  const normalized = String(value ?? "").trim();
  return normalized || null;
};
const getMcpDetailsFromSavePayload = (payload) => {
  const details = payload?.data?.mcpDetails;
  if (Array.isArray(details)) {
    const first = details[0];
    return first && typeof first === "object" && !Array.isArray(first) ? first : {};
  }
  if (details && typeof details === "object" && !Array.isArray(details)) {
    return details;
  }
  return {};
};
const cloneTemplate = (template) => JSON.parse(JSON.stringify(template || {}));
const isExecutableSkill = (value) => String(value || "").trim().toLowerCase() === "yes";
const stringifyJsonForEditor = (value) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return "";
  }
};
const parseSchemaDraft = (value) => {
  const text = String(value || "").trim();
  if (!text) return {};
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
};
const getUniqueCapabilities = (values) => {
  if (!Array.isArray(values)) return [];
  const seen = new Set();
  const unique = [];
  values.forEach((value) => {
    const normalized = String(value || "").trim();
    if (!normalized) return;
    const key = normalized.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    unique.push(normalized);
  });
  return unique;
};
const getCapabilityLengthError = (capabilities) => {
  const hasTooLong = Array.isArray(capabilities) && capabilities.some(
    (capability) => String(capability || "").trim().length > CAPABILITY_MAX_LENGTH
  );
  return hasTooLong;
};
const getBasicNamePatternError = (nameValue, label) => {
  const normalizedName = String(nameValue || "").trim();
  if (!normalizedName) return "";
  if (normalizedName.length > BASIC_NAME_MAX_LENGTH) {
    return `${label} must be 50 characters or less.`;
  }
  if (!BASIC_NAME_ALLOWED_PATTERN.test(normalizedName)) {
    return `${label} can include only letters, numbers, underscores, and hyphens, with a single space, underscore, or hyphen between words.`;
  }
  return "";
};
const validatePropertiesTree = (propertiesValue, schemaName) => {
  if (!propertiesValue || typeof propertiesValue !== "object" || Array.isArray(propertiesValue)) {
    return `${schemaName}: properties must be an object.`;
  }
  const queue = [{ obj: propertiesValue, path: "" }];
  while (queue.length > 0) {
    const current = queue.shift();
    const entries = Object.entries(current.obj || {});
    for (const [propName, propSchema] of entries) {
      const path = current.path ? `${current.path}.${propName}` : propName;
      if (!propSchema || typeof propSchema !== "object" || Array.isArray(propSchema)) {
        return `${schemaName}: properties.${path} must be an object with a type key.`;
      }
      if (!String(propSchema.type || "").trim()) {
        return `${schemaName}: properties.${path}.type is required.`;
      }
      const nestedProperties = propSchema.properties;
      if (nestedProperties && typeof nestedProperties === "object" && !Array.isArray(nestedProperties)) {
        queue.push({ obj: nestedProperties, path });
      }
      for (const [key, nestedValue] of Object.entries(propSchema)) {
        if (["type", "description", "required", "required_properties", "properties", "items", "enum", "default", "format", "title", "nullable"].includes(key)) {
          continue;
        }
        if (nestedValue && typeof nestedValue === "object" && !Array.isArray(nestedValue) && !String(nestedValue.type || "").trim()) {
          return `${schemaName}: properties.${path}.${key}.type is required.`;
        }
      }
    }
  }
  return "";
};
const validateSkillSchemaText = ({ text, schemaName, required, requireRequiredProperties }) => {
  const trimmed = String(text || "").trim();
  if (!trimmed) {
    return required ? `${schemaName} is required.` : "";
  }
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return `${schemaName} must be valid JSON.`;
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return `${schemaName} must be a JSON object.`;
  }
  if (!String(parsed.type || "").trim()) {
    return `${schemaName}: type is required.`;
  }
  if (requireRequiredProperties && !Array.isArray(parsed.required_properties)) {
    return `${schemaName}: required_properties must be present as an array.`;
  }
  if (!Object.prototype.hasOwnProperty.call(parsed, "properties")) {
    return `${schemaName}: properties is required.`;
  }
  return validatePropertiesTree(parsed.properties, schemaName);
};
const removeSkillCacheEnabledFromManifest = (manifest) => {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) return manifest;
  const skillConnection =
    manifest?.skill_connection && typeof manifest.skill_connection === "object" && !Array.isArray(manifest.skill_connection)
      ? manifest.skill_connection
      : null;
  if (!skillConnection) return manifest;
  const configuration =
    skillConnection?.configuration && typeof skillConnection.configuration === "object" && !Array.isArray(skillConnection.configuration)
      ? skillConnection.configuration
      : null;
  if (!configuration) return manifest;
  const settings =
    configuration?.settings && typeof configuration.settings === "object" && !Array.isArray(configuration.settings)
      ? configuration.settings
      : null;
  if (!settings || !Object.prototype.hasOwnProperty.call(settings, "cache_enabled")) return manifest;
  const { cache_enabled: _omitCacheEnabled, ...settingsWithoutCacheEnabled } = settings;
  return {
    ...manifest,
    skill_connection: {
      ...skillConnection,
      configuration: {
        ...configuration,
        settings: settingsWithoutCacheEnabled,
      },
    },
  };
};
const cloneJsonObject = (value, fallback = {}) => {
  try {
    const parsed = JSON.parse(JSON.stringify(value));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return fallback;
    return parsed;
  } catch {
    return fallback;
  }
};
const clearSensitiveAuthFields = (value) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const sensitiveKeys = new Set([
    "token",
    "token_env",
    "api_key",
    "key_env",
    "username",
    "username_env",
    "password",
    "password_env",
    "client_id",
    "client_id_env",
    "client_secret",
    "client_secret_env",
    "scopes",
  ]);
  return Object.entries(value).reduce((acc, [key, fieldValue]) => {
    const normalizedKey = String(key || "").trim().toLowerCase();
    if (sensitiveKeys.has(normalizedKey)) {
      acc[key] = Array.isArray(fieldValue) ? [] : "";
      return acc;
    }
    if (fieldValue && typeof fieldValue === "object" && !Array.isArray(fieldValue)) {
      acc[key] = clearSensitiveAuthFields(fieldValue);
      return acc;
    }
    acc[key] = fieldValue;
    return acc;
  }, {});
};
const sanitizeSkillManifestForSecretPayloads = (manifest) => {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) return manifest;
  const skillConnection =
    manifest?.skill_connection && typeof manifest.skill_connection === "object" && !Array.isArray(manifest.skill_connection)
      ? manifest.skill_connection
      : null;
  if (!skillConnection) return manifest;
  const authentication =
    skillConnection?.authentication && typeof skillConnection.authentication === "object" && !Array.isArray(skillConnection.authentication)
      ? skillConnection.authentication
      : null;
  const templateAuthOptions = cloneJsonObject(deployedSkillTemplate?.skill_connection?.authentication?.options, {});
  const existingAuthOptions =
    authentication?.options && typeof authentication.options === "object" && !Array.isArray(authentication.options)
      ? authentication.options
      : {};
  const authType = String(authentication?.type || "").trim().toLowerCase();
  const resolvedAuthType = authType || "none";
  const selectedAuthShape =
    existingAuthOptions?.[resolvedAuthType] &&
    typeof existingAuthOptions[resolvedAuthType] === "object" &&
    !Array.isArray(existingAuthOptions[resolvedAuthType])
      ? existingAuthOptions[resolvedAuthType]
      : templateAuthOptions?.[resolvedAuthType] &&
          typeof templateAuthOptions[resolvedAuthType] === "object" &&
          !Array.isArray(templateAuthOptions[resolvedAuthType])
        ? templateAuthOptions[resolvedAuthType]
        : {};
  const sanitizedAuthOptions = {
    ...templateAuthOptions,
    [resolvedAuthType]: clearSensitiveAuthFields(selectedAuthShape),
  };
  const authenticationWithoutSensitiveValues = authentication
    ? {
      ...authentication,
      options: sanitizedAuthOptions,
    }
    : authentication;
  const templateHeaderRows = Array.isArray(deployedSkillTemplate?.skill_connection?.request_headers)
    ? deployedSkillTemplate.skill_connection.request_headers
    : [{ key: "", value: "" }];
  const firstTemplateHeader =
    templateHeaderRows[0] && typeof templateHeaderRows[0] === "object" && !Array.isArray(templateHeaderRows[0])
      ? templateHeaderRows[0]
      : { key: "", value: "" };
  const sanitizedRequestHeaders = [{
    ...firstTemplateHeader,
    key: "",
    value: "",
  }];
  return {
    ...manifest,
    skill_connection: {
      ...(() => {
        const { base_url: _omitBaseUrl, ...skillConnectionWithoutBaseUrl } = skillConnection;
        return skillConnectionWithoutBaseUrl;
      })(),
      ...(authenticationWithoutSensitiveValues ? { authentication: authenticationWithoutSensitiveValues } : {}),
      request_headers: sanitizedRequestHeaders,
    },
  };
};
const sanitizeMcpManifestForSecretPayloads = (manifest) => {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) return manifest;
  const mcpConnection =
    manifest?.mcp_connection && typeof manifest.mcp_connection === "object" && !Array.isArray(manifest.mcp_connection)
      ? manifest.mcp_connection
      : null;
  if (!mcpConnection) return manifest;
  const authentication =
    mcpConnection?.authentication && typeof mcpConnection.authentication === "object" && !Array.isArray(mcpConnection.authentication)
      ? mcpConnection.authentication
      : null;
  const templateAuthOptions = cloneJsonObject(deployedMcpTemplate?.mcp_connection?.authentication?.options, {});
  const existingAuthOptions =
    authentication?.options && typeof authentication.options === "object" && !Array.isArray(authentication.options)
      ? authentication.options
      : {};
  const authType = String(authentication?.type || "").trim().toLowerCase();
  const resolvedAuthType = authType || "none";
  const selectedAuthShape =
    existingAuthOptions?.[resolvedAuthType] &&
    typeof existingAuthOptions[resolvedAuthType] === "object" &&
    !Array.isArray(existingAuthOptions[resolvedAuthType])
      ? existingAuthOptions[resolvedAuthType]
      : templateAuthOptions?.[resolvedAuthType] &&
          typeof templateAuthOptions[resolvedAuthType] === "object" &&
          !Array.isArray(templateAuthOptions[resolvedAuthType])
        ? templateAuthOptions[resolvedAuthType]
        : {};
  const sanitizedAuthOptions = {
    ...templateAuthOptions,
    [resolvedAuthType]: clearSensitiveAuthFields(selectedAuthShape),
  };
  const authenticationWithoutSensitiveValues = authentication
    ? {
      ...authentication,
      options: sanitizedAuthOptions,
    }
    : authentication;
  const templateHeaderRows = Array.isArray(deployedMcpTemplate?.mcp_connection?.custom_headers)
    ? deployedMcpTemplate.mcp_connection.custom_headers
    : [{ key: "", value: "" }];
  const firstTemplateHeader =
    templateHeaderRows[0] && typeof templateHeaderRows[0] === "object" && !Array.isArray(templateHeaderRows[0])
      ? templateHeaderRows[0]
      : { key: "", value: "" };
  const sanitizedCustomHeaders = [{
    ...firstTemplateHeader,
    key: "",
    value: "",
  }];
  return {
    ...manifest,
    mcp_connection: {
      ...mcpConnection,
      ...(authenticationWithoutSensitiveValues ? { authentication: authenticationWithoutSensitiveValues } : {}),
      custom_headers: sanitizedCustomHeaders,
    },
  };
};
const encodeObjectToBase64 = (value) => {
  const payloadText = JSON.stringify(value ?? {});
  try {
    return btoa(payloadText);
  } catch {
    return "";
  }
};

export function McpDeployedFlow({
  assetType = "mcp",
  staticMode = false,
  domainApiOptions = [],
  departmentApiOptions = [],
  selectedDepartmentId = "",
  selectedCatalogMap = {},
  catalogData = [],
  onExitStep,
  onSavedSuccess,
  user = "",
}) {
  const { t: tr } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const isSkillFlow = String(assetType || "").trim().toLowerCase() === "skill";
  const isStaticMode = Boolean(staticMode);
  const activeManifestTemplate = isSkillFlow ? deployedSkillTemplate : deployedMcpTemplate;
  const skillInputSchemaPlaceholder = useMemo(
    () => stringifyJsonForEditor(activeManifestTemplate?.input_schema),
    [activeManifestTemplate]
  );
  const skillOutputSchemaPlaceholder = useMemo(
    () => stringifyJsonForEditor(activeManifestTemplate?.output_schema),
    [activeManifestTemplate]
  );
  const assetLabel = isSkillFlow
    ? tr("common.skill", { defaultValue: "Skill" })
    : tr("common.mcp", { defaultValue: "MCP" });
  const [runValidateDeployedMcpContribution, { loading: validateConnectionLoading }] = useMutation(validateDeployedMcpContribution);
  const [runSaveMcpContribution] = useMutation(saveMcpContribution);
  const [runSaveSkillContribution] = useMutation(saveSkillContribution);
  const [runUploadMcpWiki] = useMutation(uploadMcpWiki);
  const [runValidateDeployedSkillContribution, { loading: validateSkillLoading }] = useMutation(validateDeployedSkillContribution);
  const [runReviewSkillContribution, { loading: reviewSkillLoading }] = useMutation(reviewSkillContribution);
  const [runReviewMcpContribution, { loading: reviewMcpLoading }] = useMutation(reviewMcpContribution);
  const [activeTab, setActiveTab] = useState("technical");
  const [manifestFileName, setManifestFileName] = useState("");
  const [manifestFileContent, setManifestFileContent] = useState("");
  const [manifestData, setManifestData] = useState(() => cloneTemplate(activeManifestTemplate));
  const [manifestErrors, setManifestErrors] = useState([]);
  const [basicInfo, setBasicInfo] = useState(INITIAL_BASIC);
  const [basicErrors, setBasicErrors] = useState({});
  const [capabilityInput, setCapabilityInput] = useState("");
  const [isCapabilityInputOpen, setIsCapabilityInputOpen] = useState(false);
  const [connectionDetails, setConnectionDetails] = useState(() => getInitialConnectionDetails(isSkillFlow));
  const [connectionErrors, setConnectionErrors] = useState({});
  const [connectionValidationResult, setConnectionValidationResult] = useState({
    status: "",
    statusMessage: "",
    tools: [],
    errorLines: [],
  });
  const [submitEnabled, setSubmitEnabled] = useState(false);
  const [skillSaveEnabled, setSkillSaveEnabled] = useState(false);
  const [savedSkillId, setSavedSkillId] = useState(null);
  const [savedMcpId, setSavedMcpId] = useState(null);
  const [savedMcpContributionId, setSavedMcpContributionId] = useState(null);
  const [isMcpSaved, setIsMcpSaved] = useState(false);
  const [isSkillSaved, setIsSkillSaved] = useState(false);
  const [validatedConnectionSignature, setValidatedConnectionSignature] = useState("");
  const [submitDialogOpen, setSubmitDialogOpen] = useState(false);
  const [submitDialogAction, setSubmitDialogAction] = useState("save");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [manifestLastUpdatedAt, setManifestLastUpdatedAt] = useState("");
  const [validatedSkillManifest, setValidatedSkillManifest] = useState(null);
  const [wikiFileName, setWikiFileName] = useState("");
  const [isWikiUploaded, setIsWikiUploaded] = useState(false);
  const [isWikiUploading, setIsWikiUploading] = useState(false);
  const wikiInputRef = useRef(null);
  useEffect(() => {
    if (!isSkillFlow) return;
    setConnectionDetails((prev) => {
      const currentProtocol = String(prev.transport || "").trim().toLowerCase();
      if (currentProtocol === DEFAULT_SKILL_REQUEST_PROTOCOL) return prev;
      return { ...prev, transport: DEFAULT_SKILL_REQUEST_PROTOCOL };
    });
  }, [isSkillFlow]);
  const skillIdFromRoute = useMemo(() => {
    const searchParams = new URLSearchParams(location.search);
    const raw = String(searchParams.get("skillId") || "").trim();
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }, [location.search]);
  const skillIdFromManifest = useMemo(() => {
    const candidates = [
      manifestData?.skillId,
      manifestData?.skill_id,
      manifestData?.id,
      manifestData?.assetId,
    ];
    for (const candidate of candidates) {
      const parsed = Number.parseInt(String(candidate ?? "").trim(), 10);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
    return null;
  }, [manifestData]);
  const resolvedSkillId = savedSkillId || skillIdFromRoute || skillIdFromManifest;
  const resolvedMcpId = useMemo(() => {
    const candidate = savedMcpId ?? manifestData?.id;
    const parsed = Number.parseInt(String(candidate ?? "").trim(), 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }, [savedMcpId, manifestData]);
  const resolvedMcpContributionId = useMemo(() => (
    normalizeContributionId(
      savedMcpContributionId
      ?? manifestData?.contributionId
      ?? manifestData?.contribution_id
    )
  ), [savedMcpContributionId, manifestData]);
  const flowTabs = isSkillFlow ? MCP_TABS : MCP_TABS_WITH_CATALOG_POLICY;
  const selectedLanguage = useSelector((state) => state?.commonReducer?.currentLang);
  const inputRef = useRef(null);
  const manifestReadSequenceRef = useRef(0);
  const [isManifestFileReading, setIsManifestFileReading] = useState(false);
  const basicDepartmentDisplayValue = useMemo(() => {
    const selectedId = String(basicInfo.departmentId || "").trim();
    if (!selectedId) return "";
    const matchedById = departmentApiOptions.find(
      (department) => String(department?.departmentId ?? "").trim() === selectedId
    );
    if (matchedById) return String(matchedById.departmentName || "").replace(/\//g, " ").trim();
    return selectedId;
  }, [basicInfo.departmentId, departmentApiOptions]);
  useEffect(() => {
    const departmentIdFromCatalog = String(selectedDepartmentId || "").trim();
    if (!departmentIdFromCatalog) return;
    setBasicInfo((prev) => {
      if (String(prev.departmentId || "").trim() === departmentIdFromCatalog) return prev;
      return { ...prev, departmentId: departmentIdFromCatalog };
    });
    setBasicErrors((prev) => {
      if (!prev?.departmentId) return prev;
      return { ...prev, departmentId: "" };
    });
  }, [selectedDepartmentId]);
  const handleTabChange = () => {
    // Intentionally blocked: tab navigation is controlled via Next/Back only.
  };
  const handleBrowse = async (event) => {
    const file = event?.target?.files?.[0];
    if (!file) return;
    const readSequence = manifestReadSequenceRef.current + 1;
    manifestReadSequenceRef.current = readSequence;
    setManifestFileName(file.name);
    setManifestFileContent("");
    setManifestErrors([]);
    setIsManifestFileReading(true);
    try {
      const text = await file.text();
      if (manifestReadSequenceRef.current !== readSequence) return;
      setManifestFileContent(text);
      setManifestData(null);
    } catch {
      if (manifestReadSequenceRef.current !== readSequence) return;
      setManifestFileContent("");
      setManifestData(null);
      setManifestErrors([tr("ppl.registerActivate.manifest.errors.parseFailed", { defaultValue: "Unable to parse JSON manifest file." })]);
    } finally {
      if (manifestReadSequenceRef.current === readSequence) {
        setIsManifestFileReading(false);
      }
    }
  };

  const clearManifest = () => {
    manifestReadSequenceRef.current += 1;
    setManifestFileName("");
    setManifestFileContent("");
    setManifestData(cloneTemplate(activeManifestTemplate));
    setManifestErrors([]);
    setBasicInfo((prev) => ({
      ...INITIAL_BASIC,
      departmentId: String(prev?.departmentId || ""),
    }));
    setBasicErrors({});
    setCapabilityInput("");
    setIsCapabilityInputOpen(false);
    setConnectionDetails(getInitialConnectionDetails(isSkillFlow));
    setConnectionErrors({});
    setConnectionValidationResult({ status: "", statusMessage: "", tools: [], errorLines: [] });
    setValidatedConnectionSignature("");
    setSubmitEnabled(false);
    setValidatedSkillManifest(null);
    setSkillSaveEnabled(false);
    setSavedMcpId(null);
    setSavedMcpContributionId(null);
    setIsMcpSaved(false);
    setWikiFileName("");
    setIsWikiUploaded(false);
    setIsWikiUploading(false);
    setIsSkillSaved(false);
    setIsManifestFileReading(false);
    if (inputRef.current) inputRef.current.value = "";
  };

  const applyManifestToBasic = (manifest) => {
    const domainsFromManifest = Array.isArray(manifest?.domain) ? manifest.domain : [];
    const matchedDomains = domainsFromManifest
      .map((d) => {
        const normalized = String(d || "").trim().toLowerCase();
        const matched = domainApiOptions.find((opt) => String(opt?.domainName || "").trim().toLowerCase() === normalized);
        return matched ? String(matched.domainId) : "";
      })
      .filter(Boolean);
    const manifestCapabilities = getUniqueCapabilities(manifest?.capabilities);
    setBasicInfo((prev) => ({
      ...prev,
      name: String(manifest?.stepName || "").trim(),
      version: String(manifest?.version || "").trim(),
      description: String(manifest?.description || "").trim(),
      domains: matchedDomains,
      // Department must stay bound to Catalog Destination selection, not manifest payload.
      departmentId: prev.departmentId,
      executable:
        isSkillFlow
          ? (
            manifest?.isExecutable === true ||
            String(manifest?.isExecutable ?? "").trim().toLowerCase() === "true"
              ? "yes"
              : manifest?.isExecutable === false ||
                String(manifest?.isExecutable ?? "").trim().toLowerCase() === "false"
                ? "no"
                : INITIAL_BASIC.executable
          )
          : prev.executable,
      capabilities: manifestCapabilities,
    }));
    setBasicErrors((prev) => ({
      ...prev,
      capabilities: getCapabilityLengthError(manifestCapabilities)
        ? tr(isSkillFlow ? "ppl.registerActivate.skill.basic.errors.capabilityMaxLength" : "ppl.registerActivate.mcp.basic.errors.capabilityMaxLength", { defaultValue: "Each capability must be 50 characters or less." })
        : "",
    }));
  };

  const applyManifestToConnectionDetails = (manifest) => {
    const connection = isSkillFlow ? (manifest?.skill_connection || {}) : (manifest?.mcp_connection || {});
    const auth = connection?.authentication || {};
    const authType = String(auth?.type || "none").trim().toLowerCase() || "none";
    const bearer = auth?.options?.bearer || {};
    const apiKey = auth?.options?.api_key || {};
    const basic = auth?.options?.basic || {};
    const oauth2 = auth?.options?.oauth2 || {};
    const headersRaw = isSkillFlow ? connection?.request_headers : connection?.custom_headers;
    const customHeaders = Array.isArray(headersRaw) && headersRaw.length
      ? headersRaw.map((item) => ({ key: String(item?.key || ""), value: String(item?.value || "") }))
      : [{ key: "", value: "" }];
    const environment = isSkillFlow && Array.isArray(connection?.configuration?.environment) && connection.configuration.environment.length
      ? connection.configuration.environment.map((item) => ({ key: String(item?.key || ""), value: String(item?.value || "") }))
      : [{ key: "", value: "" }];
    const settings = connection?.configuration?.settings || {};
    const resolvedEndpoint = (() => {
      if (!isSkillFlow) return String(connection?.endpoint || "").trim();
      const endpoints = Array.isArray(connection?.endpoints) ? connection.endpoints : [];
      const invokeEndpoint = endpoints.find((item) => item && item.invoke != null);
      return String(invokeEndpoint?.invoke || connection?.endpoint || "").trim();
    })();
    const skillEndpoints = Array.isArray(connection?.endpoints) ? connection.endpoints : [];
    const invokeEndpointDetails = skillEndpoints.find((item) => item && item.invoke != null) || {};
    const healthEndpointDetails = skillEndpoints.find((item) => item && item.health != null) || {};
    const discoveryEndpointDetails = skillEndpoints.find((item) => item && item.discovery != null) || {};
    const baseUrlFromEndpoints = skillEndpoints
      .map((item) => String(item?.url || "").trim())
      .find(Boolean);
    const manifestTransport = String(isSkillFlow ? (connection?.request_protocol || "") : (connection?.transport || "")).trim().toLowerCase();
    const resolvedTransport = isSkillFlow
      ? (SKILL_REQUEST_PROTOCOL_OPTIONS.includes(manifestTransport) ? manifestTransport : DEFAULT_SKILL_REQUEST_PROTOCOL)
      : (MCP_TRANSPORT_OPTIONS.includes(manifestTransport) ? manifestTransport : DEFAULT_MCP_TRANSPORT);
    const normalizedInvokeMethod = String(invokeEndpointDetails?.method || "POST").trim().toUpperCase();
    const normalizedHealthMethod = String(healthEndpointDetails?.method || "GET").trim().toUpperCase();
    const normalizedDiscoveryMethod = String(discoveryEndpointDetails?.method || "GET").trim().toUpperCase();
    const inputSchemaFromManifest = isSkillFlow ? stringifyJsonForEditor(manifest?.input_schema) : "";
    const outputSchemaFromManifest = isSkillFlow ? stringifyJsonForEditor(manifest?.output_schema) : "";
    setConnectionDetails((prev) => ({
      ...prev,
      endpoint: resolvedEndpoint || "",
      baseUrl: String(connection?.base_url || connection?.baseUrl || baseUrlFromEndpoints || "").trim(),
      transport: resolvedTransport,
      invokeEndpoint: String(invokeEndpointDetails?.invoke || "").trim(),
      invokeMethod: SKILL_INVOKE_METHOD_OPTIONS.includes(normalizedInvokeMethod) ? normalizedInvokeMethod : "POST",
      inputSchema: inputSchemaFromManifest,
      outputSchema: outputSchemaFromManifest,
      healthEndpoint: String(healthEndpointDetails?.health || "").trim(),
      healthMethod: SKILL_HEALTH_DISCOVERY_METHOD_OPTIONS.includes(normalizedHealthMethod) ? normalizedHealthMethod : "GET",
      discoveryEndpoint: String(discoveryEndpointDetails?.discovery || "").trim(),
      discoveryMethod: SKILL_HEALTH_DISCOVERY_METHOD_OPTIONS.includes(normalizedDiscoveryMethod) ? normalizedDiscoveryMethod : "GET",
      authType: !isSkillFlow && isPinkfishOnlyCatalogSelection ? "bearer" : authType,
      apiKeyHeader: String(apiKey?.header || "X-API-Key"),
      bearerEnvKey: String(bearer?.env_key || bearer?.token_env || ""),
      apiKeyEnv: String(apiKey?.api_key || apiKey?.key_env || ""),
      basicUsernameEnv: String(basic?.username || basic?.username_env || ""),
      basicPasswordEnv: String(basic?.password || basic?.password_env || ""),
      oauth2TokenEndpoint: String(oauth2?.token_endpoint || ""),
      oauth2ClientIdEnv: String(oauth2?.client_id_env || ""),
      oauth2ClientSecretEnv: String(oauth2?.client_secret_env || ""),
      oauth2Scopes: Array.isArray(oauth2?.scopes) ? oauth2.scopes.map((scope) => String(scope || "").trim()).filter(Boolean) : [],
      oauth2ScopeInput: "",
      customHeaders,
      environment,
      settings: {
        connectionTimeout: settings?.connection_timeout != null ? String(settings.connection_timeout) : "",
        requestTimeout: settings?.request_timeout != null ? String(settings.request_timeout) : "",
        retryAttempts: settings?.retry_attempts != null ? String(settings.retry_attempts) : "",
        retryDelay: settings?.retry_delay != null ? String(settings.retry_delay) : "",
        maxConnections: settings?.max_connections != null ? String(settings.max_connections) : "",
      },
    }));
  };

  const handleLoadManifest = () => {
    if (isManifestFileReading) {
      setManifestErrors([
        tr("ppl.registerActivate.manifest.errors.fileStillLoading", {
          defaultValue: "Selected manifest is still loading. Please wait and try again.",
        }),
      ]);
      return;
    }
    if (!manifestFileContent) {
      setManifestErrors([tr("ppl.registerActivate.manifest.errors.noFileSelected", { defaultValue: "Please browse a manifest file before loading." })]);
      return;
    }
    try {
      const parsed = removeManifestCommentKeys(JSON.parse(stripJsonComments(manifestFileContent)));
      if (!isSubsetOfTemplate(activeManifestTemplate, parsed, { allowFlexibleSchemaProperties: isSkillFlow })) {
        setManifestErrors([tr("ppl.registerActivate.manifest.errors.invalidSubset", { defaultValue: "Uploaded manifest is not a valid subset of template manifest." })]);
        return;
      }
      setBasicInfo((prev) => ({
        ...INITIAL_BASIC,
        departmentId: String(prev?.departmentId || ""),
      }));
      setBasicErrors({});
      setCapabilityInput("");
      setIsCapabilityInputOpen(false);
      setConnectionDetails(getInitialConnectionDetails(isSkillFlow));
      setConnectionErrors({});
      setConnectionValidationResult({ status: "", statusMessage: "", tools: [], errorLines: [] });
      setValidatedConnectionSignature("");
      setSubmitEnabled(false);
      setValidatedSkillManifest(null);
      setSkillSaveEnabled(false);
      setIsSkillSaved(false);
      setManifestData(parsed);
      setManifestErrors([]);
      applyManifestToBasic(parsed);
      applyManifestToConnectionDetails(parsed);
      setActiveTab("basic");
    } catch {
      setManifestErrors([tr("ppl.registerActivate.manifest.errors.parseFailed", { defaultValue: "Unable to parse JSON manifest file." })]);
    }
  };

  const validateBasic = () => {
    const errors = {};
    const basicNameLabel = isSkillFlow
      ? tr("ppl.registerActivate.skill.basic.name", { defaultValue: "Skill Name" })
      : tr("ppl.registerActivate.mcp.basic.name", { defaultValue: "MCP Name" });
    if (!basicInfo.name.trim()) {
      errors.name = isSkillFlow
        ? tr("ppl.registerActivate.skill.basic.errors.nameRequired", { defaultValue: "Skill Name is required." })
        : tr("ppl.registerActivate.mcp.basic.errors.nameRequired", { defaultValue: "MCP Name is required." });
    } else {
      const namePatternError = getBasicNamePatternError(basicInfo.name, basicNameLabel);
      if (namePatternError) {
        errors.name = namePatternError;
      }
    }
    if (!basicInfo.version.trim()) errors.version = tr("ppl.registerActivate.mcp.basic.errors.versionRequired", { defaultValue: "Version is required." });
    else if (!/^\d+\.\d+\.\d+$/.test(basicInfo.version.trim())) errors.version = tr("ppl.registerActivate.mcp.basic.errors.versionFormat", { defaultValue: "Version must be in format 1.0.0." });
    if (!basicInfo.description.trim()) errors.description = tr("ppl.registerActivate.mcp.basic.errors.descriptionRequired", { defaultValue: "Description is required." });
    else if (basicInfo.description.trim().length < 300) errors.description = tr("ppl.registerActivate.mcp.basic.errors.descriptionMin", { defaultValue: "Description must be at least 300 characters." });
    if (!basicInfo.domains.length) errors.domains = tr("ppl.registerActivate.mcp.basic.errors.domainRequired", { defaultValue: "Select at least one domain." });
    if (!basicInfo.departmentId) errors.departmentId = tr("ppl.registerActivate.mcp.basic.errors.departmentRequired", { defaultValue: "Department is required." });
    if (!basicInfo.capabilities.length) {
      errors.capabilities = tr(isSkillFlow ? "ppl.registerActivate.skill.basic.errors.capabilitiesRequired" : "ppl.registerActivate.mcp.basic.errors.capabilitiesRequired", { defaultValue: "Add at least one capability." });
    } else {
      const hasCapabilityLengthError = getCapabilityLengthError(basicInfo.capabilities);
      if (hasCapabilityLengthError) {
        errors.capabilities = tr(isSkillFlow ? "ppl.registerActivate.skill.basic.errors.capabilityMaxLength" : "ppl.registerActivate.mcp.basic.errors.capabilityMaxLength", { defaultValue: "Each capability must be 50 characters or less." });
      }
    }
    setBasicErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleBack = () => {
    const index = flowTabs.indexOf(activeTab);
    if (index <= 0) {
      onExitStep?.();
      return;
    }
    setActiveTab(flowTabs[index - 1]);
  };

  const handleNext = () => {
    if (activeTab === "technical") {
      setActiveTab("basic");
      return;
    }
    if (activeTab === "basic") {
      if (!validateBasic()) return;
      setActiveTab("connection-details");
      return;
    }
    if (activeTab === "connection-details") {
      if (!validateConnectionDetails({ skipOAuth2Scopes: true })) return;
      setActiveTab("validate-connection");
      return;
    }
    if (!isSkillFlow && activeTab === "validate-connection" && isMcpSaved) {
      setActiveTab("catalog-policy");
    }
  };

  const validateConnectionDetails = ({ skipOAuth2Scopes = false } = {}) => {
    const errors = {};
    const required = (value) => String(value || "").trim().length > 0;
    const nonNegativeNumber = (value) => {
      if (!required(value)) return false;
      const parsed = Number(value);
      return Number.isFinite(parsed) && parsed >= 0;
    };
    if (!isSkillFlow && !required(connectionDetails.endpoint)) {
      errors.endpoint = tr("ppl.registerActivate.mcp.connectionDetails.errors.endpointRequired", {
        defaultValue: "Endpoint is required.",
      });
    }
    if (isSkillFlow && !required(connectionDetails.baseUrl)) {
      errors.baseUrl = tr("ppl.registerActivate.skill.connectionDetails.errors.baseUrlRequired", {
        defaultValue: "Base URL is required.",
      });
    }
    if (!required(connectionDetails.transport)) {
      errors.transport = tr("ppl.registerActivate.mcp.connectionDetails.errors.transportRequired", {
        defaultValue: "Transport is required.",
      });
    }
    if (isSkillFlow) {
      const executable = isExecutableSkill(basicInfo.executable);
      const parseIntegerValue = (value) => {
        const normalized = String(value ?? "").trim();
        if (!normalized) return null;
        if (!/^-?\d+$/.test(normalized)) return Number.NaN;
        return Number.parseInt(normalized, 10);
      };
      const validateIntegerRange = (value, min, max, label, unit = "") => {
        const parsed = parseIntegerValue(value);
        if (parsed == null) {
          return `${label} is required.`;
        }
        if (!Number.isFinite(parsed)) {
          return `${label} must be an integer${unit ? ` (${unit})` : ""}.`;
        }
        if (parsed < min || parsed > max) {
          return `${label} must be between ${min} and ${max}${unit ? ` ${unit}` : ""}.`;
        }
        return "";
      };
      const hasInvokeEndpoint = required(connectionDetails.invokeEndpoint);
      const hasHealthEndpoint = required(connectionDetails.healthEndpoint);
      const hasDiscoveryEndpoint = required(connectionDetails.discoveryEndpoint);
      if (!hasHealthEndpoint) {
        errors.healthEndpoint = tr("ppl.registerActivate.skill.connectionDetails.errors.healthEndpointRequired", {
          defaultValue: "Health Endpoint is required.",
        });
      }
      if (!required(connectionDetails.healthMethod)) {
        errors.healthMethod = tr("ppl.registerActivate.skill.connectionDetails.errors.healthMethodRequired", {
          defaultValue: "Health Method is required.",
        });
      }
      if (!hasDiscoveryEndpoint) {
        errors.discoveryEndpoint = tr("ppl.registerActivate.skill.connectionDetails.errors.discoveryEndpointRequired", {
          defaultValue: "Discovery Endpoint is required.",
        });
      }
      if (!required(connectionDetails.discoveryMethod)) {
        errors.discoveryMethod = tr("ppl.registerActivate.skill.connectionDetails.errors.discoveryMethodRequired", {
          defaultValue: "Discovery Method is required.",
        });
      }
      if (executable && !hasInvokeEndpoint) {
        errors.invokeEndpoint = tr("ppl.registerActivate.skill.connectionDetails.errors.invokeEndpointRequired", {
          defaultValue: "Invoke Endpoint is required.",
        });
      }
      if (executable && !required(connectionDetails.invokeMethod)) {
        errors.invokeMethod = tr("ppl.registerActivate.skill.connectionDetails.errors.invokeMethodRequired", {
          defaultValue: "Invoke Method is required.",
        });
      }
      const invokeMethod = String(connectionDetails.invokeMethod || "").trim().toUpperCase();
      const inputSchemaRequired = executable && invokeMethod === "POST";
      const outputSchemaRequired = executable && (invokeMethod === "GET" || invokeMethod === "POST");
      const inputSchemaError = validateSkillSchemaText({
        text: connectionDetails.inputSchema,
        schemaName: "Input Schema",
        required: inputSchemaRequired,
        requireRequiredProperties: true,
      });
      const outputSchemaError = validateSkillSchemaText({
        text: connectionDetails.outputSchema,
        schemaName: "Output Schema",
        required: outputSchemaRequired,
        requireRequiredProperties: false,
      });
      if (inputSchemaError) {
        errors.inputSchema = inputSchemaError;
      }
      if (outputSchemaError) {
        errors.outputSchema = outputSchemaError;
      }
      const connectionTimeoutError = validateIntegerRange(
        connectionDetails?.settings?.connectionTimeout,
        1,
        30,
        "Connection Timeout",
        "seconds"
      );
      const requestTimeoutError = validateIntegerRange(
        connectionDetails?.settings?.requestTimeout,
        1,
        30,
        "Request Timeout",
        "seconds"
      );
      const retryAttemptsError = validateIntegerRange(
        connectionDetails?.settings?.retryAttempts,
        0,
        5,
        "Retry Attempts"
      );
      const retryDelayError = validateIntegerRange(
        connectionDetails?.settings?.retryDelay,
        0,
        10,
        "Retry Delay",
        "seconds"
      );
      const maxConnectionsError = validateIntegerRange(
        connectionDetails?.settings?.maxConnections,
        1,
        10,
        "Max Connections"
      );
      if (connectionTimeoutError) errors.connectionTimeout = connectionTimeoutError;
      if (requestTimeoutError) errors.requestTimeout = requestTimeoutError;
      if (retryAttemptsError) errors.retryAttempts = retryAttemptsError;
      if (retryDelayError) errors.retryDelay = retryDelayError;
      if (maxConnectionsError) errors.maxConnections = maxConnectionsError;
    }
    if (!required(connectionDetails.authType)) {
      errors.authType = tr("ppl.registerActivate.mcp.connectionDetails.errors.authTypeRequired", {
        defaultValue: "Authentication type is required.",
      });
    }

    if (connectionDetails.authType === "bearer") {
      if (!required(connectionDetails.bearerEnvKey)) {
        errors.bearerEnvKey = tr("ppl.registerActivate.mcp.connectionDetails.errors.bearerEnvKeyRequired", {
          defaultValue: "Env Key is required.",
        });
      }
    }
    if (connectionDetails.authType === "api_key") {
      if (!required(connectionDetails.apiKeyHeader)) {
        errors.apiKeyHeader = tr("ppl.registerActivate.mcp.connectionDetails.errors.apiKeyHeaderRequired", {
          defaultValue: "Header is required.",
        });
      }
      if (!required(connectionDetails.apiKeyEnv)) {
        errors.apiKeyEnv = tr("ppl.registerActivate.mcp.connectionDetails.errors.apiKeyEnvRequired", {
          defaultValue: "Key Env is required.",
        });
      }
    }
    if (connectionDetails.authType === "basic") {
      if (!required(connectionDetails.basicUsernameEnv)) {
        errors.basicUsernameEnv = tr("ppl.registerActivate.mcp.connectionDetails.errors.basicUsernameRequired", {
          defaultValue: "Username Env is required.",
        });
      }
      if (!required(connectionDetails.basicPasswordEnv)) {
        errors.basicPasswordEnv = tr("ppl.registerActivate.mcp.connectionDetails.errors.basicPasswordRequired", {
          defaultValue: "Password Env is required.",
        });
      }
    }
    if (connectionDetails.authType === "oauth2") {
      if (!required(connectionDetails.oauth2TokenEndpoint)) {
        errors.oauth2TokenEndpoint = tr("ppl.registerActivate.mcp.connectionDetails.errors.oauth2TokenEndpointRequired", {
          defaultValue: "Token Endpoint is required.",
        });
      }
      if (!required(connectionDetails.oauth2ClientIdEnv)) {
        errors.oauth2ClientIdEnv = tr("ppl.registerActivate.mcp.connectionDetails.errors.oauth2ClientIdRequired", {
          defaultValue: "Client Id is required.",
        });
      }
      if (!required(connectionDetails.oauth2ClientSecretEnv)) {
        errors.oauth2ClientSecretEnv = tr("ppl.registerActivate.mcp.connectionDetails.errors.oauth2ClientSecretRequired", {
          defaultValue: "Client Secret is required.",
        });
      }
      if (!skipOAuth2Scopes && (!Array.isArray(connectionDetails.oauth2Scopes) || connectionDetails.oauth2Scopes.length === 0)) {
        errors.oauth2Scopes = tr("ppl.registerActivate.mcp.connectionDetails.errors.oauth2ScopesRequired", {
          defaultValue: "Add at least one scope.",
        });
      }
    }

    setConnectionErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const updatePair = (listKey, index, field, value) => {
    setConnectionDetails((prev) => {
      const nextList = [...prev[listKey]];
      nextList[index] = { ...nextList[index], [field]: value };
      return { ...prev, [listKey]: nextList };
    });
  };
  const addPair = (listKey) => {
    setConnectionDetails((prev) => ({ ...prev, [listKey]: [...prev[listKey], { key: "", value: "" }] }));
  };
  const removePair = (listKey, index) => {
    setConnectionDetails((prev) => {
      const nextList = prev[listKey].filter((_, i) => i !== index);
      return { ...prev, [listKey]: nextList.length ? nextList : [{ key: "", value: "" }] };
    });
  };
  const addScope = () => {
    const value = String(connectionDetails.oauth2ScopeInput || "").trim();
    if (!value) return;
    setConnectionDetails((prev) => ({
      ...prev,
      oauth2Scopes: prev.oauth2Scopes.includes(value) ? prev.oauth2Scopes : [...prev.oauth2Scopes, value],
      oauth2ScopeInput: "",
    }));
  };
  const removeScope = (scope) => {
    setConnectionDetails((prev) => ({
      ...prev,
      oauth2Scopes: prev.oauth2Scopes.filter((item) => item !== scope),
    }));
  };
  const buildAuthDetailsPayload = () => {
    if (connectionDetails.authType === "bearer") {
      return {
        header: "Authorization",
        prefix: "Bearer",
        token: connectionDetails.bearerEnvKey,
      };
    }
    if (connectionDetails.authType === "api_key") {
      return {
        header: connectionDetails.apiKeyHeader,
        api_key: connectionDetails.apiKeyEnv,
      };
    }
    if (connectionDetails.authType === "basic") {
      return {
        username: connectionDetails.basicUsernameEnv,
        password: connectionDetails.basicPasswordEnv,
      };
    }
    if (connectionDetails.authType === "oauth2") {
      return {
        token_endpoint: connectionDetails.oauth2TokenEndpoint,
        client_id: connectionDetails.oauth2ClientIdEnv,
        client_secret: connectionDetails.oauth2ClientSecretEnv,
        scopes: [...connectionDetails.oauth2Scopes],
      };
    }
    return {};
  };
  const buildRequestHeadersPairsPayload = () =>
    connectionDetails.customHeaders
      .map((item) => ({
        key: String(item?.key || "").trim(),
        value: String(item?.value || "").trim(),
      }))
      .filter((item) => item.key && item.value);
  const parsePositiveFloatOrNull = (value) => {
    const parsed = Number.parseFloat(String(value ?? "").trim());
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  };
  const parsePositiveIntOrNull = (value) => {
    const parsed = Number.parseInt(String(value ?? "").trim(), 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  };
  const parseNonNegativeIntOrNull = (value) => {
    const parsed = Number.parseInt(String(value ?? "").trim(), 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  };
  const buildConnectionSettingsPayload = () => {
    const timeout = parsePositiveFloatOrNull(connectionDetails.settings.connectionTimeout);
    const sseReadTimeout = parsePositiveFloatOrNull(connectionDetails.settings.requestTimeout);
    const retryAttempts = parseNonNegativeIntOrNull(connectionDetails.settings.retryAttempts);
    const retryDelay = parseNonNegativeIntOrNull(connectionDetails.settings.retryDelay);
    const maxConnections = parsePositiveIntOrNull(connectionDetails.settings.maxConnections);
    return {
      ...(timeout != null ? { timeout } : {}),
      ...(sseReadTimeout != null ? { sse_read_timeout: sseReadTimeout } : {}),
      ...(retryAttempts != null ? { retry_attempts: retryAttempts } : {}),
      ...(retryDelay != null ? { retry_delay: retryDelay } : {}),
      ...(maxConnections != null ? { max_connections: maxConnections } : {}),
    };
  };
  const handleValidateConnection = async () => {
    if (!validateConnectionDetails({ skipOAuth2Scopes: true })) return;
    setSubmitEnabled(false);
    if (isSkillFlow) {
      setSkillSaveEnabled(false);
      setIsSkillSaved(false);
    }
    setConnectionValidationResult({ status: "", statusMessage: "", tools: [], errorLines: [] });
    if (isSkillFlow) {
      setValidatedSkillManifest(null);
      try {
        const sanitizedSkillManifest = sanitizeSkillManifestForSecretPayloads(finalManifestPayload || {});
        const encodedSkillAuthDetails = encodeObjectToBase64(buildAuthDetailsPayload());
        const encodedSkillRequestHeaders = encodeObjectToBase64(buildRequestHeadersPairsPayload());
        const response = await runValidateDeployedSkillContribution({
          variables: {
            manifest: JSON.stringify(sanitizedSkillManifest),
            authDetails: encodedSkillAuthDetails,
            requestHeaders: encodedSkillRequestHeaders,
          },
        });
        const payload = response?.data?.validateDeployedSkillContribution;
        const validationResult = String(payload?.result || "").trim().toUpperCase();
        const violations = Array.isArray(payload?.violations) ? payload.violations : [];
        const violationMessages = violations
          .map((violation) => {
            const section = String(violation?.section || "").trim();
            const message = String(violation?.message || "").trim();
            return [section, message].filter(Boolean).join(" - ");
          })
          .filter(Boolean)
          ;
        const successMessage = getLocalizedSkillValidationSuccessMessage(payload?.statusMessage, tr);
        const failedMessage = violationMessages[0] || String(payload?.statusMessage || "").trim() || tr(
          "ppl.registerActivate.skill.validate.failedDesc",
          { defaultValue: "Skill validation failed." }
        );
        if (validationResult === "PASS") {
          const validatedSkillId = Number.parseInt(String(payload?.skillId ?? ""), 10);
          if (Number.isFinite(validatedSkillId) && validatedSkillId > 0) {
            setSavedSkillId(validatedSkillId);
          }
          const responseManifest = payload?.manifest;
          const parsedValidatedManifest = parseManifestFromValidation(responseManifest);
          if (parsedValidatedManifest) {
            setManifestData(parsedValidatedManifest);
          }
          setValidatedSkillManifest(responseManifest ?? null);
          setValidatedConnectionSignature(buildConnectionValidationSignature(connectionDetails, basicInfo, true));
          setSkillSaveEnabled(true);
          setConnectionValidationResult({
            status: "success",
            statusMessage: successMessage,
            tools: [],
            errorLines: [],
          });
          toast({
            title: tr("ppl.registerActivate.skill.validate.successTitle", { defaultValue: "Validation passed" }),
            description: successMessage,
          });
          return;
        }
        setSkillSaveEnabled(false);
        setConnectionValidationResult({
          status: "failed",
          statusMessage: failedMessage,
          tools: [],
          errorLines: violationMessages,
        });
        toast({
          title: tr("ppl.registerActivate.skill.validate.failedTitle", { defaultValue: "Validation failed" }),
          description: failedMessage,
          variant: "destructive",
        });
      } catch (error) {
        const failedMessage = String(error?.message || "").trim() || tr("ppl.registerActivate.skill.validate.failedDesc", {
          defaultValue: "Skill validation failed.",
        });
        setSkillSaveEnabled(false);
        setConnectionValidationResult({
          status: "failed",
          statusMessage: failedMessage,
          tools: [],
          errorLines: [],
        });
        toast({
          title: tr("ppl.registerActivate.skill.validate.failedTitle", { defaultValue: "Validation failed" }),
          description: failedMessage,
          variant: "destructive",
        });
      }
      return;
    }
    if (isStaticMode) {
      const toolDetails = normalizeToolDetails(manifestData?.tools || []);
      setValidatedConnectionSignature(buildConnectionValidationSignature(connectionDetails));
      setSubmitEnabled(true);
      setConnectionValidationResult({
        status: "success",
        statusMessage: tr("ppl.registerActivate.mcp.validateConnection.staticSuccess", {
          defaultValue: "Connection validated (static mode). API integration will be added later.",
        }),
        tools: toolDetails,
      });
      toast({
        title: tr("ppl.registerActivate.mcp.validateConnection.successTitle", { defaultValue: "Connection validated" }),
        description: tr("ppl.registerActivate.mcp.validateConnection.staticSuccess", {
          defaultValue: "Connection validated (static mode). API integration will be added later.",
        }),
      });
      return;
    }
    try {
      const encodedMcpAuthDetails = encodeObjectToBase64(buildAuthDetailsPayload());
      const requestHeadersPayload = buildRequestHeadersPairsPayload();
      const encodedMcpRequestHeaders = requestHeadersPayload.length ? encodeObjectToBase64(requestHeadersPayload) : "";
      const response = await runValidateDeployedMcpContribution({
        variables: {
          authenticationType: connectionDetails.authType,
          mcpName: String(basicInfo.name || "deployed-mcp").trim(),
          transport: String(connectionDetails.transport || "").trim(),
          url: String(connectionDetails.endpoint || "").trim(),
          lang:selectedLanguage,
          authDetails: encodedMcpAuthDetails,
          requestHeaders: encodedMcpRequestHeaders,
          connectionSettings: buildConnectionSettingsPayload(),
        },
      });
      const payload = response?.data?.validateDeployedMcpContribution;
      const status = String(payload?.status || "").trim().toLowerCase();
      const statusMessage = String(payload?.statusMessage || "").trim();
      const toolDetailsRaw = payload?.data?.toolDetails;
      const toolDetails = normalizeToolDetails(toolDetailsRaw);
      const isSuccess = ["success", "passed", "ok", "true", "200"].includes(status);
      if (isSuccess) {
        setManifestData((prev) => ({
          ...(prev || {}),
          tools: toolDetails,
        }));
        setValidatedConnectionSignature(buildConnectionValidationSignature(connectionDetails));
        setSubmitEnabled(true);
        setConnectionValidationResult({
          status,
          statusMessage,
          tools: toolDetails,
        });
        toast({
          title: tr("ppl.registerActivate.mcp.validateConnection.successTitle", { defaultValue: "Connection validated" }),
          description: statusMessage || tr("ppl.registerActivate.mcp.validateConnection.successDesc", { defaultValue: "MCP connection validation succeeded." }),
        });
        return;
      }
      setConnectionValidationResult({
        status,
        statusMessage: statusMessage || tr("ppl.registerActivate.mcp.validateConnection.failedDesc", { defaultValue: "Connection validation failed." }),
        tools: [],
      });
      setValidatedConnectionSignature(buildConnectionValidationSignature(connectionDetails));
      setSubmitEnabled(false);
      toast({
        title: tr("ppl.registerActivate.mcp.validateConnection.failedTitle", { defaultValue: "Validation failed" }),
        description: statusMessage || tr("ppl.registerActivate.mcp.validateConnection.failedDesc", { defaultValue: "Connection validation failed." }),
        variant: "destructive",
      });
    } catch (error) {
      const fallbackMessage = tr("ppl.registerActivate.mcp.validateConnection.failedDesc", { defaultValue: "Connection validation failed." });
      setConnectionValidationResult({
        status: "failed",
        statusMessage: String(error?.message || "").trim() || fallbackMessage,
        tools: [],
      });
      setValidatedConnectionSignature(buildConnectionValidationSignature(connectionDetails));
      setSubmitEnabled(false);
      toast({
        title: tr("ppl.registerActivate.mcp.validateConnection.failedTitle", { defaultValue: "Validation failed" }),
        description: String(error?.message || "").trim() || fallbackMessage,
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    if (!validatedConnectionSignature) return;
    const currentSignature = buildConnectionValidationSignature(connectionDetails, basicInfo, isSkillFlow);
    if (currentSignature === validatedConnectionSignature) return;
    setSubmitEnabled(false);
    setConnectionValidationResult({ status: "", statusMessage: "", tools: [], errorLines: [] });
    if (isSkillFlow) {
      setSkillSaveEnabled(false);
      setIsSkillSaved(false);
      setValidatedSkillManifest(null);
    }
    setValidatedConnectionSignature("");
  }, [connectionDetails, basicInfo, isSkillFlow, validatedConnectionSignature]);

  useEffect(() => {
    setManifestData((prev) => {
      if (!prev || typeof prev !== "object") return prev;
      if (isSkillFlow) {
        const existingSkillConnection =
          prev?.skill_connection && typeof prev.skill_connection === "object" && !Array.isArray(prev.skill_connection)
            ? prev.skill_connection
            : {};
        const executable = isExecutableSkill(basicInfo.executable);
        const invokeEndpointPath = String(connectionDetails.invokeEndpoint || "").trim();
        const healthEndpointPath = String(connectionDetails.healthEndpoint || "").trim();
        const discoveryEndpointPath = String(connectionDetails.discoveryEndpoint || "").trim();
        const resolvedBaseUrl = String(connectionDetails.baseUrl || "").trim();
        const dynamicEndpoints = [
          {
            health: healthEndpointPath,
            url: resolvedBaseUrl,
            method: String(connectionDetails.healthMethod || "GET").trim().toUpperCase(),
          },
          {
            discovery: discoveryEndpointPath,
            url: resolvedBaseUrl,
            method: String(connectionDetails.discoveryMethod || "GET").trim().toUpperCase(),
          },
          executable
            ? {
              invoke: invokeEndpointPath,
              url: resolvedBaseUrl,
              method: String(connectionDetails.invokeMethod || "POST").trim().toUpperCase(),
            }
            : {
              invoke: "",
              url: "",
              method: "",
            },
        ];
        const parsedInputSchema = parseSchemaDraft(connectionDetails.inputSchema);
        const parsedOutputSchema = parseSchemaDraft(connectionDetails.outputSchema);
        return {
          ...prev,
          ...(parsedInputSchema !== null ? { input_schema: parsedInputSchema } : {}),
          ...(parsedOutputSchema !== null ? { output_schema: parsedOutputSchema } : {}),
          skill_connection: {
            ...existingSkillConnection,
            base_url: resolvedBaseUrl,
            endpoints: dynamicEndpoints,
            request_protocol: String(connectionDetails.transport || DEFAULT_SKILL_REQUEST_PROTOCOL).trim().toUpperCase(),
            authentication: {
              ...(existingSkillConnection?.authentication || {}),
              type: connectionDetails.authType,
              options:
                existingSkillConnection?.authentication?.options &&
                typeof existingSkillConnection.authentication.options === "object" &&
                !Array.isArray(existingSkillConnection.authentication.options)
                  ? existingSkillConnection.authentication.options
                  : {},
            },
            request_headers: connectionDetails.customHeaders.map((item) => ({
              key: String(item?.key || ""),
              value: String(item?.value || ""),
            })),
            configuration: {
              ...(existingSkillConnection?.configuration || {}),
              settings: {
                connection_timeout: Number.parseFloat(connectionDetails.settings.connectionTimeout || "0") || 0,
                request_timeout: Number.parseFloat(connectionDetails.settings.requestTimeout || "0") || 0,
                retry_attempts: Number.parseInt(connectionDetails.settings.retryAttempts || "0", 10) || 0,
                retry_delay: Number.parseInt(connectionDetails.settings.retryDelay || "0", 10) || 0,
                max_connections: Number.parseInt(connectionDetails.settings.maxConnections || "0", 10) || 0,
              },
            },
          },
        };
      }
      return {
        ...prev,
        mcp_connection: {
          ...(prev.mcp_connection || {}),
          endpoint: connectionDetails.endpoint,
          transport: connectionDetails.transport,
          authentication: {
            ...(prev.mcp_connection?.authentication || {}),
            type: connectionDetails.authType,
            options:
              prev?.mcp_connection?.authentication?.options &&
              typeof prev.mcp_connection.authentication.options === "object" &&
              !Array.isArray(prev.mcp_connection.authentication.options)
                ? prev.mcp_connection.authentication.options
                : {},
          },
          custom_headers: connectionDetails.customHeaders.map((item) => ({
            key: String(item?.key || ""),
            value: String(item?.value || ""),
          })),
          configuration: {
            ...(prev.mcp_connection?.configuration || {}),
            settings: {
              connection_timeout: Number.parseFloat(connectionDetails.settings.connectionTimeout || "0") || 0,
              request_timeout: Number.parseFloat(connectionDetails.settings.requestTimeout || "0") || 0,
              retry_attempts: Number.parseInt(connectionDetails.settings.retryAttempts || "0", 10) || 0,
              retry_delay: Number.parseInt(connectionDetails.settings.retryDelay || "0", 10) || 0,
              max_connections: Number.parseInt(connectionDetails.settings.maxConnections || "0", 10) || 0,
            },
          },
        },
      };
    });
  }, [connectionDetails, isSkillFlow, basicInfo.executable]);

  useEffect(() => {
    const selectedDomainNames = basicInfo.domains
      .map((domainId) => domainApiOptions.find((option) => String(option.domainId) === String(domainId))?.domainName)
      .filter(Boolean);
    const selectedDepartmentName = departmentApiOptions.find((option) => String(option.departmentId) === String(basicInfo.departmentId))?.departmentName || "";
    setManifestData((prev) => {
      if (!prev || typeof prev !== "object") return prev;
      if (isSkillFlow) {
        const existingSkillConnection =
          prev?.skill_connection && typeof prev.skill_connection === "object" && !Array.isArray(prev.skill_connection)
            ? prev.skill_connection
            : {};
        return {
          ...prev,
          stepName: String(basicInfo.name || "").trim(),
          description: String(basicInfo.description || "").trim(),
          version: String(basicInfo.version || "").trim(),
          domain: selectedDomainNames,
          department: String(selectedDepartmentName || "").replace(/\//g, " ").trim(),
          capabilities: getUniqueCapabilities(basicInfo.capabilities),
          isExecutable: String(basicInfo.executable || "no").trim().toLowerCase() === "yes",
          skill_connection: existingSkillConnection,
        };
      }
      return {
        ...prev,
        stepName: String(basicInfo.name || "").trim(),
        description: String(basicInfo.description || "").trim(),
        version: String(basicInfo.version || "").trim(),
        domain: selectedDomainNames,
        department: String(selectedDepartmentName || "").replace(/\//g, " ").trim(),
        capabilities: [...basicInfo.capabilities],
      };
    });
  }, [basicInfo, domainApiOptions, departmentApiOptions, isSkillFlow]);

  const resolvedCatalogPayload = useMemo(() => {
    const getCatalogItemsForSection = (section) => {
      if (!section || typeof section !== "object") return [];
      if (Array.isArray(section.catalogItems)) return section.catalogItems;
      if (Array.isArray(section.catalogData)) return section.catalogData;
      if (Array.isArray(section.items)) return section.items;
      return [];
    };
    const catalogIds = [];
    const catalogDataIds = [];
    const catalogCategories = [];
    Object.entries(selectedCatalogMap || {}).forEach(([sectionId, selectedValues]) => {
      if (!Array.isArray(selectedValues) || selectedValues.length === 0) return;
      const section = (catalogData || []).find(
        (catalog) => String(catalog?.catalogId) === String(sectionId || "")
      );
      if (!section) return;
      const sectionNumericId = Number.parseInt(String(sectionId), 10);
      if (Number.isFinite(sectionNumericId)) {
        catalogIds.push(sectionNumericId);
      }
      const sectionItems = getCatalogItemsForSection(section);
      const selectedLabels = [];
      selectedValues.forEach((valueKey) => {
        const valueId = Number.parseInt(String(valueKey || ""), 10);
        if (Number.isFinite(valueId)) {
          catalogDataIds.push(valueId);
        }
        const selectedItem = sectionItems.find(
          (catalogItem) => String(catalogItem?.catalogDataId ?? catalogItem?.id ?? catalogItem?.valueId ?? "") === String(valueKey || "")
        );
        const selectedLabel = String(selectedItem?.catalogDataName ?? selectedItem?.name ?? selectedItem?.label ?? "").trim();
        if (selectedLabel) {
          selectedLabels.push(selectedLabel);
        }
      });
      catalogCategories.push({
        name: String(section?.catalogName || "").trim(),
        values: selectedLabels.filter(Boolean),
      });
    });
    return {
      catalogIds: [...new Set(catalogIds)],
      catalogDataIds: [...new Set(catalogDataIds)],
      catalogCategories: catalogCategories.filter((entry) => entry?.name),
    };
  }, [selectedCatalogMap, catalogData]);
  const isPinkfishOnlyCatalogSelection = useMemo(() => {
    if (isSkillFlow) return false;
    if (resolvedCatalogPayload.catalogIds.length !== 1 || resolvedCatalogPayload.catalogDataIds.length !== 1) return false;
    if (!Array.isArray(resolvedCatalogPayload.catalogCategories) || resolvedCatalogPayload.catalogCategories.length !== 1) return false;
    const [firstCategory] = resolvedCatalogPayload.catalogCategories;
    if (!Array.isArray(firstCategory?.values) || firstCategory.values.length !== 1) return false;
    return String(firstCategory.values[0] || "").trim().toLowerCase() === "pinkfish";
  }, [isSkillFlow, resolvedCatalogPayload]);
  const mcpAuthTypeOptions = useMemo(
    () => (isPinkfishOnlyCatalogSelection ? ["bearer"] : MCP_AUTH_TYPE_OPTIONS),
    [isPinkfishOnlyCatalogSelection]
  );
  const resolvedConnectionAuthType = isPinkfishOnlyCatalogSelection
    ? "bearer"
    : String(connectionDetails.authType || "none").trim().toLowerCase() || "none";
  const finalManifestPayload = useMemo(() => {
    const base =
      manifestData && typeof manifestData === "object"
        ? removeManifestCommentKeys(manifestData)
        : {};
    const { updatedBy: _omitUpdatedBy, last_updated: _omitLegacyLastUpdated, ...baseWithoutUpdatedBy } = base;
    const resolvedCategories =
      Array.isArray(resolvedCatalogPayload.catalogCategories) && resolvedCatalogPayload.catalogCategories.length > 0
        ? resolvedCatalogPayload.catalogCategories
        : Array.isArray(base.category)
          ? base.category
          : [];
    const resolvedPublisher = normalizeContributionUser(user) || normalizeContributionUser(base.publisher);
    const resolvedUpdatedBy = normalizeContributionUser(user);
    const resolvedLastUpdated = String(manifestLastUpdatedAt || base.lastUpdated || base.last_updated || "").trim();
    const composedManifest = {
      ...baseWithoutUpdatedBy,
      publisher: resolvedPublisher,
      last_updated_by: resolvedUpdatedBy,
      lastUpdated: resolvedLastUpdated,
      category: normalizeManifestCategory(resolvedCategories),
      ...(isSkillFlow
        ? {}
        : { tools: Array.isArray(connectionValidationResult.tools) ? connectionValidationResult.tools : [] }),
    };
    if (isSkillFlow) {
      const skillConnection =
        composedManifest?.skill_connection && typeof composedManifest.skill_connection === "object" && !Array.isArray(composedManifest.skill_connection)
          ? composedManifest.skill_connection
          : {};
      const configuration =
        skillConnection?.configuration && typeof skillConnection.configuration === "object" && !Array.isArray(skillConnection.configuration)
          ? skillConnection.configuration
          : {};
      const { environment: _omitEnvironment, ...configurationWithoutEnvironment } = configuration;
      const { environment: _omitTopLevelEnvironment, ...manifestWithoutEnvironment } = composedManifest;
      const composedSkillManifest = {
        ...manifestWithoutEnvironment,
        skill_connection: {
          ...skillConnection,
          configuration: configurationWithoutEnvironment,
        },
      };
      return removeSkillCacheEnabledFromManifest(composedSkillManifest);
    }
    return sanitizeMcpManifestForSecretPayloads(composedManifest);
  }, [manifestData, connectionValidationResult.tools, resolvedCatalogPayload.catalogCategories, user, manifestLastUpdatedAt, isSkillFlow]);
  const finalManifestText = useMemo(() => {
    if (isSkillFlow) {
      const parsedValidatedManifest = parseManifestFromValidation(validatedSkillManifest);
      if (parsedValidatedManifest && typeof parsedValidatedManifest === "object") {
        return JSON.stringify(removeSkillCacheEnabledFromManifest(parsedValidatedManifest), null, 2);
      }
      return typeof validatedSkillManifest === "string" ? validatedSkillManifest : "";
    }
    return JSON.stringify(finalManifestPayload, null, 2);
  }, [finalManifestPayload, isSkillFlow, validatedSkillManifest]);

  useEffect(() => {
    if (!Array.isArray(resolvedCatalogPayload.catalogCategories) || resolvedCatalogPayload.catalogCategories.length === 0) return;
    setManifestData((prev) => {
      if (!prev || typeof prev !== "object") return prev;
      return {
        ...prev,
        category: resolvedCatalogPayload.catalogCategories,
      };
    });
  }, [resolvedCatalogPayload.catalogCategories]);
  useEffect(() => {
    if (!isPinkfishOnlyCatalogSelection) return;
    setConnectionDetails((prev) => {
      if (String(prev?.authType || "").trim().toLowerCase() === "bearer") return prev;
      return { ...prev, authType: "bearer" };
    });
    setConnectionErrors((prev) => {
      if (!prev || typeof prev !== "object") return prev;
      if (!prev.authType) return prev;
      return { ...prev, authType: "" };
    });
  }, [isPinkfishOnlyCatalogSelection]);

  const handleSaveContribution = async ({ advanceToCatalogPolicy = false } = {}) => {
    const nowIso = new Date().toISOString();
    setManifestLastUpdatedAt(nowIso);
    setSubmitDialogOpen(false);
    setIsSubmitting(true);
    if (isStaticMode) {
      toast({
        title: tr("ppl.registerActivate.save.successTitle", { defaultValue: "Contribution saved" }),
        description: tr("ppl.registerActivate.save.staticSuccessDesc", {
          defaultValue: "Saved in static mode. API integration will be added later.",
        }),
      });
      if (typeof onSavedSuccess === "function") {
        onSavedSuccess();
      } else {
        navigate("/ppl-reinv-engineering/register/dashboard");
      }
      setIsSubmitting(false);
      return;
    }
    try {
      const usageFromManifest =
        finalManifestPayload?.usage && typeof finalManifestPayload.usage === "object" && !Array.isArray(finalManifestPayload.usage)
          ? finalManifestPayload.usage
          : {};
      const usageRatingRaw = String(usageFromManifest?.rating ?? "").trim();
      const usageRating = usageRatingRaw.includes("/") ? usageRatingRaw.split("/")[0].trim() : usageRatingRaw;
      const usageTotalRuns = String(usageFromManifest?.total_runs ?? "").trim();
      const authDetailsEncoded = encodeObjectToBase64(buildAuthDetailsPayload());
      const requestHeadersEncoded = encodeObjectToBase64(buildRequestHeadersPairsPayload());
      const skillManifestPayload = isSkillFlow
        ? sanitizeSkillManifestForSecretPayloads(finalManifestPayload)
        : {
          ...finalManifestPayload,
          lastUpdated: nowIso,
        };
      const {
        usage: _omitUsageFromMcpManifest,
        license: manifestLicense,
        ...mcpManifestWithoutUsage
      } = finalManifestPayload || {};
      const mcpUsagePayload = {
        rating: "4.3/5.0",
        total_runs: 0,
      };
      const mcpManifestPayload = {
        ...mcpManifestWithoutUsage,
        ...(manifestLicense !== undefined ? { license: manifestLicense } : {}),
        usage: mcpUsagePayload,
      };
      const response = isSkillFlow
        ? await runSaveSkillContribution({
          variables: {
            manifest: JSON.stringify(skillManifestPayload),
            name: String(basicInfo.name || "").trim() || "Untitled",
            skillType: "deployed",
            version: String(basicInfo.version || "").trim() || "1.0.0",
            capabilities: [...basicInfo.capabilities],
            catalog: resolvedCatalogPayload.catalogIds,
            catalogData: resolvedCatalogPayload.catalogDataIds,
            department: Number.parseInt(String(basicInfo.departmentId || ""), 10),
            description: String(basicInfo.description || "").trim(),
            domain: basicInfo.domains.map((id) => Number.parseInt(String(id), 10)).filter(Number.isFinite),
            executable: Boolean(finalManifestPayload?.isExecutable),
            integrations: Array.isArray(finalManifestPayload?.integration) ? finalManifestPayload.integration : [],
            license: String(finalManifestPayload?.license || ""),
            runtime: String(connectionDetails.transport || ""),
            authDetails: authDetailsEncoded,
            requestHeaders: requestHeadersEncoded,
            usage: JSON.stringify({
              rating: usageRating,
              total_runs: usageTotalRuns,
            }),
          },
        })
        : await runSaveMcpContribution({
          variables: {
            department: Number.parseInt(String(basicInfo.departmentId || ""), 10),
            manifest: JSON.stringify(mcpManifestPayload),
            mcpType: "deployed",
            name: String(basicInfo.name || "").trim(),
            version: String(basicInfo.version || "").trim() || "1.0.0",
            capabilities: [...basicInfo.capabilities],
            catalog: resolvedCatalogPayload.catalogIds,
            catalogData: resolvedCatalogPayload.catalogDataIds,
            description: String(basicInfo.description || "").trim(),
            domain: basicInfo.domains.map((id) => Number.parseInt(String(id), 10)).filter(Number.isFinite),
            integrations: Array.isArray(finalManifestPayload?.integration) ? finalManifestPayload.integration : [],
            license: String(finalManifestPayload?.license || ""),
            publisher: normalizeContributionUser(finalManifestPayload?.publisher) || normalizeContributionUser(user),
            runtime: String(connectionDetails.transport || ""),
            authDetails: authDetailsEncoded,
            updatedBy: normalizeContributionUser(user),
            usage: mcpUsagePayload,
          },
        });
      const payload = isSkillFlow ? response?.data?.saveSkillContribution : response?.data?.saveMcpContribution;
      const ok = isSkillFlow
        ? Number(payload?.statusCode) === 200
        : String(payload?.status || "").toLowerCase() === "success";
      if (!ok) {
        toast({
          title: tr("ppl.registerActivate.save.failedTitle", { defaultValue: "Save failed" }),
          description: getLocalizedSaveErrorMessage(
            payload?.statusDetails,
            payload?.statusMessage,
            tr
          ) || tr("ppl.registerActivate.save.failedDesc", { defaultValue: "Unable to save contribution." }),
          variant: "destructive",
        });
        return;
      }
      toast({
        title: tr("ppl.registerActivate.save.successTitle", { defaultValue: "Contribution saved" }),
        description: payload?.statusMessage || tr("ppl.registerActivate.save.successDesc", { defaultValue: "Contribution saved successfully." }),
      });
      if (isSkillFlow) {
        const nextSkillId = Number.parseInt(String(payload?.skillId ?? ""), 10);
        if (Number.isFinite(nextSkillId) && nextSkillId > 0) {
          setSavedSkillId(nextSkillId);
        }
        setIsSkillSaved(true);
        setSubmitEnabled(true);
        return;
      }
      const mcpDetails = getMcpDetailsFromSavePayload(payload);
      const mcpId = Number.parseInt(
        String(mcpDetails?.id ?? ""),
        10
      );
      if (Number.isFinite(mcpId) && mcpId > 0) {
        setSavedMcpId(mcpId);
      }
      const mcpContributionId = normalizeContributionId(
        mcpDetails?.contributionId
      );
      if (mcpContributionId) {
        setSavedMcpContributionId(mcpContributionId);
      }
      setIsMcpSaved(true);
      setSubmitEnabled(true);
      if (advanceToCatalogPolicy) {
        setActiveTab("catalog-policy");
      }
    } catch (error) {
      toast({
        title: tr("ppl.registerActivate.save.failedTitle", { defaultValue: "Save failed" }),
        description: getLocalizedSaveErrorMessage(error?.details, error?.message, tr) ||
          tr("ppl.registerActivate.save.failedDesc", { defaultValue: "Unable to save contribution." }),
        variant: "destructive",
      });
      if (isSkillFlow) {
        setIsSkillSaved(false);
        setSubmitEnabled(false);
      } else {
        setIsMcpSaved(false);
      }
    } finally {
      setIsSubmitting(false);
    }
  };
  const handleProceedSave = async () => {
    if (!isSkillFlow && submitDialogAction === "review") {
      if (!resolvedMcpId) {
        toast({
          title: tr("ppl.registerActivate.review.failedTitle", { defaultValue: "Submit failed" }),
          description: tr("ppl.registerActivate.mcp.review.missingContributionId", {
            defaultValue: "MCP id is missing. Save contribution before submitting review.",
          }),
          variant: "destructive",
        });
        return;
      }
      setSubmitDialogOpen(false);
      setIsSubmitting(true);
      try {
        const response = await runReviewMcpContribution({
          variables: {
            id: Number(resolvedMcpId),
          },
        });
        const payload = response?.data?.reviewMcpContribution;
        const ok = String(payload?.status || "").trim().toLowerCase() === "success";
        if (!ok) {
          toast({
            title: tr("ppl.registerActivate.review.failedTitle", { defaultValue: "Submit failed" }),
            description:
              String(payload?.statusMessage || "").trim() ||
              tr("ppl.registerActivate.review.failedDesc", { defaultValue: "Unable to submit review." }),
            variant: "destructive",
          });
          return;
        }
        toast({
          title: tr("ppl.registerActivate.review.successTitle", { defaultValue: "Submitted for review" }),
          description:
            String(payload?.statusMessage || "").trim() ||
            tr("ppl.registerActivate.review.successDesc", { defaultValue: "Contribution submitted for review successfully." }),
        });
        if (typeof onSavedSuccess === "function") {
          onSavedSuccess();
        } else {
          navigate("/ppl-reinv-engineering/register/dashboard");
        }
      } catch (error) {
        toast({
          title: tr("ppl.registerActivate.review.failedTitle", { defaultValue: "Submit failed" }),
          description:
            String(error?.message || "").trim() ||
            tr("ppl.registerActivate.review.failedDesc", { defaultValue: "Unable to submit review." }),
          variant: "destructive",
        });
      } finally {
        setIsSubmitting(false);
      }
      return;
    }
    await handleSaveContribution();
  };
  const handleWikiFileBrowse = async (event) => {
    const file = event?.target?.files?.[0];
    if (event?.target) {
      event.target.value = "";
    }
    if (!file) return;
    if (!resolvedMcpContributionId) {
      setWikiFileName("");
      setIsWikiUploaded(false);
      toast({
        title: tr("ppl.registerActivate.catalogPolicy.docs.errors.contributionMissing", { defaultValue: "Save contribution first" }),
        description: tr("ppl.registerActivate.catalogPolicy.docs.errors.contributionMissingDesc", {
          defaultValue: "Contribution ID is required before uploading Wiki documentation.",
        }),
        variant: "destructive",
      });
      return;
    }
    const fileName = String(file?.name || "").trim();
    if (fileName.toLowerCase() !== "wiki.txt") {
      setWikiFileName("");
      setIsWikiUploaded(false);
      if (wikiInputRef.current) wikiInputRef.current.value = "";
      toast({
        title: tr("ppl.registerActivate.catalogPolicy.docs.errors.invalidWikiFile", { defaultValue: "Invalid Wiki file" }),
        description: tr("ppl.registerActivate.catalogPolicy.docs.errors.invalidWikiFileDesc", {
          defaultValue: "Please upload a text file named exactly wiki.txt.",
        }),
        variant: "destructive",
      });
      return;
    }
    setWikiFileName(fileName);
    setIsWikiUploading(true);
    setIsWikiUploaded(false);
    try {
      const wikiText = await file.text();
      const response = await runUploadMcpWiki({
        variables: {
          content: wikiText,
          contributionId: String(resolvedMcpContributionId),
        },
      });
      const payload = response?.data?.uploadMcpWiki;
      const isSuccess = Number(payload?.statusCode) === 200;
      if (!isSuccess) {
        toast({
          title: tr("ppl.registerActivate.catalogPolicy.docs.errors.uploadFailed", { defaultValue: "Wiki upload failed" }),
          description:
            String(payload?.statusMessage || "").trim() ||
            String(payload?.statusDetails || "").trim() ||
            tr("ppl.registerActivate.catalogPolicy.docs.errors.uploadFailedDesc", {
              defaultValue: "Unable to upload wiki.txt. Please try again.",
            }),
          variant: "destructive",
        });
        return;
      }
      setIsWikiUploaded(true);
      toast({
        title: tr("ppl.registerActivate.catalogPolicy.docs.uploadSuccess", { defaultValue: "Wiki uploaded successfully" }),
        description:
          String(payload?.statusMessage || "").trim() ||
          tr("ppl.registerActivate.catalogPolicy.docs.uploadSuccessDesc", {
            defaultValue: "wiki.txt has been uploaded.",
          }),
      });
    } catch (error) {
      toast({
        title: tr("ppl.registerActivate.catalogPolicy.docs.errors.uploadFailed", { defaultValue: "Wiki upload failed" }),
        description:
          String(error?.message || "").trim() ||
          tr("ppl.registerActivate.catalogPolicy.docs.errors.uploadFailedDesc", {
            defaultValue: "Unable to upload wiki.txt. Please try again.",
          }),
        variant: "destructive",
      });
    } finally {
      setIsWikiUploading(false);
    }
  };
  const handleSubmitReview = async () => {
    if (!isSkillFlow) return;
    if (!Number.isFinite(resolvedSkillId) || resolvedSkillId <= 0) {
      toast({
        title: tr("ppl.registerActivate.review.failedTitle", { defaultValue: "Submit failed" }),
        description: tr("ppl.registerActivate.skill.review.missingSkillId", {
          defaultValue: "Skill id is missing. Save contribution before submitting review.",
        }),
        variant: "destructive",
      });
      return;
    }
    setIsSubmitting(true);
    try {
      const response = await runReviewSkillContribution({
        variables: { skillId: Number(resolvedSkillId) },
      });
      const payload = response?.data?.reviewSkillContribution;
      if (Number(payload?.statusCode) !== 200) {
        toast({
          title: tr("ppl.registerActivate.review.failedTitle", { defaultValue: "Submit failed" }),
          description:
            String(payload?.statusDetails || "").trim() ||
            String(payload?.statusMessage || "").trim() ||
            tr("ppl.registerActivate.review.failedDesc", { defaultValue: "Unable to submit review." }),
          variant: "destructive",
        });
        return;
      }
      toast({
        title: tr("ppl.registerActivate.review.successTitle", { defaultValue: "Submitted for review" }),
        description:
          String(payload?.statusMessage || "").trim() ||
          tr("ppl.registerActivate.review.successDesc", { defaultValue: "Contribution submitted for review successfully." }),
      });
      if (typeof onSavedSuccess === "function") {
        onSavedSuccess();
      } else {
        navigate("/ppl-reinv-engineering/register/dashboard?assetType=skill");
      }
    } catch (error) {
      toast({
        title: tr("ppl.registerActivate.review.failedTitle", { defaultValue: "Submit failed" }),
        description:
          String(error?.message || "").trim() ||
          tr("ppl.registerActivate.review.failedDesc", { defaultValue: "Unable to submit review." }),
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className={`grid w-full ${isSkillFlow ? "grid-cols-4" : "grid-cols-5"}`}>
          <TabsTrigger value="technical">{tr("ppl.registerActivate.formTabs.technical", { defaultValue: "Technical" })}</TabsTrigger>
          <TabsTrigger value="basic">{tr("ppl.registerActivate.formTabs.basic", { defaultValue: "Basic Info" })}</TabsTrigger>
          <TabsTrigger value="connection-details">{tr("ppl.registerActivate.formTabs.connectionDetails", { defaultValue: "Connection Details" })}</TabsTrigger>
          <TabsTrigger value="validate-connection">{tr("ppl.registerActivate.formTabs.validateConnection", { defaultValue: "Validate Connection" })}</TabsTrigger>
          {!isSkillFlow ? (
            <TabsTrigger value="catalog-policy">{tr("ppl.registerActivate.formTabs.catalogPolicy", { defaultValue: "Catalog Policy" })}</TabsTrigger>
          ) : null}
        </TabsList>

        <TabsContent value="technical" className="mt-6 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>{tr("ppl.registerActivate.technical.uploadManifest", { defaultValue: "Upload Manifest File" })}</Label>
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  try {
                    const templateUrl = isSkillFlow
                      ? new URL("../../helpers/asset/files/deployedskill-manifest-template.json", import.meta.url)
                      : new URL("../../helpers/asset/files/deployedmcp-manifest-template.json", import.meta.url);
                    const response = await fetch(templateUrl, { cache: "no-cache" });
                    if (!response.ok) throw new Error("Template fetch failed");
                    const templateText = await response.text();
                    const blob = new Blob([templateText], { type: "application/json" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = isSkillFlow ? "deployedskill-manifest-template.json" : "deployedmcp-manifest-template.json";
                    a.click();
                    URL.revokeObjectURL(url);
                  } catch {
                    const blob = new Blob([JSON.stringify(activeManifestTemplate, null, 2)], { type: "application/json" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = isSkillFlow ? "deployedskill-manifest-template.json" : "deployedmcp-manifest-template.json";
                    a.click();
                    URL.revokeObjectURL(url);
                  }
                }}
              >
                {tr("ppl.registerActivate.technical.downloadTemplate", { defaultValue: "Download Manifest Template" })}
              </Button>
            </div>
            <div className="flex items-center justify-center rounded-lg border-2 border-dashed border-border bg-muted/30 p-8">
              <div className="text-center">
                <FileUp className="mx-auto h-10 w-10 text-muted-foreground" />
                <p className="mt-2 text-sm font-medium text-foreground">
                  {tr("ppl.registerActivate.technical.dropHere", { defaultValue: "Drop your manifest.json here" })}
                </p>
                <div className="mt-4 flex items-center justify-center gap-2">
                  <input ref={inputRef} type="file" accept=".json,application/json" className="hidden" onChange={handleBrowse} id="mcp-manifest-upload" />
                  <Button variant="outline" size="sm" onClick={() => document.getElementById("mcp-manifest-upload")?.click()}>
                    {tr("ppl.registerActivate.technical.browseFile", { defaultValue: "Browse File" })}
                  </Button>
                  {manifestFileName && (
                    <Button variant="outline" size="sm" onClick={clearManifest}>
                      {tr("ppl.registerActivate.technical.removeFile", { defaultValue: "Remove File" })}
                    </Button>
                  )}
                </div>
              </div>
            </div>
            {manifestFileName ? <p className="text-xs text-muted-foreground">{tr("ppl.registerActivate.technical.loadedFile", { defaultValue: "Loaded file: {{file}}", file: manifestFileName })}</p> : null}
            {manifestErrors.map((error) => <p key={error} className="text-xs text-destructive">{error}</p>)}
          </div>
        </TabsContent>

        <TabsContent value="basic" className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>
                {withRequiredAsterisk(isSkillFlow
                  ? tr("ppl.registerActivate.skill.basic.name", { defaultValue: "Skill Name" })
                  : tr("ppl.registerActivate.mcp.basic.mcpName", { defaultValue: "MCP Name" }))}
              </Label>
              <Input value={basicInfo.name} onChange={(e) => { setBasicInfo((prev) => ({ ...prev, name: e.target.value })); setBasicErrors((prev) => ({ ...prev, name: "" })); }} />
              {basicErrors.name && <p className="text-xs text-destructive">{basicErrors.name}</p>}
            </div>
            <div className="space-y-2">
              <Label>{withRequiredAsterisk(isSkillFlow
                ? tr("ppl.registerActivate.skill.basic.version", { defaultValue: "Version" })
                : tr("ppl.registerActivate.mcp.basic.version", { defaultValue: "Version" }))}</Label>
              <Input value={basicInfo.version} onChange={(e) => { setBasicInfo((prev) => ({ ...prev, version: e.target.value })); setBasicErrors((prev) => ({ ...prev, version: "" })); }} />
              {basicErrors.version && <p className="text-xs text-destructive">{basicErrors.version}</p>}
            </div>
          </div>
          <div className="space-y-2">
            <Label>{withRequiredAsterisk(tr("common.description", { defaultValue: "Description" }))}</Label>
            <Textarea rows={3} value={basicInfo.description} onChange={(e) => { setBasicInfo((prev) => ({ ...prev, description: e.target.value })); setBasicErrors((prev) => ({ ...prev, description: "" })); }} />
            {basicErrors.description && <p className="text-xs text-destructive">{basicErrors.description}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{withRequiredAsterisk(tr("ppl.registerActivate.mcp.basic.domain", { defaultValue: "Domain" }))}</Label>
              <Select value={basicInfo.domains[0] || ""} onValueChange={(value) => { setBasicInfo((prev) => ({ ...prev, domains: [value] })); setBasicErrors((prev) => ({ ...prev, domains: "" })); }}>
                <SelectTrigger className="bg-background w-full"><SelectValue placeholder={tr("ppl.registerActivate.mcp.basic.domainPlaceholder", { defaultValue: "Select domain" })} /></SelectTrigger>
                <SelectContent className="bg-card">
                  {domainApiOptions.map((domain) => <SelectItem key={String(domain.domainId)} value={String(domain.domainId)}>{domain.domainName}</SelectItem>)}
                </SelectContent>
              </Select>
              {basicErrors.domains && <p className="text-xs text-destructive">{basicErrors.domains}</p>}
            </div>
            <div className="space-y-2">
              <Label>{withRequiredAsterisk(tr("common.department", { defaultValue: "Department" }))}</Label>
              <Input
                value={basicDepartmentDisplayValue}
                readOnly
                disabled
                placeholder={tr("ppl.registerActivate.mcp.basic.departmentPlaceholder", { defaultValue: "Select department in Catalog Destination" })}
              />
              {basicErrors.departmentId && <p className="text-xs text-destructive">{basicErrors.departmentId}</p>}
            </div>
            {isSkillFlow && (
              <div className="space-y-2">
                <Label>{tr("ppl.registerActivate.skill.basic.executable", { defaultValue: "Executable" })}</Label>
                <Select
                  value={String(basicInfo.executable || "no")}
                  onValueChange={(value) => setBasicInfo((prev) => ({ ...prev, executable: value }))}
                >
                  <SelectTrigger className="bg-background w-full">
                    <SelectValue placeholder={tr("common.select", { defaultValue: "Select" })} />
                  </SelectTrigger>
                  <SelectContent className="bg-card">
                    <SelectItem value="yes">{tr("common.yes", { defaultValue: "Yes" })}</SelectItem>
                    <SelectItem value="no">{tr("common.no", { defaultValue: "No" })}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <div className="space-y-2">
            <Label>{withRequiredAsterisk(tr("ppl.registerActivate.mcp.basic.capabilities", { defaultValue: "Capabilities" }))}</Label>
            <div className="flex flex-wrap gap-2">
              {basicInfo.capabilities.map((capability) => (
                <Badge key={capability} variant="secondary" className="gap-1">
                  {capability}
                  <button type="button" className="ml-1 hover:text-destructive" onClick={() => setBasicInfo((prev) => ({ ...prev, capabilities: prev.capabilities.filter((item) => item !== capability) }))}>
                    <Trash2 className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
              {!isCapabilityInputOpen ? (
                <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={() => setIsCapabilityInputOpen(true)}>
                  {tr("common.add", { defaultValue: "Add" })} +
                </Button>
              ) : (
                <Input
                  autoFocus
                  value={capabilityInput}
                  onChange={(e) => setCapabilityInput(e.target.value)}
                  onBlur={() => { if (!capabilityInput.trim()) setIsCapabilityInputOpen(false); }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      const value = capabilityInput.trim();
                      if (!value) {
                        setIsCapabilityInputOpen(false);
                        return;
                      }
                      if (value.length > CAPABILITY_MAX_LENGTH) {
                        setBasicErrors((prev) => ({
                          ...prev,
                          capabilities: tr(isSkillFlow ? "ppl.registerActivate.skill.basic.errors.capabilityMaxLength" : "ppl.registerActivate.mcp.basic.errors.capabilityMaxLength", {
                            defaultValue: "Each capability must be 50 characters or less.",
                          }),
                        }));
                        return;
                      }
                      const normalizedValue = value.toLowerCase();
                      const alreadyExists = basicInfo.capabilities.some(
                        (item) => String(item || "").trim().toLowerCase() === normalizedValue
                      );
                      if (alreadyExists) {
                        setBasicErrors((prev) => ({
                          ...prev,
                          capabilities: tr(isSkillFlow ? "ppl.registerActivate.skill.basic.errors.capabilityDuplicate" : "ppl.registerActivate.mcp.basic.errors.capabilityDuplicate", {
                            defaultValue: "Capability already added.",
                          }),
                        }));
                        return;
                      }
                      setBasicInfo((prev) => ({ ...prev, capabilities: [...prev.capabilities, value] }));
                      setBasicErrors((prev) => ({ ...prev, capabilities: "" }));
                      setCapabilityInput("");
                      setIsCapabilityInputOpen(false);
                    }
                  }}
                  className="h-8 w-44"
                />
              )}
            </div>
            {basicErrors.capabilities && <p className="text-xs text-destructive">{basicErrors.capabilities}</p>}
          </div>
        </TabsContent>

        <TabsContent value="connection-details" className="mt-6 space-y-6">
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-foreground">
              {tr("ppl.registerActivate.mcp.connectionDetails.title", { defaultValue: "Connection Details" })}
            </h4>
            <div className="grid gap-4 sm:grid-cols-2">
              {!isSkillFlow && (
                <div className="space-y-2">
                  <Label>{tr("ppl.registerActivate.mcp.connectionDetails.endpoint", { defaultValue: "Endpoint" })}</Label>
                  <Input value={connectionDetails.endpoint} onChange={(e) => setConnectionDetails((prev) => ({ ...prev, endpoint: e.target.value }))} />
                  {connectionErrors.endpoint && <p className="text-xs text-destructive">{connectionErrors.endpoint}</p>}
                </div>
              )}
              {isSkillFlow && (
                <div className="space-y-2">
                  <Label>{withRequiredAsterisk(tr("ppl.registerActivate.skill.connectionDetails.baseUrl", { defaultValue: "Base URL" }))}</Label>
                  <Input
                    value={connectionDetails.baseUrl}
                    placeholder="https://xyz.com"
                    onChange={(e) => setConnectionDetails((prev) => ({ ...prev, baseUrl: e.target.value }))}
                  />
                  {connectionErrors.baseUrl && <p className="text-xs text-destructive">{connectionErrors.baseUrl}</p>}
                </div>
              )}
              <div className="space-y-2">
                <Label>
                  {withRequiredAsterisk(isSkillFlow
                    ? tr("ppl.registerActivate.skill.connectionDetails.requestProtocol", { defaultValue: "Request Protocol" })
                    : tr("ppl.registerActivate.mcp.connectionDetails.transport", { defaultValue: "Transport" }))}
                </Label>
                <Select
                  value={String(connectionDetails.transport || (isSkillFlow ? DEFAULT_SKILL_REQUEST_PROTOCOL : DEFAULT_MCP_TRANSPORT))}
                  onValueChange={(value) => setConnectionDetails((prev) => ({ ...prev, transport: value }))}
                >
                  <SelectTrigger className="bg-background w-full">
                    <SelectValue placeholder={tr("common.select", { defaultValue: "Select" })} />
                  </SelectTrigger>
                  <SelectContent className="bg-card">
                    {(isSkillFlow ? SKILL_REQUEST_PROTOCOL_OPTIONS : MCP_TRANSPORT_OPTIONS).map((option) => (
                      <SelectItem key={option} value={option}>
                        {String(option || "").toUpperCase()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {connectionErrors.transport && <p className="text-xs text-destructive">{connectionErrors.transport}</p>}
              </div>
            </div>
            {isSkillFlow && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>{withRequiredAsterisk(tr("ppl.registerActivate.skill.connectionDetails.healthEndpoint", { defaultValue: "Health Endpoint" }))}</Label>
                  <Input
                    value={connectionDetails.healthEndpoint}
                    placeholder="/health"
                    onChange={(e) => setConnectionDetails((prev) => ({ ...prev, healthEndpoint: e.target.value }))}
                  />
                  {connectionErrors.healthEndpoint && <p className="text-xs text-destructive">{connectionErrors.healthEndpoint}</p>}
                </div>
                <div className="space-y-2">
                  <Label>{withRequiredAsterisk(tr("ppl.registerActivate.skill.connectionDetails.healthMethod", { defaultValue: "Health Method" }))}</Label>
                  <Select
                    value={String(connectionDetails.healthMethod || "GET")}
                    onValueChange={(value) => setConnectionDetails((prev) => ({ ...prev, healthMethod: value }))}
                  >
                    <SelectTrigger className="bg-background w-full">
                      <SelectValue placeholder={tr("common.select", { defaultValue: "Select" })} />
                    </SelectTrigger>
                    <SelectContent className="bg-card">
                      {SKILL_HEALTH_DISCOVERY_METHOD_OPTIONS.map((method) => (
                        <SelectItem key={method} value={method}>{method}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {connectionErrors.healthMethod && <p className="text-xs text-destructive">{connectionErrors.healthMethod}</p>}
                </div>
                <div className="space-y-2">
                  <Label>{withRequiredAsterisk(tr("ppl.registerActivate.skill.connectionDetails.discoveryEndpoint", { defaultValue: "Discovery Endpoint" }))}</Label>
                  <Input
                    value={connectionDetails.discoveryEndpoint}
                    placeholder="/discovery"
                    onChange={(e) => setConnectionDetails((prev) => ({ ...prev, discoveryEndpoint: e.target.value }))}
                  />
                  {connectionErrors.discoveryEndpoint && <p className="text-xs text-destructive">{connectionErrors.discoveryEndpoint}</p>}
                </div>
                <div className="space-y-2">
                  <Label>{withRequiredAsterisk(tr("ppl.registerActivate.skill.connectionDetails.discoveryMethod", { defaultValue: "Discovery Method" }))}</Label>
                  <Select
                    value={String(connectionDetails.discoveryMethod || "GET")}
                    onValueChange={(value) => setConnectionDetails((prev) => ({ ...prev, discoveryMethod: value }))}
                  >
                    <SelectTrigger className="bg-background w-full">
                      <SelectValue placeholder={tr("common.select", { defaultValue: "Select" })} />
                    </SelectTrigger>
                    <SelectContent className="bg-card">
                      {SKILL_HEALTH_DISCOVERY_METHOD_OPTIONS.map((method) => (
                        <SelectItem key={method} value={method}>{method}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {connectionErrors.discoveryMethod && <p className="text-xs text-destructive">{connectionErrors.discoveryMethod}</p>}
                </div>
                <div className="space-y-2">
                  <Label>
                    {withRequiredAsterisk(
                      tr("ppl.registerActivate.skill.connectionDetails.invokeEndpoint", { defaultValue: "Invoke Endpoint" }),
                      String(basicInfo.executable || "").trim().toLowerCase() === "yes"
                    )}
                  </Label>
                  <Input
                    value={connectionDetails.invokeEndpoint}
                    placeholder="/invoke"
                    onChange={(e) => setConnectionDetails((prev) => ({ ...prev, invokeEndpoint: e.target.value }))}
                  />
                  {connectionErrors.invokeEndpoint && <p className="text-xs text-destructive">{connectionErrors.invokeEndpoint}</p>}
                </div>
                <div className="space-y-2">
                  <Label>
                    {withRequiredAsterisk(
                      tr("ppl.registerActivate.skill.connectionDetails.invokeMethod", { defaultValue: "Invoke Method" }),
                      String(basicInfo.executable || "").trim().toLowerCase() === "yes"
                    )}
                  </Label>
                  <Select
                    value={String(connectionDetails.invokeMethod || "POST")}
                    onValueChange={(value) => {
                      setConnectionDetails((prev) => ({ ...prev, invokeMethod: value }));
                      setConnectionErrors((prev) => ({ ...prev, inputSchema: "", outputSchema: "" }));
                    }}
                  >
                    <SelectTrigger className="bg-background w-full">
                      <SelectValue placeholder={tr("common.select", { defaultValue: "Select" })} />
                    </SelectTrigger>
                    <SelectContent className="bg-card">
                      {SKILL_INVOKE_METHOD_OPTIONS.map((method) => (
                        <SelectItem key={method} value={method}>{method}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {connectionErrors.invokeMethod && <p className="text-xs text-destructive">{connectionErrors.invokeMethod}</p>}
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label>
                    {withRequiredAsterisk(
                      tr("ppl.registerActivate.skill.connectionDetails.inputSchema", { defaultValue: "Input Schema" }),
                      isExecutableSkill(basicInfo.executable) && String(connectionDetails.invokeMethod || "POST").trim().toUpperCase() === "POST"
                    )}
                  </Label>
                  <Textarea
                    rows={8}
                    value={connectionDetails.inputSchema}
                    placeholder={skillInputSchemaPlaceholder}
                    onChange={(e) => {
                      setConnectionDetails((prev) => ({ ...prev, inputSchema: e.target.value }));
                      setConnectionErrors((prev) => ({ ...prev, inputSchema: "" }));
                    }}
                  />
                  {connectionErrors.inputSchema && <p className="text-xs text-destructive">{connectionErrors.inputSchema}</p>}
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label>
                    {withRequiredAsterisk(
                      tr("ppl.registerActivate.skill.connectionDetails.outputSchema", { defaultValue: "Output Schema" }),
                      isExecutableSkill(basicInfo.executable) &&
                        ["GET", "POST"].includes(String(connectionDetails.invokeMethod || "POST").trim().toUpperCase())
                    )}
                  </Label>
                  <Textarea
                    rows={8}
                    value={connectionDetails.outputSchema}
                    placeholder={skillOutputSchemaPlaceholder}
                    onChange={(e) => {
                      setConnectionDetails((prev) => ({ ...prev, outputSchema: e.target.value }));
                      setConnectionErrors((prev) => ({ ...prev, outputSchema: "" }));
                    }}
                  />
                  {connectionErrors.outputSchema && <p className="text-xs text-destructive">{connectionErrors.outputSchema}</p>}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-foreground">
              {tr("ppl.registerActivate.mcp.connectionDetails.authentication", { defaultValue: "Authentication" })}
            </h4>
            <div className="space-y-2">
              <Label>{withRequiredAsterisk(tr("ppl.registerActivate.mcp.connectionDetails.type", { defaultValue: "Type" }))}</Label>
              <Select
                value={resolvedConnectionAuthType}
                onValueChange={(value) => {
                  if (isPinkfishOnlyCatalogSelection) return;
                  setConnectionDetails((prev) => ({ ...prev, authType: value }));
                }}
              >
                <SelectTrigger className="bg-background w-full">
                  <SelectValue placeholder={tr("common.select", { defaultValue: "Select" })} />
                </SelectTrigger>
                <SelectContent className="bg-card">
                  {mcpAuthTypeOptions.includes("bearer") && (
                    <SelectItem value="bearer">{tr("ppl.registerActivate.mcp.connectionDetails.authTypes.bearer", { defaultValue: "Bearer" })}</SelectItem>
                  )}
                  {mcpAuthTypeOptions.includes("api_key") && (
                    <SelectItem value="api_key">{tr("ppl.registerActivate.mcp.connectionDetails.authTypes.api_key", { defaultValue: "ApiKey" })}</SelectItem>
                  )}
                  {mcpAuthTypeOptions.includes("oauth2") && (
                    <SelectItem value="oauth2">{tr("ppl.registerActivate.mcp.connectionDetails.authTypes.oauth2", { defaultValue: "OAuth2" })}</SelectItem>
                  )}
                  {mcpAuthTypeOptions.includes("basic") && (
                    <SelectItem value="basic">{tr("ppl.registerActivate.mcp.connectionDetails.authTypes.basic", { defaultValue: "Basic" })}</SelectItem>
                  )}
                  {mcpAuthTypeOptions.includes("none") && (
                    <SelectItem value="none">{tr("ppl.registerActivate.mcp.connectionDetails.authTypes.none", { defaultValue: "None" })}</SelectItem>
                  )}
                </SelectContent>
              </Select>
              {connectionErrors.authType && <p className="text-xs text-destructive">{connectionErrors.authType}</p>}
            </div>

            {connectionDetails.authType === "bearer" && (
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2"><Label>{tr("ppl.registerActivate.mcp.connectionDetails.header", { defaultValue: "Header" })}</Label><Input value="Authorization" readOnly /></div>
                <div className="space-y-2"><Label>{tr("ppl.registerActivate.mcp.connectionDetails.prefix", { defaultValue: "Prefix" })}</Label><Input value="Bearer" readOnly /></div>
                <div className="space-y-2">
                  <Label>{withRequiredAsterisk(tr("ppl.registerActivate.mcp.connectionDetails.bearerEnvKey", { defaultValue: "Token" }))}</Label>
                  <Input type="password" autoComplete="off" value={connectionDetails.bearerEnvKey} onChange={(e) => setConnectionDetails((prev) => ({ ...prev, bearerEnvKey: e.target.value }))} />
                  {connectionErrors.bearerEnvKey && <p className="text-xs text-destructive">{connectionErrors.bearerEnvKey}</p>}
                </div>
              </div>
            )}
            {connectionDetails.authType === "api_key" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>{withRequiredAsterisk(tr("ppl.registerActivate.mcp.connectionDetails.header", { defaultValue: "Header" }))}</Label>
                  <Input value={connectionDetails.apiKeyHeader} onChange={(e) => setConnectionDetails((prev) => ({ ...prev, apiKeyHeader: e.target.value }))} />
                  {connectionErrors.apiKeyHeader && <p className="text-xs text-destructive">{connectionErrors.apiKeyHeader}</p>}
                </div>
                <div className="space-y-2">
                  <Label>{withRequiredAsterisk(tr("ppl.registerActivate.mcp.connectionDetails.keyEnv", { defaultValue: "Api Key" }))}</Label>
                  <Input type="password" autoComplete="off" value={connectionDetails.apiKeyEnv} onChange={(e) => setConnectionDetails((prev) => ({ ...prev, apiKeyEnv: e.target.value }))} />
                  {connectionErrors.apiKeyEnv && <p className="text-xs text-destructive">{connectionErrors.apiKeyEnv}</p>}
                </div>
              </div>
            )}
            {connectionDetails.authType === "basic" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>{withRequiredAsterisk(tr("ppl.registerActivate.mcp.connectionDetails.usernameEnv", { defaultValue: "Username" }))}</Label>
                  <Input value={connectionDetails.basicUsernameEnv} onChange={(e) => setConnectionDetails((prev) => ({ ...prev, basicUsernameEnv: e.target.value }))} />
                  {connectionErrors.basicUsernameEnv && <p className="text-xs text-destructive">{connectionErrors.basicUsernameEnv}</p>}
                </div>
                <div className="space-y-2">
                  <Label>{withRequiredAsterisk(tr("ppl.registerActivate.mcp.connectionDetails.passwordEnv", { defaultValue: "Password" }))}</Label>
                  <Input type="password" autoComplete="off" value={connectionDetails.basicPasswordEnv} onChange={(e) => setConnectionDetails((prev) => ({ ...prev, basicPasswordEnv: e.target.value }))} />
                  {connectionErrors.basicPasswordEnv && <p className="text-xs text-destructive">{connectionErrors.basicPasswordEnv}</p>}
                </div>
              </div>
            )}
            {connectionDetails.authType === "oauth2" && (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>{withRequiredAsterisk(tr("ppl.registerActivate.mcp.connectionDetails.tokenEndpoint", { defaultValue: "Token Endpoint" }))}</Label>
                    <Input value={connectionDetails.oauth2TokenEndpoint} onChange={(e) => setConnectionDetails((prev) => ({ ...prev, oauth2TokenEndpoint: e.target.value }))} />
                    {connectionErrors.oauth2TokenEndpoint && <p className="text-xs text-destructive">{connectionErrors.oauth2TokenEndpoint}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>{withRequiredAsterisk(tr("ppl.registerActivate.mcp.connectionDetails.clientId", { defaultValue: "Client Id" }))}</Label>
                    <Input value={connectionDetails.oauth2ClientIdEnv} onChange={(e) => setConnectionDetails((prev) => ({ ...prev, oauth2ClientIdEnv: e.target.value }))} />
                    {connectionErrors.oauth2ClientIdEnv && <p className="text-xs text-destructive">{connectionErrors.oauth2ClientIdEnv}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>{withRequiredAsterisk(tr("ppl.registerActivate.mcp.connectionDetails.clientSecret", { defaultValue: "Client Secret" }))}</Label>
                    <Input type="password" autoComplete="off" value={connectionDetails.oauth2ClientSecretEnv} onChange={(e) => setConnectionDetails((prev) => ({ ...prev, oauth2ClientSecretEnv: e.target.value }))} />
                    {connectionErrors.oauth2ClientSecretEnv && <p className="text-xs text-destructive">{connectionErrors.oauth2ClientSecretEnv}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>{tr("ppl.registerActivate.mcp.connectionDetails.scopes", { defaultValue: "Scopes" })}</Label>
                    <div className="flex flex-wrap gap-2">
                      {connectionDetails.oauth2Scopes.map((scope) => (
                        <Badge key={scope} variant="secondary" className="gap-1">
                          {scope}
                          <button type="button" className="ml-1 hover:text-destructive" onClick={() => removeScope(scope)}>
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                      <Input
                        className="h-8 w-44"
                        value={connectionDetails.oauth2ScopeInput}
                        onChange={(e) => setConnectionDetails((prev) => ({ ...prev, oauth2ScopeInput: e.target.value }))}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            addScope();
                          }
                        }}
                      />
                      <Button type="button" variant="outline" size="sm" className="h-8" onClick={addScope}>
                        {tr("common.add", { defaultValue: "Add" })}
                      </Button>
                    </div>
                    {connectionErrors.oauth2Scopes && <p className="text-xs text-destructive">{connectionErrors.oauth2Scopes}</p>}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-foreground">
              {tr("ppl.registerActivate.mcp.connectionDetails.customHeaders", { defaultValue: "Request Headers" })}
            </h4>
            {connectionDetails.customHeaders.map((pair, index) => (
              <div key={`header-${index}`} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <div className="space-y-1">
                  <Input placeholder={tr("common.key", { defaultValue: "Key" })} value={pair.key} onChange={(e) => updatePair("customHeaders", index, "key", e.target.value)} />
                  {connectionErrors[`customHeaders.${index}.key`] && <p className="text-xs text-destructive">{connectionErrors[`customHeaders.${index}.key`]}</p>}
                </div>
                <div className="space-y-1">
                  <Input placeholder={tr("common.value", { defaultValue: "Value" })} value={pair.value} onChange={(e) => updatePair("customHeaders", index, "value", e.target.value)} />
                  {connectionErrors[`customHeaders.${index}.value`] && <p className="text-xs text-destructive">{connectionErrors[`customHeaders.${index}.value`]}</p>}
                </div>
                <Button type="button" variant="outline" onClick={() => removePair("customHeaders", index)}>{tr("common.remove", { defaultValue: "Remove" })}</Button>
              </div>
            ))}
            {connectionErrors.customHeaders && <p className="text-xs text-destructive">{connectionErrors.customHeaders}</p>}
            <Button type="button" variant="outline" onClick={() => addPair("customHeaders")}>
              {tr("common.add", { defaultValue: "Add" })}
            </Button>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-foreground">
              {tr("ppl.registerActivate.mcp.connectionDetails.configuration", { defaultValue: "Configuration" })}
            </h4>
            <div className="space-y-3">
              <Label>{tr("ppl.registerActivate.mcp.connectionDetails.settingsTitle", { defaultValue: "Settings" })}</Label>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2"><Label>{withRequiredAsterisk(tr("ppl.registerActivate.mcp.connectionDetails.settings.connectionTimeout", { defaultValue: "Connection Timeout" }), isSkillFlow)}</Label><Input type="number" step="1" placeholder={isSkillFlow ? SKILL_SETTINGS_DEFAULTS.connectionTimeout : undefined} value={connectionDetails.settings.connectionTimeout} onChange={(e) => setConnectionDetails((prev) => ({ ...prev, settings: { ...prev.settings, connectionTimeout: e.target.value } }))} />{connectionErrors.connectionTimeout && <p className="text-xs text-destructive">{connectionErrors.connectionTimeout}</p>}</div>
                <div className="space-y-2"><Label>{withRequiredAsterisk(tr("ppl.registerActivate.mcp.connectionDetails.settings.requestTimeout", { defaultValue: "SSE Read Timeout" }), isSkillFlow)}</Label><Input type="number" step="1" placeholder={isSkillFlow ? SKILL_SETTINGS_DEFAULTS.requestTimeout : undefined} value={connectionDetails.settings.requestTimeout} onChange={(e) => setConnectionDetails((prev) => ({ ...prev, settings: { ...prev.settings, requestTimeout: e.target.value } }))} />{connectionErrors.requestTimeout && <p className="text-xs text-destructive">{connectionErrors.requestTimeout}</p>}</div>
                <div className="space-y-2"><Label>{withRequiredAsterisk(tr("ppl.registerActivate.mcp.connectionDetails.settings.retryAttempts", { defaultValue: "Retry Attempts" }), isSkillFlow)}</Label><Input type="number" step="1" placeholder={isSkillFlow ? SKILL_SETTINGS_DEFAULTS.retryAttempts : undefined} value={connectionDetails.settings.retryAttempts} onChange={(e) => setConnectionDetails((prev) => ({ ...prev, settings: { ...prev.settings, retryAttempts: e.target.value } }))} />{connectionErrors.retryAttempts && <p className="text-xs text-destructive">{connectionErrors.retryAttempts}</p>}</div>
                <div className="space-y-2"><Label>{withRequiredAsterisk(tr("ppl.registerActivate.mcp.connectionDetails.settings.retryDelay", { defaultValue: "Retry Delay" }), isSkillFlow)}</Label><Input type="number" step="1" placeholder={isSkillFlow ? SKILL_SETTINGS_DEFAULTS.retryDelay : undefined} value={connectionDetails.settings.retryDelay} onChange={(e) => setConnectionDetails((prev) => ({ ...prev, settings: { ...prev.settings, retryDelay: e.target.value } }))} />{connectionErrors.retryDelay && <p className="text-xs text-destructive">{connectionErrors.retryDelay}</p>}</div>
                <div className="space-y-2"><Label>{withRequiredAsterisk(tr("ppl.registerActivate.mcp.connectionDetails.settings.maxConnections", { defaultValue: "Max Connections" }), isSkillFlow)}</Label><Input type="number" step="1" placeholder={isSkillFlow ? SKILL_SETTINGS_DEFAULTS.maxConnections : undefined} value={connectionDetails.settings.maxConnections} onChange={(e) => setConnectionDetails((prev) => ({ ...prev, settings: { ...prev.settings, maxConnections: e.target.value } }))} />{connectionErrors.maxConnections && <p className="text-xs text-destructive">{connectionErrors.maxConnections}</p>}</div>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="validate-connection" className="mt-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border border-border p-3">
              <p className="text-sm text-muted-foreground">
                {isSkillFlow
                  ? tr("ppl.registerActivate.skill.validateConnection.oneLiner", {
                    defaultValue: "Validate Skill connectivity and discover available endpoints.",
                  })
                  : tr("ppl.registerActivate.mcp.validateConnection.oneLiner", {
                    defaultValue: `Validate ${assetLabel} connectivity and discover available tools.`,
                  })}
              </p>
              <Button
                onClick={handleValidateConnection}
                disabled={
                  (isSkillFlow ? validateSkillLoading : validateConnectionLoading) ||
                  (isSkillFlow && isSkillSaved)
                }
              >
                {(isSkillFlow ? validateSkillLoading : validateConnectionLoading)
                  ? tr("ppl.registerActivate.mcp.validateConnection.validating", { defaultValue: "Validating..." })
                  : tr("ppl.registerActivate.mcp.validateConnection.cta", { defaultValue: "Validate" })}
              </Button>
            </div>
            {connectionValidationResult.tools.length > 0 && (
              <div className="max-h-80 overflow-y-auto overflow-x-auto rounded-lg border border-border bg-background">
                <table className="w-full table-fixed border-separate border-spacing-0 text-sm">
                  <thead className="sticky top-0 z-10 bg-background">
                    <tr>
                      <th className="border-b border-border px-3 py-2 text-left font-medium text-muted-foreground">
                        {tr("common.name", { defaultValue: "Name" })}
                      </th>
                      <th className="border-b border-border px-3 py-2 text-left font-medium text-muted-foreground">
                        {tr("common.description", { defaultValue: "Description" })}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {connectionValidationResult.tools.map((tool, index) => (
                      <tr key={`${tool?.name || "tool"}-${index}`} className="align-top">
                        <td className="border-b border-border px-3 py-2 align-top break-words">{String(tool?.name || "")}</td>
                        <td className="border-b border-border px-3 py-2 align-top break-words">{String(tool?.description || "")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {connectionValidationResult.statusMessage &&
              connectionValidationResult.tools.length === 0 &&
              ["success", "passed", "ok", "true", "200"].includes(String(connectionValidationResult.status || "").toLowerCase()) && (
              <div className="rounded-lg border border-emerald-300/40 bg-emerald-500/10 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                  {tr("ppl.registerActivate.mcp.validateConnection.successTitle", { defaultValue: "Validation passed" })}
                </p>
                <p className="mt-1 text-sm text-foreground">
                  {String(connectionValidationResult.statusMessage || "").trim()}
                </p>
              </div>
            )}
            {connectionValidationResult.statusMessage &&
              connectionValidationResult.tools.length === 0 &&
              !["success", "passed", "ok", "true", "200"].includes(String(connectionValidationResult.status || "").toLowerCase()) && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-destructive">
                  {tr("ppl.registerActivate.mcp.validateConnection.failedTitle", { defaultValue: "Validation failed" })}
                </p>
                {(Array.isArray(connectionValidationResult.errorLines) && connectionValidationResult.errorLines.length > 0
                  ? connectionValidationResult.errorLines
                  : String(connectionValidationResult.statusMessage || "")
                    .split(/\r?\n|;\s+/)
                    .map((line) => String(line || "").trim())
                    .filter(Boolean)
                ).map((line, idx) => (
                  <p key={`${line}-${idx}`} className="mt-1 text-sm text-foreground">{line}</p>
                ))}
              </div>
            )}
          </div>
        </TabsContent>
        {!isSkillFlow ? (
          <TabsContent value="catalog-policy" className="mt-6 space-y-4">
            <div className="rounded-lg border border-border p-4">
              <h4 className="text-sm font-semibold text-foreground">
                {tr("ppl.registerActivate.catalogPolicy.docs.title", { defaultValue: "Documentation Upload" })}
              </h4>
              <p className="mt-1 text-xs text-muted-foreground">
                {tr("ppl.registerActivate.catalogPolicy.docs.wikiOnlyUpload", {
                  defaultValue: "File upload is currently enabled only for Wiki / Documentation.",
                })}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  ref={wikiInputRef}
                  type="file"
                  accept=".txt,text/plain"
                  className="hidden"
                  onChange={handleWikiFileBrowse}
                  id="deployed-mcp-wiki-upload"
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={!isMcpSaved || isWikiUploading}
                  onClick={() => document.getElementById("deployed-mcp-wiki-upload")?.click()}
                >
                  {isWikiUploading
                    ? tr("ppl.registerActivate.catalogPolicy.docs.uploading", { defaultValue: "Uploading..." })
                    : tr("ppl.registerActivate.catalogPolicy.docs.browse", { defaultValue: "Browse wiki.txt" })}
                </Button>
                {wikiFileName ? (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isWikiUploading}
                    onClick={() => {
                      setWikiFileName("");
                      setIsWikiUploaded(false);
                      if (wikiInputRef.current) wikiInputRef.current.value = "";
                    }}
                  >
                    {tr("common.remove", { defaultValue: "Remove" })}
                  </Button>
                ) : null}
              </div>
              {wikiFileName ? <p className="mt-2 text-xs text-muted-foreground">{wikiFileName}</p> : null}
              {isWikiUploaded ? (
                <p className="mt-1 text-xs text-emerald-700">
                  {tr("ppl.registerActivate.catalogPolicy.uploaded", { defaultValue: "Uploaded" })}
                </p>
              ) : null}
            </div>
          </TabsContent>
        ) : null}
      </Tabs>

      <Dialog open={submitDialogOpen} onOpenChange={setSubmitDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <div className="flex items-center justify-between pr-8">
              <DialogTitle>{tr("ppl.registerActivate.finalManifest.title", { defaultValue: "Final Manifest" })}</DialogTitle>
              <button
                type="button"
                className="rounded p-1 text-muted-foreground hover:text-foreground"
                onClick={() => {
                  const blob = new Blob([finalManifestText], { type: "application/json" });
                  const url = URL.createObjectURL(blob);
                  const anchor = document.createElement("a");
                  anchor.href = url;
                  anchor.download = "final-manifest.json";
                  anchor.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <Download className="h-4 w-4" />
              </button>
            </div>
            <DialogDescription>
              {submitDialogAction === "review"
                ? tr("ppl.registerActivate.finalManifest.subtitleReview", {
                  defaultValue: "Review final manifest before submitting for review.",
                })
                : tr("ppl.registerActivate.finalManifest.subtitleSave", {
                  defaultValue: "Review final manifest before saving contribution.",
                })}
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-96 overflow-auto rounded-md border bg-muted/20 p-3">
            <pre className="whitespace-pre-wrap text-xs">{finalManifestText}</pre>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSubmitDialogOpen(false)}>{tr("common.cancel", { defaultValue: "Cancel" })}</Button>
            <Button onClick={handleProceedSave}>
              {tr("ppl.registerActivate.finalManifest.proceed", { defaultValue: "Proceed" })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="flex justify-between pt-2">
        {isSkillFlow && isSkillSaved && (activeTab === "connection-details" || activeTab === "validate-connection") ? (
          <div />
        ) : (
          <Button variant="outline" onClick={handleBack}>
            {tr("common.back", { defaultValue: "Back" })}
          </Button>
        )}
        <div className="flex gap-2">
          {activeTab === "technical" ? (
            <>
              <Button variant="outline" onClick={handleNext}>{tr("common.skip", { defaultValue: "Skip" })}</Button>
              <Button onClick={handleLoadManifest} disabled={!manifestFileName || isManifestFileReading}>
                {tr("common.load", { defaultValue: "Load" })}
              </Button>
            </>
          ) : (
            !isSkillFlow && activeTab === "catalog-policy" ? (
              <Button
                onClick={() => {
                  setSubmitDialogAction("review");
                  setSubmitDialogOpen(true);
                }}
                disabled={!isMcpSaved || isSubmitting || reviewMcpLoading}
              >
                {(isSubmitting || reviewMcpLoading)
                  ? tr("ppl.registerActivate.review.submitting", { defaultValue: "Submitting..." })
                  : tr("ppl.registerActivate.review.submit", { defaultValue: "Submit Review" })}
              </Button>
            ) : activeTab !== "validate-connection" ? (
            <Button onClick={handleNext}>{tr("common.next", { defaultValue: "Next" })}</Button>
          ) : isSkillFlow ? (
            isSkillSaved ? (
              <Button onClick={handleSubmitReview} disabled={!submitEnabled || isSubmitting || reviewSkillLoading}>
                {(isSubmitting || reviewSkillLoading)
                  ? tr("ppl.registerActivate.review.submitting", { defaultValue: "Submitting..." })
                  : tr("ppl.registerActivate.review.submit", { defaultValue: "Submit Review" })}
              </Button>
            ) : (
              skillSaveEnabled ? (
                <Button
                  onClick={() => {
                    setManifestLastUpdatedAt(new Date().toISOString());
                    setSubmitDialogAction("save");
                    setSubmitDialogOpen(true);
                  }}
                  disabled={isSubmitting}
                >
                  {isSubmitting
                    ? tr("ppl.registerActivate.save.saving", { defaultValue: "Saving..." })
                    : tr("common.save", { defaultValue: "Save" })}
                </Button>
              ) : null
            )
          ) : (
            isMcpSaved ? (
              <Button onClick={() => setActiveTab("catalog-policy")} disabled={isSubmitting}>
                {tr("common.next", { defaultValue: "Next" })}
              </Button>
            ) : (
              <Button
                onClick={() => handleSaveContribution({ advanceToCatalogPolicy: false })}
                disabled={!submitEnabled || isSubmitting}
              >
                {isSubmitting
                  ? tr("ppl.registerActivate.save.saving", { defaultValue: "Saving..." })
                  : tr("common.save", { defaultValue: "Save" })}
              </Button>
            )
          )
          )}
        </div>
      </div>
    </div>
  );
}