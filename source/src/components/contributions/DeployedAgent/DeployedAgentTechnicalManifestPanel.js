import React, { useState } from "react";
import { FileUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DEPLOYED_AGENT_COMMUNICATION_PROTOCOL,
  getDeployedCommunicationProtocol,
} from "./registerActivateDeployedAgentHelpers";
import { buildManifestValidationPopup } from "./validateDeployedManifestSchema";

/** Bundled template (comments preserved); default Deployed Agent download when protocol is not A2A. */
const DEPLOYED_MANIFEST_TEMPLATE_TXT_URL = new URL(
  "../../../helpers/asset/files/deployedagentmanifesttemplate.txt",
  import.meta.url
);

/** A2A protocol template — used only when Communication Protocol resolves to A2A (Deployed Agent). */
const A2A_CONFIG_TEMPLATE_URL = new URL(
  "../../../helpers/asset/files/a2a_config_template.json",
  import.meta.url
);

export const DEPLOYED_AGENT_MANIFEST_DOWNLOAD_FILENAME = "deployedagentmanifesttemplate.json";
export const DEPLOYED_AGENT_A2A_CONFIG_DOWNLOAD_FILENAME = "A2A Config Template.json";

function isLikelyJsonManifestFile(file) {
  if (!file) return false;
  const name = String(file.name || "").toLowerCase();
  const mime = String(file.type || "").toLowerCase();
  if (name.endsWith(".json")) return true;
  if (mime === "application/json" || mime === "text/plain" || mime === "application/octet-stream") return true;
  return false;
}

/**
 * Technical tab: download commented JSON template from `deployedagentmanifesttemplate.txt`, upload manifest, errors.
 * Self-contained Deployed Agent UI; parent owns manifest file state and `onManifestBrowse` / `onClearManifest`.
 *
 * `templateKind`:
 * - `"main"` (default) — always the main Deployed Agent manifest template (Technical section).
 * - `"a2a"` — A2A config template (Basic Info A2A upload only).
 * Never let Technical download/show the A2A template based on protocol selection.
 */
export function DeployedAgentTechnicalManifestPanel({
  tr,
  toast,
  manifestFileName,
  manifestErrors,
  manifestSchemaResult,
  manifestInputRef,
  onManifestBrowse,
  onClearManifest,
  inputId = "manifest-upload",
  /** @deprecated Prefer `templateKind`. Ignored when `templateKind` is set. */
  protocolBasicInfo,
  /** `"main"` = Technical main manifest; `"a2a"` = Basic Info A2A config. */
  templateKind,
}) {
  const [showDownloadWarning, setShowDownloadWarning] = useState(false);

  const executeDownloadTemplate = async () => {
    const resolvedKind =
      templateKind === "a2a" || templateKind === "main"
        ? templateKind
        : protocolBasicInfo != null &&
            getDeployedCommunicationProtocol(protocolBasicInfo) === DEPLOYED_AGENT_COMMUNICATION_PROTOCOL.A2A
          ? "a2a"
          : "main";
    const useA2aTemplate = resolvedKind === "a2a";
    const templateUrl = useA2aTemplate ? A2A_CONFIG_TEMPLATE_URL : DEPLOYED_MANIFEST_TEMPLATE_TXT_URL;
    const downloadFilename = useA2aTemplate
      ? DEPLOYED_AGENT_A2A_CONFIG_DOWNLOAD_FILENAME
      : DEPLOYED_AGENT_MANIFEST_DOWNLOAD_FILENAME;
    try {
      const response = await fetch(templateUrl, { cache: "no-cache" });
      if (!response.ok) throw new Error(`Template fetch failed (${response.status})`);
      const text = await response.text();
      if (!String(text).trim()) {
        throw new Error("empty template");
      }
      const blob = new Blob([text], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = downloadFilename;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      toast({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployed.templateDownloadFailedTitle", { defaultValue: "Download failed" }),
        description: useA2aTemplate
          ? tr("ppl.registerActivate.deployed.a2aTemplateDownloadFailedDesc", {
              defaultValue:
                "Could not load a2a_config_template.json. Verify the app build includes helpers/asset/files/a2a_config_template.json.",
            })
          : tr("ppl.registerActivate.deployed.templateDownloadFailedDesc", {
              defaultValue:
                "Could not load the manifest template file. Verify the app build includes deployedagentmanifesttemplate.txt.",
            }),
      });
    }
  };

  const handleDownloadTemplate = () => {
    setShowDownloadWarning(true);
  };

  const handleFileInputChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!isLikelyJsonManifestFile(file)) {
      toast({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployed.manifestWrongTypeTitle", { defaultValue: "Invalid file" }),
        description: tr("ppl.registerActivate.deployed.manifestWrongTypeDesc", {
          defaultValue: "Please choose a .json manifest file (or a plain-text JSON file).",
        }),
      });
      if (manifestInputRef?.current) manifestInputRef.current.value = "";
      return;
    }
    await onManifestBrowse(event);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label>{tr("ppl.registerActivate.technical.uploadManifest", { defaultValue: "Upload Manifest File" })}</Label>
        <Button type="button" variant="outline" size="sm" onClick={handleDownloadTemplate}>
          {tr("ppl.registerActivate.technical.downloadTemplate", { defaultValue: "Download Manifest Template" })}
        </Button>
      </div>
      <div className="flex items-center justify-center rounded-lg border-2 border-dashed border-border bg-muted/30 p-8">
        <div className="text-center">
          <FileUp className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-2 text-sm font-medium text-foreground">
            {tr("ppl.registerActivate.technical.dropHere", { defaultValue: "Drop your manifest.json here" })}
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <input
              id={inputId}
              ref={manifestInputRef}
              type="file"
              accept=".json,application/json,text/plain"
              onChange={handleFileInputChange}
              className="hidden"
            />
            {!manifestFileName ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => document.getElementById(inputId)?.click()}
              >
                {tr("ppl.registerActivate.technical.browseFile", { defaultValue: "Browse File" })}
              </Button>
            ) : null}
            {manifestFileName ? (
              <Button type="button" variant="outline" size="sm" onClick={onClearManifest}>
                {tr("ppl.registerActivate.technical.removeFile", { defaultValue: "Remove File" })}
              </Button>
            ) : null}
          </div>
        </div>
      </div>
      {manifestFileName ? (
        <p className="text-xs text-muted-foreground">
          {tr("ppl.registerActivate.technical.loadedFile", {
            defaultValue: "Loaded file: {{file}}",
            file: manifestFileName,
          })}
        </p>
      ) : null}
      {manifestFileName && manifestSchemaResult ? (
        <div className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2">
          <p className="flex-1 text-xs text-destructive">
            {tr("ppl.registerActivate.manifest.schemaError.summary", {
              defaultValue: "Manifest validation failed. Some fields are unsupported or missing.",
            })}
          </p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-auto shrink-0 px-2 py-0.5 text-xs text-destructive underline hover:bg-destructive/10 hover:text-destructive"
            onClick={() => toast(buildManifestValidationPopup(manifestSchemaResult, tr))}
          >
            {tr("ppl.registerActivate.manifest.schemaError.viewErrors", { defaultValue: "View errors" })}
          </Button>
        </div>
      ) : (
        manifestErrors.map((error) => (
          <p key={error} className="text-xs text-destructive">
            {error}
          </p>
        ))
      )}

      <AlertDialog open={showDownloadWarning} onOpenChange={setShowDownloadWarning}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {tr("ppl.registerActivate.deployed.downloadWarningTitle", { defaultValue: "Manifest Validation Requirement" })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {tr("ppl.registerActivate.deployed.downloadWarningDesc", {
                defaultValue:
                  "Maintain the existing manifest structure. Only edit the provided values; do not alter keys.",
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {tr("common.cancel", { defaultValue: "Cancel" })}
            </AlertDialogCancel>
            <AlertDialogAction onClick={executeDownloadTemplate}>
              {tr("ppl.registerActivate.deployed.downloadWarningOk", { defaultValue: "Download" })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
