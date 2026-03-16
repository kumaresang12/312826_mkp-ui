// AddEditVectorStore.jsx
import React, { useEffect, useMemo, useState } from "react";
import "@/styles/settings_css/vectorstore.css";
// import { useMutation } from "@apollo/client/react";
// import {
//   InsertVectorConfiguration,
//   ValidateVectorConfigMutation,
// } from "@/helpers/GraphQL/Mutations";

const VECTOR_TYPE_OPTIONS = [{ value: "Milvus", label: "Milvus" }];

const INITIAL_CHECKS = [
  { key: "validate", apiName: "validate_connection", label: "Validate Connection", status: "idle", message: "" },
  { key: "create", apiName: "create_collection", label: "Create Validation", status: "idle", message: "" },
  { key: "insert", apiName: "insert_value", label: "Insert Validation", status: "idle", message: "" },
  { key: "list", apiName: "list_collections", label: "List Validation", status: "idle", message: "" },
  { key: "drop", apiName: "drop_collection", label: "Drop Validation", status: "idle", message: "" },
];

const DUMMY_VECTOR_RESPONSE = [
  { name: "validate_connection", success: true, message: "Connection OK" },
  { name: "create_collection", success: true, message: "Collection created" },
  { name: "insert_value", success: true, message: "Inserted vectors" },
  { name: "list_collections", success: true, message: "Collections listed" },
  { name: "drop_collection", success: true, message: "Dropped collection" },
];

// If you want to demo a failing step, change one item above to success: false and provide a message.

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function getErrorMessage(err) {
  if (!err) return "Unknown error";
  const gqlMsg = err?.graphQLErrors?.[0]?.message;
  if (gqlMsg) return String(gqlMsg);
  const netMsg = err?.networkError?.message;
  if (netMsg) return String(netMsg);
  if (err?.message) return String(err.message);
  try {
    return JSON.stringify(err);
  } catch {
    return "Unknown error";
  }
}

export default function AddEditVectorStore({ onClose, onSubmit, oldData, emptyData }) {
  const [vectorType, setVectorType] = useState("Milvus");

  // Dummy pre-filled values for demo
  const [url, setUrl] = useState("http://milvus.example.local");
  const [port, setPort] = useState("19530");
  const [username, setUsername] = useState("milvus_user");
  const [password, setPassword] = useState("password123");

  const [fieldError, setFieldError] = useState({});
  const [checks, setChecks] = useState(INITIAL_CHECKS);

  const [displayCheck, setDisplayCheck] = useState(false);
  const [validationCompleted, setValidationCompleted] = useState(false);

  const [isValidating, setIsValidating] = useState(false);
  const [isVectorSaved, setIsVectorSaved] = useState(false);

  const [validationError, setValidationError] = useState("");
  const [savingError, setSavingError] = useState("");

  // show exactly where & why it failed
  const [failedAt, setFailedAt] = useState(null); // { stepLabel, stepApiName, reason }

  // Apollo hooks commented out (dummy mode)
  // const [validateVectorConfigurationAPI] = useMutation(ValidateVectorConfigMutation);
  // const [createVectorConfigurationAPI] = useMutation(InsertVectorConfiguration);

  const allSuccess = useMemo(
    () => checks.length > 0 && checks.every((c) => c.status === "success"),
    [checks]
  );

  useEffect(() => {
    if (emptyData || !oldData || typeof oldData !== "object") {
      setVectorType("Milvus");
      // keep dummy defaults above
      return;
    }

    setVectorType(oldData?.vectorType || "Milvus");
    setUrl(oldData?.url || "http://milvus.example.local");
    setPort(oldData?.port || "19530");
    setUsername(oldData?.username || "milvus_user");
    setPassword(oldData?.password || "password123");
  }, [oldData, emptyData]);

  const config = useMemo(
    () => ({
      vectorType,
      url: url.trim(),
      port,
      username: username.trim(),
      password,
    }),
    [vectorType, url, port, username, password]
  );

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
    setIsVectorSaved(false);
    setIsValidating(false);
    setFailedAt(null);
  };

  const clearErrorsOnChange = () => {
    if (validationError) setValidationError("");
    if (savingError) setSavingError("");
    if (failedAt) setFailedAt(null);
  };

  const handleValidate = async () => {
    if (isValidating) return;

    setValidationError("");
    setSavingError("");
    setFailedAt(null);

    if (!validateFields()) return;

    setIsValidating(true);
    setDisplayCheck(true);
    setValidationCompleted(false);
    setIsVectorSaved(false);

    // mark all steps pending at start
    setChecks((prev) => prev.map((c) => ({ ...c, status: "pending", message: "" })));

    try {
      // --- DUMMY VALIDATION FLOW (no network calls) ---
      // Replace the following with real API call when ready.
      const operations = DUMMY_VECTOR_RESPONSE;

      for (const step of INITIAL_CHECKS) {
        await sleep(600); // visual pacing

        const result = operations.find((r) => (r.name || r.toolName || r.apiName) === step.apiName);
        const ok = !!result?.success;
        const reason = result?.message || (!result ? "No response for this step." : "Failed");

        setChecks((prev) =>
          prev.map((c) => {
            if (c.key !== step.key) return c;
            if (!result) return { ...c, status: "failed", message: "No response for this step." };
            return { ...c, status: ok ? "success" : "failed", message: result?.message || "" };
          })
        );

        if (!result || !ok) {
          setFailedAt({ stepLabel: step.label, stepApiName: step.apiName, reason });
          break;
        }
      }

      setValidationCompleted(true);
    } catch (e) {
      // fallback message in dummy mode
      const msg = getErrorMessage(e);
      setValidationError(msg);
      setFailedAt({ stepLabel: "Validation (dummy)", stepApiName: "dummy", reason: msg });
      setChecks((prev) => prev.map((c) => ({ ...c, status: "failed", message: msg })));
      setValidationCompleted(true);
    } finally {
      setIsValidating(false);
    }
  };

  const handleSave = async () => {
    if (isValidating) return;
    setSavingError("");
    if (!allSuccess) return;

    setIsValidating(true);
    try {
      // --- DUMMY SAVE (no network) ---
      await sleep(700);
      setIsVectorSaved(true);

      // simulate callback behavior
      if (typeof onSubmit === "function") onSubmit(config);
      if (typeof onClose === "function") onClose();
    } catch (e) {
      setSavingError("Failed to save (dummy mode).");
    } finally {
      setIsValidating(false);
    }
  };

  const handleBack = () => {
    if (isValidating) return;
    resetValidationUI();
    if (typeof onClose === "function") onClose();
  };

  return (
    <div className="vs-add-page">
      <div className="vs-add-shell">
        <div className="vs-add-topRow">
          {/* Title area intentionally omitted for compact demo */}
        </div>

        <div className="vs-add-section">
          <div className="vs-add-field">
            <div className="vs-add-label">Vector Type</div>
            <select
              className="vs-add-input"
              value={vectorType}
              onChange={(e) => {
                setVectorType(e.target.value);
                clearErrorsOnChange();
              }}
              disabled={isValidating}
            >
              {VECTOR_TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="vs-add-field">
            <div className="vs-add-label">URL</div>
            <input
              className="vs-add-input"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setFieldError((prev) => ({ ...prev, url: "" }));
                clearErrorsOnChange();
              }}
              placeholder="https://..."
              disabled={isValidating}
            />
            {!!fieldError.url && (
              <div className="vs-add-error" style={{ color: "red", fontSize: 12 }}>
                {fieldError.url}
              </div>
            )}
          </div>

          <div className="vs-add-field">
            <div className="vs-add-label">Port</div>
            <input
              className="vs-add-input"
              value={port}
              onChange={(e) => {
                setPort(e.target.value);
                setFieldError((prev) => ({ ...prev, port: "" }));
                clearErrorsOnChange();
              }}
              placeholder="19530"
              disabled={isValidating}
            />
            {!!fieldError.port && (
              <div className="vs-add-error" style={{ color: "red", fontSize: 12 }}>
                {fieldError.port}
              </div>
            )}
          </div>
        </div>

        <div className="vs-add-section">
          <div className="vs-add-sectionTitle">User Cred</div>

          <div className="vs-add-field">
            <div className="vs-add-label">Username</div>
            <input
              className="vs-add-input"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setFieldError((prev) => ({ ...prev, username: "" }));
                clearErrorsOnChange();
              }}
              disabled={isValidating}
            />
            {!!fieldError.username && (
              <div className="vs-add-error" style={{ color: "red", fontSize: 12 }}>
                {fieldError.username}
              </div>
            )}
          </div>

          <div className="vs-add-field">
            <div className="vs-add-label">Password</div>
            <input
              className="vs-add-input"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setFieldError((prev) => ({ ...prev, password: "" }));
                clearErrorsOnChange();
              }}
              placeholder="••••••••"
              disabled={isValidating}
            />
            {!!fieldError.password && (
              <div className="vs-add-error" style={{ color: "red", fontSize: 12 }}>
                {fieldError.password}
              </div>
            )}
          </div>

          {!displayCheck && (
            <div className="settings-scm-configuration-field" style={{ marginTop: 8 }}>
              <button
                className="settings-scm-configuration-saveBtn"
                type="button"
                onClick={handleValidate}
                disabled={isValidating}
              >
                {isValidating ? "Validating…" : "Validate"}
              </button>

              {!!validationError && (
                <div className="vs-add-error" style={{ color: "red", fontSize: 12, marginTop: 8 }}>
                  {validationError}
                </div>
              )}
            </div>
          )}
        </div>

        {displayCheck && (
          <div className="vs-add-section">
            <div className="vs-add-sectionTitle">Connection Checks</div>

            <div className="vs-checksList">
              {checks.map((c) => {
                const pillText =
                  c.status === "success"
                    ? "Passed"
                    : c.status === "failed"
                    ? "Failed"
                    : c.status === "pending"
                    ? "In Progress"
                    : "Idle";

                return (
                  <div key={c.key} className="vs-checkRow" title={c.message || ""}>
                    <div className="vs-checkLabel">
                      {c.label}
                      {c.status === "failed" && c.message ? (
                        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.75)", marginTop: 4 }}>
                          {c.message}
                        </div>
                      ) : null}
                    </div>
                    <div className={`vs-checkPill ${c.status}`}>{pillText}</div>
                  </div>
                );
              })}
            </div>

            {failedAt ? (
              <div style={{ marginTop: 12, color: "#f87171", fontSize: 12, lineHeight: 1.4 }}>
                <div style={{ fontWeight: 800 }}>Failed at:</div>
                <div>
                  <span style={{ fontWeight: 700 }}>{failedAt.stepLabel}</span>{" "}
                  <span style={{ color: "rgba(255,255,255,0.7)" }}>({failedAt.stepApiName})</span>
                </div>
                <div style={{ marginTop: 4 }}>
                  <span style={{ fontWeight: 700 }}>Reason:</span> {failedAt.reason}
                </div>
              </div>
            ) : null}

            {validationCompleted && !isVectorSaved && (
              <div className="vs-add-actions" style={{ marginTop: 12 }}>
                <button className="vs-add-actionBtn" type="button" onClick={handleBack} disabled={isValidating}>
                  Back
                </button>

                <button
                  className="vs-add-actionBtn"
                  type="button"
                  onClick={handleSave}
                  disabled={!allSuccess || isValidating}
                  title={!allSuccess ? "Complete validation successfully to enable Save." : ""}
                >
                  Save
                </button>
              </div>
            )}

            {!!savingError && (
              <div className="vs-add-error" style={{ color: "red", fontSize: 12, marginTop: 10 }}>
                {savingError}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}