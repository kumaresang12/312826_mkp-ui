import React, { useState } from "react";
import { ChevronDown, Trash2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

// ─── Small reusable helpers ─────────────────────────────────────────────────────

const arrayToCommaString = (value) => (Array.isArray(value) ? value.join(", ") : "");
const commaStringToArray = (value) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

function CollapsibleSection({ title, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-lg border border-border p-4">
      <button
        type="button"
        className="flex w-full items-center justify-between"
        onClick={() => setOpen((o) => !o)}
      >
        <h4 className="text-sm font-semibold text-foreground">{title}</h4>
        <ChevronDown
          className={`h-4 w-4 transition-transform duration-200${open ? "" : " -rotate-90"}`}
        />
      </button>
      {open && <div className="mt-4 space-y-4">{children}</div>}
    </div>
  );
}

function MultiValueInput({ values = [], onChange, placeholder = "Type and press Enter" }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");

  const handleAdd = () => {
    const trimmed = input.trim();
    if (!trimmed) {
      setOpen(false);
      return;
    }
    onChange([...values, trimmed]);
    setInput("");
    setOpen(false);
  };

  const handleRemove = (item) => {
    onChange(values.filter((v) => v !== item));
  };

  return (
    <div className="flex flex-wrap gap-2">
      {values.map((v) => (
        <Badge key={v} variant="secondary" className="gap-1">
          {v}
          <button
            type="button"
            className="ml-1 hover:text-destructive"
            onClick={() => handleRemove(v)}
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </Badge>
      ))}
      {!open ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 gap-1 text-xs"
          onClick={() => setOpen(true)}
        >
          Add +
        </Button>
      ) : (
        <Input
          autoFocus
          placeholder={placeholder}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onBlur={() => {
            if (!input.trim()) setOpen(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAdd();
            }
            if (e.key === "Escape") {
              setInput("");
              setOpen(false);
            }
          }}
          className="h-8 w-48"
        />
      )}
    </div>
  );
}

// ─── Main section component ────────────────────────────────────────────────────

/**
 * Catalog Policy section for the Deployed Agent contribution flow.
 *
 * Props:
 *  - catalogPolicy: object  (current state)
 *  - setCatalogPolicy: (updater) => void
 *  - tr: translation function
 */
export function DeployedAgentCatalogPolicySection({ catalogPolicy, setCatalogPolicy, tr }) {
  const set = (key) => (value) =>
    setCatalogPolicy((prev) => ({ ...prev, [key]: value }));

  const setFromEvent = (key) => (e) =>
    setCatalogPolicy((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <div className="space-y-6">
      {/* ── Media ───────────────────────────────────────────────────────────── */}
      <CollapsibleSection
        title={tr("ppl.registerActivate.catalogPolicy.deployed.media.title", { defaultValue: "Media" })}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="media-cover-images">
              {tr("ppl.registerActivate.catalogPolicy.deployed.media.coverImages", {
                defaultValue: "Cover Images",
              })}
            </Label>
            <Input
              id="media-cover-images"
              placeholder=""
              value={catalogPolicy.mediaCoverImages}
              onChange={setFromEvent("mediaCoverImages")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="media-demo-video">
              {tr("ppl.registerActivate.catalogPolicy.deployed.media.demoVideo", {
                defaultValue: "Demo Video",
              })}
            </Label>
            <Input
              id="media-demo-video"
              placeholder=""
              value={catalogPolicy.mediaDemoVideo}
              onChange={setFromEvent("mediaDemoVideo")}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="gallery-images">
            {tr("ppl.registerActivate.catalogPolicy.deployed.media.galleryImages", {
              defaultValue: "Gallery Images",
            })}
          </Label>
          <Input
            id="gallery-images"
            placeholder="e.g. https://img1.com, https://img2.com"
            value={arrayToCommaString(catalogPolicy.mediaGalleryImages)}
            onChange={(e) => set("mediaGalleryImages")(commaStringToArray(e.target.value))}
          />
        </div>
      </CollapsibleSection>

      {/* ── Documentation ───────────────────────────────────────────────────── */}
      <CollapsibleSection
        title={tr("ppl.registerActivate.catalogPolicy.deployed.documentation.title", {
          defaultValue: "Documentation",
        })}
      >

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="doc-wiki">
              {tr("ppl.registerActivate.catalogPolicy.deployed.documentation.wiki", {
                defaultValue: "Wiki",
              })}
            </Label>
            <Input
              id="doc-wiki"
              placeholder=""
              value={catalogPolicy.documentationWiki}
              onChange={setFromEvent("documentationWiki")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="doc-user-guide">
              {tr("ppl.registerActivate.catalogPolicy.deployed.documentation.userGuide", {
                defaultValue: "User Guide",
              })}
            </Label>
            <Input
              id="doc-user-guide"
              placeholder=""
              value={catalogPolicy.documentationUserGuide}
              onChange={setFromEvent("documentationUserGuide")}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="doc-api">
            {tr("ppl.registerActivate.catalogPolicy.deployed.documentation.apiDocumentation", {
              defaultValue: "API Documentation",
            })}
          </Label>
          <Input
            id="doc-api"
            placeholder=""
            value={catalogPolicy.documentationApiDocumentation}
            onChange={setFromEvent("documentationApiDocumentation")}
          />
        </div>
      </CollapsibleSection>

      {/* ── Metrics And Analytics ────────────────────────────────────────────── */}
      <CollapsibleSection
        title={tr("ppl.registerActivate.catalogPolicy.deployed.metrics.title", {
          defaultValue: "Metrics And Analytics",
        })}
      >

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="metrics-roi">
              {tr("ppl.registerActivate.catalogPolicy.deployed.metrics.roiMetrics", {
                defaultValue: "ROI Metrics",
              })}
            </Label>
            <Input
              id="metrics-roi"
              placeholder=""
              value={catalogPolicy.metricsRoiMetrics}
              onChange={setFromEvent("metricsRoiMetrics")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="metrics-usage">
              {tr("ppl.registerActivate.catalogPolicy.deployed.metrics.usageMetrics", {
                defaultValue: "Usage Metrics",
              })}
            </Label>
            <Input
              id="metrics-usage"
              placeholder=""
              value={catalogPolicy.metricsUsageMetrics}
              onChange={setFromEvent("metricsUsageMetrics")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="metrics-sla">
              {tr("ppl.registerActivate.catalogPolicy.deployed.metrics.slaDefinitions", {
                defaultValue: "SLA Definitions",
              })}
            </Label>
            <Input
              id="metrics-sla"
              placeholder=""
              value={catalogPolicy.metricsSlaDefinitions}
              onChange={setFromEvent("metricsSlaDefinitions")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="metrics-cost-model">
              {tr("ppl.registerActivate.catalogPolicy.deployed.metrics.costModel", {
                defaultValue: "Cost Model",
              })}
            </Label>
            <Input
              id="metrics-cost-model"
              placeholder=""
              value={catalogPolicy.metricsCostModel}
              onChange={setFromEvent("metricsCostModel")}
            />
          </div>
        </div>
      </CollapsibleSection>

      {/* ── Meta Data ─────────────────────────────────────────────────────── */}
      <CollapsibleSection
        title={tr("ppl.registerActivate.catalogPolicy.deployed.metadata.title", {
          defaultValue: "Meta Data",
        })}
      >

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="meta-owner-contact">
              {tr("ppl.registerActivate.catalogPolicy.deployed.metadata.ownerContact", {
                defaultValue: "Owner Contact",
              })}
            </Label>
            <Input
              id="meta-owner-contact"
              placeholder=""
              value={catalogPolicy.metaOwnerContact}
              onChange={setFromEvent("metaOwnerContact")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="meta-support-channel">
              {tr("ppl.registerActivate.catalogPolicy.deployed.metadata.supportChannel", {
                defaultValue: "Support Channel",
              })}
            </Label>
            <Input
              id="meta-support-channel"
              placeholder=""
              value={catalogPolicy.metaSupportChannel}
              onChange={setFromEvent("metaSupportChannel")}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>
            {tr("ppl.registerActivate.catalogPolicy.deployed.metadata.tagsAndKeywords", {
              defaultValue: "Tags And Keywords",
            })}
          </Label>
          <MultiValueInput
            values={catalogPolicy.metaTagsAndKeywords}
            onChange={set("metaTagsAndKeywords")}
            placeholder={tr("ppl.registerActivate.catalogPolicy.deployed.metadata.addTag", {
              defaultValue: "Add tag or keyword",
            })}
          />
        </div>
      </CollapsibleSection>
    </div>
  );
}
