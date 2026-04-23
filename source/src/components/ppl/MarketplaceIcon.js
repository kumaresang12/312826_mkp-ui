import React from "react";

export default function MarketplaceIcon({ className = "h-5 w-5" }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <circle cx="16" cy="16" r="3.6" fill="#d0ad4e" />
      <circle
        cx="16"
        cy="16"
        r="11"
        fill="none"
        stroke="#d0ad4e"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeDasharray="11.5 57.6"
        transform="rotate(-88 16 16)"
      />
      <circle
        cx="16"
        cy="16"
        r="11"
        fill="none"
        stroke="#9abc72"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeDasharray="11.5 57.6"
        transform="rotate(2 16 16)"
      />
      <circle
        cx="16"
        cy="16"
        r="11"
        fill="none"
        stroke="#67bbb8"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeDasharray="11.5 57.6"
        transform="rotate(92 16 16)"
      />
      <circle
        cx="16"
        cy="16"
        r="11"
        fill="none"
        stroke="#6abec8"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeDasharray="11.5 57.6"
        transform="rotate(182 16 16)"
      />
    </svg>
  );
}