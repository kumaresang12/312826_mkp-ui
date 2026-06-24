import React from "react";
import { useTranslation } from "react-i18next";
import "@/styles/settings_css/validationProgress.css";

/**
 * Shared validation progress UI for all Settings → Integration sections.
 *
 * Renders a consistent per-step list with exactly three display states:
 *   - "passed"      → green success pill
 *   - "failed"      → red error pill (+ optional message)
 *   - "in_progress" → neutral/amber pill (also used for not-started / loading)
 *
 * Each item: { label, message, status, key }
 */

const PASSED = "passed";
const FAILED = "failed";
const IN_PROGRESS = "in_progress";

const PASSED_VALUES = new Set([
  "passed",
  "pass",
  "success",
  "completed",
  "ok",
  "200",
  "204",
]);

const FAILED_VALUES = new Set(["failed", "failure", "error"]);

export function normalizeValidationStatus(status) {
  const value = String(status ?? "").toLowerCase();
  if (PASSED_VALUES.has(value)) return PASSED;
  if (FAILED_VALUES.has(value)) return FAILED;
  return IN_PROGRESS;
}

function ValidationProgressRow({ index, label, message, status }) {
  const { t: tr } = useTranslation();
  const state = normalizeValidationStatus(status);

  const pillText =
    state === PASSED
      ? tr("common.passed", { defaultValue: "Passed" })
      : state === FAILED
      ? tr("common.failed", { defaultValue: "Failed" })
      : tr("common.inProgress", { defaultValue: "In Progress" });

  return (
    <div className={`validation-progress-row validation-progress-row-${state}`}>
      <div className="validation-progress-badge">{index}</div>
      <div className="validation-progress-content">
        <div className="validation-progress-label">{label}</div>
        {state === FAILED && message ? (
          <div className="validation-progress-note">{message}</div>
        ) : null}
      </div>
      <div className="validation-progress-pill">{pillText}</div>
    </div>
  );
}

export default function ValidationProgress({ items = [] }) {
  return (
    <div className="validation-progress-list">
      {items.map((item, idx) => (
        <ValidationProgressRow
          key={item.key ?? item.stepName ?? idx}
          index={idx + 1}
          label={item.label}
          message={item.message}
          status={item.status}
        />
      ))}
    </div>
  );
}
