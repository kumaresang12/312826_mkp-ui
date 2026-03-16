// SCMAddEdit.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
// import { useLazyQuery, useMutation } from "@apollo/client/react";
// import { useTranslation } from "react-i18next";
import "@/styles/settings_css/scmconfiguration.css";
// import { insertScmConfigMutation } from "@/helpers/GraphQL/Mutations";
// import { ValidateSCMConf } from "@/helpers/GraphQL/Queries";

const SCM_TYPE_OPTIONS = [
  { value: "GitLab", label: "GitLab" },
  { value: "GitHub Enterprise", label: "GitHub Enterprise" },
];

const STEP_REVEAL_MS = 600; // how fast final results appear one-by-one
const PROGRESS_HOLD_MS = 2000; // keep "In progress" visible before revealing results

//  Dummy "API response" (per-step)
const DUMMY_VALIDATE_RESPONSE = {
  // set `message` to non-empty to simulate overall failure banner
  message: "",
  steps: [
    // keys can be toolNames too; mergeValidationSteps normalizes
    { key: "connection", status: "completed" },
    { key: "repo_provision", status: "completed" },
    { key: "download_repo", status: "completed" },
    { key: "deprovision_revoke", status: "completed" },
  ],
};
const t = (key, opts) => opts?.defaultValue || key;

export default function SCMAddEdit({ onClose, onSaved, oldData, emptyData, user }) {
//   const { t } = useTranslation();
  const [scmType, setScmType] = useState("GitLab");
  const [server] = useState("MCP");

  //  Dummy pre-filled form values (so UI looks complete)
  const [url, setUrl] = useState("https://gitlab.example.com");
  const [organization, setOrganization] = useState("example-org");
  const [token, setToken] = useState("dummy-token-123456");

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

  // Used to cancel old runs (animations) when user re-clicks Validate
  const validateRunIdRef = useRef(0);

  // Track timeouts so we can cancel on new runs/unmount
  const timeoutsRef = useRef([]);

  const [isSaving, setIsSaving] = useState(false);

  // 🔌 API hooks commented out
  // const [insertScmConfigAPI] = useMutation(insertScmConfigMutation);
  // const [validateSCMConfAPI] = useLazyQuery(ValidateSCMConf, {
  //   fetchPolicy: "no-cache",
  //   errorPolicy: "all",
  // });

  const isUpdate = useMemo(() => {
    return Boolean(!emptyData && oldData && typeof oldData === "object" && oldData.scm_id != null);
  }, [emptyData, oldData]);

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

  // Cleanup on unmount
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
  }, [url, organization, token, scmType]);

  // Prefill for edit / reset for create
  useEffect(() => {
    clearAllTimeouts();
    setVisibleStepCount(0);
    setIsValidating(false);

    if (emptyData || !oldData || typeof oldData !== "object") {
      setScmType("GitLab");

      // Keep dummy defaults (or reset if you prefer)
      // setUrl("");
      // setOrganization("");
      // setToken("");

      setValidationSteps(buildInitialValidationSteps());
      setValidationError("");
      setValidationSuccess("");
      setError("");
      setUrlError("");
      setOrganizationError("");
      setTokenError("");
      return;
    }

    setScmType(oldData.scm_type ?? oldData.scmType ?? "GitHub Enterprise");
    setUrl(oldData.url ?? "https://gitlab.example.com");
    setOrganization(oldData.organization ?? "example-org");
    setToken(oldData.token ?? "dummy-token-123456");
    setValidationSteps(buildInitialValidationSteps());
    setValidationError("");
    setValidationSuccess("");
    setError("");
    setUrlError("");
    setOrganizationError("");
    setTokenError("");
    
  }, [emptyData, oldData]);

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

    const urlErr = validateHttpsUrl(trimmedUrl, t);
    if (urlErr) {
      setUrlError(urlErr);
      hasFieldErrors = true;
    }
    if (!trimmedOrg) {
      setOrganizationError(t("settings.integrations.scm.form.errors.organizationRequired"));
      hasFieldErrors = true;
    }
    if (!trimmedToken) {
      setTokenError(t("settings.integrations.scm.form.errors.tokenRequired"));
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

    // Cancel anything ongoing from a previous click
    clearAllTimeouts();
    const runId = (validateRunIdRef.current += 1);

    if (!user) {
      setValidationSteps(buildInitialValidationSteps().map((s, idx) => (idx === 0 ? { ...s, status: "failed" } : s)));
      setVisibleStepCount(buildInitialValidationSteps().length);
      setValidationError(t("settings.integrations.scm.form.errors.userNotAvailable"));
      return;
    }

    setIsValidating(true);

    // IMPORTANT: do NOT show progress yet. Wait for the "response" first.
    setValidationSteps(buildInitialValidationSteps());
    setVisibleStepCount(0);

    try {
      //  Dummy "API" call
      await delay(700);

      if (runId !== validateRunIdRef.current) return;

      // Simulate "parsed" response
      const parsed = {
        steps: DUMMY_VALIDATE_RESPONSE.steps,
        message: DUMMY_VALIDATE_RESPONSE.message, // if non-empty => treat as failure banner
      };

      setShowChecks(true);

      const anyFailed = (parsed.steps || []).some((s) => normalizeStepStatus(s.status) === "failed");
      const isFailure = Boolean(parsed.message) || anyFailed;

      // Build final step statuses
      const finalSteps =
        (parsed.steps || []).length
          ? mergeValidationSteps(buildInitialValidationSteps(), parsed.steps)
          : buildInitialValidationSteps().map((s) => ({
              ...s,
              status: isFailure ? "failed" : "completed",
            }));

      if (runId !== validateRunIdRef.current) return;

      // 1) NOW show all steps as "In progress" for 2 seconds
      const base = buildInitialValidationSteps().map((s) => ({ ...s, status: "in_progress" }));
      setValidationSteps(base);
      setVisibleStepCount(base.length);

      await delay(PROGRESS_HOLD_MS);
      if (runId !== validateRunIdRef.current) return;

      // 2) Reveal final result one-by-one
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

      // Final message
      if (isFailure) {
        setValidationError(parsed.message || t("settings.integrations.scm.form.errors.validationFailed"));
        setValidationSuccess("");
      } else {
        setValidationError("");
        setValidationSuccess(t("settings.integrations.scm.form.messages.validationSucceeded", { scmType }));
      }
    } catch (e) {
      if (runId !== validateRunIdRef.current) return;

      const msg = getErrorMessage(e);

      // Show progress for 2 seconds, then reveal failure one-by-one
      const base = buildInitialValidationSteps().map((s) => ({ ...s, status: "in_progress" }));
      setValidationSteps(base);
      setVisibleStepCount(base.length);

      await delay(PROGRESS_HOLD_MS);
      if (runId !== validateRunIdRef.current) return;

      // Dummy mode error -> ALL steps failed
      const finalSteps = buildInitialValidationSteps().map((s) => ({ ...s, status: "failed" }));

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

      setValidationError(msg || "Validation failed (dummy mode).");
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
      setError(t("settings.integrations.scm.form.errors.validateBeforeSave"));
      return;
    }

    const trimmedUrl = url.trim();
    const trimmedOrg = organization.trim();
    const trimmedToken = token.trim();

    if (!scmType) return setError(t("settings.integrations.scm.form.errors.scmTypeRequired"));
    if (scmType && !server) return setError(t("settings.integrations.scm.form.errors.serverRequired"));
    {
      const urlErr = validateHttpsUrl(trimmedUrl, t);
      if (urlErr) return setError(urlErr);
    }
    if (!trimmedOrg) return setError(t("settings.integrations.scm.form.errors.organizationRequired"));
    if (!trimmedToken) return setError(t("settings.integrations.scm.form.errors.tokenRequired"));

    setIsSaving(true);
    try {
      // 🚫 REAL API SAVE REMOVED
      // await insertScmConfigAPI({ variables: { ... } });

      //  Dummy save delay
      await delay(800);

      const config = {
        id: isUpdate ? `scm-${oldData?.scm_id}` : `scm-${Date.now()}`,
        scm_id: isUpdate ? oldData?.scm_id : undefined,
        scm_type: scmType,
        scmType,
        server,
        mcp_name: server,
        url: trimmedUrl,
        organization: trimmedOrg,
        token: trimmedToken,
        createdAt: new Date().toISOString(),
      };

      if (typeof onSaved === "function") onSaved(config);
      if (typeof onClose === "function") onClose();
    } catch (e) {
      setError(getErrorMessage(e) || "Failed to save (dummy mode).");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="settings-scm-model-detail-page">
      <section className="settings-scm-configuration-card" aria-label={t("settings.integrations.scm.form.ariaLabel")}>
        <div className="settings-scm-configuration-head">
          {/* <div>
            <div className="settings-scm-configuration-title">Configure Source Control Management systems</div>
            <div className="settings-scm-configuration-subtitle">{t("settings.integrations.scm.subtitle")}</div>
          </div> */}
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
              >
                {SCM_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="settings-scm-configuration-field">
            <label className="settings-scm-configuration-label" htmlFor="scmUrl">
              URL
            </label>
            <input
              id="scmUrl"
              className="settings-scm-configuration-input"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={t("settings.integrations.scm.form.fields.url.placeholder")}
            />
          </div>
          {urlError ? <div className="settings-scm-configuration-error">{urlError}</div> : null}
        </div>
      </section>

      <section
        className="settings-scm-configuration-card"
        aria-label={t("settings.integrations.scm.form.connectionDetails.ariaLabel")}
      >
        <div className="settings-scm-configuration-body">
          <div className="settings-scm-configuration-field">
            <label className="settings-scm-configuration-label">Server</label>
            <div className="settings-scm-configuration-input" style={{ display: "flex", alignItems: "center", gap: 10, height: 40 }}>
              <input type="radio" checked readOnly />
              <span style={{ color: "var(--mp-text)", fontSize: 13, fontWeight: 600 }}>MCP</span>
              <input type="radio" disabled readOnly />
              <span style={{ color: "var(--mp-text-muted)", fontSize: 13, fontWeight: 600 }}>
                Custom MCP (coming soon)
              </span>
            </div>
          </div>

          <div className="settings-scm-configuration-field">
            <label className="settings-scm-configuration-label" htmlFor="org">
              {scmType === "GitLab"
                ? "Group"
                : t("settings.integrations.scm.form.fields.organization.orgLabel")}
            </label>
            <input
              id="org"
              className="settings-scm-configuration-input"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder={
                scmType === "GitLab"
                  ? t("settings.integrations.scm.form.fields.organization.groupPlaceholder")
                  : t("settings.integrations.scm.form.fields.organization.orgPlaceholder")
              }
            />
          </div>
          {organizationError ? <div className="settings-scm-configuration-error">{organizationError}</div> : null}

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
              placeholder={t("settings.integrations.scm.form.fields.token.placeholder")}
            />
          </div>
          {tokenError ? <div className="settings-scm-configuration-error">{tokenError}</div> : null}

          <div className="settings-scm-configuration-field">
            <button
              className="settings-scm-configuration-saveBtn"
              type="button"
              onClick={handleValidate}
              disabled={!canValidate || isValidating}
            >
              {isValidating
                ? "validating"
                : "validate"}
            </button>
          </div>

          {validationError ? <div className="settings-scm-configuration-error">{validationError}</div> : null}
          {validationSuccess ? <div className="settings-scm-configuration-toast">{validationSuccess}</div> : null}
          {error ? <div className="settings-scm-configuration-error">{error}</div> : null}
        </div>
      </section>

      {showChecks && (
        <section
          className="settings-scm-configuration-card"
          aria-label={t("settings.integrations.scm.form.predefinedChecks.ariaLabel")}
        >
          <div className="settings-scm-configuration-statusRow">
            <span className="settings-scm-configuration-statusText">
              {t("settings.integrations.scm.form.predefinedChecks.title")}
            </span>
          </div>

          <div className="settings-scm-configuration-sequenceList">
            {(validationSteps || []).slice(0, visibleStepCount).map((s, idx) => (
              <StepNode
                key={s.key}
                index={idx + 1}
                labelKey={s.labelKey}
                fallbackLabel={s.label}
                status={s.status}
                t={t}
              />
            ))}
          </div>

          <div className="settings-scm-configuration-formActions">
            <button className="settings-scm-configuration-closeBtn" type="button" onClick={onClose} disabled={isSaving}>
              {t("common.close")}
            </button>
            <button
              className="settings-scm-configuration-saveBtn"
              type="button"
              onClick={handleSave}
              disabled={isSaving || !isValidationSuccessful}
              title={!isValidationSuccessful ? t("settings.integrations.scm.form.actions.saveDisabledTitle") : undefined}
            >
              {isSaving
                ? t("settings.integrations.scm.form.actions.saving")
                : isUpdate
                ? t("settings.integrations.scm.form.actions.update")
                : t("settings.integrations.scm.form.actions.save")}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

/* ===================== Helpers ===================== */

function buildInitialValidationSteps() {
  return [
    { key: "connection", labelKey: "settings.integrations.scm.validate.steps.connection", label: "Connection", status: "idle" },
    { key: "repo_provision", labelKey: "settings.integrations.scm.validate.steps.repoProvision", label: "Create Repo with User", status: "idle" },
    { key: "download_repo", labelKey: "settings.integrations.scm.validate.steps.downloadRepo", label: "Download Repo as Zip", status: "idle" },
    { key: "deprovision_revoke", labelKey: "settings.integrations.scm.validate.steps.deprovision", label: "Delete Repo and Revoke Access", status: "idle" },
  ];
}

function validateHttpsUrl(value, t) {
  const v = String(value || "").trim();
  if (!v) return t ? t("settings.integrations.scm.form.errors.urlRequired") : "URL is required.";
  try {
    // eslint-disable-next-line no-new
    new URL(v);
  } catch {
    return t ? t("settings.integrations.scm.form.errors.urlInvalid") : "URL must be a valid URL.";
  }
  return "";
}

function StepNode({ labelKey, fallbackLabel, index, status, t }) {
  const normalized = String(status || "idle");
  const pillText =
    normalized === "idle"
      ? t("settings.integrations.scm.validate.status.pending")
      : normalized === "in_progress"
      ? t("settings.integrations.scm.validate.status.inProgress")
      : normalized === "completed"
      ? t("settings.integrations.scm.validate.status.completed")
      : t("settings.integrations.scm.validate.status.failed");

  return (
    <div className="settings-scm-sequenceNode">
      <div className="settings-scm-sequenceBadge">{index}</div>
      <div className="settings-scm-sequenceLabel">{t(labelKey, { defaultValue: fallbackLabel })}</div>
      <div className="settings-scm-sequenceStatus">{pillText}</div>
    </div>
  );
}

function getErrorMessage(err) {
  if (!err) return "Unknown error";
  const axiosMsg = err?.response?.data?.status_message || err?.response?.data?.message;
  if (axiosMsg) return String(axiosMsg);
  if (err?.message) return String(err.message);
  try {
    return JSON.stringify(err);
  } catch {
    return "Unknown error";
  }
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
  const byKey = new Map(incoming.map((s) => [normalizeStepKey(s.key), normalizeStepStatus(s.status)]));
  return base.map((s) => {
    const next = byKey.get(normalizeStepKey(s.key));
    return next ? { ...s, status: next } : s;
  });
}