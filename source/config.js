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
 *  overwritten in-place by initBrandConfig() once the CDN fetch resolves. */
const _config = { ...EMPTY_CONFIG };

export async function initBrandConfig() {
  // Construct the signed CloudFront URL at runtime using the cookies that
  // App.js sets after calling /getcookies.  On the very first page load
  // (before the user has logged in) the cookies won't exist yet, getSignedUrl
  // returns a URL with empty params, CloudFront returns 403, and the catch
  // block falls back to the empty skeleton — the app still loads normally.
  const configUrl = getSignedUrl(`${CDN_BASE}${CONFIG_PATH}`);

  try {
    const response = await fetch(configUrl, {
      method: "GET",
      headers: { Accept: "application/json" },
      // Revalidate on each load; respect CDN ETag / Last-Modified cache headers.
      cache: "no-cache",
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} fetching ${configUrl}`);
    }

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      throw new Error(
        `Unexpected content-type "${contentType}" from ${configUrl}. Expected application/json.`
      );
    }

    const data = await response.json();
    // Merge into the existing object so all consumers holding a reference to
    // _config (imported as `brandConfig`) automatically see the updates.
    Object.assign(_config, data);

    // Apply favicon immediately — DOM update, no React re-render required.
    if (typeof document !== "undefined" && _config.favicon?.src) {
      const link = document.querySelector("link[rel='icon']");
      if (link) link.href = _config.favicon.src;
    }

    // Notify any mounted React components that captured config values at
    // module-evaluation time (e.g. BrandLogo, BrandBanner) so they can
    // force a re-render and pick up the freshly populated values.
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("brandConfigUpdated"));
    }
  } catch (err) {
    console.error("[config] Failed to load brand config from CDN:", err);
  }

  return _config;
}

/**
 * Default export — the shared config singleton.
 * Consumers import this exactly as they did `config.json`:
 *   import brandConfig from "../config.js";
 */
export default _config;
