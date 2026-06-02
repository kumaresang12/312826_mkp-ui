import React, { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

/** Fixed "External Agent" option — always present and the only selectable option in Deployed Agent mode. */
const EXTERNAL_AGENT_OPTION = { value: "external_agent", label: "External Agent" };

/** Dummy runtime targets when API list is not used (Deployed Agent registration). */
const RUNTIME_OPTIONS = [
  { value: "default", label: "Default" },
  { value: "kubernetes", label: "Kubernetes" },
  { value: "amazon_bedrock", label: "Amazon Bedrock" },
  { value: "azure_ai_agent_service", label: "Azure AI Agent Service" },
  { value: "vertex_ai_agent_builder", label: "Vertex AI Agent Builder" },
];

/**
 * Runtime tab: runtime selector; compliance loads automatically when runtime + department are set (parent hook).
 * When `apiRuntimeOptions` is provided (including `[]`), the dummy list is not used (Packaged Agent API runtimes).
 */
export function RegisterActivateDeployedAgentRuntimeStep({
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
  /** Deployed Agent: show only the Select Runtime label + dropdown (no spinners or extra messages). */
  dropdownOnly = false,
  lockInternalSelection = false,
  lockExternalSelection = false,
}) {
  const useApiList = apiRuntimeOptions !== undefined;
  const baseItems = useApiList ? apiRuntimeOptions : RUNTIME_OPTIONS;

  /**
   * Deployed Agent mode (dropdownOnly): always prepend "External Agent" as the only selectable option.
   * All other items from the API list are shown but disabled.
   */
  const items = dropdownOnly
    ? [EXTERNAL_AGENT_OPTION, ...baseItems]
    : baseItems;

  /** Auto-select "External Agent" as the default when no runtime is selected (Deployed Agent mode).
   * Also re-runs when selectedRuntime is externally cleared so the default is always restored. */
  useEffect(() => {
    if (dropdownOnly && !selectedRuntime) {
      onRuntimeChange(EXTERNAL_AGENT_OPTION.value);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dropdownOnly, selectedRuntime]);

  const selectDisabled =
    apiRuntimeOptionsLoading || (useApiList && baseItems.length === 0 && Boolean(apiRuntimeFetchError || apiRuntimeListEmpty));
  const placeholder = apiRuntimeOptionsLoading
    ? tr("ppl.registerActivate.runtime.loadingRuntimes", { defaultValue: "Loading runtimes…" })
    : useApiList && baseItems.length === 0
      ? apiRuntimeFetchError
        ? tr("ppl.registerActivate.runtime.noRuntimesError", { defaultValue: "Runtimes unavailable" })
        : apiRuntimeListEmpty
          ? tr("ppl.registerActivate.runtime.noRuntimesListed", { defaultValue: "No runtimes available" })
          : tr("ppl.registerActivate.runtime.placeholder", { defaultValue: "Choose a runtime" })
      : tr("ppl.registerActivate.runtime.placeholder", { defaultValue: "Choose a runtime" });

  return (
    <div className={dropdownOnly ? undefined : "space-y-4"}>
      {/* <div className="rounded-lg border border-border bg-muted/20 p-4 text-sm text-muted-foreground">
        {tr("ppl.registerActivate.runtime.deployedInfo", {
          defaultValue: "Select a runtime to load compliance checks for your department before validating.",
        })}
      </div> */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Label htmlFor="deployed-runtime-select" className="min-w-0">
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
          {/* {complianceLoaded && !loadLoading && (
            <span className="text-xs text-muted-foreground">
              {tr("ppl.registerActivate.runtime.complianceReady", { defaultValue: "Compliance checks loaded." })}
            </span>
          )} */}
        </div>
        <Select
          value={selectedRuntime ? selectedRuntime : undefined}
          onValueChange={(value) => onRuntimeChange(value)}
          disabled={selectDisabled}
        >
          <SelectTrigger id="deployed-runtime-select" className="bg-background h-10 w-full min-w-0">
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent className="bg-card">
            {items.map((opt) => {
              const nameLc = String(opt.runtimeName ?? opt.label ?? "").trim().toLowerCase();
              const isExternal = nameLc === "external";
              const isInternal = nameLc === "internal";
              const optionLabel = opt.labelKey ? tr(opt.labelKey) : opt.label;
              // In Deployed Agent mode (dropdownOnly), only "External Agent" is selectable.
              // All other items are shown but disabled so the user can see available runtimes
              // without being able to choose them.
              const isDisabledInDropdownMode =
                dropdownOnly && opt.value !== EXTERNAL_AGENT_OPTION.value;
              const isDisabledByLock = Boolean(
                (lockInternalSelection && !isInternal) || (lockExternalSelection && !isExternal)
              );
              return (
                <SelectItem
                  key={opt.value}
                  value={opt.value}
                  disabled={isDisabledInDropdownMode || isDisabledByLock}
                >
                  {optionLabel}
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
