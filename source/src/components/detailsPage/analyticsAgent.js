import React from "react";
import { getImage } from "../../helpers/util-common";
import { ANALYTICS_AGENT_DATA } from "@/data/marketplace.data";

const AnalyticsAgent = () => {
  return (
    <div className="c-rm-analytics__agent">
      <div className="c-rm-analytics__agent-section">
        <div className="c-rm-analytics__agent-body">
          <div className="c-rm-analytics__agent-run">
            {ANALYTICS_AGENT_DATA.pricing.perRunLabel}{" "}
            <span>{ANALYTICS_AGENT_DATA.pricing.perRunValue}</span>
          </div>
          <div className="c-rm-analytics__agent-cost">
            {ANALYTICS_AGENT_DATA.pricing.monthlyCostLabel}{" "}
            <span>{ANALYTICS_AGENT_DATA.pricing.monthlyCostValue}</span>
          </div>
          <a href="javascript:;" className="c-rm-marketplace__btn -primary -lg">
            {ANALYTICS_AGENT_DATA.pricing.runButtonText}
            <i className="icon-chevron-right"></i>
          </a>
        </div>
      </div>

      <div className="c-rm-analytics__agent-section">
        <div className="c-rm-analytics__agent-title">
          {ANALYTICS_AGENT_DATA.roiSummary.title}
        </div>
        <div className="c-rm-analytics__agent-body">
          {ANALYTICS_AGENT_DATA.roiSummary.metrics.map((metric) => (
            <div key={metric.label} className="c-rm-analytics__agent-value">
              <div className="-label">
                <img src={getImage(metric.icon, 'detail_page')} alt={metric.alt} />
                {metric.label}
              </div>
              <span className={metric.valueClass ? `-value ${metric.valueClass}` : "-value"}>
                {metric.value}
                {metric.unit ? <span className="-unit"> {metric.unit}</span> : null}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="c-rm-analytics__agent-section">
        <div className="c-rm-analytics__agent-title">
          {ANALYTICS_AGENT_DATA.integrations.title}
        </div>
        <div className="c-rm-analytics__agent-body">
          <div className="c-rm-analytics__agent-chips">
            {ANALYTICS_AGENT_DATA.integrations.chips.map((chip) => (
              <span key={chip} className="c-rm-analytics__agent-chip">
                {chip}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsAgent;