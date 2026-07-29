import React, { useState, useEffect, useMemo } from 'react';
import FilterPart from './filterPart.js';
import AssetTypes from '../../shared-components/layout/assetTypes.js';
import { FEATURED_AGENTS } from '@/data/marketplace.data';
import SearchTab from '../../shared-components/layout/searchTab.js';
import AssetCard from '../../shared-components/layout/assetCard.js';
import Header from '@/shared-components/layout/Header';
import Sidebar from '@/shared-components/layout/Sidebar';
import SubBar from '@/shared-components/layout/SubBar';

const ExploreAll = () => {
    const [subBarOpen, setSubBarOpen] = useState(true);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [selectedType, setSelectedType] = useState('All');
    const [breadcrumb, setBreadcrumb] = useState(['PPL Functions']);

    const handleThemeToggle = () => {
        setIsDarkMode(!isDarkMode);
        document.documentElement.classList.toggle('dark', !isDarkMode);
    };

    const handleSidebarItemClick = (item) => {
        console.log('Sidebar item clicked:', item);
    };

    const filteredAgents = useMemo(() => {
        if (selectedType === 'All') return FEATURED_AGENTS;
        return FEATURED_AGENTS.filter((agent) => agent.type === selectedType);
    }, [selectedType, FEATURED_AGENTS]);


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
                            <AssetTypes setSelectedType={setSelectedType} selectedType={selectedType} />

                            <FilterPart />

                            <div className="c-rm-header">
                                <div className="c-rm-header__text">18 agents in this category · 4 matching Agent</div>
                                <a href="javascript:;" className="c-rm-header__filter icon-chevron-right">Most popular</a>
                            </div>
                            <div className="c-rm-index__cards">
                                {filteredAgents.map((agent) => (
                                    <AssetCard key={agent.id} agent={agent} />
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div >

    );
};

export default ExploreAll;