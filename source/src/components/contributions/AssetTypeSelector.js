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

/** Coerce API boolean flags that may arrive as bool, string, or number. */
const toFlag = (value) => {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true" || normalized === "1") return true;
    if (normalized === "false" || normalized === "0" || normalized === "null" || normalized === "") return false;
  }
  return false;
};

const resolveImageSrc = (image) => {
  if (image == null) return null;
  const src = String(image).trim();
  if (!src || src.toUpperCase() === "NULL") return null;
  return src;
};

const normalizeFetchedTypes = (types = []) => {
  if (!Array.isArray(types)) return [];

  const seenIds = new Set();

  return types
    .filter((type) => type && toFlag(type.isActive))
    .map((type) => {
      const rawDisplayName = String(type?.assetTypeName || type?.label || "").trim();
      // Prefer the API's stable referenceTableName for routing identification.
      const typeKeySource = type?.referenceTableName || rawDisplayName || type?.assetTypeId || "";

      let normalizedName = compactAssetTypeToken(typeKeySource);
      if (normalizedName === "product" || normalizedName === "products") {
        normalizedName = "dataproduct";
      }

      const Icon = ASSET_ICON_MAP[normalizedName] || Bot;
      const { color, bgColor } = styleForType(normalizedName);
      const canonicalId = toCanonicalId(typeKeySource);
      const assetTypeId = type?.assetTypeId;
      const key = assetTypeId != null && String(assetTypeId).trim() !== ""
        ? String(assetTypeId)
        : canonicalId;

      return {
        key,
        id: canonicalId,
        title: rawDisplayName,
        description: String(type?.description || "").trim(),
        icon: Icon,
        imageSrc: resolveImageSrc(type?.image),
        color,
        bgColor,
        isEnabled: toFlag(type?.isEnabled),
      };
    })
    .filter((type) => {
      if (!type.id || !type.title) return false;
      // Deduplicate by routing id so duplicate assetTypeName values do not break selection.
      if (seenIds.has(type.id)) return false;
      seenIds.add(type.id);
      return true;
    });
};

export function AssetTypeSelector({
  selectedType,
  onSelect,
  assetTypes: fetchedAssetTypes = [],
  isLoading = false,
  isError = false,
}) {
  const { t: tr } = useTranslation();
  const displayAssetTypes = React.useMemo(() => {
  const types = normalizeFetchedTypes(fetchedAssetTypes);

  const agentCard = types.find(
    (item) => item.id === "agent"
  );

  if (agentCard) {
    types.push({
      ...agentCard,
      key: "agent-beta",
      id: "agentbeta",
      isBeta: true,
      title: "Agent",
      description:
        "Instantly deploy ready-to-use AI agents designed to automate specific tasks across your business functions.",
    });
  }

  return types;
}, [fetchedAssetTypes]);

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
        {!isLoading && !isError && displayAssetTypes.map((type) => {
          const isTypeDisabled = !type.isEnabled;
          const Icon = type.icon;

          return (
          <Card
            key={type.key}
            className={cn(
              "relative flex h-full flex-col transition-all",
              isTypeDisabled
                ? "cursor-not-allowed opacity-50"
                : "cursor-pointer hover:border-primary hover:shadow-md",
              selectedType === type.id && !isTypeDisabled && "border-primary ring-2 ring-primary/20"
            )}
            onClick={() => {
              if (isTypeDisabled) {
                return;
              }

              onSelect(type.id);
            }}
            aria-disabled={isTypeDisabled}
          >
            {type.isBeta && (
              <div className="absolute right-3 top-3 z-10 rounded-md bg-cyan-500 px-2 py-1 text-[10px] font-bold text-white shadow-sm">
                BETA
              </div>
            )}
            <CardHeader className="flex-1 pb-3">
              <div className={cn("flex h-10 w-10 items-center justify-center rounded-lg", type.bgColor)}>
                {type.imageSrc ? (
                  <img
                    src={type.imageSrc}
                    alt=""
                    className="h-5 w-5 object-contain"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                      const fallback = event.currentTarget.nextElementSibling;
                      if (fallback) fallback.style.display = "block";
                    }}
                  />
                ) : null}
                <Icon
                  className={cn("h-5 w-5", type.color)}
                  style={type.imageSrc ? { display: "none" } : undefined}
                />
              </div>
              <CardTitle className="text-base">{type.title}</CardTitle>
              <CardDescription className="text-sm leading-relaxed">
                {type.isBeta
                  ? "Register and test the next-generation Agent onboarding experience."
                  : (
                      type.description ||
                      tr("ppl.registerActivate.assetTypeSelector.defaultDescription", {
                        defaultValue: "Contribute this asset type",
                      })
                    )}
              </CardDescription>
            </CardHeader>

            <CardContent className="mt-auto pt-0">
              <Button
                variant="ghost"
                size="sm"
                disabled={isTypeDisabled}
                className="w-full gap-2"
                tabIndex={isTypeDisabled ? -1 : 0}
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
