import React, { useState, useEffect } from "react";
import brandConfig from "../../../config.js";

const bannerContainerStyle = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  pointerEvents: "none",
};

// bannerImageStyle is intentionally computed inside the component (below)
// because it depends on bannerPosition which comes from the live config.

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
  // Re-render whenever brand config is updated at runtime (e.g. after first login sets cookies).
  const [, setBrandVersion] = useState(0);
  useEffect(() => {
    const handler = () => setBrandVersion((v) => v + 1);
    window.addEventListener("brandConfigUpdated", handler);
    return () => window.removeEventListener("brandConfigUpdated", handler);
  }, []);

  // Read from the live singleton on every render — not module-level constants.
  const bannerSrc = brandConfig.banner_image?.src || "";
  const bannerPosition = brandConfig.banner_image?.position || "top";
  const bannerImageStyle = {
    ...bannerContainerStyle,
    objectFit: "cover",
    objectPosition: bannerPosition,
  };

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

  return null;
}
