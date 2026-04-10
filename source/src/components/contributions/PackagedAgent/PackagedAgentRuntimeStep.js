import React from "react";
import { Loader2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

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
  lockExternalSelection = false,
  lockInternalSelection = false,
  dropdownOnly = false,
}) {
  const useApiList = apiRuntimeOptions !== undefined;
  const items = useApiList ? apiRuntimeOptions : RUNTIME_OPTIONS;
  const selectDisabled =
    lockExternalSelection || lockInternalSelection
      ? apiRuntimeOptionsLoading && !String(selectedRuntime || "").trim()
      : apiRuntimeOptionsLoading || (useApiList && items.length === 0 && Boolean(apiRuntimeFetchError || apiRuntimeListEmpty));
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
          onValueChange={(value) => {
            if (lockInternalSelection) {
              const int = items.find((o) => String(o.runtimeName ?? o.label ?? "").trim().toLowerCase() === "internal");
              if (int && value !== int.value) return;
            }
            if (lockExternalSelection) {
              const ext = items.find((o) => String(o.runtimeName ?? o.label ?? "").trim().toLowerCase() === "external");
              if (ext && value !== ext.value) return;
            }
            onRuntimeChange(value);
          }}
          disabled={selectDisabled}
        >
          <SelectTrigger id="packaged-runtime-select" className="bg-background h-10 w-full min-w-0">
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent className="bg-card">
            {items.map((opt) => {
              const nameLc = String(opt.runtimeName ?? opt.label ?? "").trim().toLowerCase();
              const isExternal = nameLc === "external";
              const isInternal = nameLc === "internal";
              return (
                <SelectItem
                  key={opt.value}
                  value={opt.value}
                  disabled={Boolean(
                    (lockInternalSelection && !isInternal) || (lockExternalSelection && !isExternal)
                  )}
                >
                  {opt.label}
                </SelectItem>
              );
            })}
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
