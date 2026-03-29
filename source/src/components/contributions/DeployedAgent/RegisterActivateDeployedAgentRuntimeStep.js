import React from "react";
import { Loader2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RUNTIME_OPTIONS } from "./registerActivateRuntimeConstants";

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
  /** When true, only the External runtime is selectable; other API options are shown disabled. */
  lockExternalSelection = false,
}) {
  const useApiList = apiRuntimeOptions !== undefined;
  const items = useApiList ? apiRuntimeOptions : RUNTIME_OPTIONS;
  const selectDisabled = lockExternalSelection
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
    <div className="space-y-4">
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
          {apiRuntimeOptionsLoading && (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {tr("ppl.registerActivate.runtime.loadingRuntimesShort", { defaultValue: "Loading runtimes…" })}
            </span>
          )}
          {loadLoading && (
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
          onValueChange={(value) => {
            if (lockExternalSelection) {
              const ext = items.find((o) => String(o.runtimeName ?? o.label ?? "").trim().toLowerCase() === "external");
              if (ext && value !== ext.value) return;
            }
            onRuntimeChange(value);
          }}
          disabled={selectDisabled}
        >
          <SelectTrigger id="deployed-runtime-select" className="bg-background h-10 w-full min-w-0">
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent className="bg-card">
            {items.map((opt) => {
              const isExternal = String(opt.runtimeName ?? opt.label ?? "").trim().toLowerCase() === "external";
              return (
                <SelectItem
                  key={opt.value}
                  value={opt.value}
                  disabled={Boolean(lockExternalSelection && !isExternal)}
                >
                  {opt.label}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
        {useApiList && apiRuntimeFetchError && !apiRuntimeOptionsLoading && (
          <p className="text-xs text-destructive" role="alert">
            {apiRuntimeFetchError}
          </p>
        )}
        {useApiList && apiRuntimeListEmpty && !apiRuntimeFetchError && !apiRuntimeOptionsLoading && (
          <p className="text-xs text-muted-foreground" role="status">
            {tr("ppl.registerActivate.runtime.emptyRuntimeList", {
              defaultValue: "No runtimes were returned. Try again later or contact support.",
            })}
          </p>
        )}
        {runtimeError && <p className="text-xs text-destructive">{runtimeError}</p>}
      </div>
      {loadErrorMessage && <p className="text-xs text-destructive">{loadErrorMessage}</p>}
    </div>
  );
}
