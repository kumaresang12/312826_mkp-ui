import React, { useState, useEffect, useMemo } from "react";
import {
  Dialog,DialogContent, DialogHeader,DialogTitle,DialogDescription,
} from "@/components/ui/dialog";
import "@/styles/settings_css/containeregistry.css";
import { useMutation, useQuery } from "@apollo/client/react";
import { TestRegistryConnectivity,TestImagePull,testImagePush,SaveRegistryConfig } from "../../../helpers/GraphQL/Mutations";
import { ListCRConfigurations } from "../../../helpers/GraphQL/Queries";

const CLOUD_CR_TYPE_OPTIONS = [
  { value: "azure", label: "ACR (Azure)"},
  { value: "aws", label: "ECR (AWS)" },
  { value: "gcp", label: "GCR (GCP)" },
];

 const INITIAL_CHECKS = [
    {
      key: "test",
      apiName: "test_cr_connection",
     // labelKey: "settings.integrations.crStore.checks.steps.test.label",
      defaultLabel: "Test CR Connection",
      status: "idle",
      message: "",
    },
    
    {
      key: "pull",
      apiName: "pull_entry",
     // labelKey: "settings.integrations.crStore.checks.steps.pull.label",
      defaultLabel: "Pull Validation",
      status: "idle",
      message: "",
    },
    {
      key: "push",
      apiName: "push_entry",
      //labelKey: "settings.integrations.crStore.checks.steps.push.label",
      defaultLabel: "Push Validation",
      status: "idle",
      message: "",
    }
 
  ];

  function getGqlErrorMessage(err) {
  if (!err) return "Unknown error";

  const gql = err?.graphQLErrors
    ?.map((e) => e?.message)
    .filter(Boolean)
    .join(" | ");
  if (gql) return gql;

  const net = err?.networkError?.message;
  if (net) return net;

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
  if (v.includes("gcr") || v.includes("gcp") || v.includes("google")) return "gcp";
  return "azure";
};

export default function ContainerRegistry() 
{
  const [cloudType, setCloudType] = useState(CLOUD_CR_TYPE_OPTIONS[0].value);
  const [url, setUrl] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [imageName, setImageName] = useState("");
  const [imageTag, setImageTag] = useState("");
  const [fieldError, setFieldError] = useState({});

  // Show all default check steps (test, push, pull) up-front in idle state.
  const [checks, setChecks] = useState(INITIAL_CHECKS);
 // show/hide the node box to conduct checks after validate button is clicked
  const [showChecks, setShowChecks] = useState(false);
 // disable button while validating
  const [isValidating, setIsValidating] = useState(false);
  // disable button while saving
  const [isSaving, setIsSaving] = useState(false);
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const [savingError, setSavingError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

    const handleSuccessDialogChange = (open) => {
      setSuccessDialogOpen(open);
      if (!open) {
     
        handleBack();
      }
    };
  const clearTopErrors = () => {};

  const [testRegistryConnectivity] = useMutation(TestRegistryConnectivity);
  const [testImagePushMutation] = useMutation(testImagePush);
  const [testImagePullMutation] = useMutation(TestImagePull);
  const {
    data: listData,
    loading: listLoading,
    error: listError,
    refetch: refetchList,
  } = useQuery(ListCRConfigurations, {
    variables: { configType: "CR" },
    fetchPolicy: "network-only",// always hit the network, never the cache
    notifyOnNetworkStatusChange: true,  // re-render on refetch
  });

    const existingRegistry = useMemo(() => {
    const out = listData?.fetchRegistryConfig;  
    if (!out)
         return null;
    if (out?.statusCode != null && Number(out.statusCode) !== 200) 
        return null;
    const rows = Array.isArray(out?.data) ? out.data : [];
    return rows.length ? rows[0] : null;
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
  //If not present in edit mode this is add mode
  setCloudType(CLOUD_CR_TYPE_OPTIONS[0].value);
  setUrl("");
  setUsername("");
  setPassword("");
  setImageName("");
  setImageTag("");
}, [existingRegistry, listLoading]);
    
  const pageTitle = isEditMode ? "Edit Container Registry" : "Add Container Registry";
  const pageSubtitle =isEditMode?"Existing Registry configuration found. Add the necessary details to update the configuration.":
    "Configure and manage container registry services";
  const detailsSubtitle =isEditMode? "Existing details are shown below. Add the necessary details to update the configuration.":
    "Provide the necessary details to connect to your container registry.";
  
  const validateButtonText = "Validate";
  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

 const validateFields = () => {
    const errors = {};
    //To check whether  fields are empty or not.
    if (!url.trim()) 
      errors.url = "Registry URL is required.";
    if (!username.trim()) 
      errors.username = "Username is required.";
    if (!password) 
      errors.password = "Password is required.";
    if (!imageName.trim())
       errors.imageName = "ImageName is required.";
    if (!imageTag.trim()) 
      errors.imageTag = "ImageTag is required.";
    return errors;
  };

   //Making all the check steps back to their intial idle state with empty message;
  // All default steps remain visible; only their status/message are reset.
  const resetChecksToIdle = () => {
    setChecks(
      INITIAL_CHECKS.map((s) => ({
        ...s,
        status: "idle",
        message: "",
      }))
    );
  };
    //  update one step's status/message in the checks list
  const setStepResult = (stepKey, status, message = "") => {
    setChecks((prev) =>
      prev.map((s) => (s.key === stepKey ? { ...s, status, message } : s))
    );
  };
 

  // Run the test step against the real GraphQL mutation. Only when it succeeds,
  const runChecksSequence = async () => {
    setIsValidating(true);
    resetChecksToIdle();
    //Keeping the first step as in_progress while we run the test mutation
    setStepResult("test", "in_progress");
    let testStatus = "completed";
    let testMessage = "";

    try {
      const { data } = await testRegistryConnectivity({
        variables: {
          registryServer: url,
          username,
          password,
          imagename: imageName,
          imagetag: imageTag,
        },
      });
      const output = data?.testRegistryConnectivity?.testConnectoutput;
      const statusCode = output?.statusCode;
      const isOk =
        statusCode === 200 ||
        statusCode === "200" ||
        statusCode === "SUCCESS" ||
        statusCode === "success";

      if (!isOk) {
        testStatus = "failed";
        testMessage =
          output?.statusMessage || "Failed to connect to registry.";
      }
    } catch (err) {
      testStatus = "failed";
      testMessage = err?.message || "Failed to connect to registry.";
    }

    setStepResult("test", testStatus, testMessage);

    // Only proceed if the stepkey===test is completed we run the push step.
    if (testStatus !== "completed") {
      setIsValidating(false);
      return;
    }

    // Run pull validation
    setStepResult("pull", "in_progress");
    let pullStatus = "completed";
    let pullMessage = "";

    try {
      const { data } = await testImagePullMutation({
        variables: {
          registryServer: url,
          username,
          password,
          imagename: imageName,
          imagetag: imageTag,
        },
      });
      const output = data?.testImagePull?.testImagePullOutput;
      const statusCode = output?.statusCode;
      const isOk =
        statusCode === 200 ||
        statusCode === "200" ||
        statusCode === "SUCCESS" ||
        statusCode === "success";

      if (!isOk) {
        pullStatus = "failed";
        pullMessage =
          output?.statusMessage || "Failed to pull image from registry.";
      }
    } catch (err) {
      pullStatus = "failed";
      pullMessage = err?.message || "Failed to pull image from registry.";
    }

    setStepResult("pull", pullStatus, pullMessage);
    setIsValidating(false);

    setStepResult("push", "in_progress");
    let pushStatus = "completed";
    let pushMessage = "";
     try {
      const { data } = await testImagePushMutation({
        variables: {
          registryServer: url,
          username,
          password,
          imagename: imageName,
          imagetag: imageTag,
        },
      });
      const output = data?.testImagePush?.testImagePushOutput;
      const statusCode = output?.statusCode;
      const isOk =
        statusCode === 200 ||
        statusCode === "200" ||
        statusCode === "SUCCESS" ||
        statusCode === "success";

      if (!isOk) {
        pushStatus = "failed";
        pushMessage =
          output?.statusMessage || "Failed to push image to registry.";
      }
    } catch (err) {
      pushStatus = "failed";
      pushMessage = err?.message || "Failed to push image to registry.";
    }

    setStepResult("push", pushStatus, pushMessage);    
    if (pushStatus !== "completed") {
      setIsValidating(false);
      return;
    }
  };
  
  const handleValidate = async () => {
    clearTopErrors();

    const errors = validateFields();
    setFieldError(errors);
    //Missing fields -> keep down box hidden
    if (Object.keys(errors).length > 0) {
      setShowChecks(false);
      resetChecksToIdle();
      return;
    }

    //All good -> show down box and run checks
    setShowChecks(true);
    await runChecksSequence();
  };

  // If user edits after validate, hide checks and reset steps
  const hideChecksOnEdit = () => {
    setShowChecks(false);
    resetChecksToIdle();
  };

  // True only when every check has completed successfully
  const allSuccess =
    checks.length > 0 && checks.every((c) => c.status === "completed");

  // Reset the form back to its initial state
  const handleBack = () => {
    setCloudType(CLOUD_CR_TYPE_OPTIONS[0].value);
    setUrl("");
    setUsername("");
    setPassword("");
    setImageName("");
    setImageTag("");
    setFieldError({});
    setShowChecks(false);
    resetChecksToIdle();
  };


  const handleSaveOrUpdate = async () => {
    if (!allSuccess) return;
    setIsSaving(true);
    try {
      // Build the payload for the mutation
      const variables = {
        input: {
          registryServer: url,
          registryType: cloudType,
          username,
          password,
        },
      };
      // If editing, include the id for update
      if (isEditMode && existingRegistry?.id) {
        variables.input.id = existingRegistry.id;
      }
      const { data } = await SaveRegistryConfig({ variables });
      const output = data?.saveRegistryConfig;
      if (!output || Number(output.statusCode) !== 200) {
        setFieldError((prev) => ({ ...prev, save: output?.statusMessage || "Failed to save registry configuration." }));
        return;
      }
      await refetchList();
      setSuccessDialogOpen(true);
    } catch (err) {
      setFieldError((prev) => ({ ...prev, save: getGqlErrorMessage(err) }));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="settings-cr-model-detail-page">
      {/* FIRST CARD */}
      <section className="settings-cr-configuration-card" aria-label={pageTitle}>
        <div className="settings-cr-configuration-head">
          <div>
            <div className="settings-cr-configuration-title">{pageTitle}</div>
            <div className="settings-cr-configuration-subtitle">{pageSubtitle}</div>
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
        </div>
       </div>
        
        <div className="settings-cr-configuration-field">
          <label className="settings-cr-configuration-label" htmlFor="cloudType">
            Container Registry Type
          </label>

          <div className="settings-cr-configuration-selectWrap">
            <select
              id="cloudType"
              className="settings-cr-configuration-select"
              value={cloudType}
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
      </section>

      {/* SECOND CARD */}
      <section className="settings-cr-configuration-card">
        <div className="settings-cr-configuration-head">
          <div>
            <div className="settings-cr-configuration-title">Configuration Details</div>
            <div className="settings-cr-configuration-subtitle">{detailsSubtitle}</div>
          </div>
        </div>

        <div className="settings-cr-configuration-body">
          {/* Registry URL */}
          <div className="settings-cr-configuration-grid-1">
            <div className="settings-cr-configuration-field">
              <label className="settings-cr-configuration-label" htmlFor="crUrl">
                Registry URL
              </label>

              <input
                id="crUrl"
                className="settings-cr-configuration-input"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  setFieldError((p) => ({ ...p, url: "" }));
                  clearTopErrors();
                  hideChecksOnEdit();
                }}
                placeholder="RegistryURL/Host/"
              />

              {fieldError.url ? (
                <p className="settings-cr-configuration-error">{fieldError.url}</p>
              ) : null}
            </div>
          </div>

          {/* Username + Password */}
          <div className="settings-cr-configuration-grid-2">
            <div className="settings-cr-configuration-field">
              <label className="settings-cr-configuration-label" htmlFor="crUsername">
                Username
              </label>

              <input
                id="crUsername"
                className="settings-cr-configuration-input"
                value={username}
                placeholder="Enter your UserName"
                onChange={(e) => {
                  setUsername(e.target.value);
                  setFieldError((p) => ({ ...p, username: "" }));
                  clearTopErrors();
                  hideChecksOnEdit();
                }}
              />

              {fieldError.username ? (
                <p className="settings-cr-configuration-error">{fieldError.username}</p>
              ) : null}
            </div>

            <div className="settings-cr-configuration-field">
              <label className="settings-cr-configuration-label" htmlFor="crPassword">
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
                  clearTopErrors();
                  hideChecksOnEdit();
                }}
                placeholder="Enter your Password"
              />

              {fieldError.password ? (
                <p className="settings-cr-configuration-error">{fieldError.password}</p>
              ) : null}
            </div>
          </div>

            {/* ImageName+Tags */}
          <div className="settings-cr-configuration-grid-2">
            <div className="settings-cr-configuration-field">
              <label className="settings-cr-configuration-label" htmlFor="crImageName">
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
                  clearTopErrors();
                  hideChecksOnEdit();
                }}
              />

              {fieldError.imageName ? (
                <p className="settings-cr-configuration-error">{fieldError.imageName}</p>
              ) : null}
            </div>

            <div className="settings-cr-configuration-field">
              <label className="settings-cr-configuration-label" htmlFor="crImageTag">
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
                  clearTopErrors();
                  hideChecksOnEdit();
                }}
                placeholder="Enter your ImageTag"
              />

              {fieldError.imageTag ? (
                <p className="settings-cr-configuration-error">{fieldError.imageTag}</p>
              ) : null}
            </div>
          </div>

          {/* Validate Button */}
          <div className="settings-cr-configuration-field">
            <button
              className="settings-cr-configuration-saveBtn settings-cr-configuration-validateBtn"
              type="button"
              onClick={handleValidate}
              disabled={isValidating}
            >
              {isValidating ? "Validating..." : validateButtonText}
            </button>
          </div>
                   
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
                  ? (isEditMode ? "Updating..." : "Saving...")
                  : (isEditMode ? "Update" : "Save")}
              </button>
            </div>
        </div>
      </section>

      {/* THIRD CARD (DOWN BOX) -> show only after successful Validate */}
      {showChecks && (
        <section className="settings-cr-configuration-card">
          <div className="settings-cr-configuration-statusRow">
            <span className="settings-cr-configuration-statusText"></span>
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
        </section>
      )}
     
      <Dialog open={successDialogOpen} onOpenChange={handleSuccessDialogChange}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>
              {isEditMode ? "Container Registry Updated Successfully" : "Container Registry Added Successfully"}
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
  if (normalized === "success")
     normalized = "completed";
  if (normalized === "pending")
     normalized = "in_progress";
  const pillText =
    normalized === "completed"
      ? "Passed"
      : normalized === "failed"
      ? "Failed"
      : normalized === "in_progress"
      ? "In Progress"
      : "Idle";
  return (
    <div className={`settings-cr-sequenceNode settings-cr-sequenceNode-${normalized}`}>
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
