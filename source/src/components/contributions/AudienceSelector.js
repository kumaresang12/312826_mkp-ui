import React from "react";
import { Building2, Users, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useTranslation } from "react-i18next";
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const AUDIENCE_INTERNAL = "Internal";
const AUDIENCE_CONSUMER_FACING = "Consumer-Facing";

export function AudienceSelector({
  audience = [],
  onAudienceChange,
  mandatoryCounts = {},
  /** When true, show only audience choice cards (no subtitle or compliance badge counts). */
  selectionOnly = false,
  /**
   * `consumerFacing` — Internal + Consumer-Facing (source-code flow).
   * `internalExternal` — same UI labels (Deployed + Packaged agent flows); API values remain internal/external.
   */
  audienceVariant = "consumerFacing",
}) {
  const { t: tr } = useTranslation();
  const selected = Array.isArray(audience) ? audience : [];
  const secondKey = "Consumer-Facing";
  const secondTitleKey = "ppl.registerActivate.audienceSelector.consumer.title";
  const secondTitleDefault = "Consumer-Facing";
  const secondDescKey =
    audienceVariant === "internalExternal"
      ? "ppl.registerActivate.audienceSelector.external.description"
      : "ppl.registerActivate.audienceSelector.consumer.description";
  const secondDescDefault =
    audienceVariant === "internalExternal"
      ? "For external users, partners, and public-facing experiences"
      : "For retail customers, public users, and external audiences";
  const secondChecksKey =
    audienceVariant === "internalExternal"
      ? "ppl.registerActivate.audienceSelector.external.enhancedChecks"
      : "ppl.registerActivate.audienceSelector.consumer.enhancedChecks";
  const secondChecksDefault = "Enhanced checks";
  const isInternalSelected = selected.includes(AUDIENCE_INTERNAL);
  const isConsumerSelected = selected.includes(AUDIENCE_CONSUMER_FACING);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Users className="h-5 w-5 text-primary" />
        <Label className="text-base font-semibold">
          {tr("ppl.registerActivate.audienceSelector.title", { defaultValue: "Target Audience *" })}
        </Label>
      </div>
      {!selectionOnly && (
        <p className="text-sm text-muted-foreground">
          {tr(
            audienceVariant === "internalExternal"
              ? "ppl.registerActivate.audienceSelector.subtitleInternalExternal"
              : "ppl.registerActivate.audienceSelector.subtitle",
            {
              defaultValue:
                audienceVariant === "internalExternal"
                  ? "Select who will use this asset. Consumer-facing audiences may require additional compliance checks."
                  : "Select who will use this asset. Consumer-facing assets require additional compliance checks.",
            }
          )}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <label htmlFor="audience-internal" className={cn("cursor-pointer rounded-lg border-2 p-4 transition-all hover:border-primary/50", isInternalSelected ? "border-primary bg-primary/5" : "border-border bg-card")}>
          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              id="audience-internal"
              checked={isInternalSelected}
              onChange={(event) => {
                const checked = event.target.checked;
                const next = checked
                  ? [...selected, AUDIENCE_INTERNAL]
                  : selected.filter((item) => item !== AUDIENCE_INTERNAL);
                onAudienceChange(next);
              }}
              aria-label={tr("ppl.registerActivate.audienceSelector.internal.title", {
                defaultValue: "Internal Business User",
              })}
              className="mt-1"
            />
            <div className={cn("flex h-10 w-10 items-center justify-center rounded-lg", isInternalSelected ? "bg-primary/10" : "bg-muted")}>
              <Building2 className={cn("h-5 w-5", isInternalSelected ? "text-primary" : "text-muted-foreground")} />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h4 className="font-semibold text-foreground">
                  {tr("ppl.registerActivate.audienceSelector.internal.title", { defaultValue: "Internal" })}
                </h4>
                {isInternalSelected && <CheckCircle2 className="h-4 w-4 text-primary" />}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {tr("ppl.registerActivate.audienceSelector.internal.description", {
                  defaultValue: "For employees, internal teams, and enterprise workflows",
                })}
              </p>
              {!selectionOnly && (
                <div className="mt-3 flex flex-wrap gap-1">
                  <Badge variant="secondary" className="text-xs">
                    {tr("ppl.registerActivate.audienceSelector.internal.standardChecks", { defaultValue: "Standard checks" })}
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    {tr("ppl.registerActivate.audienceSelector.mandatoryCount", {
                      defaultValue: "{{count}} mandatory",
                      count: mandatoryCounts[AUDIENCE_INTERNAL] || 0,
                    })}
                  </Badge>
                </div>
              )}
            </div>
          </div>
        </label>
        <label
          htmlFor="audience-second"
          className={cn(
            "cursor-pointer rounded-lg border-2 p-4 transition-all hover:border-primary/50",
            selected.includes(secondKey) ? "border-primary bg-primary/5" : "border-border bg-card"
          )}
        >
          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              id="audience-second"
              checked={selected.includes(secondKey)}
              onChange={(event) => {
                const checked = event.target.checked;
                const next = checked ? [...selected, secondKey] : selected.filter((item) => item !== secondKey);
                onAudienceChange(next);
              }}
              aria-label={tr("ppl.registerActivate.audienceSelector.consumer.title", {
                defaultValue: "Consumer-Facing",
              })}
              className="mt-1"
            />
            <div
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-lg",
                selected.includes(secondKey) ? "bg-amber-500/10" : "bg-muted"
              )}
            >
              <Users className={cn("h-5 w-5", selected.includes(secondKey) ? "text-amber-600" : "text-muted-foreground")} />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h4 className="font-semibold text-foreground">
                  {tr(secondTitleKey, { defaultValue: secondTitleDefault })}
                </h4>
                {selected.includes(secondKey) && <CheckCircle2 className="h-4 w-4 text-primary" />}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {tr(secondDescKey, { defaultValue: secondDescDefault })}
              </p>
              {!selectionOnly && (
                <div className="mt-3 flex flex-wrap gap-1">
                  <Badge variant="secondary" className="gap-1 text-xs">
                    <ShieldCheck className="h-3 w-3" />
                    {tr(secondChecksKey, { defaultValue: secondChecksDefault })}
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    {tr("ppl.registerActivate.audienceSelector.mandatoryCount", {
                      defaultValue: "{{count}} mandatory",
                      count: mandatoryCounts[secondKey] || 0,
                    })}
                  </Badge>
                </div>
              )}
            </div>
          </div>
        </label>
      </div>
    </div>
  );
}
