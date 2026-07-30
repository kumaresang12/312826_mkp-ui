
import React from "react";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useState, forwardRef, useImperativeHandle, useEffect,useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';
import {DATA_PRODUCT_GOVERNANCE_INFO} from "./RegisterDataProductHelpers";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";


const RegisterDataProductGovernance = forwardRef(({ initialData = null, onDataChange }, ref) => {
  const { toast } = useToast();
  const { t: tr } = useTranslation();
  const [governanceInfo, setGovernanceInfo]=useState(DATA_PRODUCT_GOVERNANCE_INFO);
  const [governanceErrors, setGovernanceErrors]=useState({});
  const [sensitiveInputText, setSensitiveInputText] = useState(
  governanceInfo.sensitiveDataTypes.join(", ")
  );

  const onDataChangeRef = useRef(onDataChange);
  useEffect(() => { onDataChangeRef.current = onDataChange; });
  const isFromParentSyncRef = useRef(false);
  const didMountRef = useRef(false);

  // Sync manifest data into fields when a manifest is loaded
  useEffect(() => {
    if (!initialData || typeof initialData !== 'object') return;

    const governance = initialData.governance || initialData;
    const sensitiveDataTypesArr = Array.isArray(governance?.sensitiveDataTypes)
      ? governance.sensitiveDataTypes.filter(Boolean)
      : [];

    isFromParentSyncRef.current = true;
    const normalizedCredentialedRaw = governance?.credentialed;
    const normalizedCredentialed =
      typeof normalizedCredentialedRaw === 'string'
        ? (normalizedCredentialedRaw.trim().toLowerCase() === 'yes'
            ? 'Yes'
            : normalizedCredentialedRaw.trim().toLowerCase() === 'no'
              ? 'No'
              : '')
        : normalizedCredentialedRaw === true
          ? 'Yes'
          : normalizedCredentialedRaw === false
            ? 'No'
            : '';

    setGovernanceInfo({
      dataProductOwnerEnterpriseId: String(governance?.dataProductOwnerEnterpriseId ?? ''),
      dataOwnerEnterpriseId: String(governance?.dataOwnerEnterpriseId ?? ''),
      dataStewardEnterpriseId: String(governance?.dataStewardEnterpriseId ?? ''),
      status: String(governance?.status ?? ''),
      credentialed: normalizedCredentialed,
      sensitiveDataTypes: sensitiveDataTypesArr,
    });

    setSensitiveInputText(sensitiveDataTypesArr.join(", "));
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
      onDataChangeRef.current(governanceInfo);
    }
  }, [governanceInfo]);

  const YesNoSelect = ({ value, onChange }) => (
    <Select
      value={value || undefined}
      onValueChange={(selected) => onChange(selected)}
    >
      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
      <SelectContent>
        <SelectItem value="Yes">{tr('common.yes', { defaultValue: 'Yes' })}</SelectItem>
        <SelectItem value="No">{tr('common.no', { defaultValue: 'No' })}</SelectItem>
      </SelectContent>
    </Select>
  );

   const validateCatalogTab = () => {
  const errors = {};

  const hasDataProductOwnerId = Boolean(String(governanceInfo?.dataProductOwnerEnterpriseId ?? '').trim());
  const hasDataOwnerId = Boolean(String(governanceInfo?.dataOwnerEnterpriseId ?? '').trim());
  const hasDataStewardId = Boolean(String(governanceInfo?.dataStewardEnterpriseId ?? '').trim());

  const hasAnyOwnershipId =
    hasDataProductOwnerId ||
    hasDataOwnerId ||
    hasDataStewardId;

  if (!hasAnyOwnershipId) {
    errors.ownershipIds = tr('ppl.registerActivate.dataproduct.governance.errOwnershipRequired', { defaultValue: 'At least one ownership ID is required (Data Product Owner, Data Owner, or Data Steward).' });
  }

  if (!["Yes", "No"].includes(String(governanceInfo?.credentialed ?? '').trim())) {
    errors.credentialed = tr('ppl.registerActivate.dataproduct.governance.errCredentialedRequired', { defaultValue: 'Credentialed is required (Yes or No).' });
  } else {
    const hasSensitiveData = governanceInfo.sensitiveDataTypes.some(
      (item) => item.trim().toLowerCase() === 'pii'
    );
    if (hasSensitiveData && governanceInfo.credentialed !== 'Yes') {
      errors.credentialed = tr('ppl.registerActivate.dataproduct.governance.errCredentialedPII', { defaultValue: 'Credentialed must be "Yes" when sensitive data types include PII.' });
    }
  }

 if (
  !Array.isArray(governanceInfo.sensitiveDataTypes) ||
  governanceInfo.sensitiveDataTypes.length === 0 ||
  governanceInfo.sensitiveDataTypes.every((item) => !String(item).trim())
) {
  errors.sensitiveDataTypes =
    tr('ppl.registerActivate.dataproduct.governance.errSensitiveRequired', { defaultValue: 'At least one sensitive data type is required.' });
}

  setGovernanceErrors(errors);

  if (Object.keys(errors).some(key => errors[key])) {
    toast({
      title: tr('ppl.registerActivate.dataproduct.governance.errToastTitle', { defaultValue: 'Governance Info has validation errors' }),
      description: tr('ppl.registerActivate.dataproduct.governance.errReviewMessage', { defaultValue: 'Please review field-level messages and try again.' }),
      variant: 'destructive',
    });
    return false;
  }

  return true;
};
  useImperativeHandle(ref, () => ({
    validateGovernanceTab: validateCatalogTab,
    getGovernanceInfo: () => governanceInfo,
  }));
    return(
    <>

<div className="grid gap-4 sm:grid-cols-2">
<div className="space-y-2">
<Label>{tr('ppl.registerActivate.dataproduct.governance.ownerEnterpriseId', { defaultValue: 'DataProduct Owner Enterprise ID' })}</Label>
    <Input
    placeholder={tr('ppl.registerActivate.dataproduct.governance.ownerEnterpriseIdPh', { defaultValue: 'Enter data product owner enterprise ID' })}
    value={governanceInfo.dataProductOwnerEnterpriseId}
  onChange={(e) => { setGovernanceInfo((prev) => ({ ...prev, dataProductOwnerEnterpriseId: e.target.value })); setGovernanceErrors((prev) => ({ ...prev, ownershipIds: "" })); }}
    />
    </div>

        <div className="space-y-2">
    <Label>{tr('ppl.registerActivate.dataproduct.governance.dataOwnerEnterpriseId', { defaultValue: 'Data Owner Enterprise ID' })}</Label>

        <Input
            placeholder={tr('ppl.registerActivate.dataproduct.governance.dataOwnerEnterpriseIdPh', { defaultValue: 'Enter data owner enterprise ID' })}
            value={governanceInfo.dataOwnerEnterpriseId}
            onChange={(e) => { setGovernanceInfo((prev) => ({ ...prev, dataOwnerEnterpriseId: e.target.value })); setGovernanceErrors((prev) => ({ ...prev, ownershipIds: "" })); }}

        />
    </div>

</div>
<div className="grid gap-4 sm:grid-cols-2">
<div className="space-y-2">
      <Label>{tr('ppl.registerActivate.dataproduct.governance.dataStewardEnterpriseId', { defaultValue: 'Data Steward Enterprise ID' })}</Label>
    <Input
    placeholder={tr('ppl.registerActivate.dataproduct.governance.dataStewardEnterpriseIdPh', { defaultValue: 'Enter data steward enterprise ID' })}
    value={governanceInfo.dataStewardEnterpriseId}
        onChange={(e) => { setGovernanceInfo((prev) => ({ ...prev, dataStewardEnterpriseId: e.target.value })); setGovernanceErrors((prev) => ({ ...prev, ownershipIds: "" })); }}
    />
    </div>

        <div className="space-y-2">
        <Label>{tr('ppl.registerActivate.dataproduct.governance.status', { defaultValue: 'Status' })} </Label>

        <Input
            placeholder={tr('ppl.registerActivate.dataproduct.governance.statusPh', { defaultValue: 'Enter status' })}
            value={governanceInfo.status}
            onChange={(e) => { setGovernanceInfo((prev) => ({ ...prev, status: e.target.value })); setGovernanceErrors((prev) => ({ ...prev, status: "" })); }}

        />
        {governanceErrors.status && <p className="text-xs text-destructive">{governanceErrors.status}</p>}
    </div>
</div>
{governanceErrors.ownershipIds && (
  <p className="text-xs text-destructive">{governanceErrors.ownershipIds}</p>
)}
<div className="grid gap-4 sm:grid-cols-2">
  <div className="space-y-2">
    <Label>{tr('ppl.registerActivate.dataproduct.governance.credentialed', { defaultValue: 'Credentialed' })} *</Label>
    <YesNoSelect
      value={governanceInfo.credentialed}
      onChange={(value) => {
        setGovernanceInfo((prev) => ({ ...prev, credentialed: value }));
        setGovernanceErrors((prev) => ({ ...prev, credentialed: "" }));
      }}
    />
    {governanceErrors.credentialed && (
      <p className="text-xs text-destructive">{governanceErrors.credentialed}</p>
    )}
  </div>
  
   <div className="space-y-2">
  <Label>{tr('ppl.registerActivate.dataproduct.governance.sensitiveDataTypes', { defaultValue: 'Sensitive Data Types' })} </Label>

  <Input
    placeholder={tr('ppl.registerActivate.dataproduct.governance.sensitiveDataTypesPh', { defaultValue: 'e.g. PII/NA' })}
    value={sensitiveInputText}
    onChange={(e) => {
      const value = e.target.value;

      // Update UI immediately (fixes backspace issue)
      setSensitiveInputText(value);

      if (value.trim() === "") {
        setGovernanceInfo((prev) => ({
          ...prev,
          sensitiveDataTypes: [],
        }));
      } else {
        setGovernanceInfo((prev) => ({
          ...prev,
          sensitiveDataTypes: value
            .split(",")
            .map((item) => item.trim())
            .filter((item) => item !== ""),
        }));
      }

      setGovernanceErrors((prev) => ({
        ...prev,
        sensitiveDataTypes: "",
      }));
    }}
  />

  {governanceErrors.sensitiveDataTypes && (
    <p className="text-xs text-destructive">
      {governanceErrors.sensitiveDataTypes}
    </p>
  )}
</div>

</div>

                       
    </>
    );
});

export default RegisterDataProductGovernance;