import React from "react";

export default function AccentureMark({ className = "h-[22px] w-[22px]" }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="ppl-accenture-mark-top" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#c100ff" />
          <stop offset="55%" stopColor="#a400ff" />
          <stop offset="100%" stopColor="#8b1eff" />
        </linearGradient>
        <linearGradient id="ppl-accenture-mark-bottom" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ad00ff" />
          <stop offset="60%" stopColor="#8200d8" />
          <stop offset="100%" stopColor="#5e0fa9" />
        </linearGradient>
      </defs>
      <polygon points="8,6 8,20 56,39 56,25" fill="url(#ppl-accenture-mark-top)" />
      <polygon points="8,58 8,44 56,25 56,39" fill="url(#ppl-accenture-mark-bottom)" />
    </svg>
  );
}
