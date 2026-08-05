import React, { useEffect, useState } from 'react'
import { FetchTenantTree } from '../../../helpers/GraphQL/Queries';
import { useSelector } from 'react-redux';
import { useQuery } from '@apollo/client/react';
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
import { useTranslation } from 'react-i18next';
import { CatalogList } from './CatalogList';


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

function CatalogSelector({catalogID, setCatalogID}) {
    const { t: tr } = useTranslation();

    const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);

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

    const { data: tenantTreeData, loading: tenantTreeLoading, error: fetchTenantTreeError } = useQuery(FetchTenantTree , {variables: { tenantCode: "marketplace", includeEntities: true }, fetchPolicy: 'network-only', notifyOnNetworkStatusChange: true,});

    useEffect(() => {
        if (tenantTreeData?.getTenantTree?.statusCode === 200) {
        const tenantTree = parseTenantTree(tenantTreeData?.getTenantTree?.treeJson);
        setTreeJson(tenantTree);
        }
    },[tenantTreeData]);

    return (
        <div>{tenantTreeLoading ? (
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
            <CatalogList              
              catalogSections={catalogSections}
              setCatalogSections={setCatalogSections}
              sectionPolicies={sectionPolicies}
              setSectionPolicies={setSectionPolicies}
              displayCardFields={displayCardFields}
              setDisplayCardFields={setDisplayCardFields}
              treeJson={treeJson}
              setCatalogID={setCatalogID}
              catalogID={catalogID}
            />
          )}</div>
    )
}

export default CatalogSelector;