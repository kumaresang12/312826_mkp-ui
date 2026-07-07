import React from 'react';
import { Bot, Workflow, Package, Sparkles, BookOpen, ChevronRight } from 'lucide-react';
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const ASSET_ICON_MAP = {
  agent: Bot,
  agents: Bot,
  mcp: Workflow,
  product: Package,
  products: Package,
  skill: Sparkles,
  skills: Sparkles,
  method: BookOpen,
  methods: BookOpen,
};

const ASSET_LABEL_DEFAULTS = {
  agent: "Agent",
  agents: "Agent",
  mcp: "MCP",
  mcps: "MCP",
  product: "Product",
  products: "Products",
  skill: "Skill",
  skills: "Skills",
  method: "Method",
  methods: "Methods",
};

const styleForType = (normalized) => {
  if (normalized === "mcp") return { color: "text-blue-600", bgColor: "bg-blue-500/10" };
  if (normalized === "product" || normalized === "products") return { color: "text-purple-600", bgColor: "bg-purple-500/10" };
  if (normalized === "skill" || normalized === "skills") return { color: "text-amber-600", bgColor: "bg-amber-500/10" };
  if (normalized === "method" || normalized === "methods") return { color: "text-emerald-600", bgColor: "bg-emerald-500/10" };
  return { color: "text-primary", bgColor: "bg-primary/10" };
};

const toCanonicalId = (value = "") => {
  const normalized = String(value || "").toLowerCase().trim();
  if (normalized === "agent" || normalized === "agents") return "agent";
  if (normalized === "mcp" || normalized === "mcps") return "mcp";
  if (normalized === "product" || normalized === "products") return "products";
  if (normalized === "skill" || normalized === "skills") return "skill";
  if (normalized === "method" || normalized === "methods") return "methods";
  return normalized;
};

const getTranslatedTypeTitle = (rawValue, tr) => {
  const normalized = (rawValue || "").toLowerCase().trim();
  const defaultLabel = ASSET_LABEL_DEFAULTS[normalized];

  if (!normalized) {
    return tr("ppl.registerActivate.assetTypeSelector.assetTypes.asset", {
      defaultValue: "Asset",
    });
  }

  if (!defaultLabel) return rawValue;

  return tr(`ppl.registerActivate.assetTypeSelector.assetTypes.${normalized}`, {
    defaultValue: defaultLabel,
  });
};

const normalizeFetchedTypes = (types = [], tr) =>
  (Array.isArray(types) ? types : [])
    .map((type, index) => {
    const rawAssetTypeName = String(type?.assetTypeName || type?.label || "").trim();
    const rawDisplayName = String(type?.display_name || type?.displayName || "").trim();
    const normalizedName = rawAssetTypeName.toLowerCase().trim();
    const displayName = rawDisplayName || getTranslatedTypeTitle(rawAssetTypeName || `Asset ${index + 1}`, tr);
    const Icon = ASSET_ICON_MAP[normalizedName] || Bot;
    const { color, bgColor } = styleForType(normalizedName);
    const canonicalId = toCanonicalId(type?.assetTypeName || type?.label || type?.assetTypeId || "");
    const safeId = canonicalId || `asset-type-${String(type?.assetTypeId ?? index).trim()}`;

    return {
      id: safeId,
      optionKey: `${String(type?.assetTypeId ?? "").trim() || "na"}-${safeId}-${index}`,
      title: displayName,
      description: type?.description || "",
      icon: Icon,
      color,
      bgColor,
      isEnabled: type?.isEnabled === true,
    };
    });

export function AssetTypeSelector({ selectedType, onSelect, assetTypes: fetchedAssetTypes = [], isLoading = false, isError = false }) {
  const { t: tr } = useTranslation();
  const normalizedFetchedTypes = normalizeFetchedTypes(fetchedAssetTypes, tr);
  const displayAssetTypes = normalizedFetchedTypes;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-foreground">
            {tr("ppl.registerActivate.assetTypeSelector.title", { defaultValue: "Select Asset Type" })}
          </h3>
          <p className="text-sm text-muted-foreground">
            {tr("ppl.registerActivate.assetTypeSelector.subtitle", {
              defaultValue: "Choose what type of asset you want to contribute",
            })}
          </p>
        </div>
        <Badge variant="outline" className="gap-1.5">
          {isLoading
            ? tr("common.loading", { defaultValue: "Loading..." })
            : tr("ppl.registerActivate.assetTypeSelector.typesAvailable", {
              defaultValue: "{{value}} types available",
              value: displayAssetTypes.length,
            })}
        </Badge>
      </div>
      {isError && (
        <p className="text-sm text-muted-foreground">
          {tr("ppl.registerActivate.assetTypeSelector.error", { defaultValue: "Unable to fetch asset types." })}
        </p>
      )}
      {!isLoading && !isError && displayAssetTypes.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {tr("ppl.registerActivate.assetTypeSelector.empty", { defaultValue: "No asset types available." })}
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2 md:auto-rows-fr lg:grid-cols-3">
        {displayAssetTypes.map((type) => (
          (() => {
            const isDisabled = !type.isEnabled;
            return (
          <Card
            key={type.optionKey}
            className={cn(
              "flex h-full flex-col transition-all",
              isDisabled
                ? "cursor-not-allowed opacity-50"
                : "cursor-pointer hover:border-primary hover:shadow-md",
              selectedType === type.id && "border-primary ring-2 ring-primary/20"
            )}
            onClick={() => {
              if (isDisabled) return;
              onSelect(type.id);
            }}
          >
            <CardHeader className="flex-1 pb-3">
              <div className={cn("flex h-10 w-10 items-center justify-center rounded-lg", type.bgColor)}>
                <type.icon className={cn("h-5 w-5", type.color)} />
              </div>
              <CardTitle className="text-base">{type.title}</CardTitle>
              <CardDescription className="text-sm leading-relaxed">
                {type.description}
              </CardDescription>
            </CardHeader>
            <CardContent className="mt-auto pt-0">
              <Button
                variant="ghost"
                size="sm"
                disabled={isDisabled}
                className="w-full gap-2"
              >
                {tr("common.select", { defaultValue: "Select" })}
                <ChevronRight className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
            );
          })()
        ))}
      </div>
    </div>
  );
}
