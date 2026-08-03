import React, { useMemo, useRef, useState } from 'react';
import { useLazyQuery } from "@apollo/client/react";
import { useSelector } from 'react-redux';
import { FileJson, Server, Code, Clock, CheckCircle2, XCircle, Loader2, FileText, ChevronDown, ChevronUp, Eye, EyeOff, RefreshCw, MessageSquare, CircleCheck, Circle, Sparkles, AlertTriangle } from 'lucide-react';
import { useTranslation } from "react-i18next";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { getContributionTypeLabel, getStatusLabel } from '@/data/contributions';
import {
  fetchDataHubFileContent,
  AGENT_AUTHENTICATION_BY_AGENT_NAME,
  FETCH_MANIFEST_FROM_OBJECT_STORE,
  VALIDATE_A2A_AGENT,
  VALIDATE_MCP_AGENT,
} from "@/helpers/GraphQL/Queries";
import { useMutation } from "@apollo/client/react";
import {
  PACKAGED_AGENT_UPDATE_AGENT_AUTHENTICATION,
} from "@/helpers/GraphQL/Mutations";
import { Edit2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { usePPLTheme, contributionThemeVars } from "@/components/ppl/PPLThemeContext";

const getStatusIcon = (s) => {
  const normalizedStatus = String(s || '').toLowerCase().replace(/[\s-]+/g, '_');
  if (normalizedStatus === 'approved') return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
  if (normalizedStatus === 'validated') return <CircleCheck className="h-4 w-4 text-blue-500" />;
  if (normalizedStatus === 'packaged') return <FileJson className="h-4 w-4 text-violet-500" />;
  if (normalizedStatus === 'failed' || normalizedStatus === 'rejected') return <XCircle className="h-4 w-4 text-destructive" />;
  if (normalizedStatus === 'needs_changes') return <AlertTriangle className="h-4 w-4 text-blue-500" />;
  if (normalizedStatus === 'validating') return <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />;
  if (normalizedStatus === 'in_review') return <Clock className="h-4 w-4 text-blue-500" />;
  if (normalizedStatus === 'not_started') return <Circle className="h-4 w-4 text-muted-foreground" />;
  return <FileText className="h-4 w-4 text-muted-foreground" />;
};

const getTypeIcon = (t) => {
  if (t === 'dataproduct') return null;
  if (t === 'packaged') return <FileJson className="h-4 w-4" />;
  if (t === 'deployed') return <Server className="h-4 w-4" />;
  return <Code className="h-4 w-4" />;
};
const getPluginTypeLabel = (normalizedType, tr) => {
  if (normalizedType === "platform_specific" || normalizedType === "platformspecific") {
    return tr("ppl.registerActivate.dashboard.contributionTypes.platform_specific", { defaultValue: "Platform Specific" });
  }
  if (normalizedType === "generic") {
    return tr("ppl.registerActivate.dashboard.contributionTypes.generic", { defaultValue: "Generic" });
  }
  return null;
};

const getDurationHours = (value) => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const raw = String(value ?? '').trim();
  if (!raw) return 0;

  // Prefer textual patterns like "1 days 8 hours" over parseFloat("1 days...") === 1.
  const dayMatch = raw.match(/(\d+(?:\.\d+)?)\s*d(?:ays?)?\b/i) || raw.match(/(\d+(?:\.\d+)?)\s*day/i);
  const hourMatch = raw.match(/(\d+(?:\.\d+)?)\s*h(?:ours?)?\b/i) || raw.match(/(\d+(?:\.\d+)?)\s*hour/i);
  const days = dayMatch ? Number.parseFloat(dayMatch[1]) : 0;
  const hours = hourMatch ? Number.parseFloat(hourMatch[1]) : 0;
  const parsedFromWords = (Number.isFinite(days) ? days * 24 : 0) + (Number.isFinite(hours) ? hours : 0);
  if (parsedFromWords > 0 || dayMatch || hourMatch) return parsedFromWords;

  const asNumber = Number.parseFloat(raw);
  if (Number.isFinite(asNumber)) return asNumber;

  return 0;
};

const formatDuration = (value, tr) => {
  if (typeof value === 'string' && Number.isNaN(Number.parseFloat(value))) {
    return value.trim() || tr("ppl.registerActivate.dashboard.table.duration.zeroHours", { defaultValue: '0h' });
  }
  const h = getDurationHours(value);
  if (!Number.isFinite(h)) {
    return tr("ppl.registerActivate.dashboard.table.duration.zeroHours", { defaultValue: '0h' });
  }
  if (h < 24) {
    return tr("ppl.registerActivate.dashboard.table.duration.hours", {
      defaultValue: "{{hours}}h",
      hours: h,
    });
  }
  return tr("ppl.registerActivate.dashboard.table.duration.daysHours", {
    defaultValue: "{{days}}d{{hoursPart}}",
    days: Math.floor(h / 24),
    hoursPart: h % 24 ? ` ${h % 24}h` : "",
  });
};

const normalizeDeepJson = (value, depth = 0) => {
  if (depth > 25) return value;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return value;
    try {
      const parsed = JSON.parse(trimmed);
      return normalizeDeepJson(parsed, depth + 1);
    } catch {
      return value;
    }
  }
  if (Array.isArray(value)) {
    return value.map((item) => normalizeDeepJson(item, depth + 1));
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, normalizeDeepJson(item, depth + 1)])
    );
  }
  return value;
};
const normalizeReportPayload = (rawData, tr) => {
  const normalized = normalizeDeepJson(rawData);
  if (normalized == null) return null;
  if (typeof normalized === "string") {
    const text = normalized.trim();
    if (!text) return null;
    return {
      name: tr("ppl.registerActivate.dashboard.genAiFix.fallbackReportName", { defaultValue: "Report" }),
      summary: text,
      checks: text,
    };
  }
  if (Array.isArray(normalized)) {
    if (normalized.length === 0) return null;
    return {
      name: tr("ppl.registerActivate.dashboard.genAiFix.fallbackReportName", { defaultValue: "Report" }),
      summary: "",
      checks: normalized,
    };
  }
  if (typeof normalized !== "object") return null;
  const nestedCandidate = normalized.report ?? normalized.data ?? normalized.content ?? normalized.fileContent;
  const nestedNormalized = nestedCandidate != null ? normalizeDeepJson(nestedCandidate) : null;
  const base =
    nestedNormalized && typeof nestedNormalized === "object" && !Array.isArray(nestedNormalized)
      ? nestedNormalized
      : normalized;
  const fallbackSummary =
    typeof nestedNormalized === "string"
      ? nestedNormalized
      : String(base?.summary ?? base?.description ?? base?.message ?? "").trim();
  const fallbackChecks =
    base?.checks ??
    base?.findings ??
    base?.details ??
    (Array.isArray(nestedNormalized) ? nestedNormalized : null) ??
    (typeof nestedNormalized === "string" ? nestedNormalized : null);
  return {
    ...base,
    name:
      String(base?.name ?? base?.reportName ?? base?.title ?? "").trim() ||
      tr("ppl.registerActivate.dashboard.genAiFix.fallbackReportName", { defaultValue: "Report" }),
    summary: fallbackSummary,
    checks: fallbackChecks,
  };
};

const AUTH_RESULT_DIALOG_INITIAL = {
  variant: "default",
  title: "",
  description: "",
  sections: [],
};

const VISIBLE_AUTH_SECRETS_INITIAL = {
  mcpBearerToken: false,
  mcpJwtToken: false,
  mcpOAuthClientSecret: false,
};

const AUTH_FIELD_ERRORS_INITIAL = {};

const AGENT_VALIDATION_FAILED_MESSAGE =
  "Agent validation failed due to invalid authentication details.";

const isHttpOkStatus = (statusCode) => Number(statusCode) === 200 || String(statusCode).trim() === "200";

const coerceComplianceFlag = (value) => {
  if (value === true || value === 1) return true;
  if (value === false || value === 0) return false;
  if (value == null) return null;
  const normalized = String(value).trim().toLowerCase();
  if (!normalized) return null;
  if (["true", "1", "yes", "compliant"].includes(normalized)) return true;
  if (["false", "0", "no", "non_compliant", "non-compliant", "noncompliant"].includes(normalized)) return false;
  return null;
};

const normalizeEnabledFlag = (enabled) => {
  if (typeof enabled === "boolean") return enabled;
  const s = String(enabled ?? "").trim().toLowerCase();
  if (s === "") return true;
  return s === "true" || s === "1" || s === "yes";
};

const resolveAuthValidationType = (contribution, parsedManifest) => {
  let a2a = coerceComplianceFlag(contribution?.a2a_compliant ?? contribution?.a2aCompliant);
  let mcp = coerceComplianceFlag(contribution?.mcp_compliant ?? contribution?.mcpCompliant);

  // When row compliance flags are absent, derive from the fetched manifest.
  if (a2a == null && mcp == null && parsedManifest && typeof parsedManifest === "object") {
    const compliance = parsedManifest.compliance && typeof parsedManifest.compliance === "object"
      ? parsedManifest.compliance
      : null;
    const a2aFromCompliance = coerceComplianceFlag(
      compliance?.a2a_protocol_compliance ?? compliance?.a2aCompliant ?? compliance?.a2a_compliant
    );
    const mcpFromCompliance = coerceComplianceFlag(
      compliance?.mcp_compliance ?? compliance?.mcpCompliant ?? compliance?.mcp_compliant
    );
    const a2aBlock = parsedManifest?.deployment?.agentAsA2A;
    const mcpBlock = parsedManifest?.deployment?.agentAsMCP;
    const hasA2aBlock = Boolean(a2aBlock && typeof a2aBlock === "object");
    const hasMcpBlock = Boolean(mcpBlock && typeof mcpBlock === "object");
    const a2aEnabled = hasA2aBlock ? normalizeEnabledFlag(a2aBlock.enabled) : false;
    const mcpEnabled = hasMcpBlock ? normalizeEnabledFlag(mcpBlock.enabled) : false;

    if (a2aFromCompliance != null || mcpFromCompliance != null) {
      a2a = a2aFromCompliance;
      mcp = mcpFromCompliance;
    } else if (a2aEnabled && !mcpEnabled) {
      a2a = true;
      mcp = false;
    } else if (mcpEnabled && !a2aEnabled) {
      a2a = false;
      mcp = true;
    } else if (hasA2aBlock && !hasMcpBlock) {
      a2a = true;
      mcp = false;
    } else if (hasMcpBlock && !hasA2aBlock) {
      a2a = false;
      mcp = true;
    } else if (a2aEnabled && mcpEnabled) {
      a2a = true;
      mcp = true;
    }
  }

  const a2aTrue = a2a === true;
  const mcpTrue = mcp === true;

  if (a2aTrue && mcpTrue) {
    const protocol = String(
      contribution?.protocol ?? contribution?.communicationProtocol ?? contribution?.type ?? ""
    )
      .trim()
      .toLowerCase();
    if (protocol === "a2a") return { type: "a2a" };
    if (protocol === "mcp") return { type: "mcp" };
    // Prefer a clearer signal from the manifest when both flags are true.
    if (parsedManifest?.deployment?.agentAsA2A && !parsedManifest?.deployment?.agentAsMCP) {
      return { type: "a2a" };
    }
    if (parsedManifest?.deployment?.agentAsMCP && !parsedManifest?.deployment?.agentAsA2A) {
      return { type: "mcp" };
    }
    return {
      error: "both",
      message: "Both A2A and MCP compliance flags are enabled. Unable to determine validation type.",
    };
  }
  if (a2aTrue) return { type: "a2a" };
  if (mcpTrue) return { type: "mcp" };
  return {
    error: "missing",
    message: "Unable to determine whether this agent is A2A or MCP compliant.",
  };
};

const parseManifestPayloadData = (data) => {
  if (data == null || data === "") {
    return { error: "missing" };
  }
  if (typeof data === "object") {
    return { parsed: data };
  }
  if (typeof data === "string") {
    const trimmed = data.trim();
    if (!trimmed) return { error: "missing" };
    try {
      return { parsed: JSON.parse(trimmed) };
    } catch {
      return { error: "invalid" };
    }
  }
  return { error: "invalid" };
};

const buildManifestFileFromParsed = (parsedManifest) => {
  return new File(
    [JSON.stringify(parsedManifest, null, 2)],
    "manifest_file.json",
    { type: "application/json" }
  );
};

const removeEmptyAuthUpdateFields = (payload) =>
  Object.fromEntries(
    Object.entries(payload || {}).filter(([, value]) => value !== undefined && value !== null)
  );

const normalizeRowToken = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "");

/**
 * Check if a row is a Deployed Agent that can have auth updated.
 * Strict: asset must be Agent and contribution type must be Deployed.
 * @param {Object} row - The contribution row data
 * @returns {boolean} - True if row is a Deployed Agent
 */
const isDeployedAgentRow = (row) => {
  if (!row || typeof row !== "object") return false;

  const assetType = normalizeRowToken(
    row.assetType || row.assetTypeName || row.referenceTableName || ""
  );
  if (assetType !== "agent") return false;

  const contributionType = normalizeRowToken(
    row.contributionType || row.agentType || row.type || row.category || ""
  );
  return contributionType === "deployed" || contributionType === "deployedagent";
};

const getAuthEditRowId = (contribution) => {
  const id = contribution?.contributionId ?? contribution?.agentId ?? contribution?.id;
  if (id == null || id === "") return "";
  return String(id);
};

const collectAuthFieldErrors = (editData, tr) => {
  const translate = typeof tr === "function" ? tr : (key, opts) => opts?.defaultValue || key;
  const authType = String(editData?.mcpAuthenticationType || "").trim().toLowerCase();
  const fieldErrors = {};

  if (authType === "bearer") {
    if (!String(editData?.mcpBearerToken || "").trim()) {
      fieldErrors.mcpBearerToken = translate(
        "ppl.registerActivate.dashboard.authModal.bearerTokenRequired",
        { defaultValue: "Bearer token is required." }
      );
    }
  } else if (authType === "api_key") {
    if (!String(editData?.mcpBearerToken || "").trim()) {
      fieldErrors.mcpBearerToken = translate(
        "ppl.registerActivate.dashboard.authModal.apiKeyRequired",
        { defaultValue: "API Key is required." }
      );
    }
  } else if (authType === "jwt") {
    if (!String(editData?.mcpJwtToken || "").trim()) {
      fieldErrors.mcpJwtToken = translate(
        "ppl.registerActivate.dashboard.authModal.jwtRequired",
        { defaultValue: "JWT is required." }
      );
    }
  } else if (authType === "oauth") {
    if (!String(editData?.mcpOAuthClientId || "").trim()) {
      fieldErrors.mcpOAuthClientId = translate(
        "ppl.registerActivate.dashboard.authModal.clientIdRequired",
        { defaultValue: "Client ID is required." }
      );
    }
    if (!String(editData?.mcpOAuthClientSecret || "").trim()) {
      fieldErrors.mcpOAuthClientSecret = translate(
        "ppl.registerActivate.dashboard.authModal.clientSecretRequired",
        { defaultValue: "Client Secret is required." }
      );
    }
    if (!String(editData?.mcpOAuthClientScope || "").trim()) {
      fieldErrors.mcpOAuthClientScope = translate(
        "ppl.registerActivate.dashboard.authModal.clientScopeRequired",
        { defaultValue: "Client Scope is required." }
      );
    }
    if (!String(editData?.mcpOAuthTokenUrl || "").trim()) {
      fieldErrors.mcpOAuthTokenUrl = translate(
        "ppl.registerActivate.dashboard.authModal.tokenUrlRequired",
        { defaultValue: "Token URL is required." }
      );
    }
  }

  return fieldErrors;
};

const buildAuthUpdateInput = (editData, contribution, tr) => {
  const translate = typeof tr === "function" ? tr : (key, opts) => opts?.defaultValue || key;
  const authType = String(editData?.mcpAuthenticationType || "").trim().toLowerCase();
  if (!authType) {
    return {
      ok: false,
      message: translate("ppl.registerActivate.dashboard.authModal.authTypeMissing", {
        defaultValue: "Authentication type is missing.",
      }),
    };
  }

  const fieldErrors = collectAuthFieldErrors(editData, tr);
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }

  const agentIdRaw = contribution?.agentId;
  const agentIdNum = Number(agentIdRaw);
  const agentId =
    agentIdRaw != null && agentIdRaw !== "" && Number.isFinite(agentIdNum)
      ? agentIdNum
      : undefined;

  if (authType === "bearer" || authType === "api_key") {
    return {
      ok: true,
      input: removeEmptyAuthUpdateFields({
        authType,
        token: String(editData?.mcpBearerToken || "").trim(),
        agentId,
      }),
    };
  }

  if (authType === "jwt") {
    return {
      ok: true,
      input: removeEmptyAuthUpdateFields({
        authType,
        token: String(editData?.mcpJwtToken || "").trim(),
        agentId,
      }),
    };
  }

  if (authType === "oauth") {
    return {
      ok: true,
      input: removeEmptyAuthUpdateFields({
        authType,
        clientId: String(editData?.mcpOAuthClientId || "").trim(),
        clientSecret: String(editData?.mcpOAuthClientSecret || "").trim(),
        tokenEndpoint: String(editData?.mcpOAuthTokenUrl || "").trim(),
        clientScope: String(editData?.mcpOAuthClientScope || "").trim(),
        agentId,
      }),
    };
  }

  return {
    ok: false,
    message: translate("ppl.registerActivate.dashboard.authModal.unsupportedAuthType", {
      defaultValue: "Unsupported authentication type: {{authType}}.",
      authType,
    }),
  };
};

const deepCloneAuthDetails = (value) => {
  if (value == null) return value;
  if (typeof structuredClone === "function") {
    try {
      return structuredClone(value);
    } catch {
      // fall through to JSON clone
    }
  }
  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return { ...value };
  }
};

const getAuthUpdateFailureMessage = (payload, tr) =>
  String(
    payload?.statusDetails ||
      payload?.status_details ||
      payload?.statusMessage ||
      payload?.status_message ||
      ""
  ).trim() ||
  (typeof tr === "function"
    ? tr("ppl.registerActivate.dashboard.authModal.updateFailedDefault", {
        defaultValue: "Failed to update authentication details.",
      })
    : "Failed to update authentication details.");

const getAuthUpdateSuccessMessage = (payload) => {
  const statusMessage = String(
    payload?.statusMessage || payload?.status_message || ""
  ).trim();
  if (statusMessage) return statusMessage;
  const successData = payload?.data;
  if (typeof successData === "string" && successData.trim()) return successData.trim();
  if (successData && typeof successData === "object") {
    const nested = String(
      successData.message || successData.statusMessage || ""
    ).trim();
    if (nested) return nested;
  }
  return "";
};

export function ContributionStatusTable({ user, contributions, isLoading = false, onViewFix, onResubmit, onPackage, onRequestReview, onValidate, onUpdate, requestReviewLoading = false, selectedAssetType = "agent" }) {
  const { t: tr } = useTranslation();
  const { theme } = usePPLTheme();
  const { roles = [], email: userEmail, username: userUsername } = useSelector((state) => state.UserReducer || {});
  const userrole = roles;
  const normalizeRoleValue = (role) => {
    if (typeof role === "string") return role.trim().toLowerCase();
    if (role && typeof role === "object") {
      return String(role.role || role.name || role.authority || role.value || "")
        .trim()
        .toLowerCase();
    }
    return "";
  };
  const hasMarketplaceScopedRole = (role, roleName) => {
    const normalized = normalizeRoleValue(role);
    return normalized === roleName;
  };
  const effectiveRoles = useMemo(() => {
    const normalizedUserRole = Array.isArray(userrole) ? userrole : [userrole];
    return normalizedUserRole.filter(Boolean);
  }, [userrole]);

  const hasContributorRole = useMemo(() => {
    const check = (role) => hasMarketplaceScopedRole(role, "contributor");
    if (Array.isArray(effectiveRoles)) {
      return effectiveRoles.some(check);
    }
    if (typeof effectiveRoles === 'string') {
      return check(effectiveRoles);
    }
    return false;
  }, [effectiveRoles]);

  const hasAdminRole = useMemo(() => {
    if (Array.isArray(effectiveRoles)) {
      return effectiveRoles.some((role) => hasMarketplaceScopedRole(role, "admin"));
    }
    if (typeof effectiveRoles === 'string') {
      return hasMarketplaceScopedRole(effectiveRoles, "admin");
    }
    return false;
  }, [effectiveRoles]);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const isEditModalOpenRef = useRef(false);
  const editFetchRequestIdRef = useRef(0);
  const oldAuthDetailsRef = useRef(null);
  const selectedAuthContributionRef = useRef(null);
  const authResultOnCloseRef = useRef(null);
  const authFlowBusyRef = useRef(false);
  const authResultDialogOpenRef = useRef(false);
  const authResultCloseInFlightRef = useRef(false);
  const authEditCancelledRef = useRef(false);
  const [editLoadingRowId, setEditLoadingRowId] = useState(null);
  const [selectedAuthContribution, setSelectedAuthContribution] = useState(null);
  const [oldAuthDetails, setOldAuthDetails] = useState(null);
  const [isAuthValidationLoading, setIsAuthValidationLoading] = useState(false);
  const [isAuthRollbackLoading, setIsAuthRollbackLoading] = useState(false);
  const [isAuthValidateBlocked, setIsAuthValidateBlocked] = useState(false);
  const [authResultDialogOpen, setAuthResultDialogOpen] = useState(false);
  const [authResultDialog, setAuthResultDialog] = useState(AUTH_RESULT_DIALOG_INITIAL);
  const [editData, setEditData] = useState({
    agentAuthenticationId: null,
    mcpAuthenticationType: "",
    mcpBearerToken: "",
    mcpJwtToken: "",
    mcpOAuthClientId: "",
    mcpOAuthClientSecret: "",
    mcpOAuthClientScope: "",
    mcpOAuthTokenUrl: "",
  });
  const [visibleAuthSecrets, setVisibleAuthSecrets] = useState(VISIBLE_AUTH_SECRETS_INITIAL);
  const [authFieldErrors, setAuthFieldErrors] = useState(AUTH_FIELD_ERRORS_INITIAL);
  const [authFieldsDirty, setAuthFieldsDirty] = useState(false);

  const setAuthValidationLoading = (value) => {
    setIsAuthValidationLoading(value);
    if (value) {
      authFlowBusyRef.current = true;
    }
  };

  const resetAuthValidationState = () => {
    authFlowBusyRef.current = false;
    authEditCancelledRef.current = false;
    setIsAuthValidationLoading(false);
    setIsAuthRollbackLoading(false);
    setIsAuthValidateBlocked(false);
    authResultOnCloseRef.current = null;
  };

  const clearAuthEditSession = () => {
    setSelectedAuthContribution(null);
    selectedAuthContributionRef.current = null;
    setOldAuthDetails(null);
    oldAuthDetailsRef.current = null;
    setVisibleAuthSecrets(VISIBLE_AUTH_SECRETS_INITIAL);
    setAuthFieldErrors(AUTH_FIELD_ERRORS_INITIAL);
    setAuthFieldsDirty(false);
    resetAuthValidationState();
  };

  const showAuthResultDialog = ({
    variant = "default",
    title,
    description,
    sections = [],
    onClose = null,
  }) => {
    authResultOnCloseRef.current = typeof onClose === "function" ? onClose : null;
    setAuthResultDialog({
      variant,
      title: title || "",
      description: description || "",
      sections: Array.isArray(sections) ? sections : [],
    });
    authResultDialogOpenRef.current = true;
    setAuthResultDialogOpen(true);
  };

  const updateAuthEditField = (patch) => {
    setEditData((prev) => ({ ...prev, ...patch }));
    setAuthFieldsDirty(true);
    setAuthFieldErrors((prev) => {
      if (!prev || typeof prev !== "object") return AUTH_FIELD_ERRORS_INITIAL;
      const next = { ...prev };
      Object.keys(patch || {}).forEach((key) => {
        if (key in next) delete next[key];
      });
      return next;
    });
  };

  const toggleAuthSecretVisibility = (fieldKey) => {
    setVisibleAuthSecrets((prev) => ({
      ...prev,
      [fieldKey]: !prev?.[fieldKey],
    }));
  };

  const handleAuthEditModalOpenChange = (open) => {
    isEditModalOpenRef.current = open;
    setIsEditModalOpen(open);
    if (!open) {
      // Keep session data while update/validation/rollback is in flight so rollback can complete.
      if (authFlowBusyRef.current || authResultDialogOpenRef.current) {
        authEditCancelledRef.current = true;
        return;
      }
      clearAuthEditSession();
    }
  };

  const handleAuthCancelClick = () => {
    isEditModalOpenRef.current = false;
    setIsEditModalOpen(false);
    if (authFlowBusyRef.current || authResultDialogOpenRef.current) {
      // Close UI only; in-flight update/validate/rollback can still finish safely.
      authEditCancelledRef.current = true;
      return;
    }
    clearAuthEditSession();
  };

  const handleEditClick = async (contribution) => {
    // Guard: only the logged-in contributor can edit Deployed Agent auth
    if (
      String(selectedAssetType || "").trim().toLowerCase() !== "agent" ||
      !isDeployedAgentRow(contribution) ||
      !isLoggedInContributor(contribution?.owner)
    ) {
      return;
    }

    const rowId = getAuthEditRowId(contribution);
    if (!rowId) return;
    if (editLoadingRowId != null && String(editLoadingRowId) === rowId) return;

    const requestId = editFetchRequestIdRef.current + 1;
    editFetchRequestIdRef.current = requestId;
    setEditLoadingRowId(rowId);
    resetAuthValidationState();
    setVisibleAuthSecrets(VISIBLE_AUTH_SECRETS_INITIAL);
    setAuthFieldErrors(AUTH_FIELD_ERRORS_INITIAL);
    setAuthFieldsDirty(false);
    setSelectedAuthContribution(contribution || null);
    selectedAuthContributionRef.current = contribution || null;
    setOldAuthDetails(null);
    oldAuthDetailsRef.current = null;

    const isCurrentRequest = () => editFetchRequestIdRef.current === requestId;

    try {
      const response = await getAgentAuthentication({
        variables: {
          agentName: contribution.agentName,
        },
      });
      if (!isCurrentRequest()) return;

      const apiResponse = response?.data?.agentAuthenticationByAgentName;
      if (!apiResponse || typeof apiResponse !== "object") {
        showAuthResultDialog({
          variant: "destructive",
          title: tr("ppl.registerActivate.dashboard.authModal.fetchFailed", { defaultValue: "Authentication Fetch Failed" }),
          description: tr("ppl.registerActivate.dashboard.authModal.fetchFailedDesc", { defaultValue: "Unable to fetch authentication details. Please try again later." }),
        });
        return;
      }
      if (!isHttpOkStatus(apiResponse.statusCode)) {
        showAuthResultDialog({
          variant: "destructive",
          title: tr("ppl.registerActivate.dashboard.authModal.fetchFailed", { defaultValue: "Authentication Fetch Failed" }),
          description:
            String(apiResponse.statusMessage || "").trim() ||
            tr("ppl.registerActivate.dashboard.authModal.fetchFailedDefault", { defaultValue: "Failed to fetch authentication details." }),
        });
        return;
      }
      const authData = apiResponse?.data;
      if (!authData) {
        showAuthResultDialog({
          variant: "destructive",
          title: tr("ppl.registerActivate.dashboard.authModal.fetchFailed", { defaultValue: "Authentication Fetch Failed" }),
          description: tr("ppl.registerActivate.dashboard.authModal.noAuthFound", { defaultValue: "No authentication details found for this agent." }),
        });
        return;
      }
      const authType = String(authData?.authType || "").trim().toLowerCase();
      const formData = {
        agentAuthenticationId: authData?.agentAuthenticationId,
        mcpAuthenticationType: authType,
        mcpBearerToken:
          authType === "bearer" || authType === "api_key"
            ? authData?.token || ""
            : "",
        mcpJwtToken:
          authType === "jwt"
            ? authData?.token || ""
            : "",
        mcpOAuthClientId:
          authType === "oauth"
            ? authData?.clientId || ""
            : "",
        mcpOAuthClientSecret:
          authType === "oauth"
            ? authData?.clientSecret || ""
            : "",
        mcpOAuthClientScope:
          authType === "oauth"
            ? String(authData?.clientScope || authData?.scope || "").trim()
            : "",
        mcpOAuthTokenUrl:
          authType === "oauth"
            ? authData?.tokenEndpoint || ""
            : "",
      };
      const clonedOldAuthDetails = deepCloneAuthDetails(formData);
      setEditData(formData);
      setVisibleAuthSecrets(VISIBLE_AUTH_SECRETS_INITIAL);
      setAuthFieldErrors(AUTH_FIELD_ERRORS_INITIAL);
      setAuthFieldsDirty(false);
      setOldAuthDetails(clonedOldAuthDetails);
      oldAuthDetailsRef.current = clonedOldAuthDetails;
      isEditModalOpenRef.current = true;
      setIsEditModalOpen(true);
    } catch (error) {
      console.error("Failed to fetch authentication data", error);
      if (!isCurrentRequest()) return;
      showAuthResultDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.dashboard.authModal.fetchFailed", { defaultValue: "Authentication Fetch Failed" }),
        description:
          String(error?.message || "").trim() ||
          tr("ppl.registerActivate.dashboard.authModal.fetchFailedDesc", { defaultValue: "Unable to fetch authentication details. Please try again later." }),
      });
    } finally {
      if (isCurrentRequest()) {
        setEditLoadingRowId(null);
      }
    }
  };

  const [expanded, setExpanded] = useState(new Set());
  const [selectedValidationMap, setSelectedValidationMap] = useState({});
  const [reportStateMap, setReportStateMap] = useState({});
  const [getReport] = useLazyQuery(fetchDataHubFileContent, { fetchPolicy: "no-cache" });
  const [getAgentAuthentication] = useLazyQuery(
    AGENT_AUTHENTICATION_BY_AGENT_NAME,
    {
      fetchPolicy: "no-cache",
    }
  );
  const [fetchManifestFromObjectStore] = useLazyQuery(
    FETCH_MANIFEST_FROM_OBJECT_STORE,
    {
      fetchPolicy: "no-cache",
    }
  );
  const [validateA2aAgent] = useLazyQuery(VALIDATE_A2A_AGENT, {
    fetchPolicy: "no-cache",
  });
  const [validateMcpAgent] = useLazyQuery(VALIDATE_MCP_AGENT, {
    fetchPolicy: "no-cache",
  });
  const [updateAgentAuthentication] = useMutation(
    PACKAGED_AGENT_UPDATE_AGENT_AUTHENTICATION
  );
  const failedToFetchReportMessage = tr("ppl.registerActivate.dashboard.table.failedToFetchReport", { defaultValue: "Failed to fetch report" });
  const toggle = (id) => setExpanded(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const canExpandForReport = (c) => {
    if (String(selectedAssetType || "").trim().toLowerCase() === "skill") {
      return false;
    }
    const normalizedStatus = String(c?.status || '').toLowerCase().replace(/[\s-]+/g, '_');
    return normalizedStatus === 'failed';
  };
  const normalizeIdentity = (value) => String(value || "").trim().toLowerCase();
  const currentUserIdentities = useMemo(() => {
    const identities = [
      normalizeIdentity(userEmail),
      normalizeIdentity(userUsername),
      normalizeIdentity(user),
    ].filter(Boolean);
    return new Set(identities);
  }, [userEmail, userUsername, user]);
  const isOwnerMatch = (owner) => {
    const normalizedOwner = normalizeIdentity(owner);
    if (!normalizedOwner || currentUserIdentities.size === 0) return false;
    // Admins can operate on any contribution (package / review / fix).
    if (hasAdminRole) return true;
    return currentUserIdentities.has(normalizedOwner);
  };
  // Exact owner match for auth-edit pen icon — no admin bypass.
  const isLoggedInContributor = (owner) => {
    const normalizedOwner = normalizeIdentity(owner);
    if (!normalizedOwner || currentUserIdentities.size === 0) return false;
    return currentUserIdentities.has(normalizedOwner);
  };
  const handleReportDisplay = async (contributionId, validationId) => {
    const filePath = `contribution/agent/${contributionId}/validations/${validationId}/report.json`;
    setReportStateMap((prev) => ({ ...prev, [contributionId]: { loading: true, error: "", data: null } }));
    try {
      const response = await getReport({
        variables: {
          filePath,
          fileName: "report.json",
        },
      });
      const payload = response?.data?.fetchDataHubFileContent;
      const parsedReport = normalizeReportPayload(payload?.data, tr);
      const isSuccess = Number(payload?.statusCode) === 200 && parsedReport;
      if (!isSuccess) {
        const resolvedMessage = String(payload?.statusMessage || "").trim() || failedToFetchReportMessage;
        setReportStateMap((prev) => ({
          ...prev,
          [contributionId]: {
            loading: false,
            error: resolvedMessage,
            data: null,
          },
        }));
        return;
      }
      setReportStateMap((prev) => ({
        ...prev,
        [contributionId]: {
          loading: false,
          error: "",
          data: parsedReport,
        },
      }));
    } catch {
      setReportStateMap((prev) => ({
        ...prev,
        [contributionId]: {
          loading: false,
          error: failedToFetchReportMessage,
          data: null,
        },
      }));
    }
  };
  const handleToggle = async (contribution) => {
    const isRowEnabled = contribution?.enabledForUser !== false;
    if (!isRowEnabled) return;
    const id = contribution.id;
    const isOpen = expanded.has(id);
    toggle(id);
    if (isOpen || !canExpandForReport(contribution)) return;
    const firstValidation = contribution?.data?.[0];
    const validationId = firstValidation?.id || firstValidation?.validationId;
    if (!validationId) return;
    setSelectedValidationMap((prev) => ({ ...prev, [id]: validationId }));
    await handleReportDisplay(contribution.contributionId, validationId);
  };
  const handleSwitchValidation = async (contribution, validation) => {
    const isRowEnabled = contribution?.enabledForUser !== false;
    if (!isRowEnabled) return;
    const validationId = validation?.id || validation?.validationId;
    if (!validationId) return;
    setSelectedValidationMap((prev) => ({ ...prev, [contribution.id]: validationId }));
    await handleReportDisplay(contribution.contributionId, validationId);
  };
  const applyAuthDetailsToForm = (authDetails) => {
    if (!authDetails || typeof authDetails !== "object") return;
    setEditData(deepCloneAuthDetails(authDetails));
    setAuthFieldErrors(AUTH_FIELD_ERRORS_INITIAL);
    setAuthFieldsDirty(false);
  };

  const rollbackToOldAuthDetails = async () => {
    const contribution =
      selectedAuthContributionRef.current || selectedAuthContribution;
    const previousAuth = oldAuthDetailsRef.current || oldAuthDetails;
    const agentAuthenticationId = previousAuth?.agentAuthenticationId;

    const finishBusy = () => {
      setIsAuthRollbackLoading(false);
      setIsAuthValidationLoading(false);
      authFlowBusyRef.current = false;
    };

    if (!previousAuth) {
      finishBusy();
      return { ok: false, message: "Previous authentication details are unavailable." };
    }
    if (agentAuthenticationId == null || agentAuthenticationId === "") {
      finishBusy();
      return { ok: false, message: "Authentication Id not found." };
    }

    const built = buildAuthUpdateInput(previousAuth, contribution, tr);
    if (!built.ok) {
      finishBusy();
      return {
        ok: false,
        message:
          built.message ||
          tr("ppl.registerActivate.dashboard.authModal.updateFailedDefault", {
            defaultValue: "Failed to update authentication details.",
          }),
      };
    }

    setIsAuthRollbackLoading(true);
    authFlowBusyRef.current = true;
    try {
      const response = await updateAgentAuthentication({
        variables: {
          agentAuthenticationId,
          input: built.input,
        },
      });
      const payload = response?.data?.updateAgentAuthentication;
      if (!payload || typeof payload !== "object") {
        return { ok: false, message: "Failed to restore previous authentication details." };
      }
      if (payload.statusCode == null || payload.statusCode === "") {
        return {
          ok: false,
          message: getAuthUpdateFailureMessage(payload, tr),
        };
      }
      if (!isHttpOkStatus(payload.statusCode)) {
        return {
          ok: false,
          message: getAuthUpdateFailureMessage(payload, tr),
        };
      }
      applyAuthDetailsToForm(previousAuth);
      return { ok: true };
    } catch (error) {
      console.error("Deployed agent auth rollback failed", error);
      return {
        ok: false,
        message:
          String(error?.message || "").trim() ||
          "Failed to restore previous authentication details.",
      };
    } finally {
      finishBusy();
    }
  };

  const handleAuthResultDialogOpenChange = (open) => {
    if (open) {
      authResultDialogOpenRef.current = true;
      setAuthResultDialogOpen(true);
      return;
    }
    if (authResultCloseInFlightRef.current) return;
    authResultCloseInFlightRef.current = true;

    const onClose = authResultOnCloseRef.current;
    authResultOnCloseRef.current = null;
    authResultDialogOpenRef.current = false;
    setAuthResultDialogOpen(false);

    try {
      if (typeof onClose === "function") {
        onClose();
      }
      if (authEditCancelledRef.current && !authFlowBusyRef.current) {
        clearAuthEditSession();
      }
    } finally {
      authResultCloseInFlightRef.current = false;
    }
  };

  const showAuthUpdateFailure = (description) => {
    setIsAuthValidationLoading(false);
    authFlowBusyRef.current = false;
    setIsAuthValidateBlocked(true);
    showAuthResultDialog({
      variant: "destructive",
      title: tr("ppl.registerActivate.dashboard.authModal.updateFailed", {
        defaultValue: "Authentication Update Failed",
      }),
      description:
        String(description || "").trim() ||
        tr("ppl.registerActivate.dashboard.authModal.updateFailedDefault", {
          defaultValue: "Failed to update authentication details.",
        }),
    });
  };

  const handlePostUpdateFailure = async ({ title, description, sections = [] }) => {
    const rollbackResult = await rollbackToOldAuthDetails();

    if (authEditCancelledRef.current) {
      clearAuthEditSession();
      return;
    }

    if (!rollbackResult.ok) {
      setIsAuthValidateBlocked(true);
      showAuthResultDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.dashboard.authModal.rollbackFailed", { defaultValue: "Rollback Failed" }),
        description:
          tr("ppl.registerActivate.dashboard.authModal.rollbackFailedDesc", { defaultValue: "Agent validation failed, and restoring previous authentication details also failed. Please reopen the popup and verify the authentication details." }),
      });
      return;
    }

    setIsAuthValidateBlocked(false);
    if (!isEditModalOpenRef.current) {
      isEditModalOpenRef.current = true;
      setIsEditModalOpen(true);
    }
    showAuthResultDialog({
      variant: "destructive",
      title,
      description,
      sections,
    });
  };

  const handleValidateAuthentication = async () => {
    if (
      isAuthValidationLoading ||
      isAuthRollbackLoading ||
      isAuthValidateBlocked ||
      authResultDialogOpen
    ) {
      return;
    }

    if (!authFieldsDirty) {
      return;
    }

    const contribution =
      selectedAuthContributionRef.current || selectedAuthContribution;
    if (!contribution) {
      showAuthUpdateFailure(
        tr("ppl.registerActivate.dashboard.authModal.contributionMissing", {
          defaultValue: "Selected contribution is missing.",
        })
      );
      return;
    }

    const contributionId = String(contribution?.contributionId || "").trim();
    const agentAuthenticationId = editData?.agentAuthenticationId;
    const previousAuth = oldAuthDetailsRef.current || oldAuthDetails;

    if (agentAuthenticationId == null || agentAuthenticationId === "") {
      showAuthUpdateFailure(
        tr("ppl.registerActivate.dashboard.authModal.authIdMissing", {
          defaultValue: "Authentication Id not found.",
        })
      );
      return;
    }
    if (!previousAuth) {
      showAuthUpdateFailure(
        tr("ppl.registerActivate.dashboard.authModal.previousAuthMissing", {
          defaultValue: "Previous authentication details are unavailable.",
        })
      );
      return;
    }
    if (!contributionId) {
      showAuthResultDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.dashboard.authModal.manifestFetchFailed", { defaultValue: "Manifest Fetch Failed" }),
        description: tr("ppl.registerActivate.dashboard.authModal.manifestFetchFailedDesc", { defaultValue: "Unable to fetch manifest for validation." }),
      });
      return;
    }

    const built = buildAuthUpdateInput(editData, contribution, tr);
    if (!built.ok) {
      if (built.fieldErrors && typeof built.fieldErrors === "object") {
        setAuthFieldErrors(built.fieldErrors);
        return;
      }
      showAuthResultDialog({
        variant: "destructive",
        title: tr("ppl.registerActivate.dashboard.authModal.updateFailed", { defaultValue: "Authentication Update Failed" }),
        description: built.message || tr("ppl.registerActivate.dashboard.authModal.updateFailedDefault", { defaultValue: "Failed to update authentication details." }),
      });
      return;
    }
    setAuthFieldErrors(AUTH_FIELD_ERRORS_INITIAL);

    authEditCancelledRef.current = false;
    setIsAuthValidateBlocked(false);
    setAuthValidationLoading(true);
    let authUpdated = false;
    let updateSuccessMessage = "";

    try {
      // Save updated auth details first
      let updatePayload;
      try {
        const updateResponse = await updateAgentAuthentication({
          variables: {
            agentAuthenticationId,
            input: built.input,
          },
        });
        updatePayload = updateResponse?.data?.updateAgentAuthentication;
      } catch (error) {
        console.error("Deployed agent auth update failed", error);
        showAuthUpdateFailure(
          String(error?.message || "").trim() ||
            tr("ppl.registerActivate.dashboard.authModal.updateFailedDefault", {
              defaultValue: "Failed to update authentication details.",
            })
        );
        return;
      }

      if (!updatePayload || typeof updatePayload !== "object") {
        showAuthUpdateFailure(tr("ppl.registerActivate.dashboard.authModal.updateFailedDefault", { defaultValue: "Failed to update authentication details." }));
        return;
      }
      if (updatePayload.statusCode == null || updatePayload.statusCode === "") {
        showAuthUpdateFailure(getAuthUpdateFailureMessage(updatePayload, tr));
        return;
      }
      if (!isHttpOkStatus(updatePayload.statusCode)) {
        showAuthUpdateFailure(getAuthUpdateFailureMessage(updatePayload, tr));
        return;
      }

      authUpdated = true;
      updateSuccessMessage = getAuthUpdateSuccessMessage(updatePayload);

      // Fetch manifest from object store
      let manifestResponse;
      try {
        manifestResponse = await fetchManifestFromObjectStore({
          variables: { contributionId },
        });
      } catch (error) {
        console.error("Deployed agent manifest fetch failed", error);
        await handlePostUpdateFailure({
          title: tr("ppl.registerActivate.dashboard.authModal.manifestFetchFailed", { defaultValue: "Manifest Fetch Failed" }),
          description:
            String(error?.message || "").trim() ||
            tr("ppl.registerActivate.dashboard.authModal.manifestFetchFailedDesc", { defaultValue: "Unable to fetch manifest for validation." }),
        });
        return;
      }

      const manifestPayload = manifestResponse?.data?.fetchManifestFromObjectStore;
      if (!manifestPayload || typeof manifestPayload !== "object") {
        await handlePostUpdateFailure({
          title: tr("ppl.registerActivate.dashboard.authModal.manifestFetchFailed", { defaultValue: "Manifest Fetch Failed" }),
          description: tr("ppl.registerActivate.dashboard.authModal.manifestFetchFailedDesc", { defaultValue: "Unable to fetch manifest for validation." }),
        });
        return;
      }
      if (!isHttpOkStatus(manifestPayload.statusCode)) {
        await handlePostUpdateFailure({
          title: tr("ppl.registerActivate.dashboard.authModal.manifestFetchFailed", { defaultValue: "Manifest Fetch Failed" }),
          description:
            String(manifestPayload.statusMessage || "").trim() ||
            tr("ppl.registerActivate.dashboard.authModal.manifestFetchFailedDesc", { defaultValue: "Unable to fetch manifest for validation." }),
        });
        return;
      }

      const parsedResult = parseManifestPayloadData(manifestPayload.data);
      if (parsedResult.error === "missing") {
        await handlePostUpdateFailure({
          title: tr("ppl.registerActivate.dashboard.authModal.manifestFetchFailed", { defaultValue: "Manifest Fetch Failed" }),
          description: tr("ppl.registerActivate.dashboard.authModal.manifestFetchFailedDesc", { defaultValue: "Unable to fetch manifest for validation." }),
        });
        return;
      }
      if (parsedResult.error === "invalid" || !parsedResult.parsed) {
        await handlePostUpdateFailure({
          title: tr("ppl.registerActivate.dashboard.authModal.manifestFetchFailed", { defaultValue: "Manifest Fetch Failed" }),
          description: tr("ppl.registerActivate.dashboard.authModal.manifestParseError", { defaultValue: "Unable to parse manifest fetched from object store." }),
        });
        return;
      }

      const validationTypeResult = resolveAuthValidationType(
        contribution,
        parsedResult.parsed
      );
      if (validationTypeResult.error === "both") {
        await handlePostUpdateFailure({
          title: tr("ppl.registerActivate.dashboard.authModal.validationTypeMissing", { defaultValue: "Validation Type Missing" }),
          description: validationTypeResult.message,
        });
        return;
      }
      if (validationTypeResult.error === "missing" || !validationTypeResult.type) {
        await handlePostUpdateFailure({
          title: tr("ppl.registerActivate.dashboard.authModal.validationTypeMissing", { defaultValue: "Validation Type Missing" }),
          description:
            validationTypeResult.message ||
            tr("ppl.registerActivate.dashboard.authModal.validationTypeUndetermined", { defaultValue: "Unable to determine whether this agent is A2A or MCP compliant." }),
        });
        return;
      }

      let manifestFile;
      try {
        manifestFile = buildManifestFileFromParsed(parsedResult.parsed);
      } catch {
        await handlePostUpdateFailure({
          title: tr("ppl.registerActivate.dashboard.authModal.manifestFetchFailed", { defaultValue: "Manifest Fetch Failed" }),
          description: tr("ppl.registerActivate.dashboard.authModal.manifestParseError", { defaultValue: "Unable to parse manifest fetched from object store." }),
        });
        return;
      }
      if (!manifestFile) {
        await handlePostUpdateFailure({
          title: tr("ppl.registerActivate.dashboard.authModal.manifestFetchFailed", { defaultValue: "Manifest Fetch Failed" }),
          description: tr("ppl.registerActivate.dashboard.authModal.manifestParseError", { defaultValue: "Unable to parse manifest fetched from object store." }),
        });
        return;
      }

      // Validate A2A or MCP using manifestFile only
      let validationResponse;
      try {
        if (validationTypeResult.type === "a2a") {
          const { data, error: gqlErr } = await validateA2aAgent({
            variables: {
              manifestFile,
            },
          });
          if (gqlErr) {
            await handlePostUpdateFailure({
              title: tr("ppl.registerActivate.dashboard.authModal.validationFailed", { defaultValue: "Agent Validation Failed" }),
              description: tr("ppl.registerActivate.dashboard.authModal.validationFailedDesc", { defaultValue: AGENT_VALIDATION_FAILED_MESSAGE }),
            });
            return;
          }
          validationResponse = data?.validateA2AAgent;
        } else {
          const { data, error: gqlErr } = await validateMcpAgent({
            variables: {
              manifestFile,
            },
          });
          if (gqlErr) {
            await handlePostUpdateFailure({
              title: tr("ppl.registerActivate.dashboard.authModal.validationFailed", { defaultValue: "Agent Validation Failed" }),
              description: tr("ppl.registerActivate.dashboard.authModal.validationFailedDesc", { defaultValue: AGENT_VALIDATION_FAILED_MESSAGE }),
            });
            return;
          }
          validationResponse = data?.validateMcpAgent;
        }
      } catch (error) {
        console.error("Deployed agent auth validation failed", error);
        await handlePostUpdateFailure({
          title: tr("ppl.registerActivate.dashboard.authModal.validationFailed", { defaultValue: "Agent Validation Failed" }),
          description: tr("ppl.registerActivate.dashboard.authModal.validationFailedDesc", { defaultValue: AGENT_VALIDATION_FAILED_MESSAGE }),
        });
        return;
      }

      if (!validationResponse || typeof validationResponse !== "object") {
        await handlePostUpdateFailure({
          title: tr("ppl.registerActivate.dashboard.authModal.validationFailed", { defaultValue: "Agent Validation Failed" }),
          description: tr("ppl.registerActivate.dashboard.authModal.validationFailedDesc", { defaultValue: AGENT_VALIDATION_FAILED_MESSAGE }),
        });
        return;
      }

      if (validationResponse.statusCode == null || validationResponse.statusCode === "") {
        await handlePostUpdateFailure({
          title: tr("ppl.registerActivate.dashboard.authModal.validationFailed", { defaultValue: "Agent Validation Failed" }),
          description: tr("ppl.registerActivate.dashboard.authModal.validationFailedDesc", { defaultValue: AGENT_VALIDATION_FAILED_MESSAGE }),
        });
        return;
      }

      if (!isHttpOkStatus(validationResponse.statusCode)) {
        await handlePostUpdateFailure({
          title: tr("ppl.registerActivate.dashboard.authModal.validationFailed", { defaultValue: "Agent Validation Failed" }),
          description: tr("ppl.registerActivate.dashboard.authModal.validationFailedDesc", { defaultValue: AGENT_VALIDATION_FAILED_MESSAGE }),
        });
        return;
      }

      // Validation success — keep updated auth
      setIsAuthValidationLoading(false);
      authFlowBusyRef.current = false;
      setIsAuthValidateBlocked(false);
      const validationMessage = String(validationResponse.statusMessage || "").trim();
      const successDescription =
        updateSuccessMessage ||
        tr("ppl.registerActivate.dashboard.authModal.validationSuccessDesc", {
          defaultValue: "Authentication details updated and agent validation completed successfully.",
        });
      showAuthResultDialog({
        variant: "success",
        title: tr("ppl.registerActivate.dashboard.authModal.validationSucceeded", {
          defaultValue: "Agent Validation Succeeded",
        }),
        description: successDescription,
        sections: validationMessage
          ? [{
              label: tr("ppl.registerActivate.dashboard.authModal.validationSectionLabel", {
                defaultValue: "Validation",
              }),
              items: [validationMessage],
            }]
          : [],
        onClose: () => {
          isEditModalOpenRef.current = false;
          setIsEditModalOpen(false);
          clearAuthEditSession();
        },
      });
    } catch (error) {
      console.error("Deployed agent auth validate flow failed", error);
      if (authUpdated) {
        await handlePostUpdateFailure({
          title: tr("ppl.registerActivate.dashboard.authModal.validationFailed", { defaultValue: "Agent Validation Failed" }),
          description: tr("ppl.registerActivate.dashboard.authModal.validationFailedDesc", { defaultValue: AGENT_VALIDATION_FAILED_MESSAGE }),
        });
        return;
      }
      showAuthUpdateFailure(
        String(error?.message || "").trim() ||
          tr("ppl.registerActivate.dashboard.authModal.updateFailedDefault", { defaultValue: "Failed to update authentication details." })
      );
    }
  };

  const authFlowBusy = isAuthValidationLoading || isAuthRollbackLoading;
  const authValidateDisabled =
    authFlowBusy ||
    isAuthValidateBlocked ||
    authResultDialogOpen ||
    !authFieldsDirty;
  const authPrimaryLabel = authFlowBusy ? tr("ppl.registerActivate.dashboard.authModal.validating", { defaultValue: "Validating..." }) : tr("ppl.registerActivate.dashboard.authModal.validate", { defaultValue: "Validate" });
  const authDialogThemeClass = theme === "dark" ? "dark" : undefined;
  const authDialogThemeStyle = contributionThemeVars(theme);
  const handleAuthPrimaryClick = () => {
    void handleValidateAuthentication();
  };
  return (
    <div className="rounded-lg border bg-card">
      <ScrollArea className="w-full">
      <Table className="min-w-[1100px]">
        <TableHeader><TableRow>
          <TableHead className="w-[40px]"></TableHead>
          <TableHead className="min-w-[320px]">{tr("common.asset", { defaultValue: "Asset" })}</TableHead>
          <TableHead>{tr("common.type", { defaultValue: "Type" })}</TableHead>
          <TableHead>{tr("common.version", { defaultValue: "Version" })}</TableHead>
          <TableHead>{tr("common.status", { defaultValue: "Status" })}</TableHead>
          <TableHead>{tr("common.duration", { defaultValue: "Duration" })}</TableHead>
          <TableHead>{tr("common.owner", { defaultValue: "Owner" })}</TableHead>
          <TableHead className="text-right">{tr("common.actions", { defaultValue: "Actions" })}</TableHead>
        </TableRow></TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={8} className="py-10">
                <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {tr("ppl.registerActivate.dashboard.table.loading", { defaultValue: "Loading contributions..." })}
                </div>
              </TableCell>
            </TableRow>
          ) : contributions.map(c => (
            <Collapsible key={c.id} asChild open={expanded.has(c.id) && c.enabledForUser !== false}>
              <>
                {(() => {
                  const isRowEnabled = c.enabledForUser !== false;
                  const normalizedStatus = String(c.status || '')
                    .toLowerCase()
                    .replace(/[\s-]+/g, '_');
                  const normalizedType = String(c.contributionType || '')
                    .toLowerCase()
                    .replace(/[\s-]+/g, '_');
                  const normalizedAssetType = String(selectedAssetType || "").trim().toLowerCase();
                  const isSkillAsset = normalizedAssetType === "skill";
                  const isPluginAsset = normalizedAssetType === "plugin";
                  const reviewTargetId = Number(isSkillAsset ? c.id : isPluginAsset ? c.pluginId : c.agentId);
                  const durationHours = getDurationHours(c.durationInStatus);
                  const ownerMatched = isOwnerMatch(c.owner);
                  const canEdit =
                    String(selectedAssetType || "").trim().toLowerCase() === "agent" &&
                    isDeployedAgentRow(c) &&
                    isLoggedInContributor(c.owner);
                  const editRowId = getAuthEditRowId(c);
                  const isEditLoading =
                    editLoadingRowId != null && String(editLoadingRowId) === editRowId;
                  const canPackage = !isSkillAsset && !isPluginAsset && normalizedStatus === 'validated' && hasContributorRole && ownerMatched;
                  const canRequestReview = (
                    isSkillAsset
                      ? (
                        // Source skills: keep existing "validated" behavior.
                        normalizedStatus === "validated" ||
                        // Deployed skills: allow review right after save from dashboard.
                        ((normalizedType === "deployed" || normalizedType === "deployed_skill") &&
                          ["saved", "draft", "submitted"].includes(normalizedStatus))
                      )
                      : isPluginAsset
                        ? normalizedStatus === "validated"
                      : normalizedStatus === 'packaged'
                  ) && hasContributorRole
                    && (isSkillAsset || ownerMatched)
                    && Number.isFinite(reviewTargetId)
                    && reviewTargetId > 0
                    && (isSkillAsset || isPluginAsset || (
                      String(c.branch || "").trim().length > 0 &&
                      String(c.agentName || "").trim().length > 0
                    ));
                  const canFixActions = normalizedStatus === 'needs_changes' && hasContributorRole && ownerMatched;
                  const canValidate = normalizedStatus === "submitted"
                    && (isPluginAsset
                      ? (normalizedType === "platform_specific" || normalizedType === "platformspecific")
                      : normalizedType === "source")
                    && hasContributorRole
                    && ownerMatched
                    && String(c.contributionId || "").trim().length > 0;
                  const deployedValue = String(c?.deployed ?? "").trim().toLowerCase();
                  const isDeployedFlagTrue =
                    c?.deployed === true || deployedValue === "true" || deployedValue === "1";
                  const canUpdateDeployed =
                    normalizedType === "deployed" &&
                    normalizedStatus === "approved" &&
                    isDeployedFlagTrue;
                  const canUpdateDeployedNow =
                    c?.enabledForUser === true ||
                    String(c?.enabledForUser ?? "").trim().toLowerCase() === "true" ||
                    String(c?.enabledForUser ?? "").trim() === "1";
                  return (
                    <TableRow className={cn("transition-colors", canExpandForReport(c) && "bg-destructive/5", expanded.has(c.id) && "border-b-0", !isRowEnabled && "opacity-60")}>
                      <TableCell>{canExpandForReport(c) && isRowEnabled && <CollapsibleTrigger asChild><Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => handleToggle(c)}>{expanded.has(c.id) ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</Button></CollapsibleTrigger>}</TableCell>
                      <TableCell className="min-w-[320px]"><div className="flex flex-col"><span className="font-medium text-foreground">{c.agentName}</span></div></TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getTypeIcon(normalizedType)}
                          <span className="text-sm">
                            {normalizedType === "dataproduct"
                              ? "dataproduct"
                              : (isPluginAsset && getPluginTypeLabel(normalizedType, tr))
                                ? getPluginTypeLabel(normalizedType, tr)
                              : tr(`ppl.registerActivate.dashboard.contributionTypes.${normalizedType}`, {
                                defaultValue: getContributionTypeLabel(c.contributionType, tr) || String(c.contributionType || ""),
                              })}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell><span className="text-sm text-muted-foreground">{String(c.version || "").trim() || "-"}</span></TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getStatusIcon(c.status)}
                          <Badge
                            variant={normalizedStatus === 'approved' ? 'default' : (normalizedStatus === 'failed' || normalizedStatus === 'rejected') ? 'destructive' : 'secondary'}
                            className={cn(normalizedStatus === 'approved' && "bg-emerald-500")}
                          >
                            {tr(`ppl.registerActivate.dashboard.status.${normalizedStatus}`, {
                              defaultValue: getStatusLabel(c.status, tr) || String(c.status || ""),
                            })}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell><div className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-muted-foreground" /><span className={cn("text-sm", durationHours > 72 && "text-amber-600 font-medium", durationHours > 120 && "text-destructive font-medium")}>{formatDuration(c.durationInStatus, tr)}</span></div></TableCell>
                      <TableCell><span className="text-sm text-muted-foreground">{c.owner}</span></TableCell>
                      <TableCell className="text-right"><div className="flex items-center justify-end gap-1">
                        {canUpdateDeployed && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 gap-1 text-xs"
                            disabled={!canUpdateDeployedNow}
                            onClick={() => onUpdate?.(c)}
                          >
                            {tr("common.update", { defaultValue: "Update" })}
                          </Button>
                        )}
                          {/* Edit button */}
                        {canEdit && (<div className="group relative inline-flex">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            disabled={isEditLoading}
                            onClick={() => handleEditClick(c)}
                          >
                            {isEditLoading ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Edit2 className="h-3.5 w-3.5" />
                            )}
                          </Button>

                          <div className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 rounded-md border border-border bg-background px-2 py-1 text-[10px] text-muted-foreground opacity-0 shadow-md transition-opacity whitespace-nowrap group-hover:opacity-100 z-10">
                            {tr("common.edit", { defaultValue: "Edit" })}
                          </div>
                        </div>)}
                        {canFixActions && (
                          <>
                            <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" disabled={!isRowEnabled} onClick={() => onViewFix?.(c)}>
                              <Eye className="h-3.5 w-3.5" />
                              {tr("ppl.registerActivate.dashboard.actions.viewFix", { defaultValue: "View Fix" })}
                            </Button>
                            <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" disabled={!isRowEnabled} onClick={() => onResubmit?.(c)}>
                              <RefreshCw className="h-3.5 w-3.5" />
                              {tr("ppl.registerActivate.dashboard.actions.resubmit", { defaultValue: "Resubmit" })}
                            </Button>
                          </>
                        )}
                        {canPackage && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 gap-1 text-xs"
                            disabled={!isRowEnabled}
                            onClick={() => onPackage?.(c)}
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            {tr("ppl.registerActivate.dashboard.actions.package", { defaultValue: "Package" })}
                          </Button>
                        )}
                        {canRequestReview && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 gap-1 text-xs"
                            disabled={!isRowEnabled || requestReviewLoading}
                            onClick={() => onRequestReview?.(c)}
                          >
                            {requestReviewLoading ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <MessageSquare className="h-3.5 w-3.5" />
                            )}
                            {requestReviewLoading
                              ? tr("ppl.registerActivate.review.submitting", { defaultValue: "Submitting..." })
                              : isSkillAsset
                                ? tr("common.review", { defaultValue: "Review" })
                                : isPluginAsset
                                  ? tr("ppl.registerActivate.review.submit", { defaultValue: "Submit Review" })
                                  : tr("ppl.registerActivate.dashboard.actions.requestReview", { defaultValue: "Request Review" })}
                          </Button>
                        )}
                        {canValidate && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 gap-1 text-xs"
                            disabled={!isRowEnabled}
                            onClick={() => onValidate?.(c)}
                          >
                            <CircleCheck className="h-3.5 w-3.5" />
                            {tr("common.validate", { defaultValue: "Validate" })}
                          </Button>
                        )}
                      </div></TableCell>
                    </TableRow>
                  );
                })()}
                <CollapsibleContent asChild>
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    <TableCell colSpan={8} className="p-4">
                      <div className="space-y-4">
                        <div className="flex flex-wrap gap-2">
                          {(c.data || []).map((validator) => {
                            const validationId = validator?.id || validator?.validationId;
                            const isSelected = selectedValidationMap[c.id] === validationId;
                            const validatorStatus = String(validator?.validatorStatus || validator?.status || '').toLowerCase();
                            const isFailedValidator = validatorStatus.includes('fail');
                            const isPassedValidator = validatorStatus.includes('pass') || validatorStatus.includes('approved') || validatorStatus.includes('validated');
                            return (
                              <Button
                                key={String(validationId)}
                                size="sm"
                                variant="outline"
                                className={cn(
                                  "h-8 rounded-full px-3 text-xs font-semibold",
                                  isFailedValidator && isSelected && "border-red-600 bg-red-600 text-white hover:bg-red-600 hover:text-white",
                                  isFailedValidator && !isSelected && "border-red-200 bg-red-50 text-red-700 hover:bg-red-100 hover:text-red-700",
                                  isPassedValidator && isSelected && "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-600 hover:text-white",
                                  isPassedValidator && !isSelected && "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-700",
                                  !isFailedValidator && !isPassedValidator && isSelected && "border-muted-foreground bg-muted-foreground text-white hover:bg-muted-foreground hover:text-white",
                                  !isFailedValidator && !isPassedValidator && !isSelected && "border-border bg-transparent text-foreground hover:bg-muted/30"
                                )}
                                disabled={c.enabledForUser === false}
                                onClick={() => handleSwitchValidation(c, validator)}
                              >
                                {validator.validatorName}
                              </Button>
                            );
                          })}
                        </div>
                        {(reportStateMap[c.contributionId]?.loading || reportStateMap[c.contributionId]?.error || reportStateMap[c.contributionId]?.data) && (
                          <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-4">
                            <div className="flex items-start gap-3">
                              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/20">
                                <Sparkles className="h-4 w-4 text-primary" />
                              </div>
                              <div>
                                <h4 className="font-semibold text-foreground">
                                  {tr("ppl.registerActivate.dashboard.genAiFix.title", { defaultValue: "GenAI Fix Recommendation" })}
                                </h4>
                                <p className="text-xs text-muted-foreground">
                                  {tr("ppl.registerActivate.dashboard.genAiFix.subtitle", {
                                    defaultValue: "AI-powered analysis and suggested fix",
                                  })}
                                </p>
                              </div>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {tr("ppl.registerActivate.dashboard.genAiFix.body", {
                                defaultValue: "Validation results available here",
                              })}
                            </p>
                            <div>
                              {reportStateMap[c.contributionId]?.loading ? (
                                <p className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground">
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                  {tr("ppl.registerActivate.dashboard.genAiFix.loadingReport", {
                                    defaultValue: "Loading report...",
                                  })}
                                </p>
                              ) : reportStateMap[c.contributionId]?.error ? (
                                <p className="text-sm font-medium text-destructive">{failedToFetchReportMessage}</p>
                              ) : (
                                <div className="space-y-4">
                                  <div className="rounded-md border bg-card p-3">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                      {tr("common.name", { defaultValue: "Name" })}
                                    </p>
                                    <p className="mt-1 text-sm font-medium text-foreground">
                                      {reportStateMap[c.contributionId]?.data?.name ||
                                        tr("ppl.registerActivate.dashboard.genAiFix.fallbackReportName", {
                                          defaultValue: "Report",
                                        })}
                                    </p>
                                  </div>
                                  <div className="rounded-md border bg-card p-3">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                      {tr("ppl.registerActivate.dashboard.genAiFix.summaryLabel", {
                                        defaultValue: "Summary",
                                      })}
                                    </p>
                                    <p className="mt-1 text-sm text-foreground">
                                      {reportStateMap[c.contributionId]?.data?.summary ||
                                        tr("ppl.registerActivate.dashboard.genAiFix.noSummary", {
                                          defaultValue: "No summary available.",
                                        })}
                                    </p>
                                  </div>
                                  {(() => {
                                    const rawChecks = reportStateMap[c.contributionId]?.data?.checks;
                                    const parsedChecks = normalizeDeepJson(rawChecks);
                                    const hasChecks =
                                      (Array.isArray(parsedChecks) && parsedChecks.length > 0) ||
                                      (parsedChecks && typeof parsedChecks === "object" && !Array.isArray(parsedChecks) && Object.keys(parsedChecks).length > 0) ||
                                      (typeof parsedChecks === "string" && parsedChecks.trim().length > 0);
                                    if (!hasChecks) return null;
                                    const checksAsText =
                                      typeof parsedChecks === "string" ? parsedChecks : JSON.stringify(parsedChecks, null, 2);
                                    return (
                                      <div className="rounded-md border bg-card p-3 space-y-3">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                          {tr("ppl.registerActivate.dashboard.genAiFix.checksLabel", {
                                            defaultValue: "Checks",
                                          })}
                                        </p>
                                        <pre className="rounded-md border bg-muted/20 p-3 text-xs whitespace-pre-wrap">{checksAsText}</pre>
                                      </div>
                                    );
                                  })()}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                </CollapsibleContent>
              </>
            </Collapsible>
          ))}
        </TableBody>
      </Table>
      <ScrollBar orientation="horizontal" />
      </ScrollArea>
      <Dialog open={isEditModalOpen} onOpenChange={handleAuthEditModalOpenChange}>
        <DialogContent
          className={cn("max-w-2xl bg-background text-foreground border-border", authDialogThemeClass)}
          style={authDialogThemeStyle}
          data-theme={theme}
          onInteractOutside={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>{tr("ppl.registerActivate.dashboard.authModal.updateAuthTitle", { defaultValue: "Update Authentication Details" })}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Authentication Type */}
            <div className="space-y-2">
              <Label>{tr("ppl.registerActivate.dashboard.authModal.authTypeLabel", { defaultValue: "Authentication Type" })}</Label>
              <Input
                value={editData.mcpAuthenticationType || ""}
                disabled
                className="opacity-100 disabled:opacity-100 bg-muted text-foreground border-border disabled:text-foreground disabled:bg-muted"
              />
            </div>
            {/* API Key */}
            {(editData.mcpAuthenticationType === "api_key") && (
              <div className="space-y-2">
                <Label>{tr("ppl.registerActivate.dashboard.authModal.apiKeyLabel", { defaultValue: "API Key" })}</Label>
                <div className="relative">
                  <Input
                    type={visibleAuthSecrets.mcpBearerToken ? "text" : "password"}
                    autoComplete="off"
                    value={editData.mcpBearerToken}
                    disabled={authFlowBusy}
                    className={cn(
                      "bg-background text-foreground border-border pr-10",
                      authFieldErrors.mcpBearerToken && "border-destructive focus-visible:ring-destructive"
                    )}
                    onChange={(e) =>
                      updateAuthEditField({
                        mcpBearerToken: e.target.value,
                      })
                    }
                    placeholder={tr("ppl.registerActivate.dashboard.authModal.apiKeyPlaceholder", { defaultValue: "Enter API Key" })}
                  />
                  <button
                    type="button"
                    disabled={authFlowBusy}
                    onClick={() => toggleAuthSecretVisibility("mcpBearerToken")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:opacity-70 disabled:pointer-events-none disabled:opacity-50"
                    aria-label={
                      visibleAuthSecrets.mcpBearerToken
                        ? tr("ppl.registerActivate.dashboard.authModal.hideValue", { defaultValue: "Hide value" })
                        : tr("ppl.registerActivate.dashboard.authModal.showValue", { defaultValue: "Show value" })
                    }
                  >
                    {visibleAuthSecrets.mcpBearerToken ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {authFieldErrors.mcpBearerToken && (
                  <p className="text-xs text-destructive">{authFieldErrors.mcpBearerToken}</p>
                )}
              </div>
            )}
            {/* Bearer Token */}
            {(editData.mcpAuthenticationType === "bearer") && (
              <div className="space-y-2">
                <Label>{tr("ppl.registerActivate.dashboard.authModal.bearerTokenLabel", { defaultValue: "Bearer Token" })}</Label>
                <div className="relative">
                  <Input
                    type={visibleAuthSecrets.mcpBearerToken ? "text" : "password"}
                    autoComplete="off"
                    value={editData.mcpBearerToken}
                    disabled={authFlowBusy}
                    className={cn(
                      "bg-background text-foreground border-border pr-10",
                      authFieldErrors.mcpBearerToken && "border-destructive focus-visible:ring-destructive"
                    )}
                    onChange={(e) =>
                      updateAuthEditField({
                        mcpBearerToken: e.target.value,
                      })
                    }
                    placeholder={tr("ppl.registerActivate.dashboard.authModal.bearerTokenPlaceholder", { defaultValue: "Enter Bearer Token" })}
                  />
                  <button
                    type="button"
                    disabled={authFlowBusy}
                    onClick={() => toggleAuthSecretVisibility("mcpBearerToken")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:opacity-70 disabled:pointer-events-none disabled:opacity-50"
                    aria-label={
                      visibleAuthSecrets.mcpBearerToken
                        ? tr("ppl.registerActivate.dashboard.authModal.hideValue", { defaultValue: "Hide value" })
                        : tr("ppl.registerActivate.dashboard.authModal.showValue", { defaultValue: "Show value" })
                    }
                  >
                    {visibleAuthSecrets.mcpBearerToken ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {authFieldErrors.mcpBearerToken && (
                  <p className="text-xs text-destructive">{authFieldErrors.mcpBearerToken}</p>
                )}
              </div>
            )}
            {/* JWT */}
            {editData.mcpAuthenticationType === "jwt" && (
              <div className="space-y-2">
                <Label>{tr("ppl.registerActivate.dashboard.authModal.jwtLabel", { defaultValue: "JWT" })}</Label>
                <div className="relative">
                  <Input
                    type={visibleAuthSecrets.mcpJwtToken ? "text" : "password"}
                    autoComplete="off"
                    value={editData.mcpJwtToken}
                    disabled={authFlowBusy}
                    className={cn(
                      "bg-background text-foreground border-border pr-10",
                      authFieldErrors.mcpJwtToken && "border-destructive focus-visible:ring-destructive"
                    )}
                    onChange={(e) =>
                      updateAuthEditField({
                        mcpJwtToken: e.target.value,
                      })
                    }
                    placeholder={tr("ppl.registerActivate.dashboard.authModal.jwtPlaceholder", { defaultValue: "Enter JWT" })}
                  />
                  <button
                    type="button"
                    disabled={authFlowBusy}
                    onClick={() => toggleAuthSecretVisibility("mcpJwtToken")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:opacity-70 disabled:pointer-events-none disabled:opacity-50"
                    aria-label={
                      visibleAuthSecrets.mcpJwtToken
                        ? tr("ppl.registerActivate.dashboard.authModal.hideValue", { defaultValue: "Hide value" })
                        : tr("ppl.registerActivate.dashboard.authModal.showValue", { defaultValue: "Show value" })
                    }
                  >
                    {visibleAuthSecrets.mcpJwtToken ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {authFieldErrors.mcpJwtToken && (
                  <p className="text-xs text-destructive">{authFieldErrors.mcpJwtToken}</p>
                )}
              </div>
            )}
            {/* OAuth */}
            {editData.mcpAuthenticationType === "oauth" && (
              <div className="space-y-2">
                <div className="space-y-2">
                  <Label>{tr("ppl.registerActivate.dashboard.authModal.clientIdLabel", { defaultValue: "Client ID" })}</Label>
                  <Input
                    value={editData.mcpOAuthClientId}
                    placeholder={tr("ppl.registerActivate.dashboard.authModal.clientIdPlaceholder", { defaultValue: "Client ID" })}
                    disabled={authFlowBusy}
                    className={cn(
                      "bg-background text-foreground border-border",
                      authFieldErrors.mcpOAuthClientId && "border-destructive focus-visible:ring-destructive"
                    )}
                    onChange={(e) =>
                      updateAuthEditField({
                        mcpOAuthClientId: e.target.value,
                      })
                    }
                  />
                  {authFieldErrors.mcpOAuthClientId && (
                    <p className="text-xs text-destructive">{authFieldErrors.mcpOAuthClientId}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>{tr("ppl.registerActivate.dashboard.authModal.clientSecretLabel", { defaultValue: "Client Secret" })}</Label>
                  <div className="relative">
                    <Input
                      type={visibleAuthSecrets.mcpOAuthClientSecret ? "text" : "password"}
                      autoComplete="off"
                      value={editData.mcpOAuthClientSecret}
                      placeholder={tr("ppl.registerActivate.dashboard.authModal.clientSecretPlaceholder", { defaultValue: "Client Secret" })}
                      disabled={authFlowBusy}
                      className={cn(
                        "bg-background text-foreground border-border pr-10",
                        authFieldErrors.mcpOAuthClientSecret && "border-destructive focus-visible:ring-destructive"
                      )}
                      onChange={(e) =>
                        updateAuthEditField({
                          mcpOAuthClientSecret: e.target.value,
                        })
                      }
                    />
                    <button
                      type="button"
                      disabled={authFlowBusy}
                      onClick={() => toggleAuthSecretVisibility("mcpOAuthClientSecret")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:opacity-70 disabled:pointer-events-none disabled:opacity-50"
                      aria-label={
                        visibleAuthSecrets.mcpOAuthClientSecret
                          ? tr("ppl.registerActivate.dashboard.authModal.hideValue", { defaultValue: "Hide value" })
                          : tr("ppl.registerActivate.dashboard.authModal.showValue", { defaultValue: "Show value" })
                      }
                    >
                      {visibleAuthSecrets.mcpOAuthClientSecret ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {authFieldErrors.mcpOAuthClientSecret && (
                    <p className="text-xs text-destructive">{authFieldErrors.mcpOAuthClientSecret}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>{tr("ppl.registerActivate.dashboard.authModal.clientScopeLabel", { defaultValue: "Client Scope" })}</Label>
                  <Input
                    value={editData.mcpOAuthClientScope}
                    placeholder={tr("ppl.registerActivate.dashboard.authModal.clientScopePlaceholder", { defaultValue: "Client Scope" })}
                    disabled={authFlowBusy}
                    className={cn(
                      "bg-background text-foreground border-border",
                      authFieldErrors.mcpOAuthClientScope && "border-destructive focus-visible:ring-destructive"
                    )}
                    onChange={(e) =>
                      updateAuthEditField({
                        mcpOAuthClientScope: e.target.value,
                      })
                    }
                  />
                  {authFieldErrors.mcpOAuthClientScope && (
                    <p className="text-xs text-destructive">{authFieldErrors.mcpOAuthClientScope}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>{tr("ppl.registerActivate.dashboard.authModal.tokenUrlLabel", { defaultValue: "Token URL" })}</Label>
                  <Input
                    value={editData.mcpOAuthTokenUrl}
                    placeholder={tr("ppl.registerActivate.dashboard.authModal.tokenUrlPlaceholder", { defaultValue: "https://..." })}
                    disabled={authFlowBusy}
                    className={cn(
                      "bg-background text-foreground border-border",
                      authFieldErrors.mcpOAuthTokenUrl && "border-destructive focus-visible:ring-destructive"
                    )}
                    onChange={(e) =>
                      updateAuthEditField({
                        mcpOAuthTokenUrl: e.target.value,
                      })
                    }
                  />
                  {authFieldErrors.mcpOAuthTokenUrl && (
                    <p className="text-xs text-destructive">{authFieldErrors.mcpOAuthTokenUrl}</p>
                  )}
                </div>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleAuthCancelClick}
              disabled={authFlowBusy}
            >
              {tr("common.cancel", { defaultValue: "Cancel" })}
            </Button>
            <Button
              type="button"
              className="riai-button-color"
              onClick={handleAuthPrimaryClick}
              disabled={authValidateDisabled}
            >
              {authPrimaryLabel}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={authResultDialogOpen} onOpenChange={handleAuthResultDialogOpenChange}>
        <DialogContent
          className={cn("max-w-lg bg-background text-foreground border-border", authDialogThemeClass)}
          style={authDialogThemeStyle}
          data-theme={theme}
        >
          <DialogHeader>
            <DialogTitle className={authResultDialog.variant === "destructive" ? "text-destructive" : ""}>
              {authResultDialog.title}
            </DialogTitle>
            <DialogDescription className="text-foreground/90">
              {authResultDialog.description}
            </DialogDescription>
          </DialogHeader>
          {authResultDialog.sections?.length > 0 && (
            <div className="space-y-3">
              {authResultDialog.sections.map((section, sIdx) =>
                section.items?.length > 0 ? (
                  <div key={sIdx}>
                    <p className="text-sm font-semibold text-foreground">{section.label}</p>
                    <ul className="mt-1 max-h-32 list-disc space-y-1 overflow-y-auto pl-4 text-sm text-muted-foreground">
                      {section.items.map((item, iIdx) => (
                        <li key={iIdx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ) : null
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => handleAuthResultDialogOpenChange(false)}>
              {tr("common.ok", { defaultValue: "Ok" })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}