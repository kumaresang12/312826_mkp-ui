import React, { useEffect, useMemo, useState } from "react";
import IntegrationResultModal from "./IntegrationResultModal";
import ValidationProgress from "./ValidationProgress";
import "@/styles/settings_css/dbstore.css";
import "@/styles/settings_css/objectstore.css";
import { useLazyQuery, useMutation } from "@apollo/client/react";
import { useTranslation } from "react-i18next";
import {
  InsertDBConfiguration,
  ValidateDBConfiguration,
  UpdateAppConfig,
} from "../../../helpers/GraphQL/Mutations";
import { FETCH_CONFIG_BY_TYPE_AND_NAME } from "../../../helpers/GraphQL/Queries";

const DB_TYPE_OPTIONS = [
  { value: "postgres", label: "PostgreSQL" },
  { value: "mysql", label: "MySQL" },
  { value: "mongodb", label: "MongoDB" },
];

const INITIAL_CHECKS = [
  {
    key: "test",
    apiName: "test_db_connection",
    labelKey: "settings.integrations.dbStore.checks.steps.test.label",
    defaultLabel: "Test DB Connection",
    status: "idle",
    message: "",
  },
  {
    key: "insert",
    apiName: "insert_entry",
    labelKey: "settings.integrations.dbStore.checks.steps.insert.label",
    defaultLabel: "Insert Validation",
    status: "idle",
    message: "",
  },
  {
    key: "get",
    apiName: "get_entry",
    labelKey: "settings.integrations.dbStore.checks.steps.get.label",
    defaultLabel: "Get Validation",
    status: "idle",
    message: "",
  },
  {
    key: "update",
    apiName: "update_entry",
    labelKey: "settings.integrations.dbStore.checks.steps.update.label",
    defaultLabel: "Update Validation",
    status: "idle",
    message: "",
  },
  {
    key: "delete",
    apiName: "delete_entry",
    labelKey: "settings.integrations.dbStore.checks.steps.delete.label",
    defaultLabel: "Delete Validation",
    status: "idle",
    message: "",
  },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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

export default function AddEditDbStore({ onClose, onSubmit }) {
  const { t: tr } = useTranslation();
  const [dbType, setDbType] = useState(DB_TYPE_OPTIONS[0].value);
  const [url, setUrl] = useState("");
  const [port, setPort] = useState("");
  const [database, setDatabase] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [fieldError, setFieldError] = useState({});
  const [checks, setChecks] = useState(INITIAL_CHECKS);

  const [displayCheck, setDisplayCheck] = useState(false);
  const [validationCompleted, setValidationCompleted] = useState(false);

  const [isValidating, setIsValidating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [popup, setPopup] = useState({ open: false, type: "success", message: "" });

  const [existingConfig, setExistingConfig] = useState(null);

  const [fetchDBConfig, { loading: listLoading }] = useLazyQuery(
    FETCH_CONFIG_BY_TYPE_AND_NAME,
    { fetchPolicy: "network-only" }
  );

  const [validateDBConfigurationAPI] = useMutation(ValidateDBConfiguration);
  const [createDBConfigurationAPI] = useMutation(InsertDBConfiguration);
  const [updateDBConfigurationAPI] = useMutation(UpdateAppConfig);

  const isEditMode = Boolean(existingConfig?.id);

  const config = useMemo(
    () => ({
      configId: existingConfig?.id,
      dbType,
      url: url.trim(),
      port: String(port ?? "").trim(),
      database: database.trim(),
      username: username.trim(),
      password,
    }),
    [existingConfig, dbType, url, port, database, username, password]
  );

  const allSuccess = useMemo(() => {
    return checks.length > 0 && checks.every((c) => c.status === "success");
  }, [checks]);

  const validationFailed = validationCompleted && !allSuccess;

  useEffect(() => {
    setUrl("");
    setPort("");
    setDatabase("");
    setUsername("");
    setPassword("");
    setExistingConfig(null);
    setChecks(INITIAL_CHECKS);
    setDisplayCheck(false);
    setValidationCompleted(false);

    fetchDBConfig({
      variables: { configType: "DATABASE", configName: dbType.toUpperCase() },
    }).then(({ data, error: fetchErr }) => {
      if (fetchErr) return;

      const res = data?.fetchConfigByTypeAndName;
      if (!res || Number(res.statusCode) !== 200 || !res.data) return;

      const row = res.data;
      const configData = parseConfigData(row.configData);

      setUrl(configData.host || "");
      setPort(configData.port !== undefined && configData.port !== null ? String(configData.port) : "");
      setDatabase(configData.database || "");
      setUsername("");
      setPassword("");
      setExistingConfig(row);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dbType]);

  const validateFields = () => {
    const next = {};

    if (!config.url) {
      next.url = tr("settings.integrations.dbStore.fieldErrors.urlRequired", {
        defaultValue: "URL is required.",
      });
    }
    if (!config.port) {
      next.port = tr("settings.integrations.dbStore.fieldErrors.portRequired", {
        defaultValue: "Port is required.",
      });
    }
    if (!config.username) {
      next.username = tr(
        "settings.integrations.dbStore.fieldErrors.usernameRequired",
        { defaultValue: "Username is required." }
      );
    }
    if (!config.password) {
      next.password = tr(
        "settings.integrations.dbStore.fieldErrors.passwordRequired",
        { defaultValue: "Password is required." }
      );
    }

    if (!config.database) {
      next.database = tr(
        "settings.integrations.dbStore.fieldErrors.databaseRequired",
        { defaultValue: "Database is required." }
      );
    }

    if (config.port && Number.isNaN(Number(config.port))) {
      next.port = tr("settings.integrations.dbStore.fieldErrors.portValidNumber", {
        defaultValue: "Port must be a valid number.",
      });
    }

    setFieldError(next);
    return Object.keys(next).length === 0;
  };

  const resetValidationUI = () => {
    setChecks(INITIAL_CHECKS);
    setDisplayCheck(false);
    setValidationCompleted(false);
    setIsSaving(false);
    setIsValidating(false);
  };

  const clearTopErrors = () => {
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
        database: config.database,
      };

      const res = await validateDBConfigurationAPI({
        variables: { input },
      });

      const out = res?.data?.verifyDbConnection;
      const statusCode = Number(out?.statusCode);

      if (!out) {
        setPopup({ open: true, type: "error", message: "Operation failed." });
        setChecks((prev) => prev.map((c) => ({ ...c, status: "failed" })));
        setValidationCompleted(true);
        return;
      }

      if (statusCode !== 200) {
        setPopup({ open: true, type: "error", message: out?.statusMessage || "Operation failed." });
        setChecks((prev) => prev.map((c) => ({ ...c, status: "failed" })));
        setValidationCompleted(true);
        return;
      }

      const overallStatus = normalizeValue(out?.details?.overallStatus || "");
      const backendValidations = Array.isArray(out?.details?.validations)
        ? out.details.validations
        : [];

      if (!backendValidations.length) {
        setPopup({ open: true, type: "error", message: out?.statusMessage || "Operation failed." });
        setChecks((prev) => prev.map((c) => ({ ...c, status: "failed" })));
        setValidationCompleted(true);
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
                message: tr(
                  "settings.integrations.dbStore.errors.validation.noMatchingValidation",
                  { defaultValue: "No matching validation returned from backend." }
                ),
              };
            }

            const mappedStatus = mapBackendStatus(result?.status);

            if (mappedStatus !== "success") {
              hasFailure = true;
            }

            return {
              ...c,
              status: mappedStatus,
              message:
                result?.message ||
                tr("settings.integrations.dbStore.messages.validationCompleted", {
                  defaultValue: "Validation completed.",
                }),
            };
          })
        );
      }

      setValidationCompleted(true);

      if (hasMissingValidation) {
        setPopup({ open: true, type: "error", message: "Operation failed." });
        return;
      }

      if (overallStatus && overallStatus !== "success") {
        setPopup({ open: true, type: "error", message: out?.statusMessage || "Operation failed." });
        return;
      }

      if (hasFailure) {
        setPopup({ open: true, type: "error", message: "Operation failed." });
      }
    } catch (e) {
      setPopup({ open: true, type: "error", message: "Request failed. Please try again." });
      setChecks((prev) => prev.map((c) => ({ ...c, status: "failed" })));
      setValidationCompleted(true);
    } finally {
      setIsValidating(false);
    }
  };

  const handleSaveOrUpdate = async () => {
    if (isSaving || isValidating || listLoading) return;

    if (!allSuccess) return;

    setIsSaving(true);

    try {
      let res;
      let out;

      const payload = {
        configType: "DATABASE",
        configName: dbType.toUpperCase(),
        configData: {
          host: config.url,
          port: config.port,
          database: config.database,
        },
        secretData: {
          username: config.username,
          password: config.password,
        },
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
          setPopup({ open: true, type: "error", message: "Failed to save DB Store data." });
          return;
        }

        if (Number(out?.statusCode) !== 200) {
          setPopup({ open: true, type: "error", message: "Failed to save DB Store data." });
          return;
        }

        const updateMsg = "DB Store data saved successfully.";
        setPopup({ open: true, type: "success", message: updateMsg });
      } else {
        res = await createDBConfigurationAPI({
          variables: {
            input: payload,
          },
        });

        out = res?.data?.addAppConfig;

        if (!out) {
          setPopup({ open: true, type: "error", message: "Failed to save DB Store data." });
          return;
        }

        if (Number(out?.statusCode) !== 200) {
          setPopup({ open: true, type: "error", message: "Failed to save DB Store data." });
          return;
        }

        const saveMsg = "DB Store data saved successfully.";
        setPopup({ open: true, type: "success", message: saveMsg });
      }

      const refetchRes = await fetchDBConfig({
        variables: { configType: "DATABASE", configName: dbType.toUpperCase() },
      });
      const refetchData = refetchRes?.data?.fetchConfigByTypeAndName;
      if (refetchData && Number(refetchData.statusCode) === 200 && refetchData.data) {
        setExistingConfig(refetchData.data);
      }

      if (typeof onSubmit === "function") {
        await onSubmit();
      }
    } catch (e) {
      setPopup({ open: true, type: "error", message: "Failed to save DB Store data." });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePopupClose = () => {
    const wasSuccess = popup.type === "success";
    setPopup((p) => ({ ...p, open: false }));
    if (wasSuccess) {
      resetValidationUI();
      if (typeof onClose === "function") onClose();
    }
  };

const actionButtonText = tr("common.save", { defaultValue: "Save" });
  const validateButtonText = isValidating
    ? tr("settings.integrations.dbStore.buttons.validating", {
        defaultValue: "Validating...",
      })
    : tr("settings.integrations.dbStore.buttons.validate", {
        defaultValue: "Validate",
      });

  if (listLoading) {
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
    <div className="settings-db-model-detail-page">
      <section className="settings-db-configuration-card" aria-label="DB Configuration">
        <div className="settings-db-configuration-body">

          <div className="settings-db-configuration-field">
            <label className="settings-db-configuration-label" htmlFor="dbType">
              {tr("settings.integrations.dbStore.labels.dbType", {
                defaultValue: "DB Type",
              })}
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

      <section
        className="settings-db-configuration-card"
        aria-label={tr("settings.integrations.dbStore.aria.connectionDetails", {
          defaultValue: "Connection details",
        })}
      >
        <div className="settings-db-configuration-body">
          <div className="settings-db-configuration-field">
            <label className="settings-db-configuration-label" htmlFor="dbUrl">
              {tr("settings.integrations.dbStore.labels.url", { defaultValue: "URL" })}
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
              placeholder={tr("settings.integrations.dbStore.placeholders.url", {
                defaultValue: "postgresql-ha-pgpool / host / url",
              })}
              disabled={isValidating || isSaving || isEditMode}
            />
            {!!fieldError.url && (
              <div className="settings-db-configuration-error">{fieldError.url}</div>
            )}
          </div>

          <div className="settings-db-configuration-grid-2">
            <div className="settings-db-configuration-field">
              <label className="settings-db-configuration-label" htmlFor="dbDatabase">
                {tr("settings.integrations.dbStore.labels.database", { defaultValue: "Database" })}
              </label>
              <input
                id="dbDatabase"
                className="settings-db-configuration-input"
                value={database}
                onChange={(e) => {
                  setDatabase(e.target.value);
                  setFieldError((p) => ({ ...p, database: "" }));
                  clearTopErrors();
                }}
                placeholder={tr("settings.integrations.dbStore.placeholders.database", {
                  defaultValue: "Enter database name",
                })}
                disabled={isValidating || isSaving || isEditMode}
              />
              {!!fieldError.database && (
                <div className="settings-db-configuration-error">{fieldError.database}</div>
              )}
            </div>

            <div className="settings-db-configuration-field">
              <label className="settings-db-configuration-label" htmlFor="dbPort">
                {tr("settings.integrations.dbStore.labels.port", { defaultValue: "Port" })}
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
                {tr("settings.integrations.dbStore.labels.username", {
                  defaultValue: "Username",
                })}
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
                placeholder={tr("settings.integrations.dbStore.placeholders.username", {
                  defaultValue: "Enter the username",
                })}
                disabled={isValidating || isSaving}
              />
              {!!fieldError.username && (
                <div className="settings-db-configuration-error">{fieldError.username}</div>
              )}
            </div>

            <div className="settings-db-configuration-field">
              <label className="settings-db-configuration-label" htmlFor="dbPassword">
                {tr("settings.integrations.dbStore.labels.password", {
                  defaultValue: "Password",
                })}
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
                placeholder={
                  isEditMode
                    ? tr("settings.integrations.dbStore.placeholders.newPassword", {
                        defaultValue: "Enter new password",
                      })
                    : "••••••••"
                }
                disabled={isValidating || isSaving}
                autoComplete="new-password"
              />
              {!!fieldError.password && (
                <div className="settings-db-configuration-error">{fieldError.password}</div>
              )}
            </div>
          </div>

          {(!displayCheck || validationFailed) && (
            <div className="settings-db-configuration-field">
              <button
                className="settings-db-configuration-saveBtn settings-db-configuration-validateBtn"
                type="button"
                onClick={handleValidate}
                disabled={isValidating || isSaving || listLoading}
              >
                {validateButtonText}
              </button>
            </div>
          )}
        </div>
      </section>

      {displayCheck && (
        <section
          className="settings-db-configuration-card"
          aria-label={tr("settings.integrations.dbStore.aria.connectionChecks", {
            defaultValue: "Connection checks",
          })}
        >
          <div className="settings-db-configuration-statusRow">
            <span className="settings-db-configuration-statusText">
              {tr("settings.integrations.dbStore.sectionTitles.connectionChecks", {
                defaultValue: "Connection Checks",
              })}
            </span>
          </div>

          <ValidationProgress
            items={checks.map((c) => ({
              key: c.key,
              label: tr(c.labelKey, { defaultValue: c.defaultLabel }),
              status: c.status,
              message: c.message,
            }))}
          />

          {validationCompleted && (
            <div className="settings-db-configuration-formActions">
              <button
                className="settings-db-configuration-closeBtn"
                type="button"
                onClick={handleBack}
                disabled={isValidating || isSaving}
              >
                {tr("common.cancel", { defaultValue: "Cancel" })}
              </button>

              {allSuccess && (
                <button
                  className="settings-db-configuration-saveBtn"
                  type="button"
                  onClick={handleSaveOrUpdate}
                  disabled={!allSuccess || isValidating || isSaving}
                  title={
                    !allSuccess
                      ? tr("settings.integrations.dbStore.tooltips.completeValidationToEnable", {
                          defaultValue:
                            "Complete validation successfully to enable {{action}}.",
                          action: actionButtonText,
                        })
                      : ""
                  }
                >
                  {isSaving
                    ? tr("common.saving", { defaultValue: "Saving..." })
                    : actionButtonText}
                </button>
              )}
            </div>
          )}

        </section>
      )}

      <IntegrationResultModal
        open={popup.open}
        type={popup.type}
        message={popup.message}
        onClose={handlePopupClose}
      />
    </div>
  );
}