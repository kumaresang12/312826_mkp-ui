import {DATA_PRODUCT_SCHEMA_INFO} from "./RegisterDataProductHelpers";
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useState, useEffect ,useRef} from 'react';
import { ChevronDown } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const YYYY_MM_DD_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const NUMERIC_OR_DECIMAL_REGEX = /^\d+(\.\d+)?$/;

const sanitizeAlphaNumeric = (value) =>
  String(value ?? "").replace(/[^A-Za-z0-9\s]/g, "");

const sanitizeAlphaNumericWithSpecialCharacters = (value) =>
  String(value ?? "").replace(/[^A-Za-z0-9\s.,;:'"!?@#$%^&*()_+\-=[\]{}|\\/<>~]/g, "");

const sanitizeNumbersOnly = (value) =>
  String(value ?? "").replace(/[^0-9]/g, "");

const isValidYYYYMMDD = (value) => {
  const normalizedValue = String(value ?? '').trim();
  if (!normalizedValue) return true;
  if (!YYYY_MM_DD_REGEX.test(normalizedValue)) return false;

  const [year, month, day] = normalizedValue.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

const isNumericOrDecimal = (value) => {
  const normalizedValue = String(value ?? '').trim();
  if (!normalizedValue) return true;
  return NUMERIC_OR_DECIMAL_REGEX.test(normalizedValue);
};

function CollapsibleSection({ title, children }) {
  const [open] = useState(true);
  return (
    <div className="rounded-lg border border-border p-4">
      <button
        type="button"
        className="flex w-full items-center justify-between"
      >
        <h4 className="text-sm font-semibold text-foreground">{title}</h4>
       
      </button>
      {open && <div className="mt-4 space-y-4">{children}</div>}
    </div>
  );
}
export default function RegisterDataProductLineage({ initialData = null, onDataChange }) {
  const { t: tr } = useTranslation();
  const [schemaInfo, setSchemaInfo] = useState({
    lineage: Array.isArray(DATA_PRODUCT_SCHEMA_INFO?.lineage)
      ? DATA_PRODUCT_SCHEMA_INFO.lineage
      : [],
  });
  const [schemaErrors, setSchemaErrors] = useState({});
  const [inputMessages, setInputMessages] = useState({
    sourceSystem: "",
    sourceSchema: "",
    sourceTable: "",
    sourceField: "",
    sourceDataType: "",
    transformationLogic: "",
    errorHandling: "",
    joinKey: "",
    transformationComments: "",
    targetSchema: "",
    targetTable: "",
    targetBusinessFieldName: "",
    targetTechnicalFieldName: "",
    targetDescription: "",
  });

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
      lineage: Array.isArray(schema?.lineage) ? schema.lineage : DATA_PRODUCT_SCHEMA_INFO.lineage,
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

  useEffect(() => {
    const targetFormat = schemaInfo?.lineage?.[0]?.targetFormat;
    const targetLength = schemaInfo?.lineage?.[0]?.targetLength;
    const sourcePrecision = schemaInfo?.lineage?.[0]?.sourcePrecision;
    const targetPrecision = schemaInfo?.lineage?.[0]?.targetPrecision;

    setSchemaErrors((prev) => ({
      ...prev,
      "lineage.0.targetFormat": isValidYYYYMMDD(targetFormat)
        ? ''
        : tr('ppl.registerActivate.dataproduct.lineage.errTargetFormatInvalid', { defaultValue: 'Target Format must be in YYYY-MM-DD format.' }),
      "lineage.0.targetLength": isNumericOrDecimal(targetLength)
        ? ''
        : tr('ppl.registerActivate.dataproduct.lineage.errTargetLengthInvalid', { defaultValue: 'Target Length must be numeric or decimal.' }),
      "lineage.0.sourcePrecision": isNumericOrDecimal(sourcePrecision)
        ? ''
        : tr('ppl.registerActivate.dataproduct.lineage.errSourcePrecisionInvalid', { defaultValue: 'Source Precision must be numeric or decimal.' }),
      "lineage.0.targetPrecision": isNumericOrDecimal(targetPrecision)
        ? ''
        : tr('ppl.registerActivate.dataproduct.lineage.errTargetPrecisionInvalid', { defaultValue: 'Target Precision must be numeric or decimal.' }),
    }));
  }, [
    schemaInfo?.lineage?.[0]?.targetFormat,
    schemaInfo?.lineage?.[0]?.targetLength,
    schemaInfo?.lineage?.[0]?.sourcePrecision,
    schemaInfo?.lineage?.[0]?.targetPrecision,
  ]);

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

  const updateLineageField = (field, value) => {
    setSchemaInfo((prev) => {
      const updated = [...prev.lineage];
      updated[0] = {
        ...updated[0],
        [field]: value,
      };
      return { ...prev, lineage: updated };
    });
  };

  const handleLineageSanitizedInput = ({ field, raw, sanitizer, message }) => {
    const sanitized = sanitizer(raw);

    updateLineageField(field, sanitized);

    setInputMessages((prev) => ({
      ...prev,
      [field]: raw !== sanitized ? message : "",
    }));

    setSchemaErrors((prev) => ({
      ...prev,
      [`lineage.0.${field}`]: '',
    }));
  };

  return (
    <div className="space-y-6">   
      {/* ✅ LINEAGE */}
      <CollapsibleSection title={tr('ppl.registerActivate.dataproduct.lineage.title', { defaultValue: 'Lineage' })}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.sourceSystem', { defaultValue: 'Source System' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.sourceSystemPh', { defaultValue: 'e.g., SAP' })}
              value={schemaInfo.lineage[0]?.sourceSystem ?? ''}
              onChange={(e) => {
                const raw = e.target.value;
                handleLineageSanitizedInput({
                  field: 'sourceSystem',
                  raw,
                  sanitizer: sanitizeAlphaNumericWithSpecialCharacters,
                  message: 'Unsupported characters are not allowed.',
                });
              }}
            />
            {inputMessages.sourceSystem && (
              <p className="text-xs text-destructive">{inputMessages.sourceSystem}</p>
            )}
            {schemaErrors["lineage.0.sourceSystem"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.sourceSystem"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.sourceSchema', { defaultValue: 'Source Schema' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.sourceSchemaPh', { defaultValue: 'e.g., dbo' })}
              value={schemaInfo.lineage[0]?.sourceSchema ?? ''}
              onChange={(e) => {
                const raw = e.target.value;
                handleLineageSanitizedInput({
                  field: 'sourceSchema',
                  raw,
                  sanitizer: sanitizeAlphaNumericWithSpecialCharacters,
                  message: 'Unsupported characters are not allowed.',
                });
              }}
            />
            {inputMessages.sourceSchema && (
              <p className="text-xs text-destructive">{inputMessages.sourceSchema}</p>
            )}
            {schemaErrors["lineage.0.sourceSchema"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.sourceSchema"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.sourceTable', { defaultValue: 'Source Table' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.sourceTablePh', { defaultValue: 'e.g., customer_master' })}
              value={schemaInfo.lineage[0]?.sourceTable ?? ''}
              onChange={(e) => {
                const raw = e.target.value;
                handleLineageSanitizedInput({
                  field: 'sourceTable',
                  raw,
                  sanitizer: sanitizeAlphaNumericWithSpecialCharacters,
                  message: 'Unsupported characters are not allowed.',
                });
              }}
            />
            {inputMessages.sourceTable && (
              <p className="text-xs text-destructive">{inputMessages.sourceTable}</p>
            )}
            {schemaErrors["lineage.0.sourceTable"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.sourceTable"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.sourceField', { defaultValue: 'Source Field' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.sourceFieldPh', { defaultValue: 'e.g., customer_id' })}
              value={schemaInfo.lineage[0]?.sourceField ?? ''}
              onChange={(e) => {
                const raw = e.target.value;
                handleLineageSanitizedInput({
                  field: 'sourceField',
                  raw,
                  sanitizer: sanitizeAlphaNumericWithSpecialCharacters,
                  message: 'Unsupported characters are not allowed.',
                });
              }}
            />
            {inputMessages.sourceField && (
              <p className="text-xs text-destructive">{inputMessages.sourceField}</p>
            )}
            {schemaErrors["lineage.0.sourceField"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.sourceField"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.sourceFunctionalName', { defaultValue: 'Source Functional Name' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.sourceFunctionalNamePh', { defaultValue: 'e.g., Customer Identifier' })}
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
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.sourceMetricName', { defaultValue: 'Source Metric Name' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.sourceMetricNamePh', { defaultValue: 'e.g., Total Revenue' })}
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
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.sourceDataType', { defaultValue: 'Source Data Type' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.sourceDataTypePh', { defaultValue: 'e.g., VARCHAR' })}
              value={schemaInfo.lineage[0]?.sourceDataType ?? ''}
              onChange={(e) => {
                const raw = e.target.value;
                handleLineageSanitizedInput({
                  field: 'sourceDataType',
                  raw,
                  sanitizer: sanitizeAlphaNumeric,
                  message: 'Only alphanumeric characters are allowed.',
                });
              }}
            />
            {inputMessages.sourceDataType && (
              <p className="text-xs text-destructive">{inputMessages.sourceDataType}</p>
            )}
            {schemaErrors["lineage.0.sourceDataType"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.sourceDataType"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.sourcePrecision', { defaultValue: 'Source Precision' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.sourcePrecisionPh', { defaultValue: 'e.g., 10' })}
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
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.sourceIsKey', { defaultValue: 'Source Is Key' })} </Label>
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
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.sourceNotNull', { defaultValue: 'Source Not Null' })} </Label>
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
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.transformationLogic', { defaultValue: 'Transformation Logic' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.transformationLogicPh', { defaultValue: "e.g., CASE WHEN status = 'A' THEN 'Active'" })}
              value={schemaInfo.lineage[0]?.transformationLogic ?? ''}
              onChange={(e) => {
                const raw = e.target.value;
                handleLineageSanitizedInput({
                  field: 'transformationLogic',
                  raw,
                  sanitizer: sanitizeAlphaNumericWithSpecialCharacters,
                  message: 'Unsupported characters are not allowed.',
                });
              }}
            />
            {inputMessages.transformationLogic && (
              <p className="text-xs text-destructive">{inputMessages.transformationLogic}</p>
            )}
            {schemaErrors["lineage.0.transformationLogic"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.transformationLogic"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.errorHandling', { defaultValue: 'Error Handling' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.errorHandlingPh', { defaultValue: 'e.g., Route to error table' })}
              value={schemaInfo.lineage[0]?.errorHandling ?? ''}
              onChange={(e) => {
                const raw = e.target.value;
                handleLineageSanitizedInput({
                  field: 'errorHandling',
                  raw,
                  sanitizer: sanitizeAlphaNumericWithSpecialCharacters,
                  message: 'Unsupported characters are not allowed.',
                });
              }}
            />
            {inputMessages.errorHandling && (
              <p className="text-xs text-destructive">{inputMessages.errorHandling}</p>
            )}
            {schemaErrors["lineage.0.errorHandling"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.errorHandling"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.joinKey', { defaultValue: 'Join Key' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.joinKeyPh', { defaultValue: 'e.g., customer_id' })}
              value={schemaInfo.lineage[0]?.joinKey ?? ''}
              onChange={(e) => {
                const raw = e.target.value;
                handleLineageSanitizedInput({
                  field: 'joinKey',
                  raw,
                  sanitizer: sanitizeAlphaNumericWithSpecialCharacters,
                  message: 'Unsupported characters are not allowed.',
                });
              }}
            />
            {inputMessages.joinKey && (
              <p className="text-xs text-destructive">{inputMessages.joinKey}</p>
            )}
            {schemaErrors["lineage.0.joinKey"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.joinKey"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.transformationComments', { defaultValue: 'Transformation Comments' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.transformationCommentsPh', { defaultValue: 'Add transformation notes' })}
              value={schemaInfo.lineage[0]?.transformationComments ?? ''}
              onChange={(e) => {
                const raw = e.target.value;
                handleLineageSanitizedInput({
                  field: 'transformationComments',
                  raw,
                  sanitizer: sanitizeAlphaNumericWithSpecialCharacters,
                  message: 'Unsupported characters are not allowed.',
                });
              }}
            />
            {inputMessages.transformationComments && (
              <p className="text-xs text-destructive">{inputMessages.transformationComments}</p>
            )}
            {schemaErrors["lineage.0.transformationComments"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.transformationComments"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.targetSchema', { defaultValue: 'Target Schema' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.targetSchemaPh', { defaultValue: 'e.g., curated' })}
              value={schemaInfo.lineage[0]?.targetSchema ?? ''}
              onChange={(e) => {
                const raw = e.target.value;
                handleLineageSanitizedInput({
                  field: 'targetSchema',
                  raw,
                  sanitizer: sanitizeAlphaNumericWithSpecialCharacters,
                  message: 'Unsupported characters are not allowed.',
                });
              }}
            />
            {inputMessages.targetSchema && (
              <p className="text-xs text-destructive">{inputMessages.targetSchema}</p>
            )}
            {schemaErrors["lineage.0.targetSchema"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.targetSchema"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.targetTable', { defaultValue: 'Target Table' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.targetTablePh', { defaultValue: 'e.g., dim_customer' })}
              value={schemaInfo.lineage[0]?.targetTable ?? ''}
              onChange={(e) => {
                const raw = e.target.value;
                handleLineageSanitizedInput({
                  field: 'targetTable',
                  raw,
                  sanitizer: sanitizeAlphaNumericWithSpecialCharacters,
                  message: 'Unsupported characters are not allowed.',
                });
              }}
            />
            {inputMessages.targetTable && (
              <p className="text-xs text-destructive">{inputMessages.targetTable}</p>
            )}
            {schemaErrors["lineage.0.targetTable"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.targetTable"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.targetBusinessFieldName', { defaultValue: 'Target Business Field Name' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.targetBusinessFieldNamePh', { defaultValue: 'e.g., Customer Name' })}
              value={schemaInfo.lineage[0]?.targetBusinessFieldName ?? ''}
              onChange={(e) => {
                const raw = e.target.value;
                handleLineageSanitizedInput({
                  field: 'targetBusinessFieldName',
                  raw,
                  sanitizer: sanitizeAlphaNumericWithSpecialCharacters,
                  message: 'Unsupported characters are not allowed.',
                });
              }}
            />
            {inputMessages.targetBusinessFieldName && (
              <p className="text-xs text-destructive">{inputMessages.targetBusinessFieldName}</p>
            )}
            {schemaErrors["lineage.0.targetBusinessFieldName"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.targetBusinessFieldName"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.targetTechnicalFieldName', { defaultValue: 'Target Technical Field Name' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.targetTechnicalFieldNamePh', { defaultValue: 'e.g., cust_nm' })}
              value={schemaInfo.lineage[0]?.targetTechnicalFieldName ?? ''}
              onChange={(e) => {
                const raw = e.target.value;
                handleLineageSanitizedInput({
                  field: 'targetTechnicalFieldName',
                  raw,
                  sanitizer: sanitizeAlphaNumericWithSpecialCharacters,
                  message: 'Unsupported characters are not allowed.',
                });
              }}
            />
            {inputMessages.targetTechnicalFieldName && (
              <p className="text-xs text-destructive">{inputMessages.targetTechnicalFieldName}</p>
            )}
            {schemaErrors["lineage.0.targetTechnicalFieldName"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.targetTechnicalFieldName"]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.targetDescription', { defaultValue: 'Target Description' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.targetDescriptionPh', { defaultValue: 'Describe target field' })}
              value={schemaInfo.lineage[0]?.targetDescription ?? ''}
              onChange={(e) => {
                const raw = e.target.value;
                handleLineageSanitizedInput({
                  field: 'targetDescription',
                  raw,
                  sanitizer: sanitizeAlphaNumericWithSpecialCharacters,
                  message: 'Unsupported characters are not allowed.',
                });
              }}
            />
            {inputMessages.targetDescription && (
              <p className="text-xs text-destructive">{inputMessages.targetDescription}</p>
            )}
            {schemaErrors["lineage.0.targetDescription"] && (
              <p className="text-xs text-destructive">
                {schemaErrors["lineage.0.targetDescription"]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.targetTechnicalAlias', { defaultValue: 'Target Technical Alias' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.targetTechnicalAliasPh', { defaultValue: 'e.g., c_nm' })}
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
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.targetFormat', { defaultValue: 'Target Format' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.targetFormatPh', { defaultValue: 'e.g., YYYY-MM-DD' })}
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
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.targetLength', { defaultValue: 'Target Length' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.targetLengthPh', { defaultValue: 'e.g., 255' })}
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
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.targetDataType', { defaultValue: 'Target Data Type' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.targetDataTypePh', { defaultValue: 'e.g., DECIMAL' })}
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
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.targetPrecision', { defaultValue: 'Target Precision' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.targetPrecisionPh', { defaultValue: 'e.g., 10' })}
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
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.targetIsKey', { defaultValue: 'Target Is Key' })} </Label>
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
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.targetNotNull', { defaultValue: 'Target Not Null' })} </Label>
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
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.pii', { defaultValue: 'PII' })} </Label>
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
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.piiHandling', { defaultValue: 'PII Handling' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.piiHandlingPh', { defaultValue: 'e.g., Masked in downstream systems' })}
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

        <div className="grid gap-4 sm:grid-cols-1">
          <div className="space-y-4">
            <Label>{tr('ppl.registerActivate.dataproduct.lineage.securityComments', { defaultValue: 'Security Comments' })} </Label>
            <Input
              placeholder={tr('ppl.registerActivate.dataproduct.lineage.securityCommentsPh', { defaultValue: 'Add security notes' })}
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

    </div>
  );
}

