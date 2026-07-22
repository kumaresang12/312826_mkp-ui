import React, { useMemo, useState } from 'react';
import { ASSET_TYPES, FEATURED_ASSETS } from '@/data/marketplace.data';
import AssetCard from './assetCard';
import { getImage } from '../../helpers/util-common';

const AssetTypes = ({ assets = FEATURED_ASSETS }) => {
  const [selectedType, setSelectedType] = useState('All');

  const filteredAssets = useMemo(() => {
    if (selectedType === 'All') return assets;
    return assets.filter((asset) => asset.type === selectedType);
  }, [selectedType, assets]);

  const visibleAssets = useMemo(() => {
    if (selectedType !== 'All') {
      return filteredAssets.slice(0, 6);
    }

    const maxVisible = 6;
    const preferredTypes = ['Agent', 'MCP', 'Skills', 'Workflows'];
    const usedIds = new Set();
    const mixed = [];

    preferredTypes.forEach((type) => {
      const firstByType = assets.find((asset) => asset.type === type && !usedIds.has(asset.id));
      if (firstByType && mixed.length < maxVisible) {
        mixed.push(firstByType);
        usedIds.add(firstByType.id);
      }
    });

    if (mixed.length < maxVisible) {
      assets.forEach((asset) => {
        if (!usedIds.has(asset.id) && mixed.length < maxVisible) {
          mixed.push(asset);
          usedIds.add(asset.id);
        }
      });
    }

    return mixed;
  }, [selectedType, filteredAssets, assets]);

  return (
    <>
      <div className="c-rm-index__title -features">Featured Assets</div>
      <div className="c-rm-index__actions">
        <div className="c-rm-type">
          <div className="c-rm-type__label">
            <span className="c-rm-type__label-icon">
              <img src={getImage('rm-landing/type.svg')} alt="" />
            </span>
            <span className="c-rm-type__label-text">Type</span>
            <span className="c-rm-type__label-arrow icon-chevron-right"></span>
          </div>
          <nav className="c-rm-type__tabs">
            {ASSET_TYPES.map((type) => (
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
        {visibleAssets.length > 0 ? (
          visibleAssets.map((asset) => (
            <AssetCard key={asset.id} asset={asset} />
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
