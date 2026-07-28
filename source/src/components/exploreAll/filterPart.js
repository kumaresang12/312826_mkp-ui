import React from "react";
import { useState, useEffect, useRef } from 'react';
import { getImage } from '../../helpers/util-common';
import { FILTER_DROPDOWNS } from '../../data/marketplace.data';



const FilterPart = () => {

    const [openDropdown, setOpenDropdown] = useState(null);
    const filterRef = useRef(null);

    useEffect(() => {
        const handleOutside = (e) => {
            if (filterRef.current && !filterRef.current.contains(e.target)) {
                setOpenDropdown(null);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, []);

    const toggle = (name) => setOpenDropdown(prev => prev === name ? null : name);
    return (
        <div className="c-rm-actions">
            <div className="c-rm-filter">
                <div className="c-rm-filter__label">
                    <span className="c-rm-filter__label-icon">
                        <img src={getImage('filter.svg')} alt="" />
                    </span>
                    <span className="c-rm-filter__label-text">filter</span>
                    <span className="c-rm-type__label-arrow icon-chevron-right"></span>
                </div>
                <div className="c-rm-filter__dropdowns" ref={filterRef}>

                    {FILTER_DROPDOWNS.map((dropdown) => (
                        <div
                            key={dropdown.key}
                            className={`c-dropdown c-rm-filter-dropdown${openDropdown === dropdown.key ? ' -open' : ''}`}
                        >
                            <a
                                href="javascript:;"
                                role="button"
                                aria-expanded={openDropdown === dropdown.key}
                                aria-haspopup="true"
                                className="c-select__selected-text icon-arrow-down c-rm-filter-dropdown__trigger"
                                onClick={() => toggle(dropdown.key)}
                            >
                                <img src={getImage(dropdown.icon)} alt={dropdown.label} />
                                <span>{dropdown.label}</span>
                                <span className="c-rm-filter-dropdown__trigger-badge">{dropdown.badge}</span>
                            </a>
                            <div className="c-dropdown-menu">
                                <div className="c-dropdown-body">
                                    <div className="c-rm-filter-dropdown__header">
                                        <span className="c-rm-filter-dropdown__title">{dropdown.title}</span>
                                    </div>
                                    <div className="c-rm-filter-dropdown__body">
                                        <div className="c-rm-filter-dropdown__search">
                                            <span className="c-rm-filter-dropdown__search-icon">
                                                <img src={getImage('search.svg')} alt="Search" />
                                            </span>
                                            <input type="text" className="c-rm-filter-dropdown__search-input" placeholder="Search" />
                                        </div>
                                        <div className="c-rm-filter-dropdown__chips">
                                            {dropdown.options.map((opt) => (
                                                <label key={opt.value} className="c-rm-filter-dropdown__chip">
                                                    <input
                                                        type="checkbox"
                                                        name={dropdown.key}
                                                        value={opt.value}
                                                        defaultChecked={opt.defaultChecked || false}
                                                    />
                                                    <span>{opt.label}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="c-rm-filter-dropdown__footer">
                                        <button type="button" className="c-rm-filter-dropdown__clear">Clear</button>
                                        <button type="button" className="c-rm-marketplace__btn -primary">Apply</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            <a href="javascript:;" className="c-rm-clear">Clear all</a>
        </div>

    );
}
export default FilterPart;