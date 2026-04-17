import React from "react";
import { FileUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

/** Bundled template (comments preserved); single source for Deployed Agent download. */
const DEPLOYED_MANIFEST_TEMPLATE_TXT_URL = new URL(
  "../../../helpers/asset/files/deployedagentmanifesttemplate.txt",
  import.meta.url
);

export const DEPLOYED_AGENT_MANIFEST_DOWNLOAD_FILENAME = "deployedagentmanifesttemplate.json";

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
 */
export function DeployedAgentTechnicalManifestPanel({
  tr,
  toast,
  manifestFileName,
  manifestErrors,
  manifestInputRef,
  onManifestBrowse,
  onClearManifest,
  inputId = "manifest-upload",
}) {
  const handleDownloadTemplate = async () => {
    try {
      const response = await fetch(DEPLOYED_MANIFEST_TEMPLATE_TXT_URL, { cache: "no-cache" });
      if (!response.ok) throw new Error(`Template fetch failed (${response.status})`);
      const text = await response.text();
      if (!String(text).trim()) {
        throw new Error("empty template");
      }
      const blob = new Blob([text], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = DEPLOYED_AGENT_MANIFEST_DOWNLOAD_FILENAME;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      toast({
        variant: "destructive",
        title: tr("ppl.registerActivate.deployed.templateDownloadFailedTitle", { defaultValue: "Download failed" }),
        description: tr("ppl.registerActivate.deployed.templateDownloadFailedDesc", {
          defaultValue: "Could not load the manifest template file. Verify the app build includes deployedagentmanifesttemplate.txt.",
        }),
      });
    }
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
      {manifestErrors.map((error) => (
        <p key={error} className="text-xs text-destructive">
          {error}
        </p>
      ))}
    </div>
  );
}
