import React, { useEffect, useState } from 'react';
import {
  Building2,
  Palette,
  Briefcase,
  Users,
  Loader2,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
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


import { useQuery } from '@apollo/client/react';
import { FETCH_CATALOG_DATA_QUERY } from '../../helpers/GraphQL/Queries';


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

  const [catalogConfig, setCatalogConfig] = useState([]);
  const [deptCatalogAccess, setDeptCatalogAccess] = useState({});
  const [catalogSections, setCatalogSections] = useState({});
  const [sectionPolicies, setSectionPolicies] = useState({});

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

  const mapCatalogData = (data = []) => {
    return data.map((d) => ({
      key: d?.catalogId,
      title: d?.catalogName,
      description: d?.catalogDescription,
      catalogIsActive: d?.isActive,
      icon: Briefcase,
      items: (d?.catalogItems || []).map((item) => ({
        key: item?.catalogDataId,
        label: item?.catalogDataName,
        itemIsActive: item?.isActive,
        icon: Users,
      })),
    }));
  };

  const {
    data: catalogData,
    error: fetchCatalogError,
    loading: fetchCatalogLoading,
    refetch,
  } = useQuery(FETCH_CATALOG_DATA_QUERY, {
    fetchPolicy: 'network-only',
    notifyOnNetworkStatusChange: true,
  });

  useEffect(() => {
    const statusCode = catalogData?.fetchCatalogData?.statusCode;

    if (Number(statusCode) === 200) {
      const data = catalogData?.fetchCatalogData?.data || [];
      const mappedCatalog = mapCatalogData(data);
      setCatalogConfig(mappedCatalog);
    }
  }, [catalogData]);

  useEffect(() => {
    if (!catalogConfig.length) {
      setDeptCatalogAccess({});
      setCatalogSections({});
      setSectionPolicies({});
      return;
    }

    setDeptCatalogAccess((prev) => {
      const initial = {};
      const depts = catalogConfig.find((s) => s.key === 'functions')?.items || [];
      const sections = catalogConfig.filter((s) => s.key !== 'functions');

      depts.forEach((dept) => {
        initial[dept.key] = {};
        sections.forEach((sec) => {
          initial[dept.key][sec.key] = prev?.[dept.key]?.[sec.key] ?? true;
        });
      });

      return initial;
    });

    setCatalogSections((prev) => {
      const initial = {};

      catalogConfig.forEach((s) => {
        initial[s.key] = {};
        (s.items || []).forEach((item) => {
          initial[s.key][item.key] = prev?.[s.key]?.[item.key] ?? true;
        });
      });

      return initial;
    });

    setSectionPolicies((prev) => {
      const initial = {};

      catalogConfig.forEach((s) => {
        initial[s.key] =
          prev?.[s.key] || DEFAULT_CATALOG_POLICY.map((p) => ({ ...p }));
      });

      return initial;
    });
  }, [catalogConfig]);

  

  return (
    <div className="space-y-6">
      {/* Tenant Context Header */}
              <div>
          <h1 className="text-2xl font-bold text-gray-600 dark:text-gray-400" >
            Organization Settings
          </h1>
          <p className="tk.textSecondary text-gray-600 dark:text-gray-400">
            Configure organization settings and preferences
          </p>
        </div>

      <Tabs defaultValue="catalog" className="space-y-6">
        <TabsList className="grid w-full grid-cols-9">
            <TabsTrigger value="catalog">{tr("settings.tabs.catalog", { defaultValue: "Catalog" })}</TabsTrigger>
            
            <TabsTrigger 
              value="department" 
              
              className="gap-1.5"
            >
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

        <TabsContent value="department" className="space-y-6">
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center space-y-3">
              <Briefcase className="h-8 w-8 text-muted-foreground" />
              <h3 className="text-lg font-semibold">
                {tr("common.comingSoon", { defaultValue: "Coming Soon" })}
              </h3>
              <p className="text-sm text-muted-foreground max-w-sm">
                {tr("settings.department.comingSoonDesc", {
                  defaultValue: "Department settings will be available in an upcoming release."
                })}
              </p>
              <Badge variant="secondary">Coming Soon</Badge>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="iam" className="space-y-6">
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center space-y-3">
              <Briefcase className="h-8 w-8 text-muted-foreground" />
              <h3 className="text-lg font-semibold">
                {tr("common.comingSoon", { defaultValue: "Coming Soon" })}
              </h3>
              <p className="text-sm text-muted-foreground max-w-sm">
                {tr("settings.iam.comingSoonDesc", {
                  defaultValue: "IAM & RBAC settings will be available in an upcoming release."
                })}
              </p>
              <Badge variant="secondary">Coming Soon</Badge>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="runtime" className="space-y-6">
          <RuntimeSettings />
        </TabsContent>

        <TabsContent value="validation" className="space-y-6">
          <ValidationSettings
            catalogConfig={catalogConfig}
            refreshCatalogData={refetch}
          />
        </TabsContent>

        <TabsContent value="branding" className="space-y-6">
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center space-y-3">
              <Briefcase className="h-8 w-8 text-muted-foreground" />
              <h3 className="text-lg font-semibold">
                {tr("common.comingSoon", { defaultValue: "Coming Soon" })}
              </h3>
              <p className="text-sm text-muted-foreground max-w-sm">
                {tr("settings.branding.comingSoonDesc", {
                  defaultValue: "Branding settings will be available in an upcoming release."
                })}
              </p>
              <Badge variant="secondary">Coming Soon</Badge>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="navigation" className="space-y-6">
          <NavigationSettings tenantName={tenantName} />
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center space-y-3">
              <Briefcase className="h-8 w-8 text-muted-foreground" />
              <h3 className="text-lg font-semibold">
                {tr("common.comingSoon", { defaultValue: "Coming Soon" })}
              </h3>
              <p className="text-sm text-muted-foreground max-w-sm">
                {tr("settings.notifications.comingSoonDesc", {
                  defaultValue: "Notification settings will be available in an upcoming release."
                })}
              </p>
              <Badge variant="secondary">Coming Soon</Badge>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="integration" className="space-y-6">
          <IntegrationsPanel />
        </TabsContent>

        <TabsContent value="catalog" className="space-y-6">
          {fetchCatalogLoading ?  
          <div className="min-h-[100px] flex items-center justify-center text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Loading catalogs...
          </div> : 
          <CatalogSettings
            catalogConfig={catalogConfig}
            catalogSections={catalogSections}
            setCatalogSections={setCatalogSections}
            setCatalogConfig={setCatalogConfig}
            sectionPolicies={sectionPolicies}
            setSectionPolicies={setSectionPolicies}
            displayCardFields={displayCardFields}
            setDisplayCardFields={setDisplayCardFields}
            refreshCatalogData={refetch}
          />}
        </TabsContent>
      </Tabs>
    </div>
  );
}