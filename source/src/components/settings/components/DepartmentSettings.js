import * as React from 'react';
import { useState } from 'react';
import { 
  Building2, Eye, Settings2, Plus, ChevronDown,
  Briefcase, Users, Monitor, DollarSign, Zap, Shield,Save
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { useTranslation } from "react-i18next";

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
  const [expandedDept, setExpandedDept] = useState(null);
  const { t: tr } = useTranslation();
  const comingSoonTitle = String(
    tr("ppl.registerActivate.modes.comingSoon", { defaultValue: "Coming soon..." })
  ).replace(/\s*(?:\.\.\.|…)\s*$/, "");

  const addDepartment = () => {
    const trimmed = newDeptName.trim();
    if (!trimmed) return;
    const funcSection = catalogConfig.find(s => s.key === 'functions');
    if (funcSection?.items.some(i => i.key === trimmed)) return;
    setCatalogConfig(prev => prev.map(s =>
      s.key === 'functions'
        ? { ...s, items: [...s.items, { key: trimmed, label: trimmed, icon: Briefcase }] }
        : s
    ));
    const sections = catalogConfig.filter(s => s.key !== 'functions');
    setDeptCatalogAccess(prev => ({
      ...prev,
      [trimmed]: Object.fromEntries(sections.map(s => [s.key, true])),
    }));
    setNewDeptName('');
    setAddingDept(false);
  };

  const deleteDepartment = (deptKey) => {
    setCatalogConfig(prev => prev.map(s =>
      s.key === 'functions'
        ? { ...s, items: s.items.filter(i => i.key !== deptKey) }
        : s
    ));
    setDeptCatalogAccess(prev => {
      const { [deptKey]: _, ...rest } = prev;
      return rest;
    });
  };

  const toggleDeptCatalogAccess = (deptKey, sectionKey) => {
    setDeptCatalogAccess(prev => ({
      ...prev,
      [deptKey]: { ...prev[deptKey], [sectionKey]: !(prev[deptKey]?.[sectionKey] ?? true) },
    }));
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            {tr("settings.departments.title", { defaultValue: "Department Configuration" })}
          </CardTitle>
          <CardDescription>
            {tr("settings.departments.subtitle", {
              defaultValue: "Define departments and control which catalog sections each department can access",
            })}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="defaultDept">{tr("settings.departments.defaultDept", { defaultValue: "Default Department" })}</Label>
            <div title={comingSoonTitle} style={{ opacity: 0.5, cursor: "not-allowed" }}>
              <Select disabled>
                <SelectTrigger className="bg-background">
                  <SelectValue placeholder={tr("settings.departments.selectDept", { defaultValue: "Select department" })} />
                </SelectTrigger>
                <SelectContent className="bg-card">
                  {(catalogConfig.find(s => s.key === 'functions')?.items || []).map(dept => (
                    <SelectItem key={dept.key} value={dept.key.toLowerCase()}>{dept.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <Label className="text-sm font-medium">{tr("settings.departments.activeDepts", { defaultValue: "Active Departments" })}</Label>
            <div className="grid grid-cols-2 gap-2">
              {(catalogConfig.find(s => s.key === 'functions')?.items || []).map(dept => (
                <div key={dept.key}
                  className="flex items-center justify-between p-2.5 rounded-lg border border-border bg-muted/20 group">
                  <div className="flex items-center gap-2">
                    <dept.icon className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-xs font-medium text-foreground">{dept.label}</span>
                  </div>
                  <button
                    onClick={() => deleteDepartment(dept.key)}
                    className="opacity-0 group-hover:opacity-100 text-destructive hover:text-destructive/80 transition-opacity p-0.5"
                    title={tr("settings.departments.deleteDept", { defaultValue: "Delete department" })}
                    disabled
                    style={{ cursor: "not-allowed" }}
                  >
                    <Plus className="h-3 w-3 rotate-45" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {addingDept ? (
            <div className="flex items-center gap-2">
              <Input
                value={newDeptName}
                onChange={(e) => setNewDeptName(e.target.value)}
                placeholder={tr("settings.departments.enterDeptName", { defaultValue: "Enter department name..." })}
                className="h-8 text-xs"
                onKeyDown={(e) => e.key === 'Enter' && addDepartment()}
                autoFocus
                maxLength={40}
                disabled
                style={{ opacity: 0.5, cursor: "not-allowed" }}
              />
              <Button
                size="sm"
                variant="default"
                className="h-8 text-xs px-3"
                onClick={addDepartment}
                disabled
                style={{ opacity: 0.5, cursor: "not-allowed" }}
                title={comingSoonTitle}
              >
                {tr("common.add", { defaultValue: "Add" })}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 text-xs px-2"
                onClick={() => {
                  setAddingDept(false);
                  setNewDeptName('');
                }}
                disabled
                style={{ opacity: 0.5, cursor: "not-allowed" }}
                title={comingSoonTitle}
              >
                {tr("common.cancel", { defaultValue: "Cancel" })}
              </Button>
            </div>
          ) : (
            <button
              onClick={() => setAddingDept(true)}
              className="flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 transition-colors"
              disabled
              style={{ opacity: 0.5, cursor: "not-allowed" }}
              title={comingSoonTitle}
            >
              <Plus className="h-3.5 w-3.5" />
              {tr("settings.departments.addDept", { defaultValue: "Add Department" })}
            </button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5" />
            {tr("settings.departments.catalogAccessTitle", { defaultValue: "Department Catalog Access" })}
          </CardTitle>
          <CardDescription>
            {tr("settings.departments.catalogAccessSubtitle", {
              defaultValue: "Control which catalog sections are visible to each department in the marketplace",
            })}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {(catalogConfig.find(s => s.key === 'functions')?.items || []).map(dept => {
            const deptAccess = deptCatalogAccess[dept.key] || {};
            const accessibleCount = Object.values(deptAccess).filter(Boolean).length;
            const totalSections = catalogConfig.filter(s => s.key !== 'functions').length;
            return (
              <div key={dept.key} className="rounded-xl border border-border overflow-hidden">
                <button
                  onClick={() => setExpandedDept(expandedDept === dept.key ? null : dept.key)}
                  className="w-full flex items-center justify-between p-4 hover:bg-muted/30 transition-colors"
                  disabled
                  style={{ opacity: 0.5, cursor: "not-allowed" }}
                  title={comingSoonTitle}
                >
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                      <dept.icon className="h-4 w-4 text-primary" />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-semibold text-foreground">{dept.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {tr("settings.departments.catalogAccessCount", {
                          defaultValue: "Access to {{enabled}} of {{total}} catalog sections",
                          enabled: accessibleCount,
                          total: totalSections,
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="secondary" className="text-xs">{accessibleCount}/{totalSections}</Badge>
                    <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${expandedDept === dept.key ? '' : '-rotate-90'}`} />
                  </div>
                </button>
                {expandedDept === dept.key && (
                  <div className="border-t border-border px-4 pb-4 pt-3 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      {catalogConfig.filter(s => s.key !== 'functions').map(section => {
                        const isEnabled = deptAccess[section.key] ?? true;
                        const SIcon = section.icon;
                        return (
                          <div key={section.key}
                            className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                              isEnabled ? 'border-primary/30 bg-primary/5' : 'border-border bg-muted/20 opacity-60'
                            }`}>
                            <div className="flex items-center gap-2.5">
                              <SIcon className="h-4 w-4 text-muted-foreground" />
                              <div>
                                <p className="text-xs font-medium text-foreground">{section.title}</p>
                                <p className="text-[10px] text-muted-foreground">{section.description}</p>
                              </div>
                            </div>
                            <Switch
                              checked={isEnabled}
                              onCheckedChange={() => toggleDeptCatalogAccess(dept.key, section.key)}
                              className="scale-75"
                              disabled
                              style={{ opacity: 0.5, cursor: "not-allowed" }}
                              title={comingSoonTitle}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings2 className="h-5 w-5" />
            {tr("settings.departments.workflowTitle", { defaultValue: "Workflow Settings" })}
          </CardTitle>
          <CardDescription>
            {tr("settings.departments.workflowSubtitle", {
              defaultValue: "Configure approval and validation workflows for departments",
            })}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>{tr("settings.departments.requireApproval.label", { defaultValue: "Require Approval for New Assets" })}</Label>
              <p className="text-sm text-muted-foreground">{tr("settings.departments.requireApproval.help", { defaultValue: "All new submissions require manual approval" })}</p>
            </div>
            <div title={comingSoonTitle} style={{ opacity: 0.5, cursor: "not-allowed" }}>
              <Switch checked={settings.requireApproval} onCheckedChange={(checked) => setSettings({ ...settings, requireApproval: checked })} disabled />
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <Label>{tr("settings.departments.autoValidation.label", { defaultValue: "Automatic Validation" })}</Label>
              <p className="text-sm text-muted-foreground">{tr("settings.departments.autoValidation.help", { defaultValue: "Run automated validation on submission" })}</p>
            </div>
            <div title={comingSoonTitle} style={{ opacity: 0.5, cursor: "not-allowed" }}>
              <Switch checked={settings.autoValidation} onCheckedChange={(checked) => setSettings({ ...settings, autoValidation: checked })} disabled />
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <Label>{tr("settings.departments.enforceCompliance.label", { defaultValue: "Enforce Compliance" })}</Label>
              <p className="text-sm text-muted-foreground">{tr("settings.departments.enforceCompliance.help", { defaultValue: "Block assets that fail compliance checks" })}</p>
            </div>
            <div title={comingSoonTitle} style={{ opacity: 0.5, cursor: "not-allowed" }}>
              <Switch checked={settings.enforceCompliance} onCheckedChange={(checked) => setSettings({ ...settings, enforceCompliance: checked })} disabled />
            </div>
          </div>
        </CardContent>
      </Card>
      <div className="flex justify-end">
        <Button
          className="gap-2"
          style={{ opacity: 0.5, cursor: "not-allowed" }}
          disabled
          title={comingSoonTitle}
        >
          <Save className="h-4 w-4" />
          {tr("settings.departments.save", { defaultValue: "Save Department Settings" })}
        </Button>
      </div>
    </>
  );
}
