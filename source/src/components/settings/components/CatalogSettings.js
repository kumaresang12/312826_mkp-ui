import React, { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import {
  Eye,
  Layers,
  Plus,
  ChevronDown,
  Image,
  Video,
  FileText,
  Tag,
  BookOpen,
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
  Save,
} from 'lucide-react';
import { useMutation, useQuery } from '@apollo/client/react';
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { DEFAULT_CATALOG_POLICY, POLICY_CATEGORIES } from '@/data/catalogPolicy';
import { FETCH_DISPLAY_CARD_ITEMS } from '../../../helpers/GraphQL/Queries';
import {
  ADD_CATALOG_DATA_MUTATION,
  ADD_CATALOG_MUTATION,
  SAVE_CATALOG_DATA_MUTATION,
  UPDATE_DISPLAY_CARD_ITEMS_MUTATION,
} from '../../../helpers/GraphQL/Mutations';

const DISPLAY_CARD_FIELDS = [
  { key: 'one_liner', label: 'One-Liner Description', description: 'Short summary text on the card', icon: Type },
  { key: 'compliance_badge', label: 'Compliance Badge', description: 'Show compliance status', icon: BadgeCheck },
  { key: 'a2a_badge', label: 'A2A Protocol', description: 'Agent-to-Agent protocol indicator', icon: ArrowRightLeft },
  { key: 'mcp_badge', label: 'MCP Protocol', description: 'Model Context Protocol indicator', icon: Link2 },
  { key: 'roi_metrics', label: 'ROI Metrics', description: 'Return on investment display', icon: BarChart3 },
  { key: 'price', label: 'Price / Cost', description: 'Pricing or cost-per-use info', icon: CreditCard },
  { key: 'rating', label: 'Star Rating', description: 'User rating and review score', icon: Star },
  { key: 'usage_count', label: 'Usage Count', description: 'Number of invocations', icon: Hash },
  { key: 'department_tag', label: 'Department Tag', description: 'Functional department badge', icon: Briefcase },
  { key: 'owner_avatar', label: 'Owner Avatar', description: 'Contributor or team avatar', icon: Users },
  { key: 'version_badge', label: 'Version Badge', description: 'Current version number', icon: Hash },
  { key: 'last_updated', label: 'Last Updated', description: 'Timestamp of last modification', icon: FileText },
  { key: 'sla_indicator', label: 'SLA Indicator', description: 'Service level agreement status', icon: Shield },
  { key: 'tags', label: 'Tags & Keywords', description: 'Searchable tags on the card', icon: Tag },
];

const policyIconMap = {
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

const normalizeValue = (value = '') =>
  String(value)
    .trim()
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, '_');

const displayFieldLookup = DISPLAY_CARD_FIELDS.reduce((acc, field) => {
  acc[field.key] = field;
  acc[normalizeValue(field.key)] = field;
  acc[normalizeValue(field.label)] = field;
  return acc;
}, {});

const getDisplayFieldMeta = (cardName) => {
  const normalized = normalizeValue(cardName);
  return (
    displayFieldLookup[cardName] ||
    displayFieldLookup[normalized] || {
      key: normalized || cardName,
      label: cardName,
      description: '',
      icon: FileText,
    }
  );
};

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
  onTogglePolicyEnabled,
  onTogglePolicyMandatory,
  onAddPolicyItem,
  onRemovePolicyItem,
  itemApiMessage,
  itemApiMessageType,
  itemApiLoading,
}) => {
  const { t: tr } = useTranslation();
  const [open, setOpen] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [policyOpen, setPolicyOpen] = useState(false);
  const [addingPolicy, setAddingPolicy] = useState(false);
  const [newPolicyLabel, setNewPolicyLabel] = useState('');
  const [newPolicyDesc, setNewPolicyDesc] = useState('');
  const [newPolicyCat, setNewPolicyCat] = useState('documentation');

  const handleAdd = async () => {
    const trimmed = newItemName.trim();
    if (!trimmed || itemApiLoading) return;

    const success = await onAddItem(trimmed);
    if (success) {
      setNewItemName('');
      setAdding(false);
    }
  };

  const handleAddPolicy = () => {
    const trimmed = newPolicyLabel.trim();
    const key = trimmed.toLowerCase().replace(/\s+/g, '_');

    if (!trimmed || policyItems.some((p) => p.key === key)) return;

    onAddPolicyItem({
      key,
      label: trimmed,
      description:
        newPolicyDesc.trim() ||
        tr("settings.catalog.policy.defaultRequirementDescription", {
          defaultValue: "Custom requirement",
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
      >
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <SectionIcon className="h-4 w-4 text-primary" />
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
              {tr("common.toggleAll", { defaultValue: "Toggle all" })}
            </Label>
            <Switch checked={allEnabled} onCheckedChange={onToggleAll} />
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
            {safeItems.map((item) => (
              <div
                key={item.key}
                className={`flex items-center justify-between p-2.5 rounded-lg border transition-colors group ${
                  values[item.key] ? 'border-primary/30 bg-primary/5' : 'border-border bg-muted/20 opacity-60'
                }`}
              >
                <div className="flex items-center gap-2">
                  <item.icon className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-xs font-medium text-foreground">{item.label}</span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onRemoveItem(item.key)}
                    className="opacity-0 group-hover:opacity-100 text-destructive hover:text-destructive/80 transition-opacity p-0.5"
                    title={tr("common.removeItem", { defaultValue: "Remove item" })}
                    type="button"
                  >
                    <Plus className="h-3 w-3 rotate-45" />
                  </button>

                  <Switch
                    checked={!!values[item.key]}
                    onCheckedChange={() => onToggleItem(item.key)}
                    className="scale-75"
                  />
                </div>
              </div>
            ))}
          </div>

          {adding ? (
            <div className="flex items-center gap-2 mt-2">
              <Input
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                placeholder={tr("common.enterItemName", {
                  defaultValue: "Enter item name...",
                })}
                className="h-8 text-xs"
                onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                autoFocus
                maxLength={50}
              />
              <Button
                size="sm"
                variant="default"
                className="h-8 text-xs px-3"
                onClick={handleAdd}
                disabled={!newItemName.trim() || itemApiLoading}
              >
                {itemApiLoading
                  ? tr("common.adding", { defaultValue: "Adding..." })
                  : tr("common.add", { defaultValue: "Add" })}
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
                {tr("common.cancel", { defaultValue: "Cancel" })}
              </Button>
            </div>
          ) : (
            <button
              onClick={() => setAdding(true)}
              className="flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 mt-2 transition-colors"
              type="button"
            >
              <Plus className="h-3.5 w-3.5" />
              {tr("common.addItem", { defaultValue: "Add item" })}
            </button>
          )}

          <Separator />

          <button
            onClick={() => setPolicyOpen(!policyOpen)}
            className="w-full flex items-center justify-between py-2 hover:opacity-80 transition-opacity"
            type="button"
          >
            <div className="flex items-center gap-2">
              <Bot className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs font-semibold text-foreground">
                {tr("settings.catalog.policyAgentTitle", {
                  defaultValue: "Catalog Policy Agent",
                })}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-[10px]">
                {tr("settings.catalog.policyAgentActiveCount", {
                  defaultValue: "{{active}}/{{total}} active",
                  active: activePolicyCount,
                  total: safePolicyItems.length,
                })}
              </Badge>
              <ChevronDown
                className={`h-3.5 w-3.5 text-muted-foreground transition-transform ${policyOpen ? '' : '-rotate-90'}`}
              />
            </div>
          </button>

          {policyOpen && (
            <div className="space-y-2 pt-1">
              {POLICY_CATEGORIES.map((cat) => {
                const catItems = safePolicyItems.filter((p) => p.category === cat.key);
                if (catItems.length === 0) return null;

                const CatIcon =
                  cat.key === 'media'
                    ? Image
                    : cat.key === 'documentation'
                    ? BookOpen
                    : cat.key === 'metrics'
                    ? BarChart3
                    : Tag;

                return (
                  <div key={cat.key} className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <CatIcon className="h-3 w-3 text-muted-foreground" />
                      <span className="text-[11px] font-medium text-muted-foreground">
                        {tr(cat.labelKey || `ppl.registerActivate.catalogPolicy.categories.${cat.key}.label`, {
                          defaultValue: cat.label,
                        })}
                      </span>
                    </div>

                    {catItems.map((item) => {
                      const ItemIcon = policyIconMap[item.key] || FileText;
                      const itemLabel = tr(
                        item.labelKey || `ppl.registerActivate.catalogPolicy.items.${item.key}.label`,
                        { defaultValue: item.label }
                      );

                      return (
                        <div
                          key={item.key}
                          className={`flex items-center justify-between p-2 rounded-lg border transition-colors group ${
                            item.enabled ? 'border-border bg-card' : 'border-border/50 bg-muted/20 opacity-50'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <ItemIcon className="h-3 w-3 text-muted-foreground" />
                            <span className="text-[11px] font-medium text-foreground">{itemLabel}</span>
                            {item.mandatory && item.enabled && (
                              <Badge variant="destructive" className="text-[9px] px-1 py-0 h-4">
                                {tr("common.required", { defaultValue: "Required" })}
                              </Badge>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => onRemovePolicyItem(item.key)}
                              className="opacity-0 group-hover:opacity-100 text-destructive hover:text-destructive/80 transition-opacity p-0.5"
                              title={tr("common.remove", { defaultValue: "Remove" })}
                              type="button"
                            >
                              <Plus className="h-2.5 w-2.5 rotate-45" />
                            </button>

                            {item.enabled && (
                              <div className="flex items-center gap-1">
                                <span className="text-[9px] text-muted-foreground">
                                  {tr("common.mandatory", { defaultValue: "Mandatory" })}
                                </span>
                                <Switch
                                  checked={item.mandatory}
                                  onCheckedChange={() => onTogglePolicyMandatory(item.key)}
                                  className="scale-[0.6]"
                                />
                              </div>
                            )}

                            <Switch
                              checked={item.enabled}
                              onCheckedChange={() => onTogglePolicyEnabled(item.key)}
                              className="scale-75"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}

              {addingPolicy ? (
                <div className="rounded-lg border-2 border-dashed border-primary/30 p-3 space-y-2">
                  <div className="grid grid-cols-3 gap-2">
                    <Input
                      value={newPolicyLabel}
                      onChange={(e) => setNewPolicyLabel(e.target.value)}
                      placeholder={tr("common.name", { defaultValue: "Name" })}
                      className="h-7 text-[11px]"
                      maxLength={40}
                      autoFocus
                    />
                    <Input
                      value={newPolicyDesc}
                      onChange={(e) => setNewPolicyDesc(e.target.value)}
                      placeholder={tr("common.description", {
                        defaultValue: "Description",
                      })}
                      className="h-7 text-[11px]"
                      maxLength={80}
                    />
                    <Select value={newPolicyCat} onValueChange={(v) => setNewPolicyCat(v)}>
                      <SelectTrigger className="h-7 text-[11px] bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-card">
                        {POLICY_CATEGORIES.map((c) => (
                          <SelectItem key={c.key} value={c.key}>
                            {tr(c.labelKey || `ppl.registerActivate.catalogPolicy.categories.${c.key}.label`, {
                              defaultValue: c.label,
                            })}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      className="h-6 text-[10px] px-2"
                      onClick={handleAddPolicy}
                      disabled={!newPolicyLabel.trim()}
                    >
                      {tr("common.add", { defaultValue: "Add" })}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 text-[10px] px-2"
                      onClick={() => {
                        setAddingPolicy(false);
                        setNewPolicyLabel('');
                        setNewPolicyDesc('');
                      }}
                    >
                      {tr("common.cancel", { defaultValue: "Cancel" })}
                    </Button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setAddingPolicy(true)}
                  className="flex items-center gap-1 text-[11px] text-primary hover:text-primary/80 transition-colors"
                  type="button"
                >
                  <Plus className="h-3 w-3" />{" "}
                  {tr("settings.catalog.addRequirement", {
                    defaultValue: "Add Requirement",
                  })}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export function CatalogSettings({
  catalogConfig,
  catalogSections,
  setCatalogSections,
  setCatalogConfig,
  sectionPolicies,
  setSectionPolicies,
  displayCardFields,
  setDisplayCardFields,
  refreshCatalogData,
}) {
  const { t: tr } = useTranslation();
  const [addingSection, setAddingSection] = useState(false);
  const [newSectionName, setNewSectionName] = useState('');
  const [newSectionDesc, setNewSectionDesc] = useState('');
  const [apiMessage, setApiMessage] = useState('');
  const [apiMessageType, setApiMessageType] = useState('');
  const [itemMessages, setItemMessages] = useState({});
  const [itemLoadingSection, setItemLoadingSection] = useState('');
  const [pendingRefresh, setPendingRefresh] = useState(false);
  const [pendingDisplayCardRefresh, setPendingDisplayCardRefresh] = useState(false);
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);

  const [addCatalogFunc, { loading: addCatalogLoading }] = useMutation(ADD_CATALOG_MUTATION);
  const [addCatalogData] = useMutation(ADD_CATALOG_DATA_MUTATION);
  const [saveCatalogData, { loading: saveCatalogDataLoading }] = useMutation(SAVE_CATALOG_DATA_MUTATION);
  const [updateDisplayCardItems, { loading: updateDisplayCardLoading }] = useMutation(
    UPDATE_DISPLAY_CARD_ITEMS_MUTATION
  );

  const {
    data: displayCardData,
    loading: fetchDisplayCardLoading,
    error: fetchDisplayCardError,
    refetch: refetchDisplayCardItems,
  } = useQuery(FETCH_DISPLAY_CARD_ITEMS, {
    variables: { lang: selectedLanguage },
    fetchPolicy: 'network-only',
  });

  const fetchedDisplayCardFields = useMemo(() => {
    const apiItems = displayCardData?.fetchDisplayCardItems?.data || [];

    return apiItems.map((item) => {
      const fieldMeta = getDisplayFieldMeta(item.cardName);

      return {
        ...fieldMeta,
        key: fieldMeta.key,
        label: fieldMeta.label,
        description: item.description || fieldMeta.description || '',
        icon: fieldMeta.icon || FileText,
        cardItemsId: Number(item.cardItemsId),
        cardName: item.cardName,
        logo: item.logo,
        isActive: !!item.isActive,
      };
    });
  }, [displayCardData]);

  useEffect(() => {
    const apiItems = displayCardData?.fetchDisplayCardItems?.data || [];
    if (!apiItems.length) return;

    const mappedState = apiItems.reduce((acc, item) => {
      const fieldMeta = getDisplayFieldMeta(item.cardName);
      acc[fieldMeta.key] = !!item.isActive;
      return acc;
    }, {});

    setDisplayCardFields(mappedState);
  }, [displayCardData, setDisplayCardFields]);

  const clearMainMessage = () => {
    setApiMessage('');
    setApiMessageType('');
    setPendingRefresh(false);
    setPendingDisplayCardRefresh(false);
    setSuccessDialogOpen(false);
    setSuccessMessage('');
  };

  const handleCloseSuccessMessage = async () => {
    const shouldRefreshCatalog = pendingRefresh;
    const shouldRefreshDisplayCards = pendingDisplayCardRefresh;

    clearMainMessage();

    if (shouldRefreshCatalog && refreshCatalogData) {
      await refreshCatalogData();
    }

    if (shouldRefreshDisplayCards) {
      await refetchDisplayCardItems();
    }
  };

  const addNewSection = async () => {
    const trimmed = newSectionName.trim();

    if (!trimmed || addCatalogLoading) return;

    setApiMessage('');
    setApiMessageType('');
    setPendingRefresh(false);
    setPendingDisplayCardRefresh(false);

    try {
      const { data } = await addCatalogFunc({
        variables: {
          input: {
            catalogName: trimmed,
            catalogDescription:
              newSectionDesc.trim() ||
              tr("settings.catalog.defaultSectionDescription", {
                defaultValue: "Custom navigation section",
              }),
          },
        },
      });

      const result = data?.addCatalog;

      if (!result) {
        throw new Error(
          tr("settings.catalog.errors.noResponseAddCatalog", {
            defaultValue: "No response received from add catalog API",
          })
        );
      }

      if (Number(result.statusCode) !== 200) {
        throw new Error(
          result.statusMessage ||
            tr("settings.catalog.errors.failedToAddCatalog", {
              defaultValue: "Failed to add catalog",
            })
        );
      }

      if (refreshCatalogData) {
        await refreshCatalogData();
      }

      const message = result.statusMessage ||tr("settings.catalog.messages.catalogAdded", {
            defaultValue: "Catalog added successfully",
          });
      setApiMessage(message);
      setApiMessageType('success');
      setSuccessMessage(message);
      setSuccessDialogOpen(true);

      setNewSectionName('');
      setNewSectionDesc('');
      setAddingSection(false);
    } catch (error) {
      let errorMessage = tr("settings.catalog.errors.addCatalogGeneric", {
        defaultValue: "Something went wrong while adding catalog",
      });

      if (error?.graphQLErrors?.length) {
        errorMessage = error.graphQLErrors.map((err) => err.message).join(', ');
      } else if (error?.networkError) {
        errorMessage =
          error.networkError.message ||
          tr("common.networkErrorOccurred", {
            defaultValue: "Network error occurred",
          });
      } else if (error?.message) {
        errorMessage = error.message;
      }

      setApiMessage(errorMessage);
      setApiMessageType('error');
    }
  };

  const addCatalogItem = async (sectionKey, itemName) => {
    const trimmed = itemName.trim();
    if (!trimmed || itemLoadingSection) return false;

    const currentSection = (catalogConfig || []).find(
      (section) => String(section.key) === String(sectionKey)
    );

    if (!currentSection) {
      setItemMessages((prev) => ({
        ...prev,
        [sectionKey]: {
          message: tr("settings.catalog.errors.catalogNotFound", {
            defaultValue: "Catalog not found",
          }),
          type: 'error',
        },
      }));
      return false;
    }

    if (!currentSection?.key) {
      setItemMessages((prev) => ({
        ...prev,
        [sectionKey]: {
          message: tr("settings.catalog.errors.catalogIdMissing", {
            defaultValue: "Catalog ID is missing for this section",
          }),
          type: 'error',
        },
      }));
      return false;
    }

    setItemLoadingSection(sectionKey);
    setItemMessages((prev) => ({
      ...prev,
      [sectionKey]: {
        message: '',
        type: '',
      },
    }));

    try {
      const { data } = await addCatalogData({
        variables: {
          input: {
            catalogId: Number(currentSection.key),
            catalogDataName: trimmed,
            isActive: true,
          },
        },
      });

      const result = data?.addCatalogData;

      if (!result) {
        throw new Error(
          tr("settings.catalog.errors.noResponseAddCatalogItem", {
            defaultValue: "No response received from add catalog item API",
          })
        );
      }

      if (Number(result.statusCode) !== 200) {
        throw new Error(
          result.statusMessage ||
            tr("settings.catalog.errors.failedToAddCatalogItem", {
              defaultValue: "Failed to add catalog item",
            })
        );
      }

      if (refreshCatalogData) {
        await refreshCatalogData();
      }

      setItemMessages((prev) => ({
        ...prev,
        [sectionKey]: {
          message:
            result.statusMessage ||
            tr("settings.catalog.messages.catalogItemAdded", {
              defaultValue: "Catalog data added successfully",
            }),
          type: 'success',
        },
      }));

      return true;
    } catch (error) {
      let errorMessage = tr("settings.catalog.errors.addCatalogItemGeneric", {
        defaultValue: "Something went wrong while adding catalog item",
      });

      if (error?.graphQLErrors?.length) {
        errorMessage = error.graphQLErrors.map((err) => err.message).join(', ');
      } else if (error?.networkError) {
        errorMessage =
          error.networkError.message ||
          tr("common.networkErrorOccurred", {
            defaultValue: "Network error occurred",
          });
      } else if (error?.message) {
        errorMessage = error.message;
      }

      setItemMessages((prev) => ({
        ...prev,
        [sectionKey]: {
          message: errorMessage,
          type: 'error',
        },
      }));

      return false;
    } finally {
      setItemLoadingSection('');
    }
  };

  const buildSavePayload = () => {
    const catalogs = (catalogConfig || [])
      .map((section) => ({
        catalogId: Number(section.key),
        isActive: Boolean(section.catalogIsActive),
      }))
      .filter((catalog) => !Number.isNaN(catalog.catalogId));

    const catalogItems = (catalogConfig || [])
      .flatMap((section) =>
        (section.items || []).map((item) => ({
          catalogDataId: Number(item.key),
          isActive: Boolean(item.itemIsActive),
        }))
      )
      .filter((item) => !Number.isNaN(item.catalogDataId));

    return {
      catalogs,
      catalogItems,
    };
  };

  const buildDisplayCardSavePayload = () => {
    return {
      cardItems: fetchedDisplayCardFields
        .map((field) => ({
          cardItemsId: Number(field.cardItemsId),
          isActive: Boolean(displayCardFields[field.key]),
        }))
        .filter((item) => !Number.isNaN(item.cardItemsId)),
    };
  };

  const handleSaveCatalogSettings = async () => {
    setApiMessage('');
    setApiMessageType('');
    setPendingRefresh(false);
    setPendingDisplayCardRefresh(false);

    try {
      const catalogPayload = buildSavePayload();
      const displayCardPayload = buildDisplayCardSavePayload();

      const saveOperations = [
        saveCatalogData({
          variables: {
            input: catalogPayload,
          },
        }),
      ];

      if (displayCardPayload.cardItems.length > 0) {
        saveOperations.push(
          updateDisplayCardItems({
            variables: {
              input: displayCardPayload,
            },
          })
        );
      }

      const results = await Promise.all(saveOperations);

      const saveCatalogResult = results?.[0]?.data?.saveCatalogData;
      const updateDisplayCardResult = results?.[1]?.data?.updateDisplayCardItems || null;

      if (!saveCatalogResult) {
        throw new Error(
          tr("settings.catalog.errors.noResponseSaveCatalogData", {
            defaultValue: "No response received from save catalog data API",
          })
        );
      }

      if (Number(saveCatalogResult.statusCode) !== 200) {
        throw new Error(
          saveCatalogResult.statusMessage ||
            tr("settings.catalog.errors.failedToSaveCatalogSettings", {
              defaultValue: "Failed to save catalog settings",
            })
        );
      }

      if (updateDisplayCardResult && Number(updateDisplayCardResult.statusCode) !== 200) {
        throw new Error(
          updateDisplayCardResult.statusMessage ||
            tr("settings.catalog.errors.failedToSaveDisplayCardSettings", {
              defaultValue: "Failed to save display card settings",
            })
        );
      }

      const message =
        updateDisplayCardResult?.statusMessage ||
        saveCatalogResult.statusMessage ||
        tr("settings.catalog.messages.settingsSaved", {
            defaultValue: "Catalog and display card settings saved successfully",
          });

      setApiMessage(message);
      setApiMessageType('success');
      setPendingRefresh(true);
      setPendingDisplayCardRefresh(true);
      setSuccessMessage(message);
      setSuccessDialogOpen(true);
    } catch (error) {
      let errorMessage = tr("settings.catalog.errors.saveGeneric", {
        defaultValue: "Something went wrong while saving catalog settings",
      });

      if (error?.graphQLErrors?.length) {
        errorMessage = error.graphQLErrors.map((err) => err.message).join(', ');
      } else if (error?.networkError) {
        errorMessage =
          error.networkError.message ||
          tr("common.networkErrorOccurred", {
            defaultValue: "Network error occurred",
          });
      } else if (error?.message) {
        errorMessage = error.message;
      }

      setApiMessage(errorMessage);
      setApiMessageType('error');
      setPendingRefresh(false);
      setPendingDisplayCardRefresh(false);
    }
  };

  const toggleSection = (sectionKey, enabled) => {
    setCatalogConfig((prev) =>
      prev.map((section) => {
        if (String(section.key) !== String(sectionKey)) return section;

        return {
          ...section,
          catalogIsActive: enabled,
          items: (section.items || []).map((item) => ({
            ...item,
            itemIsActive: enabled,
          })),
        };
      })
    );

    setCatalogSections((prev) => {
      const targetSection = (catalogConfig || []).find(
        (section) => String(section.key) === String(sectionKey)
      );

      if (!targetSection) return prev;

      const updatedSection = Object.fromEntries(
        (targetSection.items || []).map((item) => [item.key, enabled])
      );

      return {
        ...prev,
        [sectionKey]: updatedSection,
      };
    });
  };

  const toggleCatalogItem = (sectionKey, itemKey) => {
    setCatalogConfig((prev) =>
      prev.map((section) => {
        if (String(section.key) !== String(sectionKey)) return section;

        const updatedItems = (section.items || []).map((item) =>
          String(item.key) === String(itemKey)
            ? { ...item, itemIsActive: !item.itemIsActive }
            : item
        );

        return {
          ...section,
          items: updatedItems,
          catalogIsActive: section.catalogIsActive,
        };
      })
    );

    setCatalogSections((prev) => {
      const updatedSection = {
        ...(prev[sectionKey] || {}),
        [itemKey]: !(prev[sectionKey] || {})[itemKey],
      };

      return {
        ...prev,
        [sectionKey]: updatedSection,
      };
    });
  };

  const removeCatalogItem = (sectionKey, itemKey) => {
    setCatalogConfig((prev) =>
      prev.map((section) => {
        if (String(section.key) !== String(sectionKey)) return section;

        const updatedItems = (section.items || []).filter(
          (item) => String(item.key) !== String(itemKey)
        );

        return {
          ...section,
          items: updatedItems,
          catalogIsActive: section.catalogIsActive,
        };
      })
    );

    setCatalogSections((prev) => {
      const currentSection = prev[sectionKey] || {};
      const { [itemKey]: removed, ...rest } = currentSection;

      return {
        ...prev,
        [sectionKey]: rest,
      };
    });
  };

  const toggleSectionPolicyEnabled = (sectionKey, policyKey) => {
    setSectionPolicies((prev) => ({
      ...prev,
      [sectionKey]: (prev[sectionKey] || []).map((p) =>
        p.key === policyKey ? { ...p, enabled: !p.enabled } : p
      ),
    }));
  };

  const toggleSectionPolicyMandatory = (sectionKey, policyKey) => {
    setSectionPolicies((prev) => ({
      ...prev,
      [sectionKey]: (prev[sectionKey] || []).map((p) =>
        p.key === policyKey ? { ...p, mandatory: !p.mandatory } : p
      ),
    }));
  };

  const addSectionPolicyItem = (sectionKey, item) => {
    setSectionPolicies((prev) => ({
      ...prev,
      [sectionKey]: [...(prev[sectionKey] || []), item],
    }));
  };

  const removeSectionPolicyItem = (sectionKey, policyKey) => {
    setSectionPolicies((prev) => ({
      ...prev,
      [sectionKey]: (prev[sectionKey] || []).filter((p) => p.key !== policyKey),
    }));
  };

  const toggleDisplayField = (key) => {
    setDisplayCardFields((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const isSaving = saveCatalogDataLoading || updateDisplayCardLoading;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5" />
            {tr("settings.catalog.visibilityTitle", {
              defaultValue: "Catalog Visibility Policies",
            })}
          </CardTitle>
          <CardDescription>
            {tr("settings.catalog.visibilitySubtitle", {
              defaultValue:
                "Control which navigation sections and items are visible in the Marketplace sidebar",
            })}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {(catalogConfig || []).map((section) => {
            const sectionItems = section.items || [];

            const sectionData = Object.fromEntries(
              sectionItems.map((item) => [item.key, !!item.itemIsActive])
            );

            const enabledCount = sectionItems.filter((item) => !!item.itemIsActive).length;
            const totalCount = sectionItems.length;
            const allEnabled = !!section.catalogIsActive;
            const sectionItemMessage = itemMessages[section.key] || {};

            return (
              <CatalogSection
                key={section.key}
                title={section.title}
                description={section.description}
                icon={section.icon}
                items={sectionItems}
                values={sectionData}
                enabledCount={enabledCount}
                totalCount={totalCount}
                allEnabled={allEnabled}
                onToggleAll={(enabled) => toggleSection(section.key, enabled)}
                onToggleItem={(itemKey) => toggleCatalogItem(section.key, itemKey)}
                onAddItem={(name) => addCatalogItem(section.key, name)}
                onRemoveItem={(key) => removeCatalogItem(section.key, key)}
                policyItems={sectionPolicies[section.key] || DEFAULT_CATALOG_POLICY}
                onTogglePolicyEnabled={(key) => toggleSectionPolicyEnabled(section.key, key)}
                onTogglePolicyMandatory={(key) => toggleSectionPolicyMandatory(section.key, key)}
                onAddPolicyItem={(item) => addSectionPolicyItem(section.key, item)}
                onRemovePolicyItem={(key) => removeSectionPolicyItem(section.key, key)}
                itemApiMessage={sectionItemMessage.message}
                itemApiMessageType={sectionItemMessage.type}
                itemApiLoading={itemLoadingSection === section.key}
              />
            );
          })}

          {addingSection ? (
            <div className="rounded-xl border-2 border-dashed border-primary/30 p-4 space-y-3">
              <p className="text-sm font-semibold text-foreground">
                {tr("settings.catalog.newSectionTitle", {
                  defaultValue: "New Catalog Section",
                })}
              </p>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">
                    {tr("settings.catalog.sectionName", {
                      defaultValue: "Section Name",
                    })}
                  </Label>
                  <Input
                    value={newSectionName}
                    onChange={(e) => setNewSectionName(e.target.value)}
                    placeholder={tr("settings.catalog.sectionNamePlaceholder", {
                      defaultValue: "e.g. Cloud Providers",
                    })}
                    className="h-8 text-xs"
                    maxLength={40}
                    autoFocus
                  />
                </div>

                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">
                    {tr("common.description", { defaultValue: "Description" })}
                  </Label>
                  <Input
                    value={newSectionDesc}
                    onChange={(e) => setNewSectionDesc(e.target.value)}
                    placeholder={tr("settings.catalog.sectionDescPlaceholder", {
                      defaultValue: "e.g. Cloud provider categories",
                    })}
                    className="h-8 text-xs"
                    maxLength={80}
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  size="sm"
                  className="h-8 text-xs"
                  onClick={addNewSection}
                  disabled={!newSectionName.trim() || addCatalogLoading}
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  {addCatalogLoading
                    ? tr("common.creating", { defaultValue: "Creating..." })
                    : tr("settings.catalog.createSection", {
                        defaultValue: "Create Section",
                      })}
                </Button>

                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 text-xs"
                  onClick={() => {
                    setAddingSection(false);
                    setNewSectionName('');
                    setNewSectionDesc('');
                    setApiMessage('');
                    setApiMessageType('');
                    setPendingRefresh(false);
                    setPendingDisplayCardRefresh(false);
                  }}
                >
                  {tr("common.cancel", { defaultValue: "Cancel" })}
                </Button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => {
                setAddingSection(true);
                setApiMessage('');
                setApiMessageType('');
                setPendingRefresh(false);
                setPendingDisplayCardRefresh(false);
              }}
              className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border hover:border-primary/40 p-4 text-sm text-muted-foreground hover:text-primary transition-colors"
              type="button"
            >
              <Plus className="h-4 w-4" />
              {tr("settings.catalog.addNewSection", {
                defaultValue: "Add New Section",
              })}
            </button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Layers className="h-5 w-5" />
            {tr("settings.catalog.displayCardPolicyTitle", {
              defaultValue: "Display Card Policy",
            })}
          </CardTitle>
          <CardDescription>
            {tr("settings.catalog.displayCardPolicySubtitle", {
              defaultValue:
                "Control what information is shown on each agent card in the marketplace UI",
            })}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          {fetchDisplayCardLoading && (
            <div className="rounded-lg border px-3 py-2 text-xs text-muted-foreground">
              {tr("settings.catalog.displayCard.loadingItems", {
                defaultValue: "Loading display card items...",
              })}
            </div>
          )}

          {fetchDisplayCardError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {tr("settings.catalog.displayCard.failedToLoadItems", {
                defaultValue: "Failed to load display card items",
              })}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            {(fetchedDisplayCardFields.length > 0 ? fetchedDisplayCardFields : DISPLAY_CARD_FIELDS).map((field) => {
              const FieldIcon = field.icon || FileText;
              const fieldLabel = tr(
                `settings.catalog.displayCard.fields.${field.key}.label`,
                { defaultValue: field.label }
              );
              const fieldDescription = tr(
                `settings.catalog.displayCard.fields.${field.key}.description`,
                { defaultValue: field.description }
              );

              return (
                <div
                  key={field.key}
                  className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                    displayCardFields[field.key]
                      ? 'border-primary/30 bg-primary/5'
                      : 'border-border bg-muted/20 opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <FieldIcon className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs font-medium text-foreground">{fieldLabel}</p>
                      <p className="text-[10px] text-muted-foreground">{fieldDescription}</p>
                    </div>
                  </div>
                  <Switch
                    checked={!!displayCardFields[field.key]}
                    onCheckedChange={() => toggleDisplayField(field.key)}
                    className="scale-75"
                  />
                </div>
              );
            })}
          </div>

          <div className="rounded-lg bg-muted/30 border border-border p-3 mt-4">
            <p className="text-[11px] text-muted-foreground">
              <span className="font-medium text-foreground">
                {tr("settings.catalog.previewNoteLabel", {
                  defaultValue: "Preview note:",
                })}
              </span>{" "}
              {tr("settings.catalog.previewNoteText", {
                defaultValue:
                  "Enabled fields will appear on agent cards across all marketplace views.",
              })}
            </p>
          </div>
        </CardContent>
      </Card>

      {!!apiMessage && apiMessageType === 'error' && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {apiMessage}
        </div>
      )}

      <div className="space-y-3">
        <div className="flex justify-end">
          <Button
            className="gap-2"
            onClick={handleSaveCatalogSettings}
            disabled={isSaving}
          >
            <Save className="h-4 w-4" />
            {isSaving
              ? tr("common.saving", { defaultValue: "Saving..." })
              : tr("settings.catalog.saveSettings", {
                  defaultValue: "Save Catalog Settings",
                })}
          </Button>
        </div>
      </div>

      <Dialog
        open={successDialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            handleCloseSuccessMessage();
          } else {
            setSuccessDialogOpen(true);
          }
        }}
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Success</DialogTitle>
            <DialogDescription>
              {successMessage || 'Catalog data saved successfully.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={handleCloseSuccessMessage}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}