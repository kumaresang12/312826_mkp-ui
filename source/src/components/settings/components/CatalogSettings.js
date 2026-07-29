import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import {
  Eye,
  Layers,
  Plus,
  Search,
  ChevronDown,
  Workflow,
  Image,
  Video,
  FileText,
  Tag,
  BookOpen,
  Package,
  Sparkles,
  BarChart3,
  Shield,
  DollarSign,
  Users,
  MessageSquare,
  Type,
  BadgeCheck,
  ArrowRightLeft,
  Link2,
  Hash,
  CreditCard,
  Star,
  Briefcase,
  Bot,
  Folder,
  FolderOpen,
  Pencil,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useMutation } from '@apollo/client/react';
import { useTranslation } from 'react-i18next';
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
import { DEFAULT_CATALOG_POLICY, POLICY_CATEGORIES } from '@/data/catalogPolicy';
import {
  ADD_CATALOG_DATA_MUTATION,
  ADD_CATALOG_MUTATION,
  SAVE_CATALOG_DATA_MUTATION,
  CreateNodeMutation
} from '../../../helpers/GraphQL/Mutations';

const DISPLAY_CARD_FIELDS = [
  {
    key: 'one_liner',
    labelKey: 'settings.catalog.displayCard.fields.one_liner.label',
    descriptionKey: 'settings.catalog.displayCard.fields.one_liner.description',
    defaultLabel: 'One-Liner Description',
    defaultDescription: 'Short summary text on the card',
    icon: Type,
  },
  {
    key: 'compliance_badge',
    labelKey: 'settings.catalog.displayCard.fields.compliance_badge.label',
    descriptionKey: 'settings.catalog.displayCard.fields.compliance_badge.description',
    defaultLabel: 'Compliance Badge',
    defaultDescription: 'Show compliance status',
    icon: BadgeCheck,
  },
  {
    key: 'a2a_badge',
    labelKey: 'settings.catalog.displayCard.fields.a2a_badge.label',
    descriptionKey: 'settings.catalog.displayCard.fields.a2a_badge.description',
    defaultLabel: 'A2A Protocol',
    defaultDescription: 'Agent-to-Agent protocol indicator',
    icon: ArrowRightLeft,
  },
  {
    key: 'mcp_badge',
    labelKey: 'settings.catalog.displayCard.fields.mcp_badge.label',
    descriptionKey: 'settings.catalog.displayCard.fields.mcp_badge.description',
    defaultLabel: 'MCP Protocol',
    defaultDescription: 'Model Context Protocol indicator',
    icon: Link2,
  },
  {
    key: 'roi_metrics',
    labelKey: 'settings.catalog.displayCard.fields.roi_metrics.label',
    descriptionKey: 'settings.catalog.displayCard.fields.roi_metrics.description',
    defaultLabel: 'ROI Metrics',
    defaultDescription: 'Return on investment display',
    icon: BarChart3,
  },
  {
    key: 'price',
    labelKey: 'settings.catalog.displayCard.fields.price.label',
    descriptionKey: 'settings.catalog.displayCard.fields.price.description',
    defaultLabel: 'Price / Cost',
    defaultDescription: 'Pricing or cost-per-use info',
    icon: CreditCard,
  },
  {
    key: 'rating',
    labelKey: 'settings.catalog.displayCard.fields.rating.label',
    descriptionKey: 'settings.catalog.displayCard.fields.rating.description',
    defaultLabel: 'Star Rating',
    defaultDescription: 'User rating and review score',
    icon: Star,
  },
  {
    key: 'usage_count',
    labelKey: 'settings.catalog.displayCard.fields.usage_count.label',
    descriptionKey: 'settings.catalog.displayCard.fields.usage_count.description',
    defaultLabel: 'Usage Count',
    defaultDescription: 'Number of invocations',
    icon: Hash,
  },
  {
    key: 'department_tag',
    labelKey: 'settings.catalog.displayCard.fields.department_tag.label',
    descriptionKey: 'settings.catalog.displayCard.fields.department_tag.description',
    defaultLabel: 'Department Tag',
    defaultDescription: 'Functional department badge',
    icon: Briefcase,
  },
  {
    key: 'owner_avatar',
    labelKey: 'settings.catalog.displayCard.fields.owner_avatar.label',
    descriptionKey: 'settings.catalog.displayCard.fields.owner_avatar.description',
    defaultLabel: 'Owner Avatar',
    defaultDescription: 'Contributor or team avatar',
    icon: Users,
  },
  {
    key: 'version_badge',
    labelKey: 'settings.catalog.displayCard.fields.version_badge.label',
    descriptionKey: 'settings.catalog.displayCard.fields.version_badge.description',
    defaultLabel: 'Version Badge',
    defaultDescription: 'Current version number',
    icon: Hash,
  },
  {
    key: 'last_updated',
    labelKey: 'settings.catalog.displayCard.fields.last_updated.label',
    descriptionKey: 'settings.catalog.displayCard.fields.last_updated.description',
    defaultLabel: 'Last Updated',
    defaultDescription: 'Timestamp of last modification',
    icon: FileText,
  },
  {
    key: 'sla_indicator',
    labelKey: 'settings.catalog.displayCard.fields.sla_indicator.label',
    descriptionKey: 'settings.catalog.displayCard.fields.sla_indicator.description',
    defaultLabel: 'SLA Indicator',
    defaultDescription: 'Service level agreement status',
    icon: Shield,
  },
  {
    key: 'tags',
    labelKey: 'settings.catalog.displayCard.fields.tags.label',
    descriptionKey: 'settings.catalog.displayCard.fields.tags.description',
    defaultLabel: 'Tags & Keywords',
    defaultDescription: 'Searchable tags on the card',
    icon: Tag,
  },
];

const _policyIconMap = {
  cover_image: Image,
  gallery_images: Image,
  demo_video: Video,
  architecture_diagram: FileText,
  wiki: BookOpen,
  how_to_use: BookOpen,
  api_reference: FileText,
  changelog: FileText,
  faq: FileText,
  roi_metrics: BarChart3,
  usage_analytics: BarChart3,
  sla_definition: Shield,
  cost_model: DollarSign,
  tags: Tag,
  owner_contact: Users,
  support_channel: MessageSquare,
  related_assets: Bot,
};

const HIERARCHY_LEVEL_STYLES = {
  1: {
    row: 'border-sky-200 bg-sky-50 dark:border-sky-500/30 dark:bg-sky-500/10',
    badge: 'border-sky-200 bg-sky-100 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300',
    icon: 'text-sky-600 dark:text-sky-300',
  },
  2: {
    row: 'border-cyan-200 bg-cyan-50 dark:border-cyan-500/30 dark:bg-cyan-500/10',
    badge: 'border-cyan-200 bg-cyan-100 text-cyan-700 dark:border-cyan-500/30 dark:bg-cyan-500/15 dark:text-cyan-300',
    icon: 'text-cyan-600 dark:text-cyan-300',
  },
  3: {
    row: 'border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10',
    badge: 'border-amber-200 bg-amber-100 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300',
    icon: 'text-amber-600 dark:text-amber-300',
  },
  4: {
    row: 'border-violet-200 bg-violet-50 dark:border-violet-500/30 dark:bg-violet-500/10',
    badge: 'border-violet-200 bg-violet-100 text-violet-700 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-300',
    icon: 'text-violet-600 dark:text-violet-300',
  },
  5: {
    row: 'border-emerald-200 bg-emerald-50 dark:border-emerald-500/30 dark:bg-emerald-500/10',
    badge: 'border-emerald-200 bg-emerald-100 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300',
    icon: 'text-emerald-600 dark:text-emerald-300',
  },
  6: {
    row: 'border-rose-200 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10',
    badge: 'border-rose-200 bg-rose-100 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300',
    icon: 'text-rose-600 dark:text-rose-300',
  },
  7: {
    row: 'border-indigo-200 bg-indigo-50 dark:border-indigo-500/30 dark:bg-indigo-500/10',
    badge: 'border-indigo-200 bg-indigo-100 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300',
    icon: 'text-indigo-600 dark:text-indigo-300',
  },
  8: {
    row: 'border-pink-200 bg-pink-50 dark:border-pink-500/30 dark:bg-pink-500/10',
    badge: 'border-pink-200 bg-pink-100 text-pink-700 dark:border-pink-500/30 dark:bg-pink-500/15 dark:text-pink-300',
    icon: 'text-pink-600 dark:text-pink-300',
  },
  9: {
    row: 'border-lime-200 bg-lime-50 dark:border-lime-500/30 dark:bg-lime-500/10',
    badge: 'border-lime-200 bg-lime-100 text-lime-700 dark:border-lime-500/30 dark:bg-lime-500/15 dark:text-lime-300',
    icon: 'text-lime-600 dark:text-lime-300',
  },
};

function buildHierarchyExpansionState(nodes, expanded, state = {}) {
  (nodes || []).forEach((node) => {
    if (node?.children?.length) {
      state[node.id] = expanded;
      buildHierarchyExpansionState(node.children, expanded, state);
    }
  });

  return state;
}

function countHierarchyNodes(nodes) {
  return (nodes || []).reduce(
    (count, node) => count + 1 + countHierarchyNodes(node.children || []),
    0
  );
}

function getHierarchyMaxDepth(nodes) {
  return (nodes || []).reduce((maxDepth, node) => {
    const nodeDepth = Number(node?.depth) || 0;
    return Math.max(maxDepth, nodeDepth, getHierarchyMaxDepth(node.children || []));
  }, 0);
}

function collectHierarchyDepths(nodes, depths = new Set()) {
  (nodes || []).forEach((node) => {
    if (node?.depth) depths.add(node.depth);
    collectHierarchyDepths(node.children || [], depths);
  });

  return Array.from(depths).sort((left, right) => left - right);
}

function filterHierarchyNodes(nodes, query) {
  const trimmedQuery = String(query || '').trim().toLowerCase();
  if (!trimmedQuery) return nodes || [];

  return (nodes || []).reduce((results, node) => {
    const attachedEntityLabel = (node?.attached_entities || [])
      .map((entity) => entity?.relation_metadata || '')
      .join(' ')
      .toLowerCase();
    const label = `${node.name} ${node?.description || ''} ${node?.slug || ''} ${attachedEntityLabel}`.toLowerCase();
    const filteredChildren = filterHierarchyNodes(node.children || [], trimmedQuery);

    if (label.includes(trimmedQuery) || filteredChildren.length) {
      results.push({
        ...node,
        children: filteredChildren,
      });
    }

    return results;
  }, []);
}

function normalizeHierarchyNodes(nodes) {
  return (nodes || []).map((node) => {
    const normalizedChildren = normalizeHierarchyNodes(node.children || []);

    return {
      ...node,
      attached_entities: node.attached_entities || [],
      children: normalizedChildren,
    };
  });
}

function parseHierarchyTree(treeJson) {
  if (Array.isArray(treeJson)) return treeJson;
  if (typeof treeJson !== 'string') return [];

  try {
    const parsedTree = JSON.parse(treeJson);
    return Array.isArray(parsedTree) ? parsedTree : [];
  } catch {
    return [];
  }
}

function countHierarchyAttachedEntities(nodes) {
  return (nodes || []).reduce(
    (count, node) =>
      count +
      (node.attached_entities || []).length +
      countHierarchyAttachedEntities(node.children || []),
    0
  );
}

function removeHierarchyNode(nodes, nodeId) {
  return (nodes || [])
    .filter((node) => String(node.id) !== String(nodeId))
    .map((node) => ({
      ...node,
      children: removeHierarchyNode(node.children || [], nodeId),
    }));
}

function renameHierarchyNode(nodes, nodeId, nextName) {
  return (nodes || []).map((node) => {
    if (String(node.id) === String(nodeId)) {
      const trimmedName = nextName.trim();
      const normalizedSlug = trimmedName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

      return {
        ...node,
        name: trimmedName,
        slug: normalizedSlug || node.slug,
        metadata: JSON.stringify({ displayName: trimmedName }),
      };
    }

    if (!node.children?.length) return node;

    return {
      ...node,
      children: renameHierarchyNode(node.children, nodeId, nextName),
    };
  });
}

const CatalogSection = ({
  title,
  description,
  icon: SectionIcon,
  items,
  values,
  enabledCount,
  totalCount,
  allEnabled,
  onToggleAll,
  onToggleItem,
  onAddItem,
  onRemoveItem,
  policyItems,
  onAddPolicyItem,
  itemApiMessage,
  itemApiMessageType,
  itemApiLoading,
}) => {
  const { t: tr } = useTranslation();
  const [open, setOpen] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [_addingPolicy, setAddingPolicy] = useState(false);
  const [newPolicyLabel, setNewPolicyLabel] = useState('');
  const [newPolicyDesc, setNewPolicyDesc] = useState('');
  const [newPolicyCat, _setNewPolicyCat] = useState('documentation');

  const SafeSectionIcon = SectionIcon || Briefcase;

  const handleAdd = async () => {
    const trimmed = newItemName.trim();
    if (!trimmed || itemApiLoading) return;

    const success = await onAddItem(trimmed);
    if (success) {
      setNewItemName('');
      setAdding(false);
    }
  };

  const _handleAddPolicy = () => {
    const trimmed = newPolicyLabel.trim();
    const key = trimmed.toLowerCase().replace(/\s+/g, '_');

    if (!trimmed || policyItems.some((p) => p.key === key)) return;

    onAddPolicyItem({
      key,
      label: trimmed,
      description:
        newPolicyDesc.trim() ||
        tr('settings.catalog.policy.defaultRequirementDescription', {
          defaultValue: 'Custom requirement',
        }),
      category: newPolicyCat,
      mandatory: false,
      enabled: true,
    });

    setNewPolicyLabel('');
    setNewPolicyDesc('');
    setAddingPolicy(false);
  };

  const safeItems = items || [];
  const safePolicyItems = policyItems || [];
  const activePolicyCount = safePolicyItems.filter((p) => p.enabled).length;

  return (
    <div className="rounded-xl border border-border overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-4 hover:bg-muted/30 transition-colors"
        type="button"
      >
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <SafeSectionIcon className="h-4 w-4 text-primary" />
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold text-foreground">{title}</p>
            <p className="text-xs text-muted-foreground">{description}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Badge variant="secondary" className="text-xs">
            {enabledCount}/{totalCount}
          </Badge>
          <ChevronDown
            className={`h-4 w-4 text-muted-foreground transition-transform ${open ? '' : '-rotate-90'}`}
          />
        </div>
      </button>

      {open && (
        <div className="border-t border-border px-4 pb-4 pt-3 space-y-2">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/50">
            <Label className="text-xs text-muted-foreground">
              {tr('common.toggleAll', { defaultValue: 'Toggle all' })}
            </Label>
            <Switch checked={allEnabled} onCheckedChange={onToggleAll} className="data-[state=checked]:bg-[#4ebdc7]" />
          </div>

          {itemApiMessage && (
            <div
              className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                itemApiMessageType === 'success'
                  ? 'border-green-200 bg-green-50 text-green-700 dark:border-green-500/30 dark:bg-green-500/10 dark:text-green-300'
                  : 'border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300'
              }`}
            >
              {itemApiMessage}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            {safeItems.map((item) => {
              const ItemIcon = item?.icon || Users;

              return (
                <div
                  key={item.key}
                  className={`flex items-center justify-between p-2.5 rounded-lg border transition-colors group ${
                    values[item.key]
                      ? 'border-primary/30 bg-primary/5 dark:border-primary/40 dark:bg-primary/10'
                      : 'border-border bg-card opacity-70 dark:border-slate-700 dark:bg-slate-900/70'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <ItemIcon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="text-xs font-medium text-foreground truncate">{item.label}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onRemoveItem(item.key)}
                      className="opacity-0 group-hover:opacity-100 text-destructive hover:text-destructive/80 transition-opacity p-0.5"
                      title={tr('common.removeItem', { defaultValue: 'Remove item' })}
                      type="button"
                    >
                      <Plus className="h-3 w-3 rotate-45" />
                    </button>

                    <Switch
                      checked={!!values[item.key]}
                      onCheckedChange={() => onToggleItem(item.key)}
                      className="scale-75 data-[state=checked]:bg-[#4ebdc7]"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {adding ? (
            <div className="mt-2 flex items-center gap-2">
              <Input
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                placeholder={tr('common.enterItemName', {
                  defaultValue: 'Enter item name...',
                })}
                className="h-8 text-xs"
                onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                autoFocus
                maxLength={50}
              />
              <Button
                size="sm"
                variant="default"
                className="inline-flex h-[32px] min-w-[88px] items-center justify-center rounded-md bg-[#4cbcc5] px-4 text-[11px] font-medium text-white transition-colors hover:bg-[#43aeb7]"
                onClick={handleAdd}
                disabled={!newItemName.trim() || itemApiLoading}
              >
                {itemApiLoading
                  ? tr('common.adding', { defaultValue: 'Adding...' })
                  : tr('common.add', { defaultValue: 'Add' })}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 text-xs px-2"
                onClick={() => {
                  setAdding(false);
                  setNewItemName('');
                }}
                disabled={itemApiLoading}
              >
                {tr('common.cancel', { defaultValue: 'Cancel' })}
              </Button>
            </div>
          ) : (
            <button
              onClick={() => setAdding(true)}
              className="mt-2 flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-primary transition-colors hover:text-primary/80"
              type="button"
            >
              <Plus className="h-3.5 w-3.5" />
              {tr('common.addItem', { defaultValue: 'Add item' })}
            </button>
          )}

          <Separator />

          <div className="group relative">
            <div className="w-full flex items-center justify-between py-2 opacity-50 cursor-not-allowed">
              <div className="flex items-center gap-2">
                <Bot className="h-3.5 w-3.5 text-primary" />
                <span className="text-xs font-semibold text-foreground">
                  {tr('settings.catalog.policyAgentTitle', {
                    defaultValue: 'Catalog Policy Agent',
                  })}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px]">
                  {tr('settings.catalog.policyAgentActiveCount', {
                    defaultValue: '{{active}}/{{total}} active',
                    active: activePolicyCount,
                    total: safePolicyItems.length,
                  })}
                </Badge>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
            </div>

            <div className="pointer-events-none absolute -top-9 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md border border-border bg-background px-2 py-1 text-[10px] text-muted-foreground opacity-0 shadow-md transition-opacity group-hover:opacity-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
              {tr('common.comingSoon', { defaultValue: 'Coming Soon' })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export function CatalogSettings({
  refreshCatalogData,
  treeJson,
  refetchTenantTree,
}) {
  const { t: tr } = useTranslation();
  const [addingSection, setAddingSection] = useState(false);
  const [newSectionName, setNewSectionName] = useState('');
  const [newSectionDesc, setNewSectionDesc] = useState('');
  const [apiMessage, setApiMessage] = useState('');
  const [apiMessageType, setApiMessageType] = useState('');
  const [pendingRefresh, setPendingRefresh] = useState(false);
  const [hierarchyData, setHierarchyData] = useState(() =>
    normalizeHierarchyNodes(parseHierarchyTree(treeJson))
  );
  const [hierarchySearch, setHierarchySearch] = useState('');
  const [hierarchyExpanded, setHierarchyExpanded] = useState(() =>
    buildHierarchyExpansionState(normalizeHierarchyNodes(parseHierarchyTree(treeJson)), true)
  );
  const [pendingHierarchyParentId, setPendingHierarchyParentId] = useState(null);
  const [pendingHierarchyMode, setPendingHierarchyMode] = useState('catalog');
  const [pendingHierarchyName, setPendingHierarchyName] = useState('');
  const [editingHierarchyId, setEditingHierarchyId] = useState(null);
  const [editingHierarchyName, setEditingHierarchyName] = useState('');
  const email = useSelector((state) => state.UserReducer?.email ?? "");
  const user = email?.split('@')[0];

  useEffect(() => {
    const nextHierarchyTree = normalizeHierarchyNodes(parseHierarchyTree(treeJson));
    setHierarchyData(nextHierarchyTree);
    setHierarchyExpanded(buildHierarchyExpansionState(nextHierarchyTree, true));
  }, [treeJson]);

  const [createNodeMutation, { loading: addCatalogLoading }] = useMutation(CreateNodeMutation);

  const clearMainMessage = () => {
    setApiMessage('');
    setApiMessageType('');
    setPendingRefresh(false);
  };

  const handleCloseSuccessMessage = async () => {
    const shouldRefreshCatalog = pendingRefresh;
    clearMainMessage();

    if (shouldRefreshCatalog && refreshCatalogData) {
      await refreshCatalogData();
    }
  };

  const addNewSection = async () => {
    const trimmed = newSectionName.trim();

    if (!trimmed) return;

    setApiMessage('');
    setApiMessageType('');
    setPendingRefresh(false);

    try {
      createNodeMutation({variables: {
        input: {
          parentId:null, 
          name:trimmed, 
          slug: trimmed.toLowerCase().replace(/\s+/g, '-'),
          description: `${trimmed} sub-level`,
          sortOrder: 100,
          metadata: JSON.stringify({ displayName: trimmed }),
          createdBy: user || ""
        },
        tenantCode: "marketplace"
      }}).then((response) => {
        if (response?.data?.createNode?.statusCode === 200) {
          const message =  tr('settings.catalog.messages.catalogAdded', {
              defaultValue: 'Catalog added successfully',
            });

          setApiMessage(message);
          setApiMessageType('success');
          refetchTenantTree();
          setNewSectionName('');
          setNewSectionDesc('');
          setAddingSection(false);
        }
      });
    } catch (error) {
      let errorMessage = tr('settings.catalog.errors.addCatalogGeneric', {
        defaultValue: 'Something went wrong while adding catalog',
      });

      if (error?.graphQLErrors?.length) {
        errorMessage = error.graphQLErrors.map((err) => err.message).join(', ');
      } else if (error?.networkError) {
        errorMessage =
          error.networkError.message ||
          tr('common.networkErrorOccurred', {
            defaultValue: 'Network error occurred',
          });
      } else if (error?.message) {
        errorMessage = error.message;
      }

      setApiMessage(errorMessage);
      setApiMessageType('error');
    }
  };

  const hierarchyCatalogCount = countHierarchyNodes(hierarchyData);
  const hierarchyLeafCount = countHierarchyAttachedEntities(hierarchyData);
  const hierarchyMaxDepth = getHierarchyMaxDepth(hierarchyData);
  const hierarchyDepths = collectHierarchyDepths(hierarchyData);
  const visibleHierarchyNodes = filterHierarchyNodes(hierarchyData, hierarchySearch);
  const canCollapseHierarchy = Object.values(hierarchyExpanded).some(Boolean);

  const toggleHierarchyNode = (nodeId) => {
    setHierarchyExpanded((prev) => ({
      ...prev,
      [nodeId]: !prev[nodeId],
    }));
  };

  const toggleAllHierarchyNodes = () => {
    setHierarchyExpanded(buildHierarchyExpansionState(hierarchyData, !canCollapseHierarchy));
  };

  const openHierarchyComposer = (parentNode, mode) => {
    setPendingHierarchyParentId(parentNode.id);
    setPendingHierarchyMode(mode);
    setPendingHierarchyName('');
    setEditingHierarchyId(null);
    setEditingHierarchyName('');
    setHierarchyExpanded((prev) => ({
      ...prev,
      [parentNode.id]: true,
    }));
  };

  const cancelHierarchyComposer = () => {
    setPendingHierarchyParentId(null);
    setPendingHierarchyName('');
  };

  const saveHierarchyChild = (parentNode) => {
    const trimmedName = pendingHierarchyName.trim();
    if (!trimmedName) return;

    const normalizedSlug = trimmedName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    
    createNodeMutation({variables: {
      input: {
        parentId:parentNode.id, 
        name:trimmedName, 
        slug: normalizedSlug,
        description: `${trimmedName} sub-level`,
        sortOrder: 100,
        metadata: JSON.stringify({ displayName: trimmedName }),
        createdBy: user || ""
      },
      tenantCode: "marketplace"
    }}).then((response) => {
      if (response?.data?.createNode?.statusCode === 200) {
        const message =  tr('settings.catalog.messages.catalogAdded', {
          defaultValue: 'Catalog added successfully',
        });
        setApiMessage(message);
        setApiMessageType('success');
        refetchTenantTree();
      }
    });

    // const childNode = {
    //   id: nextId,
    //   parent_id: parentNode.id,
    //   name: trimmedName,
    //   slug: normalizedSlug || `node-${nextId}`,
    //   description: `${trimmedName} sub-level`,
    //   depth: nextDepth,
    //   sort_order: ((parentNode.children || []).length + 1) * 100,
    //   status: 'active',
    //   metadata: JSON.stringify({ displayName: trimmedName }),
    //   created_by: null,
    //   created_at: new Date().toISOString(),
    //   updated_at: new Date().toISOString(),
    //   archived_at: null,
    //   attached_entities: [],
    //   children: [],
    // };

    // setHierarchyData((prev) => addHierarchyChild(prev, parentNode.id, childNode));
    // setHierarchyExpanded((prev) => ({
    //   ...prev,
    //   [parentNode.id]: true,
    //   [nextId]: true,
    // }));
    // cancelHierarchyComposer();
  };

  const startHierarchyRename = (node) => {
    setEditingHierarchyId(node.id);
    setEditingHierarchyName(node.name);
    setPendingHierarchyParentId(null);
    setPendingHierarchyName('');
  };

  const saveHierarchyRename = (nodeId) => {
    const trimmedName = editingHierarchyName.trim();
    if (!trimmedName) return;

    setHierarchyData((prev) => renameHierarchyNode(prev, nodeId, trimmedName));
    setEditingHierarchyId(null);
    setEditingHierarchyName('');
  };

  const removeHierarchyItem = (nodeId) => {
    setHierarchyData((prev) => removeHierarchyNode(prev, nodeId));
    setHierarchyExpanded((prev) => {
      const next = { ...prev };
      delete next[nodeId];
      return next;
    });

    if (pendingHierarchyParentId === nodeId) {
      cancelHierarchyComposer();
    }

    if (editingHierarchyId === nodeId) {
      setEditingHierarchyId(null);
      setEditingHierarchyName('');
    }
  };

  const renderHierarchyNode = (node) => {
    const hasChildren = !!node?.children?.length;
    const hasExpandableContent = hasChildren;
    const isExpanded = hierarchyExpanded[node.id] ?? true;
    const displayName = node.name;
    const levelStyle = HIERARCHY_LEVEL_STYLES[node.depth] || HIERARCHY_LEVEL_STYLES[1];
    const directSubLevelCount = (node.children || []).length;
    const directAssetCount = (node.attached_entities || []).length;
    const isEditing = editingHierarchyId === node.id;
    const showComposer = pendingHierarchyParentId === node.id;

    return (
      <div key={node.id} className="space-y-1.5">
        <div style={{ paddingLeft: `${Math.max(node.depth - 1, 0) * 24}px` }}>
          <div className={`flex items-center gap-3 rounded-xl border px-3 py-1.5 shadow-sm transition-colors dark:shadow-black/20 ${levelStyle.row}`}>
            <button
              type="button"
              onClick={() => hasExpandableContent && toggleHierarchyNode(node.id)}
              className={`flex h-5 w-5 items-center justify-center rounded-full border border-white/80 bg-white/80 dark:border-slate-600/80 dark:bg-slate-900/80 ${hasExpandableContent ? 'cursor-pointer' : 'cursor-default'}`}
              disabled={!hasExpandableContent}
              aria-label={hasExpandableContent ? `${isExpanded ? 'Collapse' : 'Expand'} ${displayName}` : undefined}
            >
              {hasExpandableContent ? (
                <ChevronDown className={`h-3.5 w-3.5 text-slate-600 transition-transform dark:text-slate-300 ${isExpanded ? '' : '-rotate-90'}`} />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-slate-300 dark:bg-slate-500" />
              )}
            </button>

            <Badge variant="outline" className={`text-[10px] font-mono font-semibold tabular-nums px-1.5 py-0.5 rounded ${levelStyle.badge}`}>
              L{node.depth}
            </Badge>

            {hasExpandableContent ? (
              <FolderOpen className={`h-4 w-4 ${levelStyle.icon}`} />
            ) : (
              <Folder className={`h-4 w-4 ${levelStyle.icon}`} />
            )}

            <div className="min-w-0 flex-1">
              {isEditing ? (
                <div className="flex items-center gap-2">
                  <Input
                    value={editingHierarchyName}
                    onChange={(event) => setEditingHierarchyName(event.target.value)}
                    className="h-8 rounded-lg border-white/80 bg-white text-xs dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                    autoFocus
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') saveHierarchyRename(node.id);
                      if (event.key === 'Escape') {
                        setEditingHierarchyId(null);
                        setEditingHierarchyName('');
                      }
                    }}
                  />
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 rounded-md bg-slate-900 px-3 text-[11px] text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
                    onClick={() => saveHierarchyRename(node.id)}
                    disabled={!editingHierarchyName.trim()}
                  >
                    {tr('common.save', { defaultValue: 'Save' })}
                  </Button>
                </div>
              ) : (
                <div className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{displayName}</div>
              )}
            </div>

            <div className="ml-auto flex flex-wrap items-center gap-2 text-[10px] text-slate-500 dark:text-slate-300">
              {(directSubLevelCount > 0 || directAssetCount > 0) ? (
                <Badge variant="secondary" className="rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-semibold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                  <span className="inline-flex items-center gap-1">{directSubLevelCount} <Folder className="h-3 w-3" /></span>
                  <span className="mx-1">-</span>
                  <span className="inline-flex items-center gap-1">{directAssetCount} <Bot className="h-3 w-3" /></span>
                </Badge>
              ) : null}

              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-white/70 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-800/70"
                onClick={() => openHierarchyComposer(node, 'catalog')}
                disabled={Number(node.depth) >= 9}
              >
                <Plus className="h-3.5 w-3.5" />
                {tr('settings.catalog.hierarchy.subLabel', { defaultValue: 'Sub' })}
              </button>

              <button
                type="button"
                className="rounded-md p-1.5 text-slate-700 transition-colors hover:bg-white/70 dark:text-slate-200 dark:hover:bg-slate-800/70"
                onClick={() => startHierarchyRename(node)}
              >
                <Pencil className="h-4 w-4" />
              </button>

              <button
                type="button"
                className="rounded-md p-1.5 text-red-500 transition-colors hover:bg-white/70 dark:text-red-300 dark:hover:bg-slate-800/70"
                onClick={() => removeHierarchyItem(node.id)}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {showComposer ? (
          <div style={{ paddingLeft: `${Math.max(node.depth, 0) * 24}px` }}>
            <div className="mt-1 flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white px-3 py-2 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/20">
              <Input
                value={pendingHierarchyName}
                onChange={(event) => setPendingHierarchyName(event.target.value)}
                placeholder={
                  pendingHierarchyMode === 'agent'
                    ? tr('settings.catalog.hierarchy.agentInputPlaceholder', {
                        defaultValue: 'Enter agent name',
                      })
                    : tr('settings.catalog.hierarchy.subLevelInputPlaceholder', {
                        defaultValue: 'Enter sub level name',
                      })
                }
                className="h-8 rounded-lg border-slate-200 bg-white text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                autoFocus
                onKeyDown={(event) => {
                  if (event.key === 'Enter') saveHierarchyChild(node);
                  if (event.key === 'Escape') cancelHierarchyComposer();
                }}
              />
              <Button
                type="button"
                size="sm"
                className="h-8 rounded-md bg-[#4ebdc7] px-3 text-[11px] text-white hover:bg-[#0f766e]"
                onClick={() => saveHierarchyChild(node)}
                disabled={!pendingHierarchyName.trim()}
              >
                {pendingHierarchyMode === 'agent'
                  ? tr('settings.catalog.hierarchy.addAgent', { defaultValue: 'Add agent' })
                  : tr('settings.catalog.hierarchy.addSubLevel', { defaultValue: 'Add sub level' })}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-8 rounded-lg px-3 text-[11px]"
                onClick={cancelHierarchyComposer}
              >
                {tr('common.cancel', { defaultValue: 'Cancel' })}
              </Button>
            </div>
          </div>
        ) : null}

        {hasExpandableContent && isExpanded && (
          <div className="space-y-1.5">
            {node.children.map((childNode) => renderHierarchyNode(childNode))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="mt-4 text-[15px] font-semibold leading-[1.2] md:text-[17px] text-foreground flex items-center gap-2">
            <Eye className="h-5 w-5 text-[#4ebdc7]" />
            {tr('settings.catalog.visibilityTitle', {
              defaultValue: 'Catalog Hierarchy',
            })}
          </CardTitle>
          <CardDescription>
            {tr('settings.catalog.visibilitySubtitle', {
              defaultValue:
                'Build a nested navigation tree up to 9 levels deep. Each level can contain sub-catalogs or assets.',
            })}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  {hierarchyDepths.map((depth) => {
                    const levelStyle = HIERARCHY_LEVEL_STYLES[depth] || HIERARCHY_LEVEL_STYLES[1];

                    return (
                      <span
                        key={depth}
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${levelStyle.badge}`}
                      >
                        L{depth}
                      </span>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary" className="rounded-full bg-violet-50 px-3 py-1 text-[10px] font-medium text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                    {tr('settings.catalog.hierarchy.catalogCount', {
                      defaultValue: '{{count}} catalogs',
                      count: hierarchyCatalogCount,
                    })}
                  </Badge>
                  <Badge variant="secondary" className="rounded-full bg-indigo-50 px-3 py-1 text-[10px] font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                    {tr('settings.catalog.hierarchy.leafCount', {
                      defaultValue: '{{count}} assets',
                      count: hierarchyLeafCount,
                    })}
                  </Badge>
                  <Badge variant="outline" className="rounded-full border-slate-200 px-3 py-1 text-[10px] font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300">
                    {tr('settings.catalog.hierarchy.depthBadge', {
                      defaultValue: 'Depth {{depth}}/9',
                      depth: hierarchyMaxDepth,
                    })}
                  </Badge>
                </div>
              </div>

              <div className="flex flex-col gap-3 lg:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                  <Input
                    value={hierarchySearch}
                    onChange={(event) => setHierarchySearch(event.target.value)}
                    placeholder={tr('settings.catalog.hierarchy.searchPlaceholder', {
                      defaultValue: 'Search catalogs and agents...',
                    })}
                    className="h-10 rounded-xl border-slate-200 bg-white pl-10 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                  />
                </div>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 rounded-md border-slate-200 bg-white px-4 text-xs text-slate-700 hover:bg-slate-50 hover:text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                    onClick={toggleAllHierarchyNodes}
                  >
                    {canCollapseHierarchy
                      ? tr('common.collapseAll', { defaultValue: 'Collapse all' })
                      : tr('common.expandAll', { defaultValue: 'Expand all' })}
                  </Button>

                  <Button
                    type="button"
                    className="h-10 rounded-md bg-[#4ebdc7] px-4 text-xs font-medium text-white hover:bg-[#0f766e]"
                    onClick={() => {
                      setAddingSection(true);
                      clearMainMessage();
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {tr('settings.catalog.addL1Catalog', {
                      defaultValue: 'Add L1 Catalog',
                    })}
                  </Button>
                </div>
              </div>

              {addingSection ? (
                <div className="rounded-[18px] border border-dashed border-slate-300 bg-slate-50/60 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/60 dark:shadow-black/20">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
                    <div className="flex-1 space-y-2">
                      <Label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        {tr('settings.catalog.newL1CatalogLabel', {
                          defaultValue: 'L1 catalog name',
                        })}
                      </Label>
                      <Input
                        value={newSectionName}
                        onChange={(event) => setNewSectionName(event.target.value)}
                        placeholder={tr('settings.catalog.newL1CatalogPlaceholder', {
                          defaultValue: 'Enter top-level catalog name',
                        })}
                        className="h-10 rounded-xl border-slate-200 bg-white text-sm shadow-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                        autoFocus
                        maxLength={80}
                      />
                    </div>

                    <div className="flex-1 space-y-2">
                      <Label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        {tr('settings.catalog.newL1CatalogDescriptionLabel', {
                          defaultValue: 'Description',
                        })}
                      </Label>
                      <Input
                        value={newSectionDesc}
                        onChange={(event) => setNewSectionDesc(event.target.value)}
                        placeholder={tr('settings.catalog.newL1CatalogDescriptionPlaceholder', {
                          defaultValue: 'Optional short description',
                        })}
                        className="h-10 rounded-xl border-slate-200 bg-white text-sm shadow-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                        maxLength={160}
                      />
                    </div>

                    <div className="flex gap-2 lg:pb-[1px]">
                      <Button
                        type="button"
                        className="h-10 rounded-md bg-[#4ebdc7] px-4 text-xs font-medium text-white hover:bg-[#0f766e]"
                        onClick={addNewSection}
                        disabled={!newSectionName.trim() || addCatalogLoading}
                      >
                        {addCatalogLoading
                          ? tr('common.adding', { defaultValue: 'Adding...' })
                          : tr('common.add', { defaultValue: 'Add' })}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        className="h-10 rounded-md px-4 text-xs text-slate-700 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                        onClick={() => {
                          setAddingSection(false);
                          setNewSectionName('');
                          setNewSectionDesc('');
                        }}
                        disabled={addCatalogLoading}
                      >
                        {tr('common.cancel', { defaultValue: 'Cancel' })}
                      </Button>
                    </div>
                  </div>
                </div>
              ) : null}

              <div className="rounded-[18px] border border-slate-200 bg-white p-3 shadow-inner dark:border-slate-700 dark:bg-slate-950 dark:shadow-black/20">
                <div className="space-y-1.5">
                  {visibleHierarchyNodes.length ? (
                    visibleHierarchyNodes.map((node) => renderHierarchyNode(node))
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                      {tr('settings.catalog.hierarchy.emptySearch', {
                        defaultValue: 'No catalogs matched your search.',
                      })}
                    </div>
                  )}
                </div>
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {tr('settings.catalog.hierarchy.tip', {
                  defaultValue:
                    'Tip: use search to narrow the tree, collapse all for a top-level overview, and add new L1 catalogs from the primary action.',
                })}
              </p>
            </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="fmt-4 text-[15px] font-semibold leading-[1.2] md:text-[17px] text-foreground flex items-center gap-2">
            <Layers className="h-5 w-5 text-[#4ebdc7]" />
            {tr('settings.catalog.displayCardPolicyTitle', {
              defaultValue: 'Display Card Policy',
            })}
          </CardTitle>
          <CardDescription>
            {tr('settings.catalog.displayCardPolicySubtitle', {
              defaultValue:
                'Control what information is shown on each agent card in the marketplace UI',
            })}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            {DISPLAY_CARD_FIELDS.map((field) => {
              const FieldIcon = field.icon || FileText;

              return (
                <div
  key={field.key}
  className="flex items-center justify-between rounded-lg border border-border bg-card p-3 opacity-70 dark:border-slate-700 dark:bg-slate-900/70"
>
  <div className="flex items-start gap-2 min-w-0">
    <FieldIcon className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
    <div className="min-w-0">
      <p className="text-xs font-medium text-foreground">
        {tr(field.labelKey, { defaultValue: field.defaultLabel })}
      </p>
      <p className="text-[10px] text-muted-foreground">
        {tr(field.descriptionKey, { defaultValue: field.defaultDescription })}
      </p>
    </div>
  </div>

                  <Switch
                    checked={false}
                    disabled
                    className="scale-75 cursor-not-allowed opacity-50 data-[state=checked]:bg-muted data-[state=unchecked]:bg-muted"
                  />
                </div>
              );
            })}
          </div>

          <div className="mt-4 rounded-lg border border-border bg-muted/30 p-3 dark:border-slate-700 dark:bg-slate-900/70">
            <p className="text-[11px] text-muted-foreground">
              <span className="font-medium text-foreground">
                {tr('settings.catalog.displayCard.comingSoonLabel', { defaultValue: 'Coming soon:' })}
              </span>{' '}
              {tr('settings.catalog.displayCard.comingSoonText', {
                defaultValue: 'Display card policy controls are currently unavailable.',
              })}
            </p>
          </div>
        </CardContent>
      </Card>

      {apiMessage && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm font-medium ${
            apiMessageType === 'success'
              ? 'border-green-200 bg-green-50 text-green-700'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="pr-2">
              <p>{apiMessage}</p>
              {apiMessageType === 'success' && pendingRefresh && (
                <p className="mt-1 text-xs opacity-80">
                  {tr('settings.catalog.refreshHint', {
                    defaultValue: 'Click close to refresh and load the updated data.',
                  })}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleCloseSuccessMessage}
              className="shrink-0 rounded-md p-1 hover:bg-muted transition-colors"
              title={tr('common.closeMessage', { defaultValue: 'Close message' })}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* <div className="space-y-3">
        <div className="flex justify-end">
          <Button className="gap-2 bg-[#4ebdc7] hover:bg-[#4ebdc7]/80" onClick={handleSaveCatalogSettings} disabled={isSaving}>
            <Save className="h-4 w-4" />
            {isSaving
              ? tr('common.saving', { defaultValue: 'Saving...' })
              : tr('settings.catalog.saveSettings', {
                  defaultValue: 'Save Catalog Settings',
                })}
          </Button>
        </div>
      </div> */}
    </div>
  );
}