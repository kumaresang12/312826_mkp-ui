import React, { useState } from 'react';
import {
  Briefcase, Users, DollarSign, Monitor, BarChart3,
  Sparkles, Wand2, FlaskConical, Globe, Settings2, Cpu, Building2,
  Factory, Zap, Server, Shield, ChevronDown, CheckCircle2, FolderOpen,
  Phone, HardHat, Wrench, HeartPulse, Lightbulb, Palette, Rocket, RefreshCw,
} from 'lucide-react';
import { useTranslation } from "react-i18next";
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

const ICON_MAP = {
  'Customer Service': Phone, Engineering: HardHat, 'Field Services': Wrench,
  Finance: DollarSign, 'Grid Operations': Zap, HR: Users, IT: Monitor,
  'Safety & Compliance': Shield,
  'Strategy & Consulting': Lightbulb, 'Experience Design': Palette,
  'Technology & Engineering': Wrench, 'Delivery & Operations': Rocket,
  'Change & Transformation': RefreshCw,
  ART: Sparkles, GenWizard: Wand2, MethodOne: FlaskConical, MyISP: Globe, SynOps: Settings2,
  GIS: BarChart3, OMS: Cpu, SAP: Building2, SCADA: Server, ServiceNow: Monitor,
  Distribution: Factory, 'Metering (AMI)': Cpu, 'Storm Response': Shield,
  Substations: Server, Transmission: Zap, 'Vegetation Mgmt': HeartPulse,
};

const SECTION_ICONS = {
  functions: Briefcase, skills: Sparkles, tools: Wand2, systems: Cpu, serviceAreas: Factory,
};

const getSectionIconByTitle = (title = "") => {
  const normalized = title.toLowerCase();
  if (normalized.includes("function")) return SECTION_ICONS.functions;
  if (normalized.includes("skill")) return SECTION_ICONS.skills;
  if (normalized.includes("tool")) return SECTION_ICONS.tools;
  if (normalized.includes("system")) return SECTION_ICONS.systems;
  if (normalized.includes("service")) return SECTION_ICONS.serviceAreas;
  return Briefcase;
};

const normalizeCatalogSections = (catalogData = [], tr) =>
  catalogData
    .filter((catalog) => catalog?.isActive !== false)
    .map((catalog) => {
      const mappedItems = (
        catalog?.catalogItems ||
        catalog?.catalogData ||
        catalog?.items ||
        []
      )
        .filter((item) => item?.isActive !== false)
        .map((item) => ({
          key: String(item?.catalogDataId ?? item?.id ?? item?.valueId ?? ""),
          label:
            item?.catalogDataName ||
            item?.name ||
            item?.label ||
            tr("ppl.registerActivate.catalogDestination.fallback.catalogItem", {
              defaultValue: "Catalog Item",
            }),
        }))
        .filter((item) => item.key);
      const fallbackItems = mappedItems.length
        ? mappedItems
        : [
            {
              key: `catalog-${String(catalog?.catalogId ?? "").trim()}`,
              label:
                catalog?.catalogName ||
                tr("ppl.registerActivate.catalogDestination.fallback.catalog", {
                  defaultValue: "Catalog",
                }),
            },
          ];
      return {
        key: String(catalog?.catalogId),
        title:
          catalog?.catalogName ||
          tr("ppl.registerActivate.catalogDestination.fallback.catalog", {
            defaultValue: "Catalog",
          }),
        description: catalog?.catalogDescription || "",
        items: fallbackItems,
      };
    })
    .filter((section) => section.key && section.items.length > 0);

export function CatalogDestinationSelector({
  selectedCatalogMap = {},
  onToggleSection,
  onToggleItem,
  catalogData = [],
  departmentOptions = [],
  selectedDepartmentId = "",
  onDepartmentChange,
  isLoading = false,
  isError = false,
}) {
  const { t: tr } = useTranslation();
  const [expandedSection, setExpandedSection] = useState(null);
  const apiSections = normalizeCatalogSections(catalogData, tr);
  const sections = apiSections;
  const selectedSections = Object.keys(selectedCatalogMap).filter(
    (key) => (selectedCatalogMap[key] || []).length > 0
  );

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
        <div className="flex gap-3">
          <FolderOpen className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-foreground">
              {tr("ppl.registerActivate.catalogDestination.title", { defaultValue: "Where does this contribution go?" })}
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              {tr("ppl.registerActivate.catalogDestination.subtitle", {
                defaultValue: "Select the catalog section and specific category where your asset will appear in the marketplace.",
              })}
            </p>
          </div>
        </div>
      </div>
      <div className="space-y-2">
        <Label className="text-foreground">{tr("common.department", { defaultValue: "Department" })}</Label>
        <Select value={String(selectedDepartmentId || "")} onValueChange={(value) => onDepartmentChange?.(value)}>
          <SelectTrigger className="bg-background text-foreground border-border data-[placeholder]:text-muted-foreground">
            <SelectValue placeholder={tr("ppl.registerActivate.basic.departmentPlaceholder", { defaultValue: "Select department" })} />
          </SelectTrigger>
          <SelectContent className="bg-card">
            {departmentOptions.map((department) => (
              <SelectItem key={String(department?.departmentId)} value={String(department?.departmentId)}>
                {String(department?.departmentDisplayName || department?.display_name || department?.displayName || department?.departmentName || "").replace(/\//g, " ")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading && (
        <p className="text-sm text-muted-foreground">
          {tr("ppl.registerActivate.catalogDestination.loading", { defaultValue: "Loading catalog destinations..." })}
        </p>
      )}
      {isError && (
        <p className="text-sm text-muted-foreground">
          {tr("ppl.registerActivate.catalogDestination.error", { defaultValue: "Unable to fetch catalog destinations." })}
        </p>
      )}
      {!isLoading && !isError && sections.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {tr("ppl.registerActivate.catalogDestination.empty", { defaultValue: "No catalog destinations available." })}
        </p>
      )}

      <div className="space-y-3">
        {sections.map(section => {
          const SectionIcon = SECTION_ICONS[section.key] || getSectionIconByTitle(section.title);
          const isExpanded = expandedSection === section.key;
          const selectedItems = selectedCatalogMap[section.key] || [];
          const sectionItemKeys = section.items.map((item) => item.key);
          const selectedCount = selectedItems.length;
          const hasSelection = selectedCount > 0;
          const selectedItemLabel = hasSelection
            ? tr("ppl.registerActivate.catalogDestination.selectedCount", {
              defaultValue: "{{count}} selected",
              count: selectedCount,
            })
            : "";
          const sectionFullySelected = selectedCount > 0 && selectedCount === sectionItemKeys.length;

          return (
            <div key={section.key} className={cn("rounded-xl border overflow-hidden transition-all", hasSelection ? "border-primary ring-1 ring-primary/20" : "border-border")}>
              <button onClick={() => setExpandedSection(isExpanded ? null : section.key)} className="w-full flex items-center justify-between p-4 hover:bg-muted/30 transition-colors">
                <div className="flex items-center gap-3">
                  <div className={cn("h-9 w-9 rounded-lg flex items-center justify-center", hasSelection ? "bg-primary/20" : "bg-primary/10")}>
                    <SectionIcon className="h-4 w-4 text-primary" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-semibold text-foreground">{section.title}</p>
                    <p className="text-xs text-muted-foreground">{section.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(event) => {
                      event.stopPropagation();
                      onToggleSection?.(section.key, section.items);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        event.stopPropagation();
                        onToggleSection?.(section.key, section.items);
                      }
                    }}
                    className={cn(
                      "rounded-md border px-2 py-1 text-[11px] font-medium transition-colors",
                      sectionFullySelected
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-background text-foreground hover:border-primary/50 hover:bg-primary/5"
                    )}
                  >
                    {sectionFullySelected
                      ? tr("ppl.registerActivate.catalogDestination.clearSection", { defaultValue: "Clear section" })
                      : tr("ppl.registerActivate.catalogDestination.selectSection", { defaultValue: "Select section" })}
                  </span>
                  {hasSelection && <Badge variant="default" className="text-xs bg-primary">{selectedItemLabel}</Badge>}
                  <Badge variant="secondary" className="text-xs">{section.items.length}</Badge>
                  <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", isExpanded ? "" : "-rotate-90")} />
                </div>
              </button>

              {isExpanded && (
                <div className="border-t border-border px-4 pb-4 pt-3">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {section.items.map(item => {
                      const ItemIcon = ICON_MAP[item.label] || Briefcase;
                      const isSelected = selectedItems.includes(item.key);
                      return (
                        <button key={item.key} onClick={() => onToggleItem?.(section.key, item.key)}
                          className={cn("flex items-center gap-2 p-3 rounded-lg border text-left transition-all hover:border-primary/50 hover:bg-primary/5", isSelected ? "border-primary bg-primary/10 ring-1 ring-primary/20" : "border-border bg-card")}>
                          <ItemIcon className={cn("h-4 w-4 flex-shrink-0", isSelected ? "text-primary" : "text-muted-foreground")} />
                          <span className={cn("text-xs font-medium", isSelected ? "text-primary" : "text-foreground")}>{item.label}</span>
                          {isSelected && <CheckCircle2 className="h-3.5 w-3.5 text-primary ml-auto" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
