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
  Users,
  Database,
  Zap,
  BarChart3,
  Shield,
  DollarSign,
  Tag,
  BookOpen,
  FileText,
  Video,
  Image,
  MessageSquare,
  Type,
  BadgeCheck,
  ArrowRightLeft,
  Link2,
  Hash,
  CreditCard,
  Star,
  Bot,
} from 'lucide-react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Badge as BadgeUI } from '@/components/ui/badge';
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

const ICON_MAP = {
  Users,
  Database,
  Zap,
  BarChart3,
  Shield,
  DollarSign,
  Tag,
  BookOpen,
  FileText,
  Video,
  Image,
  MessageSquare,
  Badge: BadgeCheck,
  Type,
  BadgeCheck,
  ArrowRightLeft,
  Link2,
  Hash,
  CreditCard,
  Star,
  Briefcase,
  Bot,
  Building2,
  Eye,
  Settings2,
  Plus,
};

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

  const {
    data: departmentsResponse,
    loading: departmentsLoading,
    refetch: refetchDepartments,
  } = useQuery(fetchDepartmentsQuery, {
    variables: { lang: selectedLanguage },
    fetchPolicy: 'network-only',
  });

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
      prev.map((section) =>
        section.key === 'functions'
          ? { ...section, items: section.items.filter((item) => item.key !== deptKey) }
          : section
      )
    );

    setDeptCatalogAccess((prev) => {
      const { [deptKey]: removed, ...rest } = prev;
      return rest;
    });
  };

  const toggleDeptCatalogAccess = (catalogId, catalogDataId) => {
    setEditableCatalogs((prev) =>
      prev.map((catalog) =>
        String(catalog.catalogId) === String(catalogId)
          ? {
              ...catalog,
              catalogItems: catalog.catalogItems.map((item) =>
                String(item.catalogDataId) === String(catalogDataId)
                  ? { ...item, isActive: !item.isActive }
                  : item
              ),
            }
          : catalog
      )
    );
  };

  const toggleAllCatalogItems = (catalogId) => {
    setEditableCatalogs((prev) =>
      prev.map((catalog) => {
        if (String(catalog.catalogId) === String(catalogId)) {
          const anyItemsActive = catalog.catalogItems.some((item) => item.isActive);

          return {
            ...catalog,
            catalogItems: catalog.catalogItems.map((item) => ({
              ...item,
              isActive: !anyItemsActive,
            })),
          };
        }

        return catalog;
      })
    );
  };

  const handleSaveDepartmentSettings = async () => {
    if (!selectedDepartmentId || editableCatalogs.length === 0) return;

    const catalogItems = [];
    editableCatalogs.forEach((catalog) => {
      if (catalog.catalogItems?.length > 0) {
        catalog.catalogItems.forEach((item) => {
          catalogItems.push({
            catalogId: Number(catalog.catalogId),
            catalogDataId: Number(item.catalogDataId),
            isActive: Boolean(item.isActive),
          });
        });
      }
    });

    try {
      await updateDepartmentCatalog({
        variables: {
          input: {
            departmentId: Number(selectedDepartmentId),
            catalogItems,
          },
        },
      });
    } catch (error) {
      console.error(error);
    }
  };

  const hasChanges = useMemo(() => {
    const getItemsArray = (catalogs) => {
      const items = [];

      catalogs.forEach((catalog) => {
        if (catalog.catalogItems) {
          catalog.catalogItems.forEach((item) => {
            items.push({
              catalogId: catalog.catalogId,
              catalogDataId: item.catalogDataId,
              isActive: item.isActive,
            });
          });
        }
      });

      return JSON.stringify(items);
    };

    return getItemsArray(selectedDepartmentCatalogs) !== getItemsArray(editableCatalogs);
  }, [selectedDepartmentCatalogs, editableCatalogs]);

  const activeCatalogCount = editableCatalogs.reduce((count, catalog) => {
    if (catalog.catalogItems) {
      return count + catalog.catalogItems.filter((item) => item?.isActive).length;
    }
    return count;
  }, 0);

  const totalCatalogCount = editableCatalogs.reduce((count, catalog) => {
    if (catalog.catalogItems) {
      return count + catalog.catalogItems.length;
    }
    return count;
  }, 0);

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="fmt-4 flex items-center gap-2 text-[15px] font-semibold leading-[1.2] text-foreground md:text-[17px]">
            <Building2 className="text-[var(--brand-primary)]" />
            {tr('settings.departments.title', { defaultValue: 'Department Configuration' })}
          </CardTitle>
          <CardDescription>
            {tr('settings.departments.subtitle', {
              defaultValue:
                'Define departments and control which catalog sections each department can access',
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
              <SelectTrigger className="bg-background focus:border-gray-300 focus:ring-0">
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
                    type="button"
                    onClick={() => deleteDepartment(String(dept.departmentId))}
                    className="p-0.5 text-destructive opacity-0 transition-opacity group-hover:opacity-100 hover:text-destructive/80 focus:outline-none focus:ring-0"
                    title={tr('settings.departments.deleteDept', {
                      defaultValue: 'Delete department',
                    })}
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
                  className="h-8 text-xs focus:border-gray-300 focus:ring-0"
                  onKeyDown={(e) => e.key === 'Enter' && addDepartment()}
                  autoFocus
                  maxLength={40}
                  disabled={createGroupLoading}
                />

                <Button
                  size="sm"
                  variant="default"
                  className="h-8 bg-[var(--brand-primary)] px-3 text-xs hover:opacity-80"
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
              type="button"
              onClick={() => setAddingDept(true)}
              className="flex items-center gap-1.5 text-xs text-[var(--brand-primary)] transition-colors hover:opacity-80 focus:outline-none focus:ring-0"
            >
              <Plus className="h-3.5 w-3.5" />
              {tr('settings.departments.addDept', { defaultValue: 'Add Department' })}
            </button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="fmt-4 flex items-center gap-2 text-[15px] font-semibold leading-[1.2] text-foreground md:text-[17px]">
            <Eye className="h-5 w-5 text-[var(--brand-primary)]" />
            {tr('settings.departments.catalogAccessTitle', {
              defaultValue: 'Department Catalog Access',
            })}
          </CardTitle>
          <CardDescription>
            {tr('settings.departments.catalogAccessSubtitle', {
              defaultValue:
                'Control which catalog sections are visible to each department in the marketplace',
            })}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {!selectedDepartmentId ? (
            <p className="mt-4 min-h-[58px] line-clamp-2 text-[12px] leading-[1.5] text-[#4b5563]">
              {tr('settings.departments.selectDept', { defaultValue: 'Select department' })}
            </p>
          ) : departmentCatalogLoading ? (
            <p className="mt-4 min-h-[58px] line-clamp-2 text-[12px] leading-[1.5] text-[#4b5563]">
              Loading catalog access...
            </p>
          ) : !selectedDepartmentData ? (
            <p className="mt-4 min-h-[58px] line-clamp-2 text-[12px] leading-[1.5] text-[#4b5563]">
              No catalog access data found.
            </p>
          ) : (
            <div className="overflow-hidden rounded-xl border border-border">
              <button
                type="button"
                onClick={() => setIsCatalogExpanded((prev) => !prev)}
                className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-muted/30 focus:outline-none focus:ring-0"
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
                  <BadgeUI variant="secondary" className="text-xs">
                    {activeCatalogCount}/{totalCatalogCount}
                  </BadgeUI>

                  <ChevronDown
                    className={`h-4 w-4 text-muted-foreground transition-transform ${
                      isCatalogExpanded ? '' : '-rotate-90'
                    }`}
                  />
                </div>
              </button>

              {isCatalogExpanded && (
                <div className="space-y-4 border-t border-border px-4 pb-4 pt-3">
                  {editableCatalogs.map((catalog, index) => {
                    const catalogItemsActive =
                      catalog.catalogItems?.filter((item) => item?.isActive).length || 0;
                    const totalCatalogItems = catalog.catalogItems?.length || 0;
                    const anyCatalogItemsActive = catalogItemsActive > 0;

                    return (
                      <div key={catalog.catalogId} className="space-y-2">
                        <div className="mb-3 flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-foreground">
                              {catalog.catalogName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {catalog.catalogDescription}
                            </p>
                          </div>

                          <Switch
                            checked={anyCatalogItemsActive}
                            onCheckedChange={() => toggleAllCatalogItems(catalog.catalogId)}
                            aria-label={`Toggle all items in ${catalog.catalogName}`}
                            className="data-[state=checked]:bg-[var(--brand-primary)]"
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                          {catalog.catalogItems && catalog.catalogItems.length > 0 ? (
                            catalog.catalogItems.map((item) => {
                              const isEnabled = item?.isActive ?? false;
                              const IconComponent = ICON_MAP[item.icon] || Users;

                              return (
                                <div
                                  key={item.catalogDataId}
                                  className={`group flex items-center justify-between rounded-lg border p-2.5 transition-colors ${
                                    isEnabled
                                      ? 'border-primary/30 bg-primary/5'
                                      : 'border-border bg-muted/20 opacity-60'
                                  }`}
                                >
                                  <div className="flex min-w-0 items-center gap-2">
                                    <IconComponent className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                    <span className="truncate text-xs font-medium text-foreground">
                                      {item.catalogDataName}
                                    </span>
                                  </div>

                                  <Switch
                                    checked={isEnabled}
                                    onCheckedChange={() =>
                                      toggleDeptCatalogAccess(
                                        catalog.catalogId,
                                        item.catalogDataId
                                      )
                                    }
                                    className="scale-75 data-[state=checked]:bg-[var(--brand-primary)]"
                                  />
                                </div>
                              );
                            })
                          ) : (
                            <p className="col-span-2 text-xs text-muted-foreground">
                              No catalog items available
                            </p>
                          )}
                        </div>

                        {index < editableCatalogs.length - 1 && <Separator className="mt-4" />}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="fmt-4 flex items-center gap-2 text-[15px] font-semibold leading-[1.2] text-foreground md:text-[17px]">
            <Settings2 className="h-5 w-5 text-[var(--brand-primary)]" />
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
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex items-center">
                  <Switch
                    checked={settings.requireApproval}
                    disabled
                    onCheckedChange={(checked) =>
                      setSettings({ ...settings, requireApproval: checked })
                    }
                    className="data-[state=checked]:bg-[var(--brand-primary)]"
                  />
                </span>
              </TooltipTrigger>
              <TooltipContent side="top" align="start" className="text-xs">
                Coming soon
              </TooltipContent>
            </Tooltip>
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
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex items-center">
                  <Switch
                    checked={settings.autoValidation}
                    disabled
                    onCheckedChange={(checked) =>
                      setSettings({ ...settings, autoValidation: checked })
                    }
                    className="data-[state=checked]:bg-[var(--brand-primary)]"
                  />
                </span>
              </TooltipTrigger>
              <TooltipContent side="top" align="start" className="text-xs">
                Coming soon
              </TooltipContent>
            </Tooltip>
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
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex items-center">
                  <Switch
                    checked={settings.enforceCompliance}
                    disabled
                    onCheckedChange={(checked) =>
                      setSettings({ ...settings, enforceCompliance: checked })
                    }
                    className="data-[state=checked]:bg-[var(--brand-primary)]"
                  />
                </span>
              </TooltipTrigger>
              <TooltipContent side="top" align="start" className="text-xs">
                Coming soon
              </TooltipContent>
            </Tooltip>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          className="cursor-pointer gap-2 bg-[var(--brand-primary)] hover:opacity-80"
          onClick={handleSaveDepartmentSettings}
           disabled={saveLoading || !selectedDepartmentId || editableCatalogs.length === 0}

        >
          <Save className="h-4 w-4" />
          {saveLoading
            ? 'Saving...'
            : tr('settings.departments.save', {
                defaultValue: 'Save Department Settings',
              })}
        </Button>
      </div>
    </>
  );
}