import React from "react";
import { useNavigate } from "react-router-dom";
import { getImage } from '../../helpers/util-common';
import { DETAILS_TABS } from '@/data/marketplace.data';

const DetailsHeader = ({
  title = 'Asset Details',
  description = '',
  category = 'General',
  rating = '-',
  provider = '-',
  type = 'Agent',
  activeTab ,
  onTabChange,
  version = '-',
}) => {
  const navigate = useNavigate();
  const normalizedType = String(type || '').trim().toLowerCase();
  const hasRating = rating !== null && rating !== undefined && rating !== '' && rating !== '-';
  const hasVersion = version !== null && version !== undefined && version !== '' && version !== '-';
  const hideNumericMeta = normalizedType === 'mcp' || normalizedType === 'skill' || normalizedType === 'skills' || (!hasRating && !hasVersion);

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
        {description || '-'}
      </div>

      <div className="c-rm-analytics__values">
        <div className="c-rm-analytics__chip">{category || 'General'}</div>
        {!hideNumericMeta && hasRating && (
          <div className="c-rm-analytics__value">
            <img src={getImage('star.svg')} alt="Star" />
            {rating}
          </div>
        )}
        <div className="c-rm-analytics__value">
          {hideNumericMeta || !hasVersion ? provider : `${provider} • ${version}`}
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