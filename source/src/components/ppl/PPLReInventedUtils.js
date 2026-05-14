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

/**
 * Build search asset IDs from catalog search results, while prioritizing the
 * first case-insensitive local asset name match at index 0 when present.
 *
 * @param {unknown} rawSearchResults
 * @param {unknown} rawAssets
 * @param {string} query
 * @returns {string[]}
 */
export function buildPrioritizedSearchIds(rawSearchResults, rawAssets, query) {
  const apiIds = Array.isArray(rawSearchResults)
    ? Array.from(
      new Set(
        rawSearchResults
          .map((item) => item?.assetId)
          .filter(Boolean)
          .map((value) => String(value).trim())
          .filter(Boolean),
      ),
    )
    : [];

  const normalizedQuery = String(query || "").trim().toLowerCase();
  const compactQuery = normalizedQuery.replace(/\s+/g, "");
  if (!normalizedQuery || !Array.isArray(rawAssets)) {
    return apiIds;
  }

  const matchedAssetIds = rawAssets
    .filter((asset) => {
      const assetName = String(asset?.name || asset?.title || asset?.serverName || asset?.mcpName || "").trim().toLowerCase();
      const compactAssetName = assetName.replace(/\s+/g, "");
      return assetName.includes(normalizedQuery) || compactAssetName.includes(compactQuery);
    })
    .map((asset) => asset?.asset_id)
    .filter(Boolean)
    .map((assetId) => String(assetId).trim())
    .filter(Boolean);

  const prioritizedMatchedAssetIds = Array.from(new Set(matchedAssetIds));
  if (prioritizedMatchedAssetIds.length === 0) {
    return apiIds;
  }

  return [...prioritizedMatchedAssetIds, ...apiIds.filter((id) => !prioritizedMatchedAssetIds.includes(id))];
}

// PPL theme tokens (light/dark)
export const tk = (light) => ({
  pageBg: light ? "bg-background" : "bg-[hsl(200_30%_6%)]",
  cardBg: light ? "bg-card" : "bg-[hsl(200_25%_10%)]",
  border: light ? "border-border" : "border-[hsl(200_30%_15%)]",
  borderSubtle: light ? "border-border/80" : "border-[hsl(200_30%_12%)]",
  textPrimary: light ? "text-foreground" : "text-white",
  textSecondary: light ? "text-muted-foreground" : "text-[hsl(200_15%_55%)]",
  textMuted: light ? "text-muted-foreground" : "text-[hsl(200_10%_45%)]",
  tableRowHover: light ? "hover:bg-muted/60" : "hover:bg-[hsl(200_25%_9%)]",
  pillBg: light ? "bg-primary/10" : "bg-[hsl(187_100%_40%/0.12)]",
  pillBorder: light ? "border-primary/20" : "border-[hsl(187_100%_40%/0.2)]",
  sidebarBg: light ? "bg-card" : "bg-[hsl(200_30%_8%)]",
  headerBg: light ? "bg-card/90" : "bg-[hsl(200_30%_8%/0.9)]",
  inputBg: light ? "bg-muted" : "bg-[hsl(200_25%_12%)]",
  inputBorder: light ? "border-input" : "border-[hsl(200_30%_18%)]",
  inputText: light ? "text-foreground" : "text-white",
  inputPlaceholder: light ? "placeholder:text-muted-foreground" : "placeholder:text-[hsl(200_10%_40%)]",
  navText: light ? "text-muted-foreground" : "text-[hsl(200_15%_60%)]",
  navHover: light
    ? "hover:text-foreground hover:bg-secondary"
    : "hover:text-white hover:bg-[hsl(200_30%_14%)]",
  sectionLabel: light ? "text-muted-foreground" : "text-[hsl(200_10%_50%)]",
});

