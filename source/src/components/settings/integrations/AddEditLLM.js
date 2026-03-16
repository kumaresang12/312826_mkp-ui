// AddEditLLm.jsx
import React, { useEffect, useMemo, useState } from "react";
// import { useMutation } from "@apollo/client/react";
// import { useTranslation } from "react-i18next";
import "@/styles/settings_css/llmconfigurations.css";
// import { createLLMConfigMutation, updateLLMConfigMutation } from "@/helpers/GraphQL/Mutations";

const PROVIDER_OPTIONS = [{ value: "azure-openai", label: "Azure OpenAI" }];

function getDefaultAgentOrchestratorName() {
  const env = typeof window !== "undefined" && window._env_ ? window._env_ : {};
  return env.REACT_APP_AGENT_ORCHESTRATOR_NAME || "NEUMP";
}
export default function AddEditLLm({ onBack, onSaved, oldData, emptyData }) {
//   const { t } = useTranslation();

  const isUpdate = useMemo(() => {
    const existingId = oldData?.llmId ?? oldData?.llm_id;
    return Boolean(!emptyData && oldData && typeof oldData === "object" && existingId != null);
  }, [emptyData, oldData]);

  //  Dummy pre-filled values for UI demo
  const [provider, setProvider] = useState("azure-openai");
  const [endpoint, setEndpoint] = useState("https://your-azure-openai-endpoint.openai.azure.com/");
  const [model, setModel] = useState("gpt-4");
  const [token, setToken] = useState("dummy-api-key-123456");
  const [modelDescription, setModelDescription] = useState("Azure OpenAI GPT-4 model configuration");

  const [fieldError, setFieldError] = useState({});
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // 🔌 API hooks commented out
  // const [updateLLMConfigurationAPI] = useMutation(updateLLMConfigMutation);
  // const [createLLMConfigurationAPI] = useMutation(createLLMConfigMutation);

  useEffect(() => {
    if (oldData && typeof oldData === "object" && !emptyData) {
      setProvider(oldData?.provider ?? "azure-openai");
      setEndpoint(oldData?.endpoint ?? "https://your-azure-openai-endpoint.openai.azure.com/");
      setModel(oldData?.model ?? "gpt-4");
      setToken(oldData?.token ?? "dummy-api-key-123456");
      setModelDescription(oldData?.modelDescription ?? oldData?.model_description ?? "");
    }

    setFieldError({});
    setError("");
  }, [oldData, emptyData]);

  const validateFields = () => {
    const next = {};
    if (!provider) next.provider = "Provider is required";
    if (!String(endpoint || "").trim()) next.endpoint = "Endpoint is required";
    if (!String(model || "").trim()) next.model = "Model is required";
    if (!String(token || "").trim()) next.token = "Token is required";
    setFieldError(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async () => {
    setError("");
    if (!validateFields()) return;

    const config = {
      id: isUpdate ? `llm-${oldData?.llm_id ?? oldData?.llmId}` : `cfg-${Date.now()}`,
      agent_orchestrator_name: getDefaultAgentOrchestratorName().trim(),
      provider,
      model: model.trim(),
      model_description: modelDescription.trim(),
      endpoint: endpoint.trim(),
      token: token.trim(),
    };

    setIsSaving(true);

    try {
      // 🚫 REAL API CALL REMOVED
      // if (isUpdate) {
      //   await updateLLMConfigurationAPI({...});
      // } else {
      //   await createLLMConfigurationAPI({...});
      // }

      //  Dummy delay for realistic UI behavior
      await new Promise((resolve) => setTimeout(resolve, 800));

      console.log("Dummy LLM Config Saved:", config);

      onSaved?.(config);
      onBack?.();
    } catch (e) {
      setError("Failed to save configuration (dummy mode).");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="settings-llm-model-detail-page">
      <section className="settings-llm-configuration-card">
        <div className="settings-llm-configuration-body">
          {/* Provider */}
          <div className="settings-llm-configuration-field">
            <label className="settings-llm-configuration-label">
              Provider
            </label>
            <div className="settings-llm-configuration-selectWrap">
              <select
                className="settings-llm-configuration-select"
                value={provider}
                onChange={(e) => {
                  setProvider(e.target.value);
                  setFieldError((p) => ({ ...p, provider: "" }));
                }}
              >
                {PROVIDER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            {!!fieldError.provider && (
              <div style={{ color: "var(--mp-danger-text)", fontSize: 12 }}>
                {fieldError.provider}
              </div>
            )}
          </div>

          {/* Endpoint */}
          <div className="settings-llm-configuration-field">
            <label className="settings-llm-configuration-label">
              Endpoint
            </label>
            <input
              className="settings-llm-configuration-input"
              type="url"
              value={endpoint}
              onChange={(e) => {
                setEndpoint(e.target.value);
                setFieldError((p) => ({ ...p, endpoint: "" }));
              }}
            />
            {!!fieldError.endpoint && (
              <div style={{ color: "var(--mp-danger-text)", fontSize: 12 }}>
                {fieldError.endpoint}
              </div>
            )}
          </div>

          {/* Model */}
          <div className="settings-llm-configuration-field">
            <label className="settings-llm-configuration-label">
              Model
            </label>
            <input
              className="settings-llm-configuration-input"
              value={model}
              onChange={(e) => {
                setModel(e.target.value);
                setFieldError((p) => ({ ...p, model: "" }));
              }}
            />
            {!!fieldError.model && (
              <div style={{ color: "var(--mp-danger-text)", fontSize: 12 }}>
                {fieldError.model}
              </div>
            )}
          </div>

          {/* Token */}
          <div className="settings-llm-configuration-field">
            <label className="settings-llm-configuration-label">
              Token
            </label>
            <input
              className="settings-llm-configuration-input"
              type="password"
              value={token}
              onChange={(e) => {
                setToken(e.target.value);
                setFieldError((p) => ({ ...p, token: "" }));
              }}
            />
            {!!fieldError.token && (
              <div style={{ color: "var(--mp-danger-text)", fontSize: 12 }}>
                {fieldError.token}
              </div>
            )}
          </div>

          {/* Description */}
          <div className="settings-llm-configuration-field">
            <label className="settings-llm-configuration-label">
              Description
            </label>
            <textarea
              className="settings-llm-configuration-textarea"
              value={modelDescription}
              onChange={(e) => setModelDescription(e.target.value)}
              rows={4}
            />
          </div>

          {!!error && (
            <div className="settings-llm-configuration-error-message">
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
              Close
            </button>

            <button
              type="button"
              className="settings-llm-configuration-saveBtn"
              onClick={handleSave}
              disabled={isSaving}
            >
              {isSaving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}