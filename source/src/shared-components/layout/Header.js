import React from 'react';
import { getImage } from '../../helpers/util-common';

const Header = ({ onThemeToggle }) => {
  return (
    <header className="c-app__header c-app__header-new -custom">
      <div className="c-app__header-inner">
        <div className="c-app__header-brand">
          <div className="c-app__header-title -custom">
            <img src={getImage('marketplace.png')} alt="marketplace" />
            <span>RE</span>INVENTION.AI
          </div>
        </div>
        <div className="c-app__header-nav">
          <div className="c-app__header-nav-item">
            <a href="javascript:;" className="c-app__header-nav-link -icon" title="Search" aria-label="Search">
              <img src={getImage('layout/search.svg')} alt="search" />
            </a>
          </div>
          <div className="c-app__header-nav-item">
            <a href="javascript:;" className="c-app__header-nav-link -icon" title="Theme" aria-label="Theme" onClick={onThemeToggle}>
              <img src={getImage('layout/theme.svg')} alt="theme" />
            </a>
          </div>
          <div className="c-app__header-nav-item">
            <a href="javascript:;" className="c-app__header-nav-link -icon -notify" title="Notifications" aria-label="Notification">
              <img src={getImage('layout/notify.svg')} alt="notify" />
            </a>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
