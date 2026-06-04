import React from "react";

export default function MarketplaceIcon({ className = "h-5 w-5" }) {
  return (
    <svg 
      viewBox="0 0 32 32" 
      aria-hidden="true" 
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Central Solid Circle with Inner Transparent Cutout Hole */}
      <circle cx="16" cy="16" r="6" fill="#69a896" />
      <circle cx="16" cy="16" r="1.2" fill="#ffffff" />

      {/* Top Outer Segment (Teal-Green) */}
      <circle
        cx="16"
        cy="16"
        r="11.5"
        fill="none"
        stroke="#5fa392"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeDasharray="12 72.2"
        transform="rotate(-90 16 16)"
      />

      {/* Right Outer Segment (Gold-Yellow) */}
      <circle
        cx="16"
        cy="16"
        r="11.5"
        fill="none"
        stroke="#ca9e4b"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeDasharray="12 72.2"
        transform="rotate(0 16 16)"
      />

      {/* Bottom Outer Segment (Olive-Green) */}
      <circle
        cx="16"
        cy="16"
        r="11.5"
        fill="none"
        stroke="#7fa475"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeDasharray="12 72.2"
        transform="rotate(90 16 16)"
      />

      {/* Left Outer Segment (Cyan-Blue) */}
      <circle
        cx="16"
        cy="16"
        r="11.5"
        fill="none"
        stroke="#59aaa6"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeDasharray="12 72.2"
        transform="rotate(180 16 16)"
      />
    </svg>
  );
}