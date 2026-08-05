import React, { useEffect, useState } from 'react';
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
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DEFAULT_CATALOG_POLICY, POLICY_CATEGORIES } from '@/data/catalogPolicy';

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
    row: "border-sky-200 bg-sky-50",
    hover: "hover:border-sky-400 hover:bg-sky-100 hover:shadow-sky-200/60",
    selected: "border-sky-500 bg-sky-100 ring-2 ring-sky-300 shadow-md",
    badge: "border-sky-200 bg-sky-100 text-sky-700",
    icon: "text-sky-600",
  },
  2: {
    row: "border-cyan-200 bg-cyan-50",
    hover: "hover:border-cyan-400 hover:bg-cyan-100 hover:shadow-cyan-200/60",
    selected: "border-cyan-500 bg-cyan-100 ring-2 ring-cyan-300 shadow-md",
    badge: "border-cyan-200 bg-cyan-100 text-cyan-700",
    icon: "text-cyan-600",
  },
  3: {
    row: "border-amber-200 bg-amber-50",
    hover: "hover:border-amber-400 hover:bg-amber-100 hover:shadow-amber-200/60",
    selected: "border-amber-500 bg-amber-100 ring-2 ring-amber-300 shadow-md",
    badge: "border-amber-200 bg-amber-100 text-amber-700",
    icon: "text-amber-600",
  },
  4: {
    row: "border-violet-200 bg-violet-50",
    hover: "hover:border-violet-400 hover:bg-violet-100 hover:shadow-violet-200/60",
    selected: "border-violet-500 bg-violet-100 ring-2 ring-violet-300 shadow-md",
    badge: "border-violet-200 bg-violet-100 text-violet-700",
    icon: "text-violet-600",
  },
  5: {
    row: "border-emerald-200 bg-emerald-50",
    hover: "hover:border-emerald-400 hover:bg-emerald-100 hover:shadow-emerald-200/60",
    selected: "border-emerald-500 bg-emerald-100 ring-2 ring-emerald-300 shadow-md",
    badge: "border-emerald-200 bg-emerald-100 text-emerald-700",
    icon: "text-emerald-600",
  },
  6: {
    row: "border-rose-200 bg-rose-50",
    hover: "hover:border-rose-400 hover:bg-rose-100 hover:shadow-rose-200/60",
    selected: "border-rose-500 bg-rose-100 ring-2 ring-rose-300 shadow-md",
    badge: "border-rose-200 bg-rose-100 text-rose-700",
    icon: "text-rose-600",
  },
  7: {
    row: "border-indigo-200 bg-indigo-50",
    hover: "hover:border-indigo-400 hover:bg-indigo-100 hover:shadow-indigo-200/60",
    selected: "border-indigo-500 bg-indigo-100 ring-2 ring-indigo-300 shadow-md",
    badge: "border-indigo-200 bg-indigo-100 text-indigo-700",
    icon: "text-indigo-600",
  },
  8: {
    row: "border-pink-200 bg-pink-50",
    hover: "hover:border-pink-400 hover:bg-pink-100 hover:shadow-pink-200/60",
    selected: "border-pink-500 bg-pink-100 ring-2 ring-pink-300 shadow-md",
    badge: "border-pink-200 bg-pink-100 text-pink-700",
    icon: "text-pink-600",
  },
  9: {
    row: "border-lime-200 bg-lime-50",
    hover: "hover:border-lime-400 hover:bg-lime-100 hover:shadow-lime-200/60",
    selected: "border-lime-500 bg-lime-100 ring-2 ring-lime-300 shadow-md",
    badge: "border-lime-200 bg-lime-100 text-lime-700",
    icon: "text-lime-600",
  },
};

const HIERARCHY_GUIDE_SPACING = 18;

function buildHierarchyExpansionState(nodes, expanded, state = {}) {
  (nodes || []).forEach((node) => {
    if (node?.children?.length) {
      state[node.id] = expanded;
      buildHierarchyExpansionState(node.children, expanded, state);
    }
  });

  return state;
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
  onRemoveItem,
  policyItems,
  onAddPolicyItem,
  itemApiMessage,
  itemApiMessageType,
}) => {
  const { t: tr } = useTranslation();
  const [open, setOpen] = useState(true);
  const [_addingPolicy, setAddingPolicy] = useState(false);
  const [newPolicyLabel, setNewPolicyLabel] = useState('');
  const [newPolicyDesc, setNewPolicyDesc] = useState('');
  const [newPolicyCat, _setNewPolicyCat] = useState('documentation');

  const SafeSectionIcon = SectionIcon || Briefcase;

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
            className={`h-4 w-4 text-muted-foreground transition-transform ${open ? '' : '-rotate-180'}`}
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
                  ? 'border-green-200 bg-green-50 text-green-700'
                  : 'border-red-200 bg-red-50 text-red-700'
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
                    values[item.key] ? 'border-primary/30 bg-primary/5': 'border-border bg-card opacity-70'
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

            <div className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 rounded-md border border-border bg-background px-2 py-1 text-[10px] text-muted-foreground opacity-0 shadow-md transition-opacity whitespace-nowrap group-hover:opacity-100 z-10">
              {tr('common.comingSoon', { defaultValue: 'Coming Soon' })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export function CatalogList({
  refreshCatalogData,
  treeJson,
  setCatalogID,
  catalogID
}) {
  const { t: tr } = useTranslation();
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
  const [editingHierarchyId, setEditingHierarchyId] = useState(null);
  const [editingHierarchyName, setEditingHierarchyName] = useState('');

  useEffect(() => {
    const nextHierarchyTree = normalizeHierarchyNodes(parseHierarchyTree(treeJson));
    setHierarchyData(nextHierarchyTree);
    setHierarchyExpanded(buildHierarchyExpansionState(nextHierarchyTree, true));
  }, [treeJson]);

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

  const visibleHierarchyNodes = filterHierarchyNodes(hierarchyData, hierarchySearch);

  const toggleHierarchyNode = (nodeId) => {
    setHierarchyExpanded((prev) => ({
      ...prev,
      [nodeId]: !prev[nodeId],
    }));
  };  

  const saveHierarchyRename = (nodeId) => {
    const trimmedName = editingHierarchyName.trim();
    if (!trimmedName) return;

    setHierarchyData((prev) => renameHierarchyNode(prev, nodeId, trimmedName));
    setEditingHierarchyId(null);
    setEditingHierarchyName('');
  };

  const renderHierarchyNode = (node) => {
    const hasChildren = !!node?.children?.length;
    const hasExpandableContent = hasChildren;
    const isExpanded = hierarchyExpanded[node.id] ?? true;
    const displayName = node.name;
    // const levelStyle = HIERARCHY_LEVEL_STYLES[node.depth] || HIERARCHY_LEVEL_STYLES[1];
    // const directSubLevelCount = (node.children || []).length;
    // const directAssetCount = (node.attached_entities || []).length;
    const isEditing = editingHierarchyId === node.id;
    const depthOffset = Math.max(Number(node.depth) - 1, 0) * HIERARCHY_GUIDE_SPACING;
    const guideColumns = Array.from({ length: Math.max(Number(node.depth) - 1, 0) });
    // const showComposer = pendingHierarchyParentId === node.id;

    return (
        <div key={node.id}>
          <div className="relative" style={{ paddingLeft: `${depthOffset}px`, cursor: `${!hasChildren ? "pointer": ""}` }}>
            {guideColumns.map((_, index) => (
              <span
                key={`guide-${node.id}-${index}`}
                aria-hidden="true"
                className="absolute top-0 -bottom-px z-10 w-px bg-slate-200 dark:bg-slate-800"
                style={{ left: `${index * HIERARCHY_GUIDE_SPACING + 9}px` }}
              />
            ))}

            {Number(node.depth) > 1 ? (
              <span
                aria-hidden="true"
                className="absolute top-1/2 h-px bg-slate-200 dark:bg-slate-800"
                style={{ left: `${depthOffset - 9}px`, width: '12px' }}
              />
            ) : null}

            <div className="group flex min-h-[34px] items-center gap-2 rounded-md px-2 py-1.5 text-slate-700 transition-colors hover:bg-[#f3fbfa] dark:text-slate-200 dark:hover:bg-slate-900/70"
            onClick={() => {if(!hasChildren){
              setCatalogID(node.id)}}
            }
            >
              <button
                type="button"
                onClick={() => hasExpandableContent && toggleHierarchyNode(node.id)}
                className={`flex h-4 w-4 items-center justify-center rounded-sm text-slate-400 transition-colors ${hasExpandableContent ? 'cursor-pointer hover:text-slate-600 dark:hover:text-slate-200' : 'cursor-default'}`}
                disabled={!hasExpandableContent}
                aria-label={hasExpandableContent ? `${isExpanded ? 'Collapse' : 'Expand'} ${displayName}` : undefined}
              >
                {hasExpandableContent ? (
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isExpanded ? '' : '-rotate-180'}`} />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-400 dark:bg-slate-500" />
                )}
              </button>
              {hasExpandableContent ? (
                <FolderOpen className="h-4 w-4 text-slate-400 dark:text-slate-500" />
              ) : (
                <Folder className="h-4 w-4 text-slate-400 dark:text-slate-500" />
              )}

              <div className="min-w-0 flex-1 flex items-center gap-2">
                {isEditing ? (
                  <div className="flex items-center gap-2">
                    <Input
                      value={editingHierarchyName}
                      onChange={(event) => setEditingHierarchyName(event.target.value)}
                      className="h-8 rounded-md border-slate-200 bg-white text-xs shadow-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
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
                  <div className="truncate text-sm font-normal text-slate-800 dark:text-slate-100">{displayName}</div>
                )}
              </div>

              <div className="ml-auto flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                {
                  !hasChildren && (
                    <RadioGroup value={catalogID}>
                  <RadioGroupItem 
                    value={node.id} 
                    id={node.id}
                    checked={catalogID===node.id}
                    className="h-5 w-5 flex items-center justify-center" />
                  </RadioGroup>
                  )
                }
              </div>
            </div>
          </div>         

          {hasExpandableContent && isExpanded && (
            <div>
              {node.children.map((childNode) => renderHierarchyNode(childNode))}
            </div>
          )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <Card>
        {/* <CardHeader>
          <CardTitle className="mt-4 text-[15px] font-semibold leading-[1.2] md:text-[17px] text-foreground flex items-center gap-2">
            {tr('ppl.registerActivate.catalogSelectorL1-L9.title', {
              defaultValue: 'Step 1',
            })}
          </CardTitle>
          <CardDescription>
            {tr('ppl.registerActivate.catalogSelectorL1-L9.subtitle', {
              defaultValue:
                'Choose Catalog, where your agent should be register in the marketplace',
            })}
          </CardDescription>
        </CardHeader> */}

        <CardContent className="space-y-6">
          <div className="flex flex-col gap-4">

              <div className="flex flex-col gap-3 lg:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={hierarchySearch}
                    onChange={(event) => setHierarchySearch(event.target.value)}
                    placeholder={tr('settings.catalog.hierarchy.searchPlaceholder', {
                      defaultValue: 'Search catalogs and agents...',
                    })}
                    className="h-10 rounded-xl border-slate-200 bg-white pl-10 text-sm shadow-sm"
                  />
                </div>               
              </div>

              <div className="rounded-[18px] border border-slate-200 bg-white p-3 shadow-inner">
                <div className="space-y-1 p-3">
                  {visibleHierarchyNodes.length ? (
                    visibleHierarchyNodes.map((node) => renderHierarchyNode(node))
                  ) : (
                    <div className="rounded-lg border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                      {tr('settings.catalog.hierarchy.emptySearch', {
                        defaultValue: 'No catalogs matched your search.',
                      })}
                    </div>
                  )}
                </div>
              </div>

              <p className="text-[11px] text-slate-500">
                {tr('settings.catalog.hierarchy.tip', {
                  defaultValue:
                    'Tip: use search to narrow the tree, collapse all for a top-level overview, and add new L1 catalogs from the primary action.',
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
    </div>
  );
}