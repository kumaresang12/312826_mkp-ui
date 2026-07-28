import React from "react";
import { COMPLIANCE_TAB_DATA } from "@/data/marketplace.data";

const ComplianceTab = ({ activeTab }) => {
  return (
    <div
      className={`c-rm-analytics__content-wrap${
        activeTab === "analytics-compliance" ? " -show" : ""
      }`}
      data-investment="analytics-compliance"
    >
      <div className="c-rm-analytics__text">{COMPLIANCE_TAB_DATA.introText}</div>

      <div className="c-rm-analytics__investment-cards -compliance">
        {COMPLIANCE_TAB_DATA.summaryCards.map((card, idx) => (
          <div
            key={`${card.label}-${idx}`}
            className={`c-rm-analytics__investment-card${
              card.variant === "roi" ? " -roi" : ""
            }`}
          >
            <div className="c-rm-analytics__investment-card-value">{card.value}</div>
            <div className="c-rm-analytics__investment-card-label">{card.label}</div>
          </div>
        ))}
      </div>

      <div className="c-rm-analytics__investment-table">
        <table>
          <thead>
            <tr>
              {COMPLIANCE_TAB_DATA.table.headers.map((header) => (
                <th key={header}>{header}</th>
              ))}
            </tr>
          </thead>

          <tbody>
            {COMPLIANCE_TAB_DATA.table.rows.map((row) => (
              <tr key={row.check}>
                <td>{row.check}</td>
                <td>
                  <span className={row.statusClass || ""}>{row.status}</span>
                </td>
                <td>{row.standardVersion}</td>
                <td>{row.lastAudit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ComplianceTab;