import React from "react";
import { Separator } from '@/components/ui/separator';
import { AudienceSelector } from './AudienceSelector';
import { ComplianceCheckList } from './ComplianceCheckList';

export function AudienceComplianceSection({ audience, onAudienceChange }) {
  return (
    <div className="space-y-6">
      <AudienceSelector audience={audience} onAudienceChange={onAudienceChange} />
      {audience && (<><Separator /><ComplianceCheckList audience={audience} /></>)}
    </div>
  );
}
