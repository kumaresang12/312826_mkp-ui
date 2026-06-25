import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Trash2,
  Plus,
  Users,
  Globe2,
  FileText,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useState, forwardRef, useImperativeHandle, useEffect,useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { DATA_PRODUCT_AUDIENCE_INFO } from "./RegisterDataProductHelpers";

const RegisterDataProductAudience = forwardRef(({ initialData = null, onDataChange }, ref) => {
  const { toast } = useToast();

  const [audienceInfo, setAudienceInfo] = useState(() =>
    structuredClone(DATA_PRODUCT_AUDIENCE_INFO)
  );

  const [audienceErrors, setAudienceErrors] = useState({});
  const [tabErrorMessage, setTabErrorMessage] = useState("");

  const onDataChangeRef = useRef(onDataChange);
  useEffect(() => { onDataChangeRef.current = onDataChange; });
  const isFromParentSyncRef = useRef(false);
  const didMountRef = useRef(false);

  // Sync manifest data into fields when a manifest is loaded
  useEffect(() => {
    if (!initialData || typeof initialData !== 'object') return;

    const audience = initialData.audience || initialData;

    isFromParentSyncRef.current = true;
    setAudienceInfo({
      consumers: String(audience?.consumers ?? ''),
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
      onDataChangeRef.current(audienceInfo);
    }
  }, [audienceInfo]);

  const validateAudienceTab = () => {
    const errors = {};

    if (!String(audienceInfo?.consumers ?? "").trim()) {
      errors.consumers = "Target Audience is required.";
    }

    setAudienceErrors(errors);

    if (Object.keys(errors).length > 0) {
      setTabErrorMessage("Please fix the highlighted errors in Audience Info.");

      toast({
        title: "Audience Info has validation errors",
        description: "Please review field-level messages and try again.",
        variant: "destructive",
      });

      return false;
    }

    setTabErrorMessage("");
    return true;
  };

  useImperativeHandle(ref, () => ({
    validateAudienceTab,
    getAudienceInfo: () => audienceInfo,
  }));

  const handleAudienceChange = (value) => {
    setAudienceInfo((prev) => ({
      ...prev,
      consumers: prev.consumers === value ? "" : value,
    }));

    setAudienceErrors((prev) => ({
      ...prev,
      consumers: "",
    }));

    setTabErrorMessage("");
  };

  const updateUseCase = (index, field, value) => {
    setAudienceInfo((prev) => {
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
    setAudienceInfo((prev) => ({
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
    setAudienceInfo((prev) => {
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-primary/10 p-2 text-primary">
            <Users className="h-5 w-5" />
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-foreground">
                Audience Information
              </h3>
              <Badge variant="secondary" className="text-xs">
                Required
              </Badge>
            </div>

            <p className="text-sm text-muted-foreground">
              Define who will consume this data product and document the key
              business use cases.
            </p>
          </div>
        </div>
      </div>

      {/* Target Audience */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Target Audience *</Label>

          {audienceInfo.consumers && (
            <Badge variant="outline">{audienceInfo.consumers}</Badge>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {/* Internal Card */}
          <button
            type="button"
            onClick={() => handleAudienceChange("Internal")}
            className={`rounded-xl border p-4 text-left transition-all hover:border-primary hover:bg-primary/5 ${
              audienceInfo.consumers === "Internal"
                ? "border-primary bg-primary/10 shadow-sm"
                : "border-border bg-card"
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`rounded-lg p-2 ${
                  audienceInfo.consumers === "Internal"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                <Users className="h-5 w-5" />
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-semibold text-foreground">
                    Internal
                  </h4>

                  {audienceInfo.consumers === "Internal" && (
                    <Badge className="text-xs">Selected</Badge>
                  )}
                </div>

                <p className="text-xs leading-relaxed text-muted-foreground">
                  For teams, departments, internal apps, leadership dashboards,
                  and enterprise users within the organization.
                </p>
              </div>
            </div>
          </button>

          {/* External Card */}
          <button
            type="button"
            onClick={() => handleAudienceChange("External")}
            className={`rounded-xl border p-4 text-left transition-all hover:border-primary hover:bg-primary/5 ${
              audienceInfo.consumers === "External"
                ? "border-primary bg-primary/10 shadow-sm"
                : "border-border bg-card"
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`rounded-lg p-2 ${
                  audienceInfo.consumers === "External"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                <Globe2 className="h-5 w-5" />
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-semibold text-foreground">
                    Consumer
                  </h4>

                  {audienceInfo.consumers === "External" && (
                    <Badge className="text-xs">Selected</Badge>
                  )}
                </div>

                <p className="text-xs leading-relaxed text-muted-foreground">
                  For customers, partners, vendor platforms, third-party
                  integrations, or external reporting consumers.
                </p>
              </div>
            </div>
          </button>
        </div>

        {audienceErrors.consumers && (
          <p className="text-xs text-destructive">
            {audienceErrors.consumers}
          </p>
        )}

        {tabErrorMessage && (
          <p className="text-sm text-destructive">{tabErrorMessage}</p>
        )}
      </div>

      {/* Use Cases */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              <Label>Business Use Cases</Label>
              <Badge variant="secondary" className="text-xs">
                {audienceInfo.usecases.length}
              </Badge>
            </div>

            <p className="text-xs text-muted-foreground">
              Capture the real business scenarios where this data product will
              be used.
            </p>
          </div>

          <Button type="button" variant="outline" size="sm" onClick={addUseCase}>
            <Plus className="mr-2 h-4 w-4" />
            Add Use Case
          </Button>
        </div>

        <div className="space-y-4">
          {audienceInfo.usecases.map((usecase, index) => (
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
                        Use Case {index + 1}
                      </h4>
                      <Badge variant="outline" className="text-xs">
                        Scenario
                      </Badge>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      Add a clear title and describe the business value.
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeUseCase(index)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              <div className="grid gap-4">
                {/* Title */}
                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input
                    placeholder="e.g., Customer churn analysis"
                    value={usecase.title}
                    onChange={(e) =>
                      updateUseCase(index, "title", e.target.value)
                    }
                  />
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea
                    rows={4}
                    placeholder="Explain how this data product will be used, who benefits from it, and what business decision it supports..."
                    value={usecase.description}
                    onChange={(e) =>
                      updateUseCase(index, "description", e.target.value)
                    }
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});

export default RegisterDataProductAudience;