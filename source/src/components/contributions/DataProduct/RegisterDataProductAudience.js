import { Label } from "@/components/ui/label";
import { Users, Globe2 } from "lucide-react";
import { useTranslation } from 'react-i18next';
import {
  useState,
  forwardRef,
  useImperativeHandle,
  useEffect,
  useRef,
} from "react";
import { useToast } from "@/hooks/use-toast";
import { DATA_PRODUCT_AUDIENCE_INFO } from "./RegisterDataProductHelpers";

const RegisterDataProductAudience = forwardRef(
  ({ initialData = null, onDataChange }, ref) => {
    const { toast } = useToast();
    const { t: tr } = useTranslation();

    const normalizeAudienceValue = (value) => {
      const normalized = String(value ?? "").trim().toLowerCase();

      if (normalized === "internal") return "Internal";

      if (normalized === "consumer-facing" || normalized === "external") {
        return "Consumer-Facing";
      }

      return "";
    };

    // ✅ NEW: always convert consumers into array
    const normalizeAudienceValues = (value) => {
      if (Array.isArray(value)) {
        return value.map(normalizeAudienceValue).filter(Boolean);
      }

      const normalized = normalizeAudienceValue(value);
      return normalized ? [normalized] : [];
    };

    const [audienceInfo, setAudienceInfo] = useState(() => ({
      ...structuredClone(DATA_PRODUCT_AUDIENCE_INFO),
      consumers: normalizeAudienceValues(DATA_PRODUCT_AUDIENCE_INFO?.consumers),
    }));

    const [audienceErrors, setAudienceErrors] = useState({});

    const onDataChangeRef = useRef(onDataChange);

    useEffect(() => {
      onDataChangeRef.current = onDataChange;
    });

    const isFromParentSyncRef = useRef(false);
    const didMountRef = useRef(false);

    // Sync manifest data into fields when a manifest is loaded
    useEffect(() => {
      if (!initialData || typeof initialData !== "object") return;

      const audience = initialData.audience || initialData;

      isFromParentSyncRef.current = true;

      setAudienceInfo({
        consumers: normalizeAudienceValues(audience?.consumers),
        usecases: Array.isArray(audience?.usecases)
          ? audience.usecases
          : DATA_PRODUCT_AUDIENCE_INFO.usecases,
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

      if (typeof onDataChangeRef.current === "function") {
        onDataChangeRef.current(audienceInfo);
      }
    }, [audienceInfo]);

    const validateAudienceTab = () => {
      const errors = {};

      if (!Array.isArray(audienceInfo?.consumers) || audienceInfo.consumers.length === 0) {
        errors.consumers = tr('ppl.registerActivate.dataproduct.audience.errConsumersRequired', { defaultValue: 'Target Audience must be selected.' });
      }

      setAudienceErrors(errors);

      if (Object.keys(errors).length > 0) {
        toast({
          title: tr('ppl.registerActivate.dataproduct.audience.errToastTitle', { defaultValue: 'Audience Info has validation errors' }),
          description: tr('ppl.registerActivate.dataproduct.audience.errReviewMessage', { defaultValue: 'Please review field-level messages and try again.' }),
          variant: "destructive",
        });

        return false;
      }

      return true;
    };

    useImperativeHandle(ref, () => ({
      validateAudienceTab,
      getAudienceInfo: () => audienceInfo,
    }));

    // ✅ UPDATED: multi-select toggle logic
    const handleAudienceChange = (value) => {
      const normalizedValue = normalizeAudienceValue(value);

      if (!normalizedValue) return;

      setAudienceInfo((prev) => {
        const currentConsumers = Array.isArray(prev.consumers)
          ? prev.consumers
          : normalizeAudienceValues(prev.consumers);

        const alreadySelected = currentConsumers.includes(normalizedValue);

        return {
          ...prev,
          consumers: alreadySelected
            ? currentConsumers.filter((item) => item !== normalizedValue)
            : [...currentConsumers, normalizedValue],
        };
      });

      setAudienceErrors((prev) => ({
        ...prev,
        consumers: "",
      }));
    };

    // ✅ UPDATED: selectedConsumer is now array
    const selectedConsumers = Array.isArray(audienceInfo.consumers)
      ? audienceInfo.consumers
      : normalizeAudienceValues(audienceInfo.consumers);

    return (
      <div className="space-y-6">
        {/* Target Audience */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>{tr('ppl.registerActivate.dataproduct.audience.targetAudience', { defaultValue: 'Target Audience' })} *</Label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {/* Internal Card */}
            <button
              type="button"
              onClick={() => handleAudienceChange("Internal")}
              className={`rounded-xl border p-4 text-left transition-all hover:border-primary hover:bg-primary/5 ${
                selectedConsumers.includes("Internal")
                  ? "border-primary bg-primary/10 shadow-sm"
                  : "border-border bg-card"
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`rounded-lg p-2 ${
                    selectedConsumers.includes("Internal")
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  <Users className="h-5 w-5" />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-semibold text-foreground">
                      {tr('ppl.registerActivate.dataproduct.audience.internal', { defaultValue: 'Internal' })}
                    </h4>
                  </div>

                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {tr('ppl.registerActivate.dataproduct.audience.internalDesc', { defaultValue: 'For employees, internal teams, and enterprise workflows' })}
                  </p>
                </div>
              </div>
            </button>

            {/* Consumer-Facing Card */}
            <button
              type="button"
              onClick={() => handleAudienceChange("Consumer-Facing")}
              className={`rounded-xl border p-4 text-left transition-all hover:border-primary hover:bg-primary/5 ${
                selectedConsumers.includes("Consumer-Facing")
                  ? "border-primary bg-primary/10 shadow-sm"
                  : "border-border bg-card"
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`rounded-lg p-2 ${
                    selectedConsumers.includes("Consumer-Facing")
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  <Globe2 className="h-5 w-5" />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-semibold text-foreground">
                      {tr('ppl.registerActivate.dataproduct.audience.consumerFacing', { defaultValue: 'Consumer-Facing' })}
                    </h4>
                  </div>

                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {tr('ppl.registerActivate.dataproduct.audience.consumerFacingDesc', { defaultValue: 'For external users, partners, and public-facing experiences' })}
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
        </div>
      </div>
    );
  }
);

export default RegisterDataProductAudience;
