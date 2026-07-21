import React, { useState, useEffect, useRef } from 'react';
import AgentSearch from './agentSearch.js';
import FilterPart from './filterPart.js';
import AssetCard from './assetcards.js';

const ExploreAll = () => {


    return (
        <div className="app-wrapper app-index">

            <header className="c-app__header c-app__header-new -custom">
                <div className="c-app__header-inner">
                    <div className="c-app__header-brand">
                        <div className="c-app__header-title -custom">
                            <img src="../assets/toolkit/images/marketplace.png" alt="marketplace" /><span>RE</span>INVENTION.AI
                        </div>
                    </div>
                    <div className="c-app__header-nav">
                        <div className="c-app__header-nav-item">
                            <a href="javascript:;" className="c-app__header-nav-link -icon" title="Search" aria-label="Search">
                                <img src="../assets/toolkit/images/layout/search.svg" alt="search" />
                            </a>
                        </div>
                        <div className="c-app__header-nav-item">
                            <a href="javascript:;" className="c-app__header-nav-link -icon" title="Theme" aria-label="Theme">
                                <img src="../assets/toolkit/images/layout/theme.svg" alt="theme" />
                            </a>
                        </div>
                        <div className="c-app__header-nav-item">
                            <a href="javascript:;" className="c-app__header-nav-link -icon -notify" title="Notifications" aria-label="Notification">
                                <img src="../assets/toolkit/images/layout/notify.svg" alt="notify" />
                            </a>
                        </div>
                    </div>
                </div>
            </header>

            <div className="app-wrap">
                <div className="c-rm-index">
                    <div className="c-mp-sidebar">
                        <div className="c-mp-sidebar__body">
                            <a href="javascript:;" className="c-mp-sidebar__item"><img src="../assets/toolkit/images/index/agent.svg" alt="Agent" /></a>
                            <a href="javascript:;" className="c-mp-sidebar__item"><img src="../assets/toolkit/images/index/home.svg" alt="Home" /></a>
                            <a href="javascript:;" className="c-mp-sidebar__item"><img src="../assets/toolkit/images/index/check.svg" alt="check" /></a>
                            <a href="javascript:;" className="c-mp-sidebar__item -grid"><img src="../assets/toolkit/images/index/grid.svg" alt="grid" /></a>
                            <a href="javascript:;" className="c-mp-sidebar__item"><img src="../assets/toolkit/images/index/chip.svg" alt="chip" /></a>
                            <a href="javascript:;" className="c-mp-sidebar__item"><img src="../assets/toolkit/images/index/speaker.svg" alt="speaker" /></a>
                            <a href="javascript:;" className="c-mp-sidebar__item"><img src="../assets/toolkit/images/index/layer.svg" alt="layer" /></a>
                        </div>
                        <div className="c-mp-sidebar__footer">
                            <a href="javascript:;" className="c-mp-sidebar__item"><img src="../assets/toolkit/images/index/user.svg" alt="user" /></a>
                        </div>
                    </div>

                    <div className="c-rm-index-container c-rm-marketplace">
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
                                <div className="c-rm-subbar__accordions" id="subbarCategories">

                                    {/* PPL Functions (expanded) */}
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
                                                            <span className="-title">Engineering</span>
                                                        </div>
                                                    </a>
                                                    <div id="subbar-body-eng" className="-collapse -show" data-parentid="subbar-body-ppl">
                                                        <div className="c-accordion__container c-accordion__container--subbar-tree">


                                                            <div id="subbar-acc-elec" className="c-accordion c-accordion--subbar-tree">
                                                                <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar-tree"
                                                                    aria-expanded="true" aria-controls="subbar-body-elec">
                                                                    <div className="c-collapse__inner">
                                                                        <span className="c-rm-subbar-acc-icon">
                                                                            <img src="../assets/rm/images/rm-landing/electrical.svg" alt="Electrical" />
                                                                        </span>
                                                                        <span className="-title">Electrical</span>
                                                                    </div>
                                                                </a>
                                                                <div id="subbar-body-elec" className="-collapse -show" data-parentid="subbar-body-eng">
                                                                    <div className="c-accordion__container c-accordion__container--subbar-tree">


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
                                                                            <div id="subbar-body-trans" className="-collapse -show" data-parentid="subbar-body-elec">
                                                                                <div className="c-accordion__container c-accordion__container--subbar-tree">


                                                                                    <div id="subbar-acc-hv" className="c-accordion c-accordion--subbar-tree">
                                                                                        <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar-tree"
                                                                                            aria-expanded="true" aria-controls="subbar-body-hv">
                                                                                            <div className="c-collapse__inner">
                                                                                                <span className="c-rm-subbar-acc-icon">
                                                                                                    <img src="../assets/rm/images/rm-landing/high-volt.svg" alt="High Voltage" />
                                                                                                </span>
                                                                                                <span className="-title">High Voltage</span>
                                                                                            </div>
                                                                                        </a>
                                                                                        <div id="subbar-body-hv" className="-collapse -show" data-parentid="subbar-body-trans">
                                                                                            <div className="c-accordion__container c-accordion__container--subbar-tree">

                                                                                                <div id="subbar-acc-sub" className="c-accordion c-accordion--subbar-tree">
                                                                                                    <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar-tree"
                                                                                                        aria-expanded="true" aria-controls="subbar-body-sub">
                                                                                                        <div className="c-collapse__inner">
                                                                                                            <span className="c-rm-subbar-acc-icon">
                                                                                                                <img src="../assets/rm/images/rm-landing/substations.svg" alt="Substations" />
                                                                                                            </span>
                                                                                                            <span className="-title">Substations</span>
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


                                                                                                <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                                                                    <span className="c-rm-subbar-acc-icon">
                                                                                                        <img src="../assets/rm/images/rm-landing/lines.svg" alt="Overhead Lines" />
                                                                                                    </span>
                                                                                                    Overhead Lines
                                                                                                </a>

                                                                                            </div>
                                                                                        </div>
                                                                                    </div>


                                                                                    <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                                                        <span className="c-rm-subbar-acc-icon">
                                                                                            <img src="../assets/rm/images/rm-landing/mid-volt.svg" alt="Medium Voltage" />
                                                                                        </span>
                                                                                        Medium Voltage
                                                                                    </a>

                                                                                </div>
                                                                            </div>
                                                                        </div>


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


                                    <div id="subbar-acc-sa" className="c-accordion c-accordion--subbar">
                                        <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar"
                                            aria-expanded="false" aria-controls="subbar-body-sa">
                                            <div className="c-collapse__inner">
                                                <span className="-title">Service Areas</span>
                                            </div>
                                        </a>
                                        <div id="subbar-body-sa" className="-collapse" data-parentid="subbarCategories">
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

                                </div>
                            </div>
                            <div className="c-rm-subbar__footer">
                                <a href="javascript:;" className="c-rm-subbar__toggle">
                                    <img src="../assets/rm/images/rm-landing/toggle.svg" alt="Toggle" />
                                </a>
                            </div>
                        </div>

                        <div className="c-rm-marketplace__content">
                            <AgentSearch />
                            <FilterPart />
                            {/* <a href="javascript:;" className="c-rm-clear">Clear all</a>
                        </div>

                        <div className="c-rm-header">
                            <div className="c-rm-header__text">18 agents in this category · 4 matching Agent</div>
                            <a href="javascript:;" className="c-rm-header__filter icon-chevron-right">Most popular</a>
                        </div> */}

                            <AssetCard />

                        </div>
                    </div>
                </div>
            </div>
        </div>

    );
};

export default ExploreAll;