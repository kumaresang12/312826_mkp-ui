import React, { useEffect, useState } from 'react';
import {
  Palette,
  Briefcase,
  Users,
  Loader2,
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
import { DEFAULT_CATALOG_POLICY } from '@/data/catalogPolicy';
import IntegrationsPanel from './IntegrationPanel';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@apollo/client/react';
import { FETCH_CATALOG_DATA_QUERY, FetchTenantTree } from '../../helpers/GraphQL/Queries';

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
  const [treeJson, setTreeJson] = useState([]);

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

  const { data: tenantTreeData, loading: tenantTreeLoading, error: fetchTenantTreeError, refetch: refetchTenantTree } = useQuery(FetchTenantTree , {variables: { tenantCode: "marketplace", includeEntities: true }, fetchPolicy: 'network-only', notifyOnNetworkStatusChange: true,});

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
      setCatalogSections({});
      setSectionPolicies({});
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

    setCatalogSections((prev) => {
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

    setSectionPolicies((prev) => {
      const initial = {};

      catalogConfig.forEach((section) => {
        initial[section.key] =
          prev?.[section.key] || DEFAULT_CATALOG_POLICY.map((p) => ({ ...p }));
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

      <Tabs defaultValue="catalog" className="space-y-6">
        <TabsList className="grid w-full grid-cols-9">
          <TabsTrigger value="catalog">
            {tr('settings.tabs.catalog', { defaultValue: 'Catalog' })}
          </TabsTrigger>

          <TabsTrigger value="department" className="gap-1.5">
            {tr('settings.tabs.department', { defaultValue: 'Department' })}
          </TabsTrigger>

          <TabsTrigger value="iam">
            {tr('settings.tabs.iamRbac', { defaultValue: 'IAM & RBAC' })}
          </TabsTrigger>

          <TabsTrigger value="validation" className="gap-1.5">
            {tr('settings.tabs.validation', { defaultValue: 'Validation' })}
          </TabsTrigger>

          <TabsTrigger value="branding" className="gap-1.5">
            {tr('settings.tabs.branding', { defaultValue: 'Branding' })}
          </TabsTrigger>

          <TabsTrigger value="integration" className="gap-1.5">
            {tr('settings.tabs.integration', { defaultValue: 'Integration' })}
          </TabsTrigger>

          <TabsTrigger value="navigation" className="gap-1.5">
            {tr('settings.tabs.navigation', { defaultValue: 'Navigation' })}
          </TabsTrigger>

          <TabsTrigger value="notifications">
            {tr('settings.tabs.notifications', { defaultValue: 'Notifications' })}
          </TabsTrigger>

          <TabsTrigger value="runtime" className="gap-1.5">
            {tr('settings.tabs.runtime', { defaultValue: 'Runtime' })}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="department" className="space-y-6">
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

        <TabsContent value="iam" className="space-y-6">
          <IAMRBACSettings />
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
          <ThemeBrandingSettings />
        </TabsContent>

        <TabsContent value="navigation" className="space-y-6">
          <NavigationSettings tenantName={tenantName} />
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <NotificationSettings
            settings={settings}
            setSettings={setSettings}
          />
        </TabsContent>

        <TabsContent value="integration" className="space-y-6">
          <IntegrationsPanel />
        </TabsContent>

        <TabsContent value="catalog" className="space-y-6">
          {tenantTreeLoading ? (
            <div className="min-h-[100px] flex items-center justify-center text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              {tr('settings.catalog.loadingCatalogs', { defaultValue: 'Loading catalogs...' })}
            </div>
          ) : fetchTenantTreeError ? (
            <div className="min-h-[100px] flex items-center justify-center text-destructive">
              {tr('settings.catalog.failedToLoadCatalogs', {
                defaultValue: 'Failed to load catalogs.',
              })}
            </div>
          ) : (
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
              treeJson={treeJson}
              refetchTenantTree={refetchTenantTree}
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}