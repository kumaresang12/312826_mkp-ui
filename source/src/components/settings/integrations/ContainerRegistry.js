import React, { useState, useEffect, useMemo } from "react";
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from "@/components/ui/dialog";
import "@/styles/settings_css/containeregistry.css";
import { useMutation, useQuery } from "@apollo/client/react";
import {TestRegistryConnectivity,TestImagePull,testImagePush, SaveRegistryConfig} from "../../../helpers/GraphQL/Mutations";
import { FetchRegistryConfig } from "../../../helpers/GraphQL/Queries";

const CLOUD_CR_TYPE_OPTIONS = [
  { value: "azure", label: "ACR (Azure)" },
  { value: "aws", label: "ECR (AWS)" },
  { value: "gcr", label: "GCR (Gitlab)" },
];

const INITIAL_CHECKS = [
  {
    key: "test",
    apiName: "test_cr_connection",
    defaultLabel: "Test CR Connection",
    status: "idle",
    message: "",
  },
  {
    key: "push",
    apiName: "push_entry",
    defaultLabel: "Push Validation",
    status: "idle",
    message: "",
  },
  {
    key: "pull",
    apiName: "pull_entry",
    defaultLabel: "Pull Validation",
    status: "idle",
    message: "",
  },
];

function getGqlErrorMessage(err) {
  if (!err) return "Unknown error";

  const gql = err?.graphQLErrors
    ?.map((e) => e?.message)
    .filter(Boolean)
    .join(" | ");

  if (gql) return gql;
  if (err?.networkError?.message) return err.networkError.message;
  if (err?.message) return err.message;

  try {
    return JSON.stringify(err);
  } catch {
    return "Unknown error";
  }
}

const mapCrTypeValue = (raw) => {
  const v = String(raw || "").toLowerCase();
  if (v.includes("acr") || v.includes("azure")) return "azure";
  if (v.includes("ecr") || v.includes("aws")) return "aws";
  if (v.includes("gcr") || v.includes("gitlab")) return "gcr";
  return "azure";
};

// const getRegistryData = (response) => {
//   const output = response?.fetchRegistryConfig;
//   if (!output) return null;
//   if (Number(output.statusCode) !== 200) return null;
//   const rows = Array.isArray(output.data) ? output.data : [];
//   const validRow = rows.find(
//     (row) =>
//       row?.registryServer?.trim() &&
//       row?.username?.trim()
//   );
//   return validRow || null;
// };
const getRegistryData = (response) => {
  const output = response?.fetchRegistryConfig;
  if (!output) return null;
  if (Number(output.statusCode) !== 200) return null;

  const rows = Array.isArray(output.data) ? output.data : [];

  const filteredRows = rows.filter(
    (row) =>
      mapCrTypeValue(row?.registryType) === "azure" &&  
      row?.registryServer?.trim() &&
      row?.username?.trim()
  );

  const validRow = filteredRows.reduce((min, row) => {
    if (!min) return row;
    return row.id < min.id ? row : min;
  }, null);

  return validRow || null;
};



export default function ContainerRegistry() {
  const [cloudType, setCloudType] = useState(CLOUD_CR_TYPE_OPTIONS[0].value);
  const [url, setUrl] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [imageName, setImageName] = useState("");
  const [imageTag, setImageTag] = useState("");
  const [fieldError, setFieldError] = useState({});
  const [checks, setChecks] = useState(INITIAL_CHECKS);
  const [showChecks, setShowChecks] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const [savingError, setSavingError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [testRegistryConnectivity] = useMutation(TestRegistryConnectivity);
  const [testImagePushMutation] = useMutation(testImagePush);
  const [testImagePullMutation] = useMutation(TestImagePull);
  const [saveRegistryConfig] = useMutation(SaveRegistryConfig);

  const {
    data: listData,
    loading: listLoading,
    error: listError,
    refetch: refetchList,
  } = useQuery(FetchRegistryConfig, {
    fetchPolicy: "network-only",
  });

  const existingRegistry = useMemo(() => {
    return getRegistryData(listData);
  }, [listData]);

  const isEditMode = Boolean(existingRegistry?.id);

  useEffect(() => {
    if (listLoading) return;

    if (existingRegistry) {
      setCloudType(mapCrTypeValue(existingRegistry.registryType));
      setUrl(existingRegistry.registryServer || "");
      setUsername(existingRegistry.username || "");
      setPassword("");
      setImageName("");
      setImageTag("");
      return;
    }

    setCloudType(CLOUD_CR_TYPE_OPTIONS[0].value);
    setUrl("");
    setUsername("");
    setPassword("");
    setImageName("");
    setImageTag("");
  }, [existingRegistry, listLoading]);

  const pageTitle = isEditMode
    ? "Edit Container Registry"
    : "Add Container Registry";

  const pageSubtitle = isEditMode
    ? "Existing Registry configuration found. Add the necessary details to update the configuration."
    : "Configure and manage container registry services";

  const detailsSubtitle = isEditMode
    ? "Existing details are shown below. Add the necessary details to update the configuration."
    : "Provide the necessary details to connect to your container registry.";

  const validateFields = () => {
    const errors = {};
    if (!url.trim()) errors.url = "Registry URL is required.";
    if (!username.trim()) errors.username = "Username is required.";
    if(!password.trim()) errors.password = "Password is required.";
    if (!imageName.trim()) errors.imageName = "ImageName is required.";
    if (!imageTag.trim()) errors.imageTag = "ImageTag is required.";

    return errors;
  };

  const resetChecksToIdle = () => {
    setChecks(
      INITIAL_CHECKS.map((s) => ({
        ...s,
        status: "idle",
        message: "",
      }))
    );
  };

  const setStepResult = (stepKey, status, message = "") => {
    setChecks((prev) =>
      prev.map((s) =>
        s.key === stepKey ? { ...s, status, message } : s
      )
    );
  };

  const hideChecksOnEdit = () => {
    setShowChecks(false);
    resetChecksToIdle();
    if (savingError) 
      setSavingError("");
    if (successMessage) 
      setSuccessMessage("");
  };

  const allSuccess = useMemo(() => {
    return checks.length > 0 && checks.every((c) => c.status === "completed");
  }, [checks]);

  const runChecksSequence = async () => {
    setIsValidating(true);
    setChecks(INITIAL_CHECKS.map((s) => ({ ...s, status: "in_progress", message: "" })));

    try {
      const testRes = await testRegistryConnectivity({
        variables: {
          input: {
            registryServer: url,
            username,
            password,
            imageName,
            imageTag,
          },
        },
      });

      const testOutput = testRes?.data?.testRegistryConnectivity;
      const testStatusCode = testOutput?.statusCode;

      const testOk =
        String(testStatusCode).toLowerCase() === "200" ||
        String(testStatusCode).toLowerCase() === "success";

      if (!testOk) {
        setStepResult(
          "test",
          "failed",
          testOutput?.statusMessage || "Failed to connect to registry."
        );
        setStepResult("push", "failed", "Skipped due to previous failure.");
        setStepResult("pull", "failed", "Skipped due to previous failure.");
        return;
      }

      setStepResult("test", "completed");

      const pushRes = await testImagePushMutation({
        variables: {
          input: {
            registryServer: url,
            username,
            password,
            imageName,
            imageTag,
          },
        },
      });

      const pushOutput = pushRes?.data?.testImagePush;
      const pushStatusCode = pushOutput?.statusCode;

      const pushOk =
        String(pushStatusCode).toLowerCase() === "200" ||
        String(pushStatusCode).toLowerCase() === "success";

      if (!pushOk) {
        setStepResult(
          "push",
          "failed",
          pushOutput?.statusMessage || "Failed to push image to registry."
        );
        setStepResult("pull", "failed", "Skipped due to previous failure.");
        return;
      }

      setStepResult("push", "completed");

      const pullRes = await testImagePullMutation({
        variables: {
          input: {
            registryServer: url,
            username,
            password,
            imageName,
            imageTag,
          },
        },
      });

      const pullOutput = pullRes?.data?.testImagePull;
      const pullStatusCode = pullOutput?.statusCode;

      const pullOk =
        String(pullStatusCode).toLowerCase() === "200" ||
        String(pullStatusCode).toLowerCase() === "success";

      if (!pullOk) {
        setStepResult(
          "pull",
          "failed",
          pullOutput?.statusMessage || "Failed to pull image from registry."
        );
        return;
      }
      setStepResult("pull", "completed");
    } catch (err) {
      setStepResult("test", "failed", getGqlErrorMessage(err));
      setStepResult("push", "failed", "Skipped due to previous failure.");
      setStepResult("pull", "failed", "Skipped due to previous failure.");
    } finally {
      setIsValidating(false);
    }
  };

  const handleValidate = async () => {
    if (isValidating || isSaving || listLoading) return;
    setSavingError("");
    setSuccessMessage("");
    setFieldError({});

    const errors = validateFields();
    setFieldError(errors);

    if (Object.keys(errors).length > 0) {
      setShowChecks(false);
      resetChecksToIdle();
      return;
    }

    setShowChecks(true);
    await runChecksSequence();
  };

  const handleBack = () => {
    setCloudType(CLOUD_CR_TYPE_OPTIONS[0].value);
    setUrl("");
    setUsername("");
    setPassword("");
    setImageName("");
    setImageTag("");
    setFieldError({});
    setSavingError("");
    setSuccessMessage("");
    setShowChecks(false);
    resetChecksToIdle();
  };

  const resetAfterSave = () => {
    setPassword("");
    setImageName("");
    setImageTag("");
    setFieldError({});
    setSavingError("");
    setSuccessMessage("");
    setShowChecks(false);
    resetChecksToIdle();
  };

  const handleSuccessDialogChange = (open) => {
    setSuccessDialogOpen(open);
    if (!open) {
      resetAfterSave();
    }
  };

  const handleSaveOrUpdate = async () => {
    if (isSaving || isValidating || listLoading) return;
    if (!allSuccess) return;
    setSavingError("");
    setIsSaving(true);

    try {
      const variables = {
        input: {
          registryServer: url,
          registryType: cloudType,
          username,
          password,
        },
      };

      const res = await saveRegistryConfig({ variables });
      const out = res?.data?.saveRegistryConfig;

      if (!out) {
        setSavingError(
          isEditMode
            ? "Update failed: empty response from server."
            : "Save failed: empty response from server."
        );
        return;
      }

      if (Number(out.statusCode) !== 200) {
        setSavingError(
          out?.statusMessage ||
            (isEditMode
              ? "Failed to update registry configuration."
              : "Failed to save registry configuration.")
        );
        return;
      }

      setSuccessMessage(
        out?.statusMessage ||
          (isEditMode ? "Updated successfully." : "Saved successfully.")
      );

     await refetchList();
      setSuccessDialogOpen(true);
    } catch (err) {
      const msg = getGqlErrorMessage(err);
      setSavingError(msg);
      setFieldError((prev) => ({ ...prev, save: msg }));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="settings-cr-model-detail-page">
      <section className="settings-cr-configuration-card" aria-label={pageTitle}>
        <div className="settings-cr-configuration-head">
          <div>
            <div className="settings-cr-configuration-title">{pageTitle}</div>
            <div className="settings-cr-configuration-subtitle">
              {pageSubtitle}
            </div>
          </div>
        </div>

        <div className="settings-cr-configuration-body">
          {listLoading ? (
            <div className="settings-cr-configuration-subtitle">
              Loading existing container registry...
            </div>
          ) : null}

          {listError ? (
            <div className="settings-cr-configuration-error">
              {getGqlErrorMessage(listError)}
            </div>
          ) : null}

          <div className="settings-cr-configuration-field">
            <label
              className="settings-cr-configuration-label"
              htmlFor="cloudType"
            >
              Container Registry Type
            </label>

            <div className="settings-cr-configuration-selectWrap">
              <select
                id="cloudType"
                className="settings-cr-configuration-select"
                value={cloudType}
                disabled={isEditMode}
                onChange={(e) => {
                  setCloudType(e.target.value);
                  hideChecksOnEdit();
                }}
              >
                {CLOUD_CR_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      <section className="settings-cr-configuration-card">
        <div className="settings-cr-configuration-head">
          <div>
            <div className="settings-cr-configuration-title">
              Configuration Details
            </div>
            <div className="settings-cr-configuration-subtitle">
              {detailsSubtitle}
            </div>
          </div>
        </div>

        <div className="settings-cr-configuration-body">
          <div className="settings-cr-configuration-grid-1">
            <div className="settings-cr-configuration-field">
              <label className="settings-cr-configuration-label" htmlFor="crUrl">
                Registry URL
              </label>

              <input
                id="crUrl"
                className="settings-cr-configuration-input"
                value={url}
                readOnly={isEditMode}
                onChange={(e) => {
                  setUrl(e.target.value);
                  setFieldError((p) => ({ ...p, url: "" }));
                  hideChecksOnEdit();
                }}
                placeholder="RegistryURL/Host/"
              />

              {fieldError.url ? (
                <p className="settings-cr-configuration-error">
                  {fieldError.url}
                </p>
              ) : null}
            </div>
          </div>

          <div className="settings-cr-configuration-grid-2">
            <div className="settings-cr-configuration-field">
              <label
                className="settings-cr-configuration-label"
                htmlFor="crUsername"
              >
                Username
              </label>

              <input
                id="crUsername"
                className="settings-cr-configuration-input"
                value={username}
                readOnly={isEditMode}
                placeholder="Enter your UserName"
                onChange={(e) => {
                  setUsername(e.target.value);
                  setFieldError((p) => ({ ...p, username: "" }));
                  hideChecksOnEdit();
                }}
              />

              {fieldError.username ? (
                <p className="settings-cr-configuration-error">
                  {fieldError.username}
                </p>
              ) : null}
            </div>

            <div className="settings-cr-configuration-field">
              <label
                className="settings-cr-configuration-label"
                htmlFor="crPassword"
              >
                Password
              </label>

              <input
                id="crPassword"
                className="settings-cr-configuration-input"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setFieldError((p) => ({ ...p, password: "" }));
                  hideChecksOnEdit();
                }}
                placeholder="Enter your Password"
              />

              {fieldError.password ? (
                <p className="settings-cr-configuration-error">
                  {fieldError.password}
                </p>
              ) : null}
            </div>
          </div>

          <div className="settings-cr-configuration-grid-2">
            <div className="settings-cr-configuration-field">
              <label
                className="settings-cr-configuration-label"
                htmlFor="crImageName"
              >
                Image Name
              </label>

              <input
                id="crImageName"
                className="settings-cr-configuration-input"
                value={imageName}
                placeholder="Enter your ImageName"
                onChange={(e) => {
                  setImageName(e.target.value);
                  setFieldError((p) => ({ ...p, imageName: "" }));
                  hideChecksOnEdit();
                }}
              />

              {fieldError.imageName ? (
                <p className="settings-cr-configuration-error">
                  {fieldError.imageName}
                </p>
              ) : null}
            </div>

            <div className="settings-cr-configuration-field">
              <label
                className="settings-cr-configuration-label"
                htmlFor="crImageTag"
              >
                ImageTag
              </label>

              <input
                id="crImageTag"
                className="settings-cr-configuration-input"
                type="text"
                value={imageTag}
                onChange={(e) => {
                  setImageTag(e.target.value);
                  setFieldError((p) => ({ ...p, imageTag: "" }));
                  hideChecksOnEdit();
                }}
                placeholder="Enter your ImageTag"
              />

              {fieldError.imageTag ? (
                <p className="settings-cr-configuration-error">
                  {fieldError.imageTag}
                </p>
              ) : null}
            </div>
          </div>

          <div className="settings-cr-configuration-field">
            <button
              className="settings-cr-configuration-saveBtn settings-cr-configuration-validateBtn"
              type="button"
              onClick={handleValidate}
              disabled={isValidating || isSaving || listLoading}
            >
              {isValidating ? "Validating..." : "Validate"}
            </button>

            {!showChecks && savingError ? (
              <p className="settings-cr-configuration-error">
                {savingError}
              </p>
            ) : null}

            {!showChecks && successMessage ? (
              <p className="settings-cr-configuration-success">
                {successMessage}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      {showChecks && (
        <section className="settings-cr-configuration-card">
          <div className="settings-cr-configuration-statusRow">
            <span className="settings-cr-configuration-statusText">    
                Predefined Checks
            </span>
          </div>


          <div className="settings-cr-configuration-sequenceList">
            {checks.map((c, idx) => (
              <CRStepNode
                key={c.key}
                index={idx + 1}
                label={c.defaultLabel}
                status={c.status}
                message={c.message}
              />
            ))}
          </div>

          {savingError ? (
            <p className="settings-cr-configuration-error">
              {savingError}
            </p>
          ) : null}

          <div className="settings-cr-configuration-formActions">
            <button
              className="settings-cr-configuration-closeBtn"
              type="button"
              onClick={handleBack}
              disabled={isValidating || isSaving}
            >
              Close
            </button>

            <button
              className="settings-cr-configuration-saveBtn"
              type="button"
              onClick={handleSaveOrUpdate}
              disabled={!allSuccess || isValidating || isSaving}
            >
              {isSaving
                ? isEditMode
                  ? "Updating..."
                  : "Saving..."
                : isEditMode
                ? "Update"
                : "Save"}
            </button>
          </div>
        </section>
        
      )}

      <Dialog open={successDialogOpen} onOpenChange={handleSuccessDialogChange}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>
              {isEditMode
                ? "Container Registry Updated Successfully"
                : "Container Registry Added Successfully"}
            </DialogTitle>
            <DialogDescription>
              {isEditMode
                ? "Your container registry configuration has been updated successfully."
                : "Your container registry configuration has been created successfully."}
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CRStepNode({ label, index, status, message }) {
  let normalized = String(status || "idle").toLowerCase();

  if (normalized === "success") normalized = "completed";
  if (normalized === "pending") normalized = "in_progress";

  const pillText =
    normalized === "completed"
      ? "Passed"
      : normalized === "failed"
      ? "Failed"
      : normalized === "in_progress"
      ? "In Progress"
      : "Idle";
  return (
    <div
      className={`settings-cr-sequenceNode settings-cr-sequenceNode-${normalized}`}
    >
      <div className="settings-cr-sequenceBadge">{index}</div>

      <div className="settings-cr-sequenceContent">
        <div className="settings-cr-sequenceLabel">{label}</div>

        {normalized === "failed" && message ? (
          <div className="settings-cr-sequenceMessage">{message}</div>
        ) : null}
      </div>

      <div className="settings-cr-sequenceStatus">{pillText}</div>
    </div>
  );
}
 