import React from 'react';
import { getImage } from '../../helpers/util-common';

const ContributeSection = ({ onRegisterClick, onLearnMoreClick }) => {
  return (
    <div className="c-rm-contribute">
      <div className="c-rm-contribute__img">
        <span className="c-rm-contribute__icon -flash">
          <img src={getImage('rm-landing/flash.svg')} alt="Flash" />
        </span>
        <img src={getImage('rm-landing/contribute.svg')} alt="Contribute" />
        <span className="c-rm-contribute__icon -share">
          <img src={getImage('rm-landing/share.svg')} alt="Share" />
        </span>
      </div>
      <div className="c-rm-contribute__content">
        <div>
          <div className="c-rm-contribute__subtitle">Contribute to the Marketplace</div>
          <div className="c-rm-contribute__title">Build and share enterprise-ready AI capabilities</div>
          <div className="c-rm-contribute__text">
            Publish agents, workflows, MCPs, and reusable skills that teams across the organization
            can discover and activate instantly.{' '}
            <a href="javascript:;" className="c-rm-contribute__link" onClick={onLearnMoreClick}>
              Learn more
            </a>
          </div>
        </div>
        <a href="javascript:;" className="c-rm-marketplace__btn -primary" onClick={onRegisterClick}>
          Register an agent<i className="icon-chevron-right"></i>
        </a>
      </div>
    </div>
  );
};

export default ContributeSection;
