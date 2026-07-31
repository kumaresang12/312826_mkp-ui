import { FileText, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { downloadDeployedAgentBetaManifest } from "./manifestHelper";
import { validateDeployedAgentBetaManifest } from "./manifestValidationHelper";
export default function ManifestSidebar({
  open,
  onOpenChange,
  onManifestLoaded,
}) {
  const manifestInputRef = useRef(null);
  const [manifestErrors, setManifestErrors] = useState([]);
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [manifestValidationPassed, setManifestValidationPassed] = useState(false);
  const [parsedManifestData, setParsedManifestData] = useState(null);
  const clearManifestFile = () => {
    setUploadedFileName("");
    setManifestErrors([]);
    setManifestValidationPassed(false);
    setParsedManifestData(null);

    if (manifestInputRef.current) {
      manifestInputRef.current.value = "";
    }
  };

  const handleManifestUpload = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setUploadedFileName(file.name);

    try {
      const fileText = await file.text();
      const parsedManifest = JSON.parse(fileText)
      const result = validateDeployedAgentBetaManifest(parsedManifest);
      const errors = [];
      if (result.extraKeys?.length > 0) {
        errors.push(
          `Unsupported fields found: ${result.extraKeys.join(", ")}`
        );
      }
      if (result.missingKeys?.length > 0) {
        errors.push(
          `Required fields missing: ${result.missingKeys.join(", ")}`
        );
      }
      if (result.typeErrors?.length > 0) {
        errors.push(
          `Invalid field format: ${result.typeErrors
            .map((e) => e.path)
            .join(", ")}`
        );
      }
      setManifestErrors(errors);
      setManifestValidationPassed(errors.length === 0);
      if (errors.length === 0) {
        setParsedManifestData(parsedManifest);
      } else {
        setParsedManifestData(null);
      }
    } catch {
      setManifestErrors([
        "Invalid JSON format",
      ]);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange} modal={true} >      
      <SheetContent side="right" className="w-[600px] overflow-y-auto sm:max-w-none"
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <SheetHeader>
          <SheetTitle>
            Import from Contribution Manifest
          </SheetTitle>
        </SheetHeader>
        {/* Populates Section */}
          <div className="border-y bg-muted/20 px-6 py-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-medium text-muted-foreground">
                Populates:
              </span>
              <span className="rounded-md bg-muted px-3 py-1 text-xs">
                Deployment
              </span>
              <span className="rounded-md bg-muted px-3 py-1 text-xs">
                Agent Info
              </span>
              <span className="rounded-md bg-muted px-3 py-1 text-xs">
                Documentation
              </span>
              <span className="rounded-md bg-muted px-3 py-1 text-xs">
                Audience
              </span>
            </div>
          </div>
        <div className="mt-8 space-y-8">
          {/* Download */}
          <div className="flex gap-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold">
              1
            </div>
            <div>
            <h3 className="font-semibold text-base">
              Download Contribution Manifest
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Download the official template, fill in your agent details
              offline, then upload it here to auto-populate your contribution sections.
            </p>
            <Button
              className="mt-4"
              onClick={downloadDeployedAgentBetaManifest}
            >
              Download Template
            </Button>
          </div>
        </div>
          {/* Upload */}
          <div className="flex gap-4 pt-6 border-t">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold">
              2
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-base">
                Upload the filled manifest
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Upload your completed Contribution Manifest.
                AI will extract the information and pre-fill your
                contribution sections.
              </p>
              <div
                className={`mt-4 rounded-lg border-2 border-dashed p-8 text-center ${
                  manifestValidationPassed
                    ? "border-cyan-400"
                    : "border-cyan-400"
                }`}
              >
                <input
                  ref={manifestInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={handleManifestUpload}
               />
                  {!uploadedFileName ? (
                    <>
                      <FileText className="mx-auto mb-4 h-10 w-10 text-muted-foreground" />
                        <p className="font-medium">
                          Upload the Contribution Manifest here
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Supported file formats: JSON
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Max file size: 25MB
                        </p>
                        <Button
                              variant="outline"
                              className="mt-4"
                              onClick={() =>
                                manifestInputRef.current?.click()
                              }
                        >
                          Browse Files
                        </Button>
                    </>
                  ) : (
                  <div className="flex flex-col items-center gap-3">
            {manifestValidationPassed && (
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-cyan-100">
                ✓
              </div>
            )}
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">
                {uploadedFileName}
              </span>
              <Button
                variant="ghost"
                size="icon"
                onClick={clearManifestFile}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div> )}
      </div>
    </div>
</div>

          {/* Validation Errors */}
          {manifestErrors.length > 0 && (
            <div className="mt-4 rounded-lg border border-destructive bg-destructive/5">
              <div className="border-b border-destructive/20 p-4">
                <p className="font-semibold text-destructive">
                  Manifest validation failed
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  The uploaded manifest does not match the
                  Deployed Agent manifest template. Please
                  update only values and do not add, remove,
                  or rename keys.
                </p>
              </div>
              <div className="p-4">
                <ul className="list-disc pl-5 text-sm text-destructive space-y-1">
                  {manifestErrors.map((error) => (
                    <li key={error}>
                      {error}
                    </li>
                  ))}
                </ul>
              </div>

            </div>
          )}
          {manifestValidationPassed && (
            <div className="flex justify-end gap-3 pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  clearManifestFile();
                }}
              >
                Cancel
              </Button>
              <Button
                className="riai-button-color"
                onClick={() => {
                  onManifestLoaded?.(parsedManifestData);
                  onOpenChange(false);
                }}
              >
                Continue
              </Button>
            </div>
          )}
          {/* Warning */}

          <div className="rounded-xl border border-yellow-300 bg-yellow-50 px-5 py-4">
            <div className="flex items-start gap-3">
              {/* Icon Circle */}
              <div className="mt-1 h-6 w-6 rounded-full bg-yellow-200 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-amber-800">
                  Use the official Contribution Manifest template only.
                </p>
                <p className="mt-1 text-sm text-amber-700">
                  Upload only the Contribution Manifest downloaded from this platform.
                  Other file formats or custom templates may not be parsed correctly.
                </p>
              </div>
            </div>
        </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}