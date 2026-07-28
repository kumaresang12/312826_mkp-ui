import React, { useMemo, useState } from 'react';
import { AGENT_TYPES, FEATURED_AGENTS } from '@/data/marketplace.data';
import AssetCard from './assetCard';
import { getImage } from '../../helpers/util-common';
import { useNavigate } from 'react-router-dom';

const AssetTypes = ({ agents = FEATURED_AGENTS }) => {
  const [selectedType, setSelectedType] = useState('All');
  const navigate = useNavigate();

  const handleExploreAll = (explore) => {
    explore.preventDefault();
    navigate('/explore-all');
  }

  const filteredAgents = useMemo(() => {
    if (selectedType === 'All') return agents;
    return agents.filter((agent) => agent.type === selectedType);
  }, [selectedType, agents]);

  return (
    <>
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
        <a href="javascript:;" className="c-rm-agent__more" onClick={handleExploreAll}>Explore All</a>

      </div>

    </>
  );
};

export default AssetTypes;