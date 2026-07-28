import React from "react";
import { useNavigate } from "react-router-dom";
import { getImage } from '../../helpers/util-common';
import { DETAILS_HEADER_DATA, DETAILS_TABS } from '@/data/marketplace.data';

const DetailsHeader = ({
  title = DETAILS_HEADER_DATA.title,
  description = DETAILS_HEADER_DATA.description,
  category = DETAILS_HEADER_DATA.category,
  rating = DETAILS_HEADER_DATA.rating,
  provider = DETAILS_HEADER_DATA.provider,
  activeTab ,
  onTabChange,
  version = DETAILS_HEADER_DATA.version,
}) => {
  const navigate = useNavigate();

  const handleBackClick = (event) => {
    event.preventDefault();
    navigate("/riai-marketplace");
  };

  return (
    <>
      <div className="c-rm-analytics__back">
        <a href="#" className="" onClick={handleBackClick}>
          <img src={getImage('back.svg')} alt="Back" />
        </a>
        <span onClick={handleBackClick}>Agent Details</span>
      </div>

      <div className="c-rm-analytics__title">{title}</div>

      <div className="c-rm-analytics__info">
        {description} <a href="javascript:;">see more</a>
      </div>

      <div className="c-rm-analytics__values">
        <div className="c-rm-analytics__chip">{category}</div>
        <div className="c-rm-analytics__value">
          <img src={getImage('star.svg')} alt="Star" />
          {rating}
        </div>
        <div className="c-rm-analytics__value">
          {provider} • {version}
        </div>
        <div className="c-rm-analytics__value -green">
          <img src={getImage('check.svg')} alt="Verified" />
          Verified
        </div>
        <div className="c-rm-analytics__value -green">
          <img src={getImage('lock.svg')} alt="Secured" />
          Secured
        </div>
        <div className="c-rm-analytics__value -green">
          <img src={getImage('shield.svg', 'detail_page')} alt="NHSE Compliant" />
          NHSE Compliant
        </div>
      </div>

      <div className="c-rm-analytics__links">
        
        {DETAILS_TABS.map((tab) => (
          <a
            key={tab.id}
            href="javascript:;"
            className={`c-rm-analytics__link${activeTab === tab.id ? " -active" : ""}`}
            onClick={(event) => {
              event.preventDefault();
              onTabChange(tab.id);
            }}
          >
            {tab.label}
          </a>
        ))}
</div>
    </>
  );
};

export default DetailsHeader;