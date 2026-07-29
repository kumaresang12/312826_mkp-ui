import React, { useMemo, useState } from 'react';
import Header from '@/shared-components/layout/Header';
import Sidebar from '@/shared-components/layout/Sidebar';
import SubBar from '@/shared-components/layout/SubBar';
import Banner from './Banner';
import AssetTypes from '../../shared-components/layout/assetTypes';
import PopularCategory from './popularCategory';
import MarketplaceCard from './MarketplaceCard';
import ContributeSection from './ContributeSection';
import { POPULAR_CATEGORIES, WHY_MARKETPLACE, FEATURED_AGENTS } from '@/data/marketplace.data';
import AssetCard from '../../shared-components/layout/assetCard';
import { useNavigate } from "react-router-dom";

const LandingPage = () => {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [subBarOpen, setSubBarOpen] = useState(true);
  const [selectedType, setSelectedType] = useState('All');
  const navigate = useNavigate();

  const handleExploreAll = () => {
    navigate('/explore-all');
  };

  const notify = (title, description) => {
    console.log(`${title}: ${description}`);
  };

  const handleSearch = (query) => {
    notify('Search', `Searching for: ${query}`);
    console.log('Search query:', query);
  };

  const handlePromptClick = (prompt) => {
    notify('AI Prompt', `You selected: ${prompt}`);
    console.log('Prompt clicked:', prompt);
  };

  const handleCategoryClick = (category) => {
    notify('Category Selected', `You selected: ${category.name}`);
    console.log('Category clicked:', category);
  };

  const handleThemeToggle = () => {
    setIsDarkMode(!isDarkMode);
    document.documentElement.classList.toggle('dark', !isDarkMode);
    notify('Theme Changed', isDarkMode ? 'Switched to light mode' : 'Switched to dark mode');
  };

  const handleSidebarItemClick = (item) => {
    console.log('Sidebar item clicked:', item);
    notify('Navigation', `Navigating to ${item.label}`);
  };

  const handleRegisterAgent = () => {
    notify('Register Agent', 'Redirecting to agent registration page');
    console.log('Register agent clicked');
  };

  const handleLearnMore = () => {
    notify('Learn More', 'Opening documentation');
    console.log('Learn more clicked');
  };

  const filteredAgents = useMemo(() => {
    if (selectedType === 'All') return FEATURED_AGENTS;
    return FEATURED_AGENTS.filter((agent) => agent.type === selectedType);
  }, [selectedType, FEATURED_AGENTS]);

  return (
    <div className={`app-wrapper app-index ${isDarkMode ? 'dark' : ''}`}>
      {/* Header */}
      <Header onThemeToggle={handleThemeToggle} />

      <div className="app-wrap">
        {/* Main Body */}
        <div className="c-rm-index -landing">
          {/* Sidebar */}
          <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} onItemClick={handleSidebarItemClick} />

          {/* Container */}
          <div className="c-rm-index-container c-rm-marketplace">
            {/* SubBar / Category Sidebar */}
            <SubBar isOpen={subBarOpen} onToggle={() => setSubBarOpen(!subBarOpen)} />

            {/* Main Content */}
            <div className="c-rm-marketplace__content">
              {/* Banner Section */}
              <Banner onSearch={handleSearch} onPromptClick={handlePromptClick} />


              <div className="c-rm-index__title -features">Featured AI Agents & Tools</div>

              {/* Featured Agents Section */}
              <AssetTypes setSelectedType={setSelectedType} selectedType={selectedType} onExploreAll={handleExploreAll} />
              <div className="c-rm-index__cards">
                {filteredAgents.map((agent) => (
                  <AssetCard key={agent.id} agent={agent} />
                ))}
              </div>

              {/* Popular Categories Section */}
              <div className="c-rm-index__title">Popular Categories</div>
              <div className="c-rm-index__categories">
                {POPULAR_CATEGORIES.map((category) => (
                  <PopularCategory
                    key={category.id}
                    category={category}
                    onClick={handleCategoryClick}
                  />
                ))}
              </div>

              {/* Why Marketplace Section */}
              <div className="c-rm-index__mptitle">Why Marketplace</div>
              <div className="c-rm-index__mptext">
                Why leading enterprises choose Accenture's AI Agent Marketplace.
              </div>
              <div className="c-rm-index__cards">
                {WHY_MARKETPLACE.map((card) => (
                  <MarketplaceCard key={card.id} card={card} />
                ))}
              </div>

              {/* Contribute Section */}
              <ContributeSection
                onRegisterClick={handleRegisterAgent}
                onLearnMoreClick={handleLearnMore}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LandingPage;
