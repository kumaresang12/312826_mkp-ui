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
  // const tenantTreeData = {
  //       "getTenantTree": {
  //           "statusCode": 200,
  //           "statusMessage": "Success",
  //           "treeJson": [
  //               {
  //                   "id": 1,
  //                   "parent_id": null,
  //                   "name": "Engineering",
  //                   "slug": "engineering",
  //                   "description": "Engineering functions",
  //                   "depth": 1,
  //                   "sort_order": 100,
  //                   "status": "active",
  //                   "metadata": "{\"displayName\": \"Engineering\"}",
  //                   "created_by": null,
  //                   "created_at": "2026-07-22 11:08:19.242164+00:00",
  //                   "updated_at": "2026-07-22 11:08:19.242164+00:00",
  //                   "archived_at": null,
  //                   "children": [
  //                       {
  //                           "id": 2,
  //                           "parent_id": 1,
  //                           "name": "Electrical",
  //                           "slug": "electrical",
  //                           "description": "Electrical engineering functions",
  //                           "depth": 2,
  //                           "sort_order": 100,
  //                           "status": "active",
  //                           "metadata": "{\"displayName\": \"Electrical\"}",
  //                           "created_by": null,
  //                           "created_at": "2026-07-22 11:08:19.242164+00:00",
  //                           "updated_at": "2026-07-22 11:08:19.242164+00:00",
  //                           "archived_at": null,
  //                           "children": [
  //                               {
  //                                   "id": 3,
  //                                   "parent_id": 2,
  //                                   "name": "Transmission",
  //                                   "slug": "transmission",
  //                                   "description": "Electrical transmission functions",
  //                                   "depth": 3,
  //                                   "sort_order": 100,
  //                                   "status": "active",
  //                                   "metadata": "{\"displayName\": \"Transmission\"}",
  //                                   "created_by": null,
  //                                   "created_at": "2026-07-22 11:08:19.242164+00:00",
  //                                   "updated_at": "2026-07-22 11:08:19.242164+00:00",
  //                                   "archived_at": null,
  //                                   "children": [
  //                                       {
  //                                           "id": 4,
  //                                           "parent_id": 3,
  //                                           "name": "High Voltage",
  //                                           "slug": "high-voltage",
  //                                           "description": "High-voltage transmission functions",
  //                                           "depth": 4,
  //                                           "sort_order": 100,
  //                                           "status": "active",
  //                                           "metadata": "{\"displayName\": \"High Voltage\"}",
  //                                           "created_by": null,
  //                                           "created_at": "2026-07-22 11:08:19.242164+00:00",
  //                                           "updated_at": "2026-07-22 11:08:19.242164+00:00",
  //                                           "archived_at": null,
  //                                           "children": [
  //                                               {
  //                                                   "id": 5,
  //                                                   "parent_id": 4,
  //                                                   "name": "Substations",
  //                                                   "slug": "substations",
  //                                                   "description": "High-voltage substations",
  //                                                   "depth": 5,
  //                                                   "sort_order": 100,
  //                                                   "status": "active",
  //                                                   "metadata": "{\"displayName\": \"Substations\"}",
  //                                                   "created_by": null,
  //                                                   "created_at": "2026-07-22 11:08:19.242164+00:00",
  //                                                   "updated_at": "2026-07-22 11:08:19.242164+00:00",
  //                                                   "archived_at": null,
  //                                                   "children": [
  //                                                       {
  //                                                           "id": 6,
  //                                                           "parent_id": 5,
  //                                                           "name": "Protection Relays",
  //                                                           "slug": "protection-relays",
  //                                                           "description": "Protection relay assets and automation capabilities",
  //                                                           "depth": 6,
  //                                                           "sort_order": 100,
  //                                                           "status": "active",
  //                                                           "metadata": "{\"category\": \"Substations\", \"displayName\": \"Protection Relays\"}",
  //                                                           "created_by": null,
  //                                                           "created_at": "2026-07-22 11:08:19.242164+00:00",
  //                                                           "updated_at": "2026-07-22 11:08:19.242164+00:00",
  //                                                           "archived_at": null,
  //                                                           "children": [
  //                                                               {
  //                                                                   "id": 7,
  //                                                                   "parent_id": 6,
  //                                                                   "name": "Relay Monitoring",
  //                                                                   "slug": "relay-monitoring",
  //                                                                   "description": "Continuous protection relay monitoring",
  //                                                                   "depth": 7,
  //                                                                   "sort_order": 100,
  //                                                                   "status": "active",
  //                                                                   "metadata": "{\"displayName\": \"Relay Monitoring\"}",
  //                                                                   "created_by": null,
  //                                                                   "created_at": "2026-07-22 11:08:19.242164+00:00",
  //                                                                   "updated_at": "2026-07-22 11:08:19.242164+00:00",
  //                                                                   "archived_at": null,
  //                                                                   "children": [
  //                                                                       {
  //                                                                           "id": 8,
  //                                                                           "parent_id": 7,
  //                                                                           "name": "Relay Event Analysis",
  //                                                                           "slug": "relay-event-analysis",
  //                                                                           "description": "Analysis of relay alarms and events",
  //                                                                           "depth": 8,
  //                                                                           "sort_order": 100,
  //                                                                           "status": "active",
  //                                                                           "metadata": "{\"displayName\": \"Relay Event Analysis\"}",
  //                                                                           "created_by": null,
  //                                                                           "created_at": "2026-07-22 11:08:19.242164+00:00",
  //                                                                           "updated_at": "2026-07-22 11:08:19.242164+00:00",
  //                                                                           "archived_at": null,
  //                                                                           "children": [
  //                                                                               {
  //                                                                                   "id": 9,
  //                                                                                   "parent_id": 8,
  //                                                                                   "name": "Fault Classification",
  //                                                                                   "slug": "fault-classification",
  //                                                                                   "description": "Level-nine node used for maximum-depth validation",
  //                                                                                   "depth": 9,
  //                                                                                   "sort_order": 100,
  //                                                                                   "status": "active",
  //                                                                                   "metadata": "{\"displayName\": \"Fault Classification\"}",
  //                                                                                   "created_by": null,
  //                                                                                   "created_at": "2026-07-22 11:08:19.242164+00:00",
  //                                                                                   "updated_at": "2026-07-22 11:08:19.242164+00:00",
  //                                                                                   "archived_at": null,
  //                                                                                   "children": [],
  //                                                                                   "attached_entities": [
  //                                                                                       {
  //                                                                                           "id": 8,
  //                                                                                           "owner_service": "Skill",
  //                                                                                           "entity_type": "Skill",
  //                                                                                           "entity_id": "Skill_2",
  //                                                                                           "relation_metadata": "{\"entityType\": \"Skill\", \"description\": \"Classifies relay fault categories at the deepest level\", \"displayName\": \"Fault Classification Skill\", \"ownerService\": \"Skill\"}",
  //                                                                                           "attached_by": null,
  //                                                                                           "attached_at": "2026-07-22 11:08:19.242164+00:00"
  //                                                                                       }
  //                                                                                   ]
  //                                                                               }
  //                                                                           ],
  //                                                                           "attached_entities": []
  //                                                                       }
  //                                                                   ],
  //                                                                   "attached_entities": [
  //                                                                       {
  //                                                                           "id": 7,
  //                                                                           "owner_service": "MCP",
  //                                                                           "entity_type": "MCP",
  //                                                                           "entity_id": "Mcp_2",
  //                                                                           "relation_metadata": "{\"entityType\": \"MCP\", \"description\": \"Exposes live relay monitoring and alarm information\", \"displayName\": \"Relay Monitoring MCP\", \"ownerService\": \"MCP\"}",
  //                                                                           "attached_by": null,
  //                                                                           "attached_at": "2026-07-22 11:08:19.242164+00:00"
  //                                                                       }
  //                                                                   ]
  //                                                               }
  //                                                           ],
  //                                                           "attached_entities": [
  //                                                               {
  //                                                                   "id": 1,
  //                                                                   "owner_service": "Agent",
  //                                                                   "entity_type": "Agent",
  //                                                                   "entity_id": "Agent_1",
  //                                                                   "relation_metadata": "{\"entityType\": \"Agent\", \"description\": \"Analyzes protection relay events and fault records\", \"displayName\": \"Protection Relay Analysis Agent\", \"ownerService\": \"Agent\"}",
  //                                                                   "attached_by": null,
  //                                                                   "attached_at": "2026-07-22 11:08:19.242164+00:00"
  //                                                               },
  //                                                               {
  //                                                                   "id": 2,
  //                                                                   "owner_service": "Agent",
  //                                                                   "entity_type": "Agent",
  //                                                                   "entity_id": "Agent_2",
  //                                                                   "relation_metadata": "{\"entityType\": \"Agent\", \"description\": \"Assists with relay configuration and validation\", \"displayName\": \"Relay Configuration Agent\", \"ownerService\": \"Agent\"}",
  //                                                                   "attached_by": null,
  //                                                                   "attached_at": "2026-07-22 11:08:19.242164+00:00"
  //                                                               },
  //                                                               {
  //                                                                   "id": 3,
  //                                                                   "owner_service": "MCP",
  //                                                                   "entity_type": "MCP",
  //                                                                   "entity_id": "Mcp_1",
  //                                                                   "relation_metadata": "{\"entityType\": \"MCP\", \"description\": \"Provides protection relay data and operations\", \"displayName\": \"Protection Relay MCP\", \"ownerService\": \"MCP\"}",
  //                                                                   "attached_by": null,
  //                                                                   "attached_at": "2026-07-22 11:08:19.242164+00:00"
  //                                                               },
  //                                                               {
  //                                                                   "id": 4,
  //                                                                   "owner_service": "Skill",
  //                                                                   "entity_type": "Skill",
  //                                                                   "entity_id": "Skill_1",
  //                                                                   "relation_metadata": "{\"entityType\": \"Skill\", \"description\": \"Detects relay faults from event and telemetry data\", \"displayName\": \"Relay Fault Detection\", \"ownerService\": \"Skill\"}",
  //                                                                   "attached_by": null,
  //                                                                   "attached_at": "2026-07-22 11:08:19.242164+00:00"
  //                                                               },
  //                                                               {
  //                                                                   "id": 5,
  //                                                                   "owner_service": "Workflow",
  //                                                                   "entity_type": "Workflow",
  //                                                                   "entity_id": "Workflow_1",
  //                                                                   "relation_metadata": "{\"entityType\": \"Workflow\", \"description\": \"Runs the protection relay inspection process\", \"displayName\": \"Protection Relay Inspection Workflow\", \"ownerService\": \"Workflow\"}",
  //                                                                   "attached_by": null,
  //                                                                   "attached_at": "2026-07-22 11:08:19.242164+00:00"
  //                                                               }
  //                                                           ]
  //                                                       },
  //                                                       {
  //                                                           "id": 10,
  //                                                           "parent_id": 5,
  //                                                           "name": "Breakers & Switchgear",
  //                                                           "slug": "breakers-and-switchgear",
  //                                                           "description": "Circuit breakers and switchgear",
  //                                                           "depth": 6,
  //                                                           "sort_order": 200,
  //                                                           "status": "active",
  //                                                           "metadata": "{\"displayName\": \"Breakers & Switchgear\"}",
  //                                                           "created_by": null,
  //                                                           "created_at": "2026-07-22 11:08:19.242164+00:00",
  //                                                           "updated_at": "2026-07-22 11:08:19.242164+00:00",
  //                                                           "archived_at": null,
  //                                                           "children": [],
  //                                                           "attached_entities": [
  //                                                               {
  //                                                                   "id": 9,
  //                                                                   "owner_service": "Agent",
  //                                                                   "entity_type": "Agent",
  //                                                                   "entity_id": "Agent_3",
  //                                                                   "relation_metadata": "{\"entityType\": \"Agent\", \"description\": \"Evaluates breaker health and maintenance requirements\", \"displayName\": \"Breaker Health Analysis Agent\", \"ownerService\": \"Agent\"}",
  //                                                                   "attached_by": null,
  //                                                                   "attached_at": "2026-07-22 11:08:19.242164+00:00"
  //                                                               }
  //                                                           ]
  //                                                       }
  //                                                   ],
  //                                                   "attached_entities": [
  //                                                       {
  //                                                           "id": 6,
  //                                                           "owner_service": "Workflow",
  //                                                           "entity_type": "Workflow",
  //                                                           "entity_id": "Workflow_2",
  //                                                           "relation_metadata": "{\"entityType\": \"Workflow\", \"description\": \"Coordinates substation inspection and maintenance\", \"displayName\": \"Substation Maintenance Workflow\", \"ownerService\": \"Workflow\"}",
  //                                                           "attached_by": null,
  //                                                           "attached_at": "2026-07-22 11:08:19.242164+00:00"
  //                                                       }
  //                                                   ]
  //                                               },
  //                                               {
  //                                                   "id": 11,
  //                                                   "parent_id": 4,
  //                                                   "name": "Overhead Lines",
  //                                                   "slug": "overhead-lines",
  //                                                   "description": "High-voltage overhead transmission lines",
  //                                                   "depth": 5,
  //                                                   "sort_order": 200,
  //                                                   "status": "active",
  //                                                   "metadata": "{\"displayName\": \"Overhead Lines\"}",
  //                                                   "created_by": null,
  //                                                   "created_at": "2026-07-22 11:08:19.242164+00:00",
  //                                                   "updated_at": "2026-07-22 11:08:19.242164+00:00",
  //                                                   "archived_at": null,
  //                                                   "children": [],
  //                                                   "attached_entities": [
  //                                                       {
  //                                                           "id": 10,
  //                                                           "owner_service": "MCP",
  //                                                           "entity_type": "MCP",
  //                                                           "entity_id": "Mcp_3",
  //                                                           "relation_metadata": "{\"entityType\": \"MCP\", \"description\": \"Provides overhead line inspection information\", \"displayName\": \"Overhead Line Inspection MCP\", \"ownerService\": \"MCP\"}",
  //                                                           "attached_by": null,
  //                                                           "attached_at": "2026-07-22 11:08:19.242164+00:00"
  //                                                       }
  //                                                   ]
  //                                               }
  //                                           ],
  //                                           "attached_entities": []
  //                                       },
  //                                       {
  //                                           "id": 12,
  //                                           "parent_id": 3,
  //                                           "name": "Medium Voltage",
  //                                           "slug": "medium-voltage",
  //                                           "description": "Medium-voltage electrical functions",
  //                                           "depth": 4,
  //                                           "sort_order": 200,
  //                                           "status": "active",
  //                                           "metadata": "{\"displayName\": \"Medium Voltage\"}",
  //                                           "created_by": null,
  //                                           "created_at": "2026-07-22 11:08:19.242164+00:00",
  //                                           "updated_at": "2026-07-22 11:08:19.242164+00:00",
  //                                           "archived_at": null,
  //                                           "children": [],
  //                                           "attached_entities": [
  //                                               {
  //                                                   "id": 11,
  //                                                   "owner_service": "Workflow",
  //                                                   "entity_type": "Workflow",
  //                                                   "entity_id": "Workflow_3",
  //                                                   "relation_metadata": "{\"entityType\": \"Workflow\", \"description\": \"Runs a medium-voltage network assessment\", \"displayName\": \"Medium Voltage Assessment Workflow\", \"ownerService\": \"Workflow\"}",
  //                                                   "attached_by": null,
  //                                                   "attached_at": "2026-07-22 11:08:19.242164+00:00"
  //                                               }
  //                                           ]
  //                                       }
  //                                   ],
  //                                   "attached_entities": []
  //                               },
  //                               {
  //                                   "id": 14,
  //                                   "parent_id": 2,
  //                                   "name": "Distribution",
  //                                   "slug": "distribution",
  //                                   "description": "Electrical distribution functions",
  //                                   "depth": 3,
  //                                   "sort_order": 200,
  //                                   "status": "active",
  //                                   "metadata": "{\"displayName\": \"Distribution\"}",
  //                                   "created_by": null,
  //                                   "created_at": "2026-07-22 11:08:19.242164+00:00",
  //                                   "updated_at": "2026-07-22 11:08:19.242164+00:00",
  //                                   "archived_at": null,
  //                                   "children": [
  //                                       {
  //                                           "id": 15,
  //                                           "parent_id": 14,
  //                                           "name": "Distribution Planning",
  //                                           "slug": "distribution-planning",
  //                                           "description": "Empty node used to validate successful archive",
  //                                           "depth": 4,
  //                                           "sort_order": 100,
  //                                           "status": "active",
  //                                           "metadata": "{\"displayName\": \"Distribution Planning\"}",
  //                                           "created_by": null,
  //                                           "created_at": "2026-07-22 11:08:19.242164+00:00",
  //                                           "updated_at": "2026-07-22 11:08:19.242164+00:00",
  //                                           "archived_at": null,
  //                                           "children": [],
  //                                           "attached_entities": []
  //                                       }
  //                                   ],
  //                                   "attached_entities": []
  //                               }
  //                           ],
  //                           "attached_entities": []
  //                       }
  //                   ],
  //                   "attached_entities": []
  //               },
  //               {
  //                   "id": 13,
  //                   "parent_id": null,
  //                   "name": "Mechanical",
  //                   "slug": "mechanical",
  //                   "description": "Mechanical engineering functions",
  //                   "depth": 1,
  //                   "sort_order": 200,
  //                   "status": "active",
  //                   "metadata": "{\"displayName\": \"Mechanical\"}",
  //                   "created_by": null,
  //                   "created_at": "2026-07-22 11:08:19.242164+00:00",
  //                   "updated_at": "2026-07-22 11:08:19.242164+00:00",
  //                   "archived_at": null,
  //                   "children": [],
  //                   "attached_entities": [
  //                       {
  //                           "id": 12,
  //                           "owner_service": "Agent",
  //                           "entity_type": "Agent",
  //                           "entity_id": "Agent_4",
  //                           "relation_metadata": "{\"entityType\": \"Agent\", \"description\": \"Provides general mechanical engineering assistance\", \"displayName\": \"Mechanical Engineering Assistant\", \"ownerService\": \"Agent\"}",
  //                           "attached_by": null,
  //                           "attached_at": "2026-07-22 11:08:19.242164+00:00"
  //                       }
  //                   ]
  //               }
  //           ],
  //           "tenant": {
  //               "id": 1,
  //               "code": "marketplace",
  //               "name": "Marketplace",
  //               "description": "Marketplace hierarchy for engineering functions",
  //               "maxDepth": 9,
  //               "status": "active",
  //               "createdBy": null,
  //               "createdAt": "2026-07-22 11:08:19.242164+00:00",
  //               "updatedAt": "2026-07-22 11:08:19.242164+00:00"
  //           }
  //       }
  //   }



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
      </Tabs>
    </div>
  );
}