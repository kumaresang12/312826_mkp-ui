import React, { useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import "@/styles/settings_css/dbstore.css";
import { useMutation, useQuery } from "@apollo/client/react";
import {
  InsertDBConfiguration,
  ValidateDBConfiguration,
  UpdateAppConfig,
} from "../../../helpers/GraphQL/Mutations";
import { ListDBConfigurations } from "../../../helpers/GraphQL/Queries";

const DB_TYPE_OPTIONS = [
  { value: "postgres", label: "PostgreSQL" },
  { value: "mysql", label: "MySQL" },
  { value: "mongodb", label: "MongoDB" },
];

const INITIAL_CHECKS = [
  {
    key: "test",
    apiName: "test_db_connection",
    label: "Test DB Connection",
    status: "idle",
    message: "",
  },
  {
    key: "insert",
    apiName: "insert_entry",
    label: "Insert Validation",
    status: "idle",
    message: "",
  },
  {
    key: "get",
    apiName: "get_entry",
    label: "Get Validation",
    status: "idle",
    message: "",
  },
  {
    key: "update",
    apiName: "update_entry",
    label: "Update Validation",
    status: "idle",
    message: "",
  },
  {
    key: "delete",
    apiName: "delete_entry",
    label: "Delete Validation",
    status: "idle",
    message: "",
  },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function getGqlErrorMessage(err) {
  if (!err) return "Unknown error";

  const gql = err?.graphQLErrors
    ?.map((e) => e?.message)
    .filter(Boolean)
    .join(" | ");
  if (gql) return gql;

  const net = err?.networkError?.message;
  if (net) return net;

  if (err?.message) return err.message;

  try {
    return JSON.stringify(err);
  } catch {
    return "Unknown error";
  }
}

function normalizeValue(value = "") {
  return String(value).trim().toLowerCase().replace(/[\s-]+/g, "_");
}

function mapBackendStatus(status = "") {
  const normalized = normalizeValue(status);

  if (["success", "passed", "pass", "ok"].includes(normalized)) {
    return "success";
  }

  if (["failed", "failure", "error"].includes(normalized)) {
    return "failed";
  }

  if (["pending", "in_progress", "running"].includes(normalized)) {
    return "pending";
  }

  return "failed";
}

function getValidationMatch(stepApiName, backendValidations = []) {
  const normalizedStep = normalizeValue(stepApiName);

  return backendValidations.find((item) => {
    const backendName = normalizeValue(
      item?.toolName || item?.apiName || item?.name || item?.step || ""
    );
    return backendName === normalizedStep;
  });
}

function parseConfigData(raw) {
  if (raw == null) return {};

  if (typeof raw === "object") return raw;
  if (typeof raw !== "string") return {};

  let s = raw.trim();
  if (!s) return {};

  try {
    let v = JSON.parse(s);
    if (typeof v === "string") {
      v = JSON.parse(v);
    }
    return v && typeof v === "object" ? v : {};
  } catch {
    try {
      if (
        (s.startsWith('"') && s.endsWith('"')) ||
        (s.startsWith("'") && s.endsWith("'"))
      ) {
        s = s.slice(1, -1);
      }

      const v2 = JSON.parse(s);
      return v2 && typeof v2 === "object" ? v2 : {};
    } catch {
      return {};
    }
  }
}

function mapDbTypeValue(name = "") {
  const normalized = String(name).trim().toLowerCase();

  if (["postgres", "postgresql"].includes(normalized)) return "postgres";
  if (["mysql"].includes(normalized)) return "mysql";
  if (["mongodb", "mongo"].includes(normalized)) return "mongodb";

  return DB_TYPE_OPTIONS[0].value;
}

export default function AddEditDbStore({ onClose, onSubmit }) {
  const [dbType, setDbType] = useState(DB_TYPE_OPTIONS[0].value);
  const [url, setUrl] = useState("");
  const [port, setPort] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [fieldError, setFieldError] = useState({});
  const [checks, setChecks] = useState(INITIAL_CHECKS);

  const [displayCheck, setDisplayCheck] = useState(false);
  const [validationCompleted, setValidationCompleted] = useState(false);

  const [isValidating, setIsValidating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);

  const [validationError, setValidationError] = useState("");
  const [savingError, setSavingError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const {
    data: listData,
    loading: listLoading,
    error: listError,
    refetch: refetchList,
  } = useQuery(ListDBConfigurations, {
    variables: { configType: "DB" },
    fetchPolicy: "network-only",
    notifyOnNetworkStatusChange: true,
  });

  const [validateDBConfigurationAPI] = useMutation(ValidateDBConfiguration);
  const [createDBConfigurationAPI] = useMutation(InsertDBConfiguration);
  const [updateDBConfigurationAPI] = useMutation(UpdateAppConfig);

  const existingConfig = useMemo(() => {
    const out = listData?.fetchConfigsByType;

    if (!out) return null;
    if (out?.statusCode != null && Number(out.statusCode) !== 200) return null;

    const rows = Array.isArray(out?.data) ? out.data : [];
    return rows.length ? rows[0] : null;
  }, [listData]);

  const parsedExistingConfigData = useMemo(() => {
    return parseConfigData(existingConfig?.configData);
  }, [existingConfig]);

  const isEditMode = Boolean(existingConfig?.id);

  const config = useMemo(
    () => ({
      configId: existingConfig?.id,
      dbType,
      url: url.trim(),
      port: String(port ?? "").trim(),
      username: username.trim(),
      password,
    }),
    [existingConfig, dbType, url, port, username, password]
  );

  const allSuccess = useMemo(() => {
    return checks.length > 0 && checks.every((c) => c.status === "success");
  }, [checks]);

  useEffect(() => {
    if (listLoading) return;

    if (existingConfig) {
      setDbType(mapDbTypeValue(existingConfig?.configName));
      setUrl(parsedExistingConfigData?.host || parsedExistingConfigData?.url || "");
      setPort(
        parsedExistingConfigData?.port !== undefined &&
          parsedExistingConfigData?.port !== null
          ? String(parsedExistingConfigData.port)
          : ""
      );
      setUsername(
        parsedExistingConfigData?.user || parsedExistingConfigData?.username || ""
      );
      setPassword("");
      return;
    }

    setDbType(DB_TYPE_OPTIONS[0].value);
    setUrl("");
    setPort("");
    setUsername("");
    setPassword("");
  }, [existingConfig, parsedExistingConfigData, listLoading]);

  const validateFields = () => {
    const next = {};

    if (!config.url) next.url = "URL is required.";
    if (!config.port) next.port = "Port is required.";
    if (!config.username) next.username = "Username is required.";
    if (!config.password) next.password = "Password is required.";

    if (config.port && Number.isNaN(Number(config.port))) {
      next.port = "Port must be a valid number.";
    }

    setFieldError(next);
    return Object.keys(next).length === 0;
  };

  const resetValidationUI = () => {
    setChecks(INITIAL_CHECKS);
    setDisplayCheck(false);
    setValidationCompleted(false);
    setValidationError("");
    setSavingError("");
    setSuccessMessage("");
    setIsSaving(false);
    setIsValidating(false);
  };

  const clearTopErrors = () => {
    if (validationError) setValidationError("");
    if (savingError) setSavingError("");
    if (successMessage) setSuccessMessage("");

    if (displayCheck) {
      setDisplayCheck(false);
      setValidationCompleted(false);
      setChecks(INITIAL_CHECKS);
    }
  };

  const handleBack = () => {
    if (isValidating || isSaving) return;
    resetValidationUI();
    if (typeof onClose === "function") onClose();
  };

  const handleValidate = async () => {
    if (isValidating || isSaving || listLoading) return;

    setValidationError("");
    setSavingError("");
    setSuccessMessage("");

    if (!validateFields()) return;

    setIsValidating(true);
    setDisplayCheck(true);
    setValidationCompleted(false);
    setChecks((prev) =>
      prev.map((c) => ({
        ...c,
        status: "pending",
        message: "",
      }))
    );

    try {
      const input = {
        host: config.url,
        port: Number(config.port),
        user: config.username,
        password: config.password,
        database: "mecp_platform",
      };

      const res = await validateDBConfigurationAPI({
        variables: { input },
      });

      const out = res?.data?.verifyDbConnection;
      const statusCode = Number(out?.statusCode);

      if (!out) {
        setValidationError("Empty response from validation API.");
        setDisplayCheck(false);
        setChecks(INITIAL_CHECKS);
        return;
      }

      if (statusCode !== 200) {
        setValidationError(out?.statusMessage || out?.status || "Validation failed.");
        setDisplayCheck(false);
        setChecks(INITIAL_CHECKS);
        return;
      }

      const overallStatus = normalizeValue(out?.details?.overallStatus || "");
      const backendValidations = Array.isArray(out?.details?.validations)
        ? out.details.validations
        : [];

      if (!backendValidations.length) {
        setValidationError("No validations returned from backend.");
        setDisplayCheck(false);
        setChecks(INITIAL_CHECKS);
        return;
      }

      let hasFailure = false;
      let hasMissingValidation = false;

      for (const step of INITIAL_CHECKS) {
        await sleep(700);

        const result = getValidationMatch(step.apiName, backendValidations);

        setChecks((prev) =>
          prev.map((c) => {
            if (c.key !== step.key) return c;

            if (!result) {
              hasFailure = true;
              hasMissingValidation = true;

              return {
                ...c,
                status: "failed",
                message: "No matching validation returned from backend.",
              };
            }

            const mappedStatus = mapBackendStatus(result?.status);

            if (mappedStatus !== "success") {
              hasFailure = true;
            }

            return {
              ...c,
              status: mappedStatus,
              message: result?.message || "Validation completed.",
            };
          })
        );
      }

      setValidationCompleted(true);

      if (hasMissingValidation) {
        setValidationError("Some validation steps were not returned by backend.");
        return;
      }

      if (overallStatus && overallStatus !== "success") {
        setValidationError(
          out?.statusMessage ||
            out?.status ||
            "Validation completed, but overall status is not success."
        );
        return;
      }

      if (hasFailure) {
        setValidationError("One or more validation checks failed.");
      }
    } catch (e) {
      setValidationError(getGqlErrorMessage(e));
      setDisplayCheck(false);
      setChecks(INITIAL_CHECKS);
    } finally {
      setIsValidating(false);
    }
  };

  const handleSaveOrUpdate = async () => {
    if (isSaving || isValidating || listLoading) return;

    setSavingError("");
    setSuccessMessage("");

    if (!allSuccess) return;

    setIsSaving(true);

    try {
      let res;
      let out;

      const payload = {
        configType: "DB",
        configName: config.dbType,
        configData: JSON.stringify({
          host: config.url,
          port: Number(config.port),
          user: config.username,
          password: config.password,
          database: "mecp_platform",
        }),
        isActive: true,
      };

      if (isEditMode) {
        res = await updateDBConfigurationAPI({
          variables: {
            configId: Number(config.configId),
            input: payload,
          },
        });

        out = res?.data?.updateAppConfig;

        if (!out) {
          setSavingError("Update failed: empty response from server.");
          return;
        }

        if (Number(out?.statusCode) !== 200) {
          setSavingError(out?.statusMessage || "Failed to update DB configuration.");
          return;
        }

        setSuccessMessage(out?.statusMessage || "Updated successfully.");
      } else {
        res = await createDBConfigurationAPI({
          variables: {
            input: payload,
          },
        });

        out = res?.data?.addAppConfig;

        if (!out) {
          setSavingError("Save failed: empty response from server.");
          return;
        }

        if (Number(out?.statusCode) !== 200) {
          setSavingError(out?.statusMessage || "Failed to save DB configuration.");
          return;
        }

        setSuccessMessage(out?.statusMessage || "Saved successfully.");
      }

      await refetchList({ configType: "DB" });

      if (typeof onSubmit === "function") {
        await onSubmit();
      }

      setSuccessDialogOpen(true);
    } catch (e) {
      setSavingError(getGqlErrorMessage(e));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSuccessDialogChange = (open) => {
    setSuccessDialogOpen(open);

    if (!open) {
      resetValidationUI();
      if (typeof onClose === "function") {
        onClose();
      }
    }
  };

  const pageTitle = isEditMode ? "Edit DB Store" : "Add DB Store";
  const pageSubtitle = isEditMode
    ? "Existing DB configuration found. Only password can be changed."
    : "Configure and manage database services used across workflows.";
  const detailsSubtitle = isEditMode
    ? "Existing details are shown below. Only password is editable."
    : "Provide the necessary details to connect to your database.";
  const actionButtonText = isEditMode ? "Update" : "Save";
  const validateButtonText = isValidating
    ? "Validating..."
    : isEditMode
    ? "Validate New Password"
    : "Validate";

  return (
    <div className="settings-db-model-detail-page">
      <section className="settings-db-configuration-card" aria-label={pageTitle}>
        <div className="settings-db-configuration-head">
          <div>
            <div className="settings-db-configuration-title">{pageTitle}</div>
            <div className="settings-db-configuration-subtitle">{pageSubtitle}</div>
          </div>
        </div>

        <div className="settings-db-configuration-body">
          {listLoading ? (
            <div className="settings-db-configuration-subtitle">
              Loading existing DB store...
            </div>
          ) : null}

          {listError ? (
            <div className="settings-db-configuration-error">
              {getGqlErrorMessage(listError)}
            </div>
          ) : null}

          <div className="settings-db-configuration-field">
            <label className="settings-db-configuration-label" htmlFor="dbType">
              DB Type
            </label>
            <div className="settings-db-configuration-selectWrap">
              <select
                id="dbType"
                className="settings-db-configuration-select"
                value={dbType}
                onChange={(e) => {
                  setDbType(e.target.value);
                  clearTopErrors();
                }}
                disabled={isValidating || isSaving || isEditMode}
              >
                {DB_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      <section className="settings-db-configuration-card" aria-label="Connection details">
        <div className="settings-db-configuration-head">
          <div>
            <div className="settings-db-configuration-title">Configuration Details</div>
            <div className="settings-db-configuration-subtitle">{detailsSubtitle}</div>
          </div>
        </div>

        <div className="settings-db-configuration-body">
          <div className="settings-db-configuration-grid-2">
            <div className="settings-db-configuration-field">
              <label className="settings-db-configuration-label" htmlFor="dbUrl">
                URL
              </label>
              <input
                id="dbUrl"
                className="settings-db-configuration-input"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  setFieldError((p) => ({ ...p, url: "" }));
                  clearTopErrors();
                }}
                placeholder="postgresql-ha-pgpool / host / url"
                disabled={isValidating || isSaving || isEditMode}
              />
              {!!fieldError.url && (
                <div className="settings-db-configuration-error">{fieldError.url}</div>
              )}
            </div>

            <div className="settings-db-configuration-field">
              <label className="settings-db-configuration-label" htmlFor="dbPort">
                Port
              </label>
              <input
                id="dbPort"
                className="settings-db-configuration-input"
                value={port}
                onChange={(e) => {
                  setPort(e.target.value);
                  setFieldError((p) => ({ ...p, port: "" }));
                  clearTopErrors();
                }}
                placeholder="5432"
                disabled={isValidating || isSaving || isEditMode}
              />
              {!!fieldError.port && (
                <div className="settings-db-configuration-error">{fieldError.port}</div>
              )}
            </div>
          </div>

          <div className="settings-db-configuration-grid-2">
            <div className="settings-db-configuration-field">
              <label className="settings-db-configuration-label" htmlFor="dbUsername">
                Username
              </label>
              <input
                id="dbUsername"
                className="settings-db-configuration-input"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setFieldError((p) => ({ ...p, username: "" }));
                  clearTopErrors();
                }}
                disabled={isValidating || isSaving || isEditMode}
              />
              {!!fieldError.username && (
                <div className="settings-db-configuration-error">{fieldError.username}</div>
              )}
            </div>

            <div className="settings-db-configuration-field">
              <label className="settings-db-configuration-label" htmlFor="dbPassword">
                Password
              </label>
              <input
                id="dbPassword"
                className="settings-db-configuration-input"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setFieldError((p) => ({ ...p, password: "" }));
                  clearTopErrors();
                }}
                placeholder={isEditMode ? "Enter new password" : "••••••••"}
                disabled={isValidating || isSaving}
                autoComplete="new-password"
              />
              {!!fieldError.password && (
                <div className="settings-db-configuration-error">{fieldError.password}</div>
              )}
            </div>
          </div>

          {!displayCheck && (
            <div className="settings-db-configuration-field">
              <button
                className="settings-db-configuration-saveBtn settings-db-configuration-validateBtn"
                type="button"
                onClick={handleValidate}
                disabled={isValidating || isSaving || listLoading}
              >
                {validateButtonText}
              </button>

              {!!validationError && (
                <div className="settings-db-configuration-error">{validationError}</div>
              )}

              {!!savingError && (
                <div className="settings-db-configuration-error">{savingError}</div>
              )}

              {!!successMessage && (
                <div className="settings-db-configuration-success">{successMessage}</div>
              )}
            </div>
          )}
        </div>
      </section>

      {displayCheck && (
        <section className="settings-db-configuration-card" aria-label="Connection checks">
          <div className="settings-db-configuration-statusRow">
            <span className="settings-db-configuration-statusText">
              Connection Checks
            </span>
          </div>

          <div className="settings-db-configuration-sequenceList">
            {checks.map((c, idx) => (
              <DbStepNode
                key={c.key}
                index={idx + 1}
                label={c.label}
                status={c.status}
                message={c.message}
              />
            ))}
          </div>

          {validationCompleted && (
            <div className="settings-db-configuration-formActions">
              <button
                className="settings-db-configuration-closeBtn"
                type="button"
                onClick={handleBack}
                disabled={isValidating || isSaving}
              >
                Back
              </button>

              <button
                className="settings-db-configuration-saveBtn"
                type="button"
                onClick={handleSaveOrUpdate}
                disabled={!allSuccess || isValidating || isSaving}
                title={
                  !allSuccess
                    ? `Complete validation successfully to enable ${actionButtonText}.`
                    : ""
                }
              >
                {isSaving ? (isEditMode ? "Updating..." : "Saving...") : actionButtonText}
              </button>
            </div>
          )}

          {!!validationError && (
            <div className="settings-db-configuration-error settings-db-status-message">
              {validationError}
            </div>
          )}

          {!!savingError && (
            <div className="settings-db-configuration-error settings-db-status-message">
              {savingError}
            </div>
          )}

          {!!successMessage && (
            <div className="settings-db-configuration-success settings-db-status-message">
              {successMessage}
            </div>
          )}
        </section>
      )}

      <Dialog open={successDialogOpen} onOpenChange={handleSuccessDialogChange}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>
              {isEditMode ? "DB Store Updated Successfully" : "DB Store Added Successfully"}
            </DialogTitle>
            <DialogDescription>
              {isEditMode
                ? "Your DB store configuration has been updated successfully."
                : "Your DB store configuration has been created successfully."}
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DbStepNode({ label, index, status, message }) {
  let normalized = String(status || "idle").toLowerCase();

  if (normalized === "success") normalized = "completed";
  if (normalized === "pending") normalized = "in_progress";

  const pillText =
    normalized === "completed"
      ? "Passed"
      : normalized === "failed"
      ? "Failed"
      : normalized === "in_progress"
      ? "In Progress"
      : "Idle";

  return (
    <div className={`settings-db-sequenceNode settings-db-sequenceNode-${normalized}`}>
      <div className="settings-db-sequenceBadge">{index}</div>
      <div className="settings-db-sequenceContent">
        <div className="settings-db-sequenceLabel">{label}</div>
        {normalized === "failed" && message ? (
          <div className="settings-db-sequenceMessage">{message}</div>
        ) : null}
      </div>
      <div className="settings-db-sequenceStatus">{pillText}</div>
    </div>
  );
}