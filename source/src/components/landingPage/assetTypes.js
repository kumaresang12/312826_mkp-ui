import React, { useMemo, useState } from 'react';
import { AGENT_TYPES, FEATURED_AGENTS } from '@/data/marketplace.data';
import AssetCard from './assetCard';
import { getImage } from '../../helpers/util-common';

const AssetTypes = ({ agents = FEATURED_AGENTS }) => {
  const [selectedType, setSelectedType] = useState('All');

  const filteredAgents = useMemo(() => {
    if (selectedType === 'All') return agents;
    return agents.filter((agent) => agent.type === selectedType);
  }, [selectedType, agents]);

  return (
    <>
      <div className="c-rm-index__title -features">Featured AI Agents & Tools</div>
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
        <a href="javascript:;" className="c-rm-agent__more">Explore All</a>
      </div>
      <div className="c-rm-index__cards">
        {filteredAgents.map((agent) => (
          <AssetCard key={agent.id} agent={agent} />
        ))}
      </div>
    </>
  );
};

export default AssetTypes;
