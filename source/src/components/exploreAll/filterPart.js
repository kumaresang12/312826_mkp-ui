import React from "react";
import { useState, useEffect, useRef } from 'react';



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
        <div>
            <div className="c-rm-filter">
                <div className="c-rm-filter__label">
                    <span className="c-rm-filter__label-icon">
                        <img src="../assets/rm/images/rm-landing/filter.svg" alt="" />
                    </span>
                    <span className="c-rm-filter__label-text">filter</span>
                    <span className="c-rm-type__label-arrow icon-chevron-right"></span>
                </div>
                <div className="c-rm-filter__dropdowns" ref={filterRef}>

                    {/* Partner */}
                    <div className={`c-dropdown c-rm-filter-dropdown${openDropdown === 'partner' ? ' -open' : ''}`}>
                        <a href="javascript:;" role="button" aria-expanded={openDropdown === 'partner'} aria-haspopup="true"
                            className="c-select__selected-text icon-arrow-down c-rm-filter-dropdown__trigger"
                            onClick={() => toggle('partner')}>
                            <img src="../assets/rm/images/rm-landing/partner.svg" alt="Partner" />
                            <span>Partner</span>
                            <span className="c-rm-filter-dropdown__trigger-badge">01</span>
                        </a>
                        <div className="c-dropdown-menu">
                            <div className="c-dropdown-body">
                                <div className="c-rm-filter-dropdown__header">
                                    <span className="c-rm-filter-dropdown__title">Partners</span>
                                </div>
                                <div className="c-rm-filter-dropdown__body">
                                    <div className="c-rm-filter-dropdown__search">
                                        <span className="c-rm-filter-dropdown__search-icon">
                                            <img src="../assets/rm/images/rm-landing/search.svg" alt="Search" />
                                        </span>
                                        <input type="text" className="c-rm-filter-dropdown__search-input" placeholder="Search" />
                                    </div>
                                    <div className="c-rm-filter-dropdown__chips">
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="partner" value="microsoft" /><span>Microsoft</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="partner" value="aws" /><span>Amazon web service</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="partner" value="servicenow" /><span>Service Now</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="partner" value="zendesk" /><span>Zendesk</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="partner" value="chatgpt" /><span>ChatGPT</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="partner" value="jira" /><span>Atlassian JIRA</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="partner" value="asana" /><span>Asana</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="partner" value="freshdesk" /><span>Fresh desk</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="partner" value="tcs" /><span>TCS</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="partner" value="google" /><span>Google</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="partner" value="ibm" /><span>IBM</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="partner" value="hubspot" /><span>Hubspot</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="partner" value="salesforce" /><span>Salesforce</span></label>
                                    </div>
                                </div>
                                <div className="c-rm-filter-dropdown__footer">
                                    <button type="button" className="c-rm-filter-dropdown__clear">Clear</button>
                                    <button type="button" className="c-rm-marketplace__btn -primary">Apply</button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Compliance */}
                    <div className={`c-dropdown c-rm-filter-dropdown${openDropdown === 'compliance' ? ' -open' : ''}`}>
                        <a href="javascript:;" role="button" aria-expanded={openDropdown === 'compliance'} aria-haspopup="true"
                            className="c-select__selected-text icon-arrow-down c-rm-filter-dropdown__trigger"
                            onClick={() => toggle('compliance')}>
                            <img src="../assets/rm/images/rm-landing/shield.svg" alt="Compliance" />
                            <span>Compliance</span>
                            <span className="c-rm-filter-dropdown__trigger-badge">01</span>
                        </a>
                        <div className="c-dropdown-menu">
                            <div className="c-dropdown-body">
                                <div className="c-rm-filter-dropdown__header">
                                    <span className="c-rm-filter-dropdown__title">Compliance</span>
                                </div>
                                <div className="c-rm-filter-dropdown__body">
                                    <div className="c-rm-filter-dropdown__search">
                                        <span className="c-rm-filter-dropdown__search-icon">
                                            <img src="../assets/rm/images/rm-landing/search.svg" alt="Search" />
                                        </span>
                                        <input type="text" className="c-rm-filter-dropdown__search-input" placeholder="Search" />
                                    </div>
                                    <div className="c-rm-filter-dropdown__chips">
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="compliance" value="enterprise-verified" defaultChecked /><span>Enterprise Verified</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="compliance" value="gdpr" /><span>GDPR</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="compliance" value="soc-2" /><span>SOC 2</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="compliance" value="responsible-ai" /><span>Responsible AI</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="compliance" value="human-review" /><span>Human Review</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="compliance" value="internal-only" /><span>Internal Only</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="compliance" value="audit-ready" /><span>Audit Ready</span></label>
                                    </div>
                                </div>
                                <div className="c-rm-filter-dropdown__footer">
                                    <button type="button" className="c-rm-filter-dropdown__clear">Clear</button>
                                    <button type="button" className="c-rm-marketplace__btn -primary">Apply</button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Agent capabilities */}
                    <div className={`c-dropdown c-rm-filter-dropdown${openDropdown === 'agent-capabilities' ? ' -open' : ''}`}>
                        <a href="javascript:;" role="button" aria-expanded={openDropdown === 'agent-capabilities'} aria-haspopup="true"
                            className="c-select__selected-text icon-arrow-down c-rm-filter-dropdown__trigger"
                            onClick={() => toggle('agent-capabilities')}>
                            <img src="../assets/rm/images/rm-landing/agent.svg" alt="Agent capabilities" />
                            <span>Agent capabilities</span>
                            <span className="c-rm-filter-dropdown__trigger-badge">01</span>
                        </a>
                        <div className="c-dropdown-menu">
                            <div className="c-dropdown-body">
                                <div className="c-rm-filter-dropdown__header">
                                    <span className="c-rm-filter-dropdown__title">Agent capabilities</span>
                                </div>
                                <div className="c-rm-filter-dropdown__body">
                                    <div className="c-rm-filter-dropdown__search">
                                        <span className="c-rm-filter-dropdown__search-icon">
                                            <img src="../assets/rm/images/rm-landing/search.svg" alt="Search" />
                                        </span>
                                        <input type="text" className="c-rm-filter-dropdown__search-input" placeholder="Search" />
                                    </div>
                                    <div className="c-rm-filter-dropdown__chips">
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="agent-capabilities" value="enterprise-verified" defaultChecked /><span>Enterprise Verified</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="agent-capabilities" value="gdpr" /><span>GDPR</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="agent-capabilities" value="soc-2" /><span>SOC 2</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="agent-capabilities" value="responsible-ai" /><span>Responsible AI</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="agent-capabilities" value="human-review" /><span>Human Review</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="agent-capabilities" value="internal-only" /><span>Internal Only</span></label>
                                        <label className="c-rm-filter-dropdown__chip"><input type="checkbox" name="agent-capabilities" value="audit-ready" /><span>Audit Ready</span></label>
                                    </div>
                                </div>
                                <div className="c-rm-filter-dropdown__footer">
                                    <button type="button" className="c-rm-filter-dropdown__clear">Clear</button>
                                    <button type="button" className="c-rm-marketplace__btn -primary">Apply</button>
                                </div>

                            </div>
                        </div>
                    </div>

                </div>
            </div>
        </div>

    );
}
export default FilterPart;