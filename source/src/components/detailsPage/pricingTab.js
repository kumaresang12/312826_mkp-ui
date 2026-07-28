import React from "react";
import { getImage } from "../../helpers/util-common";
import { PRICING_TAB_DATA } from "@/data/marketplace.data";

const PricingTab = ({ activeTab }) => {
  return (
    <div
      className={
        "c-rm-analytics__content-wrap" +
        (activeTab === "analytics-price" ? " -show" : "")
      }
      data-investment="analytics-price"
    >
      <div className="c-rm-analytics__price">
        <div className="c-rm-analytics__price-left">
          <div className="c-rm-analytics__price-cards">
            {PRICING_TAB_DATA.cards.map((card) => (
              <div key={card.label} className="c-rm-analytics__price-card">
                <div className="c-rm-analytics__price-card-label">{card.label}</div>
                <div className="c-rm-analytics__price-card-value">{card.value}</div>
              </div>
            ))}
          </div>

          <div className="c-rm-analytics__price-tier">
            <div className="c-rm-analytics__price-tier-title">
              {PRICING_TAB_DATA.tier.title}
            </div>
            <div className="c-rm-analytics__price-tier-features">
              {PRICING_TAB_DATA.tier.features.map((feature) => (
                <div key={feature} className="c-rm-analytics__price-tier-feature">
                  <img
                    src={getImage(PRICING_TAB_DATA.tier.featureIcon)}
                    alt={PRICING_TAB_DATA.tier.featureAlt}
                  />
                  {feature}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="c-rm-analytics__price-right">
          <div className="c-rm-analytics__price-breakdown-title">
            {PRICING_TAB_DATA.breakdown.title}
          </div>
          <div className="c-rm-analytics__price-breakdown">
            {PRICING_TAB_DATA.breakdown.items.map((item) => (
              <div key={item.label} className="c-rm-analytics__price-breakdown-item">
                <div className="c-rm-analytics__price-breakdown-header">
                  <div className="c-rm-analytics__price-breakdown-label">{item.label}</div>
                  <div className="c-rm-analytics__price-breakdown-value">{item.valueText}</div>
                </div>
                <div className="c-rm-analytics__investment-progress-bar">
                  <div
                    role="progressbar"
                    style={{ width: item.progress + "%" }}
                    aria-valuenow={item.progress}
                    aria-valuemin="0"
                    aria-valuemax="100"
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PricingTab;