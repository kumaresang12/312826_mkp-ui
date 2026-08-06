import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Check,
  Info,
  Trash2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const TOTAL_STEPS = 2;

export const INITIAL_CATALOG_POLICY = {
  mediaCoverImages: "",
  mediaDemoVideo: "",
  mediaGalleryImages: [],

  documentationWiki: "",
  documentationUserGuide: "",
  documentationApiDocumentation: "",

  metricsRoiMetrics: "",
  metricsUsageMetrics: "",
  metricsSlaDefinitions: "",
  metricsCostModel: "",

  metaOwnerContact: "",
  metaSupportChannel: "",
  metaTagsAndKeywords: [],
};

const arrayToCommaString = (value) => {
  return Array.isArray(value) ? value.join(", ") : "";
};

const commaStringToArray = (value) => {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
};

const normalizeCatalogPolicy = (value = {}) => ({
  ...INITIAL_CATALOG_POLICY,
  ...value,
  mediaGalleryImages: Array.isArray(value.mediaGalleryImages)
    ? value.mediaGalleryImages
    : [],
  metaTagsAndKeywords: Array.isArray(value.metaTagsAndKeywords)
    ? value.metaTagsAndKeywords
    : [],
});

function MultiValueInput({
  values = [],
  onChange,
  placeholder = "Type and press Enter",
}) {
  const [isInputVisible, setIsInputVisible] = useState(false);
  const [inputValue, setInputValue] = useState("");

  const handleAddValue = useCallback(() => {
    const trimmedValue = inputValue.trim();

    if (!trimmedValue) {
      setIsInputVisible(false);
      return;
    }

    onChange([...values, trimmedValue]);
    setInputValue("");
    setIsInputVisible(false);
  }, [inputValue, onChange, values]);

  const handleRemoveValue = useCallback(
    (itemToRemove) => {
      onChange(values.filter((item) => item !== itemToRemove));
    },
    [onChange, values]
  );

  const handleKeyDown = useCallback(
    (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        handleAddValue();
      }

      if (event.key === "Escape") {
        setInputValue("");
        setIsInputVisible(false);
      }
    },
    [handleAddValue]
  );

  const handleBlur = useCallback(() => {
    if (!inputValue.trim()) {
      setIsInputVisible(false);
    }
  }, [inputValue]);

  return (
    <div className="flex min-h-[38px] flex-wrap items-center gap-2 rounded-md border border-[#D1D5DB] bg-background px-3 py-2">
      {values.map((value) => (
        <Badge
          key={value}
          variant="secondary"
          className="inline-flex min-h-7 items-center gap-1 rounded-full border border-[#D1D5DB] bg-[#F0FAF9] px-2 py-1 text-xs font-medium text-[#23867F]"
        >
          <span>{value}</span>

          <button
            type="button"
            onClick={() => handleRemoveValue(value)}
            aria-label={`Remove ${value}`}
            className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[#23867F] hover:bg-[#23867F]/10 hover:text-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23867F]"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </Badge>
      ))}

      {!isInputVisible ? (
        <Button
          type="button"
          variant="outline"
          onClick={() => setIsInputVisible(true)}
          className="h-7 rounded-md border-[#D1D5DB] bg-background px-3 text-xs font-medium text-[#374151] shadow-none hover:border-[#2F8C83] hover:bg-[#F0FAF9] hover:text-[#23867F]"
        >
          Add +
        </Button>
      ) : (
        <Input
          autoFocus
          placeholder={placeholder}
          value={inputValue}
          onChange={(event) => setInputValue(event.target.value)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          className="h-8 w-[220px] border-[#D1D5DB] bg-background text-sm shadow-none focus-visible:border-[#2F8C83] focus-visible:ring-[#2F8C83]/20"
        />
      )}
    </div>
  );
}

function Stepper({ currentStep }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm font-medium text-[#374151]">
        Step {currentStep} of {TOTAL_STEPS}
      </span>

      <div className="flex items-center gap-2">
        {Array.from({ length: TOTAL_STEPS }, (_, index) => {
          const step = index + 1;
          const isActive = step === currentStep;
          const isCompleted = step < currentStep;

          if (isCompleted) {
            return (
              <div
                key={step}
                className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2F8C83] text-white"
              >
                <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />
              </div>
            );
          }

          return (
            <div
              key={step}
              className={[
                "flex h-6 w-6 items-center justify-center rounded-full border",
                isActive ? "border-[#2F8C83]" : "border-[#D1D5DB]",
              ].join(" ")}
            >
              <div
                className={[
                  "rounded-full",
                  isActive
                    ? "h-3 w-3 bg-[#2F8C83]"
                    : "h-2.5 w-2.5 bg-[#D1D5DB]",
                ].join(" ")}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function FieldLabel({ children, required = false }) {
  return (
    <label className="mb-2 block text-sm font-medium text-[#374151]">
      {children}
      {required && <span className="ml-1 text-[#2F8C83]">*</span>}
    </label>
  );
}

function SectionTitle({ children }) {
  return (
    <div className="mb-5 flex items-center gap-2">
      <h4 className="text-[16px] font-semibold text-[#111827]">{children}</h4>
      <Info className="h-4 w-4 text-[#9CA3AF]" strokeWidth={2} />
    </div>
  );
}

function StyledInput({ className = "", ...props }) {
  return (
    <Input
      {...props}
      className={[
        "h-10 w-full rounded-md border border-[#E5E7EB] bg-background text-sm text-[#111827]",
        "placeholder:text-muted-foreground",
        "hover:border-[#B7BDC6]",
        "focus-visible:border-[#2F8C83] focus-visible:ring-[#2F8C83]/20",
        "disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-70",
        className,
      ].join(" ")}
    />
  );
}

export function CatalogPolicyData({
  catalogPolicy: catalogPolicyProp,
  setCatalogPolicy: setCatalogPolicyProp,
  tr,
  onBack,
  onRegisterActivateClick,
  onCatalogMediaClick,
}) {
  const [catalogPolicyData, setCatalogPolicyData] = useState(() =>
    normalizeCatalogPolicy(catalogPolicyProp)
  );

  const [currentStep, setCurrentStep] = useState(1);

  // Prevents the parent→child effect from echoing back a change the child itself triggered.
  const syncingToParentRef = useRef(false);

  // Sync child state → parent.
  useEffect(() => {
    if (typeof setCatalogPolicyProp !== "function") return;
    syncingToParentRef.current = true;
    setCatalogPolicyProp(catalogPolicyData);
  }, [catalogPolicyData, setCatalogPolicyProp]);

  // Sync parent → child only when the parent genuinely changed (not an echo).
  useEffect(() => {
    if (syncingToParentRef.current) {
      syncingToParentRef.current = false;
      return;
    }
    if (catalogPolicyProp) {
      setCatalogPolicyData(normalizeCatalogPolicy(catalogPolicyProp));
    }
  }, [catalogPolicyProp]);

  const t = useCallback(
    (key, options) => {
      if (typeof tr === "function") {
        return tr(key, options);
      }

      return options?.defaultValue || key;
    },
    [tr]
  );

  const updateCatalogPolicyData = useCallback(
    (updater) => {
      setCatalogPolicyData((prev) => updater(normalizeCatalogPolicy(prev)));
    },
    []
  );

  const handleBackClick = useCallback(() => {
    if (currentStep === 1) {
      onBack?.();
      return;
    }

    setCurrentStep(1);
  }, [currentStep, onBack]);

  const handleNextClick = useCallback(() => {
    setCurrentStep(2);
  }, []);

  const handleFinalContinue = useCallback(() => {
    onBack?.();
  }, [onBack]);

  const handleRegisterActivateClick = useCallback(() => {
    if (typeof onRegisterActivateClick === "function") {
      onRegisterActivateClick();
    }
  }, [onRegisterActivateClick]);

  const handleDeployedAgentClick = useCallback(() => {
    window.history.back();
  }, []);

  const handleCatalogMediaClick = useCallback(() => {
    setCurrentStep(1);

    if (typeof onCatalogMediaClick === "function") {
      onCatalogMediaClick();
    }
  }, [onCatalogMediaClick]);

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      <div className="mb-6 border-b pb-4">
        <div className="flex items-center gap-2 text-sm">
          <button
            type="button"
            className="
              cursor-pointer
              text-[#70757F]
              hover:text-[#23867F]
              hover:underline
            "
            onClick={handleRegisterActivateClick}
          >
            Register and Activate
          </button>

          <ChevronRight className="h-4 w-4 text-[#B7BDC6]" />

          <button
            type="button"
            className="
              cursor-pointer
              text-[#70757F]
              hover:text-[#23867F]
              hover:underline
            "
            onClick={handleDeployedAgentClick}
          >
            Deployed Agent
          </button>

          <ChevronRight className="h-4 w-4 text-[#B7BDC6]" />

          <button
            type="button"
            className="
              cursor-pointer
              font-medium
              text-[#23867F]
              hover:underline
            "
            onClick={handleCatalogMediaClick}
          >
            Catalog & Media
          </button>
        </div>
      </div>

      <div className="grid grid-cols-[240px_1fr] gap-8 max-md:grid-cols-1">
        <div>
          <h2 className="text-[18px] font-semibold text-[#1F2937]">
            Catalog & Media
          </h2>

          <p className="mt-2 text-sm text-[#6B7280]">
            Upload media assets, documentation links, and discovery metadata.
          </p>

          <div className="mt-4 flex items-center gap-1">
            <Info className="h-4 w-4 text-[#23867F]" />

            <span className="text-sm font-medium text-[#23867F]">
              Catalog Guidelines
            </span>
          </div>
        </div>

        <div>
          {currentStep === 1 && (
            <>
              <h3 className="mb-4 text-[18px] font-semibold text-[#111827]">
                Deployed Agent
              </h3>

              <Card className="rounded-xl border border-[#E5E7EB] shadow-none">
                <CardContent className="p-6 space-y-6">
                  <div className="mb-8 flex items-start justify-between gap-6 max-md:flex-col">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-[18px] font-semibold text-[#111827]">
                          Add Catalog & Media
                        </h3>

                        <Info
                          className="h-4 w-4 text-[#9CA3AF]"
                          strokeWidth={2}
                        />
                      </div>

                      <p className="mt-1 text-sm text-[#6B7280]">
                        Provide catalog information, media assets, and
                        supporting documentation for your agent.
                      </p>
                    </div>

                    <Stepper currentStep={currentStep} />
                  </div>

                  <section>
                    <SectionTitle>
                      {t(
                        "ppl.registerActivate.catalogPolicy.deployed.media.title",
                        {
                          defaultValue: "Media",
                        }
                      )}
                    </SectionTitle>

                    <div className="grid grid-cols-2 gap-6 max-md:grid-cols-1">
                      <div>
                        <FieldLabel>
                          {t(
                            "ppl.registerActivate.catalogPolicy.deployed.media.coverImages",
                            {
                              defaultValue: "Cover Images",
                            }
                          )}
                        </FieldLabel>

                        <StyledInput
                          value={catalogPolicyData.mediaCoverImages}
                          onChange={(e) =>
                            updateCatalogPolicyData((prev) => ({
                              ...prev,
                              mediaCoverImages: e.target.value,
                            }))
                          }
                          placeholder=""
                        />
                      </div>

                      <div>
                        <FieldLabel>
                          {t(
                            "ppl.registerActivate.catalogPolicy.deployed.media.demoVideo",
                            {
                              defaultValue: "Demo Video",
                            }
                          )}
                        </FieldLabel>

                        <StyledInput
                          value={catalogPolicyData.mediaDemoVideo}
                          onChange={(e) =>
                            updateCatalogPolicyData((prev) => ({
                              ...prev,
                              mediaDemoVideo: e.target.value,
                            }))
                          }
                          placeholder=""
                        />
                      </div>
                    </div>

                    <div className="mt-6">
                      <FieldLabel>
                        {t(
                          "ppl.registerActivate.catalogPolicy.deployed.media.galleryImages",
                          {
                            defaultValue: "Gallery Images",
                          }
                        )}
                      </FieldLabel>

                      <StyledInput
                        value={arrayToCommaString(
                          catalogPolicyData.mediaGalleryImages
                        )}
                        onChange={(e) =>
                          updateCatalogPolicyData((prev) => ({
                            ...prev,
                            mediaGalleryImages: commaStringToArray(
                              e.target.value
                            ),
                          }))
                        }
                        placeholder="e.g. https://img1.com, https://img2.com"
                      />
                    </div>
                  </section>

                  <section>
                    <SectionTitle>
                      {t(
                        "ppl.registerActivate.catalogPolicy.deployed.documentation.title",
                        {
                          defaultValue: "Documentation",
                        }
                      )}
                    </SectionTitle>

                    <div className="grid grid-cols-2 gap-6 max-md:grid-cols-1">
                      <div>
                        <FieldLabel>
                          {t(
                            "ppl.registerActivate.catalogPolicy.deployed.documentation.wiki",
                            {
                              defaultValue: "Wiki",
                            }
                          )}
                        </FieldLabel>

                        <StyledInput
                          value={catalogPolicyData.documentationWiki}
                          onChange={(e) =>
                            updateCatalogPolicyData((prev) => ({
                              ...prev,
                              documentationWiki: e.target.value,
                            }))
                          }
                          placeholder=""
                        />
                      </div>

                      <div>
                        <FieldLabel>
                          {t(
                            "ppl.registerActivate.catalogPolicy.deployed.documentation.userGuide",
                            {
                              defaultValue: "User Guide",
                            }
                          )}
                        </FieldLabel>

                        <StyledInput
                          value={catalogPolicyData.documentationUserGuide}
                          onChange={(e) =>
                            updateCatalogPolicyData((prev) => ({
                              ...prev,
                              documentationUserGuide: e.target.value,
                            }))
                          }
                          placeholder=""
                        />
                      </div>
                    </div>

                    <div className="mt-6">
                      <FieldLabel>
                        {t(
                          "ppl.registerActivate.catalogPolicy.deployed.documentation.apiDocumentation",
                          {
                            defaultValue: "API Documentation",
                          }
                        )}
                      </FieldLabel>

                      <StyledInput
                        value={
                          catalogPolicyData.documentationApiDocumentation
                        }
                        onChange={(e) =>
                          updateCatalogPolicyData((prev) => ({
                            ...prev,
                            documentationApiDocumentation: e.target.value,
                          }))
                        }
                        placeholder=""
                      />
                    </div>
                  </section>
                </CardContent>
              </Card>

              <div className="mt-6 flex justify-end gap-3 border-t pt-5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleBackClick}
                  className="
                    border-[#D1D5DB]
                    bg-background
                    text-[#374151]
                    hover:bg-[#2F8C83]
                    hover:text-white
                    hover:border-[#2F8C83]
                  "
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back
                </Button>

                <Button
                  type="button"
                  onClick={handleNextClick}
                  className="
                    bg-[#2F8C83]
                    text-white
                    hover:bg-[#26766F]
                  "
                >
                  Metrics & Metadata
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </>
          )}

          {currentStep === 2 && (
            <>
              <h3 className="mb-4 text-[18px] font-semibold text-[#111827]">
                Deployed Agent
              </h3>

              <Card className="rounded-xl border border-[#E5E7EB] shadow-none">
                <CardContent className="p-6 space-y-6">
                  <div className="mb-8 flex items-start justify-between gap-6 max-md:flex-col">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-[18px] font-semibold text-[#111827]">
                          Add Metrics & Metadata
                        </h3>

                        <Info
                          className="h-4 w-4 text-[#9CA3AF]"
                          strokeWidth={2}
                        />
                      </div>

                      <p className="mt-1 text-sm text-[#6B7280]">
                        Provide usage metrics, ownership details, and searchable
                        keywords for catalog discovery.
                      </p>
                    </div>

                    <Stepper currentStep={currentStep} />
                  </div>

                  <section>
                    <SectionTitle>
                      {t(
                        "ppl.registerActivate.catalogPolicy.deployed.metrics.title",
                        {
                          defaultValue: "Metrics And Analytics",
                        }
                      )}
                    </SectionTitle>

                    <div className="grid grid-cols-2 gap-6 max-md:grid-cols-1">
                      <div>
                        <FieldLabel>
                          {t(
                            "ppl.registerActivate.catalogPolicy.deployed.metrics.roiMetrics",
                            {
                              defaultValue: "ROI Metrics",
                            }
                          )}
                        </FieldLabel>

                        <StyledInput
                          value={catalogPolicyData.metricsRoiMetrics}
                          onChange={(e) =>
                            updateCatalogPolicyData((prev) => ({
                              ...prev,
                              metricsRoiMetrics: e.target.value,
                            }))
                          }
                          placeholder=""
                        />
                      </div>

                      <div>
                        <FieldLabel>
                          {t(
                            "ppl.registerActivate.catalogPolicy.deployed.metrics.usageMetrics",
                            {
                              defaultValue: "Usage Metrics",
                            }
                          )}
                        </FieldLabel>

                        <StyledInput
                          value={catalogPolicyData.metricsUsageMetrics}
                          onChange={(e) =>
                            updateCatalogPolicyData((prev) => ({
                              ...prev,
                              metricsUsageMetrics: e.target.value,
                            }))
                          }
                          placeholder=""
                        />
                      </div>

                      <div>
                        <FieldLabel>
                          {t(
                            "ppl.registerActivate.catalogPolicy.deployed.metrics.slaDefinitions",
                            {
                              defaultValue: "SLA Definitions",
                            }
                          )}
                        </FieldLabel>

                        <StyledInput
                          value={catalogPolicyData.metricsSlaDefinitions}
                          onChange={(e) =>
                            updateCatalogPolicyData((prev) => ({
                              ...prev,
                              metricsSlaDefinitions: e.target.value,
                            }))
                          }
                          placeholder=""
                        />
                      </div>

                      <div>
                        <FieldLabel>
                          {t(
                            "ppl.registerActivate.catalogPolicy.deployed.metrics.costModel",
                            {
                              defaultValue: "Cost Model",
                            }
                          )}
                        </FieldLabel>

                        <StyledInput
                          value={catalogPolicyData.metricsCostModel}
                          onChange={(e) =>
                            updateCatalogPolicyData((prev) => ({
                              ...prev,
                              metricsCostModel: e.target.value,
                            }))
                          }
                          placeholder=""
                        />
                      </div>
                    </div>
                  </section>

                  <section>
                    <SectionTitle>
                      {t(
                        "ppl.registerActivate.catalogPolicy.deployed.metadata.title",
                        {
                          defaultValue: "Meta Data",
                        }
                      )}
                    </SectionTitle>

                    <div className="grid grid-cols-2 gap-6 max-md:grid-cols-1">
                      <div>
                        <FieldLabel>
                          {t(
                            "ppl.registerActivate.catalogPolicy.deployed.metadata.ownerContact",
                            {
                              defaultValue: "Owner Contact",
                            }
                          )}
                        </FieldLabel>

                        <StyledInput
                          value={catalogPolicyData.metaOwnerContact}
                          onChange={(e) =>
                            updateCatalogPolicyData((prev) => ({
                              ...prev,
                              metaOwnerContact: e.target.value,
                            }))
                          }
                          placeholder=""
                        />
                      </div>

                      <div>
                        <FieldLabel>
                          {t(
                            "ppl.registerActivate.catalogPolicy.deployed.metadata.supportChannel",
                            {
                              defaultValue: "Support Channel",
                            }
                          )}
                        </FieldLabel>

                        <StyledInput
                          value={catalogPolicyData.metaSupportChannel}
                          onChange={(e) =>
                            updateCatalogPolicyData((prev) => ({
                              ...prev,
                              metaSupportChannel: e.target.value,
                            }))
                          }
                          placeholder=""
                        />
                      </div>
                    </div>

                    <div className="mt-6">
                      <FieldLabel>
                        {t(
                          "ppl.registerActivate.catalogPolicy.deployed.metadata.tagsAndKeywords",
                          {
                            defaultValue: "Tags And Keywords",
                          }
                        )}
                      </FieldLabel>

                      <MultiValueInput
                        values={catalogPolicyData.metaTagsAndKeywords || []}
                        onChange={(updatedTags) =>
                          updateCatalogPolicyData((prev) => ({
                            ...prev,
                            metaTagsAndKeywords: updatedTags,
                          }))
                        }
                        placeholder={t(
                          "ppl.registerActivate.catalogPolicy.deployed.metadata.addTag",
                          {
                            defaultValue: "Add tag or keyword",
                          }
                        )}
                      />
                    </div>
                  </section>
                </CardContent>
              </Card>

              <div className="mt-6 flex justify-end gap-3 border-t pt-5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleBackClick}
                  className="
                    border-[#D1D5DB]
                    bg-background
                    text-[#374151]
                    hover:bg-[#2F8C83]
                    hover:text-white
                    hover:border-[#2F8C83]
                  "
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back
                </Button>

                <Button
                  type="button"
                  onClick={handleFinalContinue}
                  className="
                    bg-[#2F8C83]
                    text-white
                    hover:bg-[#26766F]
                  "
                >
                  Next
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default CatalogPolicyData;