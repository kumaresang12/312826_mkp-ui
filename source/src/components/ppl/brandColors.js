import brandConfig from "../../../config.json";

/** Raw values — empty string when not configured */
export const primary = brandConfig.color?.primary || "";
export const secondary = brandConfig.color?.secondary || "";

/** True only when both colors are configured */
export const hasBrandColors = Boolean(primary && secondary);

/**
 * Returns a linear-gradient string using brand colors.
 * Returns null when brand colors are not configured.
 */
export function grad(deg = 135) {
  if (!hasBrandColors) return null;
  return `linear-gradient(${deg}deg, ${primary} 0%, ${secondary} 100%)`;
}

/**
 * Same gradient but with per-stop opacity.
 * Returns null when brand colors are not configured.
 */
export function gradAlpha(deg = 90, alphaP = 1, alphaS = 1) {
  if (!hasBrandColors) return null;
  return `linear-gradient(${deg}deg, ${hexAlpha(primary, alphaP)} 0%, ${hexAlpha(secondary, alphaS)} 100%)`;
}

/** Convert a hex color + alpha [0-1] to rgba() */
function hexAlpha(hex, alpha) {
  const h = hex.replace("#", "");
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

/**
 * Convert a hex color to HSL component string "H S% L%" (no hsl() wrapper).
 * Used to set CSS custom properties like --primary that Tailwind reads as hsl(var(--primary)).
 * Returns null when hex is empty.
 */
export function hexToHslComponents(hex) {
  if (!hex) return null;
  const h = hex.replace("#", "");
  const r = parseInt(h.substring(0, 2), 16) / 255;
  const g = parseInt(h.substring(2, 4), 16) / 255;
  const b = parseInt(h.substring(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let hue = 0, sat = 0;
  const light = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    sat = light > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: hue = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: hue = ((b - r) / d + 2) / 6; break;
      case b: hue = ((r - g) / d + 4) / 6; break;
    }
  }
  return `${Math.round(hue * 360)} ${Math.round(sat * 100)}% ${Math.round(light * 100)}%`;
}
