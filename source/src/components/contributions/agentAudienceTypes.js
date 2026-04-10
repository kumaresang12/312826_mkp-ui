/**
 * Deployed Agent + Packaged Agent: audience UI labels and API mapping.
 * UI: "Internal" | "External" — API: "internal" | "external" (lowercase).
 */

export const AGENT_AUDIENCE_UI_OPTIONS = ["Internal", "External"];

/**
 * Map manifest/API/freeform strings to UI labels. Legacy "Consumer-Facing" → External.
 */
export function normalizeAudienceToInternalExternal(value) {
  if (value == null || value === "") return "";
  const raw = String(value).trim();
  const normalized = raw.toLowerCase().replace(/\s+/g, " ");
  if (normalized === "internal") return "Internal";
  if (
    normalized === "external" ||
    normalized === "consumer-facing" ||
    normalized === "consumer facing" ||
    normalized === "consumer_facing" ||
    normalized === "consumerfacing" ||
    normalized === "consumer" ||
    normalized === "consumer facing asset"
  ) {
    return "External";
  }
  if (raw === "Consumer-Facing") return "External";
  return "";
}

/**
 * Form checkbox values → API payload strings.
 */
export function audienceUiSelectionToApi(values) {
  if (!Array.isArray(values)) return [];
  const out = [];
  values.forEach((v) => {
    if (v === "Internal") {
      out.push("internal");
      return;
    }
    if (v === "External") {
      out.push("external");
      return;
    }
    if (v === "Consumer-Facing") {
      out.push("external");
      return;
    }
    const s = String(v ?? "").trim().toLowerCase();
    if (s === "internal") out.push("internal");
    else if (s === "external") out.push("external");
  });
  return [...new Set(out)];
}
