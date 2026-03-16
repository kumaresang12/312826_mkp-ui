import React from 'react';
import { useState } from 'react';
import { 
  Building2, Save, Palette, Briefcase,
  Users, Monitor, DollarSign, Zap, Shield, Sparkles, Crown, Eye,
  GitBranch, Wand2, FlaskConical, Globe, Settings2, Cpu,
  BarChart3, Server, Factory, HeartPulse,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ThemeBrandingSettings } from './ThemeBrandingSettings';
import { DepartmentSettings } from './components/DepartmentSettings';
import { IAMRBACSettings } from './components/IAMRBACSettings';
import { RuntimeSettings } from './components/RuntimeSettings';
import { ValidationSettings } from './components/ValidationSettings';
import { NavigationSettings } from './components/NavigationSettings';
import { NotificationSettings } from './components/NotificationSettings';
import { CatalogSettings } from './components/CatalogSettings';
import { DEFAULT_CATALOG_POLICY } from '@/data/catalogPolicy';
import IntegrationsPanel from './IntegrationPanel';
import { useTranslation } from "react-i18next";

const DEFAULT_CATALOG = [
  {
    key: 'functions', title: 'PPL Functions', description: 'Department-based navigation categories', icon: Briefcase,
    items: [
      { key: 'Customer Service', label: 'Customer Service', icon: Users },
      { key: 'Engineering', label: 'Engineering', icon: Monitor },
      { key: 'Field Services', label: 'Field Services', icon: Briefcase },
      { key: 'Finance', label: 'Finance', icon: DollarSign },
      { key: 'Grid Operations', label: 'Grid Operations', icon: Zap },
      { key: 'HR', label: 'HR', icon: Users },
      { key: 'IT', label: 'IT', icon: Monitor },
      { key: 'Safety & Compliance', label: 'Safety & Compliance', icon: Shield },
    ],
  },
  {
    key: 'skills', title: 'Accenture Skills', description: 'Consulting & delivery capabilities', icon: Sparkles,
    items: [
      { key: 'Strategy & Consulting', label: 'Strategy & Consulting', icon: Crown },
      { key: 'Experience Design', label: 'Experience Design', icon: Eye },
      { key: 'Technology & Engineering', label: 'Technology & Engineering', icon: Monitor },
      { key: 'Delivery & Operations', label: 'Delivery & Operations', icon: Briefcase },
      { key: 'Change & Transformation', label: 'Change & Transformation', icon: GitBranch },
    ],
  },
  {
    key: 'tools', title: 'Accenture Tools', description: 'Proprietary tools & platforms', icon: Wand2,
    items: [
      { key: 'ART', label: 'ART', icon: Sparkles },
      { key: 'GenWizard', label: 'GenWizard', icon: Wand2 },
      { key: 'MethodOne', label: 'MethodOne', icon: FlaskConical },
      { key: 'MyISP', label: 'MyISP', icon: Globe },
      { key: 'SynOps', label: 'SynOps', icon: Settings2 },
    ],
  },
  {
    key: 'systems', title: 'PPL Systems', description: 'Enterprise platform integrations', icon: Cpu,
    items: [
      { key: 'GIS', label: 'GIS', icon: BarChart3 },
      { key: 'OMS', label: 'OMS', icon: Cpu },
      { key: 'SAP', label: 'SAP', icon: Building2 },
      { key: 'SCADA', label: 'SCADA', icon: Server },
      { key: 'ServiceNow', label: 'ServiceNow', icon: Monitor },
    ],
  },
  {
    key: 'serviceAreas', title: 'Service Areas', description: 'Utility service area categories', icon: Factory,
    items: [
      { key: 'Distribution', label: 'Distribution', icon: Factory },
      { key: 'Metering (AMI)', label: 'Metering (AMI)', icon: Cpu },
      { key: 'Storm Response', label: 'Storm Response', icon: Shield },
      { key: 'Substations', label: 'Substations', icon: Server },
      { key: 'Transmission', label: 'Transmission', icon: Zap },
      { key: 'Vegetation Mgmt', label: 'Vegetation Mgmt', icon: HeartPulse },
    ],
  },
];

export function OrgSettings() {
  const tenantName = 'PPL Electric';
  const tenantPlan = 'professional';
  const { t: tr } = useTranslation();

  const [settings, setSettings] = useState({
    requireApproval: true,
    autoValidation: true,
    notifyOnDeploy: true,
    enforceCompliance: true,
    emailNotifications: true,
    teamsNotifications: false,
    slackNotifications: true,
  });

  const [catalogConfig, setCatalogConfig] = useState(DEFAULT_CATALOG);

  const [deptCatalogAccess, setDeptCatalogAccess] = useState(() => {
    const initial = {};
    const depts = DEFAULT_CATALOG.find(s => s.key === 'functions')?.items || [];
    const sections = DEFAULT_CATALOG.filter(s => s.key !== 'functions');
    depts.forEach(dept => {
      initial[dept.key] = {};
      sections.forEach(sec => { initial[dept.key][sec.key] = true; });
    });
    return initial;
  });

  const [catalogSections, setCatalogSections] = useState(() => {
    const initial = {};
    DEFAULT_CATALOG.forEach(s => {
      initial[s.key] = {};
      s.items.forEach(item => { initial[s.key][item.key] = true; });
    });
    return initial;
  });

  const [sectionPolicies, setSectionPolicies] = useState(() => {
    const initial = {};
    DEFAULT_CATALOG.forEach(s => { initial[s.key] = [...DEFAULT_CATALOG_POLICY.map(p => ({ ...p }))]; });
    return initial;
  });

  const [displayCardFields, setDisplayCardFields] = useState({
    one_liner: true,
    compliance_badge: true,
    a2a_badge: true,
    mcp_badge: true,
    roi_metrics: true,
    price: true,
    rating: true,
    usage_count: true,
    department_tag: true,
    owner_avatar: false,
    version_badge: false,
    last_updated: false,
    sla_indicator: false,
    tags: true,
  });

  return (
    <div className="space-y-6">
      {/* Tenant Context Header */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="py-4 flex items-center gap-4">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Building2 className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">
              {tr("settings.orgSettings.orgAdmin", { defaultValue: "Org Admin" })} - <span className="text-primary">{tenantName}</span>
            </p>
          </div>
          <Badge variant="secondary" className="ml-auto">{tenantPlan}</Badge>
        </CardContent>
      </Card>

      <Tabs defaultValue="catalog" className="space-y-6">
        <TabsList className="grid w-full grid-cols-9">
            <TabsTrigger value="catalog">{tr("settings.tabs.catalog", { defaultValue: "Catalog" })}</TabsTrigger>
            
            <TabsTrigger value="department" className="gap-1.5">
              <Briefcase className="h-3.5 w-3.5" />
              {tr("settings.tabs.department", { defaultValue: "Department" })}
            </TabsTrigger>
            
            <TabsTrigger value="iam">{tr("settings.tabs.iamRbac", { defaultValue: "IAM & RBAC" })}</TabsTrigger>
            
            <TabsTrigger value="validation" className="gap-1.5">
              {tr("settings.tabs.validation", { defaultValue: "Validation" })}
            </TabsTrigger>
            
            <TabsTrigger value="branding" className="gap-1.5">
              <Palette className="h-3.5 w-3.5" />
              {tr("settings.tabs.branding", { defaultValue: "Branding" })}
            </TabsTrigger>
            
            <TabsTrigger value="integration" className="gap-1.5">
              <Palette className="h-3.5 w-3.5" />
              {tr("settings.tabs.integration", { defaultValue: "Integration" })}
            </TabsTrigger>
            
            <TabsTrigger value="navigation" className="gap-1.5">
              {tr("settings.tabs.navigation", { defaultValue: "Navigation" })}
            </TabsTrigger>
            
            <TabsTrigger value="notifications">
              {tr("settings.tabs.notifications", { defaultValue: "Notifications" })}
            </TabsTrigger>
            
            <TabsTrigger value="runtime" className="gap-1.5">
              {tr("settings.tabs.runtime", { defaultValue: "Runtime" })}
            </TabsTrigger>
          </TabsList>

        {/* Department Settings */}
        <TabsContent value="department" className="space-y-6">
          <DepartmentSettings
            catalogConfig={catalogConfig}
            setCatalogConfig={setCatalogConfig}
            deptCatalogAccess={deptCatalogAccess}
            setDeptCatalogAccess={setDeptCatalogAccess}
            settings={settings}
            setSettings={setSettings}
          />
        </TabsContent>

        {/* IAM & RBAC */}
        <TabsContent value="iam" className="space-y-6">
          <IAMRBACSettings />
        </TabsContent>

        {/* Runtime */}
        <TabsContent value="runtime" className="space-y-6">
          <RuntimeSettings />
        </TabsContent>

        {/* Validation */}
        <TabsContent value="validation" className="space-y-6">
          <ValidationSettings catalogConfig={catalogConfig} />
        </TabsContent>

        {/* Branding */}
        <TabsContent value="branding" className="space-y-6">
          <ThemeBrandingSettings />
        </TabsContent>

        {/* Navigation Pane */}
        <TabsContent value="navigation" className="space-y-6">
          <NavigationSettings tenantName={tenantName} />
        </TabsContent>

        {/* Notifications */}
        <TabsContent value="notifications" className="space-y-6">
          <NotificationSettings settings={settings} setSettings={setSettings} />
        </TabsContent>
         {/* Notifications */}
        <TabsContent value="integration" className="space-y-6">
          <IntegrationsPanel />
        </TabsContent>

        {/* Catalog */}
        <TabsContent value="catalog" className="space-y-6">
          <CatalogSettings
            catalogConfig={catalogConfig}
            catalogSections={catalogSections}
            setCatalogSections={setCatalogSections}
            setCatalogConfig={setCatalogConfig}
            sectionPolicies={sectionPolicies}
            setSectionPolicies={setSectionPolicies}
            displayCardFields={displayCardFields}
            setDisplayCardFields={setDisplayCardFields}
          />
        </TabsContent>
      </Tabs>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button className="gap-2">
          <Save className="h-4 w-4" />
          {tr("settings.orgSettings.save", { defaultValue: "Save Organization Settings" })}
        </Button>
      </div>
    </div>
  );
}
