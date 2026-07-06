import React from "react";
import brandConfig from "../../../config.json";
import AccentureMark from "./AccentureMark";

const brandLogo = brandConfig.brand_logo?.src || "";

// Must always match AccentureMark's built-in h-[22px] w-[22px]
const LOGO_PX = 40;

const fixedSizeStyle = {
  width: LOGO_PX,
  height: LOGO_PX,
  flexShrink: 0,
  display: "inline-block",
};

function isUrl(value) {
  return (
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("data:") ||
    value.startsWith("/")
  );
}

function isSvgString(value) {
  return value.trimStart().startsWith("<svg");
}

/**
 * Strips any existing width/height attributes from the root <svg> element
 * and replaces them with the target pixel size so the SVG always renders
 * at exactly LOGO_PX × LOGO_PX regardless of what the string contains.
 */
function normalizeSvgSize(svgString, px) {
  return svgString
    .replace(/(<svg\b[^>]*?)\s+width="[^"]*"/i, "$1")
    .replace(/(<svg\b[^>]*?)\s+height="[^"]*"/i, "$1")
    .replace(/(<svg\b)/i, `$1 width="${px}" height="${px}"`);
}

/**
 * BrandLogo renders the brand logo from config.json (`brand_logo` key).
 * - URL / data URI / root-relative path → <img>
 * - Inline SVG string → normalized and rendered inline
 * - Empty / unset → falls back to the default <AccentureMark>
 *
 * Size is always locked to 22×22 px to match AccentureMark.
 * Pass `className` for any additional styling (colour, margin, etc.) —
 * it does NOT affect dimensions.
 */
export default function BrandLogo({ className }) {
  if (brandLogo) {
    if (isUrl(brandLogo)) {
      return (
        <img
          src={brandLogo}
          alt="Brand logo"
          aria-hidden="true"
          className={className}
          style={{ ...fixedSizeStyle, objectFit: "contain" }}
        />
      );
    }

    if (isSvgString(brandLogo)) {
      return (
        <span
          aria-hidden="true"
          className={className}
          style={{ ...fixedSizeStyle, lineHeight: 0 }}
          dangerouslySetInnerHTML={{ __html: normalizeSvgSize(brandLogo, LOGO_PX) }}
        />
      );
    }
  }

  return <AccentureMark />;
}
