import React, { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import "@/styles/settings_css/vectorstore.css";
import { useMutation, useQuery } from "@apollo/client/react";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import {
  EditVectorConfiguration,
  InsertVectorConfiguration,
  ValidateVectorConfigMutation,
} from "../../../helpers/GraphQL/Mutations";
import { ListVectorConfigurations } from "../../../helpers/GraphQL/Queries";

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
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [fieldError, setFieldError] = useState({});
  const [checks, setChecks] = useState(INITIAL_CHECKS);

  const [displayCheck, setDisplayCheck] = useState(false);
  const [validationCompleted, setValidationCompleted] = useState(false);

  const [isValidating, setIsValidating] = useState(false);
  const [isVectorSaved, setIsVectorSaved] = useState(false);
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);

  const [validationError, setValidationError] = useState("");
  const [savingError, setSavingError] = useState("");
  const [failedAt, setFailedAt] = useState(null);
  const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);

  const {
    data: listData,
    loading: listLoading,
    error: listError,
    refetch: refetchList,
  } = useQuery(ListVectorConfigurations, {
    variables: {lang: selectedLanguage},
    fetchPolicy: "network-only",
  });

  const [validateVectorConfigurationAPI] = useMutation(
    ValidateVectorConfigMutation
  );
  const [createVectorConfigurationAPI] = useMutation(InsertVectorConfiguration);
  const [editVectorConfigurationAPI] = useMutation(EditVectorConfiguration);

  const existingConfig = useMemo(() => {
    const out = listData?.listVectorConfig;
    if (Number(out?.statusCode) !== 200) return null;

    const rows = Array.isArray(out?.data) ? out.data : [];
    return rows.length > 0 ? rows[0] : null;
  }, [listData]);

  const isEditMode = !!existingConfig;

  const allSuccess = useMemo(
    () => checks.length > 0 && checks.every((c) => c.status === "success"),
    [checks]
  );

  useEffect(() => {
    if (listLoading) return;

    if (existingConfig) {
      setVectorType(existingConfig?.vectorType || "Milvus");
      setUrl(existingConfig?.url || "");
      setPort(
        existingConfig?.port !== undefined && existingConfig?.port !== null
          ? String(existingConfig.port)
          : ""
      );
      setUsername(existingConfig?.username || "");
      setPassword("");
      return;
    }

    setVectorType("Milvus");
    setUrl("");
    setPort("");
    setUsername("");
    setPassword("");
  }, [existingConfig, listLoading]);

  const config = useMemo(
    () => ({
      vectorConfigId: existingConfig?.vectorConfigId,
      vectorType,
      url: url.trim(),
      port,
      username: username.trim(),
      password,
    }),
    [existingConfig, vectorType, url, port, username, password]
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

    if (displayCheck) {
      setDisplayCheck(false);
      setValidationCompleted(false);
      setChecks(INITIAL_CHECKS);
    }
  };

  const handleValidate = async () => {
    if (isValidating || listLoading) return;

    setValidationError("");
    setSavingError("");
    setFailedAt(null);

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
          tr("settings.integrations.vectorStore.errors.validationFailed", {
            defaultValue: "Validation failed.",
          });
        setValidationError(msg);
        setFailedAt({
          stepLabel: tr("settings.integrations.vectorStore.validationApiLabel", {
            defaultValue: "Validation API",
          }),
          stepApiName: "validateVectorConfig",
          reason: msg,
        });
        setChecks((prev) =>
          prev.map((c) => ({ ...c, status: "failed", message: msg }))
        );
        setValidationCompleted(true);
        return;
      }

      const operations = normalizeVectorValidations(out);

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
          setFailedAt({
            stepLabel: tr(step.labelKey, { defaultValue: step.defaultLabel }),
            stepApiName: step.apiName,
            reason,
          });
          break;
        }
      }

      setValidationCompleted(true);
    } catch (e) {
      const msg = getErrorMessage(e);
      setValidationError(msg);
      setFailedAt({
        stepLabel: tr("settings.integrations.vectorStore.validationApiLabel", {
          defaultValue: "Validation API",
        }),
        stepApiName: "validateVectorConfig",
        reason: msg,
      });
      setChecks((prev) =>
        prev.map((c) => ({ ...c, status: "failed", message: msg }))
      );
      setValidationCompleted(true);
    } finally {
      setIsValidating(false);
    }
  };

  const handleSaveOrUpdate = async () => {
    if (isValidating || listLoading) return;
    setSavingError("");

    if (!allSuccess) return;

    setIsValidating(true);

    try {
      let res;
      let out;

      if (isEditMode) {
        if (!config.vectorConfigId) {
          setSavingError(
            tr("settings.integrations.vectorStore.errors.missingConfigId", {
              defaultValue: "Vector configuration ID is missing.",
            })
          );
          setIsValidating(false);
          return;
        }

        res = await editVectorConfigurationAPI({
          variables: {
            vectorConfigId: Number(config.vectorConfigId),
            username: config.username,
            password: config.password,
          },
        });

        out = res?.data?.editVectorConfig;
      } else {
        res = await createVectorConfigurationAPI({
          variables: {
            url: config.url,
            port: Number(config.port),
            username: config.username,
            password: config.password,
            vectorType: config.vectorType,
          },
        });

        out = res?.data?.addVectorConfig;
      }

      const ok = !!out?.success && !out?.errorCode;

      if (!ok) {
        setSavingError(
          out?.message ||
            (isEditMode
              ? tr("settings.integrations.vectorStore.errors.failedToUpdate", {
                  defaultValue: "Failed to update the vector configuration.",
                })
              : tr("settings.integrations.vectorStore.errors.failedToSave", {
                  defaultValue: "Failed to save the vector configuration.",
                }))
        );
        return;
      }

      setIsVectorSaved(true);
      await refetchList();

      if (typeof onSubmit === "function") {
        onSubmit({
          ...config,
          mode: isEditMode ? "edit" : "add",
        });
      }

      setSuccessDialogOpen(true);
    } catch (e) {
      setSavingError(getErrorMessage(e));
    } finally {
      setIsValidating(false);
    }
  };

  const handleBack = () => {
    if (isValidating) return;
    resetValidationUI();
    if (typeof onClose === "function") onClose();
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

  const pageTitle = isEditMode
    ? tr("settings.integrations.vectorStore.pageTitle.edit", {
        defaultValue: "Edit Vector Store",
      })
    : tr("settings.integrations.vectorStore.pageTitle.add", {
        defaultValue: "Add Vector Store",
      });
  const pageSubtitle = isEditMode
    ? tr("settings.integrations.vectorStore.pageSubtitle.edit", {
        defaultValue: "Existing vector store found. Only password can be changed.",
      })
    : tr("settings.integrations.vectorStore.pageSubtitle.add", {
        defaultValue: "Configure and manage vector store services used across workflows.",
      });
  const detailsSubtitle = isEditMode
    ? tr("settings.integrations.vectorStore.detailsSubtitle.edit", {
        defaultValue: "Existing details are shown below. Only password is editable.",
      })
    : tr("settings.integrations.vectorStore.detailsSubtitle.add", {
        defaultValue: "Provide the necessary details to connect to your vector store.",
      });
  const actionButtonText = isEditMode
    ? tr("common.update", { defaultValue: "Update" })
    : tr("common.save", { defaultValue: "Save" });
  const validateButtonText = isValidating
    ? tr("settings.integrations.vectorStore.buttons.validating", {
        defaultValue: "Validating...",
      })
    : isEditMode
    ? tr("settings.integrations.vectorStore.buttons.validateNewPassword", {
        defaultValue: "Validate New Password",
      })
    : tr("settings.integrations.vectorStore.buttons.validate", {
        defaultValue: "Validate",
      });

  return (
    <div className="settings-vector-model-detail-page">
      <section
        className="settings-vector-configuration-card"
        aria-label={pageTitle}
      >
        <div className="settings-vector-configuration-head">
          <div>
            <div className="settings-vector-configuration-title">
              {pageTitle}
            </div>
            <div className="settings-vector-configuration-subtitle">
              {pageSubtitle}
            </div>
          </div>
        </div>

        <div className="settings-vector-configuration-body">
          {listLoading ? (
            <div className="settings-vector-configuration-subtitle">
              {tr("settings.integrations.vectorStore.loadingExisting", {
                defaultValue: "Loading existing vector store...",
              })}
            </div>
          ) : null}

          {listError ? (
            <div className="settings-vector-configuration-error">
              {getErrorMessage(listError)}
            </div>
          ) : null}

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
        <div className="settings-vector-configuration-head">
          <div>
            <div className="settings-vector-configuration-title">
              {tr("settings.integrations.vectorStore.sectionTitles.configurationDetails", {
                defaultValue: "Configuration Details",
              })}
            </div>
            <div className="settings-vector-configuration-subtitle">
              {detailsSubtitle}
            </div>
          </div>
        </div>

        <div className="settings-vector-configuration-body">
          <div className="settings-vector-configuration-grid-2">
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
                disabled={isValidating || isEditMode}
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

          {!displayCheck && (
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

          {!!validationError && (
            <div className="settings-vector-configuration-error">
              {validationError}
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

          <div className="settings-vector-configuration-sequenceList">
            {checks.map((c, idx) => (
              <VectorStepNode
                key={c.key}
                index={idx + 1}
                label={tr(c.labelKey, { defaultValue: c.defaultLabel })}
                status={c.status}
                message={c.message}
              />
            ))}
          </div>

          {failedAt ? (
            <div className="settings-vector-failed-block">
              <div className="settings-vector-failed-title">
                {tr("common.failedAt", { defaultValue: "Failed at" })}:
              </div>
              <div>
                <span className="settings-vector-failed-step">
                  {failedAt.stepLabel}
                </span>{" "}
                <span className="settings-vector-failed-api">
                  ({failedAt.stepApiName})
                </span>
              </div>
              <div className="settings-vector-failed-reason">
                <span className="settings-vector-failed-title">
                  {tr("common.reason", { defaultValue: "Reason" })}:
                </span>{" "}
                {failedAt.reason}
              </div>
            </div>
          ) : null}

          {!!savingError && (
            <div className="settings-vector-configuration-error settings-vector-save-error">
              {savingError}
            </div>
          )}

          {validationCompleted && !isVectorSaved && (
            <div className="settings-vector-configuration-formActions">
              <button
                className="settings-vector-configuration-closeBtn"
                type="button"
                onClick={handleBack}
                disabled={isValidating}
              >
                {tr("common.back", { defaultValue: "Back" })}
              </button>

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
            </div>
          )}
        </section>
      )}

      <Dialog open={successDialogOpen} onOpenChange={handleSuccessDialogChange}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>
              {isEditMode
                ? tr("settings.integrations.vectorStore.successDialog.updated.title", {
                    defaultValue: "Vector Store Updated Successfully",
                  })
                : tr("settings.integrations.vectorStore.successDialog.added.title", {
                    defaultValue: "Vector Store Added Successfully",
                  })}
            </DialogTitle>
            <DialogDescription>
              {isEditMode
                ? tr("settings.integrations.vectorStore.successDialog.updated.description", {
                    defaultValue:
                      "Your vector store configuration has been updated successfully.",
                  })
                : tr("settings.integrations.vectorStore.successDialog.added.description", {
                    defaultValue:
                      "Your vector store configuration has been created successfully.",
                  })}
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function VectorStepNode({ label, index, status, message }) {
  const { t: tr } = useTranslation();
  let normalized = String(status || "idle").toLowerCase();

  if (normalized === "success") normalized = "completed";
  if (normalized === "pending") normalized = "in_progress";

  const pillText =
    normalized === "completed"
      ? tr("settings.integrations.vectorStore.checks.status.passed", {
          defaultValue: "Passed",
        })
      : normalized === "failed"
      ? tr("settings.integrations.vectorStore.checks.status.failed", {
          defaultValue: "Failed",
        })
      : normalized === "in_progress"
      ? tr("settings.integrations.vectorStore.checks.status.inProgress", {
          defaultValue: "In Progress",
        })
      : tr("settings.integrations.vectorStore.checks.status.idle", {
          defaultValue: "Idle",
        });

  return (
    <div
      className={`settings-vector-sequenceNode settings-vector-sequenceNode-${normalized}`}
    >
      <div className="settings-vector-sequenceBadge">{index}</div>
      <div className="settings-vector-sequenceContent">
        <div className="settings-vector-sequenceLabel">{label}</div>
        {normalized === "failed" && message ? (
          <div className="settings-vector-sequenceMessage">{message}</div>
        ) : null}
      </div>
      <div className="settings-vector-sequenceStatus">{pillText}</div>
    </div>
  );
}