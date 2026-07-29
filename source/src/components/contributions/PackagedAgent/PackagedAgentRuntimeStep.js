import React from "react";
import { Loader2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const RUNTIME_OPTION_LABEL_KEYS = {
  default: "default",
  kubernetes: "kubernetes",
  "amazon bedrock": "amazonBedrock",
  "bedrock environment": "bedrockEnvironment",
  "runtime bedrock": "bedrockEnvironment",
  "demonstration runtime": "demonstrationRuntime",
  "demo runtime": "demonstrationRuntime",
  "runtime de demonstracao": "demonstrationRuntime",
  "google vertex ai": "googleVertexAi",
  "azure ai agent service": "azureAiAgentService",
  "azure openai runtime": "azureOpenAiRuntime",
  "runtime do azure openai": "azureOpenAiRuntime",
  "custom runtime": "customRuntime",
  "runtime personalizado": "customRuntime",
  internal: "internalAgent",
  "internal agent": "internalAgent",
  "agente interno": "internalAgent",
  external: "externalAgent",
  "external agent": "externalAgent",
  "agente externo": "externalAgent",
  "demo2 execution environment": "demo2ExecutionEnvironment",
  "demo 2 execution environment": "demo2ExecutionEnvironment",
  "runtime demo2": "demo2ExecutionEnvironment",
  "demo3 execution environment": "demo3ExecutionEnvironment",
  "demo 3 execution environment": "demo3ExecutionEnvironment",
  "runtime demo3": "demo3ExecutionEnvironment",
};

const getRuntimeOptionLabel = (option, tr) => {
  const label = String(option.runtimeName ?? option.label ?? "").trim();
  const normalizedLabel = label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[_\s]+/g, " ");
  const labelKey = RUNTIME_OPTION_LABEL_KEYS[normalizedLabel];
  return labelKey
    ? tr(`ppl.registerActivate.runtime.options.${labelKey}`, { defaultValue: label })
    : label;
};

const RUNTIME_OPTIONS = [
  { value: "default", label: "Default" },
  { value: "kubernetes", label: "Kubernetes" },
  { value: "amazon_bedrock", label: "Amazon Bedrock" },
  { value: "azure_ai_agent_service", label: "Azure AI Agent Service" },
  { value: "vertex_ai_agent_builder", label: "Vertex AI Agent Builder" },
];

/**
 * Packaged Agent runtime tab (API runtimes + compliance).
 */
export function RegisterActivatePackagedAgentRuntimeStep({
  tr,
  selectedRuntime,
  onRuntimeChange,
  runtimeError,
  loadLoading,
  loadErrorMessage,
  complianceLoaded,
  apiRuntimeOptions,
  apiRuntimeOptionsLoading = false,
  apiRuntimeFetchError = "",
  apiRuntimeListEmpty = false,
  dropdownOnly = false,
}) {
  const useApiList = apiRuntimeOptions !== undefined;
  const items = useApiList ? apiRuntimeOptions : RUNTIME_OPTIONS;
  const selectDisabled =
    apiRuntimeOptionsLoading || (useApiList && items.length === 0 && Boolean(apiRuntimeFetchError || apiRuntimeListEmpty));
  const placeholder = apiRuntimeOptionsLoading
    ? tr("ppl.registerActivate.runtime.loadingRuntimes", { defaultValue: "Loading runtimes…" })
    : useApiList && items.length === 0
      ? apiRuntimeFetchError
        ? tr("ppl.registerActivate.runtime.noRuntimesError", { defaultValue: "Runtimes unavailable" })
        : apiRuntimeListEmpty
          ? tr("ppl.registerActivate.runtime.noRuntimesListed", { defaultValue: "No runtimes available" })
          : tr("ppl.registerActivate.runtime.placeholder", { defaultValue: "Choose a runtime" })
      : tr("ppl.registerActivate.runtime.placeholder", { defaultValue: "Choose a runtime" });

  return (
    <div className={dropdownOnly ? undefined : "space-y-4"}>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Label htmlFor="packaged-runtime-select" className="min-w-0">
            {tr("ppl.registerActivate.runtime.selectLabel", { defaultValue: "Select Runtime" })}
          </Label>
          {!dropdownOnly && apiRuntimeOptionsLoading && (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {tr("ppl.registerActivate.runtime.loadingRuntimesShort", { defaultValue: "Loading runtimes…" })}
            </span>
          )}
          {!dropdownOnly && loadLoading && (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {tr("ppl.registerActivate.runtime.loadingCompliance", { defaultValue: "Loading…" })}
            </span>
          )}
        </div>
        <Select
          value={selectedRuntime ? selectedRuntime : undefined}
          onValueChange={(value) => onRuntimeChange(value)}
          disabled={selectDisabled}
        >
          <SelectTrigger id="packaged-runtime-select" className="bg-background h-10 w-full min-w-0">
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent className="bg-card">
            {items.map((opt, idx) => (
              <SelectItem
                key={`${String(opt.value)}-${String(opt.label ?? "")}-${idx}`}
                value={opt.value}
              >
                {getRuntimeOptionLabel(opt, tr)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {!dropdownOnly && useApiList && apiRuntimeFetchError && !apiRuntimeOptionsLoading && (
          <p className="text-xs text-destructive" role="alert">
            {apiRuntimeFetchError}
          </p>
        )}
        {!dropdownOnly && useApiList && apiRuntimeListEmpty && !apiRuntimeFetchError && !apiRuntimeOptionsLoading && (
          <p className="text-xs text-muted-foreground" role="status">
            {tr("ppl.registerActivate.runtime.emptyRuntimeList", {
              defaultValue: "No runtimes were returned. Try again later or contact support.",
            })}
          </p>
        )}
        {!dropdownOnly && runtimeError && <p className="text-xs text-destructive">{runtimeError}</p>}
      </div>
      {!dropdownOnly && loadErrorMessage && <p className="text-xs text-destructive">{loadErrorMessage}</p>}
    </div>
  );
}
