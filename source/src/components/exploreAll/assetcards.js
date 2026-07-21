import React from "react";

const assetcards = () => {
    return (
        <div>
            <div className="c-rm-index__cards">

                {/* Card 1 */}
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
                                    <span className="-agent"><img src="../assets/rm/images/rm-landing/rm-agent.svg" alt="agent" />Agent</span>
                                </div>
                                <div className="c-rm-agent-card__rating-value">SAP<span>•</span>v1.2</div>
                                <div className="c-rm-agent-card__rating-value"><img src="../assets/toolkit/images/index/star.svg" alt="star" />4.0</div>
                            </div>
                            <div className="c-rm-agent-card__rating">
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/lock.svg" alt="lock" />Secured</div>
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/circle-check.svg" alt="circle-check" />Verified</div>
                                {/* <div className="c-rm-agent-card__rating-item">+2</div> */}
                            </div>
                        </div>
                    </div>
                    <div className="c-rm-agent-card__footer">
                        <a href="javascript:;" className="c-rm-marketplace__btn -primary -sm">Run Agent<i className="icon-chevron-right"></i></a>
                        <a href="javascript:;" className="c-rm-marketplace__btn -secondary -sm">Details<i className="icon-chevron-right"></i></a>
                    </div>
                </div>

                {/* Card 2 */}
                <div className="c-rm-agent-card">
                    <div className="c-rm-agent-card__header">
                        <div className="c-rm-agent-card__subheader">
                            <div className="c-rm-agent-card__chip">Sales</div>
                            <div className="c-rm-agent-card__trend">
                                <img src="../assets/toolkit/images/index/starred.svg" alt="star" />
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
                                    <span className="-agent"><img src="../assets/rm/images/rm-landing/rm-agent.svg" alt="agent" />Agent</span>
                                </div>
                                <div className="c-rm-agent-card__rating-value">SAP<span>•</span>v1.2</div>
                                <div className="c-rm-agent-card__rating-value"><img src="../assets/toolkit/images/index/star.svg" alt="star" />4.0</div>
                            </div>
                            <div className="c-rm-agent-card__rating">
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/lock.svg" alt="lock" />Secured</div>
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/circle-check.svg" alt="circle-check" />Verified</div>
                                {/* <div className="c-rm-agent-card__rating-item">+2</div> */}
                            </div>
                        </div>
                    </div>
                    <div className="c-rm-agent-card__footer">
                        <a href="javascript:;" className="c-rm-marketplace__btn -primary -sm">Run Agent<i className="icon-chevron-right"></i></a>
                        <a href="javascript:;" className="c-rm-marketplace__btn -secondary -sm">Details<i className="icon-chevron-right"></i></a>
                    </div>
                </div>

                {/* Card 3 */}
                <div className="c-rm-agent-card">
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
                                    <span className="-agent"><img src="../assets/rm/images/rm-landing/rm-agent.svg" alt="agent" />Agent</span>
                                </div>
                                <div className="c-rm-agent-card__rating-value">SAP<span>•</span>v1.2</div>
                                <div className="c-rm-agent-card__rating-value"><img src="../assets/toolkit/images/index/star.svg" alt="star" />4.0</div>
                            </div>
                            <div className="c-rm-agent-card__rating">
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/lock.svg" alt="lock" />Secured</div>
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/circle-check.svg" alt="circle-check" />Verified</div>
                                <div className="c-rm-agent-card__rating-item">+2</div>
                            </div>
                        </div>
                    </div>
                    <div className="c-rm-agent-card__footer">
                        <a href="javascript:;" className="c-rm-marketplace__btn -primary -sm">Run Agent<i className="icon-chevron-right"></i></a>
                        <a href="javascript:;" className="c-rm-marketplace__btn -secondary -sm">Details<i className="icon-chevron-right"></i></a>
                    </div>
                </div>

                {/* Card 4 */}
                <div className="c-rm-agent-card">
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
                                    <span className="-agent"><img src="../assets/rm/images/rm-landing/rm-agent.svg" alt="agent" />Agent</span>
                                </div>
                                <div className="c-rm-agent-card__rating-value">SAP<span>•</span>v1.2</div>
                                <div className="c-rm-agent-card__rating-value"><img src="../assets/toolkit/images/index/star.svg" alt="star" />4.0</div>
                            </div>
                            <div className="c-rm-agent-card__rating">
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/lock.svg" alt="lock" />Secured</div>
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/circle-check.svg" alt="circle-check" />Verified</div>
                                <div className="c-rm-agent-card__rating-item">+2</div>
                            </div>
                        </div>
                    </div>
                    <div className="c-rm-agent-card__footer">
                        <a href="javascript:;" className="c-rm-marketplace__btn -primary -sm">Run Agent<i className="icon-chevron-right"></i></a>
                        <a href="javascript:;" className="c-rm-marketplace__btn -secondary -sm">Details<i className="icon-chevron-right"></i></a>
                    </div>
                </div>

                {/* Card 5 */}
                <div className="c-rm-agent-card">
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
                                    <span className="-agent"><img src="../assets/rm/images/rm-landing/rm-agent.svg" alt="agent" />Agent</span>
                                </div>
                                <div className="c-rm-agent-card__rating-value">SAP<span>•</span>v1.2</div>
                                <div className="c-rm-agent-card__rating-value"><img src="../assets/toolkit/images/index/star.svg" alt="star" />4.0</div>
                            </div>
                            <div className="c-rm-agent-card__rating">
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/lock.svg" alt="lock" />Secured</div>
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/circle-check.svg" alt="circle-check" />Verified</div>
                                <div className="c-rm-agent-card__rating-item">+2</div>
                            </div>
                        </div>
                    </div>
                    <div className="c-rm-agent-card__footer">
                        <a href="javascript:;" className="c-rm-marketplace__btn -primary -sm">Run Agent<i className="icon-chevron-right"></i></a>
                        <a href="javascript:;" className="c-rm-marketplace__btn -secondary -sm">Details<i className="icon-chevron-right"></i></a>
                    </div>
                </div>

                {/* Card 6 */}
                <div className="c-rm-agent-card">
                    <div className="c-rm-agent-card__header">
                        <div className="c-rm-agent-card__subheader">
                            <div className="c-rm-agent-card__chip">Sales</div>
                            <div className="c-rm-agent-card__trend">
                                <img src="../assets/toolkit/images/index/flash.svg" alt="flash" />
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
                                    <span className="-agent"><img src="../assets/rm/images/rm-landing/rm-agent.svg" alt="agent" />Agent</span>
                                </div>
                                <div className="c-rm-agent-card__rating-value">SAP<span>•</span>v1.2</div>
                                <div className="c-rm-agent-card__rating-value"><img src="../assets/toolkit/images/index/star.svg" alt="star" />4.0</div>
                            </div>
                            <div className="c-rm-agent-card__rating">
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/lock.svg" alt="lock" />Secured</div>
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/circle-check.svg" alt="circle-check" />Verified</div>
                                <div className="c-rm-agent-card__rating-item">+2</div>
                            </div>
                        </div>
                    </div>
                    <div className="c-rm-agent-card__footer">
                        <a href="javascript:;" className="c-rm-marketplace__btn -primary -sm">Run Agent<i className="icon-chevron-right"></i></a>
                        <a href="javascript:;" className="c-rm-marketplace__btn -secondary -sm">Details<i className="icon-chevron-right"></i></a>
                    </div>
                </div>

                {/* Card 7 */}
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
                                    <span className="-agent"><img src="../assets/rm/images/rm-landing/rm-agent.svg" alt="agent" />Agent</span>
                                </div>
                                <div className="c-rm-agent-card__rating-value">SAP<span>•</span>v1.2</div>
                                <div className="c-rm-agent-card__rating-value"><img src="../assets/toolkit/images/index/star.svg" alt="star" />4.0</div>
                            </div>
                            <div className="c-rm-agent-card__rating">
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/lock.svg" alt="lock" />Secured</div>
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/circle-check.svg" alt="circle-check" />Verified</div>
                                <div className="c-rm-agent-card__rating-item">+2</div>
                            </div>
                        </div>
                    </div>
                    <div className="c-rm-agent-card__footer">
                        <a href="javascript:;" className="c-rm-marketplace__btn -primary -sm">Run Agent<i className="icon-chevron-right"></i></a>
                        <a href="javascript:;" className="c-rm-marketplace__btn -secondary -sm">Details<i className="icon-chevron-right"></i></a>
                    </div>
                </div>

                {/* Card 8 */}
                <div className="c-rm-agent-card">
                    <div className="c-rm-agent-card__header">
                        <div className="c-rm-agent-card__subheader">
                            <div className="c-rm-agent-card__chip">Sales</div>
                            <div className="c-rm-agent-card__trend">
                                <img src="../assets/toolkit/images/index/starred.svg" alt="star" />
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
                                    <span className="-agent"><img src="../assets/rm/images/rm-landing/rm-agent.svg" alt="agent" />Agent</span>
                                </div>
                                <div className="c-rm-agent-card__rating-value">SAP<span>•</span>v1.2</div>
                                <div className="c-rm-agent-card__rating-value"><img src="../assets/toolkit/images/index/star.svg" alt="star" />4.0</div>
                            </div>
                            <div className="c-rm-agent-card__rating">
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/lock.svg" alt="lock" />Secured</div>
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/circle-check.svg" alt="circle-check" />Verified</div>
                                {/* <div className="c-rm-agent-card__rating-item">+2</div> */}
                            </div>
                        </div>
                    </div>
                    <div className="c-rm-agent-card__footer">
                        <a href="javascript:;" className="c-rm-marketplace__btn -primary -sm">Run Agent<i className="icon-chevron-right"></i></a>
                        <a href="javascript:;" className="c-rm-marketplace__btn -secondary -sm">Details<i className="icon-chevron-right"></i></a>
                    </div>
                </div>

                {/* Card 9 */}
                <div className="c-rm-agent-card">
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
                                    <span className="-agent"><img src="../assets/rm/images/rm-landing/rm-agent.svg" alt="agent" />Agent</span>
                                </div>
                                <div className="c-rm-agent-card__rating-value">SAP<span>•</span>v1.2</div>
                                <div className="c-rm-agent-card__rating-value"><img src="../assets/toolkit/images/index/star.svg" alt="star" />4.0</div>
                            </div>
                            <div className="c-rm-agent-card__rating">
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/lock.svg" alt="lock" />Secured</div>
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/circle-check.svg" alt="circle-check" />Verified</div>
                                {/* <div className="c-rm-agent-card__rating-item">+2</div> */}
                            </div>
                        </div>
                    </div>
                    <div className="c-rm-agent-card__footer">
                        <a href="javascript:;" className="c-rm-marketplace__btn -primary -sm">Run Agent<i className="icon-chevron-right"></i></a>
                        <a href="javascript:;" className="c-rm-marketplace__btn -secondary -sm">Details<i className="icon-chevron-right"></i></a>
                    </div>
                </div>

                {/* Card 10 */}
                <div className="c-rm-agent-card">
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
                                    <span className="-agent"><img src="../assets/rm/images/rm-landing/rm-agent.svg" alt="agent" />Agent</span>
                                </div>
                                <div className="c-rm-agent-card__rating-value">SAP<span>•</span>v1.2</div>
                                <div className="c-rm-agent-card__rating-value"><img src="../assets/toolkit/images/index/star.svg" alt="star" />4.0</div>
                            </div>
                            <div className="c-rm-agent-card__rating">
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/lock.svg" alt="lock" />Secured</div>
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/circle-check.svg" alt="circle-check" />Verified</div>
                                {/* <div className="c-rm-agent-card__rating-item">+2</div> */}
                            </div>
                        </div>
                    </div>
                    <div className="c-rm-agent-card__footer">
                        <a href="javascript:;" className="c-rm-marketplace__btn -primary -sm">Run Agent<i className="icon-chevron-right"></i></a>
                        <a href="javascript:;" className="c-rm-marketplace__btn -secondary -sm">Details<i className="icon-chevron-right"></i></a>
                    </div>
                </div>

                {/* Card 11 */}
                <div className="c-rm-agent-card">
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
                                    <span className="-agent"><img src="../assets/rm/images/rm-landing/rm-agent.svg" alt="agent" />Agent</span>
                                </div>
                                <div className="c-rm-agent-card__rating-value">SAP<span>•</span>v1.2</div>
                                <div className="c-rm-agent-card__rating-value"><img src="../assets/toolkit/images/index/star.svg" alt="star" />4.0</div>
                            </div>
                            <div className="c-rm-agent-card__rating">
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/lock.svg" alt="lock" />Secured</div>
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/circle-check.svg" alt="circle-check" />Verified</div>
                                {/* <div className="c-rm-agent-card__rating-item">+2</div> */}
                            </div>
                        </div>
                    </div>
                    <div className="c-rm-agent-card__footer">
                        <a href="javascript:;" className="c-rm-marketplace__btn -primary -sm">Run Agent<i className="icon-chevron-right"></i></a>
                        <a href="javascript:;" className="c-rm-marketplace__btn -secondary -sm">Details<i className="icon-chevron-right"></i></a>
                    </div>
                </div>

                {/* Card 12 */}
                <div className="c-rm-agent-card">
                    <div className="c-rm-agent-card__header">
                        <div className="c-rm-agent-card__subheader">
                            <div className="c-rm-agent-card__chip">Sales</div>
                            <div className="c-rm-agent-card__trend">
                                <img src="../assets/toolkit/images/index/flash.svg" alt="flash" />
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
                                    <span className="-agent"><img src="../assets/rm/images/rm-landing/rm-agent.svg" alt="agent" />Agent</span>
                                </div>
                                <div className="c-rm-agent-card__rating-value">SAP<span>•</span>v1.2</div>
                                <div className="c-rm-agent-card__rating-value"><img src="../assets/toolkit/images/index/star.svg" alt="star" />4.0</div>
                            </div>
                            <div className="c-rm-agent-card__rating">
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/lock.svg" alt="lock" />Secured</div>
                                <div className="c-rm-agent-card__rating-item"><img src="../assets/toolkit/images/index/circle-check.svg" alt="circle-check" />Verified</div>
                                {/* <div className="c-rm-agent-card__rating-item">+2</div> */}
                            </div>
                        </div>
                    </div>
                    <div className="c-rm-agent-card__footer">
                        <a href="javascript:;" className="c-rm-marketplace__btn -primary -sm">Run Agent<i className="icon-chevron-right"></i></a>
                        <a href="javascript:;" className="c-rm-marketplace__btn -secondary -sm">Details<i className="icon-chevron-right"></i></a>
                    </div>
                </div>

            </div>
        </div>
    );
}
export default assetcards;