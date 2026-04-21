import * as React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { useLazyQuery, useMutation, useQuery } from '@apollo/client/react';
import {
  Building2,
  Eye,
  Settings2,
  Plus,
  ChevronDown,
  Briefcase,
  Save,
} from 'lucide-react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { useTranslation } from 'react-i18next';
import {
  fetchDepartmentsQuery,
  fetchDepartmentCatalogQuery,
} from '../../../helpers/GraphQL/Queries';
import { UpdateDepartmentCatalog, CreateGroup } from '../../../helpers/GraphQL/Mutations';

export function DepartmentSettings({
  catalogConfig,
  setCatalogConfig,
  deptCatalogAccess,
  setDeptCatalogAccess,
  settings,
  setSettings,
}) {
  const [addingDept, setAddingDept] = useState(false);
  const [newDeptName, setNewDeptName] = useState('');
  const [selectedDepartmentId, setSelectedDepartmentId] = useState('');
  const [isCatalogExpanded, setIsCatalogExpanded] = useState(true);
  const [editableCatalogs, setEditableCatalogs] = useState([]);
  const [deptMessage, setDeptMessage] = useState('');
  const [deptMessageType, setDeptMessageType] = useState('');
  const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);
  const { t: tr } = useTranslation();


  const {data: departmentsResponse,loading: departmentsLoading,refetch: refetchDepartments,} = useQuery(fetchDepartmentsQuery, {variables: {lang: selectedLanguage}, fetchPolicy: 'network-only',});

  const [
    getDepartmentCatalog,
    { data: departmentCatalogResponse, loading: departmentCatalogLoading },
  ] = useLazyQuery(fetchDepartmentCatalogQuery, {
    fetchPolicy: 'network-only',
  });

  const [createGroupMutation, { loading: createGroupLoading }] = useMutation(CreateGroup, {
  onCompleted: async (response) => {
    const result = response?.createGroup;

    if (result) {
      setDeptMessage(typeof result === 'string' ? result : 'Department created successfully!');
      setDeptMessageType('success');
      setNewDeptName('');
      setAddingDept(false);

      await refetchDepartments();

      setTimeout(() => {
        setDeptMessage('');
        setDeptMessageType('');
      }, 3000);
    } else {
      setDeptMessage('Failed to create department');
      setDeptMessageType('error');
    }
  },
  onError: (error) => {
    console.error('Failed to create department:', error);
    setDeptMessage(error?.message || 'An error occurred');
    setDeptMessageType('error');
  },
});

  const [updateDepartmentCatalog, { loading: saveLoading }] = useMutation(
    UpdateDepartmentCatalog,
    {
      onCompleted: (response) => {
        console.log('Department catalog updated:', response);
        getDepartmentCatalog({
          variables: { departmentId: Number(selectedDepartmentId) },
        });
      },
      onError: (error) => {
        console.error('Failed to update department catalog:', error);
      },
    }
  );

  const departments = useMemo(() => {
    return departmentsResponse?.fetchDepartments?.data?.filter((dept) => dept?.isActive) || [];
  }, [departmentsResponse]);

  const selectedDepartmentData = departmentCatalogResponse?.fetchDepartmentCatalog?.data || null;
  const selectedDepartmentCatalogs = selectedDepartmentData?.catalogs || [];

  useEffect(() => {
    if (departments.length > 0 && !selectedDepartmentId) {
      const firstDepartmentId = String(departments[0].departmentId);
      setSelectedDepartmentId(firstDepartmentId);
      getDepartmentCatalog({
        variables: { departmentId: Number(firstDepartmentId) },
      });
    }
  }, [departments, selectedDepartmentId, getDepartmentCatalog]);

  useEffect(() => {
    setEditableCatalogs(selectedDepartmentCatalogs);
  }, [selectedDepartmentCatalogs]);

  const handleDepartmentChange = (value) => {
    setSelectedDepartmentId(value);
    setIsCatalogExpanded(true);

    getDepartmentCatalog({
      variables: { departmentId: Number(value) },
    });
  };

  const addDepartment = async () => {
    const trimmed = newDeptName.trim();
    if (!trimmed || createGroupLoading) return;

    try {
      await createGroupMutation({
        variables: {
          groupName: trimmed,
        },
      });
    } catch (error) {
      console.error('Error creating department:', error);
    }
  };

  const deleteDepartment = (deptKey) => {
    setCatalogConfig((prev) =>
      prev.map((s) =>
        s.key === 'functions'
          ? { ...s, items: s.items.filter((i) => i.key !== deptKey) }
          : s
      )
    );

    setDeptCatalogAccess((prev) => {
      const { [deptKey]: removed, ...rest } = prev;
      return rest;
    });
  };

  const toggleDeptCatalogAccess = (catalogId) => {
    setEditableCatalogs((prev) =>
      prev.map((catalog) =>
        String(catalog.catalogId) === String(catalogId)
          ? { ...catalog, isActive: !catalog.isActive }
          : catalog
      )
    );
  };

  const handleSaveDepartmentSettings = async () => {
    if (!selectedDepartmentId || editableCatalogs.length === 0) return;

    try {
      await updateDepartmentCatalog({
        variables: {
          input: {
            departmentId: Number(selectedDepartmentId),
            catalogs: editableCatalogs.map((catalog) => ({
              catalogId: Number(catalog.catalogId),
              isActive: Boolean(catalog.isActive),
            })),
          },
        },
      });
    } catch (error) {
      console.error(error);
    }
  };

  const hasChanges =
    JSON.stringify(
      selectedDepartmentCatalogs.map((catalog) => ({
        catalogId: catalog.catalogId,
        isActive: catalog.isActive,
      }))
    ) !==
    JSON.stringify(
      editableCatalogs.map((catalog) => ({
        catalogId: catalog.catalogId,
        isActive: catalog.isActive,
      }))
    );

  const activeCatalogCount = editableCatalogs.filter((catalog) => catalog?.isActive).length;
  const totalCatalogCount = editableCatalogs.length;

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="fmt-4 text-[15px] font-semibold leading-[1.2] md:text-[17px] text-foreground flex items-center gap-2">
            <Building2 className=" text-[#4ebdc7]" />
            {tr('settings.departments.title', { defaultValue: 'Department Configuration' })}
          </CardTitle>
          <CardDescription>
            {tr('settings.departments.subtitle', {
              defaultValue: 'Define departments and control which catalog sections each department can access',
            })}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="defaultDept">
              {tr('settings.departments.defaultDept', { defaultValue: 'Default Department' })}
            </Label>

            <Select
              value={selectedDepartmentId}
              onValueChange={handleDepartmentChange}
              disabled={departmentsLoading}
            >
              <SelectTrigger className="bg-background focus:ring-0 focus:border-gray-300">
                <SelectValue
                  placeholder={tr('settings.departments.selectDept', {
                    defaultValue: 'Select department',
                  })}
                />
              </SelectTrigger>

              <SelectContent
                position="popper"
                side="bottom"
                align="start"
                sideOffset={4}
                className="z-50 bg-card"
              >
                {departments.map((dept) => (
                  <SelectItem key={dept.departmentId} value={String(dept.departmentId)}>
                    {dept.departmentName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Separator />

          <div className="space-y-2">
            <Label className="text-sm font-medium">
              {tr('settings.departments.activeDepts', { defaultValue: 'Active Departments' })}
            </Label>

            <div className="grid grid-cols-2 gap-2">
              {departments.map((dept) => (
                <div
                  key={dept.departmentId}
                  className="group flex items-center justify-between rounded-lg border border-border bg-muted/20 p-2.5"
                >
                  <div className="flex items-center gap-2">
                    <Briefcase className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-xs font-medium text-foreground">
                      {dept.departmentName}
                    </span>
                  </div>

                  <button
                    onClick={() => deleteDepartment(String(dept.departmentId))}
                    className="p-0.5 text-destructive opacity-0 transition-opacity group-hover:opacity-100 hover:text-destructive/80"
                    title={tr('settings.departments.deleteDept', { defaultValue: 'Delete department' })}
                    disabled
                    style={{ cursor: 'not-allowed' }}
                  >
                    <Plus className="h-3 w-3 rotate-45" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {addingDept ? (
            <div className="space-y-2">
              {deptMessage && (
                <div
                  className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                    deptMessageType === 'success'
                      ? 'border-green-200 bg-green-50 text-green-700'
                      : 'border-red-200 bg-red-50 text-red-700'
                  }`}
                >
                  {deptMessage}
                </div>
              )}
              <div className="flex items-center gap-2">
                <Input
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  placeholder={tr('settings.departments.enterDeptName', {
                    defaultValue: 'Enter department name...',
                  })}
                  className="h-8 text-xs focus:ring-0 focus:border-gray-300"
                  onKeyDown={(e) => e.key === 'Enter' && addDepartment()}
                  autoFocus
                  maxLength={40}
                  disabled={createGroupLoading}
                />

                <Button
                  size="sm"
                  variant="default"
                  className="h-8 px-3 text-xs bg-[#4ebdc7] hover:bg-[#4ebdc7]/80"
                  onClick={addDepartment}
                  disabled={!newDeptName.trim() || createGroupLoading}
                >
                  {createGroupLoading
                    ? tr('common.adding', { defaultValue: 'Adding...' })
                    : tr('common.add', { defaultValue: 'Add' })}
                </Button>

                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 px-2 text-xs"
                  onClick={() => {
                    setAddingDept(false);
                    setNewDeptName('');
                    setDeptMessage('');
                    setDeptMessageType('');
                  }}
                  disabled={createGroupLoading}
                >
                  {tr('common.cancel', { defaultValue: 'Cancel' })}
                </Button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setAddingDept(true)}
              className="flex items-center gap-1.5 text-xs text-[#4ebdc7] transition-colors hover:text-[#4ebdc7]/80"
            >
              <Plus className="h-3.5 w-3.5" />
              {tr('settings.departments.addDept', { defaultValue: 'Add Department' })}
            </button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="fmt-4 text-[15px] font-semibold leading-[1.2] md:text-[17px] text-foreground flex items-center gap-2">
            <Eye className="h-5 w-5 text-[#4ebdc7]" />
            {tr('settings.departments.catalogAccessTitle', {
              defaultValue: 'Department Catalog Access',
            })}
          </CardTitle>
          <CardDescription>
            {tr('settings.departments.catalogAccessSubtitle', {
              defaultValue: 'Control which catalog sections are visible to each department in the marketplace',
            })}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {!selectedDepartmentId ? (
            <p className="mt-4 min-h-[58px] text-[12px] leading-[1.5] line-clamp-2 text-[#4b5563]">
              {tr('settings.departments.selectDept', { defaultValue: 'Select department' })}
            </p>
          ) : departmentCatalogLoading ? (
            <p className="mt-4 min-h-[58px] text-[12px] leading-[1.5] line-clamp-2 text-[#4b5563]">Loading catalog access...</p>
          ) : !selectedDepartmentData ? (
            <p className="mt-4 min-h-[58px] text-[12px] leading-[1.5] line-clamp-2 text-[#4b5563]">No catalog access data found.</p>
          ) : (
            <div className="overflow-hidden rounded-xl border border-border">
              <button
                onClick={() => setIsCatalogExpanded((prev) => !prev)}
                className="flex w-full items-center justify-between p-4 transition-colors hover:bg-muted/30"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                    <Briefcase className="h-4 w-4 text-primary" />
                  </div>

                  <div className="text-left">
                    <p className="text-sm font-semibold text-foreground">
                      {selectedDepartmentData.departmentName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {tr('settings.departments.catalogAccessCount', {
                        defaultValue: 'Access to {{enabled}} of {{total}} catalog sections',
                        enabled: activeCatalogCount,
                        total: totalCatalogCount,
                      })}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Badge variant="secondary" className="text-xs">
                    {activeCatalogCount}/{totalCatalogCount}
                  </Badge>
                  <ChevronDown
                    className={`h-4 w-4 text-muted-foreground transition-transform ${
                      isCatalogExpanded ? '' : '-rotate-90'
                    }`}
                  />
                </div>
              </button>

              {isCatalogExpanded && (
                <div className="space-y-2 border-t border-border px-4 pb-4 pt-3">
                  <div className="grid grid-cols-2 gap-2">
                    {editableCatalogs.map((catalog) => {
                      const isEnabled = catalog?.isActive ?? false;

                      return (
                        <div
                          key={catalog.catalogId}
                          className={`flex items-center justify-between rounded-lg border p-3 transition-colors ${
                            isEnabled
                              ? 'border-primary/30 bg-primary/5'
                              : 'border-border bg-muted/20 opacity-60'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <Briefcase className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <p className="text-xs font-medium text-foreground">
                                {catalog.catalogName}
                              </p>
                              <p className="text-[10px] text-muted-foreground">
                                {catalog.catalogDescription}
                              </p>
                            </div>
                          </div>

                          <Switch
                            checked={isEnabled}
                            onCheckedChange={() => toggleDeptCatalogAccess(catalog.catalogId)}
                            className="scale-75 data-[state=checked]:bg-[#4ebdc7]"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="fmt-4 text-[15px] font-semibold leading-[1.2] md:text-[17px] text-foreground flex items-center gap-2">
            <Settings2 className="h-5 w-5 text-[#4ebdc7]" />
            {tr('settings.departments.workflowTitle', { defaultValue: 'Workflow Settings' })}
          </CardTitle>
          <CardDescription>
            {tr('settings.departments.workflowSubtitle', {
              defaultValue: 'Configure approval and validation workflows for departments',
            })}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>
                {tr('settings.departments.requireApproval.label', {
                  defaultValue: 'Require Approval for New Assets',
                })}
              </Label>
              <p className="text-sm text-muted-foreground">
                {tr('settings.departments.requireApproval.help', {
                  defaultValue: 'All new submissions require manual approval',
                })}
              </p>
            </div>
            <div title="Coming soon" style={{ opacity: 0.5, cursor: 'not-allowed' }}>
              <Switch
                checked={settings.requireApproval}
                onCheckedChange={(checked) =>
                  setSettings({ ...settings, requireApproval: checked })
                }
                disabled
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>
                {tr('settings.departments.autoValidation.label', {
                  defaultValue: 'Automatic Validation',
                })}
              </Label>
              <p className="text-sm text-muted-foreground">
                {tr('settings.departments.autoValidation.help', {
                  defaultValue: 'Run automated validation on submission',
                })}
              </p>
            </div>
            <div title="Coming soon" style={{ opacity: 0.5, cursor: 'not-allowed' }}>
              <Switch
                checked={settings.autoValidation}
                onCheckedChange={(checked) =>
                  setSettings({ ...settings, autoValidation: checked })
                }
                disabled
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>
                {tr('settings.departments.enforceCompliance.label', {
                  defaultValue: 'Enforce Compliance',
                })}
              </Label>
              <p className="text-sm text-muted-foreground">
                {tr('settings.departments.enforceCompliance.help', {
                  defaultValue: 'Block assets that fail compliance checks',
                })}
              </p>
            </div>
            <div title="Coming soon" style={{ opacity: 0.5, cursor: 'not-allowed' }}>
              <Switch
                checked={settings.enforceCompliance}
                onCheckedChange={(checked) =>
                  setSettings({ ...settings, enforceCompliance: checked })
                }
                disabled
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          className="gap-2 bg-[#4ebdc7] hover:bg-[#4ebdc7]/80"
          onClick={handleSaveDepartmentSettings}
          disabled={!hasChanges || saveLoading || departmentCatalogLoading}
        >
          <Save className="h-4 w-4" />
          {saveLoading ? 'Saving...' : tr("settings.departments.save", { defaultValue: "Save Department Settings" })}
        </Button>
      </div>
    </>
  );
}