import React from 'react';
import { getImage } from '../../helpers/util-common';
import { TECH_DOCS_TAB_DATA } from '@/data/marketplace.data';

const DocsTab = ({ activeTab }) => {
  return (
    <div
      className={`c-rm-analytics__content-wrap${activeTab === 'analytics-docs' ? ' -show' : ''}`}
      data-investment="analytics-docs"
    >
      <div className="c-rm-analytics__text">{TECH_DOCS_TAB_DATA.introText}</div>

      <div className="c-rm-analytics__docs-cards">
        {TECH_DOCS_TAB_DATA.cards.map((card) => (
          <div key={card.title} className="c-rm-analytics__docs-card">
            <div className="c-rm-analytics__docs-card-header">
              <div className="c-rm-analytics__docs-card-icon">
                <img src={getImage(card.icon, 'detail_page')} alt={card.iconAlt} />
              </div>
              <div className="c-rm-analytics__docs-card-title">{card.title}</div>
            </div>
            <div className="c-rm-analytics__docs-card-body">
              <div className="c-rm-analytics__docs-card-desc">{card.description}</div>
              <div className="c-rm-analytics__docs-card-status">
                <img src={getImage(TECH_DOCS_TAB_DATA.statusIcon)} alt={TECH_DOCS_TAB_DATA.statusAlt} />
                {TECH_DOCS_TAB_DATA.statusText}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DocsTab;