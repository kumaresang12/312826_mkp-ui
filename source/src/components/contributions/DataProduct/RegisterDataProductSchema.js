import {DATA_PRODUCT_SCHEMA_INFO} from "./RegisterDataProductHelpers";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useState, forwardRef, useImperativeHandle, useEffect ,useRef} from 'react';
import { useToast } from '@/hooks/use-toast';
import { ChevronDown } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
function CollapsibleSection({ title, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-lg border border-border p-4">
      <button
        type="button"
        className="flex w-full items-center justify-between"
        onClick={() => setOpen((o) => !o)}
      >
        <h4 className="text-sm font-semibold text-foreground">{title}</h4>
        <ChevronDown
          className={`h-4 w-4 transition-transform duration-200${open ? "" : " -rotate-90"}`}
        />
      </button>
      {open && <div className="mt-4 space-y-4">{children}</div>}
    </div>
  );
}
export default function RegisterDataProductSchema({ initialData = null, onDataChange }) {
  const { toast } = useToast();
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
        <SelectItem value="true">true</SelectItem>
        <SelectItem value="false">false</SelectItem>
      </SelectContent>
    </Select>
  );

  return (
    <div className="space-y-6">   
          {/* ✅ DATA ELEMENTS */}
            <CollapsibleSection title="Data Elements">
              <div className="grid gap-4 sm:grid-cols-2">      
                {/* Business Term */}
                <div className="space-y-2">
                  <Label>Business Term *</Label>
                  <Input
                    placeholder="e.g., Customer ID"
                    value={schemaInfo.dataElements[0]?.businessTerm ?? ''}
                    onChange={(e) => {
                      setSchemaInfo((prev) => {
                        const updated = [...prev.dataElements];
                        updated[0] = {
                          ...updated[0],
                          businessTerm: e.target.value,
                        };
                        return { ...prev, dataElements: updated };
                      });

                      setSchemaErrors((prev) => ({
                        ...prev,
                        "dataElements.0.businessTerm": '',
                      }));
                    }}
                  />
                  {schemaErrors["dataElements.0.businessTerm"] && (
                    <p className="text-xs text-destructive">
                      {schemaErrors["dataElements.0.businessTerm"]}
                    </p>
                  )}
                </div>

                {/* Critical Data Element */}
                <div className="space-y-2">
                  <Label>Critical Data Element *</Label>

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
                  <Label>System Of Record *</Label>
                  <Input
                    placeholder="e.g., SAP, Salesforce"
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
                  <Label>Derived *</Label>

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
                  <Label>Default Value</Label>
                  <Input
                    placeholder="e.g., N/A"
                    value={schemaInfo.dataElements[0]?.defaultValue ?? ''}
                    onChange={(e) => {
                      setSchemaInfo((prev) => {
                        const updated = [...prev.dataElements];
                        updated[0] = {
                          ...updated[0],
                          defaultValue: e.target.value,
                        };
                        return { ...prev, dataElements: updated };
                      });
                    }}
                  />
                </div>

                {/* Valid Values */}
                <div className="space-y-2">
                  <Label>Valid Values</Label>
                  <Input
                    placeholder="e.g., Active, Inactive"
                    value={schemaInfo.dataElements[0]?.validValues ?? ''}
                    onChange={(e) => {
                      setSchemaInfo((prev) => {
                        const updated = [...prev.dataElements];
                        updated[0] = {
                          ...updated[0],
                          validValues: e.target.value,
                        };
                        return { ...prev, dataElements: updated };
                      });
                    }}
                  />
                </div>
              </div>

              {/* Row 4 → FULL WIDTH */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label>Description *</Label>

                  <Textarea
                    placeholder="Describe this data element..."
                    rows={3}
                    value={schemaInfo.dataElements[0]?.description ?? ''}
                    onChange={(e) => {
                      setSchemaInfo((prev) => {
                        const updated = [...prev.dataElements];
                        updated[0] = {
                          ...updated[0],
                          description: e.target.value,
                        };
                        return { ...prev, dataElements: updated };
                      });

                      setSchemaErrors((prev) => ({
                        ...prev,
                        "dataElements.0.description": '',
                      }));
                    }}
                  />

                  {schemaErrors["dataElements.0.description"] && (
                    <p className="text-xs text-destructive">
                      {schemaErrors["dataElements.0.description"]}
                    </p>
                  )}
                </div>
              </div>

            </CollapsibleSection>

      {/* ✅ DATA QUALITY RULES */}
      <CollapsibleSection title="Data Quality Rules">
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Element Name */}
          <div className="space-y-2">
            <Label>Element Name *</Label>
            <Input
              placeholder="e.g., Customer Age"
              value={schemaInfo.dataQualityRules[0]?.elementName ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.dataQualityRules];
                  updated[0] = {
                    ...updated[0],
                    elementName: e.target.value,
                  };
                  return { ...prev, dataQualityRules: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "dataQualityRules.0.elementName": '',
                }));
              }}
            />
            {schemaErrors["dataQualityRules.0.elementName"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["dataQualityRules.0.elementName"]}
              </p>
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label>Description *</Label>
            <Input
              placeholder="Describe the quality rule..."
              value={schemaInfo.dataQualityRules[0]?.description ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.dataQualityRules];
                  updated[0] = {
                    ...updated[0],
                    description: e.target.value,
                  };
                  return { ...prev, dataQualityRules: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "dataQualityRules.0.description": '',
                }));
              }}
            />
            {schemaErrors["dataQualityRules.0.description"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["dataQualityRules.0.description"]}
              </p>
            )}
          </div>
        </div>

        {/* Row 2 */}
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Attribute Type */}
          <div className="space-y-2">
            <Label>Attribute Type *</Label>
            <Input
              placeholder="e.g., String, Integer"
              value={schemaInfo.dataQualityRules[0]?.attributeType ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.dataQualityRules];
                  updated[0] = {
                    ...updated[0],
                    attributeType: e.target.value,
                  };
                  return { ...prev, dataQualityRules: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "dataQualityRules.0.attributeType": '',
                }));
              }}
            />
            {schemaErrors["dataQualityRules.0.attributeType"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["dataQualityRules.0.attributeType"]}
              </p>
            )}
          </div>

          {/* PII */}
          <div className="space-y-2">
            <Label>PII *</Label>

            <BooleanSelect
              value={schemaInfo.dataQualityRules[0]?.pii}
              onChange={(value) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.dataQualityRules];
                  updated[0] = {
                    ...updated[0],
                    pii: value,
                  };
                  return { ...prev, dataQualityRules: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "dataQualityRules.0.pii": '',
                }));
              }}
            />

            {schemaErrors["dataQualityRules.0.pii"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["dataQualityRules.0.pii"]}
              </p>
            )}
          </div>
        </div>

        {/* Row 3 */}
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Source System */}
          <div className="space-y-2">
            <Label>Source System *</Label>
            <Input
              placeholder="e.g., SAP, Oracle"
              value={schemaInfo.dataQualityRules[0]?.sourceSystem ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.dataQualityRules];
                  updated[0] = {
                    ...updated[0],
                    sourceSystem: e.target.value,
                  };
                  return { ...prev, dataQualityRules: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "dataQualityRules.0.sourceSystem": '',
                }));
              }}
            />
            {schemaErrors["dataQualityRules.0.sourceSystem"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["dataQualityRules.0.sourceSystem"]}
              </p>
            )}
          </div>

          {/* Dimension */}
          <div className="space-y-2">
            <Label>Dimension *</Label>
            <Input
              placeholder="e.g., Completeness, Accuracy, Timeliness, Uniqueness, Validity, Consistency"
              value={schemaInfo.dataQualityRules[0]?.dimension ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.dataQualityRules];
                  updated[0] = {
                    ...updated[0],
                    dimension: e.target.value,
                  };
                  return { ...prev, dataQualityRules: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "dataQualityRules.0.dimension": '',
                }));
              }}
            />
            {schemaErrors["dataQualityRules.0.dimension"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["dataQualityRules.0.dimension"]}
              </p>
            )}
          </div>
        </div>

        {/* Row 4 → FULL WIDTH */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label>Rule *</Label>

            <Textarea
              placeholder="Define the quality rule..."
              rows={3}
              value={schemaInfo.dataQualityRules[0]?.rule ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.dataQualityRules];
                  updated[0] = {
                    ...updated[0],
                    rule: e.target.value,
                  };
                  return { ...prev, dataQualityRules: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "dataQualityRules.0.rule": '',
                }));
              }}
            />

            {schemaErrors["dataQualityRules.0.rule"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["dataQualityRules.0.rule"]}
              </p>
            )}
          </div>
        </div>
      </CollapsibleSection>

      {/* ✅ LINEAGE */}
      <CollapsibleSection title="Lineage">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Source System *</Label>
            <Input
              placeholder="e.g., SAP"
              value={schemaInfo.lineage[0]?.sourceSystem ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    sourceSystem: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.sourceSystem": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.sourceSystem"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.sourceSystem"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Source Schema *</Label>
            <Input
              placeholder="e.g., dbo"
              value={schemaInfo.lineage[0]?.sourceSchema ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    sourceSchema: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.sourceSchema": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.sourceSchema"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.sourceSchema"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Source Table *</Label>
            <Input
              placeholder="e.g., customer_master"
              value={schemaInfo.lineage[0]?.sourceTable ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    sourceTable: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.sourceTable": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.sourceTable"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.sourceTable"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Source Field *</Label>
            <Input
              placeholder="e.g., customer_id"
              value={schemaInfo.lineage[0]?.sourceField ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    sourceField: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.sourceField": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.sourceField"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.sourceField"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Source Functional Name *</Label>
            <Input
              placeholder="e.g., Customer Identifier"
              value={schemaInfo.lineage[0]?.sourceFunctionalName ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    sourceFunctionalName: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.sourceFunctionalName": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.sourceFunctionalName"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.sourceFunctionalName"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Source Metric Name *</Label>
            <Input
              placeholder="e.g., Total Revenue"
              value={schemaInfo.lineage[0]?.sourceMetricName ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    sourceMetricName: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.sourceMetricName": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.sourceMetricName"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.sourceMetricName"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Source Data Type *</Label>
            <Input
              placeholder="e.g., VARCHAR"
              value={schemaInfo.lineage[0]?.sourceDataType ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    sourceDataType: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.sourceDataType": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.sourceDataType"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.sourceDataType"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Source Precision *</Label>
            <Input
              placeholder="e.g., 10,2"
              value={schemaInfo.lineage[0]?.sourcePrecision ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    sourcePrecision: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.sourcePrecision": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.sourcePrecision"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.sourcePrecision"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Source Is Key *</Label>
            <BooleanSelect
              value={schemaInfo.lineage[0]?.sourceIsKey}
              onChange={(value) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    sourceIsKey: value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.sourceIsKey": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.sourceIsKey"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.sourceIsKey"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Source Not Null *</Label>
            <BooleanSelect
              value={schemaInfo.lineage[0]?.sourceNotNull}
              onChange={(value) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    sourceNotNull: value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.sourceNotNull": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.sourceNotNull"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.sourceNotNull"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Transformation Logic *</Label>
            <Input
              placeholder="e.g., CASE WHEN status = 'A' THEN 'Active'"
              value={schemaInfo.lineage[0]?.transformationLogic ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    transformationLogic: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.transformationLogic": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.transformationLogic"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.transformationLogic"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Error Handling *</Label>
            <Input
              placeholder="e.g., Route to error table"
              value={schemaInfo.lineage[0]?.errorHandling ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    errorHandling: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.errorHandling": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.errorHandling"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.errorHandling"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Join Key *</Label>
            <Input
              placeholder="e.g., customer_id"
              value={schemaInfo.lineage[0]?.joinKey ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    joinKey: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.joinKey": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.joinKey"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.joinKey"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Transformation Comments *</Label>
            <Input
              placeholder="Add transformation notes"
              value={schemaInfo.lineage[0]?.transformationComments ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    transformationComments: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.transformationComments": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.transformationComments"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.transformationComments"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Target Schema *</Label>
            <Input
              placeholder="e.g., curated"
              value={schemaInfo.lineage[0]?.targetSchema ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    targetSchema: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.targetSchema": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.targetSchema"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.targetSchema"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Target Table *</Label>
            <Input
              placeholder="e.g., dim_customer"
              value={schemaInfo.lineage[0]?.targetTable ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    targetTable: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.targetTable": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.targetTable"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.targetTable"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Target Business Field Name *</Label>
            <Input
              placeholder="e.g., Customer Name"
              value={schemaInfo.lineage[0]?.targetBusinessFieldName ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    targetBusinessFieldName: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.targetBusinessFieldName": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.targetBusinessFieldName"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.targetBusinessFieldName"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Target Technical Field Name *</Label>
            <Input
              placeholder="e.g., cust_nm"
              value={schemaInfo.lineage[0]?.targetTechnicalFieldName ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    targetTechnicalFieldName: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.targetTechnicalFieldName": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.targetTechnicalFieldName"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.targetTechnicalFieldName"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Target Description *</Label>
            <Input
              placeholder="Describe target field"
              value={schemaInfo.lineage[0]?.targetDescription ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    targetDescription: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.targetDescription": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.targetDescription"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.targetDescription"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Target Technical Alias *</Label>
            <Input
              placeholder="e.g., c_nm"
              value={schemaInfo.lineage[0]?.targetTechnicalAlias ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    targetTechnicalAlias: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.targetTechnicalAlias": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.targetTechnicalAlias"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.targetTechnicalAlias"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Target Format *</Label>
            <Input
              placeholder="e.g., YYYY-MM-DD"
              value={schemaInfo.lineage[0]?.targetFormat ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    targetFormat: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.targetFormat": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.targetFormat"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.targetFormat"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Target Length *</Label>
            <Input
              placeholder="e.g., 255"
              value={schemaInfo.lineage[0]?.targetLength ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    targetLength: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.targetLength": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.targetLength"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.targetLength"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Target Data Type *</Label>
            <Input
              placeholder="e.g., DECIMAL"
              value={schemaInfo.lineage[0]?.targetDataType ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    targetDataType: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.targetDataType": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.targetDataType"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.targetDataType"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Target Precision *</Label>
            <Input
              placeholder="e.g., 10,2"
              value={schemaInfo.lineage[0]?.targetPrecision ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    targetPrecision: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.targetPrecision": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.targetPrecision"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.targetPrecision"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Target Is Key *</Label>
            <BooleanSelect
              value={schemaInfo.lineage[0]?.targetIsKey}
              onChange={(value) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    targetIsKey: value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.targetIsKey": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.targetIsKey"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.targetIsKey"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Target Not Null *</Label>
            <BooleanSelect
              value={schemaInfo.lineage[0]?.targetNotNull}
              onChange={(value) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    targetNotNull: value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.targetNotNull": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.targetNotNull"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.targetNotNull"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>PII *</Label>
            <BooleanSelect
              value={schemaInfo.lineage[0]?.pii}
              onChange={(value) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    pii: value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.pii": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.pii"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.pii"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>PII Handling *</Label>
            <Input
              placeholder="e.g., Masked in downstream systems"
              value={schemaInfo.lineage[0]?.piiHandling ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    piiHandling: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.piiHandling": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.piiHandling"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.piiHandling"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Security Comments *</Label>
            <Input
              placeholder="Add security notes"
              value={schemaInfo.lineage[0]?.securityComments ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.lineage];
                  updated[0] = {
                    ...updated[0],
                    securityComments: e.target.value,
                  };
                  return { ...prev, lineage: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "lineage.0.securityComments": '',
                }));
              }}
            />
            {schemaErrors["lineage.0.securityComments"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.securityComments"]}
              </p>
            )}
          </div>
        </div>
      </CollapsibleSection>

      {/* ✅ METRICS */}
      <CollapsibleSection title="Metrics">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Name *</Label>
            <Input
              placeholder="e.g., Customer Retention Rate"
              value={schemaInfo.metrics[0]?.name ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.metrics];
                  updated[0] = {
                    ...updated[0],
                    name: e.target.value,
                  };
                  return { ...prev, metrics: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "metrics.0.name": '',
                }));
              }}
            />
            {schemaErrors["metrics.0.name"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["metrics.0.name"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Category *</Label>
            <Input
              placeholder="e.g., Business KPI"
              value={schemaInfo.metrics[0]?.category ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.metrics];
                  updated[0] = {
                    ...updated[0],
                    category: e.target.value,
                  };
                  return { ...prev, metrics: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "metrics.0.category": '',
                }));
              }}
            />
            {schemaErrors["metrics.0.category"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["metrics.0.category"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label>Description *</Label>
            <Textarea
              placeholder="Describe this metric..."
              rows={3}
              value={schemaInfo.metrics[0]?.description ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.metrics];
                  updated[0] = {
                    ...updated[0],
                    description: e.target.value,
                  };
                  return { ...prev, metrics: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "metrics.0.description": '',
                }));
              }}
            />
            {schemaErrors["metrics.0.description"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["metrics.0.description"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Granularity *</Label>
            <Input
              placeholder="e.g., Daily, Monthly"
              value={schemaInfo.metrics[0]?.granularity ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.metrics];
                  updated[0] = {
                    ...updated[0],
                    granularity: e.target.value,
                  };
                  return { ...prev, metrics: updated };
                });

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
          </div>

          <div className="space-y-2">
            <Label>Derived From *</Label>
            <Input
              placeholder="e.g., Orders and Revenue Tables"
              value={schemaInfo.metrics[0]?.derivedFrom ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.metrics];
                  updated[0] = {
                    ...updated[0],
                    derivedFrom: e.target.value,
                  };
                  return { ...prev, metrics: updated };
                });

                setSchemaErrors((prev) => ({
                  ...prev,
                  "metrics.0.derivedFrom": '',
                }));
              }}
            />
            {schemaErrors["metrics.0.derivedFrom"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["metrics.0.derivedFrom"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Computation Logic *</Label>
            <Input
              placeholder="e.g., retained_customers / total_customers"
              value={schemaInfo.metrics[0]?.computationLogic ?? ''}
              onChange={(e) => {
                setSchemaInfo((prev) => {
                  const updated = [...prev.metrics];
                  updated[0] = {
                    ...updated[0],
                    computationLogic: e.target.value,
                  };
                  return { ...prev, metrics: updated };
                });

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
          </div>
        </div>
      </CollapsibleSection>

    </div>
  );
}

