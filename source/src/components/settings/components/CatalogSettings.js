import * as React from 'react';
import { useState } from 'react';
import { 
  Eye, Layers, Plus, ChevronDown,
  Image, Video, FileText, Tag, BookOpen, BarChart3, Shield,
  DollarSign, Users, MessageSquare, Type, BadgeCheck,
  ArrowRightLeft, Link2, Hash, CreditCard, Star,
  Briefcase, Bot,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { DEFAULT_CATALOG_POLICY, POLICY_CATEGORIES } from '@/data/catalogPolicy';
import { useTranslation } from "react-i18next";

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
  cover_image: Image, gallery_images: Image, demo_video: Video, architecture_diagram: FileText,
  wiki: BookOpen, how_to_use: BookOpen, api_reference: FileText, changelog: FileText, faq: FileText,
  roi_metrics: BarChart3, usage_analytics: BarChart3, sla_definition: Shield, cost_model: DollarSign,
  tags: Tag, owner_contact: Users, support_channel: MessageSquare, related_assets: Bot,
};

const CatalogSection = ({ title, description, icon, items, values, enabledCount, totalCount, allEnabled, onToggleAll, onToggleItem, onAddItem, onRemoveItem, policyItems, onTogglePolicyEnabled, onTogglePolicyMandatory, onAddPolicyItem, onRemovePolicyItem }) => {
  const [open, setOpen] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [policyOpen, setPolicyOpen] = useState(false);
  const [addingPolicy, setAddingPolicy] = useState(false);
  const [newPolicyLabel, setNewPolicyLabel] = useState('');
  const [newPolicyDesc, setNewPolicyDesc] = useState('');
  const [newPolicyCat, setNewPolicyCat] = useState('documentation');
  const { t: tr } = useTranslation();
  const SectionIcon = icon;

  const handleAdd = () => {
    const trimmed = newItemName.trim();
    if (trimmed && !Object.prototype.hasOwnProperty.call(values, trimmed)) {
      onAddItem(trimmed);
      setNewItemName('');
      setAdding(false);
    }
  };

  const handleAddPolicy = () => {
    const trimmed = newPolicyLabel.trim();
    const key = trimmed.toLowerCase().replace(/\s+/g, '_');
    if (!trimmed || policyItems.some(p => p.key === key)) return;
    onAddPolicyItem({ key, label: trimmed, description: newPolicyDesc.trim() || 'Custom requirement', category: newPolicyCat, mandatory: false, enabled: true });
    setNewPolicyLabel('');
    setNewPolicyDesc('');
    setAddingPolicy(false);
  };

  const activePolicyCount = policyItems.filter(p => p.enabled).length;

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
          <Badge variant="secondary" className="text-xs">{enabledCount}/{totalCount}</Badge>
          <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${open ? '' : '-rotate-90'}`} />
        </div>
      </button>
      {open && (
        <div className="border-t border-border px-4 pb-4 pt-3 space-y-2">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/50">
            <Label className="text-xs text-muted-foreground">{tr("common.toggleAll", { defaultValue: "Toggle all" })}</Label>
            <Switch checked={allEnabled} onCheckedChange={onToggleAll} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {items.map(item => (
              <div key={item.key}
                className={`flex items-center justify-between p-2.5 rounded-lg border transition-colors group ${values[item.key] ? 'border-primary/30 bg-primary/5' : 'border-border bg-muted/20 opacity-60'}`}>
                <div className="flex items-center gap-2">
                  <item.icon className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-xs font-medium text-foreground">{item.label}</span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onRemoveItem(item.key)}
                    className="opacity-0 group-hover:opacity-100 text-destructive hover:text-destructive/80 transition-opacity p-0.5"
                    title={tr("common.removeItem", { defaultValue: "Remove item" })}
                  >
                    <Plus className="h-3 w-3 rotate-45" />
                  </button>
                  <Switch checked={values[item.key]} onCheckedChange={() => onToggleItem(item.key)} className="scale-75" />
                </div>
              </div>
            ))}
          </div>
          {adding ? (
            <div className="flex items-center gap-2 mt-2">
              <Input
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                placeholder={tr("common.enterItemName", { defaultValue: "Enter item name..." })}
                className="h-8 text-xs"
                onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                autoFocus
                maxLength={50}
              />
              <Button size="sm" variant="default" className="h-8 text-xs px-3" onClick={handleAdd} disabled={!newItemName.trim()}>{tr("common.add", { defaultValue: "Add" })}</Button>
              <Button size="sm" variant="ghost" className="h-8 text-xs px-2" onClick={() => { setAdding(false); setNewItemName(''); }}>{tr("common.cancel", { defaultValue: "Cancel" })}</Button>
            </div>
          ) : (
            <button
              onClick={() => setAdding(true)}
              className="flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 mt-2 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              {tr("common.addItem", { defaultValue: "Add item" })}
            </button>
          )}

          {/* Inline Catalog Policy Agent */}
          <Separator />
          <button
            onClick={() => setPolicyOpen(!policyOpen)}
            className="w-full flex items-center justify-between py-2 hover:opacity-80 transition-opacity"
          >
            <div className="flex items-center gap-2">
              <Bot className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs font-semibold text-foreground">{tr("settings.catalog.policyAgentTitle", { defaultValue: "Catalog Policy Agent" })}</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-[10px]">{tr("settings.catalog.policyAgentActiveCount", { defaultValue: "{{active}}/{{total}} active", active: activePolicyCount, total: policyItems.length })}</Badge>
              <ChevronDown className={`h-3.5 w-3.5 text-muted-foreground transition-transform ${policyOpen ? '' : '-rotate-90'}`} />
            </div>
          </button>
          {policyOpen && (
            <div className="space-y-2 pt-1">
              {POLICY_CATEGORIES.map(cat => {
                const catItems = policyItems.filter(p => p.category === cat.key);
                if (catItems.length === 0) return null;
                const CatIcon = cat.key === 'media' ? Image : cat.key === 'documentation' ? BookOpen : cat.key === 'metrics' ? BarChart3 : Tag;
                return (
                  <div key={cat.key} className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <CatIcon className="h-3 w-3 text-muted-foreground" />
                      <span className="text-[11px] font-medium text-muted-foreground">{cat.label}</span>
                    </div>
                    {catItems.map(item => {
                      const ItemIcon = policyIconMap[item.key] || FileText;
                      return (
                        <div key={item.key}
                          className={`flex items-center justify-between p-2 rounded-lg border transition-colors group ${item.enabled ? 'border-border bg-card' : 'border-border/50 bg-muted/20 opacity-50'}`}>
                          <div className="flex items-center gap-2">
                            <ItemIcon className="h-3 w-3 text-muted-foreground" />
                            <span className="text-[11px] font-medium text-foreground">{item.label}</span>
                            {item.mandatory && item.enabled && <Badge variant="destructive" className="text-[9px] px-1 py-0 h-4">{tr("common.required", { defaultValue: "Required" })}</Badge>}
                          </div>
                          <div className="flex items-center gap-2">
                            <button onClick={() => onRemovePolicyItem(item.key)}
                              className="opacity-0 group-hover:opacity-100 text-destructive hover:text-destructive/80 transition-opacity p-0.5" title={tr("common.remove", { defaultValue: "Remove" })}>
                              <Plus className="h-2.5 w-2.5 rotate-45" />
                            </button>
                            {item.enabled && (
                              <div className="flex items-center gap-1">
                                <span className="text-[9px] text-muted-foreground">{tr("common.mandatory", { defaultValue: "Mandatory" })}</span>
                                <Switch checked={item.mandatory} onCheckedChange={() => onTogglePolicyMandatory(item.key)} className="scale-[0.6]" />
                              </div>
                            )}
                            <Switch checked={item.enabled} onCheckedChange={() => onTogglePolicyEnabled(item.key)} className="scale-75" />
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
                    <Input value={newPolicyLabel} onChange={(e) => setNewPolicyLabel(e.target.value)} placeholder={tr("common.name", { defaultValue: "Name" })} className="h-7 text-[11px]" maxLength={40} autoFocus />
                    <Input value={newPolicyDesc} onChange={(e) => setNewPolicyDesc(e.target.value)} placeholder={tr("common.description", { defaultValue: "Description" })} className="h-7 text-[11px]" maxLength={80} />
                    <Select value={newPolicyCat} onValueChange={(v) => setNewPolicyCat(v)}>
                      <SelectTrigger className="h-7 text-[11px] bg-background"><SelectValue /></SelectTrigger>
                      <SelectContent className="bg-card">
                        {POLICY_CATEGORIES.map(c => <SelectItem key={c.key} value={c.key}>{c.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" className="h-6 text-[10px] px-2" onClick={handleAddPolicy} disabled={!newPolicyLabel.trim()}>{tr("common.add", { defaultValue: "Add" })}</Button>
                    <Button size="sm" variant="ghost" className="h-6 text-[10px] px-2" onClick={() => { setAddingPolicy(false); setNewPolicyLabel(''); setNewPolicyDesc(''); }}>{tr("common.cancel", { defaultValue: "Cancel" })}</Button>
                  </div>
                </div>
              ) : (
                <button onClick={() => setAddingPolicy(true)}
                  className="flex items-center gap-1 text-[11px] text-primary hover:text-primary/80 transition-colors">
                  <Plus className="h-3 w-3" /> {tr("settings.catalog.addRequirement", { defaultValue: "Add Requirement" })}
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
}) {
  const [addingSection, setAddingSection] = useState(false);
  const [newSectionName, setNewSectionName] = useState('');
  const [newSectionDesc, setNewSectionDesc] = useState('');
  const { t: tr } = useTranslation();

  const toggleCatalogItem = (section, item) => {
    setCatalogSections(prev => ({
      ...prev,
      [section]: { ...prev[section], [item]: !prev[section][item] },
    }));
  };

  const toggleSection = (section, enabled) => {
    setCatalogSections(prev => ({
      ...prev,
      [section]: Object.fromEntries(Object.keys(prev[section]).map(k => [k, enabled])),
    }));
  };

  const addCatalogItem = (sectionKey, itemName) => {
    setCatalogConfig(prev => prev.map(s =>
      s.key === sectionKey
        ? { ...s, items: [...s.items, { key: itemName, label: itemName, icon: Briefcase }] }
        : s
    ));
    setCatalogSections(prev => ({
      ...prev,
      [sectionKey]: { ...prev[sectionKey], [itemName]: true },
    }));
  };

  const removeCatalogItem = (sectionKey, itemKey) => {
    setCatalogConfig(prev => prev.map(s =>
      s.key === sectionKey
        ? { ...s, items: s.items.filter(i => i.key !== itemKey) }
        : s
    ));
    setCatalogSections(prev => {
      const { [itemKey]: _, ...rest } = prev[sectionKey];
      return { ...prev, [sectionKey]: rest };
    });
  };

  const addNewSection = () => {
    const trimmed = newSectionName.trim();
    const key = trimmed.toLowerCase().replace(/\s+/g, '-');
    if (!trimmed || catalogConfig.some(s => s.key === key)) return;
    setCatalogConfig(prev => [...prev, {
      key, title: trimmed, description: newSectionDesc.trim() || 'Custom navigation section', icon: Briefcase, items: [],
    }]);
    setCatalogSections(prev => ({ ...prev, [key]: {} }));
    setNewSectionName('');
    setNewSectionDesc('');
    setAddingSection(false);
  };

  const toggleSectionPolicyEnabled = (sectionKey, policyKey) => {
    setSectionPolicies(prev => ({
      ...prev,
      [sectionKey]: (prev[sectionKey] || []).map(p => p.key === policyKey ? { ...p, enabled: !p.enabled } : p),
    }));
  };

  const toggleSectionPolicyMandatory = (sectionKey, policyKey) => {
    setSectionPolicies(prev => ({
      ...prev,
      [sectionKey]: (prev[sectionKey] || []).map(p => p.key === policyKey ? { ...p, mandatory: !p.mandatory } : p),
    }));
  };

  const addSectionPolicyItem = (sectionKey, item) => {
    setSectionPolicies(prev => ({
      ...prev,
      [sectionKey]: [...(prev[sectionKey] || []), item],
    }));
  };

  const removeSectionPolicyItem = (sectionKey, policyKey) => {
    setSectionPolicies(prev => ({
      ...prev,
      [sectionKey]: (prev[sectionKey] || []).filter(p => p.key !== policyKey),
    }));
  };

  const toggleDisplayField = (key) => {
    setDisplayCardFields(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5" />
            {tr("settings.catalog.visibilityTitle", { defaultValue: "Catalog Visibility Policies" })}
          </CardTitle>
          <CardDescription>
            {tr("settings.catalog.visibilitySubtitle", { defaultValue: "Control which navigation sections and items are visible in the Marketplace sidebar" })}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {catalogConfig.map(section => {
            const sectionData = catalogSections[section.key] || {};
            const enabledCount = Object.values(sectionData).filter(Boolean).length;
            const totalCount = Object.keys(sectionData).length;
            const allEnabled = totalCount > 0 && enabledCount === totalCount;

            return (
              <CatalogSection
                key={section.key}
                title={section.title}
                description={section.description}
                icon={section.icon}
                items={section.items}
                values={sectionData}
                enabledCount={enabledCount}
                totalCount={totalCount}
                allEnabled={allEnabled}
                onToggleAll={(enabled) => toggleSection(section.key, enabled)}
                onToggleItem={(item) => toggleCatalogItem(section.key, item)}
                onAddItem={(name) => addCatalogItem(section.key, name)}
                onRemoveItem={(key) => removeCatalogItem(section.key, key)}
                policyItems={sectionPolicies[section.key] || DEFAULT_CATALOG_POLICY}
                onTogglePolicyEnabled={(key) => toggleSectionPolicyEnabled(section.key, key)}
                onTogglePolicyMandatory={(key) => toggleSectionPolicyMandatory(section.key, key)}
                onAddPolicyItem={(item) => addSectionPolicyItem(section.key, item)}
                onRemovePolicyItem={(key) => removeSectionPolicyItem(section.key, key)}
              />
            );
          })}

          {addingSection ? (
            <div className="rounded-xl border-2 border-dashed border-primary/30 p-4 space-y-3">
              <p className="text-sm font-semibold text-foreground">{tr("settings.catalog.newSectionTitle", { defaultValue: "New Catalog Section" })}</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">{tr("settings.catalog.sectionName", { defaultValue: "Section Name" })}</Label>
                  <Input
                    value={newSectionName}
                    onChange={(e) => setNewSectionName(e.target.value)}
                    placeholder={tr("settings.catalog.sectionNamePlaceholder", { defaultValue: "e.g. Cloud Providers" })}
                    className="h-8 text-xs"
                    maxLength={40}
                    autoFocus
                  />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">{tr("common.description", { defaultValue: "Description" })}</Label>
                  <Input
                    value={newSectionDesc}
                    onChange={(e) => setNewSectionDesc(e.target.value)}
                    placeholder={tr("settings.catalog.sectionDescPlaceholder", { defaultValue: "e.g. Cloud provider categories" })}
                    className="h-8 text-xs"
                    maxLength={80}
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" className="h-8 text-xs" onClick={addNewSection} disabled={!newSectionName.trim()}>
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  {tr("settings.catalog.createSection", { defaultValue: "Create Section" })}
                </Button>
                <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => { setAddingSection(false); setNewSectionName(''); setNewSectionDesc(''); }}>{tr("common.cancel", { defaultValue: "Cancel" })}</Button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setAddingSection(true)}
              className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border hover:border-primary/40 p-4 text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              <Plus className="h-4 w-4" />
              {tr("settings.catalog.addNewSection", { defaultValue: "Add New Section" })}
            </button>
          )}
        </CardContent>
      </Card>

      {/* Display Card Policy */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Layers className="h-5 w-5" />
            {tr("settings.catalog.displayCardPolicyTitle", { defaultValue: "Display Card Policy" })}
          </CardTitle>
          <CardDescription>
            {tr("settings.catalog.displayCardPolicySubtitle", { defaultValue: "Control what information is shown on each agent card in the marketplace UI" })}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            {DISPLAY_CARD_FIELDS.map(field => {
              const FieldIcon = field.icon;
              return (
                <div key={field.key}
                  className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                    displayCardFields[field.key] ? 'border-primary/30 bg-primary/5' : 'border-border bg-muted/20 opacity-60'
                  }`}>
                  <div className="flex items-center gap-2.5">
                    <FieldIcon className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs font-medium text-foreground">{field.label}</p>
                      <p className="text-[10px] text-muted-foreground">{field.description}</p>
                    </div>
                  </div>
                  <Switch checked={displayCardFields[field.key]} onCheckedChange={() => toggleDisplayField(field.key)} className="scale-75" />
                </div>
              );
            })}
          </div>
          <div className="rounded-lg bg-muted/30 border border-border p-3 mt-4">
            <p className="text-[11px] text-muted-foreground">
              <span className="font-medium text-foreground">{tr("settings.catalog.previewNoteLabel", { defaultValue: "Preview note:" })}</span>{" "}
              {tr("settings.catalog.previewNoteText", { defaultValue: "Enabled fields will appear on agent cards across all marketplace views." })}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
