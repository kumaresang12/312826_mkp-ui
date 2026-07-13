import React, { useState } from "react";

export default function CollapsibleIntegrationSection({ 
  title, 
  subtitle, 
  children,
  defaultExpanded = false,
  disabled = false,
}) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const toggleExpanded = () => {
    if (disabled) return;
    setIsExpanded(!isExpanded);
  };

  return (
    <div className="settings-integration-section">
      <button
        type="button"
        className="settings-integration-section-header"
        onClick={toggleExpanded}
        aria-expanded={isExpanded}
        disabled={disabled}
        aria-disabled={disabled}
      >
        <div className="settings-integration-section-title-group">
          <h3 className="settings-integration-section-title">{title}</h3>
          {subtitle && (
            <p className="settings-integration-section-subtitle">{subtitle}</p>
          )}
        </div>
        <div className={`settings-integration-section-chevron ${isExpanded && !disabled ? "is-expanded" : ""}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </div>
      </button>

      {isExpanded && !disabled && (
        <div className="settings-integration-section-content">
          {children}
        </div>
      )}
    </div>
  );
}

 