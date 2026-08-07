import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLazyQuery, useMutation } from "@apollo/client/react";
import IntegrationResultModal from "./IntegrationResultModal";
import ValidationProgress from "./ValidationProgress";
import "@/styles/settings_css/scmconfiguration.css";
import "@/styles/settings_css/objectstore.css";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import {
  InsertDBConfiguration,
  UpdateAppConfig, ValidateAdoRepo, ValidateGitlabRepo
} from "../../../helpers/GraphQL/Mutations";
import { FETCH_CONFIG_BY_TYPE_AND_NAME, AdoConnectionCheck, GitlabConnectionCheck } from "../../../helpers/GraphQL/Queries";
import { useSelector } from "react-redux";


const SCM_TYPE_OPTIONS = [
  { value: "GitLab", label: "GitLab" },
  // { value: "GitHub Enterprise", label: "GitHub Enterprise" },
  { value: "ADO", label: "ADO" },
];

const STEP_REVEAL_MS = 600;
const PROGRESS_HOLD_MS = 2000;

function parseData(raw) {
  if (!raw) return {};
  if (typeof raw === "object") return raw;
  try { return JSON.parse(raw); } catch { return {}; }
}

export default function SCMAddEdit({ onClose, onSaved }) {
  const user = useSelector((state) => state.UserReducer?.username);
  const { t: tr } = useTranslation();
  const [scmType, setScmType] = useState("GitLab");
  const [server] = useState("MCP");

  const [url, setUrl] = useState("");
  const [organization, setOrganization] = useState("");
  const [token, setToken] = useState("");

  const [urlError, setUrlError] = useState("");
  const [organizationError, setOrganizationError] = useState("");
  const [tokenError, setTokenError] = useState("");

  const [serviceAccountName, setServiceAccountName] = useState("");
  const [serviceAccountNameError, setServiceAccountNameError] = useState("");
  const [workspace, setWorkspace] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [popup, setPopup] = useState({ open: false, type: "success", message: "" });

  const [validationSteps, setValidationSteps] = useState(buildInitialValidationSteps());
  const [visibleStepCount, setVisibleStepCount] = useState(0);
  const [showChecks, setShowChecks] = useState(false);

  const validateRunIdRef = useRef(0);
  const timeoutsRef = useRef([]);

  const [isSaving, setIsSaving] = useState(false);

  // const [validateSCMConfAPI] = useLazyQuery(ValidateSCMConf, {
  //   fetchPolicy: "no-cache",
  //   errorPolicy: "all",
  // });

  const [adoConnectionCheckAPI] = useLazyQuery(AdoConnectionCheck, {
    fetchPolicy: "no-cache",
    errorPolicy: "all",
  });

  const [gitlabConnectionCheckAPI] = useLazyQuery(GitlabConnectionCheck, {
    fetchPolicy: "no-cache",
    errorPolicy: "all",
  });

  const [validateGitlabRepoAPI] = useMutation(ValidateGitlabRepo);
  const [validateAdoRepoAPI] = useMutation(ValidateAdoRepo);

  const [fetchSCMConfig, { loading: fetchedScmConfigLoading, error: fetchedScmConfigError }] = useLazyQuery(
    FETCH_CONFIG_BY_TYPE_AND_NAME,
    { fetchPolicy: "network-only" }
  );

  const [createConfigAPI] = useMutation(InsertDBConfiguration);
  const [updateConfigAPI] = useMutation(UpdateAppConfig);

  const [existingConfig, setExistingConfig] = useState(null);
  const isUpdate = !!existingConfig;
  const getStepsBuilder = () => scmType === "ADO" ? buildInitialADOValidationSteps : buildInitialValidationSteps;
  const shouldLockBaseFields = isUpdate && scmType !== "ADO";
  const canValidate = useMemo(() => {
    if (!url.trim()) return false;
    if (!organization.trim()) return false;
    if (!token.trim()) return false;
    if (scmType === "ADO" && !serviceAccountName.trim()) return false;
    if (scmType === "ADO" && !workspace.trim()) return false;
    return true;
  }, [server, url, organization, token, scmType, serviceAccountName, workspace]);

  const isValidationSuccessful = useMemo(() => {
    const steps = Array.isArray(validationSteps) ? validationSteps : [];
    return steps.length > 0 && steps.every((s) => s.status === "completed" || s.status === "warning");
  }, [validationSteps]);

  useEffect(() => {
    return () => {
      clearAllTimeouts();
    };
  }, []);

  useEffect(() => {
    setShowChecks(false);
    setVisibleStepCount(0);
    setValidationSteps(scmType === "ADO" ? buildInitialADOValidationSteps() : buildInitialValidationSteps());
  }, [token, scmType, url, organization, serviceAccountName]);
  useEffect(() => {
    if (!scmType) return;

    clearAllTimeouts();
    setVisibleStepCount(0);
    setIsValidating(false);
    setValidationSteps(scmType === "ADO" ? buildInitialADOValidationSteps() : buildInitialValidationSteps()); setUrlError("");
    setOrganizationError("");
    setTokenError("");
    setUrl("");
    setOrganization("");
    setToken("");
    setServiceAccountName("");
    setWorkspace("");
    setServiceAccountNameError("");
    setExistingConfig(null);

    fetchSCMConfig({
      variables: {
        configType: "SCM",
        configName: scmType.toUpperCase().replace(/\s+/g, "_"),
      },
    }).then(({ data, error: fetchErr }) => {
      if (fetchErr) return;
      const res = data?.fetchConfigByTypeAndName;
      if (!res || Number(res.statusCode) !== 200 || !res.data) return;
      const row = res.data;
      const configData = parseData(row.configData);
      setUrl(configData.repo_url || "");
      setOrganization(configData.organization || "");
      setWorkspace(configData.workspace || "");
      setServiceAccountName(configData.service_account_name || "");
      setToken("");
      setExistingConfig(row);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scmType]);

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
      setOrganizationError(
        tr("settings.integrations.scm.fieldErrors.organizationRequired", {
          defaultValue: "Organization / Group is required.",
        })
      );
      hasFieldErrors = true;
    }

    if (!trimmedToken) {
      setTokenError(
        tr("settings.integrations.scm.fieldErrors.tokenRequired", {
          defaultValue: "Token is required.",
        })
      );
      hasFieldErrors = true;
    }

    if (scmType === "ADO" && !serviceAccountName.trim()) {
      setServiceAccountNameError("Service Account Name is required.");
      hasFieldErrors = true;
    }

    return !hasFieldErrors;
  };

  const handleValidate = async () => {
    setPopup((p) => ({ ...p, open: false }));

    const ok = validateFields();
    if (!ok) return;

    clearAllTimeouts();
    const runId = (validateRunIdRef.current += 1);

    if (!user) {
      setShowChecks(false);
      setValidationSteps(buildInitialValidationSteps());
      setVisibleStepCount(0);
      setPopup({
        open: true,
        type: "error",
        message: tr("settings.integrations.scm.errors.userNotAvailable", {
          defaultValue:
            "User is not available yet. Please refresh or re-login and try again.",
        }),
      });
      return;
    }

    setIsValidating(true);

    const stepsBuilder = scmType === "ADO" ? buildInitialADOValidationSteps : buildInitialValidationSteps;
    const base = stepsBuilder().map((s) => ({
      ...s,
      status: "in_progress",
    }));
    setShowChecks(true);
    setValidationSteps(base);
    setVisibleStepCount(base.length);

    try {
      const trimmedUrl = url.trim();
      const trimmedOrg = organization.trim();
      const trimmedToken = token.trim();

      if (scmType === "ADO") {
        const connRes = await adoConnectionCheckAPI({
          variables: {
            token: trimmedToken,
            namespace: trimmedOrg,
            workspace: workspace.trim(),
            scmType: "ado",
          },
        });

        if (runId !== validateRunIdRef.current) return;

        const connData = connRes?.data?.adoConnectionCheck;
        const connDetails = toArray(connData?.details);
        const connFailed = !connData || Number(connData.statusCode) !== 200 ||
          connDetails.some((d) => normalizeStepStatus(d.status) === "failed");

        setValidationSteps((prev) =>
          prev.map((s) =>
            s.key === "connection"
              ? { ...s, status: connFailed ? "failed" : "completed" }
              : s
          )
        );

        await delay(STEP_REVEAL_MS);
        if (runId !== validateRunIdRef.current) return;

        if (connFailed) {
          const errMsg = connDetails.find((d) => normalizeStepStatus(d.status) === "failed")?.message
            || "ADO connection check failed.";
          setValidationSteps((prev) => prev.map((s) => s.key === "connection" ? s : { ...s, status: "failed" }));
          setPopup({ open: true, type: "error", message: errMsg });
          return;
        }

        const repoName = `mcp-validation-${Date.now()}`;

        const repoRes = await validateAdoRepoAPI({
          variables: {
            repoName,
            adminToken: trimmedToken,
            collaboratorUsername: user,
            serviceAccountUsername: serviceAccountName.trim(),
            namespace: trimmedOrg,
            workspace: workspace.trim(),
            branch: "main",
            commitMessage: "ADO accessibility validation commit",
            visibility: "private",
            description: "Created for ADO accessibility validation",
            baseUrl: trimmedUrl,
            scmType: "ado",
          },
        });

        if (runId !== validateRunIdRef.current) return;

        const repoData = repoRes?.data?.validateAdoRepo;
        const repoSteps = repoData?.steps || [];

        const stepMapping = repoSteps.map((s) => ({
          key: normalizeStepKey(s.toolName, true),
          status: normalizeStepStatus(s.status),
          message: s.message,
        }));

        for (const mapped of stepMapping) {
          if (runId !== validateRunIdRef.current) return;
          setValidationSteps((prev) =>
            prev.map((s) => (s.key === mapped.key ? { ...s, status: mapped.status } : s))
          );
          await delay(STEP_REVEAL_MS);
        }

        if (runId !== validateRunIdRef.current) return;

        const overallStatus = repoData?.overallStatus || repoData?.status || "";
        const anyFailed = stepMapping.some((s) => s.status === "failed");

        if (anyFailed) {
          const failMsg = stepMapping.find((s) => s.status === "failed")?.message || "ADO validation failed.";
          setPopup({ open: true, type: "error", message: failMsg });
        } else if (overallStatus === "warning") {
          const warnMsg = stepMapping.find((s) => s.status === "warning")?.message || "ADO validation completed with warnings.";
          setPopup({ open: true, type: "success", message: warnMsg });
        } else {
          setPopup({ open: true, type: "success", message: "ADO validation succeeded." });
        }

      } else {
        const connRes = await gitlabConnectionCheckAPI({
          variables: {
            token: trimmedToken,
            namespace: trimmedOrg,
            baseUrl: trimmedUrl,
            scmType: "gitlab",
          },
        });

        if (runId !== validateRunIdRef.current) return;

        const connData = connRes?.data?.gitlabConnectionCheck;
        const connDetails = toArray(connData?.details);
        const connFailed = !connData || Number(connData.statusCode) !== 200 ||
          connDetails.some((d) => normalizeStepStatus(d.status) === "failed");

        setValidationSteps((prev) =>
          prev.map((s) =>
            s.key === "connection"
              ? { ...s, status: connFailed ? "failed" : "completed" }
              : s
          )
        );

        await delay(STEP_REVEAL_MS);
        if (runId !== validateRunIdRef.current) return;

        if (connFailed) {
          const errMsg = connDetails.find((d) => normalizeStepStatus(d.status) === "failed")?.message
            || "GitLab connection check failed.";
          setValidationSteps((prev) => prev.map((s) => s.key === "connection" ? s : { ...s, status: "failed" }));
          setPopup({ open: true, type: "error", message: errMsg });
          return;
        }

        const repoName = `mcp-validation-${Date.now()}`;

        const repoRes = await validateGitlabRepoAPI({
          variables: {
            repoName,
            adminToken: trimmedToken,
            collaboratorUsername: user,
            namespace: trimmedOrg,
            branch: "main",
            commitMessage: "GitLab accessibility validation commit",
            visibility: "private",
            description: "Created for GitLab accessibility validation",
            baseUrl: trimmedUrl,
            scmType: "gitlab",
          },
        });

        if (runId !== validateRunIdRef.current) return;

        const repoData = repoRes?.data?.validateGitlabRepo;
        const repoSteps = repoData?.steps || [];

        const stepMapping = repoSteps.map((s) => ({
          key: normalizeStepKey(s.toolName, false),
          status: normalizeStepStatus(s.status),
          message: s.message,
        }));

        for (const mapped of stepMapping) {
          if (runId !== validateRunIdRef.current) return;
          setValidationSteps((prev) =>
            prev.map((s) => (s.key === mapped.key ? { ...s, status: mapped.status } : s))
          );
          await delay(STEP_REVEAL_MS);
        }

        if (runId !== validateRunIdRef.current) return;

        const overallStatus = repoData?.overallStatus || repoData?.status || "";
        const anyFailed = stepMapping.some((s) => s.status === "failed");

        if (anyFailed) {
          const failMsg = stepMapping.find((s) => s.status === "failed")?.message || "GitLab validation failed.";
          setPopup({ open: true, type: "error", message: failMsg });
        } else if (overallStatus === "warning") {
          const warnMsg = stepMapping.find((s) => s.status === "warning")?.message || "GitLab validation completed with warnings.";
          setPopup({ open: true, type: "success", message: warnMsg });
        } else {
          setPopup({ open: true, type: "success", message: "GitLab validation succeeded." });
        }
      }
    } catch (e) {
      if (runId !== validateRunIdRef.current) return;

      setPopup({ open: true, type: "error", message: getErrorMessage(e) || "Request failed. Please try again." });
      setShowChecks(true);
      setValidationSteps((prev) => prev.map((s) => ({ ...s, status: "failed" })));
    } finally {
      if (runId === validateRunIdRef.current) {
        setIsValidating(false);
      }
    }
  };

  const handleSave = async () => {
    if (isSaving) return;

    if (!isValidationSuccessful) {
      setPopup({
        open: true,
        type: "error",
        message: tr("settings.integrations.scm.errors.validateBeforeSaving", {
          defaultValue: "Please validate the configuration successfully before saving.",
        }),
      });
      return;
    }

    const trimmedUrl = url.trim();
    const trimmedOrg = organization.trim();
    const trimmedToken = token.trim();

    if (!scmType) {
      setPopup({ open: true, type: "error", message: tr("settings.integrations.scm.fieldErrors.scmTypeRequired", { defaultValue: "SCM Type is required." }) });
      return;
    }
    if (scmType !== "ADO" && scmType && !server) {
      setPopup({ open: true, type: "error", message: tr("settings.integrations.scm.fieldErrors.serverRequired", { defaultValue: "Server is required." }) });
      return;
    }

    {
      const urlErr = validateHttpsUrl(trimmedUrl);
      if (urlErr) {
        setPopup({ open: true, type: "error", message: urlErr });
        return;
      }
    }

    if (!trimmedOrg) {
      setPopup({ open: true, type: "error", message: tr("settings.integrations.scm.fieldErrors.organizationRequired", { defaultValue: "Organization / Group is required." }) });
      return;
    }
    if (!trimmedToken) {
      setPopup({ open: true, type: "error", message: tr("settings.integrations.scm.fieldErrors.tokenRequired", { defaultValue: "Token is required." }) });
      return;
    }

    if (scmType === "ADO" && !serviceAccountName.trim()) {
      setPopup({ open: true, type: "error", message: "Service Account Name is required." });
      return;
    }

    setIsSaving(true);

    try {
      const configName = scmType.toUpperCase().replace(/\s+/g, "_");
      const payload = {
        configType: "SCM",
        configName,
        configData: {
          repo_url: trimmedUrl,
          organization: trimmedOrg,
          ...(scmType === "ADO"
            && { workspace: workspace.trim(), mcp_name: server }),
        },
        secretData: scmType === "ADO"
          ? { service_account_name: serviceAccountName.trim(), token: trimmedToken }
          : { token: trimmedToken },
        isActive: true,
      };

      let out;
      if (isUpdate) {
        const configId = Number(existingConfig?.id);
        if (!Number.isFinite(configId) || configId <= 0) {
          throw new Error(
            tr("settings.integrations.scm.errors.invalidConfigId", {
              defaultValue: "Invalid configuration ID.",
            })
          );
        }
        const res = await updateConfigAPI({
          variables: { configId, input: payload },
        });
        out = res?.data?.updateAppConfig;
      } else {
        const res = await createConfigAPI({
          variables: { input: payload },
        });
        out = res?.data?.addAppConfig;
      }

      if (!out || Number(out.statusCode) !== 200) {
        throw new Error(
          out?.statusMessage ||
          tr("settings.integrations.scm.errors.failedToSaveScmConfiguration", {
            defaultValue: "Failed to save SCM configuration",
          })
        );
      }

      const refetchRes = await fetchSCMConfig({
        variables: { configType: "SCM", configName },
      });
      const refetchData = refetchRes?.data?.fetchConfigByTypeAndName;
      if (refetchData && Number(refetchData.statusCode) === 200 && refetchData.data) {
        setExistingConfig(refetchData.data);
      }

      if (typeof onSaved === "function") {
        onSaved({
          scm_type: scmType,
          scmType,
          server,
          url: trimmedUrl,
          organization: trimmedOrg,
          token: "",
        });
      }
      setPopup({
        open: true,
        type: "success",
        message: "SCM Store data saved successfully.",
      });
      setShowChecks(false);
      setVisibleStepCount(0);
      setValidationSteps(buildInitialValidationSteps());
      if (typeof onClose === "function") onClose();
    } catch (e) {
      setPopup({ open: true, type: "error", message: "Failed to save SCM Store data." });
    } finally {
      setIsSaving(false);
    }
  };

  if (fetchedScmConfigLoading) {
    return (
      <div className="objectstorage-card" style={{ background: "white" }}>
        <div className="objectstorage-card-body">
          <div className="objectstorage-field-label">
            {tr("settings.integrations.objectStore.loadingConfig", {
              defaultValue: "Loading configuration...",
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="settings-scm-model-detail-page">
      <section className="settings-scm-configuration-card" aria-label="SCM Configuration">
        <div className="settings-scm-configuration-body">
          <div className="settings-scm-configuration-field">
            <label className="settings-scm-configuration-label" htmlFor="scmType">
              {tr("settings.integrations.scm.labels.scmType", {
                defaultValue: "SCM Type",
              })}
            </label>
            <div className="settings-scm-configuration-selectWrap">
              <select
                id="scmType"
                className="settings-scm-configuration-select"
                value={scmType}
                onChange={(e) => setScmType(e.target.value)}
                disabled={isSaving}
              >
                <option value="" disabled>
                  {tr("settings.integrations.llm.placeholders.selectProvider", {
                    defaultValue: "Select provider",
                  })}
                </option>
                {SCM_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} disabled={url}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      <section
        className="settings-scm-configuration-card"
        aria-label={tr("settings.integrations.scm.aria.connectionDetails", {
          defaultValue: "Connection details",
        })}
      >
        <div className="settings-scm-configuration-body">
          {fetchedScmConfigError ? (
            <div className="settings-scm-configuration-error">
              {getErrorMessage(fetchedScmConfigError)}
            </div>
          ) : null}

          <div className="settings-scm-configuration-grid-2">
            <div className="settings-scm-configuration-field">
              <label className="settings-scm-configuration-label" htmlFor="scmUrl">
                {tr("settings.integrations.scm.labels.url", { defaultValue: "URL" })}
              </label>
              <input
                id="scmUrl"
                className="settings-scm-configuration-input"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder={tr("settings.integrations.scm.placeholders.url", { defaultValue: "https://..." })}
                disabled={isSaving || isUpdate}
                readOnly={isUpdate} />
              {urlError ? (
                <div className="settings-scm-configuration-error">{urlError}</div>
              ) : null}
            </div>

            {scmType !== "ADO" ? (
              <div className="settings-scm-configuration-field">
                <label className="settings-scm-configuration-label">
                  {tr("settings.integrations.scm.labels.server", { defaultValue: "Server" })}
                </label>
                <input
                  className="settings-scm-configuration-input"
                  value={server}
                  readOnly
                  disabled
                />
              </div>
            ) : (
              <div className="settings-scm-configuration-field">
                <label className="settings-scm-configuration-label" htmlFor="org">
                  {tr("settings.integrations.scm.labels.organization", { defaultValue: "Organization" })}
                </label>
                <input
                  id="org"
                  className="settings-scm-configuration-input"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder={tr("settings.integrations.scm.placeholders.organization", { defaultValue: "Enter Organization" })}
                  disabled={isSaving || isUpdate}
                  readOnly={isUpdate} />
                {organizationError ? (
                  <div className="settings-scm-configuration-error">{organizationError}</div>
                ) : null}
              </div>
            )}
          </div>

          <div className="settings-scm-configuration-grid-2">
            {scmType !== "ADO" ? (
              <div className="settings-scm-configuration-field">
                <label className="settings-scm-configuration-label" htmlFor="org">
                  {scmType === "GitLab"
                    ? tr("settings.integrations.scm.labels.group", { defaultValue: "Group" })
                    : tr("settings.integrations.scm.labels.organization", { defaultValue: "Organization" })}
                </label>
                <input
                  id="org"
                  className="settings-scm-configuration-input"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder={
                    scmType === "GitLab"
                      ? tr("settings.integrations.scm.placeholders.group", { defaultValue: "Enter Group" })
                      : tr("settings.integrations.scm.placeholders.organization", { defaultValue: "Enter Organization" })
                  }
                  disabled={isSaving || isUpdate}
                  readOnly={isUpdate}
                />
                {organizationError ? (
                  <div className="settings-scm-configuration-error">{organizationError}</div>
                ) : null}
              </div>
            ) : (
              <div className="settings-scm-configuration-field">
                <label className="settings-scm-configuration-label" htmlFor="serviceAccountName">
                  Service Account Name
                </label>
                <input
                  id="serviceAccountName"
                  className="settings-scm-configuration-input"
                  value={serviceAccountName}
                  onChange={(e) => setServiceAccountName(e.target.value)}
                  placeholder="Enter service account name"
                // disabled={isSaving || isUpdate}
                // readOnly={isUpdate}
                />
                {serviceAccountNameError ? (
                  <div className="settings-scm-configuration-error">{serviceAccountNameError}</div>
                ) : null}
              </div>
            )}

            <div className="settings-scm-configuration-field">
              <label className="settings-scm-configuration-label" htmlFor="token">
                {tr("settings.integrations.scm.labels.token", { defaultValue: "Token" })}
              </label>
              <input
                id="token"
                className="settings-scm-configuration-input"
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder={tr("settings.integrations.scm.placeholders.token", { defaultValue: "Enter new token" })}
                autoComplete="new-password"
              />
              {tokenError ? (
                <div className="settings-scm-configuration-error">{tokenError}</div>
              ) : null}
            </div>
          </div>
          {scmType === "ADO" && (
            <div className="settings-scm-configuration-grid-2">
              <div className="settings-scm-configuration-field">
                <label className="settings-scm-configuration-label" htmlFor="workspace">
                  Workspace
                </label>
                <input
                  id="workspace"
                  className="settings-scm-configuration-input"
                  value={workspace}
                  onChange={(e) => setWorkspace(e.target.value)}
                  placeholder="Enter workspace"
                  disabled={isSaving || isUpdate}
                  readOnly={isUpdate}
                />
              </div>
              <div className="settings-scm-configuration-field" />
            </div>
          )}

          <div className="settings-scm-configuration-field">
            <button
              className="settings-scm-configuration-saveBtn settings-scm-configuration-validateBtn"
              type="button"
              onClick={handleValidate}
              disabled={!canValidate || isValidating}
            >
              {isValidating
                ? tr("settings.integrations.scm.buttons.validating", { defaultValue: "Validating..." })
                : tr("settings.integrations.scm.buttons.validate", { defaultValue: "Validate" })}
            </button>
          </div>
        </div>
      </section>

      {showChecks && (
        <section
          className="settings-scm-configuration-card"
          aria-label={tr("settings.integrations.scm.aria.predefinedChecks", {
            defaultValue: "Predefined checks",
          })}
        >
          <div className="settings-scm-configuration-statusRow">
            <span className="settings-scm-configuration-statusText">
              {tr("settings.integrations.scm.sectionTitles.predefinedChecks", {
                defaultValue: "Predefined Checks",
              })}
            </span>
          </div>

          <ValidationProgress
            items={(validationSteps || []).slice(0, visibleStepCount).map((s) => ({
              key: s.key,
              label: tr(s.labelKey, { defaultValue: s.defaultLabel }),
              status: s.status,
            }))}
          />

          <div className="settings-scm-configuration-formActions">
            <button
              className="settings-scm-configuration-closeBtn"
              type="button"
              onClick={() => { setUrl(""); setOrganization(""); setToken(""); setServiceAccountName(""); setUrlError(""); setOrganizationError(""); setTokenError(""); setServiceAccountNameError(""); setShowChecks(false); setValidationSteps(scmType === "ADO" ? buildInitialADOValidationSteps() : buildInitialValidationSteps()); onClose?.(); }} disabled={isSaving}
            >
              {tr("common.cancel", { defaultValue: "Cancel" })}
            </button>

            {isValidationSuccessful && (
              <button
                className="settings-scm-configuration-saveBtn"
                type="button"
                onClick={handleSave}
                disabled={isSaving || !isValidationSuccessful}
                title={
                  !isValidationSuccessful
                    ? tr("settings.integrations.scm.tooltips.runValidationToEnableSaving", {
                      defaultValue: "Run validation successfully to enable saving",
                    })
                    : undefined
                }
              >
                {isSaving
                  ? tr("common.saving", { defaultValue: "Saving..." })
                  : tr("common.save", { defaultValue: "Save" })}
              </button>
            )}
          </div>
        </section>
      )}

      <IntegrationResultModal
        open={popup.open}
        type={popup.type}
        message={popup.message}
        onClose={() => setPopup((p) => ({ ...p, open: false }))}
      />
    </div>
  );
}

function buildInitialValidationSteps() {
  return [
    {
      key: "connection",
      labelKey: "settings.integrations.scm.validation.steps.connection.label",
      defaultLabel: "Connection",
      status: "idle",
    },
    {
      key: "repo_provision",
      labelKey: "settings.integrations.scm.validation.steps.repoProvision.label",
      defaultLabel: "Create Repo with User",
      status: "idle",
    },
    {
      key: "download_repo",
      labelKey: "settings.integrations.scm.validation.steps.downloadRepo.label",
      defaultLabel: "Download Repo as Zip",
      status: "idle",
    },
    {
      key: "deprovision_revoke",
      labelKey: "settings.integrations.scm.validation.steps.deprovisionRevoke.label",
      defaultLabel: "Delete Repo and Revoke Access",
      status: "idle",
    },
  ];
}

function buildInitialADOValidationSteps() {
  return [
    {
      key: "create_repository",
      labelKey: "settings.integrations.scm.validation.steps.createRepository.label",
      defaultLabel: "Create Repository",
      status: "idle",
    },
    {
      key: "push_code",
      labelKey: "settings.integrations.scm.validation.steps.pushCode.label",
      defaultLabel: "Push Code",
      status: "idle",
    },
    {
      key: "delete_repository",
      labelKey: "settings.integrations.scm.validation.steps.deleteRepository.label",
      defaultLabel: "Delete Repository",
      status: "idle",
    },
  ];
}

function validateHttpsUrl(value) {
  const v = String(value || "").trim();
  if (!v) {
    return i18n.t("settings.integrations.scm.fieldErrors.urlRequired", {
      defaultValue: "URL is required.",
    });
  }

  let parsed;
  try {
    parsed = new URL(v);
  } catch {
    return i18n.t("settings.integrations.scm.fieldErrors.urlInvalid", {
      defaultValue: "URL must be a valid URL.",
    });
  }

  if (parsed.protocol !== "https:") {
    return i18n.t("settings.integrations.scm.fieldErrors.urlMustStartWithHttps", {
      defaultValue: "URL must start with https://",
    });
  }

  return "";
}

function getErrorMessage(err) {
  if (!err) {
    return i18n.t("common.unknownError", { defaultValue: "Unknown error" });
  }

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
    return i18n.t("common.unknownError", { defaultValue: "Unknown error" });
  }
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
      message:
        gqlErr ||
        i18n.t("settings.integrations.scm.errors.validationNoResponse", {
          defaultValue: "Validation failed: no response from server.",
        }),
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
      return (
        firstFailedMessage ||
        root?.message ||
        details?.message ||
        i18n.t("settings.integrations.scm.errors.validationFailed", {
          defaultValue: "Validation failed.",
        })
      );
    }
    if (
      overall &&
      overall !== "success" &&
      overall !== "completed" &&
      overall !== "ok"
    ) {
      return (
        firstFailedMessage ||
        root?.message ||
        details?.message ||
        i18n.t("settings.integrations.scm.errors.validationFailed", {
          defaultValue: "Validation failed.",
        })
      );
    }
    if (root?.message && String(root?.message).toLowerCase().includes("fail")) {
      return String(root.message);
    }
    return "";
  })();

  return { validations, steps, message };
}

function toArray(value) {
  if (Array.isArray(value)) return value;
  return value ? [value] : [];
}

function normalizeStepKey(v, isAdo) {
  const raw = String(v || "").trim().toLowerCase();
  if (!raw) return "";
  if (raw === "test_scm_org_connection") return "connection";
  if (raw === "provision_repo_with_collaborator") return isAdo ? "create_repository" : "repo_provision";
  if (raw === "download_repo_zip") return "download_repo";
  if (raw === "deprovision_repo_and_revoke_access") return isAdo ? "delete_repository" : "deprovision_revoke";
  if (raw === "commit_code" || raw === "push_code") return isAdo ? "push_code" : "download_repo";
  return raw.replace(/\s+/g, "_");
}

function normalizeStepStatus(v) {
  const raw = String(v || "").trim().toLowerCase();
  if (raw === "in_progress" || raw === "inprogress" || raw === "running") return "in_progress";
  if (raw === "completed" || raw === "success" || raw === "passed" || raw === "ok") return "completed";
  if (raw === "failed" || raw === "failure" || raw === "error") return "failed";
  if (raw === "pending" || raw === "idle" || !raw) return "idle";
  if (raw === "warning") return "completed";
  return raw;
}

function mergeValidationSteps(baseSteps, incomingSteps, isAdo) {
  const base = Array.isArray(baseSteps) ? baseSteps : buildInitialValidationSteps();
  const incoming = Array.isArray(incomingSteps) ? incomingSteps : [];
  const byKey = new Map(
    incoming.map((s) => [normalizeStepKey(s.key, isAdo), normalizeStepStatus(s.status)])
  );
  return base.map((s) => {
    const next = byKey.get(normalizeStepKey(s.key, isAdo));
    return next ? { ...s, status: next } : s;
  });
}