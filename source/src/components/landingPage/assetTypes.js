import React, { useMemo, useState } from 'react';
import { useQuery } from '@apollo/client/react';
import { ASSET_TYPES } from '@/data/marketplace.data';
import {
  fetchAgentQuery,
  fetchMCPsQuery,
  fetchSkillsQuery,
} from '@/helpers/GraphQL/Queries';
import AssetCard from './assetCard';
import { getImage } from '../../helpers/util-common';
import { useNavigate } from 'react-router-dom';

const MAX_VISIBLE_ASSETS = 6;
const navigate = useNavigate();
const handleExploreAll = (explore) => {
  explore.preventDefault();
  navigate('/explore-all');
}

const STATIC_ASSET_FIELDS = {
  category: 'General',
  source: 'SAP',
  version: 'v1.2',
  rating: 4.0,
  isSecured: true,
  isVerified: true,
  trend: null,
};

const DEFAULT_QUERY_VARIABLES = {
  lang: 'en',
  page: null,
  limit: null,
  catalogId: null,
  catalogDataId: null,
  audience: null,
  assetIds: null,
};

const MCP_QUERY_VARIABLES = {
  lang: 'en',
  page: null,
  limit: null,
  assetId: null,
  assetIds: null,
  catalogId: null,
  catalogDataId: null,
};

const normalizeApiData = (rawData) => {
  if (!rawData) {
    return [];
  }

  if (Array.isArray(rawData)) {
    return rawData;
  }

  if (typeof rawData === 'string') {
    try {
      const parsed = JSON.parse(rawData);
      return normalizeApiData(parsed);
    } catch (error) {
      return [];
    }
  }

  if (Array.isArray(rawData?.data)) {
    return rawData.data;
  }

  if (Array.isArray(rawData?.items)) {
    return rawData.items;
  }

  return [];
};

const normalizeTypeLabel = (value) => {
  if (!value || typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim().toLowerCase();

  if (normalized === 'agent' || normalized === 'agents') {
    return 'Agent';
  }

  if (normalized === 'mcp' || normalized === 'mcps' || normalized.includes('mcp')) {
    return 'MCP';
  }

  if (normalized === 'skill' || normalized === 'skills') {
    return 'Skills';
  }

  if (normalized === 'workflow' || normalized === 'workflows') {
    return 'Workflows';
  }

  return null;
};

const inferAssetType = (item) => {
  const title = String(item?.name || item?.title || item?.assetName || '').toLowerCase();

  // Title keywords have highest priority to avoid misclassified API records leaking into wrong tabs.
  if (title.includes('mcp')) {
    return 'MCP';
  }
  if (title.includes('workflow')) {
    return 'Workflows';
  }
  if (title.includes('skill')) {
    return 'Skills';
  }
  if (title.includes('agent')) {
    return 'Agent';
  }

  const typeCandidates = [
    item?.type,
    item?.assetType,
    item?.asset_type,
    item?.assetCategory,
    item?.category,
    item?.entityType,
    item?.templateType,
  ];

  for (const candidate of typeCandidates) {
    const normalized = normalizeTypeLabel(candidate);
    if (normalized) {
      return normalized;
    }
  }

  return null;
};

const mapToAssetCardModel = (items, sourceType) => {
  return items.map((item, index) => {
    const inferredType = inferAssetType(item);
    const resolvedType = inferredType || (sourceType === 'SkillsAPI' ? 'Skills' : null);
    const title = item?.name || item?.title || item?.assetName || 'Untitled Asset';
    const rawId = item?.asset_id || item?.assetId || item?.id || index;
    const stableCardKey = `${sourceType}|${String(rawId)}|${String(title).trim().toLowerCase()}`;

    return {
      id: item?.id || item?.assetId || item?.asset_id || `asset-${index}`,
      stableCardKey,
      title,
      description:
        item?.description || item?.shortDescription || item?.desc || 'No description available.',
      type: resolvedType,
      inferredType: resolvedType,
      ...STATIC_ASSET_FIELDS,
    };
  });
};

const createBalancedAssets = (agents, mcps, skills, maxVisible = MAX_VISIBLE_ASSETS) => {
  const pools = [agents, mcps, skills];
  const pointers = [0, 0, 0];
  const mixed = [];

  while (mixed.length < maxVisible) {
    let addedInCycle = false;

    for (let i = 0; i < pools.length && mixed.length < maxVisible; i += 1) {
      if (pointers[i] < pools[i].length) {
        mixed.push(pools[i][pointers[i]]);
        pointers[i] += 1;
        addedInCycle = true;
      }
    }

    if (!addedInCycle) {
      break;
    }
  }

  return mixed;
};

const AssetTypes = () => {
  const [selectedType, setSelectedType] = useState('All');
  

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
    const queryAgentAssets = mapToAssetCardModel(normalizeApiData(agentResponse?.fetchAgents?.data), 'AgentAPI');
    const queryMcpAssets = mapToAssetCardModel(normalizeApiData(mcpResponse?.fetchMCPs?.data), 'MCPAPI');
    const querySkillAssets = mapToAssetCardModel(normalizeApiData(skillsResponse?.fetchSkills?.data), 'SkillsAPI');

    const bucketed = {
      Agent: [],
      MCP: [],
      Skills: [],
      Workflows: [],
    };

    const dedupe = new Set();
    const allFetchedAssets = [...queryAgentAssets, ...queryMcpAssets, ...querySkillAssets];

    allFetchedAssets.forEach((asset) => {
      const normalizedTitle = String(asset.title || '').trim().toLowerCase();
      const normalizedDescription = String(asset.description || '').trim().toLowerCase();
      const key = normalizedTitle || `${normalizedDescription}|${String(asset.id)}`;
      if (dedupe.has(key)) {
        return;
      }

      dedupe.add(key);
      const bucketType = asset.inferredType || asset.type;

      if (bucketed[bucketType]) {
        bucketed[bucketType].push({ ...asset, type: bucketType });
      }
    });

    return {
      Agent: bucketed.Agent,
      MCP: bucketed.MCP,
      Skills: bucketed.Skills,
      Workflows: bucketed.Workflows,
    };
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
      return createBalancedAssets(assetsByType.Agent, assetsByType.MCP, assetsByType.Skills);
    }

    if (selectedType === 'Workflows') {
      return [];
    }

    return filteredAssets.slice(0, MAX_VISIBLE_ASSETS);
  }, [selectedType, filteredAssets, assetsByType]);

  const isLoading = loadingAgents || loadingMcps || loadingSkills;
  const errorMessage = agentError?.message || mcpError?.message || skillsError?.message;

  return (
    <>
      <div className="c-rm-index__title -features">Featured Assets</div>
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
        <a href="javascript:;" className="c-rm-agent__more">Explore All</a>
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
