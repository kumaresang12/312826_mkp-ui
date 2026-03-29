import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLazyQuery, useMutation, useQuery } from "@apollo/client/react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import "@/styles/settings_css/scmconfiguration.css";
import { insertScmConfigMutation } from "../../../helpers/GraphQL/Mutations";
import { ValidateSCMConf, Fetchscmconfig } from "../../../helpers/GraphQL/Queries";

const SCM_TYPE_OPTIONS = [
  { value: "GitLab", label: "GitLab" },
  { value: "GitHub Enterprise", label: "GitHub Enterprise" },
];

const STEP_REVEAL_MS = 600;
const PROGRESS_HOLD_MS = 2000;

export default function SCMAddEdit({ onClose, onSaved, oldData, emptyData, user }) {
  const [scmType, setScmType] = useState("GitLab");
  const [server] = useState("MCP");

  const [url, setUrl] = useState("");
  const [organization, setOrganization] = useState("");
  const [token, setToken] = useState("");

  const [urlError, setUrlError] = useState("");
  const [organizationError, setOrganizationError] = useState("");
  const [tokenError, setTokenError] = useState("");
  const [error, setError] = useState("");

  const [isValidating, setIsValidating] = useState(false);
  const [validationSuccess, setValidationSuccess] = useState("");
  const [validationError, setValidationError] = useState("");

  const [validationSteps, setValidationSteps] = useState(buildInitialValidationSteps());
  const [visibleStepCount, setVisibleStepCount] = useState(0);
  const [showChecks, setShowChecks] = useState(false);

  const validateRunIdRef = useRef(0);
  const timeoutsRef = useRef([]);

  const [isSaving, setIsSaving] = useState(false);
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);

  const [insertScmConfigAPI] = useMutation(insertScmConfigMutation);

  const [validateSCMConfAPI] = useLazyQuery(ValidateSCMConf, {
    fetchPolicy: "no-cache",
    errorPolicy: "all",
  });

  const {
    data: fetchedScmConfigResponse,
    loading: fetchedScmConfigLoading,
    error: fetchedScmConfigError,
  } = useQuery(Fetchscmconfig, {
    fetchPolicy: "network-only",
  });

  const fetchedScmConfig = useMemo(() => {
    const raw = fetchedScmConfigResponse?.fetchscmconfig?.data;
    return Array.isArray(raw) ? raw[0] : raw || null;
  }, [fetchedScmConfigResponse]);

  const isUpdate = useMemo(() => {
    return Boolean(
      !emptyData &&
        oldData &&
        typeof oldData === "object" &&
        oldData.scm_id != null
    );
  }, [emptyData, oldData]);

  const hasFetchedConfig = useMemo(() => {
    return Boolean(
      fetchedScmConfig &&
        typeof fetchedScmConfig === "object" &&
        (
          fetchedScmConfig.scmName ||
          fetchedScmConfig.repoUrl ||
          fetchedScmConfig.organization ||
          fetchedScmConfig.tokenName
        )
    );
  }, [fetchedScmConfig]);

  const shouldLockBaseFields = isUpdate || hasFetchedConfig;

  const canValidate = useMemo(() => {
    if (!user) return false;
    if (!server) return false;
    if (!url.trim()) return false;
    if (!organization.trim()) return false;
    if (!token.trim()) return false;
    return true;
  }, [user, server, url, organization, token]);

  const isValidationSuccessful = useMemo(() => {
    const steps = Array.isArray(validationSteps) ? validationSteps : [];
    return steps.length > 0 && steps.every((s) => s.status === "completed");
  }, [validationSteps]);

  useEffect(() => {
    return () => {
      clearAllTimeouts();
    };
  }, []);

  useEffect(() => {
    setShowChecks(false);
    setVisibleStepCount(0);
    setValidationSteps(buildInitialValidationSteps());
    setValidationError("");
    setValidationSuccess("");
    setError("");
  }, [token, scmType, url, organization]);

  useEffect(() => {
    clearAllTimeouts();
    setVisibleStepCount(0);
    setIsValidating(false);

    setValidationSteps(buildInitialValidationSteps());
    setValidationError("");
    setValidationSuccess("");
    setError("");
    setUrlError("");
    setOrganizationError("");
    setTokenError("");

    if (isUpdate && oldData && typeof oldData === "object") {
      setScmType(oldData.scm_type ?? oldData.scmType ?? "GitHub Enterprise");
      setUrl(oldData.url ?? "");
      setOrganization(oldData.organization ?? "");
      setToken("");
      return;
    }

    if (hasFetchedConfig) {
      const fetchedScmName = String(fetchedScmConfig?.scmName || "").toLowerCase();
      const resolvedScmType = fetchedScmName.includes("github")
        ? "GitHub Enterprise"
        : fetchedScmName.includes("gitlab")
        ? "GitLab"
        : "GitLab";

      setScmType(resolvedScmType);
      setUrl(fetchedScmConfig?.repoUrl ?? "");
      setOrganization(fetchedScmConfig?.organization ?? "");
      setToken("");
      return;
    }

    setScmType("GitLab");
    setUrl("");
    setOrganization("");
    setToken("");
  }, [isUpdate, oldData, hasFetchedConfig, fetchedScmConfig]);

  const clearAllTimeouts = () => {
    for (const t of timeoutsRef.current) clearTimeout(t);
    timeoutsRef.current = [];
  };

  const delay = (ms) =>
    new Promise((resolve) => {
      const t = setTimeout(resolve, ms);
      timeoutsRef.current.push(t);
    });

  const validateFields = () => {
    setUrlError("");
    setOrganizationError("");
    setTokenError("");

    const trimmedUrl = url.trim();
    const trimmedOrg = organization.trim();
    const trimmedToken = token.trim();

    let hasFieldErrors = false;

    const urlErr = validateHttpsUrl(trimmedUrl);
    if (urlErr) {
      setUrlError(urlErr);
      hasFieldErrors = true;
    }

    if (!trimmedOrg) {
      setOrganizationError("Organization / Group is required.");
      hasFieldErrors = true;
    }

    if (!trimmedToken) {
      setTokenError("Token is required.");
      hasFieldErrors = true;
    }

    return !hasFieldErrors;
  };

  const handleValidate = async () => {
    setError("");
    setValidationSuccess("");
    setValidationError("");

    const ok = validateFields();
    if (!ok) return;

    clearAllTimeouts();
    const runId = (validateRunIdRef.current += 1);

    if (!user) {
      setShowChecks(true);
      setValidationSteps(
        buildInitialValidationSteps().map((s, idx) =>
          idx === 0 ? { ...s, status: "failed" } : s
        )
      );
      setVisibleStepCount(buildInitialValidationSteps().length);
      setValidationError("User is not available yet. Please refresh or re-login and try again.");
      return;
    }

    setIsValidating(true);
    setShowChecks(false);
    setValidationSteps(buildInitialValidationSteps());
    setVisibleStepCount(0);

    try {
      const trimmedUrl = url.trim();
      const trimmedOrg = organization.trim();
      const trimmedToken = token.trim();

      const res = await validateSCMConfAPI({
        variables: {
          url: trimmedUrl,
          token: trimmedToken,
          organization: trimmedOrg,
          scmType: scmType === "GitHub Enterprise" ? "github" : "gitlab",
          enterpriseId: user,
        },
      });

      if (runId !== validateRunIdRef.current) return;

      const parsed = parseValidateSCMConfResponse(res);
      const anyFailed = (parsed.steps || []).some((s) => s.status === "failed");
      const isFailure = Boolean(parsed.message) || anyFailed;

      let finalSteps;
      if ((parsed.steps || []).length) {
        setShowChecks(true);
        finalSteps = mergeValidationSteps(buildInitialValidationSteps(), parsed.steps);
      } else {
        finalSteps = buildInitialValidationSteps().map((s) => ({
          ...s,
          status: isFailure ? "failed" : "completed",
        }));
      }

      if (runId !== validateRunIdRef.current) return;

      const base = buildInitialValidationSteps().map((s) => ({
        ...s,
        status: "in_progress",
      }));
      setShowChecks(true);
      setValidationSteps(base);
      setVisibleStepCount(base.length);

      await delay(PROGRESS_HOLD_MS);
      if (runId !== validateRunIdRef.current) return;

      for (let i = 0; i < finalSteps.length; i++) {
        if (runId !== validateRunIdRef.current) return;

        setValidationSteps((prev) =>
          prev.map((s, idx) => {
            if (idx !== i) return s;
            return { ...s, status: finalSteps[i].status };
          })
        );

        await delay(STEP_REVEAL_MS);
      }

      if (runId !== validateRunIdRef.current) return;

      if (isFailure) {
        setValidationError(parsed.message || "Validation failed.");
        setValidationSuccess("");
      } else {
        setValidationError("");
        setValidationSuccess(`${scmType} validation succeeded.`);
      }
    } catch (e) {
      if (runId !== validateRunIdRef.current) return;

      const msg = getErrorMessage(e);

      const base = buildInitialValidationSteps().map((s) => ({
        ...s,
        status: "in_progress",
      }));
      setShowChecks(true);
      setValidationSteps(base);
      setVisibleStepCount(base.length);

      await delay(PROGRESS_HOLD_MS);
      if (runId !== validateRunIdRef.current) return;

      const finalSteps = buildInitialValidationSteps().map((s) => ({
        ...s,
        status: "failed",
      }));

      for (let i = 0; i < finalSteps.length; i++) {
        if (runId !== validateRunIdRef.current) return;

        setValidationSteps((prev) =>
          prev.map((s, idx) => {
            if (idx !== i) return s;
            return { ...s, status: finalSteps[i].status };
          })
        );

        await delay(STEP_REVEAL_MS);
      }

      setValidationError(msg);
      setValidationSuccess("");
    } finally {
      if (runId === validateRunIdRef.current) {
        setIsValidating(false);
      }
    }
  };

  const handleSave = async () => {
    setError("");

    if (!isValidationSuccessful) {
      setError("Please validate the configuration successfully before saving.");
      return;
    }

    const trimmedUrl = url.trim();
    const trimmedOrg = organization.trim();
    const trimmedToken = token.trim();

    if (!scmType) return setError("SCM Type is required.");
    if (scmType && !server) return setError("Server is required.");

    {
      const urlErr = validateHttpsUrl(trimmedUrl);
      if (urlErr) return setError(urlErr);
    }

    if (!trimmedOrg) return setError("Organization / Group is required.");
    if (!trimmedToken) return setError("Token is required.");

    setIsSaving(true);

    try {
      const scmName = String(scmType || "").toLowerCase().includes("github")
        ? "GitHub"
        : scmType;

      const res = await insertScmConfigAPI({
        variables: {
          scmName,
          repoUrl: trimmedUrl,
          organization: trimmedOrg,
          tokenName: trimmedToken,
        },
      });

      const parsed = parseScmConfigResponse(res);

      if (!parsed.ok) {
        throw new Error(parsed.errorMessage);
      }

      const config = {
        id: isUpdate ? `scm-${oldData.scm_id}` : `scm-${Date.now()}`,
        scm_id: isUpdate ? oldData.scm_id : undefined,
        scm_type: scmType,
        scmType,
        server,
        mcp_name: server,
        url: trimmedUrl,
        organization: trimmedOrg,
        token: "",
        createdAt: new Date().toISOString(),
      };

      if (typeof onSaved === "function") onSaved(config);
      setSuccessDialogOpen(true);
      if (typeof onClose === "function") onClose();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="settings-scm-model-detail-page">
      <section className="settings-scm-configuration-card" aria-label="Configure SCM">
        <div className="settings-scm-configuration-head">
          <div>
            <div className="settings-scm-configuration-title">
              {shouldLockBaseFields ? "Update SCM Configuration" : "Configure SCM"}
            </div>
            <div className="settings-scm-configuration-subtitle">
              Configure and manage SCM services used across workflows.
            </div>
          </div>
        </div>

        <div className="settings-scm-configuration-body">
          <div className="settings-scm-configuration-field">
            <label className="settings-scm-configuration-label" htmlFor="scmType">
              SCM Type
            </label>
            <div className="settings-scm-configuration-selectWrap">
              <select
                id="scmType"
                className="settings-scm-configuration-select"
                value={scmType}
                onChange={(e) => setScmType(e.target.value)}
                disabled={shouldLockBaseFields}
              >
                {SCM_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      <section className="settings-scm-configuration-card" aria-label="Connection details">
        <div className="settings-scm-configuration-head">
          <div>
            <div className="settings-scm-configuration-title">Configuration Details</div>
            <div className="settings-scm-configuration-subtitle">
              Existing details are shown below. Only Token is editable.
            </div>
          </div>
        </div>

        <div className="settings-scm-configuration-body">
          {fetchedScmConfigLoading ? (
            <div className="settings-scm-configuration-subtitle">
              Loading existing SCM configuration...
            </div>
          ) : null}

          {fetchedScmConfigError ? (
            <div className="settings-scm-configuration-error">
              {getErrorMessage(fetchedScmConfigError)}
            </div>
          ) : null}

          <div className="settings-scm-configuration-grid-2">
            <div className="settings-scm-configuration-field">
              <label className="settings-scm-configuration-label" htmlFor="scmUrl">
                URL
              </label>
              <input
                id="scmUrl"
                className="settings-scm-configuration-input"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                disabled={shouldLockBaseFields}
                readOnly={shouldLockBaseFields}
              />
              {urlError ? (
                <div className="settings-scm-configuration-error">{urlError}</div>
              ) : null}
            </div>

            <div className="settings-scm-configuration-field">
              <label className="settings-scm-configuration-label">Server</label>
              <input
                className="settings-scm-configuration-input"
                value={server}
                readOnly
                disabled
              />
            </div>
          </div>

          <div className="settings-scm-configuration-grid-2">
            <div className="settings-scm-configuration-field">
              <label className="settings-scm-configuration-label" htmlFor="org">
                {scmType === "GitLab" ? "Group" : "Organization"}
              </label>
              <input
                id="org"
                className="settings-scm-configuration-input"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder={scmType === "GitLab" ? "Enter Group" : "Enter Organization"}
                disabled={shouldLockBaseFields}
                readOnly={shouldLockBaseFields}
              />
              {organizationError ? (
                <div className="settings-scm-configuration-error">{organizationError}</div>
              ) : null}
            </div>

            <div className="settings-scm-configuration-field">
              <label className="settings-scm-configuration-label" htmlFor="token">
                Token
              </label>
              <input
                id="token"
                className="settings-scm-configuration-input"
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Enter new token"
                autoComplete="new-password"
              />
              {tokenError ? (
                <div className="settings-scm-configuration-error">{tokenError}</div>
              ) : null}
            </div>
          </div>

          {/* {shouldLockBaseFields ? (
            <div className="settings-scm-configuration-subtitle settings-scm-configuration-helperText">
              Existing SCM details are locked. Enter a new token to update it.
            </div>
          ) : null} */}

          <div className="settings-scm-configuration-field">
            <button
              className="settings-scm-configuration-saveBtn settings-scm-configuration-validateBtn"
              type="button"
              style={{ backgroundColor: "hsl(var(--primary))" }}
              onClick={handleValidate}
              disabled={!canValidate || isValidating}
            >
              {isValidating ? "Validating..." : "Validate"}
            </button>
          </div>

          {validationError ? (
            <div className="settings-scm-configuration-error">{validationError}</div>
          ) : null}
          {validationSuccess ? (
            <div className="settings-scm-configuration-toast">{validationSuccess}</div>
          ) : null}
          {error ? <div className="settings-scm-configuration-error">{error}</div> : null}
        </div>
      </section>

      {showChecks && (
        <section className="settings-scm-configuration-card" aria-label="Predefined checks">
          <div className="settings-scm-configuration-statusRow">
            <span className="settings-scm-configuration-statusText">Predefined Checks</span>
          </div>

          <div className="settings-scm-configuration-sequenceList">
            {(validationSteps || []).slice(0, visibleStepCount).map((s, idx) => (
              <StepNode key={s.key} index={idx + 1} label={s.label} status={s.status} />
            ))}
          </div>

          <div className="settings-scm-configuration-formActions">
            <button
              className="settings-scm-configuration-closeBtn"
              type="button"
              onClick={onClose}
              disabled={isSaving}
            >
              Close
            </button>

            <button
              className="settings-scm-configuration-saveBtn"
              type="button"
              onClick={handleSave}
              disabled={isSaving || !isValidationSuccessful}
              title={!isValidationSuccessful ? "Run validation successfully to enable saving" : undefined}
            >
              {isSaving ? "Saving..." : shouldLockBaseFields ? "Update" : "Save"}
            </button>
          </div>
        </section>
      )}

      <Dialog open={successDialogOpen} onOpenChange={setSuccessDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>
              {shouldLockBaseFields ? "SCM Updated Successfully" : "SCM Added Successfully"}
            </DialogTitle>
            <DialogDescription>
              {shouldLockBaseFields
                ? "Your SCM configuration has been updated successfully."
                : "Your SCM configuration has been created successfully."}
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function buildInitialValidationSteps() {
  return [
    { key: "connection", label: "Connection", status: "idle" },
    { key: "repo_provision", label: "Create Repo with User", status: "idle" },
    { key: "download_repo", label: "Download Repo as Zip", status: "idle" },
    { key: "deprovision_revoke", label: "Delete Repo and Revoke Access", status: "idle" },
  ];
}

function validateHttpsUrl(value) {
  const v = String(value || "").trim();
  if (!v) return "URL is required.";

  let parsed;
  try {
    parsed = new URL(v);
  } catch {
    return "URL must be a valid URL.";
  }

  if (parsed.protocol !== "https:") {
    return "URL must start with https://";
  }

  return "";
}

function StepNode({ label, index, status }) {
  const normalized = String(status || "idle");

  const pillText =
    normalized === "idle"
      ? "Pending"
      : normalized === "in_progress"
      ? "In Progress"
      : normalized === "completed"
      ? "Completed"
      : "Failed";

  return (
    <div className={`settings-scm-sequenceNode settings-scm-sequenceNode-${normalized}`}>
      <div className="settings-scm-sequenceBadge">{index}</div>
      <div className="settings-scm-sequenceLabel">{label}</div>
      <div className="settings-scm-sequenceStatus">{pillText}</div>
    </div>
  );
}

function getErrorMessage(err) {
  if (!err) return "Unknown error";

  const gqlMessage =
    err?.graphQLErrors?.[0]?.message ||
    err?.networkError?.result?.errors?.[0]?.message ||
    err?.networkError?.message;

  if (gqlMessage) return String(gqlMessage);

  const axiosMsg = err?.response?.data?.status_message || err?.response?.data?.message;
  if (axiosMsg) return String(axiosMsg);

  if (err?.message) return String(err.message);

  try {
    return JSON.stringify(err);
  } catch {
    return "Unknown error";
  }
}

function parseScmConfigResponse(res) {
  const raw =
    res?.data?.scmconfig?.SCMConfigoutput ??
    res?.data?.scmconfig?.scmConfigoutput ??
    [];

  const out = Array.isArray(raw) ? raw[0] : raw;

  if (!out) {
    return {
      ok: false,
      statusCode: null,
      statusMessage: "No response from server",
      data: null,
      errorMessage: "Failed to save SCM configuration",
    };
  }

  const statusCode = out?.statusCode ?? null;
  const statusMessage = String(out?.statusMessage || "");
  const dataMessage = String(out?.data || "");
  const normalizedMessage = statusMessage.toLowerCase();

  const ok =
    (statusCode != null && [0, 200].includes(Number(statusCode))) ||
    ["success", "ok", "completed"].includes(normalizedMessage);

  return {
    ok,
    statusCode,
    statusMessage,
    data: out?.data ?? null,
    errorMessage: dataMessage || statusMessage || "Failed to save SCM configuration",
  };
}

function parseValidateSCMConfResponse(resOrData) {
  const data = resOrData?.data ? resOrData.data : resOrData;

  const root =
    data?.validateSCMConf ??
    data?.validateScmConf ??
    data?.validateSCMConfig ??
    data?.validateScmConfig ??
    null;

  const gqlErr =
    (Array.isArray(resOrData?.errors) &&
      resOrData.errors.length &&
      resOrData.errors[0]?.message) ||
    (Array.isArray(data?.errors) &&
      data.errors.length &&
      data.errors[0]?.message) ||
    "";

  if (!root) {
    return {
      validations: [],
      steps: [],
      message: gqlErr || "Validation failed: no response from server.",
    };
  }

  const details = root?.details ?? root?.data ?? {};
  const validationsRaw = Array.isArray(details?.validations)
    ? details.validations
    : Array.isArray(details?.validationDetails)
    ? details.validationDetails
    : [];

  const rootStatus = String(
    root?.status || root?.overallStatus || details?.overallStatus || ""
  ).toLowerCase();
  const overall = String(details?.overallStatus || "").toLowerCase();

  const validations = validationsRaw.map((v) => ({
    toolName: v?.toolName || v?.toolId || "",
    status: v?.status || "",
    message: v?.message || "",
  }));

  const steps = validations
    .map((v) => ({ key: v.toolName, status: normalizeStepStatus(v.status) }))
    .filter((s) => s.key);

  const firstFailedMessage = validations.find(
    (v) => normalizeStepStatus(v.status) === "failed"
  )?.message;

  const message = (() => {
    if (gqlErr) return String(gqlErr);
    if (
      rootStatus &&
      rootStatus !== "success" &&
      rootStatus !== "completed" &&
      rootStatus !== "ok"
    ) {
      return firstFailedMessage || root?.message || details?.message || "Validation failed.";
    }
    if (
      overall &&
      overall !== "success" &&
      overall !== "completed" &&
      overall !== "ok"
    ) {
      return firstFailedMessage || root?.message || details?.message || "Validation failed.";
    }
    if (root?.message && String(root?.message).toLowerCase().includes("fail")) {
      return String(root.message);
    }
    return "";
  })();

  return { validations, steps, message };
}

function normalizeStepKey(v) {
  const raw = String(v || "").trim().toLowerCase();
  if (!raw) return "";
  if (raw === "test_scm_org_connection") return "connection";
  if (raw === "provision_repo_with_collaborator") return "repo_provision";
  if (raw === "download_repo_zip") return "download_repo";
  if (raw === "deprovision_repo_and_revoke_access") return "deprovision_revoke";
  return raw.replace(/\s+/g, "_");
}

function normalizeStepStatus(v) {
  const raw = String(v || "").trim().toLowerCase();
  if (raw === "in_progress" || raw === "inprogress" || raw === "running") return "in_progress";
  if (raw === "completed" || raw === "success" || raw === "passed" || raw === "ok") return "completed";
  if (raw === "failed" || raw === "failure" || raw === "error") return "failed";
  if (raw === "pending" || raw === "idle" || !raw) return "idle";
  return raw;
}

function mergeValidationSteps(baseSteps, incomingSteps) {
  const base = Array.isArray(baseSteps) ? baseSteps : buildInitialValidationSteps();
  const incoming = Array.isArray(incomingSteps) ? incomingSteps : [];
  const byKey = new Map(
    incoming.map((s) => [normalizeStepKey(s.key), normalizeStepStatus(s.status)])
  );
  return base.map((s) => {
    const next = byKey.get(normalizeStepKey(s.key));
    return next ? { ...s, status: next } : s;
  });
}