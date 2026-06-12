import React, { useEffect, useMemo, useState } from "react";
import IntegrationResultModal from "./IntegrationResultModal";
import ValidationProgress from "./ValidationProgress";
import "@/styles/settings_css/vectorstore.css";
import "@/styles/settings_css/objectstore.css";
import { useLazyQuery, useMutation } from "@apollo/client/react";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import {
  InsertDBConfiguration,
  UpdateAppConfig,
  ValidateVectorConfigMutation,
} from "../../../helpers/GraphQL/Mutations";
import { FETCH_CONFIG_BY_TYPE_AND_NAME } from "../../../helpers/GraphQL/Queries";

const VECTOR_TYPE_OPTIONS = [{ value: "Milvus", label: "Milvus" }];

const INITIAL_CHECKS = [
  {
    key: "validate",
    apiName: "validate_connection",
    labelKey: "settings.integrations.vectorStore.checks.steps.validate.label",
    defaultLabel: "Validate Connection",
    status: "idle",
    message: "",
  },
  {
    key: "create",
    apiName: "create_collection",
    labelKey: "settings.integrations.vectorStore.checks.steps.create.label",
    defaultLabel: "Create Validation",
    status: "idle",
    message: "",
  },
  {
    key: "insert",
    apiName: "insert_value",
    labelKey: "settings.integrations.vectorStore.checks.steps.insert.label",
    defaultLabel: "Insert Validation",
    status: "idle",
    message: "",
  },
  {
    key: "list",
    apiName: "list_collections",
    labelKey: "settings.integrations.vectorStore.checks.steps.list.label",
    defaultLabel: "List Validation",
    status: "idle",
    message: "",
  },
  {
    key: "drop",
    apiName: "drop_collection",
    labelKey: "settings.integrations.vectorStore.checks.steps.drop.label",
    defaultLabel: "Drop Validation",
    status: "idle",
    message: "",
  },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function parseData(raw) {
  if (!raw) return {};
  if (typeof raw === "object") return raw;
  try { return JSON.parse(raw); } catch { return {}; }
}

function getErrorMessage(err) {
  if (!err) return i18n.t("common.unknownError", { defaultValue: "Unknown error" });
  const gqlMsg = err?.graphQLErrors?.[0]?.message;
  if (gqlMsg) return String(gqlMsg);
  const netMsg = err?.networkError?.message;
  if (netMsg) return String(netMsg);
  if (err?.message) return String(err.message);
  try {
    return JSON.stringify(err);
  } catch {
    return i18n.t("common.unknownError", { defaultValue: "Unknown error" });
  }
}

function mapOp(v) {
  const name = v?.name || v?.toolName || v?.apiName || v?.step || "";
  const statusLower = String(v?.status || "").toLowerCase();
  const success =
    v?.success === true ||
    statusLower === "success" ||
    statusLower === "passed" ||
    statusLower === "ok";

  return {
    name,
    success,
    message: v?.message || v?.details || "",
  };
}

function normalizeVectorValidations(out) {
  if (!out) return [];

  if (Array.isArray(out.data)) return out.data.map(mapOp);

  if (out.data && Array.isArray(out.data.operations)) {
    return out.data.operations.map(mapOp);
  }

  if (out.details && Array.isArray(out.details.validations)) {
    return out.details.validations.map(mapOp);
  }

  if (out.details && Array.isArray(out.details.validationResults)) {
    return out.details.validationResults.map(mapOp);
  }

  return [];
}

export default function AddEditVectorStore({ onClose, onSubmit }) {
  const { t: tr } = useTranslation();
  const [vectorType, setVectorType] = useState("Milvus");
  const [url, setUrl] = useState("");
  const [port, setPort] = useState("");
  const [collection, setCollection] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [fieldError, setFieldError] = useState({});
  const [checks, setChecks] = useState(INITIAL_CHECKS);

  const [displayCheck, setDisplayCheck] = useState(false);
  const [validationCompleted, setValidationCompleted] = useState(false);

  const [isValidating, setIsValidating] = useState(false);
  const [isVectorSaved, setIsVectorSaved] = useState(false);
  const [popup, setPopup] = useState({ open: false, type: "success", message: "" });

  const [existingConfig, setExistingConfig] = useState(null);
  const isEditMode = !!existingConfig;

  const [fetchVectorConfig, { loading: listLoading }] = useLazyQuery(
    FETCH_CONFIG_BY_TYPE_AND_NAME,
    { fetchPolicy: "network-only" }
  );
  const [validateVectorConfigurationAPI] = useMutation(ValidateVectorConfigMutation);
  const [createVectorConfigurationAPI] = useMutation(InsertDBConfiguration);
  const [editVectorConfigurationAPI] = useMutation(UpdateAppConfig);

  const allSuccess = useMemo(
    () => checks.length > 0 && checks.every((c) => c.status === "success"),
    [checks]
  );

  const validationFailed = validationCompleted && !allSuccess;

  useEffect(() => {
    if (!vectorType) return;

    setUrl("");
    setPort("");
    setCollection("");
    setUsername("");
    setPassword("");
    setExistingConfig(null);
    setFieldError({});
    resetValidationUI();

    fetchVectorConfig({
      variables: { configType: "VECTOR", configName: vectorType.toUpperCase() },
    }).then(({ data, error: fetchErr }) => {
      if (fetchErr) return;
      const res = data?.fetchConfigByTypeAndName;
      if (!res || Number(res.statusCode) !== 200 || !res.data) return;
      const row = res.data;
      const configData = parseData(row.configData);
      setUrl(configData.url || "");
      setPort(configData.port ? String(configData.port) : "");
      setCollection(configData.collection || "");
      setUsername("");
      setPassword("");
      setExistingConfig(row);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vectorType]);

  const config = useMemo(
    () => ({
      vectorType,
      url: url.trim(),
      port,
      collection: collection.trim(),
      username: username.trim(),
      password,
    }),
    [vectorType, url, port, collection, username, password]
  );

  const validateFields = () => {
    const next = {};

    if (!config.url) {
      next.url = tr("settings.integrations.vectorStore.fieldErrors.urlRequired", {
        defaultValue: "URL is required.",
      });
    }
    if (!config.port) {
      next.port = tr("settings.integrations.vectorStore.fieldErrors.portRequired", {
        defaultValue: "Port is required.",
      });
    }
    if (!config.username) {
      next.username = tr("settings.integrations.vectorStore.fieldErrors.usernameRequired", {
        defaultValue: "Username is required.",
      });
    }
    if (!config.password) {
      next.password = tr("settings.integrations.vectorStore.fieldErrors.passwordRequired", {
        defaultValue: "Password is required.",
      });
    }

    setFieldError(next);
    return Object.keys(next).length === 0;
  };

  const resetValidationUI = () => {
    setChecks(INITIAL_CHECKS);
    setDisplayCheck(false);
    setValidationCompleted(false);
    setIsVectorSaved(false);
    setIsValidating(false);
  };

  const clearErrorsOnChange = () => {
    if (displayCheck) {
      setDisplayCheck(false);
      setValidationCompleted(false);
      setChecks(INITIAL_CHECKS);
    }
  };

  const handleValidate = async () => {
    if (isValidating || listLoading) return;

    if (!validateFields()) return;

    setIsValidating(true);
    setDisplayCheck(true);
    setValidationCompleted(false);
    setIsVectorSaved(false);

    setChecks((prev) =>
      prev.map((c) => ({
        ...c,
        status: "pending",
        message: "",
      }))
    );

    try {
      const res = await validateVectorConfigurationAPI({
        variables: {
          host: config.url,
          port: Number(config.port),
          username: config.username,
          password: config.password,
        },
      });

      const out = res?.data?.validateVectorConfig;
      const statusCode = out?.statusCode;

      if (statusCode == null || Number(statusCode) !== 200) {
        const msg =
          out?.statusMessage ||
          out?.message ||
          "Operation failed.";
        setPopup({ open: true, type: "error", message: msg });
        setChecks((prev) => prev.map((c) => ({ ...c, status: "failed" })));
        setValidationCompleted(true);
        return;
      }

      const operations = normalizeVectorValidations(out);

      let failureReason = "";

      for (const step of INITIAL_CHECKS) {
        await sleep(600);

        const result = operations.find((r) => r?.name === step.apiName);
        const ok = !!result?.success;
        const noResponseForStep = tr("settings.integrations.vectorStore.errors.noResponseForStep", {
          defaultValue: "No response for this step.",
        });
        const reason =
          result?.message ||
          (!result
            ? noResponseForStep
            : tr("settings.integrations.vectorStore.checks.status.failed", {
                defaultValue: "Failed",
              }));

        setChecks((prev) =>
          prev.map((c) => {
            if (c.key !== step.key) return c;
            if (!result) {
              return {
                ...c,
                status: "failed",
                message: noResponseForStep,
              };
            }
            return {
              ...c,
              status: ok ? "success" : "failed",
              message: result?.message || "",
            };
          })
        );

        if (!result || !ok) {
          failureReason = reason;
          break;
        }
      }

      if (failureReason) {
        setPopup({ open: true, type: "error", message: failureReason });
        setValidationCompleted(true);
        return;
      }

      setValidationCompleted(true);
    } catch (e) {
      const msg = getErrorMessage(e);
      setPopup({ open: true, type: "error", message: msg || "Request failed. Please try again." });
      setChecks((prev) => prev.map((c) => ({ ...c, status: "failed" })));
      setValidationCompleted(true);
    } finally {
      setIsValidating(false);
    }
  };

  const handleSaveOrUpdate = async () => {
    if (isValidating || listLoading) return;

    if (!allSuccess) return;

    setIsValidating(true);

    try {
      let res;
      let out;

      const payload = {
        configType: "VECTOR",
        configName: config.vectorType.toUpperCase(),
        configData: { url: config.url, port: config.port, collection: config.collection },
        secretData: { username: config.username, password: config.password },
        isActive: true,
      };

      if (isEditMode) {
        const configId = Number(existingConfig?.id);
        if (!Number.isFinite(configId) || configId <= 0) {
          setPopup({ open: true, type: "error", message: tr("settings.integrations.vectorStore.errors.missingConfigId", { defaultValue: "Vector configuration ID is missing." }) });
          setIsValidating(false);
          return;
        }

        res = await editVectorConfigurationAPI({
          variables: { configId, input: payload },
        });

        out = res?.data?.updateAppConfig;
      } else {
        res = await createVectorConfigurationAPI({
          variables: { input: payload },
        });

        out = res?.data?.addAppConfig;
      }

      if (!out || Number(out.statusCode) !== 200) {
        setPopup({ open: true, type: "error", message: "Failed to save Vector Store data." });
        return;
      }

      setIsVectorSaved(true);

      const refetchRes = await fetchVectorConfig({
        variables: { configType: "VECTOR", configName: config.vectorType.toUpperCase() },
      });
      const refetchData = refetchRes?.data?.fetchConfigByTypeAndName;
      if (refetchData && Number(refetchData.statusCode) === 200 && refetchData.data) {
        setExistingConfig(refetchData.data);
      }

      if (typeof onSubmit === "function") {
        onSubmit({
          ...config,
          mode: isEditMode ? "edit" : "add",
        });
      }

      setPopup({ open: true, type: "success", message: "Vector Store data saved successfully." });
    } catch (e) {
      setPopup({ open: true, type: "error", message: "Failed to save Vector Store data." });
    } finally {
      setIsValidating(false);
    }
  };

  const handleBack = () => {
    if (isValidating) return;
    resetValidationUI();
    if (typeof onClose === "function") onClose();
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
    ? tr("settings.integrations.vectorStore.buttons.validating", {
        defaultValue: "Validating...",
      })
    : tr("settings.integrations.vectorStore.buttons.validate", {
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
    <div className="settings-vector-model-detail-page">
      <section
        className="settings-vector-configuration-card"
        aria-label="Vector Store Configuration"
      >
        <div className="settings-vector-configuration-body">

          <div className="settings-vector-configuration-field">
            <label
              className="settings-vector-configuration-label"
              htmlFor="vectorType"
            >
              {tr("settings.integrations.vectorStore.labels.vectorType", {
                defaultValue: "Vector Type",
              })}
            </label>
            <div className="settings-vector-configuration-selectWrap">
              <select
                id="vectorType"
                className="settings-vector-configuration-select"
                value={vectorType}
                onChange={(e) => {
                  setVectorType(e.target.value);
                  setFieldError((prev) => ({ ...prev, vectorType: "" }));
                  clearErrorsOnChange();
                }}
                disabled={isValidating || isEditMode}
              >
                {VECTOR_TYPE_OPTIONS.map((o) => (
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
        className="settings-vector-configuration-card"
        aria-label={tr("settings.integrations.vectorStore.aria.connectionDetails", {
          defaultValue: "Connection details",
        })}
      >
        <div className="settings-vector-configuration-body">
          <div className="settings-vector-configuration-field">
            <label
              className="settings-vector-configuration-label"
              htmlFor="vectorUrl"
            >
              {tr("settings.integrations.vectorStore.labels.url", { defaultValue: "URL" })}
            </label>
            <input
              id="vectorUrl"
              className="settings-vector-configuration-input"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setFieldError((prev) => ({ ...prev, url: "" }));
                clearErrorsOnChange();
              }}
              placeholder={tr("settings.integrations.vectorStore.placeholders.url", {
                defaultValue: "https://...",
              })}
              disabled={isValidating || isEditMode}
            />
            {!!fieldError.url && (
              <div className="settings-vector-configuration-error">
                {fieldError.url}
              </div>
            )}
          </div>

          <div className="settings-vector-configuration-grid-2">
            <div className="settings-vector-configuration-field">
              <label
                className="settings-vector-configuration-label"
                htmlFor="vectorCollection"
              >
                {tr("settings.integrations.vectorStore.labels.collection", { defaultValue: "Collection" })}
              </label>
              <input
                id="vectorCollection"
                className="settings-vector-configuration-input"
                value={collection}
                onChange={(e) => {
                  setCollection(e.target.value);
                  clearErrorsOnChange();
                }}
                placeholder={tr("settings.integrations.vectorStore.placeholders.collection", {
                  defaultValue: "Enter collection name",
                })}
                disabled={isValidating || isEditMode}
              />
            </div>

            <div className="settings-vector-configuration-field">
              <label
                className="settings-vector-configuration-label"
                htmlFor="vectorPort"
              >
                {tr("settings.integrations.vectorStore.labels.port", { defaultValue: "Port" })}
              </label>
              <input
                id="vectorPort"
                className="settings-vector-configuration-input"
                value={port}
                onChange={(e) => {
                  setPort(e.target.value);
                  setFieldError((prev) => ({ ...prev, port: "" }));
                  clearErrorsOnChange();
                }}
                placeholder="19530"
                disabled={isValidating || isEditMode}
              />
              {!!fieldError.port && (
                <div className="settings-vector-configuration-error">
                  {fieldError.port}
                </div>
              )}
            </div>
          </div>

          <div className="settings-vector-configuration-grid-2">
            <div className="settings-vector-configuration-field">
              <label
                className="settings-vector-configuration-label"
                htmlFor="vectorUsername"
              >
                {tr("settings.integrations.vectorStore.labels.username", {
                  defaultValue: "Username",
                })}
              </label>
              <input
                id="vectorUsername"
                className="settings-vector-configuration-input"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setFieldError((prev) => ({ ...prev, username: "" }));
                  clearErrorsOnChange();
                }}
                placeholder={tr("settings.integrations.vectorStore.placeholders.username", {
                  defaultValue: "Enter the username",
                })}
                disabled={isValidating}
              />
              {!!fieldError.username && (
                <div className="settings-vector-configuration-error">
                  {fieldError.username}
                </div>
              )}
            </div>

            <div className="settings-vector-configuration-field">
              <label
                className="settings-vector-configuration-label"
                htmlFor="vectorPassword"
              >
                {tr("settings.integrations.vectorStore.labels.password", {
                  defaultValue: "Password",
                })}
              </label>
              <input
                id="vectorPassword"
                className="settings-vector-configuration-input"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setFieldError((prev) => ({ ...prev, password: "" }));
                  clearErrorsOnChange();
                }}
                placeholder={
                  isEditMode
                    ? tr("settings.integrations.vectorStore.placeholders.newPassword", {
                        defaultValue: "Enter new password",
                      })
                    : "••••••••"
                }
                disabled={isValidating}
              />
              {!!fieldError.password && (
                <div className="settings-vector-configuration-error">
                  {fieldError.password}
                </div>
              )}
            </div>
          </div>

          {(!displayCheck || validationFailed) && (
            <div className="settings-vector-configuration-field">
              <button
                className="settings-vector-configuration-saveBtn settings-vector-configuration-validateBtn"
                type="button"
                onClick={handleValidate}
                disabled={isValidating || listLoading}
              >
                {validateButtonText}
              </button>
            </div>
          )}
        </div>
      </section>

      {displayCheck && (
        <section
          className="settings-vector-configuration-card"
          aria-label={tr("settings.integrations.vectorStore.aria.connectionChecks", {
            defaultValue: "Connection checks",
          })}
        >
          <div className="settings-vector-configuration-statusRow">
            <span className="settings-vector-configuration-statusText">
              {tr("settings.integrations.vectorStore.sectionTitles.connectionChecks", {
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

          {validationCompleted && !isVectorSaved && (
            <div className="settings-vector-configuration-formActions">
              <button
                className="settings-vector-configuration-closeBtn"
                type="button"
                onClick={handleBack}
                disabled={isValidating}
              >
                {tr("common.cancel", { defaultValue: "Cancel" })}
              </button>

              {allSuccess && (
                <button
                  className="settings-vector-configuration-saveBtn"
                  type="button"
                  onClick={handleSaveOrUpdate}
                  disabled={!allSuccess || isValidating}
                  title={
                    !allSuccess
                      ? tr("settings.integrations.vectorStore.tooltips.completeValidationToEnable", {
                          defaultValue:
                            "Complete validation successfully to enable {{action}}.",
                          action: actionButtonText,
                        })
                      : ""
                  }
                >
                  {actionButtonText}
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