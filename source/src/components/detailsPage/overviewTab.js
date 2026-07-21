import React from "react";

const OverviewTab = () => {
  return (
    <div className="c-rm-analytics__content-wrap -show" data-investment="analytics-overview">
      <div className="c-rm-analytics__text">
        The agent provides visibility into mandatory holidays, floating holidays, regional observances, and organization-specific leave policies, enabling employees to plan time off effectively and stay aligned with corporate schedules. By centralizing holiday data and simplifying access, it reduces dependency on manual lookup and improves workforce planning efficiency.
      </div>

      <div className="c-rm-analytics__subtitle">Key Capabilities</div>

      <div className="c-rm-analytics__capabilities">
        <div className="c-rm-analytics__capability">
          <div className="c-rm-analytics__capability-icon">
            <img src="../assets/rm/images/analytics/efficiency.svg" alt="Efficiency" />
          </div>
          <div className="c-rm-analytics__capability-content">
            <div className="c-rm-analytics__capability-title">Efficiency Gain</div>
            <div className="c-rm-analytics__capability-desc">
              Analyzes data to predict customer purchase patterns
            </div>
          </div>
        </div>

        <div className="c-rm-analytics__capability">
          <div className="c-rm-analytics__capability-icon">
            <img src="../assets/rm/images/analytics/pattern.svg" alt="Pattern" />
          </div>
          <div className="c-rm-analytics__capability-content">
            <div className="c-rm-analytics__capability-title">Pattern Recognition</div>
            <div className="c-rm-analytics__capability-desc">
              Analyzes data to identify recurring trends
            </div>
          </div>
        </div>

        <div className="c-rm-analytics__capability">
          <div className="c-rm-analytics__capability-icon">
            <img src="../assets/rm/images/analytics/report.svg" alt="Report" />
          </div>
          <div className="c-rm-analytics__capability-content">
            <div className="c-rm-analytics__capability-title">Report Generation</div>
            <div className="c-rm-analytics__capability-desc">
              Generates reports with key metrics and insights
            </div>
          </div>
        </div>

        <div className="c-rm-analytics__capability">
          <div className="c-rm-analytics__capability-icon">
            <img src="../assets/rm/images/analytics/analysis.svg" alt="Analysis" />
          </div>
          <div className="c-rm-analytics__capability-content">
            <div className="c-rm-analytics__capability-title">Real-Time Analysis</div>
            <div className="c-rm-analytics__capability-desc">
              Provides real-time insights into customer actions
            </div>
          </div>
        </div>
      </div>

      <div className="c-rm-analytics__subtitle">Preview</div>

      <div className="c-rm-analytics__videos">
        <div className="c-rm-analytics__video">
          <video width="100%" height="100%" poster="../assets/rm/images/analytics/video1.png">
            <source src="#" type="video/mp4" />
          </video>
          <button className="-playpause"></button>
        </div>

        <div className="c-rm-analytics__video">
          <video width="100%" height="100%" poster="../assets/rm/images/analytics/video2.png">
            <source src="#" type="video/mp4" />
          </video>
          <button className="-playpause"></button>
        </div>

        <div className="c-rm-analytics__video">
          <video width="100%" height="100%" poster="../assets/rm/images/analytics/video3.png">
            <source src="#" type="video/mp4" />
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
    </div>
  );
};

export default OverviewTab;