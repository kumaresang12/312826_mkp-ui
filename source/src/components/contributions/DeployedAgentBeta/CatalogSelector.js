import React, { useEffect, useState } from 'react'
import { FETCH_CATALOG_DATA_QUERY, FetchTenantTree } from '../../../helpers/GraphQL/Queries';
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



function CatalogSelector({setCatalogChildId, catalogChildName, setCatalogChildName, setCatalogParentName}) {
    const { t: tr } = useTranslation();

    const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);

    const [treeJson, setTreeJson] = useState([]);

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
              setCatalogChildId={setCatalogChildId}           
              setCatalogParentName={setCatalogParentName}
              treeJson={treeJson}
              setCatalogChildName={setCatalogChildName}
              catalogChildName={catalogChildName}
            />
          )}</div>
    )
}

export default CatalogSelector;