
import React from "react";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useState, forwardRef, useImperativeHandle, useEffect,useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import {DATA_PRODUCT_GOVERNANCE_INFO} from "./RegisterDataProductHelpers";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";


const RegisterDataProductGovernance = forwardRef(({ initialData = null, onDataChange }, ref) => {
  const { toast } = useToast();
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
        <SelectItem value="Yes">Yes</SelectItem>
        <SelectItem value="No">No</SelectItem>
      </SelectContent>
    </Select>
  );

    const validateCatalogTab = () => {
    const errors = {};
    if (!String(governanceInfo?.dataProductOwnerEnterpriseId ?? '').trim()) {
      errors.dataProductOwnerEnterpriseId = 'Data Product Owner Enterprise ID is required.';
    }

    if (!String(governanceInfo?.dataOwnerEnterpriseId ?? '').trim()) {
      errors.dataOwnerEnterpriseId = 'Data Owner Enterprise ID is required.';
    }

    if (!String(governanceInfo?.dataStewardEnterpriseId ?? '').trim()) {
      errors.dataStewardEnterpriseId = 'Data Steward Enterprise ID is required.';
    }

    if (!String(governanceInfo?.status ?? '').trim()) {
      errors.status = 'Status is required.';
    }

    if (!["Yes", "No"].includes(String(governanceInfo?.credentialed ?? '').trim())) {
      errors.credentialed = 'Credentialed is required (Yes or No).';
    }

    if (!governanceInfo.sensitiveDataTypes.length ||
    governanceInfo.sensitiveDataTypes.every((item) => !item.trim())
        ) {
    errors.sensitiveDataTypes = 'Add at least one sensitive data type.';
    }

    setGovernanceErrors(errors);

    if (Object.keys(errors).length > 0) {
      toast({
        title: 'Governance Info has validation errors',
        description: 'Please review field-level messages and try again.',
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
<Label>DataProduct Owner Enterprise ID *</Label>
    <Input
    placeholder="Enter data product owner enterprise ID"
    value={governanceInfo.dataProductOwnerEnterpriseId}
    onChange={(e) => { setGovernanceInfo((prev) => ({ ...prev, dataProductOwnerEnterpriseId: e.target.value })); setGovernanceErrors((prev) => ({ ...prev, dataProductOwnerEnterpriseId: "" })); }}
    />
        {governanceErrors.dataProductOwnerEnterpriseId && <p className="text-xs text-destructive">{governanceErrors.dataProductOwnerEnterpriseId}</p>}
    </div>

        <div className="space-y-2">
        <Label>Data Owner Enterprise ID *</Label>

        <Input
            placeholder="Enter data owner enterprise ID"
            value={governanceInfo.dataOwnerEnterpriseId}
            onChange={(e) => { setGovernanceInfo((prev) => ({ ...prev, dataOwnerEnterpriseId: e.target.value })); setGovernanceErrors((prev) => ({ ...prev, dataOwnerEnterpriseId: "" })); }}

        />
        {governanceErrors.dataOwnerEnterpriseId && <p className="text-xs text-destructive">{governanceErrors.dataOwnerEnterpriseId}</p>}
    </div>

</div>
<div className="grid gap-4 sm:grid-cols-2">
<div className="space-y-2">
<Label>Data Steward Enterprise ID *</Label>
    <Input
    placeholder="Enter data steward enterprise ID"
    value={governanceInfo.dataStewardEnterpriseId}
    onChange={(e) => { setGovernanceInfo((prev) => ({ ...prev, dataStewardEnterpriseId: e.target.value })); setGovernanceErrors((prev) => ({ ...prev, dataStewardEnterpriseId: "" })); }}
    />
        {governanceErrors.dataStewardEnterpriseId && <p className="text-xs text-destructive">{governanceErrors.dataStewardEnterpriseId}</p>}
    </div>

        <div className="space-y-2">
        <Label>Status *</Label>

        <Input
            placeholder="Enter status"
            value={governanceInfo.status}
            onChange={(e) => { setGovernanceInfo((prev) => ({ ...prev, status: e.target.value })); setGovernanceErrors((prev) => ({ ...prev, status: "" })); }}

        />
        {governanceErrors.status && <p className="text-xs text-destructive">{governanceErrors.status}</p>}
    </div>
</div>
<div className="grid gap-4 sm:grid-cols-2">
  <div className="space-y-2">
    <Label>Credentialed *</Label>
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
  <Label>Sensitive Data Types *</Label>

  <Input
    placeholder="e.g. PII, Financial, Health"
    value={sensitiveInputText}
    onChange={(e) => {
      const value = e.target.value;

      // ✅ Update UI immediately (fixes backspace issue)
      setSensitiveInputText(value);

      // ✅ Sync to main state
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