import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useState, useEffect,useRef, forwardRef, useImperativeHandle } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DATA_PRODUCT_BASIC_INFO_FIELDS } from './RegisterDataProductHelpers';
import { useTranslation } from 'react-i18next';

const isValidYYYYMMDD = (value) => {
  const raw = String(value ?? '').trim();
  if (!raw) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;

  const [year, month, day] = raw.split('-').map(Number);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) return false;

  const parsedDate = new Date(Date.UTC(year, month - 1, day));
  return (
    parsedDate.getUTCFullYear() === year &&
    parsedDate.getUTCMonth() === month - 1 &&
    parsedDate.getUTCDate() === day
  );
};

const sanitizeAlphaNumericWithSpecialCharacters = (value) =>
  String(value ?? '').replace(/[^A-Za-z0-9\s.,;:'"!?@#$%^&*()_+\-=[\]{}|\\/<>~]/g, '');

const sanitizeAlphabeticOnly = (value) =>
  String(value ?? '').replace(/[^A-Za-z\s]/g, '');

const sanitizeLimitedAlphabetic = (value) =>
  sanitizeAlphabeticOnly(value).slice(0, 30);

const sanitizeDecimalVersion = (value) => {
  const cleanedValue = String(value ?? '').replace(/[^\d.]/g, '');
  const versionParts = cleanedValue.split('.').slice(0, 3);

  return versionParts
    .map((part, index) => (index === 0 ? part : part.replace(/\./g, '')))
    .join('.');
};
const normalizeDataProductType = (value) => {
  const normalizedValue = String(value ?? '').trim().toLowerCase();

  if (normalizedValue === 'source') return 'Source';
  if (normalizedValue === 'consumption') return 'Consumption';
  if (normalizedValue === 'aggregate') return 'Aggregate';

  return String(value ?? '').trim();
};

const RegisterDataProductAgentFields = forwardRef((props, ref) => {
  const {
    catalogDepartmentId = '',
    departmentApiOptions = [],
    initialData = null,
    onValidationChange,
    onDataChange,
  } = props;

  const { t: tr } = useTranslation();

  const [basicInfo, setBasicInfo] = useState(DATA_PRODUCT_BASIC_INFO_FIELDS);
  const [basicErrors, setBasicErrors] = useState({});
  const [basicWarnings, setBasicWarnings] = useState({});
  const [basicInfos, setBasicInfos] = useState({});
  const [hasAttemptedValidation, setHasAttemptedValidation] = useState(false);
  const [inputMessages, setInputMessages] = useState({
        name: '',
        version: '',
        frequency: '',
        customFrequency: '',
        publisher: '',
        function: '',
        reinventionPartner: '',
        });

  // Keep a stable ref to onDataChange so the emit effect
  // does NOT depend on the parent's potentially-changing callback reference.
  const onDataChangeRef = useRef(onDataChange);
  useEffect(() => { onDataChangeRef.current = onDataChange; });
  // Set to true inside the initialData sync effect so the emit
  // effect knows to skip that particular state update.
  const isFromParentSyncRef = useRef(false);
  // Skip emitting on initial mount (default empty state).
  const didMountRef = useRef(false);

  const [industryInputText, setIndustryInputText] = useState(
    Array.isArray(DATA_PRODUCT_BASIC_INFO_FIELDS?.classification?.industry)
      ? DATA_PRODUCT_BASIC_INFO_FIELDS.classification.industry
          .filter((item) => item?.trim())
          .join(', ')
      : ''
  );

  const [dataTypeInputText, setDataTypeInputText] = useState(
    Array.isArray(DATA_PRODUCT_BASIC_INFO_FIELDS?.classification?.dataType)
      ? DATA_PRODUCT_BASIC_INFO_FIELDS.classification.dataType
          .filter((item) => item?.trim())
          .join(', ')
      : ''
  );

  // Sync manifest data into fields when a manifest is loaded
  useEffect(() => {
    if (!initialData || typeof initialData !== 'object') return;

    const basic = initialData.basic_info || initialData;
    const classification = initialData.classification || basic.classification || {};

    const industryArr = Array.isArray(classification.industry)
      ? classification.industry.filter(Boolean)
      : [];
    const dataTypeArr = Array.isArray(classification.dataType)
      ? classification.dataType.filter(Boolean)
      : [];

    // Mark that the next basicInfo state change comes from parent sync,
    // NOT from a user edit, so the emit effect will skip it.
    isFromParentSyncRef.current = true;
    setBasicInfo({
      name: String(initialData.name ?? basic.name ?? ''),
      description: String(initialData.description ?? basic.description ?? ''),
      dataProductType: normalizeDataProductType(
        initialData.dataProductType ?? 
        initialData.data_product_type ?? 
        basic.dataProductType ?? 
        basic.data_product_type ?? 
        ''
      ),
      valueProposition: String(initialData.valueProposition ?? basic.valueProposition ?? ''),
      refresh: {
        frequency: String(initialData.refresh?.frequency ?? basic.refresh?.frequency ?? ''),
        customFrequency: String(initialData.refresh?.customFrequency ?? basic.refresh?.customFrequency ?? ''),
      },
      version: String(initialData.version ?? basic.version ?? ''),
      publisher: String(initialData.publisher ?? basic.publisher ?? ''),
      license: String(initialData.license ?? basic.license ?? ''),
      lastUpdated: String(initialData.lastUpdated ?? basic.lastUpdated ?? ''),
      domain: Array.isArray(initialData.domain) ? initialData.domain : [''],
      department: String(initialData.department ?? basic.department ?? ''),
      classification: {
        industry: industryArr,
        function: String(classification.function ?? ''),
        dataType: dataTypeArr,
        reinventionPartner: String(classification.reinventionPartner ?? ''),
      },
    });

    setIndustryInputText(industryArr.join(', '));
    setDataTypeInputText(dataTypeArr.join(', '));
  }, [initialData]);

  // Auto-populate department from catalog selection
  useEffect(() => {
    if (catalogDepartmentId) {
      const selectedDept = departmentApiOptions.find(
        (dept) => String(dept?.departmentId) === String(catalogDepartmentId)
      );

      if (selectedDept) {
        setBasicInfo((prev) => ({
          ...prev,
          department: String(selectedDept?.departmentName || '').trim(),
        }));
      }
    }
  }, [catalogDepartmentId, departmentApiOptions, initialData]);

  const frequencyValue = String(basicInfo?.refresh?.frequency ?? '');
  const customFrequencyValue = String(
    basicInfo?.refresh?.customFrequency ?? ''
  );
  const functionValue = String(basicInfo?.classification?.function ?? '');
  const reinventionPartnerValue = String(
    basicInfo?.classification?.reinventionPartner ?? ''
  );

  const validateBasicTab = (showMessages = true) => {
    if (showMessages && !hasAttemptedValidation) {
      setHasAttemptedValidation(true);
    }

    const errors = {};
    const warnings = {};
    const infos = {};

    const validDataProductTypes = ['Source', 'Consumption', 'Aggregate'];
    const normalizedDataProductType = normalizeDataProductType(
      basicInfo?.dataProductType ?? ''
    );

    /**
     * BLOCKER:
     * name is non-empty
     */
    if (!String(basicInfo?.name ?? '').trim()) {
      errors.name = 'Name is required.';
    }

    /**
     * BLOCKER:
     * description is non-empty
     */
    if (!String(basicInfo?.description ?? '').trim()) {
      errors.description = 'Description is required.';
    }

    /**
     * BLOCKER:
     * dataProductType should be Source / Consumption / Aggregate
     */
    if (!String(basicInfo?.dataProductType ?? '').trim()) {
      errors.dataProductType = 'Data Product Type is required.';
    } else if (!validDataProductTypes.includes(normalizedDataProductType)) {
      errors.dataProductType =
        'Data Product Type must be Source, Consumption, or Aggregate.';
    }

    /**
     * WARNING:
     * refresh.frequency is non-empty
     */
   

    /**
     * BLOCKER:
     * If refresh.frequency == Custom,
     * then refresh.customFrequency must be non-empty.
     */
    if (
      frequencyValue.trim() === 'Custom' &&
      !customFrequencyValue.trim()
    ) {
      errors.customFrequency =
        'Custom Frequency is required when Frequency is Custom.';
    }

    if (!isValidYYYYMMDD(basicInfo?.lastUpdated)) {
      errors.lastUpdated = 'Last Updated must be in YYYY-MM-DD format.';
    }

    /**
     * INFO:
     * If refresh.frequency != Custom but customFrequency is filled,
     * flag the contradiction.
     */
    // if (frequencyValue.trim() !== 'Custom' && customFrequencyValue.trim()) {
    //   infos.customFrequency =
    //     'Custom Frequency is filled, but Frequency is not Custom.';
    // }

    if (showMessages) {
      setBasicErrors(errors);
      setBasicWarnings(warnings);
      setBasicInfos(infos);
    }

    if (typeof onValidationChange === 'function') {
      onValidationChange({
        isValid: Object.keys(errors).length === 0,
        errors,
        warnings,
        infos,
      });
    }
    return Object.keys(errors).length === 0;
  };

  useEffect(() => {
    validateBasicTab(hasAttemptedValidation);
  }, [
    basicInfo?.name,
    basicInfo?.description,
    basicInfo?.dataProductType,
    frequencyValue,
    customFrequencyValue,
    basicInfo?.lastUpdated,
    hasAttemptedValidation,
    onValidationChange,
  ]);

  useImperativeHandle(ref, () => ({
    validateBasicTab,
    getBasicInfo: () => basicInfo,
  }));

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
      onDataChangeRef.current(basicInfo);
    }
  }, [basicInfo]);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>{tr('ppl.registerActivate.dataproduct.basic.name', { defaultValue: 'Name' })} *</Label>
          <Input
            placeholder={tr('ppl.registerActivate.dataproduct.basic.namePh', { defaultValue: 'e.g., Role Pathway Skills Analysis' })}
            value={basicInfo.name ?? ''}
            onChange={(e) => {
             const raw = e.target.value;
             const sanitized = sanitizeAlphaNumericWithSpecialCharacters(raw);
              setBasicInfo((prev) => ({
                ...prev,
                name:sanitizeAlphaNumericWithSpecialCharacters(e.target.value),
                
              }));
              setInputMessages((prev)=>({
                ...prev,
                name:raw!==sanitized?'Unsupported characters are not allowed':""
              }));
            }}
          />
         {inputMessages.name && (
            <p className="text-xs text-destructive">{inputMessages.name}</p>
            )}
          {basicErrors.name && (
            <p className="text-xs text-destructive">{basicErrors.name}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label>{tr('ppl.registerActivate.dataproduct.basic.version', { defaultValue: 'Version' })}</Label>
          <Input
            placeholder={tr('ppl.registerActivate.dataproduct.basic.versionPh', { defaultValue: 'eg., 1.0.0' })}
            value={basicInfo.version ?? ''}
            onChange={(e) => {
            const raw = e.target.value;
              const sanitized = sanitizeDecimalVersion(raw);
              setBasicInfo((prev) => ({
                ...prev,
                version: sanitizeDecimalVersion(e.target.value),
              }));
              setInputMessages((prev) => ({
                ...prev,
                version:
                    raw !== sanitized
                    ? 'Characters are not allowed. Use digits only (e.g., 1.0.0).'
                    : '',
                }));

            }}
          />
        {inputMessages.version && (
            <p className="text-xs text-destructive">{inputMessages.version}</p>
            )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-4 sm:col-span-2">
          <Label>{tr('ppl.registerActivate.dataproduct.basic.description', { defaultValue: 'Description' })} *</Label>
          <Textarea
            placeholder={tr('ppl.registerActivate.dataproduct.basic.descriptionPh', { defaultValue: 'Describe what your data product does...' })}
            rows={3}
            value={basicInfo.description ?? ''}
            onChange={(e) => {
              setBasicInfo((prev) => ({
                ...prev,
                description: e.target.value,
              }));
            }}
          />
          {basicErrors.description && (
            <p className="text-xs text-destructive">
              {basicErrors.description}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>{tr('ppl.registerActivate.dataproduct.basic.dataProductType', { defaultValue: 'Data Product Type' })} *</Label>

          <Select
            value={normalizeDataProductType(basicInfo.dataProductType ?? '')}
            onValueChange={(value) => {
              setBasicInfo((prev) => ({
                ...prev,
                dataProductType: normalizeDataProductType(value),
              }));
            }}
          >
            <SelectTrigger className="bg-background">
              <SelectValue placeholder={tr('ppl.registerActivate.dataproduct.basic.dataProductTypePh', { defaultValue: 'Select data product type' })} />
            </SelectTrigger>

            <SelectContent className="bg-card">
              <SelectItem value="Source">{tr('ppl.registerActivate.dataproduct.basic.typeSource', { defaultValue: 'Source' })}</SelectItem>
              <SelectItem value="Consumption">{tr('ppl.registerActivate.dataproduct.basic.typeConsumption', { defaultValue: 'Consumption' })}</SelectItem>
              <SelectItem value="Aggregate">{tr('ppl.registerActivate.dataproduct.basic.typeAggregate', { defaultValue: 'Aggregate' })}</SelectItem>
            </SelectContent>
          </Select>

          {basicErrors.dataProductType && (
            <p className="text-xs text-destructive">
              {basicErrors.dataProductType}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label>{tr('ppl.registerActivate.dataproduct.basic.valueProposition', { defaultValue: 'Value Proposition' })}</Label>
          <Input
            placeholder={tr('ppl.registerActivate.dataproduct.basic.valuePropositionPh', { defaultValue: 'Enter your value proposition' })}
            value={basicInfo.valueProposition ?? ''}
            onChange={(e) => {
              setBasicInfo((prev) => ({
                ...prev,
                valueProposition: e.target.value,
              }));
            }}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>{tr('ppl.registerActivate.dataproduct.basic.frequency', { defaultValue: 'Frequency' })}</Label>
          <Input
            placeholder={tr('ppl.registerActivate.dataproduct.basic.frequencyPh', { defaultValue: 'e.g., Daily, Weekly, Monthly, Custom' })}
            value={frequencyValue}
            onChange={(e) => {
              const raw = e.target.value;
              const sanitized = sanitizeAlphabeticOnly(raw);
              setBasicInfo((prev) => ({
                ...prev,
                refresh: {
                  ...prev.refresh,
                  frequency: sanitizeAlphabeticOnly(e.target.value),
                },
              }));
            setInputMessages((prev) => ({
            ...prev,
            frequency: raw !== sanitized ? 'Only alphabets are allowed.' : '',
            }));
            }}
          />

          {basicWarnings.frequency && (
            <p className="text-xs text-yellow-600">
              {basicWarnings.frequency}
            </p>
          )}
        {inputMessages.frequency && (
            <p className="text-xs text-destructive">{inputMessages.frequency}</p>
            )}
        </div>

        <div className="space-y-2">
          <Label>
            {tr('ppl.registerActivate.dataproduct.basic.customFrequency', { defaultValue: 'Custom Frequency' })}
            {frequencyValue.trim() === 'Custom' ? '' : ''}
          </Label>
          <Input
            placeholder={tr('ppl.registerActivate.dataproduct.basic.customFrequencyPh', { defaultValue: 'Enter your Custom Frequency' })}
            value={customFrequencyValue}
            disabled={frequencyValue.trim() !== 'Custom'}
            onChange={(e) => {
              const raw = e.target.value;
             const alphaOnly = sanitizeAlphabeticOnly(raw);
              setBasicInfo((prev) => ({
                ...prev,
                refresh: {
                  ...prev.refresh,
                  customFrequency: sanitizeAlphabeticOnly(e.target.value),
                },
              }));

          setInputMessages((prev) => ({
            ...prev,
            customFrequency: raw !== alphaOnly?'Only alphabets are allowed.':""
               
            }));
            }}
          />

          {basicErrors.customFrequency && (
            <p className="text-xs text-destructive">
              {basicErrors.customFrequency}
            </p>
          )}
         {inputMessages.customFrequency && (
            <p className="text-xs text-destructive">{inputMessages.customFrequency}</p>
            )}

          {basicInfos.customFrequency && (
            <p className="text-xs text-blue-600">
              {basicInfos.customFrequency}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>{tr('ppl.registerActivate.dataproduct.basic.publisher', { defaultValue: 'Publisher' })}</Label>
          <Input
            placeholder={tr('ppl.registerActivate.dataproduct.basic.publisherPh', { defaultValue: 'Enter publisher' })}
            value={basicInfo.publisher ?? ''}
            onChange={(e) => {
            const raw = e.target.value;
            const sanitized = sanitizeAlphaNumericWithSpecialCharacters(raw);
              setBasicInfo((prev) => ({
                ...prev,
                publisher: sanitizeAlphaNumericWithSpecialCharacters(e.target.value),
              }));
           setInputMessages((prev) => ({
            ...prev,
            publisher: raw !== sanitized ? 'Unsupported characters are not allowed.' : '',
            }));
            }}
          />
        {inputMessages.publisher && (
        <p className="text-xs text-destructive">{inputMessages.publisher}</p>
        )}
        </div>

        <div className="space-y-2">
          <Label>{tr('ppl.registerActivate.dataproduct.basic.license', { defaultValue: 'License' })}</Label>
          <Input
            placeholder={tr('ppl.registerActivate.dataproduct.basic.licensePh', { defaultValue: 'Enter your license' })}
            value={basicInfo.license ?? ''}
            onChange={(e) => {
              setBasicInfo((prev) => ({
                ...prev,
                license: e.target.value,
              }));
            }}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>{tr('ppl.registerActivate.dataproduct.basic.department', { defaultValue: 'Department' })}</Label>
          <Input
            placeholder={tr('ppl.registerActivate.dataproduct.basic.departmentPh', { defaultValue: 'Enter your department' })}
            value={basicInfo.department ?? ''}
            readOnly
            disabled
            className="bg-muted cursor-not-allowed"
          />
        </div>

        <div className="space-y-2">
          <Label>{tr('ppl.registerActivate.dataproduct.basic.lastUpdated', { defaultValue: 'Last Updated' })}</Label>
          <Input
            placeholder={tr('ppl.registerActivate.dataproduct.basic.lastUpdatedPh', { defaultValue: 'e.g., 2023-08-15' })}
            value={basicInfo.lastUpdated ?? ''}
            onChange={(e) => {
              setBasicInfo((prev) => ({
                ...prev,
                lastUpdated: e.target.value,
              }));
            }}
          />
          {basicErrors.lastUpdated && (
            <p className="text-xs text-destructive">{basicErrors.lastUpdated}</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>{tr('ppl.registerActivate.dataproduct.basic.function', { defaultValue: 'Function' })}</Label>
          <Input
            placeholder={tr('ppl.registerActivate.dataproduct.basic.functionPh', { defaultValue: 'Enter the function of the product' })}
            value={functionValue}
            onChange={(e) => {
            const raw = e.target.value;
            const sanitized = sanitizeAlphaNumericWithSpecialCharacters(raw);
              setBasicInfo((prev) => ({
                ...prev,
                classification: {
                  ...prev.classification,
                  function: sanitizeAlphaNumericWithSpecialCharacters(e.target.value),
                },
              }));
              setInputMessages((prev) => ({
                ...prev,
                function: raw !== sanitized ? 'Unsupported characters are not allowed.' : '',
                }));
            }}
          />
        {inputMessages.function && (
            <p className="text-xs text-destructive">{inputMessages.function}</p>
            )}
        </div>

        <div className="space-y-2">
          <Label>{tr('ppl.registerActivate.dataproduct.basic.reinventionPartner', { defaultValue: 'ReInvention Partner' })}</Label>
          <Input
            placeholder={tr('ppl.registerActivate.dataproduct.basic.reinventionPartnerPh', { defaultValue: 'Enter ReInvention partner' })}
            value={reinventionPartnerValue}
            onChange={(e) => {
            const raw = e.target.value;
             const sanitized = sanitizeAlphaNumericWithSpecialCharacters(raw);
              setBasicInfo((prev) => ({
                ...prev,
                classification: {
                  ...prev.classification,
                  reinventionPartner:sanitizeAlphaNumericWithSpecialCharacters(e.target.value),
                },
              }));
            setInputMessages((prev) => ({
            ...prev,
            reinventionPartner: raw !== sanitized ? 'Unsupported characters are not allowed.' : '',
            }));
          }}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>{tr('ppl.registerActivate.dataproduct.basic.industry', { defaultValue: 'Industry' })}</Label>
          <Input
            placeholder={tr('ppl.registerActivate.dataproduct.basic.industryPh', { defaultValue: 'e.g. Banking, Healthcare, Retail' })}
            value={industryInputText}
            onChange={(e) => {
              const value = e.target.value;

              setIndustryInputText(value);

              const parsedValues =
                value.trim() === ''
                  ? []
                  : value
                      .split(',')
                      .map((item) => item.trim())
                      .filter((item) => item !== '');

              setBasicInfo((prev) => ({
                ...prev,
                classification: {
                  ...prev.classification,
                  industry: parsedValues,
                },
              }));
            }}
          />
        </div>

        <div className="space-y-2">
          <Label>{tr('ppl.registerActivate.dataproduct.basic.dataType', { defaultValue: 'Data Type' })}</Label>
          <Input
            placeholder={tr('ppl.registerActivate.dataproduct.basic.dataTypePh', { defaultValue: 'e.g., Third Party, Client, Accenture' })}
            value={dataTypeInputText}
            onChange={(e) => {
              const value = e.target.value;

              setDataTypeInputText(value);

              const parsedValues =
                value.trim() === ''
                  ? []
                  : value
                      .split(',')
                      .map((item) => item.trim())
                      .filter((item) => item !== '');

              setBasicInfo((prev) => ({
                ...prev,
                classification: {
                  ...prev.classification,
                  dataType: parsedValues,
                },
              }));
            }}
          />
        </div>
      </div>
    </div>
  );
});

export default RegisterDataProductAgentFields;