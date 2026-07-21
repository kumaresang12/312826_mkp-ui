import React from 'react';
import { SIDEBAR_ITEMS, SIDEBAR_FOOTER_ITEMS, ICON_MAP } from '@/data/marketplace.data';
import { getImage } from '../../helpers/util-common';

const Sidebar = ({ onItemClick }) => {
  return (
    <div className="c-mp-sidebar">
      <div className="c-mp-sidebar__body">
        {SIDEBAR_ITEMS.map((item) => (
          <a
            key={item.id}
            href="javascript:;"
            onClick={() => onItemClick?.(item)}
            className={`c-mp-sidebar__item${item.isActive ? ' -grid' : ''}`}
          >
            <img src={getImage(ICON_MAP[item.icon] || ICON_MAP.home)} alt={item.label} />
          </a>
        ))}
      </div>
      <div className="c-mp-sidebar__footer">
        {SIDEBAR_FOOTER_ITEMS.map((item) => (
          <a
            key={item.id}
            href="javascript:;"
            onClick={() => onItemClick?.(item)}
            className="c-mp-sidebar__item"
          >
            <img src={getImage(ICON_MAP[item.icon] || ICON_MAP.user)} alt={item.label} />
          </a>
        ))}
      </div>
    </div>
  );
};

export default Sidebar;
