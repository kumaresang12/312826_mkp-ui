import { useEffect } from "react";
import { roundToOneDecimal } from "./deployedAgentRegistrationUtils";
import { computeDeployedAgentRoiEstimates, usesDeployedStyleRoiEstimates } from "./registerActivateDeployedAgentHelpers";

/**
 * Keeps `roiEstimates` in sync with `roiValue` for deployed/packaged (same ROI model) vs other contribution modes.
 */
export function useRegisterActivateRoiEstimates(selectedMode, roiValue, setRoiEstimates) {
  useEffect(() => {
    if (usesDeployedStyleRoiEstimates(selectedMode)) {
      setRoiEstimates(computeDeployedAgentRoiEstimates(roiValue));
      return;
    }
    const toNumber = (value) => {
      const parsed = Number.parseFloat(value);
      return Number.isFinite(parsed) ? parsed : 0;
    };
    const timeSavedPerExecution = toNumber(roiValue.timeSavedPerExecution);
    const costPerExecution = toNumber(roiValue.costPerExecution);
    const executionsPerMonth = toNumber(roiValue.executionsPerMonth);
    const monthlyManualEffort = toNumber(roiValue.monthlyManualEffort);
    const monthlyManualCost = toNumber(roiValue.monthlyManualCost);
    const executionHoursPerMonth = (timeSavedPerExecution * executionsPerMonth) / 60;
    const estimatedTimeSaved = monthlyManualEffort - executionHoursPerMonth;
    const costSavedPerMonth = costPerExecution * executionsPerMonth;
    const estimatedNetValue = monthlyManualCost - costSavedPerMonth;
    const estimatedRoi = costSavedPerMonth > 0 ? (estimatedNetValue / costSavedPerMonth) * 100 : 0;
    setRoiEstimates({
      estimatedTimeSaved: roundToOneDecimal(estimatedTimeSaved),
      estimatedNetValue: roundToOneDecimal(estimatedNetValue),
      estimatedRoi: roundToOneDecimal(estimatedRoi),
    });
  }, [
    selectedMode,
    setRoiEstimates,
    roiValue,
  ]);
}
