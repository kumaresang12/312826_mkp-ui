import React from "react";
import { getImage } from "../../helpers/util-common";

const LandingPage = () => {

    return (
        <div className="app-wrapper app-index">
            <header className="c-app__header c-app__header-new -custom">
                <div className="c-app__header-inner">
                    <div className="c-app__header-brand">
                        <div className="c-app__header-title -custom"><img src={getImage("marketplace.png")} alt="marketplace" /><span>RE</span>INVENTION.AI</div>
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
                <div className="c-rm-index -landing">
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
                    </div>    <div className="c-rm-index-container c-rm-marketplace">
                        <div className="c-rm-subbar -show">
                            <div className="c-rm-subbar__section">
                                <a href="javascript:;" className="c-rm-subbar__link -active">
                                    <span className="c-rm-subbar__link-icon">
                                        <img src={getImage("marketplace.svg")} alt="Marketplace" />
                                    </span>
                                    <span className="c-rm-subbar__link-text">Marketplace</span>
                                </a>
                                <a href="javascript:;" className="c-rm-subbar__link">
                                    <span className="c-rm-subbar__link-icon">
                                        <img src={getImage("my-agent.svg")} alt="My Agents" />
                                    </span>
                                    <span className="c-rm-subbar__link-text">My Agents</span>
                                </a>
                                <a href="javascript:;" className="c-rm-subbar__link">
                                    <span className="c-rm-subbar__link-icon">
                                        <img src={getImage("register.svg")} alt="Register and Activate" />
                                    </span>
                                    <span className="c-rm-subbar__link-text">Register and Activate</span>
                                </a>
                            </div>
                            <div className="c-rm-subbar__categories">
                                <div className="c-rm-subbar__categories-title">Browse by Categories</div>
                                {/* <!--NOTE: Make sure to change the id while reusing the component --> */}
                                <div className="c-rm-subbar__accordions" id="subbarCategories">

                                    {/* <!-- ── PPL Functions (expanded) ──────────────────────────────── --> */}
                                    <div id="subbar-acc-ppl" className="c-accordion c-accordion--subbar -open">
                                        <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar"
                                            aria-expanded="true" aria-controls="subbar-body-ppl">
                                            <div className="c-collapse__inner">
                                                <span className="-title">PPL Functions</span>
                                            </div>
                                        </a>
                                        <div id="subbar-body-ppl" className="-collapse -show" data-parentid="subbarCategories">
                                            <div className="c-accordion__container c-accordion__container--subbar">

                                                {/* <!-- Engineering (expanded) --> */}
                                                <div id="subbar-acc-eng" className="c-accordion c-accordion--subbar-tree">
                                                    <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar-tree"
                                                        aria-expanded="true" aria-controls="subbar-body-eng">
                                                        <div className="c-collapse__inner">
                                                            <span className="c-rm-subbar-acc-icon">
                                                                <img src={getImage("engineering.svg")} alt="Engineering" />
                                                            </span>
                                                            <span className="-title">Engineering</span>
                                                        </div>
                                                    </a>
                                                    <div id="subbar-body-eng" className="-collapse -show" data-parentid="subbar-body-ppl">
                                                        <div className="c-accordion__container c-accordion__container--subbar-tree">

                                                            {/* <!-- Electrical (expanded) --> */}
                                                            <div id="subbar-acc-elec" className="c-accordion c-accordion--subbar-tree">
                                                                <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar-tree"
                                                                    aria-expanded="true" aria-controls="subbar-body-elec">
                                                                    <div className="c-collapse__inner">
                                                                        <span className="c-rm-subbar-acc-icon">
                                                                            <img src={getImage("electrical.svg")} alt="Electrical" />
                                                                        </span>
                                                                        <span className="-title">Electrical</span>
                                                                    </div>
                                                                </a>
                                                                <div id="subbar-body-elec" className="-collapse -show" data-parentid="subbar-body-eng">
                                                                    <div className="c-accordion__container c-accordion__container--subbar-tree">

                                                                        {/* <!-- Transmission (expanded) --> */}
                                                                        <div id="subbar-acc-trans" className="c-accordion c-accordion--subbar-tree">
                                                                            <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar-tree"
                                                                                aria-expanded="true" aria-controls="subbar-body-trans">
                                                                                <div className="c-collapse__inner">
                                                                                    <span className="c-rm-subbar-acc-icon">
                                                                                        <img src={getImage("heirarchy.svg")} alt="Transmission" />
                                                                                    </span>
                                                                                    <span className="-title">Transmission</span>
                                                                                </div>
                                                                            </a>
                                                                            <div id="subbar-body-trans" className="-collapse -show" data-parentid="subbar-body-elec">
                                                                                <div className="c-accordion__container c-accordion__container--subbar-tree">

                                                                                    {/* <!-- High Voltage (expanded) --> */}
                                                                                    <div id="subbar-acc-hv" className="c-accordion c-accordion--subbar-tree">
                                                                                        <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar-tree"
                                                                                            aria-expanded="true" aria-controls="subbar-body-hv">
                                                                                            <div className="c-collapse__inner">
                                                                                                <span className="c-rm-subbar-acc-icon">
                                                                                                    <img src={getImage("high-volt.svg")} alt="High Voltage" />
                                                                                                </span>
                                                                                                <span className="-title">High Voltage</span>
                                                                                            </div>
                                                                                        </a>
                                                                                        <div id="subbar-body-hv" className="-collapse -show" data-parentid="subbar-body-trans">
                                                                                            <div className="c-accordion__container c-accordion__container--subbar-tree">

                                                                                                {/* <!-- Substations (expanded) --> */}
                                                                                                <div id="subbar-acc-sub" className="c-accordion c-accordion--subbar-tree">
                                                                                                    <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar-tree"
                                                                                                        aria-expanded="true" aria-controls="subbar-body-sub">
                                                                                                        <div className="c-collapse__inner">
                                                                                                            <span className="c-rm-subbar-acc-icon">
                                                                                                                <img src={getImage("substations.svg")} alt="Substations" />
                                                                                                            </span>
                                                                                                            <span className="-title">Substations</span>
                                                                                                        </div>
                                                                                                    </a>
                                                                                                    <div id="subbar-body-sub" className="-collapse -show" data-parentid="subbar-body-hv">
                                                                                                        <div className="c-accordion__container c-accordion__container--subbar-tree">
                                                                                                            <a href="javascript:;" className="c-rm-subbar-acc-leaf -active">
                                                                                                                <span className="c-rm-subbar-acc-icon">
                                                                                                                    <img src={getImage("relays.svg")} alt="Protection Relays" />
                                                                                                                </span>
                                                                                                                Protection Relays
                                                                                                            </a>
                                                                                                            <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                                                                                <span className="c-rm-subbar-acc-icon">
                                                                                                                    <img src={getImage("breakers.svg")} alt="Breakers" />
                                                                                                                </span>
                                                                                                                Breakers &amp; Swit...
                                                                                                            </a>
                                                                                                        </div>
                                                                                                    </div>
                                                                                                </div>

                                                                                                {/* <!-- Medium Voltage (leaf) --> */}
                                                                                                <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                                                                    <span className="c-rm-subbar-acc-icon">
                                                                                                        <img src={getImage("lines.svg")} alt="Overhead Lines" />
                                                                                                    </span>
                                                                                                    Overhead Lines
                                                                                                </a>

                                                                                            </div>
                                                                                        </div>
                                                                                    </div>

                                                                                    {/* <!-- Distribution (leaf) --> */}
                                                                                    <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                                                        <span className="c-rm-subbar-acc-icon">
                                                                                            <img src={getImage("mid-volt.svg")} alt="Medium Voltage" />
                                                                                        </span>
                                                                                        Medium Voltage
                                                                                    </a>

                                                                                </div>
                                                                            </div>
                                                                        </div>

                                                                        {/* <!-- Mechanical (leaf) --> */}
                                                                        <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                                            <span className="c-rm-subbar-acc-icon">
                                                                                <img src={getImage("heirarchy.svg")} alt="Distribution" />
                                                                            </span>
                                                                            Distribution
                                                                        </a>

                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                                <span className="c-rm-subbar-acc-icon">
                                                                    <img src={getImage("mechanical.svg")} alt="Mechanical" />
                                                                </span>
                                                                Mechanical
                                                            </a>
                                                            <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                                <span className="c-rm-subbar-acc-icon">
                                                                    <img src={getImage("civil.svg")} alt="Civil" />
                                                                </span>
                                                                Civil
                                                            </a>

                                                        </div>
                                                    </div>
                                                </div>

                                                {/* <!-- Customer Service (collapsed) --> */}
                                                <div id="subbar-acc-cs" className="c-accordion c-accordion--subbar-tree">
                                                    <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar-tree"
                                                        aria-expanded="false" aria-controls="subbar-body-cs">
                                                        <div className="c-collapse__inner">
                                                            <span className="c-rm-subbar-acc-icon">
                                                                <img src={getImage("customer.svg")} alt="Customer" />
                                                            </span>
                                                            <span className="-title">Customer Service</span>
                                                        </div>
                                                    </a>
                                                    <div id="subbar-body-cs" className="-collapse" data-parentid="subbar-body-ppl">
                                                        <div className="c-accordion__container c-accordion__container--subbar-tree">
                                                            <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                                <span className="c-rm-subbar-acc-icon">
                                                                    <img src={getImage("customer.svg")} alt="Customer" />
                                                                </span>
                                                                Customer Service
                                                            </a>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* <!-- Field Services (collapsed) --> */}
                                                <div id="subbar-acc-fs" className="c-accordion c-accordion--subbar-tree">
                                                    <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar-tree"
                                                        aria-expanded="false" aria-controls="subbar-body-fs">
                                                        <div className="c-collapse__inner">
                                                            <span className="c-rm-subbar-acc-icon">
                                                                <img src={getImage("field.svg")} alt="Field Services" />
                                                            </span>
                                                            <span className="-title">Field Services</span>
                                                        </div>
                                                    </a>
                                                    <div id="subbar-body-fs" className="-collapse" data-parentid="subbar-body-ppl">
                                                        <div className="c-accordion__container c-accordion__container--subbar-tree">
                                                            <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                                <span className="c-rm-subbar-acc-icon">
                                                                    <img src={getImage("field.svg")} alt="Field Services" />
                                                                </span>
                                                                Field Services
                                                            </a>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* <!-- Finance (collapsed) --> */}
                                                <div id="subbar-acc-fin" className="c-accordion c-accordion--subbar-tree">
                                                    <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar-tree"
                                                        aria-expanded="false" aria-controls="subbar-body-fin">
                                                        <div className="c-collapse__inner">
                                                            <span className="c-rm-subbar-acc-icon">
                                                                <img src={getImage("finance.svg")} alt="Finance" />
                                                            </span>
                                                            <span className="-title">Finance</span>
                                                        </div>
                                                    </a>
                                                    <div id="subbar-body-fin" className="-collapse" data-parentid="subbar-body-ppl">
                                                        <div className="c-accordion__container c-accordion__container--subbar-tree">
                                                            <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                                <span className="c-rm-subbar-acc-icon">
                                                                    <img src={getImage("finance.svg")} alt="Finance" />
                                                                </span>
                                                                Finance
                                                            </a>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* <!-- Grid Operations (collapsed) --> */}
                                                <div id="subbar-acc-go" className="c-accordion c-accordion--subbar-tree">
                                                    <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar-tree"
                                                        aria-expanded="false" aria-controls="subbar-body-go">
                                                        <div className="c-collapse__inner">
                                                            <span className="c-rm-subbar-acc-icon">
                                                                <img src={getImage("grid.svg")} alt="Grid" />
                                                            </span>
                                                            <span className="-title">Grid Operations</span>
                                                        </div>
                                                    </a>
                                                    <div id="subbar-body-go" className="-collapse" data-parentid="subbar-body-ppl">
                                                        <div className="c-accordion__container c-accordion__container--subbar-tree">
                                                            <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                                <span className="c-rm-subbar-acc-icon">
                                                                    <img src={getImage("grid.svg")} alt="Grid" />
                                                                </span>
                                                                Grid Operations
                                                            </a>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* <!-- IT (collapsed) --> */}
                                                <div id="subbar-acc-it" className="c-accordion c-accordion--subbar-tree">
                                                    <a href="javascript:;" role="button" className="c-collapse c-collapse--subbar-tree"
                                                        aria-expanded="false" aria-controls="subbar-body-it">
                                                        <div className="c-collapse__inner">
                                                            <span className="c-rm-subbar-acc-icon">
                                                                <img src={getImage("it.svg")} alt="IT" />
                                                            </span>
                                                            <span className="-title">IT</span>
                                                        </div>
                                                    </a>
                                                    <div id="subbar-body-it" className="-collapse" data-parentid="subbar-body-ppl">
                                                        <div className="c-accordion__container c-accordion__container--subbar-tree">
                                                            <a href="javascript:;" className="c-rm-subbar-acc-leaf">
                                                                <span className="c-rm-subbar-acc-icon">
                                                                    <img src={getImage("it.svg")} alt="IT" />
                                                                </span>
                                                                IT
                                                            </a>
                                                        </div>
                                                    </div>
                                                </div>

                                            </div>
                                        </div>
                                    </div>

                                    {/* <!-- ── Accenture Skills (collapsed) ──────────────────────────── --> */}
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
                                                        <img src={getImage("mechanical.svg")} alt="Mechanical" />
                                                    </span>
                                                    Accenture Skills Container
                                                </a>
                                            </div>
                                        </div>
                                    </div>

                                    {/* <!-- ── Accenture Tools (collapsed) ───────────────────────────── --> */}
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
                                                        <img src={getImage("mechanical.svg")} alt="Mechanical" />
                                                    </span>
                                                    Accenture Tools Container
                                                </a>
                                            </div>
                                        </div>
                                    </div>

                                    {/* <!-- ── PPL System (collapsed) ────────────────────────────────── --> */}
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
                                                        <img src={getImage("mechanical.svg")} alt="Mechanical" />
                                                    </span>
                                                    PPL System Container
                                                </a>
                                            </div>
                                        </div>
                                    </div>

                                    {/* <!-- ── Service Areas (collapsed) ─────────────────────────────── --> */}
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
                                                        <img src={getImage("mechanical.svg")} alt="Mechanical" />
                                                    </span>
                                                    Service Areas Container
                                                </a>
                                            </div>
                                        </div>
                                    </div>

                                    {/* <!-- ── SAP BOB (collapsed) ───────────────────────────────────── --> */}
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
                                                        <img src={getImage("mechanical.svg")} alt="Mechanical" />
                                                    </span>
                                                    SAP BOB container
                                                </a>
                                            </div>
                                        </div>
                                    </div>

                                </div>    </div>
                            <div className="c-rm-subbar__footer">
                                <a href="javascript:;" className="c-rm-subbar__toggle">
                                    <img src={getImage("toggle.svg")} alt="Toggle" />
                                </a>
                            </div>
                        </div>        <div className="c-rm-marketplace__content">
                            <div className="c-rm-banner">
                                <div className="app-container">
                                    <div className="c-rm-banner__content">
                                        <div className="c-rm-banner__chip">AI Agent Marketplace</div>
                                        <div className="c-rm-banner__title"><span className="-bold">Discover enterprise-ready</span><br />
                                            <span className="-grad">Agents,</span> Workflows and MCP’s, all in one place
                                        </div>
                                        <div className="c-rm-banner__text">Agent Marketplace is your place to discover, activate, and manage trusted agents, MCP and skills across Accenture</div>
                                        <div className="c-rm-banner__usercase">
                                            <div className="c-rm-banner__search">
                                                <a href="javascript:;" className="c-rm-banner__search-icon"><img src={getImage("search.svg")} alt="Search" /></a>
                                                <input type="text" placeholder="Search" className="c-rm-banner__search-input" />
                                            </div>
                                        </div>
                                        <div className="c-rm-banner__prompts">
                                            <a href="javascript:;" className="c-rm-banner__prompt"><img src={getImage("ai.svg")} alt="AI" />Automate onboarding</a>
                                            <a href="javascript:;" className="c-rm-banner__prompt"><img src={getImage("ai.svg")} alt="AI" />Create RFP response</a>
                                            <a href="javascript:;" className="c-rm-banner__prompt"><img src={getImage("ai.svg")} alt="AI" />Review code quality</a>
                                        </div>
                                    </div>
                                </div>
                            </div>            <div className="c-rm-index__title -features">Featured AI Agents & Tools</div>
                            <div className="c-rm-index__actions">
                                <div className="c-rm-type">
                                    <div className="c-rm-type__label">
                                        <span className="c-rm-type__label-icon">
                                            <img src={getImage("type.svg")} alt="" />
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
                                </div>                <a href="javascript:;" className="c-rm-agent__more">Explore All</a>
                            </div>
                            <div className="c-rm-index__cards">
                                <div className="c-rm-agent-card">
                                    <div className="c-rm-agent-card__header">
                                        <div className="c-rm-agent-card__subheader">
                                            <div className="c-rm-agent-card__chip">HR</div>
                                        </div>
                                        <h3 className="c-rm-agent-card__title">Talent Matcher</h3>
                                    </div>
                                    <div className="c-rm-agent-card__body">
                                        <p className="c-rm-agent-card__desc">Matches project requirements with internal talent and skills</p>
                                        <div className="c-rm-agent-card__version">
                                            <div className="c-rm-agent-card__rating">
                                                <div className="c-rm-agent-card__rating-value">
                                                    <span className="-agent"><img src={getImage("rm-agent.svg")} alt="agent" />Agent</span>
                                                </div>
                                                <div className="c-rm-agent-card__rating-value">SAP<span>•</span>v1.2</div>
                                                <div className="c-rm-agent-card__rating-value"><img src={getImage("star.svg")} alt="star" />4.0</div>
                                            </div>
                                            <div className="c-rm-agent-card__rating">
                                                <div className="c-rm-agent-card__rating-item"><img src={getImage("lock.svg")} alt="lock" />Secured</div>
                                                <div className="c-rm-agent-card__rating-item"><img src={getImage("circle-check.svg")} alt="circle-check" />Verified</div>
                                                {/* <!-- <div className="c-rm-agent-card__rating-item">+2</div> --> */}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="c-rm-agent-card__footer">
                                        <a href="javascript:;" className="c-rm-marketplace__btn -primary -sm">Run Agent<i className="icon-chevron-right"></i></a>
                                        <a href="javascript:;" className="c-rm-marketplace__btn -secondary -sm">Details<i className="icon-chevron-right"></i></a>
                                    </div>
                                </div>                <div className="c-rm-agent-card">
                                    <div className="c-rm-agent-card__header">
                                        <div className="c-rm-agent-card__subheader">
                                            <div className="c-rm-agent-card__chip">Sales</div>
                                            <div className="c-rm-agent-card__trend">
                                                <img src={getImage("starred.svg")} alt="star" />
                                                Used in your team
                                            </div>
                                        </div>
                                        <h3 className="c-rm-agent-card__title">Delivery Tracker</h3>
                                    </div>
                                    <div className="c-rm-agent-card__body">
                                        <p className="c-rm-agent-card__desc">Monitors delivery progress, risks, and generates leadership reports</p>
                                        <div className="c-rm-agent-card__version">
                                            <div className="c-rm-agent-card__rating">
                                                <div className="c-rm-agent-card__rating-value">
                                                    <span className="-agent"><img src={getImage("rm-agent.svg")} alt="agent" />Agent</span>
                                                </div>
                                                <div className="c-rm-agent-card__rating-value">SAP<span>•</span>v1.2</div>
                                                <div className="c-rm-agent-card__rating-value"><img src={getImage("star.svg")} alt="star" />4.0</div>
                                            </div>
                                            <div className="c-rm-agent-card__rating">
                                                <div className="c-rm-agent-card__rating-item"><img src={getImage("lock.svg")} alt="lock" />Secured</div>
                                                <div className="c-rm-agent-card__rating-item"><img src={getImage("circle-check.svg")} alt="circle-check" />Verified</div>
                                                {/* <!-- <div className="c-rm-agent-card__rating-item">+2</div> --> */}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="c-rm-agent-card__footer">
                                        <a href="javascript:;" className="c-rm-marketplace__btn -primary -sm">Run Agent<i className="icon-chevron-right"></i></a>
                                        <a href="javascript:;" className="c-rm-marketplace__btn -secondary -sm">Details<i className="icon-chevron-right"></i></a>
                                    </div>
                                </div>                <div className="c-rm-agent-card">
                                    <div className="c-rm-agent-card__header">
                                        <div className="c-rm-agent-card__subheader">
                                            <div className="c-rm-agent-card__chip">Analytics</div>
                                        </div>
                                        <h3 className="c-rm-agent-card__title">Data Story Writer</h3>
                                    </div>
                                    <div className="c-rm-agent-card__body">
                                        <p className="c-rm-agent-card__desc">Converts analytics outputs into executive-ready narratives</p>
                                        <div className="c-rm-agent-card__version">
                                            <div className="c-rm-agent-card__rating">
                                                <div className="c-rm-agent-card__rating-value">
                                                    <span className="-agent"><img src={getImage("rm-agent.svg")} alt="agent" />Agent</span>
                                                </div>
                                                <div className="c-rm-agent-card__rating-value">SAP<span>•</span>v1.2</div>
                                                <div className="c-rm-agent-card__rating-value"><img src={getImage("star.svg")} alt="star" />4.0</div>
                                            </div>
                                            <div className="c-rm-agent-card__rating">
                                                <div className="c-rm-agent-card__rating-item"><img src={getImage("lock.svg")} alt="lock" />Secured</div>
                                                <div className="c-rm-agent-card__rating-item"><img src={getImage("circle-check.svg")} alt="circle-check" />Verified</div>
                                                {/* <!-- <div className="c-rm-agent-card__rating-item">+2</div> --> */}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="c-rm-agent-card__footer">
                                        <a href="javascript:;" className="c-rm-marketplace__btn -primary -sm">Run Agent<i className="icon-chevron-right"></i></a>
                                        <a href="javascript:;" className="c-rm-marketplace__btn -secondary -sm">Details<i className="icon-chevron-right"></i></a>
                                    </div>
                                </div>                <div className="c-rm-agent-card">
                                    <div className="c-rm-agent-card__header">
                                        <div className="c-rm-agent-card__subheader">
                                            <div className="c-rm-agent-card__chip">Data</div>
                                        </div>
                                        <h3 className="c-rm-agent-card__title">Global Data Retrieval Assistant</h3>
                                    </div>
                                    <div className="c-rm-agent-card__body">
                                        <p className="c-rm-agent-card__desc">Fetches structured and unstructured data across enterprise systems</p>
                                        <div className="c-rm-agent-card__version">
                                            <div className="c-rm-agent-card__rating">
                                                <div className="c-rm-agent-card__rating-value">
                                                    <span className="-agent"><img src={getImage("rm-agent.svg")} alt="agent" />Agent</span>
                                                </div>
                                                <div className="c-rm-agent-card__rating-value">SAP<span>•</span>v1.2</div>
                                                <div className="c-rm-agent-card__rating-value"><img src={getImage("star.svg")} alt="star" />4.0</div>
                                            </div>
                                            <div className="c-rm-agent-card__rating">
                                                <div className="c-rm-agent-card__rating-item"><img src={getImage("lock.svg")} alt="lock" />Secured</div>
                                                <div className="c-rm-agent-card__rating-item"><img src={getImage("circle-check.svg")} alt="circle-check" />Verified</div>
                                                {/* <!-- <div className="c-rm-agent-card__rating-item">+2</div> --> */}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="c-rm-agent-card__footer">
                                        <a href="javascript:;" className="c-rm-marketplace__btn -primary -sm">Run Agent<i className="icon-chevron-right"></i></a>
                                        <a href="javascript:;" className="c-rm-marketplace__btn -secondary -sm">Details<i className="icon-chevron-right"></i></a>
                                    </div>
                                </div>                <div className="c-rm-agent-card">
                                    <div className="c-rm-agent-card__header">
                                        <div className="c-rm-agent-card__subheader">
                                            <div className="c-rm-agent-card__chip">Supply chain</div>
                                        </div>
                                        <h3 className="c-rm-agent-card__title">Supply Chain Intelligence ...</h3>
                                    </div>
                                    <div className="c-rm-agent-card__body">
                                        <p className="c-rm-agent-card__desc">Aggregates supply chain signals and generates operational insights</p>
                                        <div className="c-rm-agent-card__version">
                                            <div className="c-rm-agent-card__rating">
                                                <div className="c-rm-agent-card__rating-value">
                                                    <span className="-agent"><img src={getImage("rm-agent.svg")} alt="agent" />Agent</span>
                                                </div>
                                                <div className="c-rm-agent-card__rating-value">SAP<span>•</span>v1.2</div>
                                                <div className="c-rm-agent-card__rating-value"><img src={getImage("star.svg")} alt="star" />4.0</div>
                                            </div>
                                            <div className="c-rm-agent-card__rating">
                                                <div className="c-rm-agent-card__rating-item"><img src={getImage("lock.svg")} alt="lock" />Secured</div>
                                                <div className="c-rm-agent-card__rating-item"><img src={getImage("circle-check.svg")} alt="circle-check" />Verified</div>
                                                {/* <!-- <div className="c-rm-agent-card__rating-item">+2</div> --> */}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="c-rm-agent-card__footer">
                                        <a href="javascript:;" className="c-rm-marketplace__btn -primary -sm">Run Agent<i className="icon-chevron-right"></i></a>
                                        <a href="javascript:;" className="c-rm-marketplace__btn -secondary -sm">Details<i className="icon-chevron-right"></i></a>
                                    </div>
                                </div>                <div className="c-rm-agent-card">
                                    <div className="c-rm-agent-card__header">
                                        <div className="c-rm-agent-card__subheader">
                                            <div className="c-rm-agent-card__chip">Sales</div>
                                            <div className="c-rm-agent-card__trend">
                                                <img src={getImage("flash.svg")} alt="flash" />
                                                Trending
                                            </div>
                                        </div>
                                        <h3 className="c-rm-agent-card__title">RFP Response Builder</h3>
                                    </div>
                                    <div className="c-rm-agent-card__body">
                                        <p className="c-rm-agent-card__desc">Generates tailored RFP responses for client opportunities</p>
                                        <div className="c-rm-agent-card__version">
                                            <div className="c-rm-agent-card__rating">
                                                <div className="c-rm-agent-card__rating-value">
                                                    <span className="-agent"><img src={getImage("rm-agent.svg")} alt="agent" />Agent</span>
                                                </div>
                                                <div className="c-rm-agent-card__rating-value">SAP<span>•</span>v1.2</div>
                                                <div className="c-rm-agent-card__rating-value"><img src={getImage("star.svg")} alt="star" />4.0</div>
                                            </div>
                                            <div className="c-rm-agent-card__rating">
                                                <div className="c-rm-agent-card__rating-item"><img src={getImage("lock.svg")} alt="lock" />Secured</div>
                                                <div className="c-rm-agent-card__rating-item"><img src={getImage("circle-check.svg")} alt="circle-check" />Verified</div>
                                                {/* <!-- <div className="c-rm-agent-card__rating-item">+2</div> --> */}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="c-rm-agent-card__footer">
                                        <a href="javascript:;" className="c-rm-marketplace__btn -primary -sm">Run Agent<i className="icon-chevron-right"></i></a>
                                        <a href="javascript:;" className="c-rm-marketplace__btn -secondary -sm">Details<i className="icon-chevron-right"></i></a>
                                    </div>
                                </div>            </div>
                            <div className="c-rm-index__title">Popular Categories</div>
                            <div className="c-rm-index__categories">
                                <div className="c-rm-category">
                                    <div className="c-rm-category__img">
                                        <img src={getImage("analytics.svg")} alt="Analytics" />
                                    </div>
                                    <a href="javascript:;" className="c-rm-category__title -stretch-link">Analytics</a>
                                </div>
                                <div className="c-rm-category">
                                    <div className="c-rm-category__img">
                                        <img src={getImage("data.svg")} alt="Data" />
                                    </div>
                                    <a href="javascript:;" className="c-rm-category__title -stretch-link">Data</a>
                                </div>
                                <div className="c-rm-category">
                                    <div className="c-rm-category__img">
                                        <img src={getImage("sales.svg")} alt="Sales" />
                                    </div>
                                    <a href="javascript:;" className="c-rm-category__title -stretch-link">Sales</a>
                                </div>
                                <div className="c-rm-category">
                                    <div className="c-rm-category__img">
                                        <img src={getImage("solution.svg")} alt="Solution Architect" />
                                    </div>
                                    <a href="javascript:;" className="c-rm-category__title -stretch-link">Solution Architect</a>
                                </div>
                                <div className="c-rm-category">
                                    <div className="c-rm-category__img">
                                        <img src={getImage("technology.svg")} alt="Technology" />
                                    </div>
                                    <a href="javascript:;" className="c-rm-category__title -stretch-link">Technology</a>
                                </div>
                                <div className="c-rm-category">
                                    <div className="c-rm-category__img">
                                        <img src={getImage("tool.svg")} alt="Developer tools" />
                                    </div>
                                    <a href="javascript:;" className="c-rm-category__title -stretch-link">Developer tools</a>
                                </div>
                                <div className="c-rm-category">
                                    <div className="c-rm-category__img">
                                        <img src={getImage("commerce.svg")} alt="Commerce" />
                                    </div>
                                    <a href="javascript:;" className="c-rm-category__title -stretch-link">Commerce</a>
                                </div>
                                <div className="c-rm-category">
                                    <div className="c-rm-category__img">
                                        <img src={getImage("business.svg")} alt="Business Intelligence" />
                                    </div>
                                    <a href="javascript:;" className="c-rm-category__title -stretch-link">Business Intelligence</a>
                                </div>
                            </div>
                            <div className="c-rm-index__mptitle">Why Marketplace</div>
                            <div className="c-rm-index__mptext">Why leading enterprises choose Accenture's AI Agent Marketplace.</div>
                            <div className="c-rm-index__cards">
                                <div className="c-rm-marketplace-card">
                                    <div className="c-rm-marketplace-card__header">
                                        <div className="c-rm-marketplace-card__icon">
                                            <img src={getImage("speed.svg")} alt="Speed" />
                                        </div>
                                        <div className="c-rm-marketplace-card__title">Speed over scratch</div>
                                    </div>
                                    <div className="c-rm-marketplace-card__body">
                                        <div className="c-rm-marketplace-card__text">Quickly deploy ready-made AI agents to accelerate delivery and reduce build effort.</div>
                                        <ul className="c-rm-marketplace-card__list">
                                            <li>Launch solutions without starting from zero</li>
                                            <li>Lower development cost and effort</li>
                                            <li>Speed up time-to-value</li>
                                        </ul>
                                    </div>
                                </div>                <div className="c-rm-marketplace-card">
                                    <div className="c-rm-marketplace-card__header">
                                        <div className="c-rm-marketplace-card__icon">
                                            <img src={getImage("scale.svg")} alt="scale" />
                                        </div>
                                        <div className="c-rm-marketplace-card__title">Mix, match, scale</div>
                                    </div>
                                    <div className="c-rm-marketplace-card__body">
                                        <div className="c-rm-marketplace-card__text">Flexibly combine and expand agents to meet evolving business needs at scale.</div>
                                        <ul className="c-rm-marketplace-card__list">
                                            <li>Tailor solutions for different use cases</li>
                                            <li>Reuse components across teams</li>
                                            <li>Scale without reengineering</li>
                                        </ul>
                                    </div>
                                </div>                <div className="c-rm-marketplace-card">
                                    <div className="c-rm-marketplace-card__header">
                                        <div className="c-rm-marketplace-card__icon">
                                            <img src={getImage("control.svg")} alt="control" />
                                        </div>
                                        <div className="c-rm-marketplace-card__title">One place, full control</div>
                                    </div>
                                    <div className="c-rm-marketplace-card__body">
                                        <div className="c-rm-marketplace-card__text">Manage, govern, and monitor all agents centrally for consistency and risk control.</div>
                                        <ul className="c-rm-marketplace-card__list">
                                            <li>Enforce standards and compliance</li>
                                            <li>Gain visibility across deployments</li>
                                            <li>Simplify operations and oversight</li>
                                        </ul>
                                    </div>
                                </div>            </div>
                            <div className="c-rm-contribute">
                                <div className="c-rm-contribute__img">
                                    <span className="c-rm-contribute__icon -flash">
                                        <img src={getImage("flash.svg")} alt="Flash" />
                                    </span>
                                    <img src={getImage("contribute.svg")} alt="Contribute" />
                                    <span className="c-rm-contribute__icon -share">
                                        <img src={getImage("share.svg")} alt="Share" />
                                    </span>
                                </div>
                                <div className="c-rm-contribute__content">
                                    <div>
                                        <div className="c-rm-contribute__subtitle">Contribute to the Marketplace</div>
                                        <div className="c-rm-contribute__title">Build and share enterprise-ready AI capabilities</div>
                                        <div className="c-rm-contribute__text">Publish agents, workflows, MCPs, and reusable skills that teams across the organization can discover and activate instantly. <a href="javascript:;" className="c-rm-contribute__link">Learn more</a></div>
                                    </div>
                                    <a href="javascript:;" className="c-rm-marketplace__btn -primary">Register an agent<i className="icon-chevron-right"></i></a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default LandingPage;