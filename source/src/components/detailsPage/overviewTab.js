import React from "react";
import { getImage } from "../../helpers/util-common";
import { OVERVIEW_TAB_DATA } from "@/data/marketplace.data";

const OverviewTab = ({ activeTab }) => {
  return (
    <div
      className={`c-rm-analytics__content-wrap${activeTab === "analytics-overview" ? " -show" : ""}`}
      data-investment="analytics-overview"
    >
      <div className="c-rm-analytics__text">{OVERVIEW_TAB_DATA.introText}</div>

      <div className="c-rm-analytics__subtitle">{OVERVIEW_TAB_DATA.subtitles.capabilities}</div>

      <div className="c-rm-analytics__capabilities">
        {OVERVIEW_TAB_DATA.capabilities.map((item) => (
          <div key={item.title} className="c-rm-analytics__capability">
            <div className="c-rm-analytics__capability-icon">
              <img src={getImage(item.icon)} alt={item.alt} />
            </div>
            <div className="c-rm-analytics__capability-content">
              <div className="c-rm-analytics__capability-title">{item.title}</div>
              <div className="c-rm-analytics__capability-desc">{item.description}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="c-rm-analytics__subtitle">{OVERVIEW_TAB_DATA.subtitles.preview}</div>

      <div className="c-rm-analytics__videos">
        {OVERVIEW_TAB_DATA.previews.map((video, idx) => (
          <div key={`preview-${idx}`} className="c-rm-analytics__video">
            <video width="100%" height="100%" poster={getImage(video.poster)}>
              <source src={video.src} type={video.type} />
            </video>
            <button className="-playpause"></button>
          </div>
        ))}
      </div>

      <div className="c-rm-analytics__subtitle">{OVERVIEW_TAB_DATA.subtitles.useCases}</div>

      <div className="c-rm-analytics__usecases">
        {OVERVIEW_TAB_DATA.useCases.map((useCase) => (
          <div key={useCase} className="c-rm-analytics__usecase">
            {useCase}
          </div>
        ))}
      </div>
    </div>
  );
};

export default OverviewTab;