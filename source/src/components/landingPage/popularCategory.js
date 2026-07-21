import React from 'react';
import { MARKETPLACE_CATEGORY_ICONS } from '@/data/marketplace.data';
import { getImage } from '../../helpers/util-common';

const PopularCategory = ({ category, onClick }) => {
  const iconName = MARKETPLACE_CATEGORY_ICONS[category.icon] || MARKETPLACE_CATEGORY_ICONS.analytics;

  return (
    <div className="c-rm-category">
      <div className="c-rm-category__img">
        <img src={getImage(iconName)} alt={category.name} />
      </div>
      <a
        href="javascript:;"
        onClick={() => onClick?.(category)}
        className="c-rm-category__title -stretch-link"
      >
        {category.name}
      </a>
    </div>
  );
};

export default PopularCategory;
