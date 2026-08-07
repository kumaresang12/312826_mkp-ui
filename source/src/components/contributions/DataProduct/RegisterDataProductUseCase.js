import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from 'react-i18next';
import {
  Trash2,
  Plus,
  FileText,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useState, forwardRef, useImperativeHandle, useEffect,useRef } from "react";
import { DATA_PRODUCT_AUDIENCE_INFO } from "./RegisterDataProductHelpers";

const RegisterDataProductUseCase = forwardRef(({ initialData = null, onDataChange }, ref) => {
  const { t: tr } = useTranslation();
  const [useCaseInfo, setUseCaseInfo] = useState(() => ({
    consumers: "",
    usecases: structuredClone(DATA_PRODUCT_AUDIENCE_INFO.usecases),
  }));

  const onDataChangeRef = useRef(onDataChange);
  useEffect(() => { onDataChangeRef.current = onDataChange; });
  const isFromParentSyncRef = useRef(false);
  const didMountRef = useRef(false);

  // Sync manifest data into fields when a manifest is loaded
  useEffect(() => {
    if (!initialData || typeof initialData !== 'object') return;

    const audience = initialData.audience || initialData;

    isFromParentSyncRef.current = true;
    setUseCaseInfo({
      consumers: "",
      usecases: Array.isArray(audience?.usecases) ? audience.usecases : DATA_PRODUCT_AUDIENCE_INFO.usecases,
    });
  }, [initialData]);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    if (isFromParentSyncRef.current) {
      isFromParentSyncRef.current = false;
      return;
    }
    if (typeof onDataChangeRef.current === 'function') {
      onDataChangeRef.current(useCaseInfo);
    }
  }, [useCaseInfo]);

   const validateAudienceTab = () => {
  const errors = {};

  const firstUseCase = useCaseInfo.usecases[0];

  if (!firstUseCase?.title?.trim()) {
    errors.title = tr('ppl.registerActivate.dataproduct.usecase.errTitleRequired', { defaultValue: 'Title is required.' });
  }

  if (!firstUseCase?.description?.trim()) {
    errors.description = tr('ppl.registerActivate.dataproduct.usecase.errDescriptionRequired', { defaultValue: 'Description is required.' });
  }

  setUseCaseErrors(errors);

  return Object.keys(errors).length === 0;
};

  useImperativeHandle(ref, () => ({
    validateAudienceTab,
    getAudienceInfo: () => useCaseInfo,
  }));

  const updateUseCase = (index, field, value) => {
    setUseCaseInfo((prev) => {
      const updatedUsecases = [...prev.usecases];

      updatedUsecases[index] = {
        ...updatedUsecases[index],
        [field]: value,
      };

      return {
        ...prev,
        usecases: updatedUsecases,
      };
    });
  };

  const addUseCase = () => {
    setUseCaseInfo((prev) => ({
      ...prev,
      usecases: [
        ...prev.usecases,
        {
          title: "",
          description: "",
        },
      ],
    }));
  };

  const removeUseCase = (index) => {
    setUseCaseInfo((prev) => {
      const updatedUsecases = prev.usecases.filter((_, i) => i !== index);

      return {
        ...prev,
        usecases:
          updatedUsecases.length > 0
            ? updatedUsecases
            : [
                {
                  title: "",
                  description: "",
                },
              ],
      };
    });
  };
  const [useCaseErrors, setUseCaseErrors] = useState({});

  return (
    <div className="space-y-6">
      {/* Use Cases */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              <Label>{tr('ppl.registerActivate.dataproduct.usecase.businessUseCases', { defaultValue: 'Business Use Cases' })}</Label>
              <Badge variant="secondary" className="text-xs">
                {useCaseInfo.usecases.length}
              </Badge>
            </div>

            <p className="text-xs text-muted-foreground">
              {tr('ppl.registerActivate.dataproduct.usecase.captureSubtitle', { defaultValue: 'Capture the real business scenarios where this data product will be used.' })}
            </p>
          </div>

          <Button type="button" variant="outline" size="sm" onClick={addUseCase}>
            <Plus className="mr-2 h-4 w-4" />
            {tr('ppl.registerActivate.dataproduct.usecase.addUseCase', { defaultValue: 'Add Use Case' })}
          </Button>
        </div>

        <div className="space-y-4">
          {useCaseInfo.usecases.map((usecase, index) => (
            <div
              key={index}
              className="rounded-xl border border-border bg-card p-5 shadow-sm transition-all hover:shadow-md"
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-primary/10 p-2 text-primary">
                    <Sparkles className="h-4 w-4" />
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-semibold text-foreground">
                        {tr('ppl.registerActivate.dataproduct.usecase.useCaseLabel', { defaultValue: 'Use Case' })} {index + 1}
                      </h4>
                      <Badge variant="outline" className="text-xs">
                        {tr('ppl.registerActivate.dataproduct.usecase.scenarioLabel', { defaultValue: 'Scenario' })}
                      </Badge>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      {tr('ppl.registerActivate.dataproduct.usecase.addClearTitle', { defaultValue: 'Add a clear title and describe the business value.' })}
                    </p>
                  </div>
                </div>

                {index>0 && useCaseInfo.usecases.length > 1 && (
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeUseCase(index)}
                    className="text-muted-foreground hover:text-destructive"
                >
                    <Trash2 className="h-4 w-4" />
                </Button>
                )}
              </div>

              <div className="grid gap-4">
                {/* Title */}
                <div className="space-y-2">
                  <Label>{tr('ppl.registerActivate.dataproduct.usecase.title', { defaultValue: 'Title' })}</Label>
                <Input
                placeholder={tr('ppl.registerActivate.dataproduct.usecase.titlePh', { defaultValue: 'e.g., Customer churn analysis' })}
                value={usecase.title}
                onChange={(e) => {
                    updateUseCase(index, "title", e.target.value);

                    if (index === 0) {
                    setUseCaseErrors((prev) => ({
                        ...prev,
                        title: undefined,
                    }));
                    }
                }}
                />
                {index === 0 &&
                useCaseErrors.title && (
                    <p className="text-xs text-destructive">
                    {useCaseErrors.title}
                    </p>
                )}

                </div>

                {/* Description */}
                {/* Description */}
            <div className="space-y-2">
            <Label>{tr('ppl.registerActivate.dataproduct.usecase.description', { defaultValue: 'Description' })}</Label>

            <Textarea
                rows={4}
                placeholder={tr('ppl.registerActivate.dataproduct.usecase.descriptionPh', { defaultValue: 'Explain how this data product will be used, who benefits from it, and what business decision it supports...' })}
                value={usecase.description}
                onChange={(e) => {
                updateUseCase(index, "description", e.target.value);

                if (index === 0) {
                    setUseCaseErrors((prev) => ({
                    ...prev,
                    description: undefined,
                    }));
                }
                }}
            />

            {index === 0 && useCaseErrors.description && (
                <p className="text-xs text-destructive">
                {useCaseErrors.description}
                </p>
            )}
            </div>
                        </div>
                        </div>
                    ))}
                    {useCaseErrors.usecases && (
                    <p className="text-xs text-destructive">
                        {useCaseErrors.usecases}
                    </p>
                    )}
                    </div>
                </div>
                </div>
            );
            });

export default RegisterDataProductUseCase;