import React, { useState } from "react";
import { getImage } from '../../helpers/util-common';

const SearchTab = ({ onSearch }) => {
    const [searchQuery, setSearchQuery] = useState('');
    const currentPage = window.location.hash.split('#')[1] || '';

    const handleSearch = () => {
        onSearch?.(searchQuery);
    };



    return (
        <div className={`c-rm-banner__search ${currentPage !== '/riai-marketplace' ? '-custom' : ''}`}>
            <a href="javascript:;" className="c-rm-banner__search-icon">
                <img src={getImage('search.svg')} alt="Search" />
            </a>
            <input
                type="text"
                placeholder="Search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="c-rm-banner__search-input"
            />
        </div>
    )
}

export default SearchTab;