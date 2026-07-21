import React from "react";

const DetailsHeader = ({
  title = "Accounts Payable Analytics",
  description = "Holiday Information Agent is an enterprise-grade AI agent designed to help HR teams and",
  category = "Protection Relays",
  rating = "4.0",
  provider = "Microsoft",
  version = "v1.2",
}) => {
  return (
    <>
      <div className="c-rm-analytics__back">
        <a href="javascript:;" className="">
          <img src="../assets/rm/images/analytics/back.svg" alt="Back" />
        </a>
        <span>Agent Details</span>
      </div>

      <div className="c-rm-analytics__title">{title}</div>

      <div className="c-rm-analytics__info">
        {description} <a href="javascript:;">see more</a>
      </div>

      <div className="c-rm-analytics__values">
        <div className="c-rm-analytics__chip">{category}</div>
        <div className="c-rm-analytics__value">
          <img src="../assets/rm/images/analytics/star.svg" alt="Star" />
          {rating}
        </div>
        <div className="c-rm-analytics__value">
          {provider} • {version}
        </div>
        <div className="c-rm-analytics__value -green">
          <img src="../assets/rm/images/analytics/check.svg" alt="Verified" />
          Verified
        </div>
        <div className="c-rm-analytics__value -green">
          <img src="../assets/rm/images/analytics/lock.svg" alt="Secured" />
          Secured
        </div>
        <div className="c-rm-analytics__value -green">
          <img src="../assets/rm/images/analytics/shield.svg" alt="NHSE Compliant" />
          NHSE Compliant
        </div>
      </div>

      <div className="c-rm-analytics__links">
        <a href="javascript:;" className="c-rm-analytics__link -active" data-ilink="analytics-overview">
          Overview
        </a>
        <a href="javascript:;" className="c-rm-analytics__link" data-ilink="analytics-roi">
          ROI & Value
        </a>
        <a href="javascript:;" className="c-rm-analytics__link" data-ilink="analytics-price">
          Pricing
        </a>
        <a href="javascript:;" className="c-rm-analytics__link" data-ilink="analytics-tech">
          Technical
        </a>
        <a href="javascript:;" className="c-rm-analytics__link" data-ilink="analytics-compliance">
          Compliance
        </a>
        <a href="javascript:;" className="c-rm-analytics__link" data-ilink="analytics-wiki">
          Wiki
        </a>
        <a href="javascript:;" className="c-rm-analytics__link" data-ilink="analytics-docs">
          Tech Docs
        </a>
      </div>
    </>
  );
};

export default DetailsHeader;