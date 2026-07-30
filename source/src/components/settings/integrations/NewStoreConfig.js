import "@/styles/settings_css/objectstore.css";
import React,{ useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation } from "@apollo/client/react";
import { InsertDBConfiguration, OBJECT_STORAGE_VALIDATION } from "../../../helpers/GraphQL/Mutations";
import IntegrationResultModal from "./IntegrationResultModal";
import ValidationProgress from "./ValidationProgress";


const createInitialSteps = () => [
  {
    stepName: "check_connection",
    labelKey: "settings.integrations.objectStore.validation.steps.checkConnection.label",
    defaultLabel: "Check Connection",
    status: "pending",
    messageKey: "settings.integrations.objectStore.validation.steps.checkConnection.message",
    defaultMessage: "check connection with bucket",
    message: "",
  },
  {
    stepName: "create_file",
    labelKey: "settings.integrations.objectStore.validation.steps.createFile.label",
    defaultLabel: "Create File",
    status: "pending",
    messageKey: "settings.integrations.objectStore.validation.steps.createFile.message",
    defaultMessage: "creating file in bucket",
    message: "",
  },
  {
    stepName: "read_file",
    labelKey: "settings.integrations.objectStore.validation.steps.readFile.label",
    defaultLabel: "Read File",
    status: "pending",
    messageKey: "settings.integrations.objectStore.validation.steps.readFile.message",
    defaultMessage: "reading file from bucket",
    message: "",
  },
  {
    stepName: "delete_file",
    labelKey: "settings.integrations.objectStore.validation.steps.deleteFile.label",
    defaultLabel: "Delete File",
    status: "pending",
    messageKey: "settings.integrations.objectStore.validation.steps.deleteFile.message",
    defaultMessage: "deleting file from bucket",
    message: "",
  },
];

const ConfigureNewObjectStore = (props) => {
    const {onClose, objectStoreList, onSubmit, objectStoreType} = props;
    const { t: tr } = useTranslation();

    const [formData, setFormData] = useState({
        storageType: "s3",
        bucketName: "",
        region: "",
        accessKey: "",
        secretKey: "",
    });


  const [errors, setErrors] = useState({});
  const [validationItems, setValidationItems] = useState(createInitialSteps());
  const [isValidating, setIsValidating] = useState(false);
  const [isValidated, setIsValidated] = useState(false);
  const [hasValidated, setHasValidated] = useState(false);
  const [popup, setPopup] = useState({ open: false, type: "success", message: "" });

  const [saveStorage, { loading: saveLoading }] = useMutation(InsertDBConfiguration);
  const [validateStorage, { loading: finalValidationLoading }] =  useMutation(OBJECT_STORAGE_VALIDATION);

  /* Handle Field Change */

  const handleChange = (key, value) => {

    setFormData((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: "" }));

   
    // Reset validation state when editing
    setIsValidated(false);
    setValidationItems(createInitialSteps());
  };

  /* Validate Form */

  const validateForm = () => {
    const newErrors = {};

    if (!formData.bucketName) {
      newErrors.bucketName = tr(
        "settings.integrations.objectStore.fieldErrors.bucketNameRequired",
        { defaultValue: "Bucket name is required" }
      );
    }
    if (!formData.region) {
      newErrors.region = tr(
        "settings.integrations.objectStore.fieldErrors.regionRequired",
        { defaultValue: "Region is required" }
      );
    }
    if (!formData.accessKey) {
      newErrors.accessKey = tr(
        "settings.integrations.objectStore.fieldErrors.accessKeyRequired",
        { defaultValue: "Access Key is required" }
      );
    }
    if (!formData.secretKey) {
      newErrors.secretKey = tr(
        "settings.integrations.objectStore.fieldErrors.secretKeyRequired",
        { defaultValue: "Secret Key is required" }
      );
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /* Run Single Validation Step */
const runStep = async (stepName) => {
  // mark step in progress
  setValidationItems((prev) =>
    prev.map((step) =>
      step.stepName === stepName
        ? { ...step, status: "in_progress" }
        : step
    )
  );

  try {
    const { data } = await validateStorage({
      variables: {
        input: {
          storageType: formData.storageType,
          bucketName: formData.bucketName,
          region: formData.region,
          accessKey: formData.accessKey,
          secretKey: formData.secretKey,
          stepName,
        },
      },
      fetchPolicy: "no-cache",
    });


    const report =
      data?.objectStorageValidation?.validationReport;

    const finalReport = Array.isArray(report) ? report[0] : report;

    const success = finalReport?.status === '200' || finalReport?.status === '204';
    const message = finalReport?.message || "";

    setValidationItems((prev) =>
      prev.map((step) =>
        step.stepName === stepName
          ? {
              ...step,
              status: success ? "pass" : "error",
              message,
            }
          : step
      )
    );

    return { success, message };
  } catch (error) {
    setValidationItems((prev) =>
      prev.map((step) =>
        step.stepName === stepName
          ? {
              ...step,
              status: "error",
              message: error.message,
            }
          : step
      )
    );

    return { success: false, message: error.message };
  }
};
  /* Handle Validation */


const handleValidate = async () => {
  if (!validateForm()) return;

  setIsValidating(true);
  setIsValidated(false);
  setHasValidated(true);
  setValidationItems(createInitialSteps());

  const steps = [
    "check_connection",
    "create_file",
    "read_file",
    "delete_file",
  ];

  let allPassed = true;
  let failureMessage = "";

  for (let i = 0; i < steps.length; i++) {
    const { success, message } = await runStep(steps[i]);

    if (!success) {
      allPassed = false;
      failureMessage = message;
      break; // stop immediately if failed
    }
  }

  setIsValidated(allPassed);
  setIsValidating(false);

  if (!allPassed) {
    setPopup({
      open: true,
      type: "error",
      message:
        failureMessage ||
        tr("settings.integrations.objectStore.validation.failed", {
          defaultValue: "Validation failed.",
        }),
    });
  }
};
  /* Save Storage */

const handleSave = async () => {
  if (!isValidated) return;

  try {
    const { data } = await saveStorage({
      variables: {
        input: {
          configType: "OBJECTSTORE",
          configName: objectStoreType || formData.storageType.toUpperCase(),
          configData: {
            storage_type: formData.storageType,
            bucket_name: formData.bucketName,
            region: formData.region,
          },
          secretData: {
            access_key: formData.accessKey,
            secret_key: formData.secretKey,
          },
          isActive: true,
        },
      },
    });

    const response = data?.addAppConfig;

    if (Number(response?.statusCode) === 200) {
      setPopup({ open: true, type: "success", message: "Object Store data saved successfully." });
      setTimeout(() => { onSubmit(); }, 1000);
    } else {
      setPopup({ open: true, type: "error", message: "Failed to save Object Store data." });
    }
  } catch (error) {
    setPopup({ open: true, type: "error", message: "Failed to save Object Store data." }); // network
  }
};

  return (
    <>
      {/* Storage Details */}
      <Section>
        <div className="objectstorage-grid-2">
          <Field
            label={tr("settings.integrations.objectStore.labels.region", {
              defaultValue: "Region",
            })}
            error={errors.region}
          >
            <Input
              value={formData.region}
              onChange={(e) => handleChange("region", e.target.value)}
              placeholder="us-east-1"
            />
          </Field>

          <Field
            label={tr("settings.integrations.objectStore.labels.bucket", {
              defaultValue: "Bucket",
            })}
            error={errors.bucketName}
          >
            <Input
              value={formData.bucketName}
              onChange={(e) => handleChange("bucketName", e.target.value)}
              placeholder={tr(
                "settings.integrations.objectStore.placeholders.bucketName",
                { defaultValue: "Enter Bucket Name" }
              )}
            />
          </Field>
        </div>

        <div className="objectstorage-grid-2">
          <Field
            label={tr("settings.integrations.objectStore.labels.accessKeyId", {
              defaultValue: "Access Key ID",
            })}
            error={errors.accessKey}
          >
            <Input
              type="password"
              value={formData.accessKey}
              onChange={(e) => handleChange("accessKey", e.target.value)}
              placeholder="••••••••"
            />
          </Field>

          <Field
            label={tr("settings.integrations.objectStore.labels.secretAccessKey", {
              defaultValue: "Secret Access Key",
            })}
            error={errors.secretKey}
          >
            <Input
              type="password"
              value={formData.secretKey}
              onChange={(e) => handleChange("secretKey", e.target.value)}
              placeholder="••••••••"
            />
          </Field>
        </div>
        <div className="settings-objectstore-configuration-field">
            <button
              className="settings-objectstore-configuration-saveBtn settings-objectstore-configuration-validateBtn"
              type="button"
              onClick={handleValidate}
              disabled={ isValidating}
            >
              {isValidating
                ? tr("settings.integrations.objectStore.buttons.validating", {
                    defaultValue: "Validating…",
                  })
                : tr("settings.integrations.objectStore.buttons.validate", {
                    defaultValue: "Validate",
                  })}
            </button>
          </div>
      </Section>

      {/* Validation Section */}
      {hasValidated && <><Section>
        <ValidationProgress
          items={validationItems.map((item) => ({
            key: item.stepName,
            label: tr(item.labelKey, { defaultValue: item.defaultLabel }),
            status: item.status,
            message: item.message,
          }))}
        />
      </Section>

      {/* Save Button */}
      <div className="objectstorage-actions">
    
        <button
  className="objectstorage-secondary"
  type="button"
  onClick={() => { setFormData({ storageType: formData.storageType, bucketName: "", region: "", accessKey: "", secretKey: "" }); setErrors({}); }}
>
  {tr("common.cancel", { defaultValue: "Cancel" })}
</button>

        {isValidated && (
        <button
  className="settings-objectstore-configuration-saveBtn"
  onClick={handleSave}
  disabled={!isValidated || isValidating || saveLoading}
>
  {saveLoading
    ? tr("common.saving", { defaultValue: "Saving..." })
    : tr("common.save", { defaultValue: "Save" })}
</button>
        )}
      </div></>}

      <IntegrationResultModal
        open={popup.open}
        type={popup.type}
        message={popup.message}
        onClose={() => setPopup((p) => ({ ...p, open: false }))}
      />
    </>
  );
};

export default ConfigureNewObjectStore;

/* ---------- Reusable Components ---------- */

const Section = ({ button, disabled, onButtonClick, children }) => (
  <div className="objectstorage-card">
    <div className="objectstorage-card-body">{children}</div>
  </div>
);

function Field({ label, children, error }) {
  return (
    <div className="objectstorage-field">
      <span className="objectstorage-field-label">{label}</span>
      {children}
      {error && <div className="objectstorage-error">{error}</div>}
    </div>
  );
}

function Input({ type = "text", value, onChange, placeholder }) {
  return (
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className="objectstorage-control"
    />
  );
}

const Select = ({ value, onChange, placeholder = "Select storage type" }) => (
  <select
    className="objectstorage-control"
    value={value}
    onChange={onChange}
  >
    <option value="" disabled>
      {placeholder}
    </option>
    <option value="s3">s3</option>
  </select>
);
