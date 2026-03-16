// AddDBStore.jsx
import React, { useEffect, useMemo, useState } from "react";
import "@/styles/settings_css/dbstore.css";
// import { useMutation } from "@apollo/client/react";
// import { InsertDBConfiguration, ValidateDBConfiguration } from "@/helpers/GraphQL/Mutations";

const DB_TYPE_OPTIONS = [
  { value: "postgres", label: "PostgreSQL" },
  { value: "mysql", label: "MySQL" },
  { value: "mongodb", label: "MongoDB" },
];

const INITIAL_CHECKS = [
  { key: "test", apiName: "test_db_connection", label: "Test DB Connection", status: "idle", message: "" },
  { key: "insert", apiName: "insert_entry", label: "Insert Validation", status: "idle", message: "" },
  { key: "get", apiName: "get_entry", label: "Get Validation", status: "idle", message: "" },
  { key: "update", apiName: "update_entry", label: "Update Validation", status: "idle", message: "" },
  { key: "delete", apiName: "delete_entry", label: "Delete Validation", status: "idle", message: "" },
];

const DUMMY_DB_RESPONSE = [
  { toolName: "test_db_connection", status: "success", message: "Database connection established successfully." },
  { toolName: "insert_entry", status: "success", message: "Inserted test row successfully." },
  { toolName: "get_entry", status: "success", message: "Fetched test row successfully." },
  { toolName: "update_entry", status: "success", message: "Updated test row successfully." },
  { toolName: "delete_entry", status: "success", message: "Deleted test row successfully." },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export default function AddEditDbStore({ onClose, onSubmit, oldData, emptyData }) {
  const [dbType, setDbType] = useState(DB_TYPE_OPTIONS[0].value);

  // Dummy pre-filled values for demo UI
  const [url, setUrl] = useState("postgresql-ha-pgpool");
  const [port, setPort] = useState("5432");
  const [username, setUsername] = useState("mecp_user");
  const [password, setPassword] = useState("password123");

  const [fieldError, setFieldError] = useState({});
  const [checks, setChecks] = useState(INITIAL_CHECKS);

  const [displayCheck, setDisplayCheck] = useState(false);
  const [validationCompleted, setValidationCompleted] = useState(false);

  const [isValidating, setIsValidating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [validationError, setValidationError] = useState("");
  const [savingError, setSavingError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // 🔌 API integrations commented out for now
  // const [validateDBConfigurationAPI] = useMutation(ValidateDBConfiguration);
  // const [createDBConfigurationAPI] = useMutation(InsertDBConfiguration);

  const config = useMemo(
    () => ({
      dbType,
      url: url.trim(),
      port: String(port ?? "").trim(),
      username: username.trim(),
      password,
    }),
    [dbType, url, port, username, password]
  );

  const allSuccess = useMemo(
    () => checks.length > 0 && checks.every((c) => c.status === "success"),
    [checks]
  );

  useEffect(() => {
    // Keep existing behavior: if editing oldData, load it; else use dummy defaults above.
    if (emptyData || !oldData || typeof oldData !== "object") return;

    setDbType(oldData?.dbType || DB_TYPE_OPTIONS[0].value);
    setUrl(oldData?.url || "postgresql-ha-pgpool");
    setPort(oldData?.port || "5432");
    setUsername(oldData?.username || "mecp_user");
    setPassword(oldData?.password || "password123");
  }, [oldData, emptyData]);

  const validateFields = () => {
    const next = {};
    if (!config.url) next.url = "URL is required.";
    if (!config.port) next.port = "Port is required.";
    if (!config.username) next.username = "Username is required.";
    if (!config.password) next.password = "Password is required.";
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
  };

  const clearTopErrors = () => {
    if (validationError) setValidationError("");
    if (savingError) setSavingError("");
    if (successMessage) setSuccessMessage("");
  };

  const handleBack = () => {
    if (isValidating || isSaving) return;
    resetValidationUI();
    onClose?.();
  };

  const handleValidate = async () => {
    if (isValidating || isSaving) return;

    setValidationError("");
    setSavingError("");
    setSuccessMessage("");

    if (!validateFields()) return;

    setIsValidating(true);
    setDisplayCheck(true);
    setValidationCompleted(false);
    setChecks((prev) => prev.map((c) => ({ ...c, status: "pending", message: "" })));

    try {
      //  Dummy validation flow (no API call)
      // const input = {
      //   host: config.url,
      //   port: Number(config.port),
      //   user: config.username,
      //   password: config.password,
      //   database: "mecp_platform",
      // };
      // const res = await validateDBConfigurationAPI({ variables: { input } });

      const source = DUMMY_DB_RESPONSE;

      for (const step of INITIAL_CHECKS) {
        await sleep(900);

        const result = source.find((r) => r?.toolName === step.apiName);
        const ok = (result?.status || "").toLowerCase() === "success";

        setChecks((prev) =>
          prev.map((c) => {
            if (c.key !== step.key) return c;
            if (!result) return { ...c, status: "failed", message: "No response for this step." };
            return { ...c, status: ok ? "success" : "failed", message: result?.message || "" };
          })
        );

        if (!result || !ok) break;
      }

      setValidationCompleted(true);
    } catch (e) {
      setValidationError("Validation failed (dummy mode).");
      setDisplayCheck(false);
      setChecks(INITIAL_CHECKS);
    } finally {
      setIsValidating(false);
    }
  };

  const handleSave = async () => {
    if (isSaving || isValidating) return;

    setSavingError("");
    setSuccessMessage("");

    if (!allSuccess) return;

    setIsSaving(true);
    try {
      //  Dummy save (no API call)
      // const input = {
      //   configType: "DB",
      //   configName: config.dbType,
      //   configData: JSON.stringify({
      //     host: config.url,
      //     port: Number(config.port),
      //     user: config.username,
      //     password: config.password,
      //     database: "mecp_platform",
      //   }),
      //   isActive: true,
      // };
      // const res = await createDBConfigurationAPI({ variables: { input } });

      await sleep(700);
      setSuccessMessage("Saved successfully (dummy mode).");

      if (typeof onSubmit === "function") await onSubmit();
      if (typeof onClose === "function") onClose();
    } catch (e) {
      setSavingError("Save failed (dummy mode).");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="dbs-add-page">
      <div className="dbs-add-shell">
        <div className="dbs-add-topRow">{/* Title area intentionally omitted */}</div>

        <div className="dbs-add-section">
          <div className="dbs-add-field">
            <div className="dbs-add-label">DB Type</div>
            <select
              className="dbs-add-input"
              value={dbType}
              onChange={(e) => {
                setDbType(e.target.value);
                clearTopErrors();
              }}
              disabled={isValidating || isSaving}
            >
              {DB_TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="dbs-add-field">
            <div className="dbs-add-label">URL</div>
            <input
              className="dbs-add-input"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setFieldError((p) => ({ ...p, url: "" }));
                clearTopErrors();
              }}
              placeholder="postgresql-ha-pgpool / host / url"
              disabled={isValidating || isSaving}
            />
            {!!fieldError.url && (
              <div className="dbs-add-error" style={{ color: "var(--mp-danger-text)", fontSize: 12 }}>
                {fieldError.url}
              </div>
            )}
          </div>

          <div className="dbs-add-field">
            <div className="dbs-add-label">Port</div>
            <input
              className="dbs-add-input"
              value={port}
              onChange={(e) => {
                setPort(e.target.value);
                setFieldError((p) => ({ ...p, port: "" }));
                clearTopErrors();
              }}
              placeholder="5432"
              disabled={isValidating || isSaving}
            />
            {!!fieldError.port && (
              <div className="dbs-add-error" style={{ color: "var(--mp-danger-text)", fontSize: 12 }}>
                {fieldError.port}
              </div>
            )}
          </div>
        </div>

        <div className="dbs-add-section">
          <div className="dbs-add-sectionTitle">User Credentials</div>

          <div className="dbs-add-field">
            <div className="dbs-add-label">Username</div>
            <input
              className="dbs-add-input"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setFieldError((p) => ({ ...p, username: "" }));
                clearTopErrors();
              }}
              disabled={isValidating || isSaving}
            />
            {!!fieldError.username && (
              <div className="dbs-add-error" style={{ color: "var(--mp-danger-text)", fontSize: 12 }}>
                {fieldError.username}
              </div>
            )}
          </div>

          <div className="dbs-add-field">
            <div className="dbs-add-label">Password</div>
            <input
              className="dbs-add-input"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setFieldError((p) => ({ ...p, password: "" }));
                clearTopErrors();
              }}
              placeholder="••••••••"
              disabled={isValidating || isSaving}
            />
            {!!fieldError.password && (
              <div className="dbs-add-error" style={{ color: "var(--mp-danger-text)", fontSize: 12 }}>
                {fieldError.password}
              </div>
            )}
          </div>

          {!displayCheck && (
            <div className="settings-scm-configuration-field">
              <button
                className="settings-scm-configuration-saveBtn"
                type="button"
                onClick={handleValidate}
                disabled={isValidating || isSaving}
              >
                {isValidating ? "Validating…" : "Validate"}
              </button>

              {!!validationError && (
                <div className="dbs-add-error" style={{ color: "var(--mp-danger-text)", fontSize: 12 }}>
                  {validationError}
                </div>
              )}
              {!!savingError && (
                <div className="dbs-add-error" style={{ color: "var(--mp-danger-text)", fontSize: 12 }}>
                  {savingError}
                </div>
              )}
              {!!successMessage && (
                <div className="dbs-add-success" style={{ color: "var(--mp-success-text)", fontSize: 12 }}>
                  {successMessage}
                </div>
              )}
            </div>
          )}
        </div>

        {displayCheck && (
          <div className="dbs-add-section">
            <div className="dbs-add-sectionTitle">Connection Checks</div>

            <div className="dbs-checksList">
              {checks.map((c) => {
                const pillText = c.status === "success" ? "Passed" : c.status === "failed" ? "Failed" : "In Progress";
                return (
                  <div key={c.key} className="dbs-checkRow">
                    <div className="dbs-checkLabel">{c.label}</div>
                    <div className={`dbs-checkPill ${c.status}`}>{pillText}</div>
                  </div>
                );
              })}
            </div>

            {validationCompleted && (
              <div className="dbs-add-actions">
                <button className="dbs-add-actionBtn" type="button" onClick={handleBack} disabled={isValidating || isSaving}>
                  Back
                </button>

                <button
                  className="dbs-add-actionBtn"
                  type="button"
                  onClick={handleSave}
                  disabled={!allSuccess || isValidating || isSaving}
                  title={!allSuccess ? "Complete validation successfully to enable Save." : ""}
                >
                  {isSaving ? "Saving…" : "Save"}
                </button>
              </div>
            )}

            {!!validationError && (
              <div className="dbs-add-error" style={{ color: "var(--mp-danger-text)", fontSize: 12 }}>
                {validationError}
              </div>
            )}
            {!!savingError && (
              <div className="dbs-add-error" style={{ color: "var(--mp-danger-text)", fontSize: 12 }}>
                {savingError}
              </div>
            )}
            {!!successMessage && (
              <div className="dbs-add-success" style={{ color: "var(--mp-success-text)", fontSize: 12 }}>
                {successMessage}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}