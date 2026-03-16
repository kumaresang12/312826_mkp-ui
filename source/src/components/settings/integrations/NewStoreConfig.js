import "@/styles/settings_css/objectstore.css";
import React,{ useState } from "react";
import { useMutation } from "@apollo/client/react";
import { SAVE_OBJECT_STORAGE,OBJECT_STORAGE_VALIDATION } from "../../../helpers/GraphQL/Mutations";


const createInitialSteps = () => [
  { stepName: "check_connection", label: "Check Connection", status: "pending", message: "check connection with bucket" },
  { stepName: "create_file", label: "Create File", status: "pending", message: "creating file in bucket" },
  { stepName: "read_file", label: "Read File", status: "pending", message: "reading file from bucket" },
  { stepName: "delete_file", label: "Delete File", status: "pending", message: "deleting file from bucket" },
];

const ConfigureNewObjectStore = (props) => {
    const {onClose, objectStoreList, onSubmit} = props;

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

    if (!formData.storageType) newErrors.storageType = "Storage type is required";
    if (!formData.bucketName) newErrors.bucketName = "Bucket name is required";
    if (!formData.region) newErrors.region = "Region is required";
    if (!formData.accessKey) newErrors.accessKey = "Access Key is required";
    if (!formData.secretKey) newErrors.secretKey = "Secret Key is required";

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
      alert("A store with the same bucket name and region already exists. Please edit the existing store or provide different details.");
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
      alert("Store details saved successfully!");
      setTimeout(() => {onSubmit();}, 1000);
    } else {
      alert(response?.data || "Failed to save store details.");
    }
  } catch (error) {
    alert("Error saving storage: " + error.message);
  }
};

  return (
    <div className="objectstorage-page">
      {/* Object Storage Type */}
      <Section
        title="Object Store Configuration"
        desc="Configure and validate your object store connection details"
      >
        <Field label="Store type" error={errors.storageType}>
          <Select
            value={formData.storageType}
            onChange={(e) => handleChange("storageType", e.target.value)}
          />
        </Field>
      </Section>

      {/* Storage Details */}
      <Section
        title="Configuration Details"
        desc="Provide the necessary details to connect to your object store"
      >
        <div className="objectstorage-grid-2">
          <Field label="Region" error={errors.region}>
            <Input
              value={formData.region}
              onChange={(e) => handleChange("region", e.target.value)}
              placeholder="us-east-1"
            />
          </Field>

          <Field label="Bucket" error={errors.bucketName}>
            <Input
              value={formData.bucketName}
              onChange={(e) => handleChange("bucketName", e.target.value)}
              placeholder="Enter Bucket Name"
            />
          </Field>
        </div>

        <div className="objectstorage-grid-2">
          <Field label="Access Key ID" error={errors.accessKey}>
            <Input
              type="password"
              value={formData.accessKey}
              onChange={(e) => handleChange("accessKey", e.target.value)}
              placeholder="••••••••"
            />
          </Field>

          <Field label="Secret Access Key" error={errors.secretKey}>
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
              {isValidating ? "Validating…" : "Validate"}
            </button>
          </div>
      </Section>

      {/* Validation Section */}
      {hasValidated && <><Section
        title="Validation Results"
        desc="Review the validation results before saving storage details"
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
    ? "Saving..."
    : "Save"}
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

const Select = ({ value, onChange }) => (
  <select
    className="objectstorage-control"
    value={value}
    onChange={onChange}
  >
    <option value="" disabled>
      Select storage type
    </option>
    <option value="s3">s3</option>
  </select>
);

function ValidationList({ items }) {
  return (
    <div className="objectstorage-validation-list">
      {items.map((item) => (
        <div
          className="objectstorage-validation-row"
          key={item.stepName}
        >
          <div className="objectstorage-validation-text">
            <div className="objectstorage-validation-label">
              {item.label}
            </div>
            <div className="objectstorage-validation-note">
              {item.message}
            </div>
          </div>
          <span className={`objectstorage-pill ${item.status}`}>
            {item.status === "pending" && "Pending"}
            {item.status === "in_progress" && "In Progress"}
            {item.status === "pass" && "Pass"}
            {item.status === "error" && "Error"}
          </span>
        </div>
      ))}
    </div>
  );
}