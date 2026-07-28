import React from 'react';
import { AGENT_TYPES } from '@/data/marketplace.data';
import { getImage } from '../../helpers/util-common';


const AssetTypes = ({ setSelectedType, selectedType, onExploreAll }) => {

  return (
    <div className="c-rm-index__actions">
      <div className="c-rm-type">
        <div className="c-rm-type__label">
          <span className="c-rm-type__label-icon">
            <img src={getImage('type.svg')} alt="" />
          </span>
          <span className="c-rm-type__label-text">Type</span>
          <span className="c-rm-type__label-arrow icon-chevron-right"></span>
        </div>
        <nav className="c-rm-type__tabs">
          {AGENT_TYPES.map((type) => (
            <a
              key={type}
              href="javascript:;"
              onClick={() => setSelectedType(type)}
              className={`c-rm-type__tab${selectedType === type ? ' -active' : ''}`}
            >
              {type}
            </a>
          ))}
        </nav>
      </div>
      <a href="javascript:;" className="c-rm-agent__more" onClick={onExploreAll}>Explore All</a>
    </div>
  );
};

export default AssetTypes;
