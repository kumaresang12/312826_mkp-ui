import React, { useEffect, useState } from "react";
import { useLazyQuery, useMutation } from "@apollo/client/react";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import IntegrationResultModal from "./IntegrationResultModal";
import "@/styles/settings_css/llmconfigurations.css";
import "@/styles/settings_css/objectstore.css";
import {
  InsertDBConfiguration,
  UpdateAppConfig,
} from "../../../helpers/GraphQL/Mutations";
import { FETCH_CONFIG_BY_TYPE_AND_NAME } from "../../../helpers/GraphQL/Queries";

const PROVIDER_OPTIONS = [
  { value: "lite-llm", label: "Lite LLM" },
  { value: "azure-openai", label: "Azure OpenAI" },
];

const DISABLED_PROVIDER_VALUES = new Set(["azure-openai"]);

const EMBEDDING_PROVIDER_CONFIG_NAME_MAP = {
  "azure-openai": "AZUREOPENAI_EMBEDDING",
  "lite-llm": "LITELLM_EMBEDDING"
};

function getEmbeddingConfigName(providerValue) {
  if (!providerValue) return null;
  return EMBEDDING_PROVIDER_CONFIG_NAME_MAP[providerValue] ?? null;
}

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

export default function AddEditEmbedding({ onBack, onSaved }) {
  const { t: tr } = useTranslation();
  const [provider, setProvider] = useState(PROVIDER_OPTIONS[0].value);
  const [endpoint, setEndpoint] = useState("");
  const [model, setModel] = useState("");
  const [token, setToken] = useState("");
  const [modelDescription, setModelDescription] = useState("");
  const [version, setVersion] = useState("");
  const [existingConfig, setExistingConfig] = useState(null);

  const [fieldError, setFieldError] = useState({});
  const [popup, setPopup] = useState({ open: false, type: "success", message: "" });
  const [isSaving, setIsSaving] = useState(false);
  const [dimension, setDimension] = useState("");
  const [fetchEmbeddingConfig, { loading: listLoading }] = useLazyQuery(
    FETCH_CONFIG_BY_TYPE_AND_NAME,
    { fetchPolicy: "network-only" }
  );

  const [createConfigAPI] = useMutation(InsertDBConfiguration);
  const [updateConfigAPI] = useMutation(UpdateAppConfig);

  const isUpdate = !!existingConfig;

  useEffect(() => {
    if (!provider) return;

    setEndpoint("");
    setModel("");
    setToken("");
    setModelDescription("");
    setDimension("");
    setVersion("");
    setExistingConfig(null);
    setFieldError({});

    const configName = getEmbeddingConfigName(provider);
    if (!configName) return;

    fetchEmbeddingConfig({
      variables: { configType: "EMBEDDING", configName },
    }).then(({ data, error: fetchErr }) => {
      if (fetchErr) return;

      const res = data?.fetchConfigByTypeAndName;
      if (!res || Number(res.statusCode) !== 200 || !res.data) return;

      const row = res.data;
      const configData = parseData(row.configData);

      setEndpoint(configData.endpoint || "");
      setModel(configData.model || "");
      setModelDescription(configData.model_description || "");
      setVersion(configData.version || "");
      setToken("");
      setDimension(configData.embedding_dimension || "");
      setExistingConfig(row);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provider]);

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

    if (!String(dimension || "").trim()) {
      next.dimension = tr("settings.integrations.embedding.fieldErrors.dimensionRequired", {
        defaultValue: "Dimension is required",
      });
    }

    setFieldError(next);
    return Object.keys(next).length === 0;
  };

  const clearTopError = () => { };

  const handleSave = async () => {
    if (isSaving) return;

    if (!validateFields()) return;

    const embeddingConfigName = getEmbeddingConfigName(provider);
    if (!embeddingConfigName) {
      setFieldError((prev) => ({
        ...prev,
        provider: tr("settings.integrations.llm.fieldErrors.unsupportedProvider", {
          defaultValue: "Unsupported provider",
        }),
      }));
      return;
    }

    setIsSaving(true);

    try {
      const payload = {
        configType: "EMBEDDING",
        configName: embeddingConfigName,
        configData: {
          provider: provider.trim(),
          model: model.trim(),
          model_description: modelDescription.trim(),
          embedding_dimension: dimension.trim() ? Number(dimension.trim()) : null,
          // version: version.trim(),
          endpoint: endpoint.trim(),
        },
        secretData: {
          token: token.trim(),
        },
        isActive: true,
      };

      if (isUpdate) {
        const configId = Number(existingConfig?.id);

        if (!Number.isFinite(configId) || configId <= 0) {
          throw new Error(
            tr("settings.integrations.embedding.errors.invalidEmbeddingId", {
              defaultValue: "Invalid configuration ID",
            })
          );
        }

        const res = await updateConfigAPI({
          variables: { configId, input: payload },
        });

        const out = res?.data?.updateAppConfig;
        if (!out || Number(out.statusCode) !== 200) {
          throw new Error(
            out?.statusMessage ||
            tr("settings.integrations.embedding.errors.failedToUpdate", {
              defaultValue: "Failed to update Embedding configuration",
            })
          );
        }
      } else {
        const res = await createConfigAPI({
          variables: { input: payload },
        });

        const out = res?.data?.addAppConfig;
        if (!out || Number(out.statusCode) !== 200) {
          throw new Error(
            out?.statusMessage ||
            tr("settings.integrations.embedding.errors.failedToCreate", {
              defaultValue: "Failed to create Embedding configuration",
            })
          );
        }
      }

      const refetchRes = await fetchEmbeddingConfig({
        variables: { configType: "EMBEDDING", configName: embeddingConfigName },
      });
      const refetchData = refetchRes?.data?.fetchConfigByTypeAndName;
      if (refetchData && Number(refetchData.statusCode) === 200 && refetchData.data) {
        setExistingConfig(refetchData.data);
      }

      setPopup({ open: true, type: "success", message: "Embedding Store data saved successfully." });
      onSaved?.({ provider, model, endpoint, token, modelDescription });
      onBack?.();
    } catch (e) {
      setPopup({ open: true, type: "error", message: "Failed to save Embedding Store data." });
    } finally {
      setIsSaving(false);
    }
  };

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
    <div className="settings-llm-model-detail-page">
      <section
        className="settings-llm-configuration-card"
        aria-label={tr("settings.integrations.llm.aria.configurationForm", {
          defaultValue: "LLM Configuration Form",
        })}
      >
        <div className="settings-llm-configuration-body">

          <div className="settings-llm-configuration-grid-2">
            <div className="settings-llm-configuration-field">
              <label className="settings-llm-configuration-label" htmlFor="embeddProvider">
                {tr("settings.integrations.llm.labels.provider", { defaultValue: "Provider" })}
              </label>

              <div className="settings-llm-configuration-selectWrap">
                <select
                  id="embeddProvider"
                  className="settings-llm-configuration-select"
                  value={provider}
                  onChange={(e) => {
                    setProvider(e.target.value);
                    setFieldError((prev) => ({ ...prev, provider: "" }));
                    clearTopError();
                  }}
                  disabled={isSaving}
                >
                  <option value="" disabled>
                    {tr("settings.integrations.llm.placeholders.selectProvider", {
                      defaultValue: "Select provider",
                    })}
                  </option>

                  {PROVIDER_OPTIONS.map((opt) => (
                    <option
                      key={opt.value}
                      value={opt.value}
                      title={
                        DISABLED_PROVIDER_VALUES.has(opt.value)
                          ? tr("common.comingSoon", { defaultValue: "Coming soon" })
                          : undefined
                      }
                      disabled={DISABLED_PROVIDER_VALUES.has(opt.value)}
                    >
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
              <label className="settings-llm-configuration-label" htmlFor="mdDimension">
                {tr("settings.integrations.embedding.labels.dimension", { defaultValue: "Dimension" })}
              </label>

              <input
                id="mdDimension"
                className="settings-llm-configuration-input"
                value={dimension}
                onChange={(e) => {
                  setDimension(e.target.value);
                  clearTopError();
                }}
                placeholder={tr("settings.integrations.embedding.placeholders.dimension", {
                  defaultValue: "Enter dimension",
                })}
                autoComplete="off"
                disabled={isSaving || (isUpdate && !!dimension)}
              />

              {!!fieldError.dimension && (
                <div className="settings-llm-configuration-error-message">
                  {fieldError.dimension}
                </div>
              )}
            </div>

            {/* <div className="settings-llm-configuration-field">
              <label className="settings-llm-configuration-label" htmlFor="mdVersion">
                {tr("settings.integrations.llm.labels.version", { defaultValue: "Version" })}
              </label>

              <input
                id="mdVersion"
                className="settings-llm-configuration-input"
                value={version}
                onChange={(e) => {
                  setVersion(e.target.value);
                  clearTopError();
                }}
                placeholder={tr("settings.integrations.llm.placeholders.version", {
                  defaultValue: "Enter version",
                })}
                autoComplete="off"
                disabled={isSaving || isUpdate}
              />
            </div> */}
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

          <div className="settings-llm-configuration-formActions">
            <button
              type="button"
              className="settings-llm-configuration-closeBtn"
              onClick={() => { setEndpoint(""); setModel(""); setToken(""); setModelDescription(""); setVersion(""); setFieldError({}); onBack?.(); }}
              disabled={isSaving}
            >
              {tr("common.cancel", { defaultValue: "Cancel" })}
            </button>

            <button
              type="button"
              className="settings-llm-configuration-saveBtn"
              onClick={handleSave}
              disabled={isSaving}
            >
              {isSaving
                ? tr("common.saving", { defaultValue: "Saving..." })
                : endpoint ? tr("common.update", { defaultValue: "Update" }) : tr("common.save", { defaultValue: "Save" })}
            </button>
          </div>
        </div>
      </section>

      <IntegrationResultModal
        open={popup.open}
        type={popup.type}
        message={popup.message}
        onClose={() => setPopup((p) => ({ ...p, open: false }))}
      />
    </div>
  );
}