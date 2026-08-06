import React, { useEffect, useMemo, useState } from "react";
import {
  deployedMoneyToNumber,
  deployedTimeSavedToMinutes,
  roundToOneDecimal,
} from "../../DeployedAgent/deployedAgentRegistrationUtils";
import {ArrowLeft,ArrowRight,Check,ChevronRight,Clock, DollarSign,Info,Target,TrendingUp,} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {Select,SelectContent,SelectItem,SelectTrigger, SelectValue,} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export const INITIAL_ROI_VALUE = {
  expectedBusinessOutcome: "",
  problemBeingSolved: "",
  pricingModel: "usage",
  basePrice: "0.0",
  pricePerRun: "",
  timeSavedPerRun: "",
  estimatedRunsPerMonth: "",
  estimatedMonthlyPrice: "",
  monthlyManualCost: "",
  monthlyManualHours: "",
};

// mirrors computeDeployedAgentRoiEstimates from registerActivateDeployedAgentHelpers
const computeDeployedAgentRoiEstimates = (roiValue) => {
  const perRunMin = deployedTimeSavedToMinutes(roiValue.timeSavedPerRun);
  const runs = deployedMoneyToNumber(roiValue.estimatedRunsPerMonth);
  const manual = deployedMoneyToNumber(roiValue.monthlyManualCost);
  const price = deployedMoneyToNumber(roiValue.estimatedMonthlyPrice);
  const costPerRunTotal = deployedMoneyToNumber(roiValue.pricePerRun) * runs;
  const hoursSavedPerMo = (perRunMin * runs) / 60;
  const estimatedNetValue = manual - price;
  const estimatedRoi = costPerRunTotal > 0 ? (estimatedNetValue / costPerRunTotal) * 100 : 0;
  return {
    estimatedTimeSaved: roundToOneDecimal(hoursSavedPerMo),
    estimatedNetValue: roundToOneDecimal(estimatedNetValue),
    estimatedRoi: roundToOneDecimal(estimatedRoi),
  };
};

const formatOneDecimal = (value) => {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed.toFixed(1) : "0.0";
};

// strips non-numeric chars; allows one decimal point
const toDecimalInput = (value) =>
  value.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1");

// strips everything except digits
const toIntegerInput = (value) => value.replace(/[^0-9]/g, "");

const StepDots = ({ currentStep }) => {
  return (
    <div className="flex items-center gap-2">
      <div
        className={`flex h-6 w-6 items-center justify-center rounded-full ${
          currentStep === 1
            ? "border border-[#2F8C83]"
            : "bg-[#2F8C83] text-white"
        }`}
      >
        {currentStep === 1 ? (
          <div className="h-3 w-3 rounded-full bg-[#2F8C83]" />
        ) : (
          <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />
        )}
      </div>

      <div
        className={`flex h-6 w-6 items-center justify-center rounded-full border ${
          currentStep === 2 ? "border-[#2F8C83]" : "border-[#D1D5DB]"
        }`}
      >
        <div
          className={`rounded-full ${
            currentStep === 2
              ? "h-3 w-3 bg-[#2F8C83]"
              : "h-2.5 w-2.5 bg-[#D1D5DB]"
          }`}
        />
      </div>
    </div>
  );
};

export function ROIValue({ roiValue, setRoiValue, onBack }) {
  const [currentStep, setCurrentStep] = useState(1);
  const [roiErrors, setRoiErrors] = useState({});
  const [inputErrors, setInputErrors] = useState({});

  const setDecimalField = (field, raw) => {
    const filtered = toDecimalInput(raw);
    setInputErrors((prev) => ({
      ...prev,
      [field]: filtered !== raw ? "Only numbers are allowed." : undefined,
    }));
    setRoiErrors((prev) => ({ ...prev, [field]: undefined }));
    setRoiDetails((prev) => ({ ...prev, [field]: filtered }));
  };

  const setIntegerField = (field, raw) => {
    const filtered = toIntegerInput(raw);
    setInputErrors((prev) => ({
      ...prev,
      [field]: filtered !== raw ? "Only whole numbers are allowed." : undefined,
    }));
    setRoiErrors((prev) => ({ ...prev, [field]: undefined }));
    setRoiDetails((prev) => ({ ...prev, [field]: filtered }));
  };

  const [roiDetails, setRoiDetails] = useState({
    expectedBusinessOutcome: "",
    problemBeingSolved: "",
    pricingModel: "usage",
    basePrice: "0.0",
    pricePerRun: "",
    timeSavedPerRun: "",
    estimatedRunsPerMonth: "",
    estimatedMonthlyPrice: "",
    monthlyManualCost: "",
    monthlyManualHours: "",
  });

  useEffect(() => {
    if (!roiValue) return;

    setRoiDetails({
      expectedBusinessOutcome: roiValue.expectedBusinessOutcome || "",
      problemBeingSolved: roiValue.problemBeingSolved || "",
      pricingModel: roiValue.pricingModel || "usage",
      basePrice: roiValue.basePrice ?? "0.0",
      pricePerRun: roiValue.pricePerRun || "",
      timeSavedPerRun: roiValue.timeSavedPerRun || "",
      estimatedRunsPerMonth: roiValue.estimatedRunsPerMonth || "",
      estimatedMonthlyPrice: roiValue.estimatedMonthlyPrice || "",
      monthlyManualCost: roiValue.monthlyManualCost || "",
      monthlyManualHours: roiValue.monthlyManualHours || "",
    });
  }, [roiValue]);

  const calculatedPreview = useMemo(() => {
    const { estimatedRoi, estimatedTimeSaved, estimatedNetValue } =
      computeDeployedAgentRoiEstimates(roiDetails);
    return {
      estimatedRoi: formatOneDecimal(estimatedRoi),
      estimatedTimeSaved: formatOneDecimal(estimatedTimeSaved),
      estimatedNetValue: formatOneDecimal(estimatedNetValue),
    };
  }, [roiDetails]);

  const validateStepOne = () => {
    const errors = {};

    if (!roiDetails.expectedBusinessOutcome.trim()) {
      errors.expectedBusinessOutcome = "Expected Business Outcome is required.";
    }

    if (!roiDetails.problemBeingSolved.trim()) {
      errors.problemBeingSolved = "Problem Being Solved is required.";
    }

    if (!roiDetails.pricingModel.trim()) {
      errors.pricingModel = "Pricing Model is required.";
    }

    if (!String(roiDetails.basePrice || "").trim()) {
      errors.basePrice = "Base Price is required.";
    }

    if (!String(roiDetails.pricePerRun || "").trim()) {
      errors.pricePerRun = "Price Per Run is required.";
    }

    if (!String(roiDetails.timeSavedPerRun || "").trim()) {
      errors.timeSavedPerRun = "Time Saved Per Run is required.";
    }

    if (!String(roiDetails.estimatedRunsPerMonth || "").trim()) {
      errors.estimatedRunsPerMonth = "Estimated Runs Per Month is required.";
    }

    if (!String(roiDetails.estimatedMonthlyPrice || "").trim()) {
      errors.estimatedMonthlyPrice = "Estimated Monthly Price is required.";
    }

    setRoiErrors(errors);

    return Object.keys(errors).length === 0;
  };

  const validateStepTwo = () => {
    const errors = {};

    if (!String(roiDetails.monthlyManualCost || "").trim()) {
      errors.monthlyManualCost = "Monthly Manual Cost is required.";
    }

    if (!String(roiDetails.monthlyManualHours || "").trim()) {
      errors.monthlyManualHours = "Monthly Manual Hours is required.";
    }

    setRoiErrors(errors);

    return Object.keys(errors).length === 0;
  };

  const handleNext = () => {
    if (!validateStepOne()) {
      return;
    }

    setCurrentStep(2);
  };

  const handleBack = () => {
    if (currentStep === 1) {
      onBack?.();
      return;
    }

    setCurrentStep(1);
  };

  const handleContinue = () => {
    if (!validateStepTwo()) return;

    if (typeof setRoiValue === "function") {
      setRoiValue((prev) => ({
        ...INITIAL_ROI_VALUE,
        ...prev,
        ...roiDetails,
      }));
    }

    onBack?.();
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      <div className="mb-6 border-b pb-4">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-[#70757F]">Register and Activate</span>

          <ChevronRight className="h-4 w-4 text-[#B7BDC6]" />

          <span className="text-[#70757F]">Deployed Agent</span>

          <ChevronRight className="h-4 w-4 text-[#B7BDC6]" />

          <span className="font-medium text-[#23867F]">
            ROI & Cost Metrics
          </span>
        </div>
      </div>

      <div className="grid grid-cols-[240px_1fr] gap-8">
        <div>
          <h2 className="text-[18px] font-semibold text-[#1F2937]">
            ROI & Cost Metrics
          </h2>

          <p className="mt-2 text-sm text-[#6B7280]">
            Define pricing models, cost per execution, and expected business
            value.
          </p>

          <div className="mt-4 flex items-center gap-1">
            <Info className="h-4 w-4 text-[#23867F]" />

            <span className="text-sm font-medium text-[#23867F]">
              ROI Guidelines
            </span>
          </div>
        </div>

        <div>
          <h3 className="mb-4 text-[18px] font-semibold text-[#111827]">
            A2A Agent
          </h3>

          <Card className="rounded-xl border border-[#E5E7EB] shadow-none">
            <CardContent className="p-6 space-y-6">
              <div className="mb-8 flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-[18px] font-semibold text-[#111827]">
                      {currentStep === 1
                        ? "Add ROI & Cost Details"
                        : "Configure ROI Baseline"}
                    </h3>

                    <Info
                      className="h-4 w-4 text-[#9CA3AF]"
                      strokeWidth={2}
                    />
                  </div>

                  <p className="mt-1 text-sm text-[#6B7280]">
                    {currentStep === 1
                      ? "Provide cost metrics, pricing details, and expected return on investment."
                      : "Capture manual cost, manual effort, and preview estimated ROI."}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-[#374151]">
                    Step {currentStep} of 2
                  </span>

                  <StepDots currentStep={currentStep} />
                </div>
              </div>

              {currentStep === 1 && (
                <>
                  <section>
                    <div className="mb-4 flex items-center gap-2">
                      <Target className="h-4 w-4 text-[#23867F]" />

                      <h3 className="text-[16px] font-semibold text-[#111827]">
                        Business Outcome
                      </h3>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Expected Business Outcome *
                      </label>

                      <Textarea
                        rows={4}
                        value={roiDetails.expectedBusinessOutcome}
                        onChange={(e) =>
                          {
                            setRoiErrors((prev) => ({ ...prev, expectedBusinessOutcome: undefined }));
                            setRoiDetails((prev) => ({
                            ...prev,
                            expectedBusinessOutcome: e.target.value,
                          }))}
                        }
                        placeholder="e.g. Reduce time-to-insight from days to minutes"
                      />

                      {roiErrors.expectedBusinessOutcome && (
                        <p className="mt-1 text-xs font-medium text-red-600">
                          {roiErrors.expectedBusinessOutcome}
                        </p>
                      )}

                      <p className="mt-1 text-xs text-muted-foreground">
                        Describe the measurable business outcome expected from
                        this deployed agent.
                      </p>
                    </div>

                    <div className="mt-6">
                      <label className="mb-2 block text-sm font-medium">
                        Problem Being Solved *
                      </label>

                      <Textarea
                        rows={4}
                        value={roiDetails.problemBeingSolved}
                        onChange={(e) =>
                          {
                            setRoiErrors((prev) => ({ ...prev, problemBeingSolved: undefined }));
                            setRoiDetails((prev) => ({
                            ...prev,
                            problemBeingSolved: e.target.value,
                          }))}
                        }
                        placeholder="e.g. Marketing teams spend 2+ days manually analyzing customer data"
                      />

                      {roiErrors.problemBeingSolved && (
                        <p className="mt-1 text-xs font-medium text-red-600">
                          {roiErrors.problemBeingSolved}
                        </p>
                      )}

                      <p className="mt-1 text-xs text-muted-foreground">
                        Explain the current manual challenge or business pain
                        point this agent will solve.
                      </p>
                    </div>
                  </section>

                  <section className="mt-6">
                    <div className="mb-4 flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-[#23867F]" />

                      <h3 className="text-[16px] font-semibold text-[#111827]">
                        Value Metrics
                      </h3>

                      <Info className="h-4 w-4 text-[#9CA3AF]" />
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                      <div>
                        <label className="mb-2 block text-sm font-medium">
                          Pricing Model *
                        </label>

                        <Select
                          value={roiDetails.pricingModel}
                          onValueChange={(value) =>
                            setRoiDetails((prev) => ({
                              ...prev,
                              pricingModel: value,
                            }))
                          }
                        >
                          <SelectTrigger className="bg-background w-full">
                            <SelectValue placeholder="Select pricing model" />
                          </SelectTrigger>

                          <SelectContent className="bg-card">
                            <SelectItem value="usage">Usage</SelectItem>

                            <SelectItem value="subscription" disabled>
                              Subscription
                            </SelectItem>

                            <SelectItem value="free" disabled>
                              Free
                            </SelectItem>
                          </SelectContent>
                        </Select>

                        {roiErrors.pricingModel && (
                          <p className="mt-1 text-xs font-medium text-red-600">
                            {roiErrors.pricingModel}
                          </p>
                        )}

                        <p className="mt-1 text-xs text-muted-foreground">
                          Choose how this agent will be priced for usage.
                        </p>
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium">
                          Base Price *
                        </label>

                        <Input
                          value={roiDetails.basePrice}
                          onChange={(e) => setDecimalField("basePrice", e.target.value)}
                          inputMode="decimal"
                          placeholder="0.0"
                        />

                        {inputErrors.basePrice && (
                          <p className="mt-1 text-xs font-medium text-red-600">{inputErrors.basePrice}</p>
                        )}

                        {roiErrors.basePrice && (
                          <p className="mt-1 text-xs font-medium text-red-600">
                            {roiErrors.basePrice}
                          </p>
                        )}

                        <p className="mt-1 text-xs text-muted-foreground">
                          Enter the base cost applied before usage-based
                          charges.
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 grid grid-cols-2 gap-6">
                      <div>
                        <label className="mb-2 block text-sm font-medium">
                          Price Per Run *
                        </label>

                        <Input
                          value={roiDetails.pricePerRun}
                          onChange={(e) => setDecimalField("pricePerRun", e.target.value)}
                          inputMode="decimal"
                          placeholder="e.g. 0.15"
                        />

                        {inputErrors.pricePerRun && (
                          <p className="mt-1 text-xs font-medium text-red-600">{inputErrors.pricePerRun}</p>
                        )}

                        {roiErrors.pricePerRun && (
                          <p className="mt-1 text-xs font-medium text-red-600">{roiErrors.pricePerRun}</p>
                        )}

                        <p className="mt-1 text-xs text-muted-foreground">
                          Cost charged for each successful agent execution.
                        </p>
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium">
                          Time Saved Per Run *
                        </label>

                        <Input
                          value={roiDetails.timeSavedPerRun}
                          onChange={(e) => setIntegerField("timeSavedPerRun", e.target.value)}
                          inputMode="numeric"
                          placeholder="e.g. 12"
                        />

                        {inputErrors.timeSavedPerRun && (
                          <p className="mt-1 text-xs font-medium text-red-600">{inputErrors.timeSavedPerRun}</p>
                        )}

                        {roiErrors.timeSavedPerRun && (
                          <p className="mt-1 text-xs font-medium text-red-600">{roiErrors.timeSavedPerRun}</p>
                        )}

                        <p className="mt-1 text-xs text-muted-foreground">
                          Approximate manual time saved each time the agent
                          runs.
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 grid grid-cols-2 gap-6">
                      <div>
                        <label className="mb-2 block text-sm font-medium">
                          Estimated Runs Per Month *
                        </label>

                        <Input
                          value={roiDetails.estimatedRunsPerMonth}
                          onChange={(e) => setIntegerField("estimatedRunsPerMonth", e.target.value)}
                          inputMode="numeric"
                          placeholder="e.g. 15000"
                        />

                        {inputErrors.estimatedRunsPerMonth && (
                          <p className="mt-1 text-xs font-medium text-red-600">{inputErrors.estimatedRunsPerMonth}</p>
                        )}

                        {roiErrors.estimatedRunsPerMonth && (
                          <p className="mt-1 text-xs font-medium text-red-600">{roiErrors.estimatedRunsPerMonth}</p>
                        )}

                        <p className="mt-1 text-xs text-muted-foreground">
                          Expected number of times the agent will run each
                          month.
                        </p>
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium">
                          Estimated Monthly Price *
                        </label>

                        <Input
                          value={roiDetails.estimatedMonthlyPrice}
                          onChange={(e) => setDecimalField("estimatedMonthlyPrice", e.target.value)}
                          inputMode="decimal"
                          placeholder="e.g. 2250"
                        />

                        {inputErrors.estimatedMonthlyPrice && (
                          <p className="mt-1 text-xs font-medium text-red-600">{inputErrors.estimatedMonthlyPrice}</p>
                        )}

                        {roiErrors.estimatedMonthlyPrice && (
                          <p className="mt-1 text-xs font-medium text-red-600">{roiErrors.estimatedMonthlyPrice}</p>
                        )}

                        <p className="mt-1 text-xs text-muted-foreground">
                          Estimated total monthly cost for running this agent.
                        </p>
                      </div>
                    </div>
                  </section>
                </>
              )}

              {currentStep === 2 && (
                <>
                  <section>
                    <div className="mb-4 flex items-center gap-2">
                      <Clock className="h-4 w-4 text-[#23867F]" />

                      <h3 className="text-[16px] font-semibold text-[#111827]">
                        Current Baseline
                      </h3>

                      <Info className="h-4 w-4 text-[#9CA3AF]" />
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                      <div>
                        <label className="mb-2 block text-sm font-medium">
                          Monthly Manual Cost *
                        </label>

                        <Input
                          value={roiDetails.monthlyManualCost}
                          onChange={(e) => setDecimalField("monthlyManualCost", e.target.value)}
                          inputMode="decimal"
                          placeholder="e.g. 75000"
                        />

                        {inputErrors.monthlyManualCost && (
                          <p className="mt-1 text-xs font-medium text-red-600">{inputErrors.monthlyManualCost}</p>
                        )}

                        {roiErrors.monthlyManualCost && (
                          <p className="mt-1 text-xs font-medium text-red-600">{roiErrors.monthlyManualCost}</p>
                        )}

                        <p className="mt-1 text-xs text-muted-foreground">
                          Current monthly cost spent on the same work manually.
                        </p>
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium">
                          Monthly Manual Hours *
                        </label>

                        <Input
                          value={roiDetails.monthlyManualHours}
                          onChange={(e) => setIntegerField("monthlyManualHours", e.target.value)}
                          inputMode="numeric"
                          placeholder="e.g. 3000"
                        />

                        {inputErrors.monthlyManualHours && (
                          <p className="mt-1 text-xs font-medium text-red-600">{inputErrors.monthlyManualHours}</p>
                        )}

                        {roiErrors.monthlyManualHours && (
                          <p className="mt-1 text-xs font-medium text-red-600">{roiErrors.monthlyManualHours}</p>
                        )}

                        <p className="mt-1 text-xs text-muted-foreground">
                          Current number of manual hours spent each month.
                        </p>
                      </div>
                    </div>
                  </section>

                  <section className="mt-6">
                    <div className="mb-4 flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-[#23867F]" />

                      <h3 className="text-[16px] font-semibold text-[#111827]">
                        Estimated ROI Preview
                      </h3>
                    </div>

                    <div className="grid grid-cols-3 gap-6">
                      <div className="flex min-h-[92px] flex-col items-center justify-center rounded-xl border border-[#E5E7EB] bg-muted">
                        <p className="m-0 text-[28px] font-extrabold leading-none text-[#00A36C]">
                          {calculatedPreview.estimatedRoi}%
                        </p>

                        <p className="mt-3 text-xs font-medium text-[#6B7280]">
                          Estimated ROI
                        </p>
                      </div>

                      <div className="flex min-h-[92px] flex-col items-center justify-center rounded-xl border border-[#E5E7EB] bg-muted">
                        <p className="m-0 text-[28px] font-extrabold leading-none text-[#111827]">
                          {calculatedPreview.estimatedTimeSaved}h
                        </p>

                        <p className="mt-3 text-xs font-medium text-[#6B7280]">
                          Est. Time Saved/mo
                        </p>
                      </div>

                      <div className="flex min-h-[92px] flex-col items-center justify-center rounded-xl border border-[#E5E7EB] bg-muted">
                        <p className="m-0 text-[28px] font-extrabold leading-none text-[#111827]">
                          ${calculatedPreview.estimatedNetValue}
                        </p>

                        <p className="mt-3 text-xs font-medium text-[#6B7280]">
                          Est. Net Value/mo
                        </p>
                      </div>
                    </div>

                    <p className="mt-4 text-center text-xs text-[#6B7280]">
                      * Estimates based on provided metrics. Actual ROI will be
                      calculated from real usage data.
                    </p>
                  </section>
                </>
              )}
            </CardContent>
          </Card>

          <div className="mt-6 flex justify-end gap-3 border-t pt-5">
            <Button
              type="button"
              variant="outline"
              className="
                border-[#D1D5DB]
                bg-white
                text-[#374151]
                hover:bg-[#2F8C83]
                hover:text-white
                hover:border-[#2F8C83]
              "
              onClick={handleBack}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>

            {currentStep === 1 ? (
              <Button
                type="button"
                className="
                  bg-[#2F8C83]
                  text-white
                  hover:bg-[#26766F]
                "
                onClick={handleNext}
              >
                Configure ROI
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                className="
                  bg-[#2F8C83]
                  text-white
                  hover:bg-[#26766F]
                "
                onClick={handleContinue}
              >
                Continue
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ROIValue;