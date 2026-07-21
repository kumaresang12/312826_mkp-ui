import React from 'react';
import { MARKETPLACE_ICONS } from '@/data/marketplace.data';
import { getImage } from '../../helpers/util-common';

const MarketplaceCard = ({ card }) => {
  const iconName = MARKETPLACE_ICONS[card.icon] || MARKETPLACE_ICONS.speed;

  return (
    <div className="c-rm-marketplace-card">
      <div className="c-rm-marketplace-card__header">
        <div className="c-rm-marketplace-card__icon">
          <img src={getImage(iconName)} alt={card.title} />
        </div>
        <div className="c-rm-marketplace-card__title">{card.title}</div>
      </div>
      <div className="c-rm-marketplace-card__body">
        <div className="c-rm-marketplace-card__text">{card.description}</div>
        {card.points && (
          <ul className="c-rm-marketplace-card__list">
            {card.points.map((point, idx) => (
              <li key={idx}>{point}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default MarketplaceCard;
