import React from "react";
import brandConfig from "../../../config.json";
import localBannerAsset from "../../assets/SAP_banner.png";

const bannerSrc = brandConfig.banner_image?.src || "";
const bannerPosition = brandConfig.banner_image?.position || "top";

const bannerContainerStyle = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  pointerEvents: "none",
};

const bannerImageStyle = {
  ...bannerContainerStyle,
  objectFit: "cover",
  objectPosition: bannerPosition,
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
 * Strips any existing width/height/style on the root <svg> and forces it
 * to fill 100% of its container so the banner always covers the section
 * without cropping.
 */
function normalizeSvgBanner(svgString) {
  return svgString
    .replace(/(<svg\b[^>]*?)\s+width="[^"]*"/i, "$1")
    .replace(/(<svg\b[^>]*?)\s+height="[^"]*"/i, "$1")
    .replace(
      /(<svg\b)/i,
      `$1 width="100%" height="100%" preserveAspectRatio="xMidYMid meet"`
    );
}

/**
 * BrandBanner renders the hero section background image from config.json
 * (`banner_image` key).
 * - URL / data URI / root-relative path → <img> (objectFit: contain, no crop)
 * - Inline SVG string → full-size inline SVG (preserveAspectRatio: meet)
 * - Empty / unset → renders nothing
 *
 * Always positioned absolute to fill the parent container.
 * Rendered as the first child so all gradient overlays sit on top.
 */
export default function BrandBanner() {
  if (!bannerSrc) return null;

  if (isUrl(bannerSrc)) {
    return (
      <img
        src={bannerSrc}
        alt=""
        aria-hidden="true"
        style={bannerImageStyle}
      />
    );
  }

  if (isSvgString(bannerSrc)) {
    return (
      <span
        aria-hidden="true"
        style={{ ...bannerContainerStyle, display: "block", lineHeight: 0 }}
        dangerouslySetInnerHTML={{ __html: normalizeSvgBanner(bannerSrc) }}
      />
    );
  }

  // Non-URL, non-SVG value in config → use the locally imported banner asset
  return (
    <img
      src={localBannerAsset}
      alt=""
      aria-hidden="true"
      style={bannerImageStyle}
    />
  );
}
