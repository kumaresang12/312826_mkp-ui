import React, { useId } from "react";

export default function MarketplaceIcon({ className = "h-5 w-5" }) {
  const iconId = useId();
  const centerGradientId = `${iconId}-center`;
  const topGradientId = `${iconId}-top`;
  const rightGradientId = `${iconId}-right`;
  const bottomGradientId = `${iconId}-bottom`;
  const leftGradientId = `${iconId}-left`;

  return (
    <svg 
      viewBox="0 0 32 32" 
      aria-hidden="true" 
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={centerGradientId} x1="10" y1="10" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" style={{ stopColor: "var(--brand-primary)" }} />
          <stop offset="55%" style={{ stopColor: "var(--brand-accent)" }} />
          <stop offset="100%" style={{ stopColor: "var(--brand-secondary)" }} />
        </linearGradient>
        <linearGradient id={topGradientId} x1="16" y1="2" x2="28" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0%" style={{ stopColor: "var(--brand-primary)" }} />
          <stop offset="100%" style={{ stopColor: "var(--brand-accent)" }} />
        </linearGradient>
        <linearGradient id={rightGradientId} x1="30" y1="16" x2="16" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" style={{ stopColor: "var(--brand-accent)" }} />
          <stop offset="100%" style={{ stopColor: "var(--brand-secondary)" }} />
        </linearGradient>
        <linearGradient id={bottomGradientId} x1="16" y1="30" x2="2" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0%" style={{ stopColor: "var(--brand-secondary)" }} />
          <stop offset="100%" style={{ stopColor: "var(--brand-primary)" }} />
        </linearGradient>
        <linearGradient id={leftGradientId} x1="2" y1="16" x2="16" y2="2" gradientUnits="userSpaceOnUse">
          <stop offset="0%" style={{ stopColor: "var(--brand-primary)" }} />
          <stop offset="100%" style={{ stopColor: "var(--brand-secondary)" }} />
        </linearGradient>
      </defs>

      <circle cx="16" cy="16" r="6" fill={`url(#${centerGradientId})`} />
      <circle cx="16" cy="16" r="1.2" fill="var(--brand-secondary)" />

      <circle
        cx="16"
        cy="16"
        r="11.5"
        fill="none"
        stroke={`url(#${topGradientId})`}
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeDasharray="12 72.2"
        transform="rotate(-90 16 16)"
      />

      <circle
        cx="16"
        cy="16"
        r="11.5"
        fill="none"
        stroke={`url(#${rightGradientId})`}
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeDasharray="12 72.2"
        transform="rotate(0 16 16)"
      />

      <circle
        cx="16"
        cy="16"
        r="11.5"
        fill="none"
        stroke={`url(#${bottomGradientId})`}
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeDasharray="12 72.2"
        transform="rotate(90 16 16)"
      />

      <circle
        cx="16"
        cy="16"
        r="11.5"
        fill="none"
        stroke={`url(#${leftGradientId})`}
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeDasharray="12 72.2"
        transform="rotate(180 16 16)"
      />
    </svg>
  );
}