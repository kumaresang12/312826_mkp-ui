import React, { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useQuery } from '@apollo/client/react';
import FilterPart from './filterPart.js';
import {
    ASSET_TYPES,
    MAX_ASSETS_PER_PAGE,
    DEFAULT_QUERY_VARIABLES,
    MCP_QUERY_VARIABLES,
    buildAssetsByType,
    getAssetsForType,
    paginateAssets,
} from '@/data/marketplace.data';
import SearchTab from '../../shared-components/layout/searchTab.js';
import AssetCard from '../../shared-components/layout/assetCard.js';
import Header from '@/shared-components/layout/Header';
import Sidebar from '@/shared-components/layout/Sidebar';
import SubBar from '@/shared-components/layout/SubBar';
import { getImage } from '../../helpers/util-common';
import { fetchAgentQuery, fetchMCPsQuery, fetchSkillsQuery } from '@/helpers/GraphQL/Queries';

const ExploreAll = () => {
    const location = useLocation();
    const [subBarOpen, setSubBarOpen] = useState(true);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [selectedType, setSelectedType] = useState(location?.state?.selectedType || 'All');
    const [page, setPage] = useState(1);
    const [breadcrumb, setBreadcrumb] = useState(['PPL Functions']);

    const handleThemeToggle = () => {
        setIsDarkMode(!isDarkMode);
        document.documentElement.classList.toggle('dark', !isDarkMode);
    };

    const handleSidebarItemClick = (item) => {
        console.log('Sidebar item clicked:', item);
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

    const filteredAssets = useMemo(() => {
        return getAssetsForType(assetsByType, selectedType);
    }, [assetsByType, selectedType]);

    useEffect(() => {
        setPage(1);
    }, [selectedType]);

    const totalPages = Math.max(1, Math.ceil(filteredAssets.length / MAX_ASSETS_PER_PAGE));
    const currentPage = Math.min(page, totalPages);

    const visibleAssets = useMemo(() => {
        return paginateAssets(filteredAssets, currentPage, MAX_ASSETS_PER_PAGE);
    }, [filteredAssets, currentPage]);

    const isLoading = loadingAgents || loadingMcps || loadingSkills;
    const errorMessage = agentError?.message || mcpError?.message || skillsError?.message;


    return (
        <div className="app-wrapper app-index">

            <Header onThemeToggle={handleThemeToggle} />

            <div className="app-wrap">
                <div className="c-rm-index">
                    <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} onItemClick={handleSidebarItemClick} />


                    <div className="c-rm-index-container c-rm-marketplace">
                        <SubBar isOpen={subBarOpen} onToggle={() => setSubBarOpen(!subBarOpen)} onCategoryClick={(path) => setBreadcrumb(path)} />

                        <div className="c-rm-marketplace__content">
                            <div className="c-rm-agent-breadcrumb">
                                {breadcrumb.map((crumb, index) => (
                                    <a
                                        key={index}
                                        href="javascript:;"
                                        className="c-rm-agent-breadcrumb__link"
                                        onClick={() => setBreadcrumb(breadcrumb.slice(0, index + 1))}
                                    >
                                        {crumb}
                                    </a>
                                ))}
                            </div>
                            <SearchTab />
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
                            </div>

                            <FilterPart />

                            <div className="c-rm-header">
                                <div className="c-rm-header__text">{filteredAssets.length} assets in this category · {visibleAssets.length} matching {selectedType}</div>
                                <a href="javascript:;" className="c-rm-header__filter icon-chevron-right">Most popular</a>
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
                                    <div className="c-rm-empty-state">No Assets Available</div>
                                )}
                            </div>
                            {filteredAssets.length > MAX_ASSETS_PER_PAGE && (
                                <div className="c-rm-index__actions">
                                    <a
                                        href="javascript:;"
                                        className="c-rm-marketplace__btn -secondary -sm"
                                        onClick={(event) => {
                                            event.preventDefault();
                                            setPage((prev) => Math.max(1, prev - 1));
                                        }}
                                    >
                                        Prev
                                    </a>
                                    <div className="c-rm-header__text">Page {currentPage} of {totalPages}</div>
                                    <a
                                        href="javascript:;"
                                        className="c-rm-marketplace__btn -secondary -sm"
                                        onClick={(event) => {
                                            event.preventDefault();
                                            setPage((prev) => Math.min(totalPages, prev + 1));
                                        }}
                                    >
                                        Next
                                    </a>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div >

    );
};

export default ExploreAll;