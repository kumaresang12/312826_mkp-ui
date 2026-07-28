import React from 'react';
import { BANNER_PROMPTS } from '@/data/marketplace.data';
import { getImage } from '../../helpers/util-common';
import SearchTab from '../../shared-components/layout/searchTab';


const Banner = ({ onSearch, onPromptClick }) => {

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
            <SearchTab onSearch={onSearch} />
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
