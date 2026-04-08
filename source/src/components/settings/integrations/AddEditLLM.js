import React, { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import "@/styles/settings_css/llmconfigurations.css";
import {
  createLLMConfigMutation,
  updateLLMConfigMutation,
} from "../../../helpers/GraphQL/Mutations";
import { ListLLMConfigurations } from "../../../helpers/GraphQL/Queries";
// import { ListLLMConfigurations } from "../../../helpers/GraphQL/Queries";

const PROVIDER_OPTIONS = [{ value: "azure-openai", label: "Azure OpenAI" }];

function getDefaultAgentOrchestratorName() {
  const env = typeof window !== "undefined" && window._env_ ? window._env_ : {};
  return env.REACT_APP_AGENT_ORCHESTRATOR_NAME || "NEUMP";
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

export default function AddEditLLm({ onBack, onSaved }) {
  const { t: tr } = useTranslation();
  const [provider, setProvider] = useState("");
  const [endpoint, setEndpoint] = useState("");
  const [model, setModel] = useState("");
  const [token, setToken] = useState("");
  const [modelDescription, setModelDescription] = useState("");

  const [fieldError, setFieldError] = useState({});
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);

  const {
    data: listData,
    loading: listLoading,
    error: listError,
    refetch: refetchList,
  } = useQuery(ListLLMConfigurations, {
    variables: {lang: selectedLanguage},
    fetchPolicy: "network-only",
  });

  const [updateLLMConfigurationAPI] = useMutation(updateLLMConfigMutation);
  const [createLLMConfigurationAPI] = useMutation(createLLMConfigMutation);

  const existingConfig = useMemo(() => {
    const out = listData?.llmConfigs;
    if (Number(out?.statusCode) !== 200) return null;

    const rows = Array.isArray(out?.data) ? out.data : [];
    return rows.length > 0 ? rows[0] : null;
  }, [listData]);

  const isUpdate = !!existingConfig;

  useEffect(() => {
    if (listLoading) return;

    if (existingConfig) {
      setProvider(existingConfig?.provider || "");
      setEndpoint(existingConfig?.endpoint || "");
      setModel(existingConfig?.model || "");
      setToken("");
      setModelDescription(existingConfig?.modelDescription || "");
    } else {
      setProvider("");
      setEndpoint("");
      setModel("");
      setToken("");
      setModelDescription("");
    }

    setFieldError({});
    setError("");
  }, [existingConfig, listLoading]);

  const validateFields = () => {
    const next = {};

    if (!provider) {
      next.provider = tr("settings.integrations.llm.fieldErrors.providerRequired", {
        defaultValue: "Provider is required",
      });
    }
    if (!String(endpoint || "").trim()) {
      next.endpoint = tr("settings.integrations.llm.fieldErrors.endpointRequired", {
        defaultValue: "Endpoint is required",
      });
    }
    if (!String(model || "").trim()) {
      next.model = tr("settings.integrations.llm.fieldErrors.modelRequired", {
        defaultValue: "Model is required",
      });
    }
    if (!String(token || "").trim()) {
      next.token = tr("settings.integrations.llm.fieldErrors.tokenRequired", {
        defaultValue: "Token is required",
      });
    }

    setFieldError(next);
    return Object.keys(next).length === 0;
  };

  const clearTopError = () => {
    if (error) setError("");
  };

  const handleSave = async () => {
    setError("");

    if (!validateFields()) return;

    const config = {
      llmId: isUpdate ? existingConfig?.llmId : undefined,
      agentOrchestratorName: getDefaultAgentOrchestratorName().trim(),
      provider: provider.trim(),
      model: model.trim(),
      modelDescription: modelDescription.trim(),
      endpoint: endpoint.trim(),
      token: token.trim(),
    };

    setIsSaving(true);

    try {
      const input = {
        agentOrchestratorName: config.agentOrchestratorName,
        provider: config.provider,
        model: config.model,
        modelDescription: config.modelDescription || "",
        endpoint: config.endpoint,
        token: config.token,
      };

      if (isUpdate) {
        const llmIdToUpdate = Number(existingConfig?.llmId);

        if (!Number.isFinite(llmIdToUpdate)) {
          throw new Error(
            tr("settings.integrations.llm.errors.invalidLlmId", {
              defaultValue: "Invalid LLM ID",
            })
          );
        }

        const res = await updateLLMConfigurationAPI({
          variables: {
            llmId: llmIdToUpdate,
            input,
          },
        });

        const out = res?.data?.updateLlmConfig;
        const statusCode = out?.statusCode;

        if (statusCode == null || Number(statusCode) !== 200) {
          throw new Error(
            out?.statusMessage ||
              tr("settings.integrations.llm.errors.failedToUpdate", {
                defaultValue: "Failed to update LLM configuration",
              })
          );
        }
      } else {
        const res = await createLLMConfigurationAPI({
          variables: { input },
        });

        const out = res?.data?.createLlmConfig;
        const statusCode = out?.statusCode;

        if (statusCode == null || Number(statusCode) !== 200) {
          throw new Error(
            out?.statusMessage ||
              tr("settings.integrations.llm.errors.failedToCreate", {
                defaultValue: "Failed to create LLM configuration",
              })
          );
        }
      }

      await refetchList();
      setSuccessDialogOpen(true);
      onSaved?.(config);
      onBack?.();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setIsSaving(false);
    }
  };

  const pageTitle = isUpdate
    ? tr("settings.integrations.llm.pageTitle.edit", { defaultValue: "Edit LLM Configuration" })
    : tr("settings.integrations.llm.pageTitle.add", { defaultValue: "Configure LLM" });
  const pageSubtitle = isUpdate
    ? tr("settings.integrations.llm.pageSubtitle.edit", {
        defaultValue: "Existing LLM configuration found. Provider, endpoint, and model are read-only.",
      })
    : tr("settings.integrations.llm.pageSubtitle.add", {
        defaultValue: "Configure and manage LLM services used across workflows.",
      });

  return (
    <div className="settings-llm-model-detail-page">
      <section
        className="settings-llm-configuration-card"
        aria-label={tr("settings.integrations.llm.aria.configurationForm", {
          defaultValue: "LLM Configuration Form",
        })}
      >
        <div className="settings-llm-configuration-head">
          <div>
            <div className="settings-llm-configuration-title">
              {pageTitle}
            </div>
            <div className="settings-llm-configuration-subtitle">
              {pageSubtitle}
            </div>
          </div>
        </div>

        <div className="settings-llm-configuration-body">
          {listLoading ? (
            <div className="settings-llm-configuration-subtitle">
              {tr("settings.integrations.llm.loadingExisting", {
                defaultValue: "Loading existing LLM configuration...",
              })}
            </div>
          ) : null}

          {listError ? (
            <div className="settings-llm-configuration-error-message" role="alert">
              {getErrorMessage(listError)}
            </div>
          ) : null}

          <div className="settings-llm-configuration-grid-2">
            <div className="settings-llm-configuration-field">
              <label className="settings-llm-configuration-label" htmlFor="mdProvider">
                {tr("settings.integrations.llm.labels.provider", { defaultValue: "Provider" })}
              </label>

              <div className="settings-llm-configuration-selectWrap">
                <select
                  id="mdProvider"
                  className="settings-llm-configuration-select"
                  value={provider}
                  onChange={(e) => {
                    setProvider(e.target.value);
                    setFieldError((prev) => ({ ...prev, provider: "" }));
                    clearTopError();
                  }}
                  disabled={isSaving || isUpdate}
                >
                  <option value="" disabled>
                    {tr("settings.integrations.llm.placeholders.selectProvider", {
                      defaultValue: "Select provider",
                    })}
                  </option>

                  {PROVIDER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {!!fieldError.provider && (
                <div className="settings-llm-configuration-error-message">
                  {fieldError.provider}
                </div>
              )}
            </div>

            <div className="settings-llm-configuration-field">
              <label className="settings-llm-configuration-label" htmlFor="mdEndpointUrl">
                {tr("settings.integrations.llm.labels.endpointUrl", { defaultValue: "Endpoint URL" })}
              </label>

              <input
                id="mdEndpointUrl"
                className="settings-llm-configuration-input"
                type="url"
                value={endpoint}
                onChange={(e) => {
                  setEndpoint(e.target.value);
                  setFieldError((prev) => ({ ...prev, endpoint: "" }));
                  clearTopError();
                }}
                placeholder={tr("settings.integrations.llm.placeholders.endpointUrl", {
                  defaultValue: "Enter endpoint URL",
                })}
                autoComplete="off"
                disabled={isSaving || isUpdate}
              />

              {!!fieldError.endpoint && (
                <div className="settings-llm-configuration-error-message">
                  {fieldError.endpoint}
                </div>
              )}
            </div>
          </div>

          <div className="settings-llm-configuration-grid-2">
            <div className="settings-llm-configuration-field">
              <label className="settings-llm-configuration-label" htmlFor="mdModelName">
                {tr("settings.integrations.llm.labels.modelName", { defaultValue: "Model Name" })}
              </label>

              <input
                id="mdModelName"
                className="settings-llm-configuration-input"
                value={model}
                onChange={(e) => {
                  setModel(e.target.value);
                  setFieldError((prev) => ({ ...prev, model: "" }));
                  clearTopError();
                }}
                placeholder={tr("settings.integrations.llm.placeholders.modelName", {
                  defaultValue: "Enter model name",
                })}
                autoComplete="off"
                disabled={isSaving || isUpdate}
              />

              {!!fieldError.model && (
                <div className="settings-llm-configuration-error-message">
                  {fieldError.model}
                </div>
              )}
            </div>

            <div className="settings-llm-configuration-field">
              <label className="settings-llm-configuration-label" htmlFor="mdToken">
                {tr("settings.integrations.llm.labels.token", { defaultValue: "Token" })}
              </label>

              <input
                id="mdToken"
                className="settings-llm-configuration-input"
                value={token}
                onChange={(e) => {
                  setToken(e.target.value);
                  setFieldError((prev) => ({ ...prev, token: "" }));
                  clearTopError();
                }}
                placeholder={
                  isUpdate
                    ? tr("settings.integrations.llm.placeholders.newToken", {
                        defaultValue: "Enter new token",
                      })
                    : tr("settings.integrations.llm.placeholders.token", {
                        defaultValue: "Enter token",
                      })
                }
                type="password"
                autoComplete="off"
                disabled={isSaving}
              />

              {!!fieldError.token && (
                <div className="settings-llm-configuration-error-message">
                  {fieldError.token}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section
        className="settings-llm-configuration-card"
        aria-label={tr("settings.integrations.llm.aria.descriptionSection", {
          defaultValue: "LLM Description",
        })}
      >
        <div className="settings-llm-configuration-head">
          <div>
            <div className="settings-llm-configuration-title">
              {tr("common.description", { defaultValue: "Description" })}
            </div>
            <div className="settings-llm-configuration-subtitle">
              {tr("settings.integrations.llm.descriptionSubtitle", {
                defaultValue: "Add a short description for the configured model.",
              })}
            </div>
          </div>
        </div>

        <div className="settings-llm-configuration-body">
          <div className="settings-llm-configuration-field">
            <label className="settings-llm-configuration-label" htmlFor="mdDesc">
              {tr("common.description", { defaultValue: "Description" })}
            </label>

            <textarea
              id="mdDesc"
              className="settings-llm-configuration-textarea"
              value={modelDescription}
              onChange={(e) => {
                setModelDescription(e.target.value);
                clearTopError();
              }}
              placeholder={tr("settings.integrations.llm.placeholders.modelDescription", {
                defaultValue: "Enter model description",
              })}
              rows={4}
              disabled={isSaving}
            />
          </div>

          {!!error && (
            <div className="settings-llm-configuration-error-message" role="alert">
              {error}
            </div>
          )}

          <div className="settings-llm-configuration-formActions">
            <button
              type="button"
              className="settings-llm-configuration-closeBtn"
              onClick={() => onBack?.()}
              disabled={isSaving}
            >
              {tr("common.close", { defaultValue: "Close" })}
            </button>

            <button
              type="button"
              className="settings-llm-configuration-saveBtn"
              onClick={handleSave}
              disabled={isSaving}
            >
              {isSaving
                ? tr("common.saving", { defaultValue: "Saving..." })
                : isUpdate
                ? tr("common.update", { defaultValue: "Update" })
                : tr("common.save", { defaultValue: "Save" })}
            </button>
          </div>
        </div>
      </section>

      <Dialog open={successDialogOpen} onOpenChange={setSuccessDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>
              {isUpdate
                ? tr("settings.integrations.llm.successDialog.updated.title", {
                    defaultValue: "LLM Updated Successfully",
                  })
                : tr("settings.integrations.llm.successDialog.added.title", {
                    defaultValue: "LLM Added Successfully",
                  })}
            </DialogTitle>
            <DialogDescription>
              {isUpdate
                ? tr("settings.integrations.llm.successDialog.updated.description", {
                    defaultValue: "Your LLM configuration has been updated successfully.",
                  })
                : tr("settings.integrations.llm.successDialog.added.description", {
                    defaultValue: "Your LLM configuration has been created successfully.",
                  })}
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  );
}