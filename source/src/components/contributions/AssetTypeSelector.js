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

const styleForType = (normalized) => {
  if (normalized === "mcp") return { color: "text-blue-600", bgColor: "bg-blue-500/10" };
  if (normalized === "product" || normalized === "products") return { color: "text-purple-600", bgColor: "bg-purple-500/10" };
  if (normalized === "skill" || normalized === "skills") return { color: "text-amber-600", bgColor: "bg-amber-500/10" };
  if (normalized === "method" || normalized === "methods") return { color: "text-emerald-600", bgColor: "bg-emerald-500/10" };
  return { color: "text-primary", bgColor: "bg-primary/10" };
};

const toCanonicalId = (value = "") => {
  const normalized = value.toLowerCase().trim();
  if (normalized === "agent" || normalized === "agents") return "agent";
  if (normalized === "mcp" || normalized === "mcps") return "mcp";
  if (normalized === "product" || normalized === "products") return "products";
  if (normalized === "skill" || normalized === "skills") return "skills";
  if (normalized === "method" || normalized === "methods") return "methods";
  return normalized;
};

const toAssetTypeTranslationKey = (type) => {
  const normalizedId = toCanonicalId(type?.id || "");
  const normalizedTitle = String(type?.title || "").toLowerCase().trim();
  const normalized = normalizedId || toCanonicalId(normalizedTitle);
  if (normalized === "agent" || normalizedTitle.includes("agent")) return "ppl.registerActivate.validation.assetTypes.agent";
  if (normalized === "mcp" || normalizedTitle.includes("mcp")) return "ppl.registerActivate.validation.assetTypes.mcp";
  if (normalized === "skills" || normalized === "skill" || normalizedTitle.includes("skill")) return "ppl.registerActivate.validation.assetTypes.skill";
  if (normalized === "products" || normalized === "product" || normalizedTitle.includes("product")) return "ppl.registerActivate.validation.assetTypes.product";
  if (normalized === "methods" || normalized === "method" || normalizedTitle.includes("method")) return "ppl.registerActivate.validation.assetTypes.method";
  return null;
};

const normalizeFetchedTypes = (types = []) =>
  types.map((type) => {
    const displayName = type?.assetTypeName || type?.label || "Asset";
    const normalizedName = displayName.toLowerCase().trim();
    const Icon = ASSET_ICON_MAP[normalizedName] || Bot;
    const { color, bgColor } = styleForType(normalizedName);
    const canonicalId = toCanonicalId(type?.assetTypeName || type?.label || type?.assetTypeId || "");

    return {
      id: canonicalId,
      title: displayName,
      description: type?.description || "",
      icon: Icon,
      color,
      bgColor,
    };
  }).filter((type) => type.id);

export function AssetTypeSelector({ selectedType, onSelect, assetTypes: fetchedAssetTypes = [], isLoading = false, isError = false, enabledTypeIds = [] }) {
  const { t: tr } = useTranslation();
  const normalizedFetchedTypes = normalizeFetchedTypes(fetchedAssetTypes);
  const displayAssetTypes = normalizedFetchedTypes.map((type) => {
    const key = toAssetTypeTranslationKey(type);
    const translatedTitle = key
      ? tr(key, { defaultValue: type.title || "Asset" })
      : type.title;
    const translatedDescription = type.description || tr("ppl.registerActivate.assetTypeSelector.defaultDescription", {
      defaultValue: "Contribute this asset type",
    });
    return { ...type, title: translatedTitle, description: translatedDescription };
  });
  const hasEnabledConstraint = enabledTypeIds.length > 0;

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
          <Card
            key={type.id}
            className={cn(
              "flex h-full flex-col transition-all",
              hasEnabledConstraint && !enabledTypeIds.includes(type.id)
                ? "cursor-not-allowed opacity-50"
                : "cursor-pointer hover:border-primary hover:shadow-md",
              selectedType === type.id && "border-primary ring-2 ring-primary/20"
            )}
            onClick={() => {
              if (hasEnabledConstraint && !enabledTypeIds.includes(type.id)) return;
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
                disabled={hasEnabledConstraint && !enabledTypeIds.includes(type.id)}
                className="w-full gap-2"
              >
                {tr("common.select", { defaultValue: "Select" })}
                <ChevronRight className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
