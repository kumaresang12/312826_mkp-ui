import React, { useState, useEffect, useRef } from "react";
import { ChevronDown } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

// ─── Small reusable helpers ────────────────────────────────────────────────────

const arrayToCommaString = (value) => (Array.isArray(value) ? value.join(", ") : "");
const commaStringToArray = (value) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const numberArrayToCommaString = (arr) => (Array.isArray(arr) ? arr.join(", ") : "");
const commaStringToNumberArray = (value) =>
  value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number)
    .filter((n) => !isNaN(n));

const errorMappingObjectToRows = (obj) =>
  obj && typeof obj === "object" && !Array.isArray(obj)
    ? Object.entries(obj).map(([code, description]) => ({ code, description: String(description) }))
    : [];

const errorMappingRowsToObject = (rows) =>
  rows.reduce((acc, { code, description }) => {
    const trimmed = String(code).trim();
    if (trimmed) acc[trimmed] = String(description ?? "").trim();
    return acc;
  }, {});

function CollapsibleSection({ title, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-lg border border-border p-4">
      <button
        type="button"
        className="flex w-full items-center justify-between"
        onClick={() => setOpen((o) => !o)}
      >
        <h4 className="text-sm font-semibold text-foreground">{title}</h4>
        <ChevronDown
          className={`h-4 w-4 transition-transform duration-200${open ? "" : " -rotate-90"}`}
        />
      </button>
      {open && <div className="mt-4 space-y-4">{children}</div>}
    </div>
  );
}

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

// ─── Main section component ────────────────────────────────────────────────────

/**
 * Additional Info section for the Deployed Agent contribution flow.
 *
 * Props:
 *  - additionalInfo: object  (current state)
 *  - setAdditionalInfo: (updater) => void
 *  - tr: translation function
 */
export function DeployedAgentAdditionalInfoSection({ additionalInfo, setAdditionalInfo, tr }) {
  const set = (key) => (value) =>
    setAdditionalInfo((prev) => ({ ...prev, [key]: value }));

  const setFromEvent = (key) => (e) =>
    setAdditionalInfo((prev) => ({ ...prev, [key]: e.target.value }));

  const setRateLimitFromEvent = (key) => (e) =>
    setAdditionalInfo((prev) => ({ ...prev, rate_limit: { ...prev.rate_limit, [key]: e.target.value } }));

  const setRateLimitField = (key) => (value) =>
    setAdditionalInfo((prev) => ({ ...prev, rate_limit: { ...prev.rate_limit, [key]: value } }));

  // ── Error Mapping rows (local state, synced to/from additionalInfo.error_handling.error_mapping) ──
  const [errorMappingRows, setErrorMappingRows] = useState(
    () => {
      const rows = errorMappingObjectToRows(additionalInfo.error_handling?.error_mapping ?? {});
      return rows.length > 0 ? rows : [{ code: "", description: "" }];
    }
  );
  const lastErrorMappingRef = useRef(additionalInfo.error_handling?.error_mapping);

  useEffect(() => {
    const curr = additionalInfo.error_handling?.error_mapping;
    if (curr !== lastErrorMappingRef.current) {
      lastErrorMappingRef.current = curr;
      const rows = errorMappingObjectToRows(curr ?? {});
      setErrorMappingRows(rows.length > 0 ? rows : [{ code: "", description: "" }]);
    }
  }, [additionalInfo.error_handling?.error_mapping]);

  const updateErrorMappingRow = (index, field, value) => {
    const updated = errorMappingRows.map((row, i) => (i === index ? { ...row, [field]: value } : row));
    const newObj = errorMappingRowsToObject(updated);
    lastErrorMappingRef.current = newObj;
    setErrorMappingRows(updated);
    setAdditionalInfo((prev) => ({ ...prev, error_handling: { ...prev.error_handling, error_mapping: newObj } }));
  };

  const addErrorMappingRow = () => {
    const updated = [...errorMappingRows, { code: "", description: "" }];
    setErrorMappingRows(updated);
  };

  const removeErrorMappingRow = (index) => {
    const updated = errorMappingRows.filter((_, i) => i !== index);
    const newObj = errorMappingRowsToObject(updated);
    lastErrorMappingRef.current = newObj;
    setErrorMappingRows(updated);
    setAdditionalInfo((prev) => ({ ...prev, error_handling: { ...prev.error_handling, error_mapping: newObj } }));
  };

  const isAlerting = additionalInfo.monitoringAlerting === "true";

  return (
    <div className="space-y-6">
      {/* ── Health ──────────────────────────────────────────────────────────── */}
      <CollapsibleSection
        title={tr("ppl.registerActivate.additionalInfo.health.title", { defaultValue: "Health" })}
      >
        <div className="grid gap-6 sm:grid-cols-2">
          {/* Readiness */}
          <div className="space-y-3">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              {tr("ppl.registerActivate.additionalInfo.health.readiness", { defaultValue: "Readiness" })}
            </p>
            <div className="space-y-2">
              <Label htmlFor="readiness-path">
                {tr("ppl.registerActivate.additionalInfo.health.path", { defaultValue: "Path" })}
              </Label>
              <Input
                id="readiness-path"
                placeholder=""
                value={additionalInfo.readinessPath}
                onChange={setFromEvent("readinessPath")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="readiness-method">
                {tr("ppl.registerActivate.additionalInfo.health.method", { defaultValue: "Method" })}
              </Label>
              <Input
                id="readiness-method"
                placeholder=""
                value={additionalInfo.readinessMethod}
                onChange={setFromEvent("readinessMethod")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="readiness-initial-delay">
                {tr("ppl.registerActivate.additionalInfo.health.initialDelaySeconds", {
                  defaultValue: "Initial Delay Seconds",
                })}
              </Label>
              <Input
                id="readiness-initial-delay"
                placeholder="0.0"
                value={additionalInfo.readinessInitialDelaySeconds}
                onChange={setFromEvent("readinessInitialDelaySeconds")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="readiness-timeout">
                {tr("ppl.registerActivate.additionalInfo.health.timeoutSeconds", {
                  defaultValue: "Timeout Seconds",
                })}
              </Label>
              <Input
                id="readiness-timeout"
                placeholder="0.0"
                value={additionalInfo.readinessTimeoutSeconds}
                onChange={setFromEvent("readinessTimeoutSeconds")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="readiness-status-code">
                {tr("ppl.registerActivate.additionalInfo.health.expectedStatusCode", {
                  defaultValue: "Expected Status Code",
                })}
              </Label>
              <Input
                id="readiness-status-code"
                placeholder="200"
                value={additionalInfo.readinessExpectedStatusCode}
                onChange={setFromEvent("readinessExpectedStatusCode")}
              />
            </div>
          </div>

          {/* Liveness */}
          <div className="space-y-3">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              {tr("ppl.registerActivate.additionalInfo.health.liveness", { defaultValue: "Liveness" })}
            </p>
            <div className="space-y-2">
              <Label htmlFor="liveness-path">
                {tr("ppl.registerActivate.additionalInfo.health.path", { defaultValue: "Path" })}
              </Label>
              <Input
                id="liveness-path"
                placeholder=""
                value={additionalInfo.livenessPath}
                onChange={setFromEvent("livenessPath")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="liveness-method">
                {tr("ppl.registerActivate.additionalInfo.health.method", { defaultValue: "Method" })}
              </Label>
              <Input
                id="liveness-method"
                placeholder=""
                value={additionalInfo.livenessMethod}
                onChange={setFromEvent("livenessMethod")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="liveness-period">
                {tr("ppl.registerActivate.additionalInfo.health.periodSeconds", {
                  defaultValue: "Period Seconds",
                })}
              </Label>
              <Input
                id="liveness-period"
                placeholder="0.0"
                value={additionalInfo.livenessPeriodSeconds}
                onChange={setFromEvent("livenessPeriodSeconds")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="liveness-timeout">
                {tr("ppl.registerActivate.additionalInfo.health.timeoutSeconds", {
                  defaultValue: "Timeout Seconds",
                })}
              </Label>
              <Input
                id="liveness-timeout"
                placeholder="0.0"
                value={additionalInfo.livenessTimeoutSeconds}
                onChange={setFromEvent("livenessTimeoutSeconds")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="liveness-failure-threshold">
                {tr("ppl.registerActivate.additionalInfo.health.failureThreshold", {
                  defaultValue: "Failure Threshold",
                })}
              </Label>
              <Input
                id="liveness-failure-threshold"
                placeholder="0.0"
                value={additionalInfo.livenessFailureThreshold}
                onChange={setFromEvent("livenessFailureThreshold")}
              />
            </div>
          </div>
        </div>
      </CollapsibleSection>

      {/* ── Observability ───────────────────────────────────────────────────── */}
      <CollapsibleSection
        title={tr("ppl.registerActivate.additionalInfo.observability.title", { defaultValue: "Observability" })}
      >
        {/* Logging */}
        <div className="space-y-3">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            {tr("ppl.registerActivate.additionalInfo.observability.logging", { defaultValue: "Logging" })}
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="logging-level">
                {tr("ppl.registerActivate.additionalInfo.observability.level", { defaultValue: "Level" })}
              </Label>
              <Input
                id="logging-level"
                placeholder="0"
                value={additionalInfo.loggingLevel}
                onChange={setFromEvent("loggingLevel")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="logging-framework">
                {tr("ppl.registerActivate.additionalInfo.observability.framework", { defaultValue: "FrameWork" })}
              </Label>
              <Input
                id="logging-framework"
                placeholder=""
                value={additionalInfo.loggingFramework}
                onChange={setFromEvent("loggingFramework")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="logging-metrics">
                {tr("ppl.registerActivate.additionalInfo.observability.metrics", { defaultValue: "Metrics" })}
              </Label>
              <BooleanSelect
                id="logging-metrics"
                value={additionalInfo.loggingMetrics}
                onChange={set("loggingMetrics")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="logging-tracing">
                {tr("ppl.registerActivate.additionalInfo.observability.tracing", { defaultValue: "Tracing" })}
              </Label>
              <BooleanSelect
                id="logging-tracing"
                value={additionalInfo.loggingTracing}
                onChange={set("loggingTracing")}
              />
            </div>
          </div>
        </div>
      </CollapsibleSection>

      {/* ── Monitoring ──────────────────────────────────────────────────────── */}
      <CollapsibleSection
        title={tr("ppl.registerActivate.additionalInfo.monitoring.title", { defaultValue: "Monitoring" })}
      >

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="monitoring-metrics-endpoint">
              {tr("ppl.registerActivate.additionalInfo.monitoring.metricsEndpoint", {
                defaultValue: "Metrics Endpoint",
              })}
            </Label>
            <Input
              id="monitoring-metrics-endpoint"
              placeholder=""
              value={additionalInfo.monitoringMetricsEndpoint}
              onChange={setFromEvent("monitoringMetricsEndpoint")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="monitoring-logs-endpoint">
              {tr("ppl.registerActivate.additionalInfo.monitoring.logsEndpoint", {
                defaultValue: "Logs Endpoint",
              })}
            </Label>
            <Input
              id="monitoring-logs-endpoint"
              placeholder=""
              value={additionalInfo.monitoringLogsEndpoint}
              onChange={setFromEvent("monitoringLogsEndpoint")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="monitoring-tracing-enabled">
              {tr("ppl.registerActivate.additionalInfo.monitoring.tracingEnabled", {
                defaultValue: "Tracing Enabled",
              })}
            </Label>
            <BooleanSelect
              id="monitoring-tracing-enabled"
              value={additionalInfo.monitoringTracingEnabled}
              onChange={set("monitoringTracingEnabled")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="monitoring-alerting">
              {tr("ppl.registerActivate.additionalInfo.monitoring.alerting", { defaultValue: "Alerting" })}
            </Label>
            <BooleanSelect
              id="monitoring-alerting"
              value={additionalInfo.monitoringAlerting}
              onChange={set("monitoringAlerting")}
            />
          </div>
        </div>

        {/* Conditional Alerting sub-fields */}
        {isAlerting && (
          <>
            <Separator />
            <div className="space-y-2 rounded-md border border-primary/20 bg-primary/5 p-3">
              <p className="text-xs font-medium text-primary">
                {tr("ppl.registerActivate.additionalInfo.monitoring.alertingSubtitle", {
                  defaultValue: "Alerting is enabled — configure alert thresholds below",
                })}
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="alerting-error-rate">
                  {tr("ppl.registerActivate.additionalInfo.monitoring.errorRate", {
                    defaultValue: "Error Rate",
                  })}
                </Label>
                <Input
                  id="alerting-error-rate"
                  placeholder="0"
                  value={additionalInfo.alertingErrorRate}
                  onChange={setFromEvent("alertingErrorRate")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="alerting-response-time">
                  {tr("ppl.registerActivate.additionalInfo.monitoring.responseTime", {
                    defaultValue: "Response Time",
                  })}
                </Label>
                <Input
                  id="alerting-response-time"
                  placeholder="0.0"
                  value={additionalInfo.alertingResponseTime}
                  onChange={setFromEvent("alertingResponseTime")}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="alerting-availability">
                {tr("ppl.registerActivate.additionalInfo.monitoring.availability", {
                  defaultValue: "Availability",
                })}
              </Label>
              <Input
                id="alerting-availability"
                placeholder="0"
                value={additionalInfo.alertingAvailability}
                onChange={setFromEvent("alertingAvailability")}
              />
            </div>
          </>
        )}
      </CollapsibleSection>

      {/* ── Permissions ─────────────────────────────────────────────────────── */}
      <CollapsibleSection
        title={tr("ppl.registerActivate.additionalInfo.permissions.title", { defaultValue: "Permissions" })}
      >
        {/* Network sub-section */}
        <div className="space-y-3">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            {tr("ppl.registerActivate.additionalInfo.permissions.network", { defaultValue: "Network" })}
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="network-default-deny">
                {tr("ppl.registerActivate.additionalInfo.permissions.defaultDenyNetwork", {
                  defaultValue: "Default Deny Network",
                })}
              </Label>
              <Input
                id="network-default-deny"
                placeholder=""
                value={additionalInfo.networkDefaultDenyNetwork}
                onChange={setFromEvent("networkDefaultDenyNetwork")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="network-data-retention">
                {tr("ppl.registerActivate.additionalInfo.permissions.dataRetentionDays", {
                  defaultValue: "Data Retention Days",
                })}
              </Label>
              <Input
                id="network-data-retention"
                placeholder="0"
                value={additionalInfo.networkDataRetentionDays}
                onChange={setFromEvent("networkDataRetentionDays")}
              />
            </div>
          </div>
            <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="encryption-in-transit">
                {tr("ppl.registerActivate.additionalInfo.permissions.dataEncryptionInTransit", {
                  defaultValue: "Data Encryption In Transit",
                })}
              </Label>
              <BooleanSelect
                id="encryption-in-transit"
                value={additionalInfo.dataEncryptionInTransit}
                onChange={set("dataEncryptionInTransit")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="encryption-at-rest">
                {tr("ppl.registerActivate.additionalInfo.permissions.dataEncryptionAtRest", {
                  defaultValue: "Data Encryption At Rest",
                })}
              </Label>
              <BooleanSelect
                id="encryption-at-rest"
                value={additionalInfo.dataEncryptionAtRest}
                onChange={set("dataEncryptionAtRest")}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="allow-network">
              {tr("ppl.registerActivate.additionalInfo.permissions.allowNetwork", {
                defaultValue: "Allow Network",
              })}
            </Label>
            <Input
              id="allow-network"
              placeholder="e.g. aws, azure, gcp"
              value={arrayToCommaString(additionalInfo.networkAllowNetwork)}
              onChange={(e) => set("networkAllowNetwork")(commaStringToArray(e.target.value))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="data-classification">
              {tr("ppl.registerActivate.additionalInfo.permissions.dataClassification", {
                defaultValue: "Data Classification",
              })}
            </Label>
            <Input
              id="data-classification"
              placeholder="e.g. public, internal, confidential"
              value={arrayToCommaString(additionalInfo.dataClassification)}
              onChange={(e) => set("dataClassification")(commaStringToArray(e.target.value))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="log-redaction">
              {tr("ppl.registerActivate.additionalInfo.permissions.logRedaction", {
                defaultValue: "Log Redaction",
              })}
            </Label>
            <Input
              id="log-redaction"
              placeholder="e.g. email, phone, ssn"
              value={arrayToCommaString(additionalInfo.logRedaction)}
              onChange={(e) => set("logRedaction")(commaStringToArray(e.target.value))}
            />
          </div>
        </div>
      </CollapsibleSection>

      {/* ── Rate Limit ──────────────────────────────────────────────────────── */}
      <CollapsibleSection
        title={tr("ppl.registerActivate.additionalInfo.rateLimit.title", { defaultValue: "Rate Limit" })}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="rate-limit-rpm">
              {tr("ppl.registerActivate.additionalInfo.rateLimit.requestsPerMinute", {
                defaultValue: "Requests Per Minute",
              })}
            </Label>
            <Input
              id="rate-limit-rpm"
              type="number"
              placeholder="60"
              value={additionalInfo.rate_limit?.requests_per_minute ?? ""}
              onChange={setRateLimitFromEvent("requests_per_minute")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rate-limit-rph">
              {tr("ppl.registerActivate.additionalInfo.rateLimit.requestsPerHour", {
                defaultValue: "Requests Per Hour",
              })}
            </Label>
            <Input
              id="rate-limit-rph"
              type="number"
              placeholder="1000"
              value={additionalInfo.rate_limit?.requests_per_hour ?? ""}
              onChange={setRateLimitFromEvent("requests_per_hour")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rate-limit-rpd">
              {tr("ppl.registerActivate.additionalInfo.rateLimit.requestsPerDay", {
                defaultValue: "Requests Per Day",
              })}
            </Label>
            <Input
              id="rate-limit-rpd"
              type="number"
              placeholder="10000"
              value={additionalInfo.rate_limit?.requests_per_day ?? ""}
              onChange={setRateLimitFromEvent("requests_per_day")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rate-limit-burst">
              {tr("ppl.registerActivate.additionalInfo.rateLimit.burstLimit", {
                defaultValue: "Burst Limit",
              })}
            </Label>
            <Input
              id="rate-limit-burst"
              type="number"
              placeholder="5"
              value={additionalInfo.rate_limit?.burst_limit ?? ""}
              onChange={setRateLimitFromEvent("burst_limit")}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="rate-limit-throttle">
            {tr("ppl.registerActivate.additionalInfo.rateLimit.throttleOnExceed", {
              defaultValue: "Throttle On Exceed",
            })}
          </Label>
          <BooleanSelect
            id="rate-limit-throttle"
            value={additionalInfo.rate_limit?.throttle_on_exceed ?? "false"}
            onChange={setRateLimitField("throttle_on_exceed")}
          />
        </div>
      </CollapsibleSection>

      {/* ── Error Handling ──────────────────────────────────────────────────── */}
      <CollapsibleSection
        title={tr("ppl.registerActivate.additionalInfo.errorHandling.title", { defaultValue: "Error Handling" })}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="error-retryable">
              {tr("ppl.registerActivate.additionalInfo.errorHandling.retryableStatusCodes", {
                defaultValue: "Retryable Status Codes",
              })}
            </Label>
            <Input
              id="error-retryable"
              placeholder="e.g. 429, 500, 503"
              value={numberArrayToCommaString(additionalInfo.error_handling?.retryable_status_codes ?? [])}
              onChange={(e) =>
                setAdditionalInfo((prev) => ({
                  ...prev,
                  error_handling: {
                    ...prev.error_handling,
                    retryable_status_codes: commaStringToNumberArray(e.target.value),
                  },
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="error-non-retryable">
              {tr("ppl.registerActivate.additionalInfo.errorHandling.nonRetryableStatusCodes", {
                defaultValue: "Non-Retryable Status Codes",
              })}
            </Label>
            <Input
              id="error-non-retryable"
              placeholder="e.g. 400, 401, 403, 404"
              value={numberArrayToCommaString(additionalInfo.error_handling?.non_retryable_status_codes ?? [])}
              onChange={(e) =>
                setAdditionalInfo((prev) => ({
                  ...prev,
                  error_handling: {
                    ...prev.error_handling,
                    non_retryable_status_codes: commaStringToNumberArray(e.target.value),
                  },
                }))
              }
            />
          </div>
        </div>

        {/* Error Mapping rows */}
        <div className="space-y-3">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            {tr("ppl.registerActivate.additionalInfo.errorHandling.errorMapping", { defaultValue: "Error Mapping" })}
          </p>
          <div className="space-y-2">
            {errorMappingRows.map((row, index) => (
              <div key={index} className="flex gap-2 items-center">
                <Input
                  className="w-24 shrink-0"
                  placeholder="400"
                  value={row.code}
                  onChange={(e) => updateErrorMappingRow(index, "code", e.target.value)}
                />
                <Input
                  className="flex-1"
                  placeholder="Bad request handling."
                  value={row.description}
                  onChange={(e) => updateErrorMappingRow(index, "description", e.target.value)}
                />
                <button
                  type="button"
                  className="shrink-0 text-xs text-destructive hover:underline"
                  onClick={() => removeErrorMappingRow(index)}
                >
                  {tr("ppl.registerActivate.additionalInfo.errorHandling.remove", { defaultValue: "Remove" })}
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="text-xs text-primary hover:underline"
            onClick={addErrorMappingRow}
          >
            + {tr("ppl.registerActivate.additionalInfo.errorHandling.addRow", { defaultValue: "Add Row" })}
          </button>
        </div>
      </CollapsibleSection>
    </div>
  );
}
