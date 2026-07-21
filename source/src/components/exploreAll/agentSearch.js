
import { useState, useEffect, useRef } from 'react';
const AgentSearch = () => {



    return (
        <div>
            <div className="c-rm-agent-breadcrumb">
                <a href="javascript:;" className="c-rm-agent-breadcrumb__link">PPL Functions</a>
                <a href="javascript:;" className="c-rm-agent-breadcrumb__link">Engineering</a>
            </div>
            <div className="c-rm-banner__search -custom">
                <a href="javascript:;" className="c-rm-banner__search-icon">
                    <img src="../assets/rm/images/rm-landing/search.svg" alt="Search" />
                </a>
                <input type="text" placeholder="Search" className="c-rm-banner__search-input" />
            </div>
            <div className="c-rm-actions">
                <div className="c-rm-type">
                    <div className="c-rm-type__label">
                        <span className="c-rm-type__label-icon">
                            <img src="../assets/rm/images/rm-landing/type.svg" alt="" />
                        </span>
                        <span className="c-rm-type__label-text">Type</span>
                        <span className="c-rm-type__label-arrow icon-chevron-right"></span>
                    </div>
                    <nav className="c-rm-type__tabs">
                        <a href="javascript:;" className="c-rm-type__tab -active">All</a>
                        <a href="javascript:;" className="c-rm-type__tab">Agent</a>
                        <a href="javascript:;" className="c-rm-type__tab">MCP</a>
                        <a href="javascript:;" className="c-rm-type__tab">Skills</a>
                        <a href="javascript:;" className="c-rm-type__tab">Workflows</a>
                    </nav>
                </div>

            </div>
        </div>
    );
};

export default AgentSearch;