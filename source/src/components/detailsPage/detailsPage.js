import React from "react";
import DetailsHeader from "./detailsHeader";
import OverviewTab from "./overviewTab";

const DetailsPage = () => {
  return (
    <div>
      <div>
        <div className="app-wrapper app-index">  
            <header className="c-app__header c-app__header-new -custom">
                <div className="c-app__header-inner">
                    <div className="c-app__header-brand">
                        <div className="c-app__header-title -custom"><img src="../assets/toolkit/images/marketplace.png" alt="marketplace" /><span>RE</span>INVENTION.AI</div>
                    </div>
                    <div className="c-app__header-nav">
                        <div className="c-app__header-nav-item">
                            <a href="javascript:;" className="c-app__header-nav-link -icon" title="Search" aria-label="Search"><img src="../assets/toolkit/images/layout/search.svg" alt="search" /></a>
                        </div>
                        <div className="c-app__header-nav-item">
                            <a href="javascript:;" className="c-app__header-nav-link -icon" title="Theme" aria-label="Theme"><img src="../assets/toolkit/images/layout/theme.svg" alt="theme" /></a>
                        </div>
                        <div className="c-app__header-nav-item">
                            <a href="javascript:;" className="c-app__header-nav-link -icon -notify" title="Notifications" aria-label="Notification"><img src="../assets/toolkit/images/layout/notify.svg" alt="notify" /></a>
                        </div>
                    </div>
                </div>
            </header>
<div className="app-wrap">
    <div className="c-rm-index">
        <div className="c-mp-sidebar">
            <div className="c-mp-sidebar__body">
                <a href="javascript:;" className="c-mp-sidebar__item"><img src="../assets/toolkit/images/index/agent.svg" alt="Agent"/></a>
                <a href="javascript:;" className="c-mp-sidebar__item"><img src="../assets/toolkit/images/index/home.svg" alt="Home"/></a>
                <a href="javascript:;" className="c-mp-sidebar__item"><img src="../assets/toolkit/images/index/check.svg" alt="check"/></a>
                <a href="javascript:;" className="c-mp-sidebar__item -grid"><img src="../assets/toolkit/images/index/grid.svg" alt="grid"/></a>
                <a href="javascript:;" className="c-mp-sidebar__item"><img src="../assets/toolkit/images/index/chip.svg" alt="chip"/></a>
                <a href="javascript:;" className="c-mp-sidebar__item"><img src="../assets/toolkit/images/index/speaker.svg" alt="speaker"/></a>
                <a href="javascript:;" className="c-mp-sidebar__item"><img src="../assets/toolkit/images/index/layer.svg" alt="layer"/></a>
            </div>
            <div className="c-mp-sidebar__footer">
                <a href="javascript:;" className="c-mp-sidebar__item"><img src="../assets/toolkit/images/index/user.svg" alt="user"/></a>
            </div>
        </div>    <div className="c-rm-index-container c-rm-marketplace">
            <div className="c-rm-subbar -show">
                <div className="c-rm-subbar__section">
                    <a href="javascript:;" className="c-rm-subbar__link -active">
                        <span className="c-rm-subbar__link-icon">
                        <img src="../assets/rm/images/rm-landing/marketplace.svg" alt="Marketplace" />
                        </span>
                        <span className="c-rm-subbar__link-text">Marketplace</span>
                    </a>
                    <a href="javascript:;" className="c-rm-subbar__link">
                        <span className="c-rm-subbar__link-icon">
                        <img src="../assets/rm/images/rm-landing/my-agent.svg" alt="My Agents" />
                        </span>
                        <span className="c-rm-subbar__link-text">My Agents</span>
                    </a>
                    <a href="javascript:;" className="c-rm-subbar__link">
                        <span className="c-rm-subbar__link-icon">
                        <img src="../assets/rm/images/rm-landing/register.svg" alt="Register and Activate" />
                        </span>
                        <span className="c-rm-subbar__link-text">Register and Activate</span>
                    </a>
                </div>
                <div className="c-rm-subbar__categories">
                    <div className="c-rm-subbar__categories-title">Browse by Categories</div>
                    {/* NOTE: Make sure to change the id while reusing the component */}
                    <div className="c-rm-subbar__accordions" id="subbarCategories">
                    
                        {/* PPL Functions (expanded) ──────────────────────────────── */}
                        <div id="subbar-acc-ppl" className="c-accordion c-accordion--subbar -open">
                            <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar"
                                aria-expanded="true" aria-controls="subbar-body-ppl">
                                <div className="c-collapse__inner">
                                    <span className="-title">PPL Functions</span>
                                </div>
                            </a>
                            <div id="subbar-body-ppl" className="-collapse -show" data-parentid="subbarCategories">
                                <div className="c-accordion__container c-accordion__container--subbar">
                    
                                    {/* Engineering (expanded) */}
                                    <div id="subbar-acc-eng" className="c-accordion c-accordion--subbar-tree">
                                        <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar-tree"
                                            aria-expanded="true" aria-controls="subbar-body-eng">
                                            <div className="c-collapse__inner">
                                                <span className="c-rm-subbar-acc-icon">
                                                    <img src="../assets/rm/images/rm-landing/engineering.svg" alt="Engineering" />
                                                </span>
                                                <span class="-title">Engineering</span>
                                            </div>
                                        </a>
                                        <div id="subbar-body-eng" className="-collapse -show" data-parentid="subbar-body-ppl">
                                            <div className="c-accordion__container c-accordion__container--subbar-tree">
                    
                                                {/* Electrical (expanded) */}
                                                <div id="subbar-acc-elec" className="c-accordion c-accordion--subbar-tree">
                                                    <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar-tree"
                                                        aria-expanded="true" aria-controls="subbar-body-elec">
                                                        <div className="c-collapse__inner">
                                                            <span className="c-rm-subbar-acc-icon">
                                                                <img src="../assets/rm/images/rm-landing/electrical.svg" alt="Electrical" />
                                                            </span>
                                                            <span class="-title">Electrical</span>
                                                        </div>
                                                    </a>
                                                    <div id="subbar-body-elec" class="-collapse -show" data-parentid="subbar-body-eng">
                                                        <div className="c-accordion__container c-accordion__container--subbar-tree">
                    
                                                            {/* Transmission (expanded) */}
                                                            <div id="subbar-acc-trans" className="c-accordion c-accordion--subbar-tree">
                                                                <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar-tree"
                                                                    aria-expanded="true" aria-controls="subbar-body-trans">
                                                                    <div className="c-collapse__inner">
                                                                        <span className="c-rm-subbar-acc-icon">
                                                                            <img src="../assets/rm/images/rm-landing/heirarchy.svg" alt="Transmission" />
                                                                        </span>
                                                                        <span className="-title">Transmission</span>
                                                                    </div>
                                                                </a>
                                                                <div id="subbar-body-trans" class="-collapse -show" data-parentid="subbar-body-elec">
                                                                    <div className="c-accordion__container c-accordion__container--subbar-tree">
                    
                                                                        {/* High Voltage (expanded) */}
                                                                        <div id="subbar-acc-hv" className="c-accordion c-accordion--subbar-tree">
                                                                            <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar-tree"
                                                                                aria-expanded="true" aria-controls="subbar-body-hv">
                                                                                <div className="c-collapse__inner">
                                                                                    <span className="c-rm-subbar-acc-icon">
                                                                                        <img src="../assets/rm/images/rm-landing/high-volt.svg" alt="High Voltage" />
                                                                                    </span>
                                                                                    <span class="-title">High Voltage</span>
                                                                                </div>
                                                                            </a>
                                                                            <div id="subbar-body-hv" class="-collapse -show" data-parentid="subbar-body-trans">
                                                                                <div className="c-accordion__container c-accordion__container--subbar-tree">
                    
                                                                                    {/* Substations (expanded) */}
                                                                                    <div id="subbar-acc-sub" className="c-accordion c-accordion--subbar-tree">
                                                                                        <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar-tree">
                                                                                            aria-expanded="true" aria-controls="subbar-body-sub"
                                                                                            <div className="c-collapse__inner">
                                                                                                <span className="c-rm-subbar-acc-icon">
                                                                                                    <img src="../assets/rm/images/rm-landing/substations.svg" alt="Substations" />
                                                                                                </span>
                                                                                                <span class="-title">Substations</span>
                                                                                            </div>
                                                                                        </a>
                                                                                        <div id="subbar-body-sub" className="-collapse -show" data-parentid="subbar-body-hv">
                                                                                            <div className="c-accordion__container c-accordion__container--subbar-tree">
                                                                                                <a href="javascript:;" className="c-rm-subbar-acc-leaf -active">
                                                                                                    <span className="c-rm-subbar-acc-icon">
                                                                                                        <img src="../assets/rm/images/rm-landing/relays.svg" alt="Protection Relays" />
                                                                                                    </span>
                                                                                                    Protection Relays
                                                                                                </a>
                                                                                                <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                                                                    <span className="c-rm-subbar-acc-icon">
                                                                                                        <img src="../assets/rm/images/rm-landing/breakers.svg" alt="Breakers" />
                                                                                                    </span>
                                                                                                    Breakers &amp; Swit...
                                                                                                </a>
                                                                                            </div>
                                                                                        </div>
                                                                                    </div>
                    
                                                                                    {/* Medium Voltage (leaf) */}
                                                                                     <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                                                        <span className="c-rm-subbar-acc-icon">
                                                                                            <img src="../assets/rm/images/rm-landing/lines.svg" alt="Overhead Lines" />
                                                                                        </span>
                                                                                        Overhead Lines
                                                                                    </a>
                    
                                                                                </div>
                                                                            </div>
                                                                        </div>
                    
                                                                        {/* Distribution (leaf) */}
                                                                        <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                                            <span className="c-rm-subbar-acc-icon">
                                                                                <img src="../assets/rm/images/rm-landing/mid-volt.svg" alt="Medium Voltage" />
                                                                            </span>
                                                                            Medium Voltage
                                                                        </a>
                    
                                                                    </div>
                                                                </div>
                                                            </div>
                    
                                                            {/* Mechanical (leaf) */}
                                                            <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                                <span className="c-rm-subbar-acc-icon">
                                                                    <img src="../assets/rm/images/rm-landing/heirarchy.svg" alt="Distribution" />
                                                                </span>
                                                                Distribution
                                                            </a>
                    
                                                        </div>
                                                    </div>
                                                </div>
                                                <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                    <span className="c-rm-subbar-acc-icon">
                                                        <img src="../assets/rm/images/rm-landing/mechanical.svg" alt="Mechanical" />
                                                    </span>
                                                    Mechanical
                                                </a>
                                                <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                    <span className="c-rm-subbar-acc-icon">
                                                        <img src="../assets/rm/images/rm-landing/civil.svg" alt="Civil" />
                                                    </span>
                                                    Civil
                                                </a>
                    
                                            </div>
                                        </div>
                                    </div>
                    
                                    {/* Customer Service (collapsed) */}
                                    <div id="subbar-acc-cs" className="c-accordion c-accordion--subbar-tree">
                                        <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar-tree"
                                            aria-expanded="false" aria-controls="subbar-body-cs">
                                            <div className="c-collapse__inner">
                                                <span className="c-rm-subbar-acc-icon">
                                                    <img src="../assets/rm/images/rm-landing/customer.svg" alt="Customer" />
                                                </span>
                                                <span className="-title">Customer Service</span>
                                            </div>
                                        </a>
                                        <div id="subbar-body-cs" className="-collapse" data-parentid="subbar-body-ppl">
                                            <div className="c-accordion__container c-accordion__container--subbar-tree">
                                                <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                    <span className="c-rm-subbar-acc-icon">
                                                        <img src="../assets/rm/images/rm-landing/customer.svg" alt="Customer" />
                                                    </span>
                                                    Customer Service
                                                </a>
                                            </div>
                                        </div>
                                    </div>
                    
                                    {/* Field Services (collapsed) */}
                                    <div id="subbar-acc-fs" className="c-accordion c-accordion--subbar-tree">
                                        <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar-tree"
                                            aria-expanded="false" aria-controls="subbar-body-fs">
                                            <div className="c-collapse__inner">
                                                <span className="c-rm-subbar-acc-icon">
                                                    <img src="../assets/rm/images/rm-landing/field.svg" alt="Field Services" />
                                                </span>
                                                <span className="-title">Field Services</span>
                                            </div>
                                        </a>
                                        <div id="subbar-body-fs" className="-collapse" data-parentid="subbar-body-ppl">
                                            <div className="c-accordion__container c-accordion__container--subbar-tree">
                                                <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                    <span className="c-rm-subbar-acc-icon">
                                                        <img src="../assets/rm/images/rm-landing/field.svg" alt="Field Services" />
                                                    </span>
                                                    Field Services
                                                </a>
                                            </div>
                                        </div>
                                    </div>
                    
                                    {/* Finance (collapsed) */}
                                    <div id="subbar-acc-fin" className="c-accordion c-accordion--subbar-tree">
                                        <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar-tree"
                                            aria-expanded="false" aria-controls="subbar-body-fin">
                                            <div className="c-collapse__inner">
                                                <span className="c-rm-subbar-acc-icon">
                                                        <img src="../assets/rm/images/rm-landing/finance.svg" alt="Finance" />
                                                </span>
                                                <span className="-title">Finance</span>
                                            </div>
                                        </a>
                                        <div id="subbar-body-fin" className="-collapse" data-parentid="subbar-body-ppl">
                                            <div className="c-accordion__container c-accordion__container--subbar-tree">
                                                <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                    <span className="c-rm-subbar-acc-icon">
                                                        <img src="../assets/rm/images/rm-landing/finance.svg" alt="Finance" />
                                                    </span>
                                                    Finance
                                                </a>
                                            </div>
                                        </div>
                                    </div>
                    
                                    {/* Grid Operations (collapsed) */}
                                    <div id="subbar-acc-go" className="c-accordion c-accordion--subbar-tree">
                                        <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar-tree"
                                            aria-expanded="false" aria-controls="subbar-body-go">
                                            <div className="c-collapse__inner">
                                                <span className="c-rm-subbar-acc-icon">
                                                    <img src="../assets/rm/images/rm-landing/grid.svg" alt="Grid" />
                                                </span>
                                                <span className="-title">Grid Operations</span>
                                            </div>
                                        </a>
                                        <div id="subbar-body-go" className="-collapse" data-parentid="subbar-body-ppl">
                                            <div className="c-accordion__container c-accordion__container--subbar-tree">
                                                <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                    <span className="c-rm-subbar-acc-icon">
                                                        <img src="../assets/rm/images/rm-landing/grid.svg" alt="Grid" />
                                                    </span>
                                                    Grid Operations
                                                </a>
                                            </div>
                                        </div>
                                    </div>
                    
                                    {/* IT (collapsed) */}
                                    <div id="subbar-acc-it" className="c-accordion c-accordion--subbar-tree">
                                        <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar-tree"
                                            aria-expanded="false" aria-controls="subbar-body-it">
                                            <div className="c-collapse__inner">
                                                <span className="c-rm-subbar-acc-icon">
                                                    <img src="../assets/rm/images/rm-landing/it.svg" alt="IT" />
                                                </span>
                                                <span className="-title">IT</span>
                                            </div>
                                        </a>
                                        <div id="subbar-body-it" className="-collapse" data-parentid="subbar-body-ppl">
                                            <div className="c-accordion__container c-accordion__container--subbar-tree">
                                                <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                    <span className="c-rm-subbar-acc-icon">
                                                        <img src="../assets/rm/images/rm-landing/it.svg" alt="IT" />
                                                    </span>
                                                    IT
                                                </a>
                                            </div>
                                        </div>
                                    </div>
                    
                                </div>
                            </div>
                        </div>
                    
                        {/* ── Accenture Skills (collapsed) ──────────────────────────── */}
                        <div id="subbar-acc-as" className="c-accordion c-accordion--subbar">
                            <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar"
                                aria-expanded="false" aria-controls="subbar-body-as">
                                <div className="c-collapse__inner">
                                    <span className="-title">Accenture Skills</span>
                                </div>
                            </a>
                            <div id="subbar-body-as" className="-collapse" data-parentid="subbarCategories">
                                <div className="c-accordion__container c-accordion__container--subbar">
                                    <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                        <span className="c-rm-subbar-acc-icon">
                                            <img src="../assets/rm/images/rm-landing/mechanical.svg" alt="Mechanical" />
                                        </span>
                                        Accenture Skills Container
                                    </a>
                                </div>
                            </div>
                        </div>
                    
                        {/* ── Accenture Tools (collapsed) ───────────────────────────── */}
                        <div id="subbar-acc-at" className="c-accordion c-accordion--subbar">
                            <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar"
                                aria-expanded="false" aria-controls="subbar-body-at">
                                <div className="c-collapse__inner">
                                    <span className="-title">Accenture Tools</span>
                                </div>
                            </a>
                            <div id="subbar-body-at" className="-collapse" data-parentid="subbarCategories">
                                <div className="c-accordion__container c-accordion__container--subbar">
                                    <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                        <span className="c-rm-subbar-acc-icon">
                                            <img src="../assets/rm/images/rm-landing/mechanical.svg" alt="Mechanical" />
                                        </span>
                                        Accenture Tools Container
                                    </a>
                                </div>
                            </div>
                        </div>
                    
                        {/* ── PPL System (collapsed) ────────────────────────────────── */}
                        <div id="subbar-acc-ps" className="c-accordion c-accordion--subbar">
                            <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar"
                                aria-expanded="false" aria-controls="subbar-body-ps">
                                <div className="c-collapse__inner">
                                    <span className="-title">PPL System</span>
                                </div>
                            </a>
                            <div id="subbar-body-ps" className="-collapse" data-parentid="subbarCategories">
                                <div className="c-accordion__container c-accordion__container--subbar">
                                    <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                        <span className="c-rm-subbar-acc-icon">
                                            <img src="../assets/rm/images/rm-landing/mechanical.svg" alt="Mechanical" />
                                        </span>
                                        PPL System Container
                                    </a>
                                </div>
                            </div>
                        </div>
                    
                        {/* ── Service Areas (collapsed) ─────────────────────────────── */}
                        <div id="subbar-acc-sa" className="c-accordion c-accordion--subbar">
                            <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar"
                                aria-expanded="false" aria-controls="subbar-body-sa">
                                <div className="c-collapse__inner">
                                    <span className="-title">Service Areas</span>
                                </div>
                            </a>
                            <div id="subbar-body-sa" class="-collapse" data-parentid="subbarCategories">
                                <div className="c-accordion__container c-accordion__container--subbar">
                                    <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                        <span className="c-rm-subbar-acc-icon">
                                            <img src="../assets/rm/images/rm-landing/mechanical.svg" alt="Mechanical" />
                                        </span>
                                        Service Areas Container
                                    </a>
                                </div>
                            </div>
                        </div>
                    
                        {/* ── SAP BOB (collapsed) ───────────────────────────────────── */}
                        <div id="subbar-acc-sb" className="c-accordion c-accordion--subbar">
                            <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar"
                                aria-expanded="false" aria-controls="subbar-body-sb">
                                <div className="c-collapse__inner">
                                    <span className="-title">SAP BOB</span>
                                </div>
                            </a>
                            <div id="subbar-body-sb" className="-collapse" data-parentid="subbarCategories">
                                <div className="c-accordion__container c-accordion__container--subbar">
                                    <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                        <span className="c-rm-subbar-acc-icon">
                                            <img src="../assets/rm/images/rm-landing/mechanical.svg" alt="Mechanical" />
                                        </span>
                                        SAP BOB container
                                    </a>
                                </div>
                            </div>
                        </div>
                    
                    </div>    </div>
                <div className="c-rm-subbar__footer">
                    <a href="javascript:;" className="c-rm-subbar__toggle">
                        <img src="../assets/rm/images/rm-landing/toggle.svg" alt="Toggle" />
                    </a>
                </div>
            </div>        <div className="c-rm-marketplace__content -analytics">
                <div className="c-rm-marketplace__content-left">
                    {/* <div className="c-rm-analytics__back">
                        <a href="javascript:;" className=""><img src="../assets/rm/images/analytics/back.svg" alt="Back" /></a>
                        <span>Agent Details</span>
                    </div>
                    <div className="c-rm-analytics__title">Accounts Payable Analytics</div>
                    <div className="c-rm-analytics__info">
                        Holiday Information Agent is an enterprise-grade AI agent designed to help HR teams and <a href="javascript:;">see more</a>
                    </div>
                    <div className="c-rm-analytics__values">
                        <div className="c-rm-analytics__chip">Protection Relays</div>
                        <div className="c-rm-analytics__value"><img src="../assets/rm/images/analytics/star.svg" alt="Star" />4.0</div>
                        <div className="c-rm-analytics__value">Microsoft • v1.2</div>
                        <div className="c-rm-analytics__value -green"><img src="../assets/rm/images/analytics/check.svg" alt="Verified" />Verified</div>
                        <div className="c-rm-analytics__value -green"><img src="../assets/rm/images/analytics/lock.svg" alt="Secured" />Secured</div>
                        <div className="c-rm-analytics__value -green"><img src="../assets/rm/images/analytics/shield.svg" alt="NHSE Compliant" />NHSE Compliant</div>
                    </div>
                    <div className="c-rm-analytics__links">
                        <a href="javascript:;" className="c-rm-analytics__link -active" data-ilink="analytics-overview">Overview</a>
                        <a href="javascript:;" className="c-rm-analytics__link" data-ilink="analytics-roi">ROI & Value</a>
                        <a href="javascript:;" className="c-rm-analytics__link" data-ilink="analytics-price">Pricing</a>
                        <a href="javascript:;" className="c-rm-analytics__link" data-ilink="analytics-tech">Technical</a>
                        <a href="javascript:;" className="c-rm-analytics__link" data-ilink="analytics-compliance">Compliance</a>
                        <a href="javascript:;" className="c-rm-analytics__link" data-ilink="analytics-wiki">Wiki</a>
                        <a href="javascript:;" className="c-rm-analytics__link" data-ilink="analytics-docs">Tech Docs</a>
                    </div> */}
                    <div className="c-rm-analytics__content">
                        {/* <div className="c-rm-analytics__content-wrap -show" data-investment="analytics-overview">
                            <div className="c-rm-analytics__text">The agent provides visibility into mandatory holidays, floating holidays, regional observances, and organization-specific leave policies, enabling employees to plan time off effectively and stay aligned with corporate schedules. By centralizing holiday data and simplifying access, it reduces dependency on manual lookup and improves workforce planning efficiency.</div>
                            <div className="c-rm-analytics__subtitle">Key Capabilities</div>
                            <div className="c-rm-analytics__capabilities">
                                <div className="c-rm-analytics__capability">
                                    <div className="c-rm-analytics__capability-icon"><img src="../assets/rm/images/analytics/efficiency.svg" alt="Efficiency" /></div>
                                    <div className="c-rm-analytics__capability-content">
                                        <div className="c-rm-analytics__capability-title">Efficiency Gain</div>
                                        <div className="c-rm-analytics__capability-desc">Analyzes data to predict customer purchase patterns</div>
                                    </div>
                                </div>
                                <div className="c-rm-analytics__capability">
                                    <div className="c-rm-analytics__capability-icon"><img src="../assets/rm/images/analytics/pattern.svg" alt="Pattern" /></div>
                                    <div className="c-rm-analytics__capability-content">
                                        <div className="c-rm-analytics__capability-title">Pattern Recognition</div>
                                        <div className="c-rm-analytics__capability-desc">Analyzes data to identify recurring trends</div>
                                    </div>
                                </div>
                                <div className="c-rm-analytics__capability">
                                    <div className="c-rm-analytics__capability-icon"><img src="../assets/rm/images/analytics/report.svg" alt="Report" /></div>
                                    <div className="c-rm-analytics__capability-content">
                                        <div className="c-rm-analytics__capability-title">Report Generation</div>
                                        <div className="c-rm-analytics__capability-desc">Generates reports with key metrics and insights</div>
                                    </div>
                                </div>
                                <div className="c-rm-analytics__capability">
                                    <div className="c-rm-analytics__capability-icon"><img src="../assets/rm/images/analytics/analysis.svg" alt="Analysis" /></div>
                                    <div className="c-rm-analytics__capability-content">
                                        <div className="c-rm-analytics__capability-title">Real-Time Analysis</div>
                                        <div className="c-rm-analytics__capability-desc">Provides real-time insights into customer actions</div>
                                    </div>
                                </div>
                            </div>
                            <div className="c-rm-analytics__subtitle">Preview</div>
                            <div className="c-rm-analytics__videos">
                                <div className="c-rm-analytics__video">
                                    <video width="100%" height="100%" poster="../assets/rm/images/analytics/video1.png">
                                        <source src="#" type="video/mp4"/>
                                    </video>
                                    <button className="-playpause"></button>
                                </div>
                                <div className="c-rm-analytics__video">
                                    <video width="100%" height="100%" poster="../assets/rm/images/analytics/video2.png">
                                        <source src="#" type="video/mp4"/>
                                    </video>
                                    <button className="-playpause"></button>
                                </div>
                                <div className="c-rm-analytics__video">
                                    <video width="100%" height="100%" poster="../assets/rm/images/analytics/video3.png">
                                        <source src="#" type="video/mp4"/>
                                    </video>
                                    <button className="-playpause"></button>
                                </div>
                            </div>
                            <div className="c-rm-analytics__subtitle">Example Use Cases</div>
                            <div className="c-rm-analytics__usecases">
                                <div className="c-rm-analytics__usecase">
                                    Customer segmentation for targeted marketing
                                </div>
                                <div className="c-rm-analytics__usecase">
                                    Churn prediction and prevention strategies
                                </div>
                                <div className="c-rm-analytics__usecase">
                                    Personalized engine for product reccomendations
                                </div>
                            </div>
                        </div> */}
                        <div className="c-rm-analytics__content-wrap" data-investment="analytics-roi">
                            <div className="c-rm-analytics__text">Value metrics and ROI breakdown for this agent</div>
                            <div className="c-rm-analytics__investment-cards">
                                <div className="c-rm-analytics__investment-card -roi">
                                    <div className="c-rm-analytics__investment-card-value">638%</div>
                                    <div className="c-rm-analytics__investment-card-label">ROI Score</div>
                                </div>
                                <div className="c-rm-analytics__investment-card -roi">
                                    <div className="c-rm-analytics__investment-card-value">$21,380</div>
                                    <div className="c-rm-analytics__investment-card-label">Net Value/mo</div>
                                </div>
                                <div className="c-rm-analytics__investment-card">
                                    <div className="c-rm-analytics__investment-card-value">412h</div>
                                    <div className="c-rm-analytics__investment-card-label">Time Saved/mo</div>
                                </div>
                                <div className="c-rm-analytics__investment-card">
                                    <div className="c-rm-analytics__investment-card-value">$24,720</div>
                                    <div className="c-rm-analytics__investment-card-label">Cost avoided/mo</div>
                                </div>
                            </div>
                            <div className="c-rm-analytics__investment-progress">
                                <div className="c-rm-analytics__investment-progress-header">
                                    <span>ROI Performance</span>
                                    <span>638% of baseline</span>
                                </div>
                                <div className="c-rm-analytics__investment-progress-bar">
                                    <div role="progressbar" style={{width: "60%"}} aria-valuenow="60%" aria-valuemin="0" aria-valuemax="100"></div>
                                </div>
                                <div className="c-rm-analytics__investment-progress-values">
                                    <span>0%</span>
                                    <span>500%</span>
                                    <span>1000%</span>
                                </div>
                            </div>
                            <div className="c-rm-analytics__investment-title">Business Context</div>
                            <div className="c-rm-analytics__investment-row">
                                <div className="c-rm-analytics__investment-col">
                                    <div className="c-rm-analytics__investment-block">
                                        <div className="c-rm-analytics__investment-block-header">Problem Solved</div>
                                        <div className="c-rm-analytics__investment-block-body">
                                            <div>Marketing Teams spends 2+ days</div>
                                            <div>manually analyzing customer data</div>
                                        </div>
                                    </div>
                                </div>
                                <div className="c-rm-analytics__investment-col">
                                    <div className="c-rm-analytics__investment-block">
                                        <div className="c-rm-analytics__investment-block-header">Expected Outcome</div>
                                        <div className="c-rm-analytics__investment-block-body">
                                            <div>Marketing Teams spends 2+ days</div>
                                            <div>manually analyzing customer data</div>
                                        </div>
                                    </div>
                                </div>
                                <div className="c-rm-analytics__investment-col">
                                    <div className="c-rm-analytics__investment-block">
                                        <div className="c-rm-analytics__investment-block-header">Manual Process Replaced</div>
                                        <div className="c-rm-analytics__investment-block-body">
                                            <div>Manual Customer Data analysis and report creation</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div className="c-rm-analytics__investment-title">Expected vs Actual Performance</div>
                            <div className="c-rm-analytics__investment-table">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Metric</th>
                                            <th className="c-text-center">Expected</th>
                                            <th className="c-text-center">Actual</th>
                                            <th className="c-text-right">Variance</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td>Time saved (hrs/mo)</td>
                                            <td className="c-text-center">480</td>
                                            <td className="c-text-center">412</td>
                                            <td className="c-text-right -green">-14%</td>
                                        </tr>
                                        <tr>
                                            <td>Cost avoided ($/mo)</td>
                                            <td className="c-text-center">$28,000</td>
                                            <td className="c-text-center">$24,720</td>
                                            <td className="c-text-right -green">-14%</td>
                                        </tr>
                                        <tr>
                                            <td>Agent Cost ($/mo)</td>
                                            <td className="c-text-center">-</td>
                                            <td className="c-text-center">$3,340</td>
                                            <td className="c-text-right">-</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                            <div className="c-rm-analytics__investment-values">
                                <span className="c-rm-analytics__investment-value"><img src="../assets/rm/images/analytics/target.svg" alt="Target"/><div><span>Target Users:</span> Business</div></span>
                                <span className="c-rm-analytics__investment-value"><img src="../assets/rm/images/analytics/graph.svg" alt="Graph"/><div><span>Usage:</span> High</div></span>
                                <span className="c-rm-analytics__investment-value"><img src="../assets/rm/images/analytics/dept.svg" alt="Dept"/><div><span>Departments:</span> Marketing, Sales, Products</div></span>
                            </div>
                        </div>
                        <div className="c-rm-analytics__content-wrap" data-investment="analytics-price">
                            <div className="c-rm-analytics__price">
                                <div className="c-rm-analytics__price-left">
                                    <div className="c-rm-analytics__price-cards">
                                        <div className="c-rm-analytics__price-card">
                                            <div className="c-rm-analytics__price-card-label">Pricing Model</div>
                                            <div className="c-rm-analytics__price-card-value">Subscription Based</div>
                                        </div>
                                        <div className="c-rm-analytics__price-card">
                                            <div className="c-rm-analytics__price-card-label">Base Price</div>
                                            <div className="c-rm-analytics__price-card-value">$10</div>
                                        </div>
                                        <div className="c-rm-analytics__price-card">
                                            <div className="c-rm-analytics__price-card-label">Per Run</div>
                                            <div className="c-rm-analytics__price-card-value">$0.00</div>
                                        </div>
                                        <div className="c-rm-analytics__price-card">
                                            <div className="c-rm-analytics__price-card-label">Est Monthly Cost</div>
                                            <div className="c-rm-analytics__price-card-value">$10</div>
                                        </div>
                                    </div>
                                    <div className="c-rm-analytics__price-tier">
                                        <div className="c-rm-analytics__price-tier-title">Enterprise Tier</div>
                                        <div className="c-rm-analytics__price-tier-features">
                                            <div className="c-rm-analytics__price-tier-feature"><img src="../assets/rm/images/analytics/check.svg" alt="check"/>Unlimited Users</div>
                                            <div className="c-rm-analytics__price-tier-feature"><img src="../assets/rm/images/analytics/check.svg" alt="check"/>HR Policy Support</div>
                                            <div className="c-rm-analytics__price-tier-feature"><img src="../assets/rm/images/analytics/check.svg" alt="check"/>Audit Logging</div>
                                        </div>
                                    </div>
                                </div>
                                <div className="c-rm-analytics__price-right">
                                    <div className="c-rm-analytics__price-breakdown-title">Cost Breakdown</div>
                                    <div className="c-rm-analytics__price-breakdown">
                                        <div className="c-rm-analytics__price-breakdown-item">
                                            <div className="c-rm-analytics__price-breakdown-header">
                                                <div className="c-rm-analytics__price-breakdown-label">Compute</div>
                                                <div className="c-rm-analytics__price-breakdown-value">30%</div>
                                            </div>
                                            <div className="c-rm-analytics__investment-progress-bar">
                                                <div role="progressbar" style={{width: "78%"}} aria-valuenow="78" aria-valuemin="0" aria-valuemax="100"></div>
                                            </div>
                                        </div>
                                        <div className="c-rm-analytics__price-breakdown-item">
                                            <div className="c-rm-analytics__price-breakdown-header">
                                                <div className="c-rm-analytics__price-breakdown-label">API Calls</div>
                                                <div className="c-rm-analytics__price-breakdown-value">30%</div>
                                            </div>
                                            <div className="c-rm-analytics__investment-progress-bar">
                                                <div role="progressbar" style={{width: "35%"}} aria-valuenow="35" aria-valuemin="0" aria-valuemax="100"></div>
                                            </div>
                                        </div>
                                        <div className="c-rm-analytics__price-breakdown-item">
                                            <div className="c-rm-analytics__price-breakdown-header">
                                                <div className="c-rm-analytics__price-breakdown-label">Storage</div>
                                                <div className="c-rm-analytics__price-breakdown-value">30%</div>
                                            </div>
                                            <div className="c-rm-analytics__investment-progress-bar">
                                                <div role="progressbar" style={{width: "55%"}} aria-valuenow="55" aria-valuemin="0" aria-valuemax="100"></div>
                                            </div>
                                        </div>
                                        <div className="c-rm-analytics__price-breakdown-item">
                                            <div className="c-rm-analytics__price-breakdown-header">
                                                <div className="c-rm-analytics__price-breakdown-label">Support</div>
                                                <div className="c-rm-analytics__price-breakdown-value">30%</div>
                                            </div>
                                            <div className="c-rm-analytics__investment-progress-bar">
                                                <div role="progressbar" style={{width: "48%"}} aria-valuenow="48" aria-valuemin="0" aria-valuemax="100"></div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="c-rm-analytics__content-wrap" data-investment="analytics-tech">
                            <div className="c-rm-analytics__text">Simulated run pipeline for Holiday Information Agent</div>
                            <div className="c-rm-analytics__investment-progress">
                                <div className="c-rm-analytics__investment-progress-header">
                                    <span>Estimated Total Duration</span>
                                </div>
                                <div className="c-rm-analytics__investment-progress-bar">
                                    <div role="progressbar" style={{width: "60%"}} aria-valuenow="60" aria-valuemin="0" aria-valuemax="100"></div>
                                </div>
                            </div>
                            <div className="c-rm-analytics__preview">
                                <div className="c-rm-analytics__preview-wrap">
                                    <div className="c-rm-analytics__preview-icon"><img src="../assets/rm/images/analytics/check-filled.svg" alt="check" /></div>
                                    <div className="c-rm-analytics__preview-content">
                                        <div className="c-rm-analytics__preview-title">Step 1: Initialize</div>
                                        <div className="c-rm-analytics__preview-info">Load Customer Insights Analyzer Information</div>
                                    </div>
                                </div>
                                <div className="c-rm-analytics__preview-duration">0.3s</div>
                            </div>
                            <div className="c-rm-analytics__preview">
                                <div className="c-rm-analytics__preview-wrap">
                                    <div className="c-rm-analytics__preview-icon"><img src="../assets/rm/images/analytics/check-filled.svg" alt="check" /></div>
                                    <div className="c-rm-analytics__preview-content">
                                        <div className="c-rm-analytics__preview-title">Step 2: Authenticate</div>
                                        <div className="c-rm-analytics__preview-info">Validate Credentials & Permissions</div>
                                    </div>
                                </div>
                                <div className="c-rm-analytics__preview-duration">0.5s</div>
                            </div>
                            <div className="c-rm-analytics__preview">
                                <div className="c-rm-analytics__preview-wrap">
                                    <div className="c-rm-analytics__preview-icon"><img src="../assets/rm/images/analytics/check-filled.svg" alt="check" /></div>
                                    <div className="c-rm-analytics__preview-content">
                                        <div className="c-rm-analytics__preview-title">Step 3: Connect</div>
                                        <div className="c-rm-analytics__preview-info">Connect to API</div>
                                    </div>
                                </div>
                                <div className="c-rm-analytics__preview-duration">1.2s</div>
                            </div>
                            <div className="c-rm-analytics__preview">
                                <div className="c-rm-analytics__preview-wrap">
                                    <div className="c-rm-analytics__preview-icon"><img src="../assets/rm/images/analytics/check-filled.svg" alt="check" /></div>
                                    <div className="c-rm-analytics__preview-content">
                                        <div className="c-rm-analytics__preview-title">Step 4: Process</div>
                                        <div className="c-rm-analytics__preview-info">Execute Primary analysis pipeline</div>
                                    </div>
                                </div>
                                <div className="c-rm-analytics__preview-duration">0.3s</div>
                            </div>
                            <div className="c-rm-analytics__preview">
                                <div className="c-rm-analytics__preview-wrap">
                                    <div className="c-rm-analytics__preview-icon"><img src="../assets/rm/images/analytics/check-filled.svg" alt="check" /></div>
                                    <div className="c-rm-analytics__preview-content">
                                        <div className="c-rm-analytics__preview-title">Step 5: Validate</div>
                                        <div className="c-rm-analytics__preview-info">Run Compliance & quality checks</div>
                                    </div>
                                </div>
                                <div className="c-rm-analytics__preview-duration">0.3s</div>
                            </div>
                            <div className="c-rm-analytics__preview">
                                <div className="c-rm-analytics__preview-wrap">
                                    <div className="c-rm-analytics__preview-icon"><img src="../assets/rm/images/analytics/check-filled.svg" alt="check"/></div>
                                    <div className="c-rm-analytics__preview-content">
                                        <div className="c-rm-analytics__preview-title">Step 6: Output</div>
                                        <div className="c-rm-analytics__preview-info">Generate Results & notifications</div>
                                    </div>
                                </div>
                                <div className="c-rm-analytics__preview-duration">0.3s</div>
                            </div>
                        </div>
                        <div className="c-rm-analytics__content-wrap" data-investment="analytics-compliance">
                            <div className="c-rm-analytics__text">All releases for Holiday Information Agent</div>
                            <div className="c-rm-analytics__investment-cards -compliance">
                                <div className="c-rm-analytics__investment-card -roi">
                                    <div className="c-rm-analytics__investment-card-value">1</div>
                                    <div className="c-rm-analytics__investment-card-label">Passed</div>
                                </div>
                                <div className="c-rm-analytics__investment-card">
                                    <div className="c-rm-analytics__investment-card-value">0</div>
                                    <div className="c-rm-analytics__investment-card-label">Warnings</div>
                                </div>
                                <div className="c-rm-analytics__investment-card">
                                    <div className="c-rm-analytics__investment-card-value">0</div>
                                    <div className="c-rm-analytics__investment-card-label">N/A</div>
                                </div>
                            </div>
                            <div className="c-rm-analytics__investment-table">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Check</th>
                                            <th>Status</th>
                                            <th>Standard/Version</th>
                                            <th>Last Audit</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td>A2A Compliance Agent</td>
                                            <td>
                                                <span class="-status">Current</span>
                                            </td>
                                            <td>v2.1</td>
                                            <td>2026-02-25</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        <div className="c-rm-analytics__content-wrap" data-investment="analytics-wiki"> 
                            <div className="c-rm-analytics__text">Knowledge base for Holiday Information Agent</div>
                            <div className="c-accordion c-rm-analytics__accordion">
                                <a href="javascript:;" role="button" className="c-collapse" aria-expanded="false" aria-controls="info-overview">
                                    <div className="c-collapse__inner">
                                        <span className="-title">Overview</span>
                                    </div>
                                </a>
                                {/* NOTE: Make sure to change the id while resusing the component  */}
                                <div id="info-overview" class="-collapse" >
                                    <div className="c-accordion__container">
                                        <p>AI agent for HR and Employee Experience teams that provides accurate holiday and calendar information by aggregating regional calendars, company policies, and historical records.</p>
                                    </div>
                                </div>
                            </div>
                            <div className="c-accordion c-rm-analytics__accordion">
                                <a href="javascript:;" role="button" className="c-collapse" aria-expanded="false" aria-controls="info-arc">
                                    <div className="c-collapse__inner">
                                        <span className="-title">Architecture</span>
                                    </div>
                                </a>
                                {/* NOTE: Make sure to change the id while resusing the component  */}
                                <div id="info-arc" class="-collapse" >
                                    <div className="c-accordion__container">
                                        <p>Content will be published soon</p>
                                    </div>
                                </div>
                            </div>
                            <div className="c-accordion c-rm-analytics__accordion">
                                <a href="javascript:;" role="button" className="c-collapse" aria-expanded="false" aria-controls="info-case">
                                    <div className="c-collapse__inner">
                                        <span className="-title">Use Cases</span>
                                    </div>
                                </a>
                                {/* NOTE: Make sure to change the id while resusing the component  */}
                                <div id="info-case" class="-collapse" >
                                    <div className="c-accordion__container">
                                        <p>Content will be published soon</p>
                                    </div>
                                </div>
                            </div>
                            <div className="c-accordion c-rm-analytics__accordion">
                                <a href="javascript:;" role="button" className="c-collapse" aria-expanded="false" aria-controls="info-data">
                                    <div className="c-collapse__inner">
                                        <span className="-title">Data Sources</span>
                                    </div>
                                </a>
                                {/* NOTE: Make sure to change the id while resusing the component  */}
                                <div id="info-data" className="-collapse" >
                                    <div className="c-accordion__container">
                                        <p>Content will be published soon</p>
                                    </div>
                                </div>
                            </div>
                            <div className="c-accordion c-rm-analytics__accordion">
                                <a href="javascript:;" role="button" className="c-collapse" aria-expanded="false" aria-controls="info-limit">
                                    <div className="c-collapse__inner">
                                        <span className="-title">Limitations</span>
                                    </div>
                                </a>
                                {/* NOTE: Make sure to change the id while resusing the component  */}
                                <div id="info-limit" className="-collapse" >
                                    <div className="c-accordion__container">
                                        <p>Content will be published soon</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="c-rm-analytics__content-wrap" data-investment="analytics-docs">
                            <div className="c-rm-analytics__text">All releases for Holiday Information Agent</div>
                            <div className="c-rm-analytics__docs-cards">
                                <div className="c-rm-analytics__docs-card">
                                    <div className="c-rm-analytics__docs-card-header">
                                        <div className="c-rm-analytics__docs-card-icon"><img src="../assets/rm/images/analytics/api.svg" alt="api"/></div>
                                        <div className="c-rm-analytics__docs-card-title">API & Reference</div>
                                    </div>
                                    <div className="c-rm-analytics__docs-card-body">
                                        <div className="c-rm-analytics__docs-card-desc">Knowledge base for Holiday Information Agent</div>
                                        <div className="c-rm-analytics__docs-card-status"><img src="../assets/rm/images/analytics/clock1.svg" alt="clock"/>Coming Soon</div>
                                    </div>
                                </div>
                                <div className="c-rm-analytics__docs-card">
                                    <div className="c-rm-analytics__docs-card-header">
                                        <div className="c-rm-analytics__docs-card-icon"><img src="../assets/rm/images/analytics/notes.svg" alt="notes"/></div>
                                        <div className="c-rm-analytics__docs-card-title">Integration Guide</div>
                                    </div>
                                    <div className="c-rm-analytics__docs-card-body">
                                        <div className="c-rm-analytics__docs-card-desc">Connect to systems</div>
                                        <div className="c-rm-analytics__docs-card-status"><img src="../assets/rm/images/analytics/clock1.svg" alt="clock"/>Coming Soon</div>
                                    </div>
                                </div>
                                <div className="c-rm-analytics__docs-card">
                                    <div className="c-rm-analytics__docs-card-header">
                                        <div className="c-rm-analytics__docs-card-icon"><img src="../assets/rm/images/analytics/data.svg" alt="data"/></div>
                                        <div className="c-rm-analytics__docs-card-title">Configuration Schema</div>
                                    </div>
                                    <div className="c-rm-analytics__docs-card-body">
                                        <div className="c-rm-analytics__docs-card-desc">YAML/JSON config parameters</div>
                                        <div className="c-rm-analytics__docs-card-status"><img src="../assets/rm/images/analytics/clock1.svg" alt="clock"/>Coming Soon</div>
                                    </div>
                                </div>
                                <div className="c-rm-analytics__docs-card">
                                    <div className="c-rm-analytics__docs-card-header">
                                        <div className="c-rm-analytics__docs-card-icon"><img src="../assets/rm/images/analytics/runbook.svg" alt="runbook"/></div>
                                        <div className="c-rm-analytics__docs-card-title">Runbook</div>
                                    </div>
                                    <div className="c-rm-analytics__docs-card-body">
                                        <div className="c-rm-analytics__docs-card-desc">Operational procedures & troubleshooting</div>
                                        <div className="c-rm-analytics__docs-card-status"><img src="../assets/rm/images/analytics/clock1.svg" alt="clock"/>Coming Soon</div>
                                    </div>
                                </div>
                                <div className="c-rm-analytics__docs-card">
                                    <div className="c-rm-analytics__docs-card-header">
                                        <div className="c-rm-analytics__docs-card-icon"><img src="../assets/rm/images/analytics/schema.svg" alt="schema"/></div>
                                        <div className="c-rm-analytics__docs-card-title">Data Dictionary</div>
                                    </div>
                                    <div className="c-rm-analytics__docs-card-body">
                                        <div className="c-rm-analytics__docs-card-desc">Input/output field definitions</div>
                                        <div className="c-rm-analytics__docs-card-status"><img src="../assets/rm/images/analytics/clock1.svg" alt="clock"/>Coming Soon</div>
                                    </div>
                                </div>
                                <div className="c-rm-analytics__docs-card">
                                    <div className="c-rm-analytics__docs-card-header">
                                        <div className="c-rm-analytics__docs-card-icon"><img src="../assets/rm/images/analytics/guide.svg" alt="guide"/></div>
                                        <div className="c-rm-analytics__docs-card-title">Release Notes</div>
                                    </div>
                                    <div className="c-rm-analytics__docs-card-body">
                                        <div className="c-rm-analytics__docs-card-desc">Changelog & migration guides</div>
                                        <div className="c-rm-analytics__docs-card-status"><img src="../assets/rm/images/analytics/clock1.svg" alt="clock"/>Coming Soon</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="c-rm-analytics__agent">
                    <div className="c-rm-analytics__agent-section">
                        <div className="c-rm-analytics__agent-body">
                            <div className="c-rm-analytics__agent-run">Per Run <span>$0.023</span></div>
                            <div className="c-rm-analytics__agent-cost">Estimated monthly cost <span>$3,340</span></div>
                            <a href="javascript:;" className="c-rm-marketplace__btn -primary -lg">Run Agent<i className="icon-chevron-right"></i></a>
                        </div>
                    </div>
                    <div className="c-rm-analytics__agent-section">
                        <div className="c-rm-analytics__agent-title">ROI Summary</div>
                        <div className="c-rm-analytics__agent-body">
                            <div className="c-rm-analytics__agent-value">
                                <div className="-label"><img src="../assets/rm/images/analytics/savings.svg" alt="Monthly Savings"/>Monthly Savings</div>
                                <span className="-value -green">$5,000</span>
                            </div>
                            <div className="c-rm-analytics__agent-value">
                                <div className="-label"><img src="../assets/rm/images/analytics/hours-saved.svg" alt="Hours Saved"/>Hours Saved</div>
                                <span className="-value">200 <span className="-unit">hr</span></span>
                            </div>
                            <div className="c-rm-analytics__agent-value">
                                <div className="-label"><img src="../assets/rm/images/analytics/error-reduction.svg" alt="Error Reduction"/>Error Reduction</div>
                                <span className="-value">60%</span>
                            </div>
                            <div className="c-rm-analytics__agent-value">
                                <div className="-label"><img src="../assets/rm/images/analytics/payback-period.svg" alt="Payback Period"/>Payback Period</div>
                                <span className="-value">1 month</span>
                            </div>
                            <div className="c-rm-analytics__agent-value">
                                <div className="-label"><img src="../assets/rm/images/analytics/adoption-rate.svg" alt="Adoption Rate"/>Adoption Rate</div>
                                <span className="-value">50%</span>
                            </div>
                        </div>
                    </div>
                    <div className="c-rm-analytics__agent-section">
                        <div className="c-rm-analytics__agent-title">Integrations</div>
                        <div className="c-rm-analytics__agent-body">
                            <div className="c-rm-analytics__agent-chips">
                                <span className="c-rm-analytics__agent-chip">Workday</span>
                                <span className="c-rm-analytics__agent-chip">HRMS</span>
                                <span className="c-rm-analytics__agent-chip">SPDC</span>
                                <span className="c-rm-analytics__agent-chip">Calendar Systems</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>    
</div>     
        </div>
        <script src="../assets/toolkit/scripts/toolkit.js"></script>
        <script src="../assets/rm/scripts/rm.js"></script>

    </div>
    </div>
  );
};

export default DetailsPage;