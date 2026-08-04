import React, { useEffect, useState } from 'react';
import {
  Palette,
  Briefcase,
  Users,
  Loader2,
  ChevronRight,
  Workflow,
  DollarSign,
  Shield,
  Cpu,
  Factory,
  Building2,
  Monitor,
  Server,
  Wrench,
  Zap,
  HardHat,
  Phone,
  Rocket,
  Lightbulb,
  RefreshCw,
  Palette as PaletteIcon,
  Settings2,
  Sparkles,
  Wand2,
  Globe,
  FlaskConical,
  HeartPulse,
  BarChart3,
} from 'lucide-react';
import { useSelector } from 'react-redux';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ThemeBrandingSettings } from './ThemeBrandingSettings';
import { DepartmentSettings } from './components/DepartmentSettings';
import { IAMRBACSettings } from './components/IAMRBACSettings';
import { RuntimeSettings } from './components/RuntimeSettings';
import { ValidationSettings } from './components/ValidationSettings';
import { NavigationSettings } from './components/NavigationSettings';
import { NotificationSettings } from './components/NotificationSettings';
import { CatalogSettings } from './components/CatalogSettings';
import IntegrationsPanel from './IntegrationPanel';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@apollo/client/react';
import { FETCH_CATALOG_DATA_QUERY, FetchTenantTree } from '../../helpers/GraphQL/Queries';
import TieredMarketplaceSettingsMain from './components/TieredMarketplaceSettingsMain';

const catalogBackendIconMap = {
  Wrench,
  DollarSign,
  Zap,
  Monitor,
  Shield,
  HardHat,
  Users,
  Phone,
  Rocket,
  Lightbulb,
  RefreshCw,
  Palette: PaletteIcon,
  Settings2,
  Sparkles,
  Wand2,
  Globe,
  FlaskConical,
  Server,
  Cpu,
  Building2,
  BarChart3,
  Factory,
  HeartPulse,
};

const getCatalogIcon = (iconName, fallback = Users) => {
  if (!iconName) return fallback;
  return catalogBackendIconMap[String(iconName).trim()] || fallback;
};

const parseTenantTree = (treeJson) => {
  if (Array.isArray(treeJson)) return treeJson;
  if (typeof treeJson !== 'string') return [];

  try {
    const parsedTree = JSON.parse(treeJson);
    return Array.isArray(parsedTree) ? parsedTree : [];
  } catch {
    return [];
  }
};

export function OrgSettings() {
  const tenantName = 'PPL Electric';
  const { t: tr } = useTranslation();

  const settingsTabs = [
    { value: 'catalog', label: tr('settings.tabs.catalog', { defaultValue: 'Catalog' }), icon: Briefcase },
    // { value: 'department', label: tr('settings.tabs.department', { defaultValue: 'Department' }), icon: Building2 },
    // { value: 'iam', label: tr('settings.tabs.iamRbac', { defaultValue: 'IAM & RBAC' }), icon: Shield },
    { value: 'validation', label: tr('settings.tabs.validation', { defaultValue: 'Validation' }), icon: Sparkles },
    // { value: 'branding', label: tr('settings.tabs.branding', { defaultValue: 'Branding' }), icon: Palette },
    { value: 'integration', label: tr('settings.tabs.integration', { defaultValue: 'Integration' }), icon: Workflow },
    { value: 'tiered', label: tr('settings.tabs.tiered', { defaultValue: 'Tiered Marketplace' }), icon: Building2 },
    // { value: 'navigation', label: tr('settings.tabs.navigation', { defaultValue: 'Navigation' }), icon: Globe },
    // { value: 'notifications', label: tr('settings.tabs.notifications', { defaultValue: 'Notifications' }), icon: Phone },
    { value: 'runtime', label: tr('settings.tabs.runtime', { defaultValue: 'Runtime' }), icon: Server },
  ];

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
  const [treeJson, setTreeJson] = useState([]);

  const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);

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
        icon: getCatalogIcon(item?.icon, Users),
      })),
    }));
  };

  const {
    data: catalogData,
    refetch,
  } = useQuery(FETCH_CATALOG_DATA_QUERY, {
    variables: { lang: selectedLanguage },
    fetchPolicy: 'network-only',
    notifyOnNetworkStatusChange: true,
  });

  const { data: tenantTreeData, loading: tenantTreeLoading, refetch: refetchTenantTree } = useQuery(FetchTenantTree , {variables: { tenantCode: "marketplace", includeEntities: true }, fetchPolicy: 'network-only', notifyOnNetworkStatusChange: true,});

  useEffect(() => {
    const statusCode = catalogData?.fetchCatalogData?.statusCode;

    if (Number(statusCode) === 200) {
      const data = catalogData?.fetchCatalogData?.data || [];
      const mappedCatalog = mapCatalogData(data);
      setCatalogConfig(mappedCatalog);
    }
  }, [catalogData]);

  useEffect(() => {
    if (tenantTreeData?.getTenantTree?.statusCode === 200) {
      const tenantTree = parseTenantTree(tenantTreeData?.getTenantTree?.treeJson);
      setTreeJson(tenantTree);
    }
  },[tenantTreeData]);

  useEffect(() => {
    if (!catalogConfig.length) {
      setDeptCatalogAccess({});
      return;
    }

    setDeptCatalogAccess((prev) => {
      const initial = {};

      catalogConfig.forEach((section) => {
        initial[section.key] = {};
        (section.items || []).forEach((item) => {
          initial[section.key][item.key] =
            prev?.[section.key]?.[item.key] ?? !!item.itemIsActive;
        });
      });

      return initial;
    });
  }, [catalogConfig]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="riai-header pb-1 text-[2.6rem] font-light leading-[1.16] tracking-[-0.035em] md:text-[2rem]">
          {tr('settings.orgSettings.title', { defaultValue: 'Organization Settings' })}
        </h1>
        <p className="tk.textSecondary text-gray-600 dark:text-gray-400">
          {tr('settings.orgSettings.subtitle', {
            defaultValue: 'Configure organization settings and preferences',
          })}
        </p>
      </div>

      <Tabs defaultValue="catalog" className="space-y-0">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
          <div className="lg:w-[220px] lg:min-w-[220px] lg:border-r lg:border-slate-200 lg:pr-4 dark:lg:border-slate-800">
          <TabsList className="h-auto w-full flex-col items-stretch justify-start rounded-none border-0 bg-transparent p-0 text-slate-500 shadow-none dark:bg-transparent dark:text-slate-400">
            {settingsTabs.map((tab) => {
              const Icon = tab.icon;

              return (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="w-full justify-start gap-2.5 rounded-md px-3 py-2 text-left text-[13px] font-normal text-slate-600 shadow-none data-[state=active]:bg-slate-100 data-[state=active]:font-medium data-[state=active]:text-slate-900 data-[state=active]:shadow-none dark:text-slate-400 dark:data-[state=active]:bg-slate-900 dark:data-[state=active]:text-slate-50"
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{tab.label}</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity data-[state=active]:opacity-60" />
                </TabsTrigger>
              );
            })}
          </TabsList>
          </div>

          <div className="min-w-0 flex-1">
        <TabsContent value="department" className="mt-0 space-y-6">
          <DepartmentSettings
            catalogConfig={catalogConfig}
            setCatalogConfig={setCatalogConfig}
            deptCatalogAccess={deptCatalogAccess}
            setDeptCatalogAccess={setDeptCatalogAccess}
            settings={settings}
            setSettings={setSettings}
            refreshCatalogData={refetch}
          />
        </TabsContent>

        <TabsContent value="iam" className="mt-0 space-y-6">
          <IAMRBACSettings />
        </TabsContent>

        <TabsContent value="runtime" className="mt-0 space-y-6">
          <RuntimeSettings />
        </TabsContent>

        <TabsContent value="validation" className="mt-0 space-y-6">
          <ValidationSettings
            catalogConfig={catalogConfig}
            refreshCatalogData={refetch}
          />
        </TabsContent>

        <TabsContent value="branding" className="mt-0 space-y-6">
          <ThemeBrandingSettings />
        </TabsContent>

        <TabsContent value="navigation" className="mt-0 space-y-6">
          <NavigationSettings tenantName={tenantName} />
        </TabsContent>

        <TabsContent value="notifications" className="mt-0 space-y-6">
          <NotificationSettings
            settings={settings}
            setSettings={setSettings}
          />
        </TabsContent>

        <TabsContent value="integration" className="mt-0 space-y-6">
          <IntegrationsPanel />
        </TabsContent>

        <TabsContent value="tiered" className="mt-0 space-y-6">
          <TieredMarketplaceSettingsMain />
        </TabsContent>

        <TabsContent value="catalog" className="mt-0 space-y-6">
          {tenantTreeLoading ? (
            <div className="min-h-[100px] flex items-center justify-center text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              {tr('settings.catalog.loadingCatalogs', { defaultValue: 'Loading catalogs...' })}
            </div>
          // ) : fetchTenantTreeError ? (
          //   <div className="min-h-[100px] flex items-center justify-center text-destructive">
          //     {tr('settings.catalog.failedToLoadCatalogs', {
          //       defaultValue: 'Failed to load catalogs.',
          //     })}
          //   </div>
          ) : (
            <CatalogSettings
              refreshCatalogData={refetch}
              treeJson={treeJson}
              refetchTenantTree={refetchTenantTree}
            />
          )}
        </TabsContent>
          </div>
        </div>
      </Tabs>
    </div>
  );
}