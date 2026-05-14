import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useSelector } from 'react-redux';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { ComplianceConfigSettings } from '../ComplianceConfigSettings';
import { useQuery } from '@apollo/client/react';
import { fetchDepartmentsQuery } from '../../../helpers/GraphQL/Queries';
import { useTranslation } from "react-i18next";


export function ValidationSettings() {
  const [departments, setDepartments] = useState([]);          
  const [selectedDept, setSelectedDept] = useState(null);      
  const [loadError, setLoadError] = useState(null);
  const { t: tr } = useTranslation();
  const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);

  const {
    data: departmentsData,
    error: departmentsError,
    loading: departmentsLoading,
    refetch: refetchDepartments,
  } = useQuery(fetchDepartmentsQuery, { variables: {lang: selectedLanguage}, notifyOnNetworkStatusChange: true });

  useEffect(() => {
    // error from apollo
    if (departmentsError) {
      console.log("the error is", departmentsError);
      setLoadError(
        departmentsError?.message ||
          tr("settings.validation.failedToLoadDepts", {
            defaultValue: "Failed to load departments",
          })
      );
      setDepartments([]);
      return;
    }

    const payload = departmentsData?.fetchDepartments;
    if (!payload) return;

    // backend statusCode/statusMessage check (same as reference)
    if (payload?.statusCode != null && Number(payload.statusCode) !== 200) {
      setLoadError(
        payload?.statusMessage ||
          tr("settings.validation.failedToLoadDepts", {
            defaultValue: "Failed to load departments",
          })
      );
      setDepartments([]);
      return;
    }

    const list = Array.isArray(payload?.data)
      ? payload.data
          .filter(d => d?.isActive) // keep only active (remove if you want all)
          .map(d => ({
            id: d.departmentId,
            name: d.departmentName,
          }))
      : [];

    setDepartments(list);
    setLoadError(null);

    // select first one once
    setSelectedDept(prev => prev || list[0] || null);
  }, [departmentsData, departmentsError, tr]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="fmt-4 text-[15px] font-semibold leading-[1.2] md:text-[17px] text-foreground flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[var(--brand-primary)]" />
            {tr("settings.validation.title", { defaultValue: "Validation Configuration" })}
          </CardTitle>
          <CardDescription>
            {tr("settings.validation.subtitle", {
              defaultValue: "Configure validation checks per department for source code agent registration. Each department can have its own set of validation rules.",
            })}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label className="text-xs font-medium">{tr("settings.validation.selectDept", { defaultValue: "Select Department" })}</Label>

            {departmentsLoading && (
              <p className="text-xs text-muted-foreground">{tr("settings.validation.loadingDepts", { defaultValue: "Loading departments..." })}</p>
            )}

            {!departmentsLoading && loadError && (
              <p className="text-xs text-destructive">
                {loadError}{' '}
                <button
                  type="button"
                  className="underline"
                  onClick={() => refetchDepartments()}
                >
                  {tr("common.tryAgain", { defaultValue: "Try again" })}
                </button>
              </p>
            )}

            {!departmentsLoading && !loadError && (
              <div className="flex flex-wrap gap-2">
                {departments.map(dept => (
                  <button
                    key={dept.id}
                    onClick={() => setSelectedDept(dept)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                      selectedDept?.id === dept.id
                        ? 'border-primary bg-primary/10 text-primary ring-1 ring-primary/30'
                        : 'border-border bg-muted/20 text-muted-foreground hover:border-primary/40 hover:bg-muted/40'
                    }`}
                  >
                    {dept.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Separator />

          <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 mb-2">
            <p className="text-xs font-semibold text-foreground">
              {tr("settings.validation.showingRulesFor", { defaultValue: "Showing validation rules for:" })}{' '}
              <span className="text-primary">{selectedDept?.name || '-'}</span>
            </p>
          </div>
        </CardContent>
      </Card>

      {/* pass department name (or change to id if needed) */}
      <ComplianceConfigSettings department={selectedDept?.name || ''}
      departmentId={selectedDept?.id}
       />
    </div>
  );
}