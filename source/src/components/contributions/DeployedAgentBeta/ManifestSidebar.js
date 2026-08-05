import {
  FileText,
  Trash2,
  Check,
  CloudUpload,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { downloadDeployedAgentBetaManifest } from "./manifestHelper";
import { validateDeployedAgentBetaManifest } from "./manifestValidationHelper";
import { parseBetaManifestFileContent } from "./manifestParser";

export default function ManifestSidebar({
  open,
  onOpenChange,
  onManifestLoaded,
  onBack,
}) {
  const manifestInputRef = useRef(null);
  const [manifestErrors, setManifestErrors] = useState([]);
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [manifestValidationPassed, setManifestValidationPassed] = useState(false);
  const [parsedManifestData, setParsedManifestData] = useState(null);
  const [validationResult, setValidationResult] = useState(null);
  const [showDownloadDialog, setShowDownloadDialog] = useState(false);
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
      const parsedManifest = parseBetaManifestFileContent(fileText);
      const result = validateDeployedAgentBetaManifest(parsedManifest);
      setValidationResult(result);
      const errors = [];
      if (
        result.extraKeys.length > 0 ||
        result.missingKeys.length > 0 ||
        result.typeErrors.length > 0
      ) {
        errors.push("validation-failed");
      }
      setManifestErrors(errors);
      setManifestValidationPassed(errors.length === 0);
      if (errors.length === 0) {
        setParsedManifestData(parsedManifest);
      } else {
        setParsedManifestData(null);
      }
    } catch (error) {
      console.error(error);
      setManifestErrors([
        error?.message || "Invalid JSON format",
      ]);
      setManifestValidationPassed(false);
      setParsedManifestData(null);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange} modal={true} >      
      <SheetContent side="right" className="flex h-full w-[650px] flex-col bg-white p-0 sm:max-w-none"
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <div className="flex items-center justify-between border-b px-6 py-5">
          <h2 className="text-xl font-semibold text-[#2F2F2F]">
            Import from Contribution Manifest
          </h2>
        </div>
        <div className="flex-1 overflow-y-auto bg-white px-6">
          {/* Download */}
          <div className="flex gap-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EEF2F6] text-sm font-semibold text-[#5E6977]">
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
              className="mt-4 bg-[#2F8C83] hover:bg-[#2F8C83]"
              onClick={() => setShowDownloadDialog(true)}
            >
              Download Template
            </Button>
          </div>
        </div>
          {/* Upload */}
          <div className="flex gap-4 pt-6 border-t">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EEF2F6] text-sm font-semibold text-[#5E6977]">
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
                onClick={() => manifestInputRef.current?.click()}
                className="mt-6 flex h-[170px] cursor-pointer flex-col items-center justify-center rounded-xl border border-[#D9DDE3] bg-white text-center"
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
                      <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-md border border-[#D9DDE3]">
                        <CloudUpload
                          className="h-5 w-5 text-[#5E6977]"
                          strokeWidth={1.8}
                        />
                      </div>
                      <p className="text-sm">
                        <span className="font-medium text-[#2F8C83]">
                          Click to upload
                        </span>
                        <span className="text-[#70757F]">
                          {" "}or drag and drop
                        </span>
                      </p>
                      <p className="mt-1 text-xs text-[#9099A6]">
                        .json file (max. 800x400px)
                      </p>
                    </>
                  ) : (
                  <>
                    <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-md border border-[#D9DDE3]">
                      <CloudUpload
                        className="h-5 w-5 text-[#5E6977]"
                        strokeWidth={1.8}
                      />
                    </div>
                    <p className="text-sm">
                      <span className="font-medium text-[#2F8C83]">
                        Click to upload
                      </span>
                      <span className="text-[#70757F]">
                        {" "}or drag and drop
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-[#9099A6]">
                      .json file (max. 800x400px)
                    </p>
                  </>
                )}
              </div>
              {uploadedFileName && (
                <div className="mt-4 rounded-lg border border-[#E5E7EB] bg-white px-4 py-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded bg-[#6B7280]">
                        <FileText className="h-4 w-4 text-white" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-[#374151]">
                          {uploadedFileName}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-[#6B7280]">
                          <span>100%</span>
                          {manifestValidationPassed && (
                            <span className="flex items-center gap-1 text-[#16A34A]">
                              <Check className="h-3 w-3" />
                              Success
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="icon"
                      className="
                        border-[#D9DDE3]
                        bg-white
                        text-[#9CA3AF]
                        hover:bg-[#2F8C83]
                        hover:text-white
                        hover:border-[#2F8C83]
                      "
                      onClick={(e) => {
                        e.stopPropagation();
                        clearManifestFile();
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
          </div>
        </div>
          {/* Validation Errors */}
          {manifestErrors.length > 0 && validationResult && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50">
              {/* Header */}
              <div className="border-b border-red-200 p-4">
                <p className="font-semibold text-red-600">
                  Manifest validation failed
                </p>
                <p className="mt-1 text-sm text-gray-600">
                  The uploaded manifest does not match the Deployed Agent
                  manifest template. Please update only values and do not add,
                  remove, or rename keys.
                </p>
              </div>
              {/* Unsupported Fields */}
              {validationResult.extraKeys?.length > 0 && (
                <div className="border-b border-red-200 p-4">
                  <p className="font-semibold text-red-600">
                    Unsupported fields found
                  </p>
                  <p className="mt-1 text-sm text-gray-600">
                    The uploaded manifest contains fields that are not part of the
                    Deployed Agent manifest format.
                  </p>
                  <ul className="mt-3 ml-5 list-disc text-red-600 text-sm space-y-1">
                    {validationResult.extraKeys.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
              {/* Missing Fields */}
              {validationResult.missingKeys?.length > 0 && (
                <div className="border-b border-red-200 p-4">
                  <p className="font-semibold text-red-600">
                    Required fields missing
                  </p>
                  <p className="mt-1 text-sm text-gray-600">
                    The uploaded manifest is missing required fields needed for
                    the Deployed Agent manifest format.
                  </p>
                  <ul className="mt-3 ml-5 list-disc text-red-600 text-sm space-y-1">
                    {validationResult.missingKeys.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
              {/* Type Errors */}
              {validationResult.typeErrors?.length > 0 && (
                <div className="p-4">
                  <p className="font-semibold text-red-600">
                    Invalid field format
                  </p>
                  <p className="mt-1 text-sm text-gray-600">
                    Some fields have invalid value types or structure.
                  </p>
                  <ul className="mt-3 ml-5 list-disc text-red-600 text-sm space-y-1">
                    {validationResult.typeErrors.map((item) => (
                      <li key={item.path}>
                        {item.path}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="sticky bottom-0 z-10 border-t bg-white px-6 py-4">
        <div className="flex justify-end gap-3">
          <Button
            variant="outline"
            className="
              border-[#8CC8C2]
              bg-white
              text-[#374151]
              hover:bg-[#2F8C83]
              hover:text-white
              hover:border-[#2F8C83]
            "
            onClick={() => {
              onOpenChange(false);
              onBack?.();
            }}
          >
            Cancel
          </Button>
          {manifestValidationPassed && (
            <Button
              variant="outline"
              className="
                border-[#8CC8C2]
                bg-white
                text-[#374151]
                hover:bg-[#2F8C83]
                hover:text-white
                hover:border-[#2F8C83]
              "
              onClick={() => {
                onManifestLoaded?.(parsedManifestData);
                onOpenChange(false);
              }}
            >
              Fill Details
            </Button>
          )}
        </div>
      </div>
        {/*<div className="sticky bottom-0 mt-8 border-t bg-white px-6 py-4">
          <div className="flex justify-end gap-3">
            
          <Button
            variant="outline"
            className="
              border-[#8CC8C2]
              bg-white
              text-[#374151]
              hover:bg-[#2F8C83]
              hover:text-white
              hover:border-[#2F8C83]
            "
            onClick={() => {
              onOpenChange(false);
              onBack?.();
            }}
          >
            Cancel
          </Button>
          {manifestValidationPassed && (
            <Button
              variant="outline"
              className="
                border-[#8CC8C2]
                bg-white
                text-[#374151]
                hover:bg-[#2F8C83]
                hover:text-white
                hover:border-[#2F8C83]
              "
              onClick={() => {
                onManifestLoaded?.(parsedManifestData);
                onOpenChange(false);
              }}
            >
              Fill Details
            </Button>
          )}
        </div>
      </div>*/}
      <Dialog
        open={showDownloadDialog}
        onOpenChange={
          setShowDownloadDialog
        }
      >
        <DialogContent
        className="max-w-xl rounded-3xl"
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
          <DialogHeader>
            <DialogTitle className="text-3xl font-semibold">
              Manifest Validation Requirement
            </DialogTitle>
            <DialogDescription className="pt-4 text-lg text-slate-500">
              Maintain the existing manifest structure.
              Only edit the provided values; do not alter keys.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-8 flex justify-end gap-3">
            <Button
              variant="outline"
              className="
                border-[#8CC8C2]
                bg-white
                text-[#374151]
                hover:bg-[#2F8C83]
                hover:text-white
                hover:border-[#2F8C83]
              "
              onClick={() => {
                setShowDownloadDialog(false);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="outline"
              className="
                border-[#8CC8C2]
                bg-white
                text-[#374151]
                hover:bg-[#2F8C83]
                hover:text-white
                hover:border-[#2F8C83]
              "
              onClick={async () => {
                await downloadDeployedAgentBetaManifest();
                setShowDownloadDialog(false);
              }}
            >
              Download
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SheetContent>
    </Sheet>
  );
}