import React from "react";
import { getImage } from "../../helpers/util-common";
import { TECHNICAL_TAB_DATA } from "@/data/marketplace.data";

const TechnicalTab = ({ activeTab }) => {
  return (
    <div
      className={`c-rm-analytics__content-wrap${activeTab === "analytics-tech" ? " -show" : ""}`}
      data-investment="analytics-tech"
    >
      <div className="c-rm-analytics__text">{TECHNICAL_TAB_DATA.introText}</div>

      <div className="c-rm-analytics__investment-progress">
        <div className="c-rm-analytics__investment-progress-header">
          <span>{TECHNICAL_TAB_DATA.progress.title}</span>
        </div>
        <div className="c-rm-analytics__investment-progress-bar">
          <div
            role="progressbar"
            style={{ width: TECHNICAL_TAB_DATA.progress.percent + "%" }}
            aria-valuenow={TECHNICAL_TAB_DATA.progress.percent}
            aria-valuemin="0"
            aria-valuemax="100"
          ></div>
        </div>
      </div>

      {TECHNICAL_TAB_DATA.steps.map((step) => (
        <div key={step.title} className="c-rm-analytics__preview">
          <div className="c-rm-analytics__preview-wrap">
            <div className="c-rm-analytics__preview-icon">
              <img
                src={getImage(TECHNICAL_TAB_DATA.stepIcon)}
                alt={TECHNICAL_TAB_DATA.stepIconAlt}
              />
            </div>
            <div className="c-rm-analytics__preview-content">
              <div className="c-rm-analytics__preview-title">{step.title}</div>
              <div className="c-rm-analytics__preview-info">{step.info}</div>
            </div>
          </div>
          <div className="c-rm-analytics__preview-duration">{step.duration}</div>
        </div>
      ))}
    </div>
  );
};

export default TechnicalTab;