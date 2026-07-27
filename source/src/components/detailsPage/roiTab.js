import React from "react";
import { getImage } from '../../helpers/util-common';
import { ROI_TAB_DATA } from '@/data/marketplace.data';

const RoiTab = ({ activeTab }) => {
  return (
    <div
      className={`c-rm-analytics__content-wrap${activeTab === "analytics-roi" ? " -show" : ""}`}
      data-investment="analytics-roi"
    >
      <div className="c-rm-analytics__text">
        {ROI_TAB_DATA.introText}
      </div>

      <div className="c-rm-analytics__investment-cards">
        {ROI_TAB_DATA.summaryCards.map((card, idx) => (
          <div
            key={`${card.label}-${idx}`}
            className={`c-rm-analytics__investment-card${card.variant === 'roi' ? ' -roi' : ''}`}
          >
            <div className="c-rm-analytics__investment-card-value">{card.value}</div>
            <div className="c-rm-analytics__investment-card-label">{card.label}</div>
          </div>
        ))}
      </div>

      <div className="c-rm-analytics__investment-progress">
        <div className="c-rm-analytics__investment-progress-header">
          <span>{ROI_TAB_DATA.performance.title}</span>
          <span>{ROI_TAB_DATA.performance.baselineText}</span>
        </div>

        <div className="c-rm-analytics__investment-progress-bar">
          <div
            role="progressbar"
            className="cm-rm-analytics_investment-progress-fill"
            aria-valuenow={ROI_TAB_DATA.performance.progressPercent}
            aria-valuemin="0"
            aria-valuemax="100"
          ></div>
        </div>

        <div className="c-rm-analytics__investment-progress-values">
          {ROI_TAB_DATA.performance.scaleLabels.map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>
      </div>

      <div className="c-rm-analytics__investment-title">{ROI_TAB_DATA.businessContextTitle}</div>

      <div className="c-rm-analytics__investment-row">
        {ROI_TAB_DATA.businessContextBlocks.map((block) => (
          <div key={block.header} className="c-rm-analytics__investment-col">
            <div className="c-rm-analytics__investment-block">
              <div className="c-rm-analytics__investment-block-header">
                {block.header}
              </div>
              <div className="c-rm-analytics__investment-block-body">
                {block.lines.map((line) => (
                  <div key={line}>{line}</div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="c-rm-analytics__investment-title">
        {ROI_TAB_DATA.comparison.title}
      </div>

      <div className="c-rm-analytics__investment-table">
        <table>
          <thead>
            <tr>
              <th>{ROI_TAB_DATA.comparison.headers[0]}</th>
              <th className="c-text-center">{ROI_TAB_DATA.comparison.headers[1]}</th>
              <th className="c-text-center">{ROI_TAB_DATA.comparison.headers[2]}</th>
              <th className="c-text-right">{ROI_TAB_DATA.comparison.headers[3]}</th>
            </tr>
          </thead>

          <tbody>
            {ROI_TAB_DATA.comparison.rows.map((row) => (
              <tr key={row.metric}>
                <td>{row.metric}</td>
                <td className="c-text-center">{row.expected}</td>
                <td className="c-text-center">{row.actual}</td>
                <td className={`c-text-right${row.varianceClass ? ` ${row.varianceClass}` : ''}`}>
                  {row.variance}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="c-rm-analytics__investment-values">
        {ROI_TAB_DATA.tags.map((tag) => (
          <span key={tag.label} className="c-rm-analytics__investment-value">
            <img src={getImage(tag.icon)} alt={tag.alt} />
            <div>
              <span>{tag.label}</span> {tag.value}
            </div>
          </span>
        ))}
      </div>
    </div>
  );
};

export default RoiTab;




