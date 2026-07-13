import { getSignedUrl } from "./src/helpers/Local/CloudfrontSigner";

const CDN_BASE = "https://reinvention-marketplace-cdn.gvsmb.com";
const CONFIG_PATH = "/superadmin/Brand_config/pega_config.json";

const EMPTY_CONFIG = {
  brand_name: "",
  brand_logo: {
    src: "",
  },
  favicon: {
    src: "",
  },
  banner_image: {
    src: "",
    position: "",
    text_color: "",
  },
  color: {
    primary: "",
    secondary: "",
    background: "",
    text: "",
    header: "",
    footer: "",
  },
  button: {
    color: "",
  },
  font: {
    family: "",
  },
};

/** Shared mutable config object — pre-seeded with empty skeleton, then
 *  overwritten in-place by initBrandConfig() once the fetch resolves. */
const _config = { ...EMPTY_CONFIG };

/**
 * Attempt to fetch JSON from a URL.
 * Returns parsed data on success, null on any failure (network error,
 * non-OK status, wrong content-type).
 */
async function _tryFetch(url) {
  try {
    const response = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-cache",
    });
    if (!response.ok) return null;
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) return null;
    return await response.json();
  } catch {
    return null;
  }
}

export async function initBrandConfig() {
  // --- Source 1: /config.json served by the Express pod itself ---------------
  // Pre-fetched from S3 by startup.sh at pod spin-up — no auth required.
  // This is the only source available on the LOGIN PAGE (before CloudFront
  // cookies are set by /getcookies).
  const localUrl = "/config.json";

  // --- Source 2: CloudFront signed URL (requires post-login cookies) ---------
  // Used as a fallback if the local file is unavailable (e.g. startup.sh
  // was skipped or CONFIG_JSON_URL was not configured).
  const cdnUrl = getSignedUrl(`${CDN_BASE}${CONFIG_PATH}`);

  const data = (await _tryFetch(localUrl)) || (await _tryFetch(cdnUrl));

  if (data) {
    // Merge into the singleton so all consumers automatically see the updates.
    Object.assign(_config, data);

    // Apply favicon immediately — DOM update, no React re-render required.
    if (typeof document !== "undefined" && _config.favicon?.src) {
      const link = document.querySelector("link[rel='icon']");
      if (link) link.href = _config.favicon.src;
    }

    // Notify mounted React components to re-render with the new values.
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("brandConfigUpdated"));
    }
  } else {
    console.error("[config] Failed to load brand config from both local server and CDN.");
  }

  return _config;
}

/**
 * Default export — the shared config singleton.
 * Consumers import this exactly as they did `config.json`:
 *   import brandConfig from "../config.js";
 */
export default _config;
