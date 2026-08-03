import React, { useState } from "react";
import { useLocation } from "react-router-dom";
import Header from "../../shared-components/layout/Header";
import Sidebar from "../../shared-components/layout/Sidebar";
import SubBar from "../../shared-components/layout/SubBar";
import DetailsHeader from "./detailsHeader";
import OverviewTab from "./overviewTab";
import RoiTab from "./roiTab";
import PricingTab from "./pricingTab";
import TechnicalTab from "./technicalTab";
import ComplianceTab from "./complianceTab";
import WikiTab from "./wikiTab";
import DocsTab from "./techDocsTab";
import AnalyticsAgent from "./analyticsAgent";

const DetailsPage = () => {
  const [activeTab, setActiveTab] = useState("analytics-overview");
  const [subBarOpen, setSubBarOpen] = useState(true);
  const location = useLocation();
  const selectedAsset = location?.state?.asset || {};

  return (
    <div className="app-wrapper app-index">
      <Header />

      <div className="app-wrap">
        <div className="c-rm-index">
          <Sidebar />

          <div className="c-rm-index-container c-rm-marketplace">
            <SubBar isOpen={subBarOpen} onToggle={() => setSubBarOpen(!subBarOpen)} />

            <div className="c-rm-marketplace__content -analytics">
              <div className="c-rm-marketplace__content-left">
                <DetailsHeader
                  activeTab={activeTab}
                  onTabChange={setActiveTab}
                  title={selectedAsset?.title}
                  description={selectedAsset?.description}
                  category={selectedAsset?.category}
                  rating={selectedAsset?.rating}
                  provider={selectedAsset?.source}
                  type={selectedAsset?.type}
                  version={selectedAsset?.version}
                />

                <div className="c-rm-analytics__content">
                  <OverviewTab activeTab={activeTab} />
                  <RoiTab activeTab={activeTab} />
                  <PricingTab activeTab={activeTab} />
                  <TechnicalTab activeTab={activeTab} />
                  <ComplianceTab activeTab={activeTab} />
                  <WikiTab activeTab={activeTab} />
                  <DocsTab activeTab={activeTab} />
                </div>
              </div>

              <AnalyticsAgent />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DetailsPage;