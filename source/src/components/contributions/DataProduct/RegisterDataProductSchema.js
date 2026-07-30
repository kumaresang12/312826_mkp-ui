import {DATA_PRODUCT_SCHEMA_INFO} from "./RegisterDataProductHelpers";
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Trash2,Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useState, forwardRef, useImperativeHandle, useEffect ,useRef} from 'react';
import { useToast } from '@/hooks/use-toast';
import { ChevronDown } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
function CollapsibleSection({ title, children }) {
  const [open] = useState(true);
  return (
    <div className="rounded-lg border border-border p-4">
      <button
        type="button"
        className="flex w-full items-center justify-between"
        onClick={() => setOpen((o) => !o)}
      >
        <h4 className="text-sm font-semibold text-foreground">{title}</h4>
      
      </button>
      {open && <div className="mt-4 space-y-4">{children}</div>}
    </div>
  );
}
export default function RegisterDataProductSchema({ initialData = null, onDataChange }) {
  const { toast } = useToast();
  const { t: tr } = useTranslation();
  const [schemaInfo, setSchemaInfo] = useState(DATA_PRODUCT_SCHEMA_INFO);
  const [schemaErrors, setSchemaErrors] = useState({});

  const onDataChangeRef = useRef(onDataChange);
  useEffect(() => { onDataChangeRef.current = onDataChange; });
  const isFromParentSyncRef = useRef(false);
  const didMountRef = useRef(false);

  // Sync manifest data into fields when a manifest is loaded
  useEffect(() => {
    if (!initialData || typeof initialData !== 'object') return;

    const schema = initialData.schema || initialData;

    isFromParentSyncRef.current = true;
    setSchemaInfo({
      dataElements: Array.isArray(schema?.dataElements) ? schema.dataElements : DATA_PRODUCT_SCHEMA_INFO.dataElements,
      dataQualityRules: Array.isArray(schema?.dataQualityRules) ? schema.dataQualityRules : DATA_PRODUCT_SCHEMA_INFO.dataQualityRules,
      lineage: Array.isArray(schema?.lineage) ? schema.lineage : DATA_PRODUCT_SCHEMA_INFO.lineage,
      metrics: Array.isArray(schema?.metrics) ? schema.metrics : DATA_PRODUCT_SCHEMA_INFO.metrics,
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
      onDataChangeRef.current(schemaInfo);
    }
  }, [schemaInfo]);

  const BooleanSelect = ({ value, onChange }) => (
    <Select
      value={String(Boolean(value))}
      onValueChange={(selected) => onChange(selected === "true")}
    >
      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
      <SelectContent>
        <SelectItem value="true">{tr('common.true', { defaultValue: 'True' })}</SelectItem>
        <SelectItem value="false">{tr('common.false', { defaultValue: 'False' })}</SelectItem>
      </SelectContent>
    </Select>
  );
 
 const addDataQualityRule = () => {
    setSchemaInfo((prev) => ({
      ...prev,
      dataQualityRules: [
        ...prev.dataQualityRules,
        {
          elementName: "",
          description: "",
          attributeType: "",
          pii: false,
          sourceSystem: "",
          dimension: "",
          rule: "",
        },
      ],
    }));
  };

  const removeDataQualityRule = (index) => {
    setSchemaInfo((prev) => {
      const updatedRules = prev.dataQualityRules.filter(
        (_, i) => i !== index
      );

      return {
        ...prev,
        dataQualityRules:
          updatedRules.length > 0
            ? updatedRules
            : [
                {
                  elementName: "",
                  description: "",
                  attributeType: "",
                  pii: false,
                  sourceSystem: "",
                  dimension: "",
                  rule: "",
                },
              ],
      };
    });
  };

  const updateDataQualityRule = (index, field, value) => {
    setSchemaInfo((prev) => {
      const updatedRules = [...prev.dataQualityRules];

      updatedRules[index] = {
        ...updatedRules[index],
        [field]: value,
      };

      return {
        ...prev,
        dataQualityRules: updatedRules,
      };
    });
  };
        const sanitizeAlphaNumeric = (value) =>
        String(value ?? "").replace(/[^A-Za-z0-9\s]/g, "");

        const sanitizeAlphaNumericWithSpecialCharacters = (value) =>
        String(value ?? "").replace(/[^A-Za-z0-9\s.,;:'"!?@#$%^&*()_+\-=[\]{}|\\/<>~]/g, "");

        const sanitizeNumbersOnly = (value) =>
        String(value ?? "").replace(/[^0-9]/g, "");
        const [inputMessages, setInputMessages] = useState({
        businessTerm: "",
        defaultValue: "",
        validValues: "",
        dataElementDescription: "",
        metricsName: "",
        metricsCategory: "",
        metricsDescription: "",
        metricsGranularity: "",
        metricsDerivedFrom: "",
        metricsComputationLogic: "",
        });
  return (
    <div className="space-y-6">   
     
            <CollapsibleSection title={tr('ppl.registerActivate.dataproduct.schema.dataElements', { defaultValue: 'Data Elements' })}>
              <div className="grid gap-4 sm:grid-cols-2">      
             
                <div className="space-y-2">
                  <Label>{tr('ppl.registerActivate.dataproduct.schema.businessTerm', { defaultValue: 'Business Term' })} </Label>
                  <Input
                    placeholder={tr('ppl.registerActivate.dataproduct.schema.businessTermPh', { defaultValue: 'e.g., Customer ID' })}
                    value={schemaInfo.dataElements[0]?.businessTerm ?? ''}
                    onChange={(e) => {
                 const raw = e.target.value;
                   const sanitized = sanitizeAlphaNumericWithSpecialCharacters(raw);
                      setSchemaInfo((prev) => {
                        const updated = [...prev.dataElements];
                        updated[0] = {
                          ...updated[0],
                          businessTerm: sanitizeAlphaNumericWithSpecialCharacters(e.target.value),
                        };
                        return { ...prev, dataElements: updated };
                                });
                            setInputMessages((prev) => ({
                            ...prev,
                            businessTerm: raw !== sanitized ? "Unsupported characters are not allowed." : "",
                        }));


                      setSchemaErrors((prev) => ({
                        ...prev,
                        "dataElements.0.businessTerm": '',
                      }));
                    }}
                  />
                 {inputMessages.businessTerm && (
                    <p className="text-xs text-destructive">{inputMessages.businessTerm}</p>
                    )}
                  {schemaErrors["dataElements.0.businessTerm"] && (
                    <p className="text-xs text-destructive">
                      {schemaErrors["dataElements.0.businessTerm"]}
                    </p>
                  )}
                </div>

                {/* Critical Data Element */}
                <div className="space-y-2">
                  <Label>{tr('ppl.registerActivate.dataproduct.schema.criticalDataElement', { defaultValue: 'Critical Data Element' })} </Label>

                  <BooleanSelect
                    value={schemaInfo.dataElements[0]?.criticalDataElement}
                    onChange={(value) => {
                      setSchemaInfo((prev) => {
                        const updated = [...prev.dataElements];
                        updated[0] = {
                          ...updated[0],
                          criticalDataElement: value, 
                        };
                        return { ...prev, dataElements: updated };
                      });

                      setSchemaErrors((prev) => ({
                        ...prev,
                        "dataElements.0.criticalDataElement": '',
                      }));
                    }}
                  />

                  {schemaErrors["dataElements.0.criticalDataElement"] && (
                    <p className="text-xs text-destructive">
                      {schemaErrors["dataElements.0.criticalDataElement"]}
                    </p>
                  )}
                </div>
              </div>

              {/* Row 2 */}
              <div className="grid gap-4 sm:grid-cols-2">

                {/* System of Record */}
                <div className="space-y-2">
                  <Label>{tr('ppl.registerActivate.dataproduct.schema.systemOfRecord', { defaultValue: 'System Of Record' })} </Label>
                  <Input
                    placeholder={tr('ppl.registerActivate.dataproduct.schema.systemOfRecordPh', { defaultValue: 'e.g., SAP, Salesforce' })}
                    value={schemaInfo.dataElements[0]?.systemOfRecord ?? ''}
                    onChange={(e) => {
                      setSchemaInfo((prev) => {
                        const updated = [...prev.dataElements];
                        updated[0] = {
                          ...updated[0],
                          systemOfRecord: e.target.value,
                        };
                        return { ...prev, dataElements: updated };
                      });

                      setSchemaErrors((prev) => ({
                        ...prev,
                        "dataElements.0.systemOfRecord": '',
                      }));
                    }}
                  />
                  {schemaErrors["dataElements.0.systemOfRecord"] && (
                    <p className="text-xs text-destructive">
                      {schemaErrors["dataElements.0.systemOfRecord"]}
                    </p>
                  )}
                </div>

                {/* Derived */}
                <div className="space-y-2">
                  <Label>{tr('ppl.registerActivate.dataproduct.schema.derived', { defaultValue: 'Derived' })} </Label>

                  <BooleanSelect
                    value={schemaInfo.dataElements[0]?.derived}
                    onChange={(value) => {
                      setSchemaInfo((prev) => {
                        const updated = [...prev.dataElements];
                        updated[0] = {
                          ...updated[0],
                          derived: value,
                          systemOfRecord: value ? "" : updated[0].systemOfRecord, // reset if true
                        };
                        return { ...prev, dataElements: updated };
                      });

                      setSchemaErrors((prev) => ({
                        ...prev,
                        "dataElements.0.derived": '',
                      }));
                    }}
                  />

                  {schemaErrors["dataElements.0.derived"] && (
                    <p className="text-xs text-destructive">
                      {schemaErrors["dataElements.0.derived"]}
                    </p>
                  )}
                </div>
              </div>

              {/* Row 3 */}
              <div className="grid gap-4 sm:grid-cols-2">

                {/* Default Value */}
                <div className="space-y-2">
                  <Label>{tr('ppl.registerActivate.dataproduct.schema.defaultValue', { defaultValue: 'Default Value' })}</Label>
                  <Input
                    placeholder={tr('ppl.registerActivate.dataproduct.schema.defaultValuePh', { defaultValue: 'e.g., N/A' })}
                    value={schemaInfo.dataElements[0]?.defaultValue ?? ''}
                    onChange={(e) => {
                       const raw = e.target.value;
                       const sanitized = sanitizeAlphaNumeric(raw);
                      setSchemaInfo((prev) => {
                        const updated = [...prev.dataElements];
                        updated[0] = {
                          ...updated[0],
                          defaultValue: sanitizeAlphaNumeric(e.target.value),
                        };
                        return { ...prev, dataElements: updated };
                      });
                     setInputMessages((prev) => ({
                     ...prev,
                    defaultValue: raw !== sanitized ? "Only alphanumeric characters are allowed." : "",
                    }));
                    }}
                  />
                {inputMessages.defaultValue && (
                <p className="text-xs text-destructive">{inputMessages.defaultValue}</p>
                )}
                </div>

                {/* Valid Values */}
                <div className="space-y-2">
                  <Label>{tr('ppl.registerActivate.dataproduct.schema.validValues', { defaultValue: 'Valid Values' })}</Label>
                  <Input
                    placeholder={tr('ppl.registerActivate.dataproduct.schema.validValuesPh', { defaultValue: 'e.g., Active, Inactive' })}
                    value={schemaInfo.dataElements[0]?.validValues ?? ''}
                    onChange={(e) => {
                    const raw = e.target.value;
                    const sanitized = sanitizeNumbersOnly(raw);
                      setSchemaInfo((prev) => {
                        const updated = [...prev.dataElements];
                        updated[0] = {
                          ...updated[0],
                          validValues:sanitizeNumbersOnly(e.target.value),
                        };
                        return { ...prev, dataElements: updated };
                      });
                       setInputMessages((prev) => ({
                        ...prev,
                        validValues: raw !== sanitized ? "Only numbers are allowed." : "",
                    }));
                    }}
                  />
                  {inputMessages.validValues && (
                <p className="text-xs text-destructive">{inputMessages.validValues}</p>
                )}
                </div>
              </div>

              {/* Row 4 → FULL WIDTH */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label>{tr('ppl.registerActivate.dataproduct.schema.description', { defaultValue: 'Description' })} </Label>

                  <Textarea
                    placeholder={tr('ppl.registerActivate.dataproduct.schema.descriptionPh', { defaultValue: 'Describe this data element...' })}
                    rows={3}
                    value={schemaInfo.dataElements[0]?.description ?? ''}
                    onChange={(e) => {
                          const raw = e.target.value;
                       const sanitized = sanitizeAlphaNumericWithSpecialCharacters(raw);
                      setSchemaInfo((prev) => {
                        const updated = [...prev.dataElements];
                        updated[0] = {
                          ...updated[0],
                          description: sanitizeAlphaNumericWithSpecialCharacters(e.target.value),
                        };
                        return { ...prev, dataElements: updated };
                      });
                      setInputMessages((prev) => ({
                        ...prev,
                        dataElementDescription: raw !== sanitized ? "Unsupported characters are not allowed." : "",
                    }));
                      setSchemaErrors((prev) => ({
                        ...prev,
                        "dataElements.0.description": '',
                      }));
                    }}
                  />
                  {inputMessages.dataElementDescription && (
                <p className="text-xs text-destructive">{inputMessages.dataElementDescription}</p>
                )}

                  {schemaErrors["dataElements.0.description"] && (
                    <p className="text-xs text-destructive">
                      {schemaErrors["dataElements.0.description"]}
                    </p>
                  )}
                </div>
              </div>

            </CollapsibleSection>

      {/* DATA QUALITY RULES */}

    <CollapsibleSection>
  <div className="mb-4 flex items-center justify-between">
    <h4 className="text-sm font-semibold text-foreground">
      {tr('ppl.registerActivate.dataproduct.schema.dataQualityRules', { defaultValue: 'Data Quality Rules' })}
    </h4>

    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={addDataQualityRule}
    >
      <Plus className="mr-2 h-4 w-4" />
      {tr('ppl.registerActivate.dataproduct.schema.addRule', { defaultValue: 'Add Rule' })}
    </Button>
  </div>

  {(schemaInfo.dataQualityRules || []).map((ruleItem, index) => (
    <div
      key={index}
      className="mb-6 rounded-lg border border-border bg-card p-4"
    >
      <div className="mb-4 flex items-center justify-between">
        <h5 className="text-sm font-semibold text-foreground">
          {tr('ppl.registerActivate.dataproduct.schema.ruleLabel', { defaultValue: 'Rule' })} {index + 1}
        </h5>

        {index > 0 && (<Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => removeDataQualityRule(index)}
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" />
        </Button>)}
      </div>

      {/* Row 1 */}
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Element Name */}
        <div className="space-y-2">
          <Label>{tr('ppl.registerActivate.dataproduct.schema.elementName', { defaultValue: 'Element Name' })} </Label>

          <Input
            placeholder={tr('ppl.registerActivate.dataproduct.schema.elementNamePh', { defaultValue: 'e.g., Customer Age' })}
            value={ruleItem?.elementName ?? ""}
            onChange={(e) => {
              updateDataQualityRule(index, "elementName", e.target.value);

              setSchemaErrors((prev) => ({
                ...prev,
                [`dataQualityRules.${index}.elementName`]: "",
              }));
            }}
          />

          {schemaErrors[`dataQualityRules.${index}.elementName`] && (
            <p className="text-xs text-destructive">
              {schemaErrors[`dataQualityRules.${index}.elementName`]}
            </p>
          )}
        </div>

        {/* Description */}
        <div className="space-y-2">
          <Label>{tr('ppl.registerActivate.dataproduct.schema.ruleDescription', { defaultValue: 'Description' })} </Label>

          <Input
            placeholder={tr('ppl.registerActivate.dataproduct.schema.ruleDescriptionPh', { defaultValue: 'Describe the quality rule...' })}
            value={ruleItem?.description ?? ""}
            onChange={(e) => {
              updateDataQualityRule(index, "description", e.target.value);

              setSchemaErrors((prev) => ({
                ...prev,
                [`dataQualityRules.${index}.description`]: "",
              }));
            }}
          />

          {schemaErrors[`dataQualityRules.${index}.description`] && (
            <p className="text-xs text-destructive">
              {schemaErrors[`dataQualityRules.${index}.description`]}
            </p>
          )}
        </div>
      </div>

      {/* Row 2 */}
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Attribute Type */}
        <div className="space-y-2">
          <Label>{tr('ppl.registerActivate.dataproduct.schema.attributeType', { defaultValue: 'Attribute Type' })} </Label>

          <Input
            placeholder={tr('ppl.registerActivate.dataproduct.schema.attributeTypePh', { defaultValue: 'e.g., String, Integer' })}
            value={ruleItem?.attributeType ?? ""}
            onChange={(e) => {
              updateDataQualityRule(index, "attributeType", e.target.value);

              setSchemaErrors((prev) => ({
                ...prev,
                [`dataQualityRules.${index}.attributeType`]: "",
              }));
            }}
          />

          {schemaErrors[`dataQualityRules.${index}.attributeType`] && (
            <p className="text-xs text-destructive">
              {schemaErrors[`dataQualityRules.${index}.attributeType`]}
            </p>
          )}
        </div>

        {/* PII */}
        <div className="space-y-2">
          <Label>{tr('ppl.registerActivate.dataproduct.schema.pii', { defaultValue: 'PII' })} </Label>

          <BooleanSelect
            value={ruleItem?.pii}
            onChange={(value) => {
              updateDataQualityRule(index, "pii", value);

              setSchemaErrors((prev) => ({
                ...prev,
                [`dataQualityRules.${index}.pii`]: "",
              }));
            }}
          />

          {schemaErrors[`dataQualityRules.${index}.pii`] && (
            <p className="text-xs text-destructive">
              {schemaErrors[`dataQualityRules.${index}.pii`]}
            </p>
          )}
        </div>
      </div>

      {/* Row 3 */}
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Source System */}
        <div className="space-y-2">
          <Label>{tr('ppl.registerActivate.dataproduct.schema.sourceSystem', { defaultValue: 'Source System' })} </Label>

          <Input
            placeholder={tr('ppl.registerActivate.dataproduct.schema.sourceSystemPh', { defaultValue: 'e.g., SAP, Oracle' })}
            value={ruleItem?.sourceSystem ?? ""}
            onChange={(e) => {
              updateDataQualityRule(index, "sourceSystem", e.target.value);

              setSchemaErrors((prev) => ({
                ...prev,
                [`dataQualityRules.${index}.sourceSystem`]: "",
              }));
            }}
          />

          {schemaErrors[`dataQualityRules.${index}.sourceSystem`] && (
            <p className="text-xs text-destructive">
              {schemaErrors[`dataQualityRules.${index}.sourceSystem`]}
            </p>
          )}
        </div>

        {/* Dimension */}
        <div className="space-y-2">
          <Label>{tr('ppl.registerActivate.dataproduct.schema.dimension', { defaultValue: 'Dimension' })} </Label>

          <Input
            placeholder={tr('ppl.registerActivate.dataproduct.schema.dimensionPh', { defaultValue: 'e.g., Completeness, Accuracy, Timeliness, Uniqueness, Validity, Consistency' })}
            value={ruleItem?.dimension ?? ""}
            onChange={(e) => {
              updateDataQualityRule(index, "dimension", e.target.value);

              setSchemaErrors((prev) => ({
                ...prev,
                [`dataQualityRules.${index}.dimension`]: "",
              }));
            }}
          />

          {schemaErrors[`dataQualityRules.${index}.dimension`] && (
            <p className="text-xs text-destructive">
              {schemaErrors[`dataQualityRules.${index}.dimension`]}
            </p>
          )}
        </div>
      </div>

      {/* Row 4 */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label>{tr('ppl.registerActivate.dataproduct.schema.rule', { defaultValue: 'Rule' })} </Label>

          <Textarea
            placeholder={tr('ppl.registerActivate.dataproduct.schema.rulePh', { defaultValue: 'Define the quality rule...' })}
            rows={3}
            value={ruleItem?.rule ?? ""}
            onChange={(e) => {
              updateDataQualityRule(index, "rule", e.target.value);

              setSchemaErrors((prev) => ({
                ...prev,
                [`dataQualityRules.${index}.rule`]: "",
              }));
            }}
          />

          {schemaErrors[`dataQualityRules.${index}.rule`] && (
            <p className="text-xs text-destructive">
              {schemaErrors[`dataQualityRules.${index}.rule`]}
            </p>
          )}
        </div>
      </div>
    </div>
  ))}
</CollapsibleSection>

      {/*  METRICS */}
      <CollapsibleSection title={tr('ppl.registerActivate.dataproduct.schema.metrics', { defaultValue: 'Metrics' })}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>{tr('ppl.registerActivate.dataproduct.schema.metricsName', { defaultValue: 'Name' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.schema.metricsNamePh', { defaultValue: 'e.g., Customer Retention Rate' })}
              value={schemaInfo.metrics[0]?.name ?? ''}
              onChange={(e) => {
                  const raw = e.target.value;
                const sanitized = sanitizeAlphaNumeric(raw);
                setSchemaInfo((prev) => {
                  const updated = [...prev.metrics];
                  updated[0] = {
                    ...updated[0],
                    name: sanitizeAlphaNumeric(e.target.value),
                  };
                  return { ...prev, metrics: updated };
                });
                setInputMessages((prev) => ({
                ...prev,
                metricsName: raw !== sanitized ? "Only alphanumeric characters are allowed." : "",
            }));
                setSchemaErrors((prev) => ({
                  ...prev,
                  "metrics.0.name": '',
                }));
              }}
            />
            {inputMessages.metricsName && (
            <p className="text-xs text-destructive">{inputMessages.metricsName}</p>
            )}
            {schemaErrors["metrics.0.name"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["metrics.0.name"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>{tr('ppl.registerActivate.dataproduct.schema.metricsCategory', { defaultValue: 'Category' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.schema.metricsCategoryPh', { defaultValue: 'e.g., Business KPI' })}
              value={schemaInfo.metrics[0]?.category ?? ''}
              onChange={(e) => {
               const raw = e.target.value;
               const sanitized = sanitizeAlphaNumeric(raw);
                setSchemaInfo((prev) => {
                  const updated = [...prev.metrics];
                  updated[0] = {
                    ...updated[0],
                    category: sanitizeAlphaNumeric(e.target.value),
                  };
                  return { ...prev, metrics: updated };
                });
                 setInputMessages((prev) => ({
                ...prev,
                metricsCategory: raw !== sanitized ? "Only alphanumeric characters are allowed." : "",
            }));
                setSchemaErrors((prev) => ({
                  ...prev,
                  "metrics.0.category": '',
                }));
              }}
            />
            {inputMessages.metricsCategory && (
            <p className="text-xs text-destructive">{inputMessages.metricsCategory}</p>
            )}
            {schemaErrors["metrics.0.category"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["metrics.0.category"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label>{tr('ppl.registerActivate.dataproduct.schema.metricsDescription', { defaultValue: 'Description' })} </Label>
            <Textarea
              placeholder={tr('ppl.registerActivate.dataproduct.schema.metricsDescriptionPh', { defaultValue: 'Describe this metric...' })}
              rows={3}
              value={schemaInfo.metrics[0]?.description ?? ''}
              onChange={(e) => {
              const raw = e.target.value;
                const sanitized = sanitizeAlphaNumericWithSpecialCharacters(raw);
                setSchemaInfo((prev) => {
                  const updated = [...prev.metrics];
                  updated[0] = {
                    ...updated[0],
                    description: sanitizeAlphaNumericWithSpecialCharacters(e.target.value),
                  };
                  return { ...prev, metrics: updated };
                });
                 setInputMessages((prev) => ({
                ...prev,
                metricsDescription: raw !== sanitized ? "Unsupported characters are not allowed." : "",
            }));
                setSchemaErrors((prev) => ({
                  ...prev,
                  "metrics.0.description": '',
                }));
              }}
            />
            {inputMessages.metricsDescription && (
            <p className="text-xs text-destructive">{inputMessages.metricsDescription}</p>
            )}
            {schemaErrors["metrics.0.description"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["metrics.0.description"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>{tr('ppl.registerActivate.dataproduct.schema.metricsGranularity', { defaultValue: 'Granularity' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.schema.metricsGranularityPh', { defaultValue: 'e.g., Daily, Monthly' })}
              value={schemaInfo.metrics[0]?.granularity ?? ''}
              onChange={(e) => {
              const raw = e.target.value;
               const sanitized = sanitizeAlphaNumeric(raw);
                setSchemaInfo((prev) => {
                  const updated = [...prev.metrics];
                  updated[0] = {
                    ...updated[0],
                    granularity: sanitizeAlphaNumeric(e.target.value),
                  };
                  return { ...prev, metrics: updated };
                });
                 setInputMessages((prev) => ({
                    ...prev,
                    metricsGranularity: raw !== sanitized ? "Only alphanumeric characters are allowed." : "",
                }));

                setSchemaErrors((prev) => ({
                  ...prev,
                  "metrics.0.granularity": '',
                }));
              }}
            />
            {schemaErrors["metrics.0.granularity"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["metrics.0.granularity"]}
              </p>
            )}
            {inputMessages.metricsGranularity && (
            <p className="text-xs text-destructive">{inputMessages.metricsGranularity}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>{tr('ppl.registerActivate.dataproduct.schema.metricsDerivedFrom', { defaultValue: 'Derived From' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.schema.metricsDerivedFromPh', { defaultValue: 'e.g., Orders and Revenue Tables' })}
              value={schemaInfo.metrics[0]?.derivedFrom ?? ''}
              onChange={(e) => {
              const raw = e.target.value;
               const sanitized = sanitizeAlphaNumericWithSpecialCharacters(raw);
                setSchemaInfo((prev) => {
                  const updated = [...prev.metrics];
                  updated[0] = {
                    ...updated[0],
                    derivedFrom:sanitizeAlphaNumericWithSpecialCharacters(e.target.value),
                  };
                  return { ...prev, metrics: updated };
                });
                setInputMessages((prev) => ({
                ...prev,
                metricsDerivedFrom: raw !== sanitized ? "Unsupported characters are not allowed." : "",
            }));
                setSchemaErrors((prev) => ({
                  ...prev,
                  "metrics.0.derivedFrom": '',
                }));
              }}
            />
            {inputMessages.metricsDerivedFrom && (
            <p className="text-xs text-destructive">{inputMessages.metricsDerivedFrom}</p>
            )}
            {schemaErrors["metrics.0.derivedFrom"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["metrics.0.derivedFrom"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-1">
          <div className="space-y-2">
            <Label>{tr('ppl.registerActivate.dataproduct.schema.metricsComputationLogic', { defaultValue: 'Computation Logic' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.schema.metricsComputationLogicPh', { defaultValue: 'e.g., retained_customers / total_customers' })}
              value={schemaInfo.metrics[0]?.computationLogic ?? ''}
              onChange={(e) => {
                const raw = e.target.value;
                const sanitized = sanitizeAlphaNumericWithSpecialCharacters(raw);
                setSchemaInfo((prev) => {
                  const updated = [...prev.metrics];
                  updated[0] = {
                    ...updated[0],
                    computationLogic: sanitizeAlphaNumericWithSpecialCharacters(e.target.value),
                  };
                  return { ...prev, metrics: updated };
                });
                  setInputMessages((prev) => ({
                ...prev,
                metricsComputationLogic: raw !== sanitized ? "Unsupported characters are not allowed." : "",
            }));
                setSchemaErrors((prev) => ({
                  ...prev,
                  "metrics.0.computationLogic": '',
                }));
              }}
            />
            {schemaErrors["metrics.0.computationLogic"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["metrics.0.computationLogic"]}
              </p>
            )}
            {inputMessages.metricsComputationLogic && (
            <p className="text-xs text-destructive">{inputMessages.metricsComputationLogic}</p>
            )}
        </div>
        </div>
      </CollapsibleSection>

    </div>
  );
}

