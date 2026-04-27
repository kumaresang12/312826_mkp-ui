import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import fallbackConfig from "../../config.json";
import defaultBrandingConfig from "./defaultBrandingConfig";

const BrandingContext = createContext(defaultBrandingConfig);

const DEFAULT_EXTERNAL_LINKS = {
  privacy: "#",
  terms: "#",
  accessibility: "#",
  spanish: "#",
};

const GENERIC_FONT_FAMILIES = new Set([
  "inherit",
  "initial",
  "unset",
  "serif",
  "sans-serif",
  "monospace",
  "cursive",
  "fantasy",
  "system-ui",
  "ui-serif",
  "ui-sans-serif",
  "ui-monospace",
  "ui-rounded",
  "emoji",
  "math",
  "fangsong",
]);


/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isRecord(value) {
  return value != null && typeof value === "object" && !Array.isArray(value);
}

/**
 * @param {unknown} value
 * @returns {Record<string, string>}
 */
function sanitizeStringRecord(value) {
  if (!isRecord(value)) {
    return {};
  }

  return Object.entries(value).reduce((accumulator, [key, entryValue]) => {
    if (typeof entryValue === "string" && entryValue.trim()) {
      accumulator[key] = entryValue.trim();
    }
    return accumulator;
  }, {});
}

/**
 * @param {unknown} value
 * @returns {Record<string, unknown>}
 */
function sanitizeRecord(value) {
  return isRecord(value) ? value : {};
}

/**
 * Splits a CSS font stack into individual family entries.
 * @param {string} fontStack
 * @returns {string[]}
 */
function splitFontStack(fontStack) {
  if (typeof fontStack !== "string" || !fontStack.trim()) {
    return [];
  }

  return fontStack.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)(?=(?:[^']*'[^']*')*[^']*$)/);
}

/**
 * @param {string} fontFamily
 * @returns {string}
 */
function normalizeFontFamily(fontFamily) {
  return fontFamily.trim().replace(/^['"]|['"]$/g, "");
}

/**
 * @param {string} fontFamily
 * @returns {boolean}
 */
function isLoadableFontFamily(fontFamily) {
  if (!fontFamily || fontFamily.startsWith("var(")) {
    return false;
  }

  return !GENERIC_FONT_FAMILIES.has(fontFamily.toLowerCase());
}

/**
 * @param {typeof defaultBrandingConfig} config
 * @returns {string[]}
 */
function getConfiguredFontFamilies(config) {
  const cssVariables = sanitizeRecord(config?.branding?.cssVariables);
  const fontStacks = [cssVariables["--font-sans"], cssVariables["--font-display"]];
  const seen = new Set();

  return fontStacks
    .flatMap(splitFontStack)
    .map(normalizeFontFamily)
    .filter(isLoadableFontFamily)
    .filter((fontFamily) => {
      const key = fontFamily.toLowerCase();
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
}

/**
 * @param {string} fontFamily
 * @returns {string}
 */
function createGoogleFontsHref(fontFamily) {
  const familyParam = encodeURIComponent(fontFamily).replace(/%20/g, "+");
  return `https://fonts.googleapis.com/css2?family=${familyParam}:wght@400;500;600;700;800&display=swap`;
}

/**
 * @param {typeof defaultBrandingConfig} config
 */
function applyBrandingFonts(config) {
  const head = document.head;
  const configuredFamilies = getConfiguredFontFamilies(config);
  const activeLinkIds = new Set();

  if (configuredFamilies.length > 0) {
    const googlePreconnectId = "brand-font-preconnect-googleapis";
    const gstaticPreconnectId = "brand-font-preconnect-gstatic";

    if (!document.getElementById(googlePreconnectId)) {
      const link = document.createElement("link");
      link.id = googlePreconnectId;
      link.rel = "preconnect";
      link.href = "https://fonts.googleapis.com";
      head.appendChild(link);
    }

    if (!document.getElementById(gstaticPreconnectId)) {
      const link = document.createElement("link");
      link.id = gstaticPreconnectId;
      link.rel = "preconnect";
      link.href = "https://fonts.gstatic.com";
      link.crossOrigin = "anonymous";
      head.appendChild(link);
    }
  }

  configuredFamilies.forEach((fontFamily) => {
    const slug = fontFamily.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "font";
    const linkId = `brand-font-${slug}`;
    const href = createGoogleFontsHref(fontFamily);
    activeLinkIds.add(linkId);

    /** @type {HTMLLinkElement | null} */
    let link = document.getElementById(linkId);
    if (!(link instanceof HTMLLinkElement)) {
      link = document.createElement("link");
      link.id = linkId;
      link.rel = "stylesheet";
      link.setAttribute("data-brand-font", "true");
      head.appendChild(link);
    }

    if (link.href !== href) {
      link.href = href;
    }
  });

  Array.from(document.querySelectorAll('link[data-brand-font="true"]')).forEach((link) => {
    if (!activeLinkIds.has(link.id)) {
      link.remove();
    }
  });
}

/**
 * @param {number} value
 * @returns {number}
 */
function clampChannel(value) {
  return Math.min(255, Math.max(0, value));
}

/**
 * Converts a hex color into raw HSL channel syntax expected by the CSS variables.
 * @param {string} color
 * @returns {string | null}
 */
function hexToHslChannels(color) {
  const normalized = color.replace("#", "").trim();
  if (![3, 6].includes(normalized.length)) {
    return null;
  }

  const fullHex = normalized.length === 3
    ? normalized.split("").map((char) => `${char}${char}`).join("")
    : normalized;

  if (!/^[0-9a-fA-F]{6}$/.test(fullHex)) {
    return null;
  }

  const red = clampChannel(parseInt(fullHex.slice(0, 2), 16)) / 255;
  const green = clampChannel(parseInt(fullHex.slice(2, 4), 16)) / 255;
  const blue = clampChannel(parseInt(fullHex.slice(4, 6), 16)) / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  const delta = max - min;

  let hue = 0;
  let saturation = 0;

  if (delta !== 0) {
    saturation = delta / (1 - Math.abs(2 * lightness - 1));

    switch (max) {
      case red:
        hue = ((green - blue) / delta) % 6;
        break;
      case green:
        hue = (blue - red) / delta + 2;
        break;
      default:
        hue = (red - green) / delta + 4;
        break;
    }
  }

  const normalizedHue = Math.round((hue * 60 + 360) % 360);
  const normalizedSaturation = Math.round(saturation * 100);
  const normalizedLightness = Math.round(lightness * 100);

  return `${normalizedHue} ${normalizedSaturation}% ${normalizedLightness}%`;
}

/**
 * Normalizes CSS color values into HSL channels for `hsl(var(--token))` usage.
 * @param {unknown} color
 * @param {string} fallback
 * @returns {string}
 */
function toHslChannels(color, fallback) {
  if (typeof color !== "string" || !color.trim()) {
    return fallback;
  }

  const value = color.trim();

  if (value.startsWith("#")) {
    return hexToHslChannels(value) || fallback;
  }

  const hslMatch = value.match(/^hsla?\((.*)\)$/i);
  if (hslMatch) {
    return hslMatch[1].replace(/,/g, " ").replace(/\s+/g, " ").trim();
  }

  if (/^\d/.test(value)) {
    return value.replace(/,/g, " ").replace(/\s+/g, " ").trim();
  }

  return fallback;
}

/**
 * @param {unknown} value
 * @param {string} fallback
 * @returns {string}
 */
function toStringValue(value, fallback) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

/**
 * @param {unknown} value
 * @param {boolean} fallback
 * @returns {boolean}
 */
function toBooleanValue(value, fallback) {
  return typeof value === "boolean" ? value : fallback;
}

/**
 * @param {Record<string, unknown>} runtimeConfig
 * @returns {Record<string, unknown>}
 */
function getRuntimeBrandingSource(runtimeConfig) {
  if (isRecord(runtimeConfig.runtime_branding)) {
    return runtimeConfig.runtime_branding;
  }

  return runtimeConfig;
}

/**
 * Derives the broad CSS token set from a compact branding payload.
 * @param {Record<string, unknown>} runtimeConfig
 * @param {Record<string, string>} fallbackVariables
 * @returns {Record<string, string>}
 */
function createDerivedCssVariables(runtimeConfig, fallbackVariables) {
  const source = getRuntimeBrandingSource(runtimeConfig);
  const branding = sanitizeRecord(source.branding);
  const theme = sanitizeRecord(source.theme);
  const typography = sanitizeRecord(source.typography);
  const themeFonts = sanitizeRecord(theme.fonts);
  const colors = sanitizeRecord(theme.colors);
  const runtimeColors = sanitizeRecord(source.colors);
  const tokenGroups = sanitizeRecord(runtimeConfig.tokens);
  const tokenColors = sanitizeRecord(tokenGroups.colors);
  const content = sanitizeRecord(source.content);

  const primary = toHslChannels(
    colors.primary ?? runtimeColors.primary ?? tokenColors.primary,
    fallbackVariables["--brand-light-primary"],
  );
  const primaryStrong = toHslChannels(
    colors.primaryStrong
      ?? runtimeColors.primaryStrong
      ?? runtimeColors.primary_strong
      ?? tokenColors.primaryStrong
      ?? tokenColors.primary_strong
      ?? tokenColors.chrome?.header_bg
      ?? runtimeColors.secondary
      ?? tokenColors.secondary
      ?? colors.secondary
      ?? colors.primary,
    fallbackVariables["--brand-external-primary-hover"] ?? fallbackVariables["--brand-external-heading"],
  );
  const accent = toHslChannels(
    colors.accent ?? runtimeColors.accent ?? tokenColors.accent,
    fallbackVariables["--brand-light-accent"],
  );
  const surface = toHslChannels(
    runtimeColors.surface ?? tokenColors.surface,
    fallbackVariables["--brand-light-background"],
  );
  const panel = toHslChannels(
    runtimeColors.panel ?? tokenColors.panel,
    fallbackVariables["--brand-light-secondary"],
  );
  const mutedText = toHslChannels(
    runtimeColors.muted_text ?? tokenColors.muted_text,
    fallbackVariables["--brand-light-muted-foreground"],
  );
  const foreground = toHslChannels(
    colors.foreground ?? runtimeColors.foreground ?? tokenColors.foreground,
    fallbackVariables["--brand-light-foreground"],
  );
  const bodyFont = toStringValue(themeFonts.body ?? typography.body_font, fallbackVariables["--font-sans"] || "'Inter', system-ui, -apple-system, sans-serif");
  const displayFont = toStringValue(themeFonts.display ?? typography.heading_font ?? bodyFont, bodyFont);

  return {
    "--font-sans": bodyFont,
    "--font-display": displayFont,
    "--brand-light-background": surface,
    "--brand-light-foreground": foreground,
    "--brand-light-card": fallbackVariables["--brand-light-card"],
    "--brand-light-card-foreground": foreground,
    "--brand-light-popover": fallbackVariables["--brand-light-popover"],
    "--brand-light-popover-foreground": foreground,
    "--brand-light-primary": primary,
    "--brand-light-primary-foreground": fallbackVariables["--brand-light-primary-foreground"],
    "--brand-light-secondary": panel,
    "--brand-light-secondary-foreground": foreground,
    "--brand-light-muted": panel,
    "--brand-light-muted-foreground": mutedText,
    "--brand-light-accent": accent,
    "--brand-light-accent-foreground": fallbackVariables["--brand-light-accent-foreground"],
    "--brand-light-ring": primary,
    "--brand-light-sidebar-primary": primary,
    "--brand-light-sidebar-foreground": foreground,
    "--brand-light-sidebar-accent": panel,
    "--brand-light-sidebar-accent-foreground": foreground,
    "--brand-light-surface-glass": `${surface} / 0.82`,
    "--brand-light-gradient-primary": `linear-gradient(135deg, hsl(${primary}), hsl(${accent}))`,
    "--brand-light-gradient-subtle": `linear-gradient(135deg, hsl(${primary} / 0.08), hsl(${accent} / 0.05))`,
    "--brand-light-gradient-border": `linear-gradient(135deg, hsl(${primary} / 0.3), hsl(${accent} / 0.15))`,
    "--brand-light-info": primary,
    "--brand-dark-primary": accent,
    "--brand-dark-accent": primary,
    "--brand-dark-ring": accent,
    "--brand-dark-sidebar-primary": accent,
    "--brand-dark-info": accent,
    "--brand-dark-gradient-primary": `linear-gradient(135deg, hsl(${accent}), hsl(${primary}))`,
    "--brand-dark-gradient-subtle": `linear-gradient(135deg, hsl(${accent} / 0.16), hsl(${primary} / 0.08))`,
    "--brand-dark-gradient-border": `linear-gradient(135deg, hsl(${accent} / 0.4), hsl(${primary} / 0.18))`,
    "--brand-external-page-bg": surface,
    "--brand-external-surface": fallbackVariables["--brand-external-surface"],
    "--brand-external-surface-muted": panel,
    "--brand-external-heading": foreground,
    "--brand-external-text": mutedText,
    "--brand-external-text-muted": mutedText,
    "--brand-external-primary": primary,
    "--brand-external-primary-hover": primaryStrong,
    "--brand-external-secondary-accent": accent,
    "--brand-external-rating": accent,
    "--brand-external-rating-bg": `${accent} / 0.08`,
    "--brand-external-success": fallbackVariables["--brand-external-success"],
    "--brand-external-success-bg": fallbackVariables["--brand-external-success-bg"],
    "--brand-external-hero-bg": `linear-gradient(to bottom, hsl(${primary} / 0.04), transparent)`,
    "--brand-external-hero-badge-bg": `${primary} / 0.08`,
    "--brand-external-hero-badge-border": `${primary} / 0.15`,
    "--brand-external-hero-badge-text": primary,
    "--brand-external-hero-highlight-start": primary,
    "--brand-external-hero-highlight-end": accent,
  };
}

/**
 * @param {Record<string, unknown>} runtimeConfig
 * @returns {Partial<typeof defaultBrandingConfig>}
 */
function normalizeCompactBranding(runtimeConfig) {
  const source = getRuntimeBrandingSource(runtimeConfig);
  const branding = sanitizeRecord(source.branding);
  const theme = sanitizeRecord(source.theme);
  const content = sanitizeRecord(source.content);
  const typography = sanitizeRecord(source.typography);
  const external = sanitizeRecord(runtimeConfig.external);
  const externalHeader = sanitizeRecord(external.header);
  const externalFooter = sanitizeRecord(external.footer);

  const appName = toStringValue(
    branding.appName ?? source.brand_name ?? runtimeConfig.brand_name,
    defaultBrandingConfig.app.name,
  );
  const appSubtitle = toStringValue(
    branding.appSubtitle ?? externalHeader.subtitle,
    defaultBrandingConfig.branding.externalMarketplace.brandSubtitle,
  );
  const heroBadge = toStringValue(
    branding.heroBadge,
    `${appName} - Unified AI Platform`,
  );
  const logoGlyph = toStringValue(
    branding.logoGlyph,
    defaultBrandingConfig.branding.logoGlyph,
  );
  const logoImageUrl = toStringValue(
    branding.logoImageUrl,
    defaultBrandingConfig.branding.logoImageUrl,
  );
  const documentTitle = toStringValue(
    branding.documentTitle ?? content.page_title,
    `${appName}`,
  );
  const allowToggle = toBooleanValue(theme.allowToggle, true);
  const externalLinks = {
    privacy: "#",
    terms: "#",
    accessibility: "#",
    spanish: "#",
  };

  return {
    app: {
      ...defaultBrandingConfig.app,
      name: appName,
      brandCode: toStringValue(branding.brandCode ?? appName.toLowerCase().replace(/\s+/g, "-"), defaultBrandingConfig.app.brandCode),
    },
    branding: {
      ...defaultBrandingConfig.branding,
      heroBadge,
      logoGlyph,
      logoImageUrl,
      documentTitle,
      allowToggle,
      attributes: {
        ...defaultBrandingConfig.branding.attributes,
        "data-brand": toStringValue(branding.brandCode ?? appName.toLowerCase().replace(/\s+/g, "-"), defaultBrandingConfig.branding.attributes["data-brand"]),
      },
      cssVariables: createDerivedCssVariables(runtimeConfig, defaultBrandingConfig.branding.cssVariables),
      externalMarketplace: {
        ...defaultBrandingConfig.branding.externalMarketplace,
        brandTitle: appName,
        brandSubtitle: appSubtitle,
        supportPhone: toStringValue(externalHeader.phone, defaultBrandingConfig.branding.externalMarketplace.supportPhone),
        footerRights: toStringValue(externalFooter.rightsText, defaultBrandingConfig.branding.externalMarketplace.footerRights),
        links: {
          ...DEFAULT_EXTERNAL_LINKS,
          ...defaultBrandingConfig.branding.externalMarketplace.links,
          ...externalLinks,
        },
      },
    },
  };
}

/**
 * @param {typeof defaultBrandingConfig} baseConfig
 * @param {unknown} runtimeConfig
 * @returns {typeof defaultBrandingConfig}
 */
function mergeBrandingConfig(baseConfig, runtimeConfig) {
  if (!isRecord(runtimeConfig)) {
    return baseConfig;
  }

  const compactBranding = normalizeCompactBranding(runtimeConfig);

  const branding = isRecord(runtimeConfig.branding) ? runtimeConfig.branding : {};
  const externalMarketplace = isRecord(branding.externalMarketplace) ? branding.externalMarketplace : {};

  return {
    ...baseConfig,
    app: {
      ...baseConfig.app,
      ...sanitizeRecord(compactBranding.app),
      ...sanitizeStringRecord(runtimeConfig.app),
    },
    branding: {
      ...baseConfig.branding,
      ...sanitizeRecord(compactBranding.branding),
      ...sanitizeStringRecord(branding),
      attributes: {
        ...baseConfig.branding.attributes,
        ...sanitizeRecord(compactBranding.branding?.attributes),
        ...sanitizeStringRecord(branding.attributes),
      },
      cssVariables: {
        ...baseConfig.branding.cssVariables,
        ...sanitizeRecord(compactBranding.branding?.cssVariables),
        ...sanitizeStringRecord(branding.cssVariables),
      },
      externalMarketplace: {
        ...baseConfig.branding.externalMarketplace,
        ...sanitizeRecord(compactBranding.branding?.externalMarketplace),
        ...sanitizeStringRecord(externalMarketplace),
        links: {
          ...baseConfig.branding.externalMarketplace.links,
          ...sanitizeRecord(compactBranding.branding?.externalMarketplace?.links),
          ...sanitizeStringRecord(externalMarketplace.links),
        },
      },
    },
  };
}

/**
 * Applies sanitized branding attributes and CSS variables globally.
 * @param {typeof defaultBrandingConfig} config
 */
function applyBrandingConfig(config) {
  const root = document.documentElement;
  const { attributes = {}, cssVariables = {} } = config.branding || {};

  if (typeof config.branding?.documentTitle === "string" && config.branding.documentTitle.trim()) {
    document.title = config.branding.documentTitle.trim();
  }

  Object.entries(attributes).forEach(([key, value]) => {
    root.setAttribute(key, value);
  });

  Object.entries(cssVariables).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });
}

/**
 * Loads the runtime branding file from the deployed asset root.
 * @returns {Promise<unknown>}
 */
async function loadRuntimeBrandingConfig() {
  const response = await fetch(new URL("./config.json", window.location.href), {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Unable to load runtime config: ${response.status}`);
  }

  return response.json();
}

/**
 * @param {{ children: import("react").ReactNode }} props
 */
export function BrandingProvider({ children }) {
  const [config, setConfig] = useState(() => mergeBrandingConfig(defaultBrandingConfig, fallbackConfig));

  useEffect(() => {
    let active = true;

    loadRuntimeBrandingConfig()
      .then((runtimeConfig) => {
        if (active) {
          setConfig(mergeBrandingConfig(defaultBrandingConfig, runtimeConfig));
        }
      })
      .catch(() => {
        if (active) {
          setConfig(mergeBrandingConfig(defaultBrandingConfig, fallbackConfig));
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    applyBrandingFonts(config);
    applyBrandingConfig(config);
  }, [config]);

  const contextValue = useMemo(() => config, [config]);

  return <BrandingContext.Provider value={contextValue}>{children}</BrandingContext.Provider>;
}

/**
 * @returns {typeof defaultBrandingConfig}
 */
export function useBranding() {
  return useContext(BrandingContext);
}