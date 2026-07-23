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
  dataproduct: Package,
  dataproducts: Package,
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
  dataproduct: "Data Product",
  dataproducts: "Data Products",
  skill: "Skill",
  skills: "Skills",
  method: "Method",
  methods: "Methods",
};

const styleForType = (normalized) => {
  if (normalized === "mcp") return { color: "text-blue-600", bgColor: "bg-blue-500/10" };

  if (
    normalized === "product" ||
    normalized === "products" ||
    normalized === "dataproduct" ||
    normalized === "dataproducts"
  ) {
    return { color: "text-purple-600", bgColor: "bg-purple-500/10" };
  }

  if (normalized === "skill" || normalized === "skills") return { color: "text-amber-600", bgColor: "bg-amber-500/10" };
  if (normalized === "method" || normalized === "methods") return { color: "text-emerald-600", bgColor: "bg-emerald-500/10" };
  return { color: "text-primary", bgColor: "bg-primary/10" };
};

/** Letters-only, case-insensitive compare key — ignores spaces/hyphens/underscores so
 * labels like "Data Products" match the same asset type as "dataproducts". */
const compactAssetTypeToken = (value = "") => String(value).toLowerCase().replace(/[^a-z]/g, "");

const toCanonicalId = (value = "") => {
  const normalized = compactAssetTypeToken(value);
  if (normalized === "agent" || normalized === "agents") return "agent";
  if (normalized === "mcp" || normalized === "mcps") return "mcp";
  if (normalized === "product" || normalized === "products") return "dataproduct";
  if (normalized === "dataproduct" || normalized === "dataproducts") return "dataproduct";
  if (normalized === "skill" || normalized === "skills") return "skill";
  if (normalized === "method" || normalized === "methods") return "methods";
  return normalized;
};

const getTranslatedTypeTitle = (rawValue, tr) => {
  const normalized = compactAssetTypeToken(rawValue);

  if (
    normalized === "product" ||
    normalized === "products" ||
    normalized === "dataproduct" ||
    normalized === "dataproducts"
  ) {
    return tr(
      "ppl.registerActivate.assetTypeSelector.assetTypes.dataproduct",
      { defaultValue: "Data Product" }
    );
  }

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

const isAssetTypeEnabled = (value) => {
  if (value === undefined || value === null || value === "") return true;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  const normalized = String(value || "").trim().toLowerCase();
  return normalized === "true" || normalized === "1";
};

const normalizeFetchedTypes = (types = [], tr) =>
  types.map((type) => {
    const rawDisplayName = type?.assetTypeName || type?.label || "";
    // Prefer the API's stable referenceTableName (e.g. "dataproduct") for identification —
    // assetTypeName/label are display text and can vary ("Data Product", "Data Products", etc.).
    const typeKeySource = type?.referenceTableName || rawDisplayName || type?.assetTypeId || "";

    let normalizedName = compactAssetTypeToken(typeKeySource);
    if (normalizedName === "product" || normalizedName === "products") {
      normalizedName = "dataproduct";
    }

    const displayName = getTranslatedTypeTitle(rawDisplayName, tr);
    const Icon = ASSET_ICON_MAP[normalizedName] || Bot;
    const { color, bgColor } = styleForType(normalizedName);
    const canonicalId = toCanonicalId(typeKeySource);

    return {
      id: canonicalId,
      title: displayName,
      description: type?.description || "",
      icon: Icon,
      color,
      bgColor,
      isEnabled: isAssetTypeEnabled(type?.isEnabled),
    };
  }).filter((type) => type.id);

export function AssetTypeSelector({
  selectedType,
  onSelect,
  assetTypes: fetchedAssetTypes = [],
  isLoading = false,
  isError = false,
  enabledTypeIds = [],
}) {
  const { t: tr } = useTranslation();
  const normalizedFetchedTypes = normalizeFetchedTypes(fetchedAssetTypes, tr);
  const displayAssetTypes = normalizedFetchedTypes;

  const normalizedEnabledTypeIds = enabledTypeIds.map((id) => {
    const normalized = (id || "").toLowerCase().trim();
    return normalized;
  });

  const hasEnabledConstraint = normalizedEnabledTypeIds.length > 0;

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
        {displayAssetTypes.map((type) => {
          const isTypeDisabled =
            type.isEnabled === false ||
            (hasEnabledConstraint && !normalizedEnabledTypeIds.includes(type.id));

          return (
          <Card
            key={type.id}
            className={cn(
              "flex h-full flex-col transition-all",
              isTypeDisabled
                ? "cursor-not-allowed opacity-50"
                : "cursor-pointer hover:border-primary hover:shadow-md",
              selectedType === type.id && "border-primary ring-2 ring-primary/20"
            )}
            onClick={() => {
              if (isTypeDisabled) {
                return;
              }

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
                disabled={isTypeDisabled}
                className="w-full gap-2"
              >
                {tr("common.select", { defaultValue: "Select" })}
                <ChevronRight className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
          );
        })}
      </div>
    </div>
  );
}