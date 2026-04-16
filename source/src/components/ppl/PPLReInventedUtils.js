// Shared helpers for the PPL ReInvented pages/components.

/**
 * `fetchAgents.data` can be an array or a JSON string depending on backend.
 * Normalize it to an array so we never crash rendering.
 *
 * @param {unknown} raw
 * @returns {any[]}
 */
export function normalizeAgentsData(raw) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * Normalize `fetchMCPs.data` to an array (array | JSON-string-array | { data: ... }).
 *
 * @param {unknown} raw
 * @returns {any[]}
 */
export function normalizeMcpsData(raw) {
  const v = raw && typeof raw === "object" && "data" in raw ? raw.data : raw;
  if (Array.isArray(v)) return v;
  if (typeof v === "string") {
    try {
      const parsed = JSON.parse(v);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

// PPL theme tokens (light/dark)
export const tk = (light) => ({
  pageBg: "bg-background",
  cardBg: "bg-card",
  border: "border-border",
  borderSubtle: "border-border/80",
  textPrimary: "text-foreground",
  textSecondary: "text-foreground/85",
  textMuted: "text-muted-foreground",
  tableRowHover: "hover:bg-accent/30",
  pillBg: "bg-primary/10",
  pillBorder: "border-primary/20",
  sidebarBg: "bg-sidebar",
  headerBg: "bg-background/90",
  inputBg: "bg-muted/60",
  inputBorder: "border-input",
  inputText: "text-foreground",
  inputPlaceholder: "placeholder:text-muted-foreground",
  navText: "text-sidebar-foreground",
  navHover: "hover:text-foreground hover:bg-accent/50",
  sectionLabel: "text-muted-foreground",
});

