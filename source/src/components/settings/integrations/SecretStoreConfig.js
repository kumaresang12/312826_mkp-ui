// import "../../../../../helpers/asset/css/settings.css";
import "@/styles/settings_css/objectstore.css";
import React,{ useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery } from "@apollo/client/react";
import { AWS_REGION_GROUPS } from "../../../helpers/common-modal";
import { FETCH_SECRET_STORE_CONFIGURATIONS } from "../../../helpers/GraphQL/Queries";
import { SaveSecretStoreConfiguration,SecretStoreValidation } from "../../../helpers/GraphQL/Mutations";

const STEP_MESSAGE_DEFS = {
  create_secret: {
    successKey:
      "settings.integrations.secretStore.validation.stepMessages.createSecret.success",
    defaultSuccess: "Connection validated and secret creation permission verified.",
    errorKey:
      "settings.integrations.secretStore.validation.stepMessages.createSecret.error",
    defaultError:
      "Unable to validate connection. Please verify your credentials and access permissions.",
  },
  get_secret: {
    successKey:
      "settings.integrations.secretStore.validation.stepMessages.getSecret.success",
    defaultSuccess: "Secret retrieval permission verified successfully.",
    errorKey:
      "settings.integrations.secretStore.validation.stepMessages.getSecret.error",
    defaultError: "Unable to retrieve secrets. Please verify your access permissions.",
  },
  update_secret: {
    successKey:
      "settings.integrations.secretStore.validation.stepMessages.updateSecret.success",
    defaultSuccess: "Secret update permission verified successfully.",
    errorKey:
      "settings.integrations.secretStore.validation.stepMessages.updateSecret.error",
    defaultError: "Unable to update secrets. Please verify your access permissions.",
  },
  delete_secret: {
    successKey:
      "settings.integrations.secretStore.validation.stepMessages.deleteSecret.success",
    defaultSuccess: "Secret deletion permission verified successfully.",
    errorKey:
      "settings.integrations.secretStore.validation.stepMessages.deleteSecret.error",
    defaultError: "Unable to delete secrets. Please verify your access permissions.",
  },
};

const createInitialSteps = () => [
  {
    stepName: "create_secret",
    labelKey: "settings.integrations.secretStore.validation.steps.createSecret.label",
    defaultLabel: "Validate Connection and Create Permission",
    status: "pending",
    message: ""
  },
  {
    stepName: "get_secret",
    labelKey: "settings.integrations.secretStore.validation.steps.getSecret.label",
    defaultLabel: "Verify Secret Retrieval Permission",
    status: "pending",
    message: ""
  },
  {
    stepName: "update_secret",
    labelKey: "settings.integrations.secretStore.validation.steps.updateSecret.label",
    defaultLabel: "Verify Secret Update Permission",
    status: "pending",
    message: ""
  },
  {
    stepName: "delete_secret",
    labelKey: "settings.integrations.secretStore.validation.steps.deleteSecret.label",
    defaultLabel: "Verify Secret Deletion Permission",
    status: "pending",
    message: ""
  }
];

const ConfigureNewSecretStore = ({ onClose}) => {
  const { t: tr } = useTranslation();

  const [formData, setFormData] = useState({
    secretProviderType: "",
    region: "",
    accessKey: "",
    secretKey: "",
    kmsEncryptionKey: "",
    namespace: ""
  });

  const [errors, setErrors] = useState({});
  const [validationItems, setValidationItems] = useState(createInitialSteps());
  const [isValidating, setIsValidating] = useState(false);
  const [isValidated, setIsValidated] = useState(false);

  const [hasExistingData,setHasExistingData]=useState(false)



  const [selectedId, setSelectedId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [secretStoreList, setSecretStoreList] = useState([]);
  const [loadError, setLoadError] = useState(null);

  const {
    data: secretStoreData,
    error: secretStoreDataError,
    loading: secretStoreDataLoading,
    networkStatus: secretStoreNetworkStatus,
    refetch: refetchSecretStoreConfigs,
  } = useQuery(FETCH_SECRET_STORE_CONFIGURATIONS, {
    notifyOnNetworkStatusChange: true,
    fetchPolicy: "cache-and-network",
  });

  useEffect(() => {
    if (secretStoreDataError) {
      setLoadError(
        secretStoreDataError?.message ||
          tr("settings.integrations.secretStore.errors.failedToLoadConfigs", {
            defaultValue: "Failed to load secret store configs.",
          })
      );
      setSecretStoreList([]);
      return;
    }

    const res = secretStoreData?.fetchSecretStoreConfiguration;
    if (!res) return;

    const statusCode = res?.statusCode;
    if (statusCode != null && Number(statusCode) !== 200) {
      setLoadError(
        tr("settings.integrations.secretStore.errors.failedToLoadConfigs", {
          defaultValue: "Failed to load secret store configs.",
        })
      );
      setSecretStoreList([]);
      return;
    }

    const mapped = res?.data;
    const list = Array.isArray(mapped) ? mapped : [];
    if (list.length>0){
    setFormData(prev => ({
      ...prev,
      secretProviderType: list[0].providerType || "",
      region: list[0].region || ""
      // isActive is not in formData, so don't set unless you add it
    }));
    setHasExistingData(true)
  }
    setLoadError(null);

    if (!selectedId && list.length) setSelectedId(list[0].id);
  }, [secretStoreData, secretStoreDataError, selectedId]);


  const [saveSecret, { loading: saveLoading }] =
    useMutation(SaveSecretStoreConfiguration);

  const [validateSecret] =
    useMutation(SecretStoreValidation);


  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
    setValidationItems(createInitialSteps());
    setIsValidated(false);
  };

  /* ----- Form Validation -----*/

  const validateForm = () => {

    const newErrors = {};

    if (!formData.secretProviderType) {
      newErrors.secretProviderType = tr(
        "settings.integrations.secretStore.fieldErrors.providerTypeRequired",
        { defaultValue: "Secret provider type is required" }
      );
    }

    if (!formData.region) {
      newErrors.region = tr("settings.integrations.secretStore.fieldErrors.regionRequired", {
        defaultValue: "Region is required",
      });
    }

    if (!formData.accessKey) {
      newErrors.accessKey = tr("settings.integrations.secretStore.fieldErrors.accessKeyRequired", {
        defaultValue: "Access key is required",
      });
    }

    if (!formData.secretKey) {
      newErrors.secretKey = tr("settings.integrations.secretStore.fieldErrors.secretKeyRequired", {
        defaultValue: "Secret key is required",
      });
    }

    if (!formData.kmsEncryptionKey) {
      newErrors.kmsEncryptionKey = tr(
        "settings.integrations.secretStore.fieldErrors.encryptionKeyRequired",
        { defaultValue: "Encryption key is required" }
      );
    }

    if (!formData.namespace) {
      newErrors.namespace = tr("settings.integrations.secretStore.fieldErrors.namespaceRequired", {
        defaultValue: "Namespace is required",
      });
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  /* ----- Run Step ----- */

  const runStep = async (stepName, secretName) => {

    setValidationItems((prev) =>
      prev.map((step) =>
        step.stepName === stepName
          ? {
              ...step,
              status: "in_progress",
              message: tr("settings.integrations.secretStore.buttons.validating", {
                defaultValue: "Validating…",
              }),
            }
          : step
      )
    );

    try {

      const { data } = await validateSecret({
        variables: {
          input: {
            accessKey: formData.accessKey,
            secretKey: formData.secretKey,
            region: formData.region,
            kmsKeyId: formData.kmsEncryptionKey,
            stepName,
            secretName
          }
        },
        fetchPolicy: "no-cache"
      });

      const report = data?.secretStoreDetailsValidation?.validationReport;
      const result = Array.isArray(report) ? report[0] : report;

      const success = result?.status === "passed";

      const def = STEP_MESSAGE_DEFS?.[stepName];
      const message = success
        ? tr(def?.successKey, { defaultValue: def?.defaultSuccess })
        : tr(def?.errorKey, { defaultValue: def?.defaultError });

      setValidationItems((prev) =>
        prev.map((step) =>
          step.stepName === stepName
            ? { ...step, status: success ? "pass" : "error", message }
            : step
        )
      );

      return {
        success,
        secretName: result?.secretName
      };

    } catch {

      const def = STEP_MESSAGE_DEFS?.[stepName];
      const message = tr(def?.errorKey, { defaultValue: def?.defaultError });

      setValidationItems((prev) =>
        prev.map((step) =>
          step.stepName === stepName
            ? { ...step, status: "error", message }
            : step
        )
      );

      return { success: false };
    }
  };

  /* ----- Validate Flow ----- */

  const handleValidate = async () => {

    if (!validateForm()) return;

    setIsValidating(true);
    setIsValidated(false);
    setValidationItems(createInitialSteps());

    const steps = [
      "create_secret",
      "get_secret",
      "update_secret",
      "delete_secret"
    ];

    let secret = null;
    let allPassed = true;

    for (let step of steps) {

      const { success, secretName } =
        await runStep(step, secret);

      if (step === "create_secret" && success) {
        secret = secretName;
      }

      if (!success) {
        allPassed = false;
        break;
      }
    }

    setIsValidated(allPassed);
    setIsValidating(false);
  } ;

  /* ----- Save secrets ----- */

  const handleSave = async () => {

    if (!isValidated) return;

    try {

      const { data } = await saveSecret({
        variables: {
          input: {
            region: formData.region,
            providerType: formData.secretProviderType,
            accessKey: formData.accessKey,
            secretKey: formData.secretKey,
            kmsKey: formData.kmsEncryptionKey,
            configMode:"create"
          }
        },
        refetchQueries: [
          { query: FETCH_SECRET_STORE_CONFIGURATIONS }
        ],
        awaitRefetchQueries: true
      });

      const response = data?.SaveSecretStoreDetails;

      if (response?.statusCode === 200) {
        alert(
          tr("settings.integrations.secretStore.alerts.saveSuccess", {
            defaultValue: "Secret store configuration saved successfully!",
          })
        );
        setIsValidating(false)
        setIsValidated(false)
        setValidationItems(createInitialSteps());
        setHasExistingData(true)
        onClose();
      }

    } catch (error) {
      alert(
        tr("settings.integrations.secretStore.alerts.saveError", {
          defaultValue: "Error saving secret store configuration: {{message}}",
          message: error.message,
        })
      );
    }
  };

  

  return (
    <div className="objectstorage-page">

      {hasExistingData? <Section
        title={tr("settings.integrations.secretStore.sectionTitles.secretStoreConfiguration", {
          defaultValue: "Secret Store Configuration",
        })}
        desc={
          hasExistingData
            ? tr("settings.integrations.secretStore.sectionDescriptions.configuredReadOnly", {
                defaultValue:
                  "Configured details are shown below, fields are read only",
              })
            : tr("settings.integrations.secretStore.sectionDescriptions.secretStoreConfiguration", {
                defaultValue:
                  "Configure and validate your secret management provider for secure application operations.",
              })
        }
      >
        <Field
          label={tr("settings.integrations.secretStore.labels.providerType", {
            defaultValue: "Secret Provider Type",
          })}
          error={errors.secretProviderType}
        >
          <Input
            value={formData.secretProviderType}
            disabled={hasExistingData}
          />
        </Field>
        <Field
          label={tr("settings.integrations.secretStore.labels.region", { defaultValue: "Region" })}
          error={errors.region}
        >
            <Input
              value={formData.region}
              disabled={hasExistingData}
            />
          </Field>

      </Section>:

      <>

      <Section
        title={tr("settings.integrations.secretStore.sectionTitles.secretStoreConfiguration", {
          defaultValue: "Secret Store Configuration",
        })}
        desc={tr("settings.integrations.secretStore.sectionDescriptions.secretStoreConfiguration", {
          defaultValue:
            "Configure and validate your secret management provider for secure application operations.",
        })}
      >
        <Field
          label={tr("settings.integrations.secretStore.labels.providerType", {
            defaultValue: "Secret Provider Type",
          })}
          error={errors.secretProviderType}
        >
          <ProviderSelect
            value={formData.secretProviderType}
            onChange={(e) => handleChange("secretProviderType", e.target.value)}
            disabled={hasExistingData}
            placeholder={tr("settings.integrations.secretStore.placeholders.selectProviderType", {
              defaultValue: "Select Provider Type",
            })}
          />
        </Field>
      </Section>

      <Section
        title={tr("settings.integrations.secretStore.sectionTitles.configurationDetails", {
          defaultValue: "Configuration Details",
        })}
        desc={tr("settings.integrations.secretStore.sectionDescriptions.configurationDetails", {
          defaultValue:
            "Provide secret management details to validate and enable secure secret store operations",
        })}
      >
        { !hasExistingData && <div className="objectstorage-grid-2">

          <Field
            label={tr("settings.integrations.secretStore.labels.accessKeyId", {
              defaultValue: "Access Key ID",
            })}
            error={errors.accessKey}
          >
            <Input
              type="password"
              value={formData.accessKey}
              onChange={(e) => handleChange("accessKey", e.target.value)}
              placeholder="••••••••"
              disabled={hasExistingData}
            />
          </Field> 

        <Field
          label={tr("settings.integrations.secretStore.labels.secretAccessKey", {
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


        </div>}

        <div className="objectstorage-grid-2">

          { !hasExistingData &&  <Field
            label={tr("settings.integrations.secretStore.labels.encryptionKey", {
              defaultValue: "Encryption Key",
            })}
            error={errors.kmsEncryptionKey}
          >
            <Input
              type="password"
              value={formData.kmsEncryptionKey}
              onChange={(e) =>
                handleChange("kmsEncryptionKey", e.target.value)
              }
              placeholder="••••••••"
            />
          </Field>
}

          <Field
            label={tr("settings.integrations.secretStore.labels.region", { defaultValue: "Region" })}
            error={errors.region}
          >
            <RegionSelect
              value={formData.region}
              onChange={(e) => handleChange("region", e.target.value)}
              disabled={hasExistingData}
            />
          </Field>

        </div>

         { !hasExistingData && <><Field
          label={tr("settings.integrations.secretStore.labels.namespace", {
            defaultValue: "Namespace",
          })}
          error={errors.namespace}
        >
          <Input
            value={formData.namespace}
            onChange={(e) => handleChange("namespace", e.target.value)}
            placeholder={tr("settings.integrations.secretStore.placeholders.namespace", {
              defaultValue: "Enter namespace or prefix",
            })}
          />
        </Field>

        <div className="settings-objectstore-configuration-field">
          <button
            className="settings-objectstore-configuration-saveBtn"
            onClick={handleValidate}
            disabled={isValidating}
          >
            {isValidating
              ? tr("settings.integrations.secretStore.buttons.validating", {
                  defaultValue: "Validating…",
                })
              : tr("settings.integrations.secretStore.buttons.validate", {
                  defaultValue: "Validate",
                })}
          </button>
        </div>
        </>}

      </Section>

      {(isValidating || validationItems.some(i => i.status !== "pending")) && (

        <Section
          title={tr("settings.integrations.secretStore.sectionTitles.validationResults", {
            defaultValue: "Validation Results",
          })}
          desc={tr("settings.integrations.secretStore.sectionDescriptions.validationResults", {
            defaultValue:
              "Review the validation results before saving secret store details",
          })}
        >
          <ValidationList items={validationItems} />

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

          </div>

        </Section>

      )}
      </>}

    </div>
  );
};

function RegionSelect({ value, onChange ,disabled}) {
  const { t: tr } = useTranslation();

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const wrapperRef = useRef(null);

  useEffect(() => {

    const handleClickOutside = (event) => {
      if (wrapperRef.current &&
        !wrapperRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () =>
      document.removeEventListener("mousedown", handleClickOutside);

  }, []);

  return (
    <div className="ss-region-wrapper" ref={wrapperRef}>

      <div
        className="objectstorage-control ss-region-display"
        onClick={() => setOpen(!open)}
      >
        {value ||
          tr("settings.integrations.secretStore.placeholders.selectAwsRegion", {
            defaultValue: "Select AWS Region",
          })}
        <span className="ss-region-arrow">▾</span>
      </div>

      {!disabled && open && (

        <div className="ss-region-dropdown">

          <input
            className="ss-region-search"
            placeholder={tr("settings.integrations.secretStore.placeholders.searchRegion", {
              defaultValue: "Search region...",
            })}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {AWS_REGION_GROUPS.map(({ group, regions }) => {

            const filtered = regions.filter((r) =>
              `${r.code} ${r.label}`
                .toLowerCase()
                .includes(search.toLowerCase())
            );

            if (!filtered.length) return null;

            return (
              <div key={group}>

                <div className="ss-region-group">{group}</div>

                {filtered.map((region) => (
                  <div
                    key={region.code}
                    className="ss-region-option"
                    onClick={() => {
                      onChange({ target: { value: region.code } });
                      setSearch("");
                      setOpen(false);
                    }}
                  >
                    {region.code} ({region.label})
                  </div>
                ))}

              </div>
            );
          })}

        </div>

      )}

    </div>
  );
}

/* ----- Reusable UI ----*/

const Section = ({ title, desc, children }) => (
  <div className="objectstorage-card">
    <div className="objectstorage-card-header">
      <div className="objectstorage-card-title">
        <span>{title}</span>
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

const ProviderSelect = ({ value, onChange, placeholder = "Select Provider Type" }) => (
  <select
    className="objectstorage-control"
    value={value}
    onChange={onChange}
  >
    <option value="" disabled>
      {placeholder}
    </option>
    <option value="AWS Secret Manager">
      AWS Secret Manager
    </option>
  </select>
);

function ValidationList({ items }) {
  const { t: tr } = useTranslation();

  return (
    <div className="objectstorage-validation-list">

      {items.map((item) => (

        <div
          key={item.stepName}
          className="objectstorage-validation-row"
        >
          <div className="objectstorage-validation-text">

            <div className="objectstorage-validation-label">
              {tr(item.labelKey, { defaultValue: item.defaultLabel })}
            </div>

            <div className="objectstorage-validation-note">
              {item.message}
            </div>

          </div>

          <span className={`objectstorage-pill ${item.status}`}>
            {item.status === "pending" &&
              tr("settings.integrations.secretStore.validation.status.pending", {
                defaultValue: "Pending",
              })}
            {item.status === "in_progress" &&
              tr("settings.integrations.secretStore.validation.status.inProgress", {
                defaultValue: "In Progress",
              })}
            {item.status === "pass" &&
              tr("settings.integrations.secretStore.validation.status.pass", {
                defaultValue: "Pass",
              })}
            {item.status === "error" &&
              tr("settings.integrations.secretStore.validation.status.error", {
                defaultValue: "Error",
              })}
          </span>
        </div>
      ))}
    </div>
  );
}

export default ConfigureNewSecretStore;