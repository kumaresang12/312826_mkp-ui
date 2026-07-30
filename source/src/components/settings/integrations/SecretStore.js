import React, { useEffect, useState } from "react";
import "@/styles/settings_css/llmconfigurations.css";
import "@/styles/settings_css/objectstore.css";
import { useLazyQuery, useMutation } from "@apollo/client/react";
import { useTranslation } from "react-i18next";
import IntegrationResultModal from "./IntegrationResultModal";
import { FETCH_SECRET_STORE_CONFIG } from "../../../helpers/GraphQL/Queries";
import { InsertDBConfiguration } from "../../../helpers/GraphQL/Mutations";

const CONFIG_TYPE = "SECRETSTORE";
const CONFIG_NAME = "AWS";

const EMPTY_FORM = { region: "", access_key: "", secret_key: "", kms_key: "" };

function isExpectedMissingSecretStoreConfig(res) {
  const statusCode = Number(res?.statusCode);
  const message = String(res?.statusMessage || "").trim().toLowerCase();
  if (message.includes("config not found") || message.includes("configuration not found")) {
    return true;
  }
  return statusCode === 404 || statusCode === 204;
}

const SecretStoreConfiguration = ({ onStatusChange }) => {
  const { t: tr } = useTranslation();

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [hasExistingData, setHasExistingData] = useState(false);
  const [popup, setPopup] = useState({ open: false, type: "success", message: "" });

  const [fetchConfig, { loading: fetchLoading }] = useLazyQuery(
    FETCH_SECRET_STORE_CONFIG,
    { fetchPolicy: "network-only" }
  );

  const [addConfig, { loading: saveLoading }] = useMutation(InsertDBConfiguration);

  /* ---------- Fetch on mount ---------- */
  useEffect(() => {
    fetchConfig({
      variables: { configType: CONFIG_TYPE, configName: CONFIG_NAME },
    }).then(({ data, error }) => {
      if (error) {
        setPopup({
          open: true,
          type: "error",
          message: "Request failed. Please try again.",
        });
        return;
      }

      const res = data?.fetchConfigSecretstoreByTypeAndName;
      if (!res) {
        setFormData(EMPTY_FORM);
        setHasExistingData(false);
        if (onStatusChange) onStatusChange(false);
        return;
      }

      if (Number(res.statusCode) !== 200) {
        if (isExpectedMissingSecretStoreConfig(res)) {
          setFormData(EMPTY_FORM);
          setHasExistingData(false);
          if (onStatusChange) onStatusChange(false);
          return;
        }
        setPopup({
          open: true,
          type: "error",
          message: res.statusMessage || "Operation failed.",
        });
        return;
      }

      const configData = res?.data?.configData;
      if (!configData || typeof configData !== "object") {
        setFormData(EMPTY_FORM);
        setHasExistingData(false);
        if (onStatusChange) onStatusChange(false);
        return;
      }
      if (configData && typeof configData === "object") {
        // Only populate non-secret Region from fetch. Secret fields
        // (access_key, secret_key, kms_key) are intentionally left empty and
        // never read from the API response or stored in state.
        setFormData({
          region: configData.region || "",
          access_key: "",
          secret_key: "",
          kms_key: "",
        });
        setHasExistingData(true);
        if (onStatusChange) onStatusChange(true);
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- Field change ---------- */
  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => ({ ...prev, [key]: "" }));
  };

  /* ---------- Validate ---------- */
  const validate = () => {
    const errs = {};
    if (!String(formData.region).trim()) errs.region = tr("settings.integrations.secretStore.fieldErrors.regionRequired", { defaultValue: "Region is required" });
    if (!String(formData.access_key).trim()) errs.access_key = tr("settings.integrations.secretStore.fieldErrors.accessKeyRequired", { defaultValue: "Access key is required" });
    if (!String(formData.secret_key).trim()) errs.secret_key = tr("settings.integrations.secretStore.fieldErrors.secretKeyRequired", { defaultValue: "Secret key is required" });
    if (!String(formData.kms_key).trim()) errs.kms_key = tr("settings.integrations.secretStore.fieldErrors.kmsKeyRequired", { defaultValue: "KMS key is required" });
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  /* ---------- Save ---------- */
  const handleSave = async () => {
    if (!validate()) return;

    try {
      const { data } = await addConfig({
        variables: {
          input: {
            configType: CONFIG_TYPE,
            configName: CONFIG_NAME,
            configData: {
              region: formData.region,
              access_key: formData.access_key,
              secret_key: formData.secret_key,
              kms_key: formData.kms_key,
            },
            isActive: true,
          },
        },
      });

      const res = data?.addAppConfig;
      if (Number(res?.statusCode) === 200) {
        setPopup({
          open: true,
          type: "success",
          message: "Secret Store data saved successfully.",
        });
        setHasExistingData(true);
        if (onStatusChange) onStatusChange(true);
      } else {
        setPopup({
          open: true,
          type: "error",
          message: "Failed to save Secret Store data.",
        });
      }
    } catch (err) {
      setPopup({
        open: true,
        type: "error",
        message: "Failed to save Secret Store data.",
      });
    }
  };

  /* ---------- Cancel ---------- */
  const handleCancel = () => {
    if (hasExistingData) return;
    setFormData(EMPTY_FORM);
    setFieldErrors({});
  };

  /* ---------- Render ---------- */
  if (fetchLoading) {
    return (
      <div className="objectstorage-card" style={{ background: "white" }}>
        <div className="objectstorage-card-body">
          <div className="objectstorage-field-label">
            {tr("settings.integrations.objectStore.loadingConfig", { defaultValue: "Loading configuration..." })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="settings-llm-model-detail-page">
      <section
        className="settings-llm-configuration-card"
        aria-label={tr("settings.integrations.secretStore.aria.configurationForm", {
          defaultValue: "Secret Store Configuration Form",
        })}
      >
        <div className="settings-llm-configuration-body">

          <div className="settings-llm-configuration-grid-2">
            <div className="settings-llm-configuration-field">
              <label className="settings-llm-configuration-label" htmlFor="ss-region">
                {tr("settings.integrations.secretStore.labels.region", { defaultValue: "Region" })}
              </label>
              <input
                id="ss-region"
                className="settings-llm-configuration-input"
                type="text"
                value={formData.region}
                onChange={(e) => handleChange("region", e.target.value)}
                placeholder={tr("settings.integrations.secretStore.placeholders.region", { defaultValue: "Enter region" })}
                autoComplete="off"
              />
              {fieldErrors.region && (
                <div className="settings-llm-configuration-error-message">{fieldErrors.region}</div>
              )}
            </div>

            <div className="settings-llm-configuration-field">
              <label className="settings-llm-configuration-label" htmlFor="ss-access-key">
                {tr("settings.integrations.secretStore.labels.accessKeyId", { defaultValue: "Access Key" })}
              </label>
              <input
                id="ss-access-key"
                className="settings-llm-configuration-input"
                type="password"
                value={formData.access_key}
                onChange={(e) => handleChange("access_key", e.target.value)}
                placeholder="••••••••"
                autoComplete="off"
              />
              {fieldErrors.access_key && (
                <div className="settings-llm-configuration-error-message">{fieldErrors.access_key}</div>
              )}
            </div>
          </div>

          <div className="settings-llm-configuration-grid-2">
            <div className="settings-llm-configuration-field">
              <label className="settings-llm-configuration-label" htmlFor="ss-secret-key">
                {tr("settings.integrations.secretStore.labels.secretAccessKey", { defaultValue: "Secret Key" })}
              </label>
              <input
                id="ss-secret-key"
                className="settings-llm-configuration-input"
                type="password"
                value={formData.secret_key}
                onChange={(e) => handleChange("secret_key", e.target.value)}
                placeholder="••••••••"
                autoComplete="off"
              />
              {fieldErrors.secret_key && (
                <div className="settings-llm-configuration-error-message">{fieldErrors.secret_key}</div>
              )}
            </div>

            <div className="settings-llm-configuration-field">
              <label className="settings-llm-configuration-label" htmlFor="ss-kms-key">
                {tr("settings.integrations.secretStore.labels.encryptionKey", { defaultValue: "KMS Key" })}
              </label>
              <input
                id="ss-kms-key"
                className="settings-llm-configuration-input"
                type="password"
                value={formData.kms_key}
                onChange={(e) => handleChange("kms_key", e.target.value)}
                placeholder="••••••••"
                autoComplete="off"
              />
              {fieldErrors.kms_key && (
                <div className="settings-llm-configuration-error-message">{fieldErrors.kms_key}</div>
              )}
            </div>
          </div>

          <div className="settings-llm-configuration-formActions">
            <button
              type="button"
              className="settings-llm-configuration-closeBtn"
              onClick={handleCancel}
              disabled={hasExistingData}
            >
              {tr("common.cancel", { defaultValue: "Cancel" })}
            </button>
            <button
              type="button"
              className="settings-llm-configuration-saveBtn"
              onClick={handleSave}
              disabled={saveLoading}
            >
              {saveLoading
                ? tr("common.saving", { defaultValue: "Saving..." })
                : tr("common.save", { defaultValue: "Save" })}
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
};

export default SecretStoreConfiguration;