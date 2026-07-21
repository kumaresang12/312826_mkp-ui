import React, { useState } from 'react';
import { BANNER_PROMPTS } from '@/data/marketplace.data';
import { getImage } from '../../helpers/util-common';

const Banner = ({ onSearch, onPromptClick }) => {
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = () => {
    onSearch?.(searchQuery);
  };

  return (
    <div className="c-rm-banner">
      <div className="app-container">
        <div className="c-rm-banner__content">
          <div className="c-rm-banner__chip">AI Agent Marketplace</div>
          <div className="c-rm-banner__title">
            <span className="-bold">Discover enterprise-ready</span>
            <br />
            <span className="-grad">Agents,</span> Workflows and MCP's, all in one place
          </div>
          <div className="c-rm-banner__text">
            Agent Marketplace is your place to discover, activate, and manage trusted agents, MCP and
            skills across Accenture
          </div>
          <div className="c-rm-banner__usercase">
            <div className="c-rm-banner__search">
              <a href="javascript:;" className="c-rm-banner__search-icon">
                <img src={getImage('search.svg')} alt="Search" />
              </a>
              <input
                type="text"
                placeholder="Search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="c-rm-banner__search-input"
              />
            </div>
          </div>
          <div className="c-rm-banner__prompts">
            {BANNER_PROMPTS.map((prompt, idx) => (
              <a
                key={idx}
                href="javascript:;"
                onClick={() => onPromptClick?.(prompt)}
                className="c-rm-banner__prompt"
              >
                <img src={getImage('ai.svg')} alt="AI" />
                {prompt}
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Banner;
