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
        <SelectItem value="true">True</SelectItem>
        <SelectItem value="false">False</SelectItem>
      </SelectContent>
    </Select>
  );

  return (
    <div className="space-y-6">   
          {/* ✅ DATA ELEMENTS */}
            <CollapsibleSection title="Data Elements">
              <div className="grid gap-4 sm:grid-cols-2">      
             
                <div className="space-y-2">
                  <Label>Business Term </Label>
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
                  <Label>Critical Data Element </Label>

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
                  <Label>System Of Record </Label>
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
                  <Label>Derived </Label>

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
                  <Label>Description </Label>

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

      {/* DATA QUALITY RULES */}
      <CollapsibleSection title="Data Quality Rules">
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Element Name */}
          <div className="space-y-2">
            <Label>Element Name </Label>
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
            <Label>Description </Label>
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
            <Label>Attribute Type </Label>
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
            <Label>PII </Label>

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
            <Label>Source System </Label>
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
            <Label>Dimension </Label>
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
            <Label>Rule </Label>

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

      {/* ✅ METRICS */}
      <CollapsibleSection title="Metrics">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Name </Label>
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
            <Label>Category </Label>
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
            <Label>Description </Label>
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
            <Label>Granularity </Label>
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
            <Label>Derived From </Label>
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
            <Label>Computation Logic </Label>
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

