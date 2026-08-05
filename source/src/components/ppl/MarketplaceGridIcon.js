import React from "react";

export default function MarketplaceGridIcon({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="mpGridStroke" x1="1" y1="1" x2="15" y2="15" gradientUnits="userSpaceOnUse">
          <stop stopColor="#46AFB8" />
          <stop offset="1" stopColor="#D9A439" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1" stroke="url(#mpGridStroke)" strokeWidth="1.35" />
      <rect x="9" y="1.5" width="5.5" height="5.5" rx="1" stroke="url(#mpGridStroke)" strokeWidth="1.35" />
      <rect x="1.5" y="9" width="5.5" height="5.5" rx="1" stroke="url(#mpGridStroke)" strokeWidth="1.35" />
      <rect x="9" y="9" width="5.5" height="5.5" rx="1" stroke="url(#mpGridStroke)" strokeWidth="1.35" />
    </svg>
  );
}
