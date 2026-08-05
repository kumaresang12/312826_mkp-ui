import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Info,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const INITIAL_ADDITIONAL_INFO = {
  readinessPath: "",
  readinessMethod: "",
  readinessInitialDelaySeconds: "",
  readinessTimeoutSeconds: "",
  readinessExpectedStatusCode: "",

  livenessPath: "",
  livenessMethod: "",
  livenessPeriodSeconds: "",
  livenessTimeoutSeconds: "",
  livenessFailureThreshold: "",

  loggingLevel: "",
  loggingFramework: "",
  loggingMetrics: "false",
  loggingTracing: "false",

  monitoringMetricsEndpoint: "",
  monitoringLogsEndpoint: "",
  monitoringTracingEnabled: "false",
  monitoringAlerting: "false",
  monitoringHealthCheckUrl: "",

  alertingErrorRate: "",
  alertingResponseTime: "",
  alertingAvailability: "",

  networkDefaultDenyNetwork: "",
  networkDataRetentionDays: "",
  dataEncryptionInTransit: "false",
  dataEncryptionAtRest: "false",
  networkAllowNetwork: [],
  dataClassification: [],
  logRedaction: [],

  rate_limit: {
    requests_per_minute: "",
    requests_per_hour: "",
    requests_per_day: "",
    burst_limit: "",
    throttle_on_exceed: "false",
  },

  error_handling: {
    retryable_status_codes: [],
    non_retryable_status_codes: [],
    error_mapping: {},
  },
};

const fieldClass =
  "h-10 w-full rounded-md border border-[#E5E7EB] bg-background px-3 text-sm placeholder:text-muted-foreground focus-visible:border-[#2F8C83] focus-visible:ring-2 focus-visible:ring-[#2F8C83]/15";

const labelClass = "mb-2 block text-sm font-medium";

const sectionTitleClass = "mb-4 text-[18px] font-semibold";

const subSectionTitleClass =
  "mb-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground";

const twoColumnClass = "grid grid-cols-2 gap-6 max-md:grid-cols-1";

const fieldStackClass = "space-y-6";

const secondaryButtonClass = `
  border-[#D1D5DB]
  bg-background
  text-[#374151]
  hover:bg-[#2F8C83]
  hover:text-white
  hover:border-[#2F8C83]
`;

const primaryButtonClass = `
  bg-[#2F8C83]
  text-white
  hover:bg-[#26766F]
`;

const arrayToCommaString = (value) =>
  Array.isArray(value) ? value.join(", ") : "";

const commaStringToArray = (value) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const numberArrayToCommaString = (arr) =>
  Array.isArray(arr) ? arr.join(", ") : "";

const commaStringToNumberArray = (value) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .map(Number)
    .filter((number) => !Number.isNaN(number));

const errorMappingObjectToRows = (obj) =>
  obj && typeof obj === "object" && !Array.isArray(obj)
    ? Object.entries(obj).map(([code, description]) => ({
        code,
        description: String(description),
      }))
    : [];

const errorMappingRowsToObject = (rows) =>
  rows.reduce((acc, { code, description }) => {
    const trimmedCode = String(code).trim();

    if (trimmedCode) {
      acc[trimmedCode] = String(description ?? "").trim();
    }

    return acc;
  }, {});

const getDefaultTranslation = (tr, key, defaultValue) => {
  if (typeof tr === "function") {
    return tr(key, { defaultValue });
  }

  return defaultValue;
};

const normalizeAdditionalInfo = (value = {}) => ({
  ...INITIAL_ADDITIONAL_INFO,
  ...value,
  monitoringHealthCheckUrl: value.monitoringHealthCheckUrl ?? "",
  rate_limit: {
    ...INITIAL_ADDITIONAL_INFO.rate_limit,
    ...(value.rate_limit || {}),
  },
  error_handling: {
    ...INITIAL_ADDITIONAL_INFO.error_handling,
    ...(value.error_handling || {}),
  },
});

function BooleanSelect({ value, onChange, id }) {
  return (
    <Select value={String(value ?? "false")} onValueChange={onChange}>
      <SelectTrigger id={id} className="bg-background w-full">
        <SelectValue />
      </SelectTrigger>

      <SelectContent className="bg-card">
        <SelectItem value="false">No</SelectItem>
        <SelectItem value="true">Yes</SelectItem>
      </SelectContent>
    </Select>
  );
}

function Stepper({ currentStep }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm font-medium text-[#374151]">
        Step {currentStep} of 3
      </span>

      <div className="flex items-center gap-2">
        {[1, 2, 3].map((step) => {
          const isActive = currentStep === step;
          const isCompleted = currentStep > step;

          if (isCompleted) {
            return (
              <div
                key={step}
                className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2F8C83] text-white"
              >
                <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />
              </div>
            );
          }

          return (
            <div
              key={step}
              className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                isActive ? "border-[#2F8C83]" : "border-[#D1D5DB]"
              }`}
            >
              <div
                className={`rounded-full ${
                  isActive
                    ? "h-3 w-3 bg-[#2F8C83]"
                    : "h-2.5 w-2.5 bg-[#D1D5DB]"
                }`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SectionTitle({ children }) {
  return <h3 className={sectionTitleClass}>{children}</h3>;
}

function SubSectionTitle({ children }) {
  return <p className={subSectionTitleClass}>{children}</p>;
}

function ActionFooter({
  currentStep,
  onBackClick,
  onNextClick,
  onContinueClick,
}) {
  return (
    <div className="mt-6 flex justify-end gap-3 border-t border-[#E5E7EB] pt-5">
      <Button
        type="button"
        variant="outline"
        className={secondaryButtonClass}
        onClick={onBackClick}
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back
      </Button>

      {currentStep < 3 ? (
        <Button type="button" className={primaryButtonClass} onClick={onNextClick}>
          Next
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      ) : (
        <Button
          type="button"
          className={primaryButtonClass}
          onClick={onContinueClick}
        >
          Continue
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      )}
    </div>
  );
}

export function AdditionalInfoSection({
  additionalInfo: additionalInfoProp = INITIAL_ADDITIONAL_INFO,
  setAdditionalInfo,
  tr,
  onBack,
}) {
  const [additionalInfo, setLocalAdditionalInfo] = useState(() =>
    normalizeAdditionalInfo(additionalInfoProp)
  );

  const [currentStep, setCurrentStep] = useState(1);

  const text = useCallback(
    (key, defaultValue) => getDefaultTranslation(tr, key, defaultValue),
    [tr]
  );

  const updateAdditionalInfo = useCallback(
    (updater) => {
      setLocalAdditionalInfo((prev) => {
        const normalizedPrev = normalizeAdditionalInfo(prev);
        return updater(normalizedPrev);
      });
    },
    []
  );

  // sync updated local state to parent after each render
  useEffect(() => {
    if (typeof setAdditionalInfo === "function") {
      setAdditionalInfo(additionalInfo);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [additionalInfo]);

  const handleFieldChange = useCallback(
    (key, value) => {
      updateAdditionalInfo((prev) => ({
        ...prev,
        [key]: value,
      }));
    },
    [updateAdditionalInfo]
  );

  const handleRateLimitChange = useCallback(
    (key, value) => {
      updateAdditionalInfo((prev) => ({
        ...prev,
        rate_limit: {
          ...prev.rate_limit,
          [key]: value,
        },
      }));
    },
    [updateAdditionalInfo]
  );

  const handleErrorHandlingChange = useCallback(
    (key, value) => {
      updateAdditionalInfo((prev) => ({
        ...prev,
        error_handling: {
          ...prev.error_handling,
          [key]: value,
        },
      }));
    },
    [updateAdditionalInfo]
  );

  const [errorMappingRows, setErrorMappingRows] = useState(() => {
    const rows = errorMappingObjectToRows(
      additionalInfo.error_handling?.error_mapping ?? {}
    );

    return rows.length > 0 ? rows : [{ code: "", description: "" }];
  });

  const lastErrorMappingRef = useRef(
    additionalInfo.error_handling?.error_mapping
  );

  useEffect(() => {
    const currentErrorMapping = additionalInfo.error_handling?.error_mapping;

    if (currentErrorMapping !== lastErrorMappingRef.current) {
      lastErrorMappingRef.current = currentErrorMapping;

      const rows = errorMappingObjectToRows(currentErrorMapping ?? {});

      setErrorMappingRows(
        rows.length > 0 ? rows : [{ code: "", description: "" }]
      );
    }
  }, [additionalInfo.error_handling?.error_mapping]);

  const updateErrorMappingRow = useCallback(
    (index, field, value) => {
      const updatedRows = errorMappingRows.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [field]: value } : row
      );

      const updatedMapping = errorMappingRowsToObject(updatedRows);

      lastErrorMappingRef.current = updatedMapping;
      setErrorMappingRows(updatedRows);

      updateAdditionalInfo((prev) => ({
        ...prev,
        error_handling: {
          ...prev.error_handling,
          error_mapping: updatedMapping,
        },
      }));
    },
    [errorMappingRows, updateAdditionalInfo]
  );

  const addErrorMappingRow = useCallback(() => {
    setErrorMappingRows((prev) => [...prev, { code: "", description: "" }]);
  }, []);

  const removeErrorMappingRow = useCallback(
    (index) => {
      const updatedRows = errorMappingRows.filter(
        (_, rowIndex) => rowIndex !== index
      );

      const updatedMapping = errorMappingRowsToObject(updatedRows);

      lastErrorMappingRef.current = updatedMapping;

      setErrorMappingRows(
        updatedRows.length > 0 ? updatedRows : [{ code: "", description: "" }]
      );

      updateAdditionalInfo((prev) => ({
        ...prev,
        error_handling: {
          ...prev.error_handling,
          error_mapping: updatedMapping,
        },
      }));
    },
    [errorMappingRows, updateAdditionalInfo]
  );

  const handleBack = useCallback(() => {
    if (currentStep === 1) {
      onBack?.();
      return;
    }

    setCurrentStep((prev) => Math.max(prev - 1, 1));
  }, [currentStep, onBack]);

  const handleNext = useCallback(() => {
    setCurrentStep((prev) => Math.min(prev + 1, 3));
  }, []);

  const handleContinue = useCallback(() => {
    onBack?.();
  }, [onBack]);

  const handleRegisterAndActivateClick = useCallback(() => {
    onBack?.();
  }, [onBack]);

  const handleDeployedAgentClick = useCallback(() => {
    window.history.back();
  }, []);

  const handleAdditionalInfoBreadcrumbClick = useCallback(() => {
    setCurrentStep((prevStep) => prevStep);
  }, []);

  const isAlerting = additionalInfo.monitoringAlerting === "true";

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      <div className="mb-6 border-b pb-4">
        <div className="flex items-center gap-2 text-sm">
          <button
            type="button"
            className="
              cursor-pointer
              text-[#70757F]
              hover:text-[#23867F]
              hover:underline
            "
            onClick={handleRegisterAndActivateClick}
          >
            Register and Activate
          </button>

          <ChevronRight className="h-4 w-4 text-[#B7BDC6]" />

          <button
            type="button"
            className="
              cursor-pointer
              text-[#70757F]
              hover:text-[#23867F]
              hover:underline
            "
            onClick={handleDeployedAgentClick}
          >
            Deployed Agent
          </button>

          <ChevronRight className="h-4 w-4 text-[#B7BDC6]" />

          <button
            type="button"
            className="
              cursor-pointer
              font-medium
              text-[#23867F]
              hover:underline
            "
            onClick={handleAdditionalInfoBreadcrumbClick}
          >
            Additional Info
          </button>
        </div>
      </div>

      <div className="grid grid-cols-[240px_1fr] gap-8 max-md:grid-cols-1">
        <div>
          <h2 className="text-[18px] font-semibold text-[#1F2937]">
            Additional Info
          </h2>

          <p className="mt-2 text-sm text-[#6B7280]">
            Provide additional configuration details, monitoring information, and
            operational metadata.
          </p>

          <div className="mt-4 flex items-center gap-1">
            <Info className="h-4 w-4 text-[#23867F]" />
            <span className="text-sm font-medium text-[#23867F]">
              Additional Info Guidelines
            </span>
          </div>
        </div>

        <div>
          <h3 className="mb-4 text-[18px] font-semibold text-[#111827]">
            A2A Agent
          </h3>

          <Card className="rounded-xl border border-[#E5E7EB] shadow-none">
            <CardContent className="p-6 space-y-6">
              <div className="mb-8 flex items-start justify-between gap-4 max-md:flex-col">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-[18px] font-semibold text-[#111827]">
                      Add Additional Info
                    </h3>

                    <Info
                      className="h-4 w-4 text-[#9CA3AF]"
                      strokeWidth={2}
                    />
                  </div>

                  <p className="mt-1 text-sm text-[#6B7280]">
                    Provide additional configuration details, monitoring
                    information, and operational metadata.
                  </p>
                </div>

                <Stepper currentStep={currentStep} />
              </div>

              {currentStep === 1 && (
                <>
                  <SectionTitle>
                    {text(
                      "ppl.registerActivate.additionalInfo.health.title",
                      "Health"
                    )}
                  </SectionTitle>

                  <div className={twoColumnClass}>
                    <div>
                      <SubSectionTitle>
                        {text(
                          "ppl.registerActivate.additionalInfo.health.readiness",
                          "Readiness"
                        )}
                      </SubSectionTitle>

                      <div className={fieldStackClass}>
                        <div>
                          <label className={labelClass}>Path</label>
                          <Input
                            className={fieldClass}
                            value={additionalInfo.readinessPath}
                            onChange={(e) =>
                              handleFieldChange("readinessPath", e.target.value)
                            }
                            
                          />
                        </div>

                        <div>
                          <label className={labelClass}>
                             Method
                          </label>
                          <Input
                            className={fieldClass}
                            value={additionalInfo.readinessMethod}
                            onChange={(e) =>
                              handleFieldChange(
                                "readinessMethod",
                                e.target.value
                              )
                            }
                            
                          />
                        </div>

                        <div>
                          <label className={labelClass}>
                             Initial Delay Seconds
                          </label>
                          <Input
                            className={fieldClass}
                            value={
                              additionalInfo.readinessInitialDelaySeconds
                            }
                            onChange={(e) =>
                              handleFieldChange(
                                "readinessInitialDelaySeconds",
                                e.target.value
                              )
                            }
                            placeholder="0.0"
                          />
                        </div>

                        <div>
                          <label className={labelClass}>
                             Timeout Seconds
                          </label>
                          <Input
                            className={fieldClass}
                            value={additionalInfo.readinessTimeoutSeconds}
                            onChange={(e) =>
                              handleFieldChange(
                                "readinessTimeoutSeconds",
                                e.target.value
                              )
                            }
                            placeholder="0.0"
                          />
                        </div>

                        <div>
                          <label className={labelClass}>
                             Expected Status Code
                          </label>
                          <Input
                            className={fieldClass}
                            value={
                              additionalInfo.readinessExpectedStatusCode
                            }
                            onChange={(e) =>
                              handleFieldChange(
                                "readinessExpectedStatusCode",
                                e.target.value
                              )
                            }
                            placeholder="200"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <SubSectionTitle>
                        {text(
                          "ppl.registerActivate.additionalInfo.health.liveness",
                          "Liveness"
                        )}
                      </SubSectionTitle>

                      <div className={fieldStackClass}>
                        <div>
                          <label className={labelClass}> Path</label>
                          <Input
                            className={fieldClass}
                            value={additionalInfo.livenessPath}
                            onChange={(e) =>
                              handleFieldChange("livenessPath", e.target.value)
                            }
                          />
                        </div>

                        <div>
                          <label className={labelClass}>Method</label>
                          <Input
                            className={fieldClass}
                            value={additionalInfo.livenessMethod}
                            onChange={(e) =>
                              handleFieldChange(
                                "livenessMethod",
                                e.target.value
                              )
                            }
                           
                          />
                        </div>

                        <div>
                          <label className={labelClass}>
                             Period Seconds
                          </label>
                          <Input
                            className={fieldClass}
                            value={additionalInfo.livenessPeriodSeconds}
                            onChange={(e) =>
                              handleFieldChange(
                                "livenessPeriodSeconds",
                                e.target.value
                              )
                            }
                            placeholder="0.0"
                          />
                        </div>

                        <div>
                          <label className={labelClass}>
                             Timeout Seconds
                          </label>
                          <Input
                            className={fieldClass}
                            value={additionalInfo.livenessTimeoutSeconds}
                            onChange={(e) =>
                              handleFieldChange(
                                "livenessTimeoutSeconds",
                                e.target.value
                              )
                            }
                            placeholder="0.0"
                          />
                        </div>

                        <div>
                          <label className={labelClass}>
                             Failure Threshold
                          </label>
                          <Input
                            className={fieldClass}
                            value={additionalInfo.livenessFailureThreshold}
                            onChange={(e) =>
                              handleFieldChange(
                                "livenessFailureThreshold",
                                e.target.value
                              )
                            }
                            placeholder="0.0"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <SectionTitle>
                    {text(
                      "ppl.registerActivate.additionalInfo.observability.title",
                      "Observability"
                    )}
                  </SectionTitle>

                  <SubSectionTitle>
                    {text(
                      "ppl.registerActivate.additionalInfo.observability.logging",
                      "Logging"
                    )}
                  </SubSectionTitle>

                  <div className={twoColumnClass}>
                    <div>
                      <label className={labelClass}>Logging Level</label>
                      <Input
                        className={fieldClass}
                        value={additionalInfo.loggingLevel}
                        onChange={(e) =>
                          handleFieldChange("loggingLevel", e.target.value)
                        }
                        placeholder="0"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Logging Framework</label>
                      <Input
                        className={fieldClass}
                        value={additionalInfo.loggingFramework}
                        onChange={(e) =>
                          handleFieldChange("loggingFramework", e.target.value)
                        }
                        placeholder="logback"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Logging Metrics</label>
                      <BooleanSelect
                        id="logging-metrics"
                        value={additionalInfo.loggingMetrics}
                        onChange={(value) =>
                          handleFieldChange("loggingMetrics", value)
                        }
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Logging Tracing</label>
                      <BooleanSelect
                        id="logging-tracing"
                        value={additionalInfo.loggingTracing}
                        onChange={(value) =>
                          handleFieldChange("loggingTracing", value)
                        }
                      />
                    </div>
                  </div>
                </>
              )}

              {currentStep === 2 && (
                <>
                  <SectionTitle>
                    {text(
                      "ppl.registerActivate.additionalInfo.monitoring.title",
                      "Monitoring"
                    )}
                  </SectionTitle>

                  <div className={twoColumnClass}>
                    <div>
                      <label className={labelClass}>
                        Metrics Endpoint
                      </label>
                      <Input
                        className={fieldClass}
                        value={additionalInfo.monitoringMetricsEndpoint}
                        onChange={(e) =>
                          handleFieldChange(
                            "monitoringMetricsEndpoint",
                            e.target.value
                          )
                        }
                        
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Logs Endpoint</label>
                      <Input
                        className={fieldClass}
                        value={additionalInfo.monitoringLogsEndpoint}
                        onChange={(e) =>
                          handleFieldChange(
                            "monitoringLogsEndpoint",
                            e.target.value
                          )
                        }
                       
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        Tracing Enabled
                      </label>
                      <BooleanSelect
                        id="monitoring-tracing-enabled"
                        value={additionalInfo.monitoringTracingEnabled}
                        onChange={(value) =>
                          handleFieldChange(
                            "monitoringTracingEnabled",
                            value
                          )
                        }
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Alerting</label>
                      <BooleanSelect
                        id="monitoring-alerting"
                        value={additionalInfo.monitoringAlerting}
                        onChange={(value) =>
                          handleFieldChange("monitoringAlerting", value)
                        }
                      />
                    </div>
                  </div>

                  <div className="mt-6">
                    <label className={labelClass}>
                      Health Check URL
                    </label>
                    <Input
                      className={fieldClass}
                      value={additionalInfo.monitoringHealthCheckUrl}
                      onChange={(e) =>
                        handleFieldChange(
                          "monitoringHealthCheckUrl",
                          e.target.value
                        )
                      }
                      placeholder="https://agent.team-x.com/health"
                    />
                    <p className="mt-1 text-xs text-muted-foreground">
                      Platform polls this to track uptime. Leave blank to skip.
                    </p>
                  </div>

                  {isAlerting && (
                    <>
                      <div className="my-6 rounded-lg border border-[#2F8C83]/20 bg-[#2F8C83]/5 px-4 py-3 text-sm font-medium text-[#23867F]">
                        {text(
                          "ppl.registerActivate.additionalInfo.monitoring.alertingSubtitle",
                          "Alerting is enabled. Configure alert thresholds below."
                        )}
                      </div>

                      <div className={twoColumnClass}>
                        <div>
                          <label className={labelClass}>Error Rate</label>
                          <Input
                            className={fieldClass}
                            value={additionalInfo.alertingErrorRate}
                            onChange={(e) =>
                              handleFieldChange(
                                "alertingErrorRate",
                                e.target.value
                              )
                            }
                            placeholder="0"
                          />
                        </div>

                        <div>
                          <label className={labelClass}>
                            Response Time
                          </label>
                          <Input
                            className={fieldClass}
                            value={additionalInfo.alertingResponseTime}
                            onChange={(e) =>
                              handleFieldChange(
                                "alertingResponseTime",
                                e.target.value
                              )
                            }
                            placeholder="0.0"
                          />
                        </div>
                      </div>

                      <div className="mt-6">
                        <label className={labelClass}>Availability</label>
                        <Input
                          className={fieldClass}
                          value={additionalInfo.alertingAvailability}
                          onChange={(e) =>
                            handleFieldChange(
                              "alertingAvailability",
                              e.target.value
                            )
                          }
                          placeholder="0"
                        />
                      </div>
                    </>
                  )}

                  <SectionTitle>
                    {text(
                      "ppl.registerActivate.additionalInfo.permissions.title",
                      "Permissions"
                    )}
                  </SectionTitle>

                  <SubSectionTitle>
                    {text(
                      "ppl.registerActivate.additionalInfo.permissions.network",
                      "Network"
                    )}
                  </SubSectionTitle>

                  <div className={twoColumnClass}>
                    <div>
                      <label className={labelClass}>
                        Default Deny Network
                      </label>
                      <Input
                        className={fieldClass}
                        value={additionalInfo.networkDefaultDenyNetwork}
                        onChange={(e) =>
                          handleFieldChange(
                            "networkDefaultDenyNetwork",
                            e.target.value
                          )
                        }
                        placeholder="true"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        Data Retention Days
                      </label>
                      <Input
                        className={fieldClass}
                        value={additionalInfo.networkDataRetentionDays}
                        onChange={(e) =>
                          handleFieldChange(
                            "networkDataRetentionDays",
                            e.target.value
                          )
                        }
                        placeholder="30"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        Data Encryption In Transit
                      </label>
                      <BooleanSelect
                        id="encryption-in-transit"
                        value={additionalInfo.dataEncryptionInTransit}
                        onChange={(value) =>
                          handleFieldChange(
                            "dataEncryptionInTransit",
                            value
                          )
                        }
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        Data Encryption At Rest
                      </label>
                      <BooleanSelect
                        id="encryption-at-rest"
                        value={additionalInfo.dataEncryptionAtRest}
                        onChange={(value) =>
                          handleFieldChange("dataEncryptionAtRest", value)
                        }
                      />
                    </div>
                  </div>

                  <div className="mt-6">
                    <label className={labelClass}>Allow Network</label>
                    <Input
                      className={fieldClass}
                      value={arrayToCommaString(
                        additionalInfo.networkAllowNetwork
                      )}
                      onChange={(e) =>
                        handleFieldChange(
                          "networkAllowNetwork",
                          commaStringToArray(e.target.value)
                        )
                      }
                      placeholder="e.g. aws, azure, gcp"
                    />
                  </div>

                  <div className="mt-6">
                    <label className={labelClass}>
                      Data Classification
                    </label>
                    <Input
                      className={fieldClass}
                      value={arrayToCommaString(
                        additionalInfo.dataClassification
                      )}
                      onChange={(e) =>
                        handleFieldChange(
                          "dataClassification",
                          commaStringToArray(e.target.value)
                        )
                      }
                      placeholder="e.g. public, internal, confidential"
                    />
                  </div>

                  <div className="mt-6">
                    <label className={labelClass}>Log Redaction</label>
                    <Input
                      className={fieldClass}
                      value={arrayToCommaString(additionalInfo.logRedaction)}
                      onChange={(e) =>
                        handleFieldChange(
                          "logRedaction",
                          commaStringToArray(e.target.value)
                        )
                      }
                      placeholder="e.g. email, phone, ssn"
                    />
                  </div>
                </>
              )}

              {currentStep === 3 && (
                <>
                  <SectionTitle>
                    {text(
                      "ppl.registerActivate.additionalInfo.rateLimit.title",
                      "Rate Limit"
                    )}
                  </SectionTitle>

                  <div className={twoColumnClass}>
                    <div>
                      <label className={labelClass}>
                        Requests Per Minute
                      </label>
                      <Input
                        className={fieldClass}
                        type="number"
                        value={
                          additionalInfo.rate_limit?.requests_per_minute ?? ""
                        }
                        onChange={(e) =>
                          handleRateLimitChange(
                            "requests_per_minute",
                            e.target.value
                          )
                        }
                        placeholder="60"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        Requests Per Hour
                      </label>
                      <Input
                        className={fieldClass}
                        type="number"
                        value={
                          additionalInfo.rate_limit?.requests_per_hour ?? ""
                        }
                        onChange={(e) =>
                          handleRateLimitChange(
                            "requests_per_hour",
                            e.target.value
                          )
                        }
                        placeholder="1000"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        Requests Per Day
                      </label>
                      <Input
                        className={fieldClass}
                        type="number"
                        value={
                          additionalInfo.rate_limit?.requests_per_day ?? ""
                        }
                        onChange={(e) =>
                          handleRateLimitChange(
                            "requests_per_day",
                            e.target.value
                          )
                        }
                        placeholder="10000"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Burst Limit</label>
                      <Input
                        className={fieldClass}
                        type="number"
                        value={additionalInfo.rate_limit?.burst_limit ?? ""}
                        onChange={(e) =>
                          handleRateLimitChange(
                            "burst_limit",
                            e.target.value
                          )
                        }
                        placeholder="5"
                      />
                    </div>
                  </div>

                  <div className="mt-6">
                    <label className={labelClass}>
                      Throttle On Exceed
                    </label>
                    <BooleanSelect
                      id="rate-limit-throttle"
                      value={
                        additionalInfo.rate_limit?.throttle_on_exceed ?? "false"
                      }
                      onChange={(value) =>
                        handleRateLimitChange("throttle_on_exceed", value)
                      }
                    />
                  </div>

                  <SectionTitle>
                    {text(
                      "ppl.registerActivate.additionalInfo.errorHandling.title",
                      "Error Handling"
                    )}
                  </SectionTitle>

                  <div className={twoColumnClass}>
                    <div>
                      <label className={labelClass}>
                        Retryable Status Codes
                      </label>
                      <Input
                        className={fieldClass}
                        value={numberArrayToCommaString(
                          additionalInfo.error_handling
                            ?.retryable_status_codes ?? []
                        )}
                        onChange={(e) =>
                          handleErrorHandlingChange(
                            "retryable_status_codes",
                            commaStringToNumberArray(e.target.value)
                          )
                        }
                        placeholder="e.g. 429, 500, 503"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        Non-Retryable Status Codes
                      </label>
                      <Input
                        className={fieldClass}
                        value={numberArrayToCommaString(
                          additionalInfo.error_handling
                            ?.non_retryable_status_codes ?? []
                        )}
                        onChange={(e) =>
                          handleErrorHandlingChange(
                            "non_retryable_status_codes",
                            commaStringToNumberArray(e.target.value)
                          )
                        }
                        placeholder="e.g. 400, 401, 403, 404"
                      />
                    </div>
                  </div>

                  <div className="mt-6">
                    <SubSectionTitle>
                      {text(
                        "ppl.registerActivate.additionalInfo.errorHandling.errorMapping",
                        "Error Mapping"
                      )}
                    </SubSectionTitle>

                    <div className="flex flex-col gap-3">
                      {errorMappingRows.map((row, index) => (
                        <div
                          key={`error-mapping-${index}`}
                          className="flex items-center gap-3 max-md:flex-col max-md:items-stretch"
                        >
                          <div className="w-[120px] shrink-0 max-md:w-full">
                            <label className={labelClass}>Code</label>
                            <Input
                              className={fieldClass}
                              value={row.code}
                              onChange={(e) =>
                                updateErrorMappingRow(
                                  index,
                                  "code",
                                  e.target.value
                                )
                              }
                              placeholder="400"
                            />
                          </div>

                          <div className="flex-1">
                            <label className={labelClass}>
                              Description
                            </label>
                            <Input
                              className={fieldClass}
                              value={row.description}
                              onChange={(e) =>
                                updateErrorMappingRow(
                                  index,
                                  "description",
                                  e.target.value
                                )
                              }
                              placeholder="Bad request handling."
                            />
                          </div>

                          {index > 0 && (
                            <button
                              type="button"
                              className="mt-7 shrink-0 text-xs font-semibold text-red-500 hover:underline max-md:mt-0 max-md:self-start"
                              onClick={() => removeErrorMappingRow(index)}
                            >
                              {text(
                                "ppl.registerActivate.additionalInfo.errorHandling.remove",
                                "Remove"
                              )}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      className="mt-3 text-xs font-semibold text-[#23867F] hover:underline"
                      onClick={addErrorMappingRow}
                    >
                      +{" "}
                      {text(
                        "ppl.registerActivate.additionalInfo.errorHandling.addRow",
                        "Add Row"
                      )}
                    </button>
                  </div>
                </>
              )}

              <ActionFooter
                currentStep={currentStep}
                onBackClick={handleBack}
                onNextClick={handleNext}
                onContinueClick={handleContinue}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default AdditionalInfoSection;