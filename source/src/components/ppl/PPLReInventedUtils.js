// Shared helpers for the PPL ReInvented pages/components.

function normalizeAssetArray(raw) {
  const value = raw && typeof raw === "object" && "data" in raw ? raw.data : raw;
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * `fetchAgents.data` can be an array or a JSON string depending on backend.
 * Normalize it to an array so we never crash rendering.
 *
 * @param {unknown} raw
 * @returns {any[]}
 */
export function normalizeAgentsData(raw) {
  return normalizeAssetArray(raw);
}

/**
 * Normalize `fetchMCPs.data` to an array (array | JSON-string-array | { data: ... }).
 *
 * @param {unknown} raw
 * @returns {any[]}
 */
export function normalizeMcpsData(raw) {
  return normalizeAssetArray(raw);
}

/**
 * Normalize `fetchSkills.data` to an array.
 *
 * @param {unknown} raw
 * @returns {any[]}
 */
export function normalizeSkillsData(raw) {
  return normalizeAssetArray(raw);
}

/**
 * Normalize `fetchDataProducts.data` to an array.
 *
 * @param {unknown} raw
 * @returns {any[]}
 */
export function normalizeDataProductsData(raw) {
  return normalizeAssetArray(raw);
}

/**
 * Normalize `fetchPlugins.data` to an array.
 *
 * @param {unknown} raw
 * @returns {any[]}
 */
export function normalizePluginsData(raw) {
  return normalizeAssetArray(raw);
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
      const assetName = String(
        asset?.name
        || asset?.title
        || asset?.serverName
        || asset?.mcpName
        || asset?.skillName
        || asset?.displayName
        || "",
      ).trim().toLowerCase();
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
  pageBg: light ? "bg-[hsl(200_15%_97%)]" : "bg-[hsl(200_30%_6%)]",
  cardBg: light ? "bg-white" : "bg-[hsl(200_25%_10%)]",
  border: light ? "border-[hsl(200_15%_90%)]" : "border-[hsl(200_30%_15%)]",
  borderSubtle: light ? "border-[hsl(200_15%_92%)]" : "border-[hsl(200_30%_12%)]",
  textPrimary: light ? "text-[hsl(200_30%_15%)]" : "text-white",
  textSecondary: light ? "text-[hsl(200_15%_40%)]" : "text-[hsl(200_15%_55%)]",
  textMuted: light ? "text-[hsl(200_10%_55%)]" : "text-[hsl(200_10%_45%)]",
  tableRowHover: light ? "hover:bg-[hsl(200_15%_97%)]" : "hover:bg-[hsl(200_25%_9%)]",
  pillBg: light ? "bg-[hsl(187_100%_27%/0.08)]" : "bg-[hsl(187_100%_40%/0.12)]",
  pillBorder: light ? "border-[hsl(187_100%_27%/0.15)]" : "border-[hsl(187_100%_40%/0.2)]",
  sidebarBg: light ? "bg-white" : "bg-[hsl(200_30%_8%)]",
  headerBg: light ? "bg-white/90" : "bg-[hsl(200_30%_8%/0.9)]",
  inputBg: light ? "bg-[hsl(200_15%_96%)]" : "bg-[hsl(200_25%_12%)]",
  inputBorder: light ? "border-[hsl(200_15%_88%)]" : "border-[hsl(200_30%_18%)]",
  inputText: light ? "text-[hsl(200_30%_15%)]" : "text-white",
  inputPlaceholder: light ? "placeholder:text-[hsl(200_10%_60%)]" : "placeholder:text-[hsl(200_10%_40%)]",
  navText: light ? "text-[hsl(200_15%_40%)]" : "text-[hsl(200_15%_60%)]",
  navHover: light
    ? "hover:text-[hsl(200_30%_15%)] hover:bg-[hsl(200_15%_95%)]"
    : "hover:text-white hover:bg-[hsl(200_30%_14%)]",
  sectionLabel: light ? "text-[hsl(200_10%_55%)]" : "text-[hsl(200_10%_50%)]",
});

export function triggerZipDownload(base64Content, filename = "repository.zip") {
  const bytes = Uint8Array.from(atob(base64Content), (c) => c.charCodeAt(0));
  const blob = new Blob([bytes], { type: "application/zip" });
  const url = window.URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}


// Plugin-only: opens the OS "Save As" dialog when supported, else falls back to auto-download.
export async function savePluginZipToUserLocation(base64Content, filename = "plugin.zip") {
  const safeName = String(filename || "plugin.zip")
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "_")
    .trim() || "plugin.zip";
  const finalName = safeName.endsWith(".zip") ? safeName : `${safeName}.zip`;

  const bytes = Uint8Array.from(atob(base64Content), (c) => c.charCodeAt(0));
  const blob = new Blob([bytes], { type: "application/zip" });

  const supportsPicker =
    typeof window !== "undefined" &&
    typeof window.showSaveFilePicker === "function" &&
    window.isSecureContext !== false;

  if (supportsPicker) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: finalName,
        types: [
          {
            description: "Plugin package (ZIP)",
            accept: { "application/zip": [".zip"] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return { saved: true, cancelled: false };
    } catch (err) {
      if (err && (err.name === "AbortError" || err.code === 20)) {
        return { saved: false, cancelled: true };
      }
      // Fall through to legacy download so the user still gets the file.
    }
  }

  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = finalName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
  return { saved: true, cancelled: false };
}
