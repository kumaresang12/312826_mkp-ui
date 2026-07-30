import React, { useMemo, useState } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  ASSET_TYPES,
  MAX_ASSETS_PER_PAGE,
  DEFAULT_QUERY_VARIABLES,
  MCP_QUERY_VARIABLES,
  buildAssetsByType,
  createBalancedAssets,
} from '@/data/marketplace.data';
import { useNavigate } from 'react-router-dom';
import { fetchAgentQuery, fetchMCPsQuery, fetchSkillsQuery } from '@/helpers/GraphQL/Queries';
import AssetCard from './assetCard';
import { getImage } from '../../helpers/util-common';

const AssetTypes = () => {
  const [selectedType, setSelectedType] = useState('All');
  const navigate = useNavigate();

  const handleExploreAll = (event) => {
    event.preventDefault();
    navigate('/explore-all', { state: { selectedType } });
  };

  const {
    data: agentResponse,
    loading: loadingAgents,
    error: agentError,
  } = useQuery(fetchAgentQuery, {
    variables: DEFAULT_QUERY_VARIABLES,
    fetchPolicy: 'network-only',
    nextFetchPolicy: 'cache-first',
  });

  const {
    data: mcpResponse,
    loading: loadingMcps,
    error: mcpError,
  } = useQuery(fetchMCPsQuery, {
    variables: MCP_QUERY_VARIABLES,
    fetchPolicy: 'network-only',
    nextFetchPolicy: 'cache-first',
  });

  const {
    data: skillsResponse,
    loading: loadingSkills,
    error: skillsError,
  } = useQuery(fetchSkillsQuery, {
    variables: DEFAULT_QUERY_VARIABLES,
    fetchPolicy: 'network-only',
    nextFetchPolicy: 'cache-first',
  });

  const assetsByType = useMemo(() => {
    return buildAssetsByType({
      agentResponse,
      mcpResponse,
      skillsResponse,
    });
  }, [agentResponse, mcpResponse, skillsResponse]);

  const allAssets = useMemo(() => {
    return [
      ...assetsByType.Agent,
      ...assetsByType.MCP,
      ...assetsByType.Skills,
    ];
  }, [assetsByType]);

  const filteredAssets = useMemo(() => {
    if (selectedType === 'All') {
      return allAssets;
    }

    if (selectedType === 'Workflows') {
      return [];
    }

    const selectedAssets = assetsByType[selectedType] || [];
    return selectedAssets.filter((asset) => asset.type === selectedType);
  }, [selectedType, allAssets, assetsByType]);

  const visibleAssets = useMemo(() => {
    if (selectedType === 'All') {
      return createBalancedAssets(assetsByType.Agent, assetsByType.MCP, assetsByType.Skills, MAX_ASSETS_PER_PAGE);
    }

    if (selectedType === 'Workflows') {
      return [];
    }

    return filteredAssets.slice(0, MAX_ASSETS_PER_PAGE);
  }, [selectedType, filteredAssets, assetsByType]);

  const isLoading = loadingAgents || loadingMcps || loadingSkills;
  const errorMessage = agentError?.message || mcpError?.message || skillsError?.message;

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
            {ASSET_TYPES.map((type) => (
              <a
                key={type}
                href="#"
                onClick={(event) => {
                  event.preventDefault();
                  setSelectedType(type);
                }}
                className={`c-rm-type__tab${selectedType === type ? ' -active' : ''}`}
              >
                {type}
              </a>
            ))}
          </nav>
        </div>
        <a href="javascript:;" className="c-rm-agent__more" onClick={handleExploreAll}>Explore All</a>

      </div>
      <div className="c-rm-index__cards">
        {isLoading ? (
          <div className="c-rm-empty-state">Loading assets...</div>
        ) : errorMessage ? (
          <div className="c-rm-empty-state">Unable to load assets: {errorMessage}</div>
        ) : visibleAssets.length > 0 ? (
          visibleAssets.map((asset) => (
            <AssetCard
              key={asset.stableCardKey || `${asset.type}|${String(asset.id)}|${asset.title}`}
              asset={asset}
            />
          ))
        ) : (
          <div className="c-rm-empty-state">
            No Assets Available
          </div>
        )}
      </div>
    </>
  );
};

export default AssetTypes;