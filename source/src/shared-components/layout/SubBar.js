import React, { useState } from 'react';
import { SUBBAR_NAVIGATION, CATEGORIES_TREE, OTHER_CATEGORIES, CATEGORY_ICONS, NAV_ICONS } from '@/data/marketplace.data';
import { getImage } from '../../helpers/util-common';
import { useNavigate } from 'react-router-dom';

const CategoryAccordion = ({ id, name, icon, children, isOpen = false, isTree = false, path = [], onSelect }) => {
  const [expanded, setExpanded] = useState(isOpen);

  const iconName = icon ? CATEGORY_ICONS[icon] : null;

  const handleToggle = () => {
    setExpanded(!expanded);
    onSelect?.(path);
  };

  const accordionClass = isTree ? 'c-accordion c-accordion--subbar-tree' : 'c-accordion c-accordion--subbar';

  return (
    <div id={id} className={`${accordionClass}${expanded ? ' -open' : ''}`}>
      <a
        href="javascript:;"
        role="button"
        className={isTree ? 'c-collapse c-collapse--subbar-tree' : 'c-collapse c-collapse--subbar'}
        aria-expanded={expanded}
        onClick={handleToggle}
      >
        <div className="c-collapse__inner">
          {isTree && iconName ? (
            <span className="c-rm-subbar-acc-icon">
              <img src={getImage(iconName)} alt={name} />
            </span>
          ) : null}
          <span className="-title">{name}</span>
        </div>
      </a>
      <div className={`-collapse${expanded ? ' -show' : ''}`}>
        <div className={isTree ? 'c-accordion__container c-accordion__container--subbar-tree' : 'c-accordion__container c-accordion__container--subbar'}>
          {children && children.map((child, idx) => (
            child.children ? (
              <CategoryAccordion
                key={idx}
                id={`subbar-acc-${idx}`}
                name={child.name}
                icon={child.icon}
                children={child.children}
                isOpen={false}
                isTree={true}
                path={[...path, child.name]}
                onSelect={onSelect}
              />
            ) : (
              <a key={idx} href="javascript:;" className="c-rm-subbar-acc-leaf"
                onClick={() => onSelect?.([...path, child.name])}>                <span className="c-rm-subbar-acc-icon">
                  {child.icon && CATEGORY_ICONS[child.icon] ? <img src={getImage(CATEGORY_ICONS[child.icon])} alt={child.name} /> : null}
                </span>
                {child.name}
              </a>
            )
          ))}
        </div>
      </div>
    </div>
  );
};

const SubBar = ({ isOpen = true, onToggle, onCategoryClick }) => {
  const [activeTab, setActiveTab] = useState('marketplace');
  const navigate = useNavigate();
  const handleToggle = () => {
    if (onToggle) {
      onToggle();
    }
  };

  return (
    <div className={`c-rm-subbar${isOpen ? ' -show' : ''}`}>
      <div className="c-rm-subbar__section">
        {SUBBAR_NAVIGATION.map((nav) => {
          const iconName = NAV_ICONS[nav.id] || NAV_ICONS.marketplace;
          return (
            <a
              key={nav.id}
              href="javascript:;"
              onClick={() => {
                setActiveTab(nav.id);
                if (nav.route) navigate(nav.route);
              }}
              className={`c-rm-subbar__link${activeTab === nav.id ? ' -active' : ''}`}
            >
              <span className="c-rm-subbar__link-icon">
                <img src={getImage(iconName)} alt={nav.label} />
              </span>
              <span className="c-rm-subbar__link-text">{nav.label}</span>
            </a>
          );
        })}
      </div>
      <div className="c-rm-subbar__categories">
        <div className="c-rm-subbar__categories-title">Browse by Categories</div>
        <div className="c-rm-subbar__accordions" id="subbarCategories">
          {/* PPL Functions */}
          <CategoryAccordion
            id="subbar-acc-ppl"
            name="PPL Functions"
            children={CATEGORIES_TREE.items}
            isOpen={false}
            path={['PPL Functions']}
            onSelect={onCategoryClick}
          />

          {/* Other Categories */}
          {OTHER_CATEGORIES.map((category, idx) => (
            <CategoryAccordion
              key={idx}
              id={`subbar-acc-${category.id}`}
              name={category.name}
              icon={category.icon}
              children={category.children}
              isOpen={false}
              path={[category.name]}
              onSelect={onCategoryClick}
            />
          ))}
        </div>
      </div>
      <div className="c-rm-subbar__footer">
        <a href="javascript:;" className="c-rm-subbar__toggle" onClick={handleToggle}>
          <img src={getImage('toggle.svg')} alt="Toggle" />
        </a>
      </div>
    </div>
  );
};

export default SubBar;
