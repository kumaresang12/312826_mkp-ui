import React from 'react';
import { useNavigate } from 'react-router-dom';

import { getImage } from '../../helpers/util-common';

const AssetCard = ({ asset = {} }) => {
  const navigate = useNavigate();
  const assetType = String(asset.type || '').trim().toLowerCase();
  const isMcp = assetType === 'mcp';
  const isSkill = assetType === 'skills';
  const categoryText = String(asset.category || '').trim();
  const numericCategory = /^\d+(\.\d+)?$/.test(categoryText);
  const categoryLabel = numericCategory ? '' : categoryText;
  const displayCategory = assetType === 'agent' ? (categoryLabel || 'General') : '';
  const hasRating = asset.rating !== null && asset.rating !== undefined && asset.rating !== '';
  const hasVersion = Boolean(asset.version);
  const hideNumericMeta = assetType === 'mcp' || assetType === 'skill' || assetType === 'skills' || (!hasRating && !hasVersion);

  const handleDetailsClick = (event) => {
    event.preventDefault();
    navigate('/details', { state: { asset } });
  };
  
  return (
    <div className="c-rm-agent-card">
      <div className="c-rm-agent-card__header">
        <div className="c-rm-agent-card__subheader">
          {displayCategory && <div className="c-rm-agent-card__chip">{displayCategory}</div>}
          {asset.trend && (
            <div className="c-rm-agent-card__trend">
              {asset.trend === 'Trending' ? (
                <img src={getImage('index/flash.svg')} alt="flash" />
              ) : (
                <img src={getImage('index/starred.svg')} alt="star" />
              )}
              {asset.trend}
            </div>
          )}
        </div>
        <h3 className="c-rm-agent-card__title" title={asset.title || 'Untitled Asset'}>{asset.title || 'Untitled Asset'}</h3>
      </div>
      <div className="c-rm-agent-card__body">
        <p className="c-rm-agent-card__desc" title={asset.description || ''}>{asset.description || '-'}</p>
        <div className="c-rm-agent-card__version">
          <div className="c-rm-agent-card__rating">
            <div className="c-rm-agent-card__rating-value">
              <span className="-agent">
                <img src={getImage('rm-agent.svg')} alt="asset type" />
                {asset.type || 'Asset'}
              </span>
            </div>
            <div className="c-rm-agent-card__rating-value">
              {hideNumericMeta || !hasVersion ? (asset.source || '-') : (<>{asset.source || '-'}<span>•</span>{asset.version}</>)}
            </div>
            {!hideNumericMeta && hasRating && (
              <div className="c-rm-agent-card__rating-value">
                <img src={getImage('index/star.svg')} alt="star" />
                {asset.rating}
              </div>
            )}
          </div>
          <div className="c-rm-agent-card__rating">
            {asset.isSecured && (
              <div className="c-rm-agent-card__rating-item">
                <img src={getImage('index/lock.svg')} alt="lock" />
                Secured
              </div>
            )}
            {asset.isVerified && (
              <div className="c-rm-agent-card__rating-item">
                <img src={getImage('index/circle-check.svg')} alt="circle-check" />
                Verified
              </div>
            )}
          </div>
        </div>
      </div>
      <div className={`c-rm-agent-card__footer${isMcp ? ' -single-action' : ''}`}>
        {!isMcp && (
          <button type="button" className="c-rm-marketplace__btn -primary -sm">
            {isSkill ? 'Download' : 'Run Agent'}
            <i className="icon-chevron-right"></i>
          </button>
        )}

        <button
          type="button"
          className="c-rm-marketplace__btn -secondary -sm"
          onClick={handleDetailsClick}
        >
          Details<i className="icon-chevron-right"></i>
        </button>
      </div>
    </div>
  );
};

export default AssetCard;