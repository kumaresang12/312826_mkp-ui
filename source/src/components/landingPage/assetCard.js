import React from 'react';

import { getImage } from '../../helpers/util-common';

const AssetCard = ({ asset }) => {
  return (
    <div className="c-rm-agent-card">
      <div className="c-rm-agent-card__header">
        <div className="c-rm-agent-card__subheader">
          <div className="c-rm-agent-card__chip">{asset.category}</div>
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
        <h3 className="c-rm-agent-card__title" title={asset.title}>{asset.title}</h3>
      </div>
      <div className="c-rm-agent-card__body">
        <p className="c-rm-agent-card__desc" title={asset.description}>{asset.description}</p>
        <div className="c-rm-agent-card__version">
          <div className="c-rm-agent-card__rating">
            <div className="c-rm-agent-card__rating-value">
              <span className="-agent">
                <img src={getImage('rm-agent.svg')} alt="asset type" />
                {asset.type}
              </span>
            </div>
            <div className="c-rm-agent-card__rating-value">
              {asset.source}<span>•</span>{asset.version}
            </div>
            <div className="c-rm-agent-card__rating-value">
              <img src={getImage('index/star.svg')} alt="star" />
              {asset.rating}
            </div>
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
      <div className="c-rm-agent-card__footer">
        <a href="javascript:;" className="c-rm-marketplace__btn -primary -sm">
          Run Asset<i className="icon-chevron-right"></i>
        </a>
        <a href="javascript:;" className="c-rm-marketplace__btn -secondary -sm">
          Details<i className="icon-chevron-right"></i>
        </a>
      </div>
    </div>
  );
};

export default AssetCard;