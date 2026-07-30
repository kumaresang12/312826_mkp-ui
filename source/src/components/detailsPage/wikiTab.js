import React, { useState } from "react";

const WikiTab = ({ activeTab }) => {
  const [openSections, setOpenSections] = useState({
    overview: true,
    architecture: true,
    useCases: false,
    dataSources: false,
    limitations: false,
  });

  const toggleSection = (section) => {
    setOpenSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  return (
    <div
      className={`c-rm-analytics__content-wrap${activeTab === "analytics-wiki" ? " -show" : ""}`}
      data-investment="analytics-wiki"
    >
      <div className="c-rm-analytics__text">
        Knowledge base for Holiday Information Agent
      </div>

      <div className="c-accordion c-rm-analytics__accordion">
        <a
          href="javascript:;"
          role="button"
          className="c-collapse"
          aria-expanded={openSections.overview}
          aria-controls="info-overview"
          onClick={(event) => {
            event.preventDefault();
            toggleSection("overview");
          }}
        >
          <div className="c-collapse__inner">
            <span className="-title">Overview</span>
          </div>
        </a>
        <div
          id="info-overview"
          className={`-collapse${openSections.overview ? " -show" : ""}`}
        >
          <div className="c-accordion__container">
            <p>
              AI agent for HR and Employee Experience teams that provides accurate
              holiday and calendar information by aggregating regional calendars,
              company policies, and historical records.
            </p>
          </div>
        </div>
      </div>

      <div className="c-accordion c-rm-analytics__accordion">
        <a
          href="javascript:;"
          role="button"
          className="c-collapse"
          aria-expanded={openSections.architecture}
          aria-controls="info-arc"
          onClick={(event) => {
            event.preventDefault();
            toggleSection("architecture");
          }}
        >
          <div className="c-collapse__inner">
            <span className="-title">Architecture</span>
          </div>
        </a>
        <div
          id="info-arc"
          className={`-collapse${openSections.architecture ? " -show" : ""}`}
        >
          <div className="c-accordion__container">
            <p>Content will be published soon</p>
          </div>
        </div>
      </div>

      <div className="c-accordion c-rm-analytics__accordion">
        <a
          href="javascript:;"
          role="button"
          className="c-collapse"
          aria-expanded={openSections.useCases}
          aria-controls="info-case"
          onClick={(event) => {
            event.preventDefault();
            toggleSection("useCases");
          }}
        >
          <div className="c-collapse__inner">
            <span className="-title">Use Cases</span>
          </div>
        </a>
        <div
          id="info-case"
          className={`-collapse${openSections.useCases ? " -show" : ""}`}
        >
          <div className="c-accordion__container">
            <p>Content will be published soon</p>
          </div>
        </div>
      </div>

      <div className="c-accordion c-rm-analytics__accordion">
        <a
          href="javascript:;"
          role="button"
          className="c-collapse"
          aria-expanded={openSections.dataSources}
          aria-controls="info-data"
          onClick={(event) => {
            event.preventDefault();
            toggleSection("dataSources");
          }}
        >
          <div className="c-collapse__inner">
            <span className="-title">Data Sources</span>
          </div>
        </a>
        <div
          id="info-data"
          className={`-collapse${openSections.dataSources ? " -show" : ""}`}
        >
          <div className="c-accordion__container">
            <p>Content will be published soon</p>
          </div>
        </div>
      </div>

      <div className="c-accordion c-rm-analytics__accordion">
        <a
          href="javascript:;"
          role="button"
          className="c-collapse"
          aria-expanded={openSections.limitations}
          aria-controls="info-limit"
          onClick={(event) => {
            event.preventDefault();
            toggleSection("limitations");
          }}
        >
          <div className="c-collapse__inner">
            <span className="-title">Limitations</span>
          </div>
        </a>
        <div
          id="info-limit"
          className={`-collapse${openSections.limitations ? " -show" : ""}`}
        >
          <div className="c-accordion__container">
            <p>Content will be published soon</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WikiTab;