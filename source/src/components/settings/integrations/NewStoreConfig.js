import "@/styles/settings_css/objectstore.css";
import React,{ useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation } from "@apollo/client/react";
import { SAVE_OBJECT_STORAGE,OBJECT_STORAGE_VALIDATION } from "../../../helpers/GraphQL/Mutations";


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
    const {onClose, objectStoreList, onSubmit} = props;
    const { t: tr } = useTranslation();

    const [formData, setFormData] = useState({
        storageType: "",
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

  const [saveStorage, { loading: saveLoading }] = useMutation(SAVE_OBJECT_STORAGE);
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

    if (!formData.storageType) {
      newErrors.storageType = tr(
        "settings.integrations.objectStore.fieldErrors.storageTypeRequired",
        { defaultValue: "Storage type is required" }
      );
    }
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

    setValidationItems((prev) =>
      prev.map((step) =>
        step.stepName === stepName
          ? {
              ...step,
              status: success ? "pass" : "error",
              message: finalReport?.message || "",
            }
          : step
      )
    );

    return success;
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

    return false;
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

  for (let i = 0; i < steps.length; i++) {
    const success = await runStep(steps[i]);

    if (!success) {
      allPassed = false;
      break; // stop immediately if failed
    }
  }

  setIsValidated(allPassed);
  setIsValidating(false);
};
  /* Save Storage */

const handleSave = async () => {
  if (!isValidated) return;

  try {
    const isExisting = objectStoreList.some(store => store.bucketName === formData.bucketName && store.region === formData.region);
    if(isExisting) {
      alert(
        tr("settings.integrations.objectStore.alerts.storeAlreadyExists", {
          defaultValue:
            "A store with the same bucket name and region already exists. Please edit the existing store or provide different details.",
        })
      );
      return;
    }
    const { data } = await saveStorage({
      variables: {
        queryType: "insert",
        storageType: formData.storageType,
        bucketName: formData.bucketName,
        region: formData.region,
        accessKey: formData.accessKey,
        secretKey: formData.secretKey,
      },
    });

    const response =
      data?.ObjectStoreConfiguration?.objectStorageConfigOutput?.[0];

    if (Number(response?.statusCode) === 200) {
      alert(
        tr("settings.integrations.objectStore.alerts.saveSuccess", {
          defaultValue: "Store details saved successfully!",
        })
      );
      setTimeout(() => {onSubmit();}, 1000);
    } else {
      alert(
        response?.data ||
          tr("settings.integrations.objectStore.alerts.saveFailed", {
            defaultValue: "Failed to save store details.",
          })
      );
    }
  } catch (error) {
    alert(
      tr("settings.integrations.objectStore.alerts.saveError", {
        defaultValue: "Error saving storage: {{message}}",
        message: error.message,
      })
    );
  }
};

  return (
    <div className="objectstorage-page">
      {/* Object Storage Type */}
      <Section
        title={tr("settings.integrations.objectStore.sectionTitles.objectStoreConfiguration", {
          defaultValue: "Object Store Configuration",
        })}
        desc={tr("settings.integrations.objectStore.sectionDescriptions.objectStoreConfiguration", {
          defaultValue:
            "Configure and validate your object store connection details",
        })}
      >
        <Field
          label={tr("settings.integrations.objectStore.labels.storeType", {
            defaultValue: "Store type",
          })}
          error={errors.storageType}
        >
          <Select
            value={formData.storageType}
            onChange={(e) => handleChange("storageType", e.target.value)}
            placeholder={tr(
              "settings.integrations.objectStore.placeholders.selectStorageType",
              { defaultValue: "Select storage type" }
            )}
          />
        </Field>
      </Section>

      {/* Storage Details */}
      <Section
        title={tr("settings.integrations.objectStore.sectionTitles.configurationDetails", {
          defaultValue: "Configuration Details",
        })}
        desc={tr("settings.integrations.objectStore.sectionDescriptions.configurationDetails", {
          defaultValue:
            "Provide the necessary details to connect to your object store",
        })}
      >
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
              className="settings-objectstore-configuration-saveBtn"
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
      {hasValidated && <><Section
        title={tr("settings.integrations.objectStore.sectionTitles.validationResults", {
          defaultValue: "Validation Results",
        })}
        desc={tr("settings.integrations.objectStore.sectionDescriptions.validationResults", {
          defaultValue:
            "Review the validation results before saving storage details",
        })}
      >
        <ValidationList items={validationItems} />
      </Section>

      {/* Save Button */}
      <div className="objectstorage-actions">
    
        <button
  className="objectstorage-primary"
  onClick={handleSave}
  disabled={!isValidated || isValidating || saveLoading}
>
  {saveLoading
    ? tr("common.saving", { defaultValue: "Saving..." })
    : tr("common.save", { defaultValue: "Save" })}
</button>
      </div></>}
    </div>
  );
};

export default ConfigureNewObjectStore;

/* ---------- Reusable Components ---------- */

const Section = ({ title, desc, button, disabled, onButtonClick, children }) => (
  <div className="objectstorage-card">
    <div className="objectstorage-card-header">
      <div className="objectstorage-card-title">
        <span>{title}</span>
        {button && (
          <div style={{ marginLeft: "auto" }}>
            <button
              className="objectstorage-primary"
              onClick={onButtonClick}
              disabled={disabled}
            >
              {button}
            </button>
          </div>
        )}
      </div>
      {desc && <div className="objectstorage-card-desc">{desc}</div>}
    </div>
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

function ValidationList({ items }) {
  const { t: tr } = useTranslation();
  return (
    <div className="objectstorage-validation-list">
      {items.map((item) => (
        <div
          className="objectstorage-validation-row"
          key={item.stepName}
        >
          <div className="objectstorage-validation-text">
            <div className="objectstorage-validation-label">
              {tr(item.labelKey, { defaultValue: item.defaultLabel })}
            </div>
            <div className="objectstorage-validation-note">
              {item.message ||
                tr(item.messageKey, { defaultValue: item.defaultMessage })}
            </div>
          </div>
          <span className={`objectstorage-pill ${item.status}`}>
            {item.status === "pending" &&
              tr("settings.integrations.objectStore.validation.status.pending", {
                defaultValue: "Pending",
              })}
            {item.status === "in_progress" &&
              tr(
                "settings.integrations.objectStore.validation.status.inProgress",
                { defaultValue: "In Progress" }
              )}
            {item.status === "pass" &&
              tr("settings.integrations.objectStore.validation.status.pass", {
                defaultValue: "Pass",
              })}
            {item.status === "error" &&
              tr("settings.integrations.objectStore.validation.status.error", {
                defaultValue: "Error",
              })}
          </span>
        </div>
      ))}
    </div>
  );
}