import React from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RUNTIME_OPTIONS } from "./registerActivateRuntimeConstants";

/**
 * Runtime tab for Deployed Agent flow: dummy runtime selector + button to load compliance checks (fetchActiveValidations).
 */
export function RegisterActivateDeployedAgentRuntimeStep({
  tr,
  selectedRuntime,
  onRuntimeChange,
  runtimeError,
  onLoadCompliance,
  loadLoading,
  loadErrorMessage,
  complianceLoaded,
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-muted/20 p-4 text-sm text-muted-foreground">
        {tr("ppl.registerActivate.runtime.deployedInfo", {
          defaultValue: "On the Audience tab, choose where the agent will run and load compliance checks for your department.",
        })}
      </div>
      <div className="space-y-2">
        <Label htmlFor="deployed-runtime-select">
          {tr("ppl.registerActivate.runtime.selectLabel", { defaultValue: "Select Runtime" })}
        </Label>
        <Select value={selectedRuntime} onValueChange={onRuntimeChange}>
          <SelectTrigger id="deployed-runtime-select" className="bg-background w-full max-w-md">
            <SelectValue placeholder={tr("ppl.registerActivate.runtime.placeholder", { defaultValue: "Choose a runtime" })} />
          </SelectTrigger>
          <SelectContent className="bg-card">
            {RUNTIME_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {runtimeError && <p className="text-xs text-destructive">{runtimeError}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="default"
          onClick={onLoadCompliance}
          disabled={loadLoading || !selectedRuntime}
        >
          {loadLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {tr("ppl.registerActivate.runtime.loadingCompliance", { defaultValue: "Loading…" })}
            </>
          ) : (
            tr("ppl.registerActivate.runtime.loadCompliance", { defaultValue: "Load compliance checks" })
          )}
        </Button>
        {complianceLoaded && (
          <span className="text-xs text-muted-foreground">
            {tr("ppl.registerActivate.runtime.complianceReady", { defaultValue: "Compliance checks loaded." })}
          </span>
        )}
      </div>
      {loadErrorMessage && <p className="text-xs text-destructive">{loadErrorMessage}</p>}
    </div>
  );
}
