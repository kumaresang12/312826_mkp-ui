import React, { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import {
  ShieldCheck,
  Plus,
  Trash2,
  Edit2,
  Save,
  Building2,
  Users,
  AlertTriangle,
  Info,
  GripVertical,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

import {
  ADD_VALIDATION,
  SAVE_VALIDATION,
  UPDATE_VALIDATION,
} from "../../helpers/GraphQL/Mutations";
import {
  FETCH_VALIDATIONS_BY_DEPARTMENT,
  fetchDepartmentsQuery,
} from "../../helpers/GraphQL/Queries";

/** ---------------- Helpers ---------------- */
const normalizeArray = (val) => {
  if (Array.isArray(val)) return val;
  if (typeof val === "string" && val.trim()) return [val];
  return [];
};

// API -> UI
const mapApiSeverityToUi = (sev) => {
  const s = String(sev || "").toLowerCase();
  if (s === "high" || s === "critical" || s === "blocker") return "blocker";
  if (s === "medium" || s === "advisory") return "advisory";
  return "warning";
};

const _mapUiSeverityToApi = (uiSev) => {
  const s = String(uiSev || "").toLowerCase();
  if (s === "blocker" || s === "high") return "high";
  if (s === "advisory" || s === "medium") return "medium";
  return "low";
};

const mapValidationsToChecks = (apiList) => {
  if (!Array.isArray(apiList)) return [];
  return apiList.map((v) => ({
    id: String(v?.validationId ?? ""),
    departmentId: v?.departmentId ?? null,
    name: v?.validationName ?? "-",
    description: v?.description ?? "-",
    fixSuggestion: v?.fixSuggestion ?? "",
    docsUrl: v?.url ?? "",
    mandatory:
      String(v?.isMandatory).toLowerCase() === "true" ||
      v?.isMandatory === true,
    enabled:
      String(v?.isActive).toLowerCase() === "true" || v?.isActive === true,
    appliesTo: normalizeArray(v?.audience).map((a) => String(a).toLowerCase()),
    assetTypes: normalizeArray(v?.assetType).map((a) => String(a).toLowerCase()),
    contributionType: normalizeArray(v?.contributionType),
    validationType: v?.validationType ?? "security",
    severity: mapApiSeverityToUi(v?.severity),

    // IMPORTANT: dialog category select items are Title Case strings
    category: String(v?.category || "Security"),
    isCustom: false,
  }));
};

const titleCaseCategory = (val) => {
  const s = String(val || "").trim();
  if (!s) return "Security";
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
};

/** ---------------- Default UI data (until API loads) ---------------- */
const defaultChecks = [
  {
    id: "a2a",
    departmentId: null,
    name: "A2A Protocol",
    description: "Agent-to-Agent communication protocol compliance",
    fixSuggestion:
      "Implement the A2A protocol interface and ensure all inter-agent messages follow the standard schema.",
    docsUrl: "/docs/a2a-protocol",
    mandatory: true,
    enabled: true,
    appliesTo: ["internal", "consumer"],
    assetTypes: ["agent", "mcp", "skill"],
    contributionType: ["source_code"],
    validationType: "security",
    severity: "blocker",
    category: "Protocol",
    isCustom: false,
  },
];

const assetTypeLabels = {
  agent: "Agents",
  mcp: "MCP",
  skill: "Skills",
  product: "Products",
  method: "Methods",
};

/** ---------------- Component ---------------- */
export function ComplianceConfigSettings({ department, departmentId }) {
  const { t: tr } = useTranslation();
  const [checks, setChecks] = useState(defaultChecks);
  const [editingCheck, setEditingCheck] = useState(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const {
    data: validationsData,
    error: validationsError,
    loading: validationsLoading,
    networkStatus,
    refetch: refetchValidations,
  } = useQuery(FETCH_VALIDATIONS_BY_DEPARTMENT, {
    variables: { departmentId: Number(departmentId) },
    notifyOnNetworkStatusChange: true,
    skip: !departmentId,
  });

  //  Debugger log: shows what DB/API already accepts for audience
  useEffect(() => {
    const rows = validationsData?.fetchValidationsByDepartment?.data;
    if (!Array.isArray(rows)) return;    
  }, [validationsData]);

  useEffect(() => {
    if (!departmentId) return;

    if (validationsError) {
      setLoadError(validationsError?.message || "Failed to load validations");
      setChecks([]);
      return;
    }

    const payload = validationsData?.fetchValidationsByDepartment;
    if (!payload) return;

    if (payload?.statusCode != null && Number(payload.statusCode) !== 200) {
      setLoadError(payload?.statusMessage || "Failed to load validations");
      setChecks([]);
      return;
    }

    setChecks(mapValidationsToChecks(payload?.data));
    setLoadError(null);
  }, [validationsData, validationsError, departmentId]);

  const [saveValidation, { loading: saveLoading }] = useMutation(SAVE_VALIDATION);
  const [addValidation, { loading: addLoading }] = useMutation(ADD_VALIDATION);
  const [updateValidation, { loading: updateLoading }] =
    useMutation(UPDATE_VALIDATION);

  const isLoading = validationsLoading || networkStatus === 4;
  const isSaving = saveLoading || addLoading || updateLoading;

  const handleToggleCheck = (id, field) => {
    setChecks((prev) =>
      prev.map((check) =>
        check.id === id ? { ...check, [field]: !check[field] } : check
      )
    );
  };

  /**
   *  Audience Fix:
   * Choose an audience value that DB already accepts by reusing existing values from API/DB.
   */
  const pickAllowedAudienceValue = (appliesTo) => {
    const wantsConsumer = (appliesTo || []).includes("consumer");
    const wantsInternal = (appliesTo || []).includes("internal");

    const apiRows = validationsData?.fetchValidationsByDepartment?.data;
    if (!Array.isArray(apiRows) || apiRows.length === 0) {
      // fallback if nothing loaded yet (may still fail if DB expects different)
      return wantsConsumer ? "Consumer" : "Internal";
    }

    const rawAudienceValues = apiRows
      .map((r) => r?.audience)
      .filter((v) => v != null);

    const candidates = rawAudienceValues.map((raw) => {
      const list = Array.isArray(raw) ? raw : [raw];
      const normalized = list.map((x) => String(x).toLowerCase());
      return { raw, normalized };
    });

    if (wantsConsumer) {
      const hit = candidates.find((c) =>
        c.normalized.some((x) => x.includes("consumer"))
      );
      if (hit) return hit.raw;
    }

    if (wantsInternal) {
      const hit = candidates.find((c) =>
        c.normalized.some((x) => x.includes("internal"))
      );
      if (hit) return hit.raw;
    }

    return candidates[0]?.raw;
  };

  /**
   *  FIX: split ADD vs UPDATE inputs
   * - ADD requires departmentId
   * - UPDATE must NOT include departmentId
   */
  const buildValidationUpdateInput = (formData) => ({
    validationName: (formData.name || "").trim(),
    description: (formData.description || "").trim(),
    fixSuggestion: (formData.fixSuggestion || "").trim() || null,
    category: String(formData.category || "security").toLowerCase(),

    isActive: !!formData.enabled,
    isMandatory: !!formData.mandatory,

    url: (formData.docsUrl || "").trim() || null,

    //  use DB-accepted audience format
    audience: pickAllowedAudienceValue(formData.appliesTo),

    // backend expects STRING
    assetType: (() => {
      const t = (formData.assetTypes?.[0] || "agent").toLowerCase();
      if (t === "agent") return "Agents";
      if (t === "mcp") return "Mcp";
      if (t === "skill") return "Skill";
      if (t === "product") return "Product";
      if (t === "method") return "Method";
      return "Agents";
    })(),

    // backend expects STRING
    severity: (() => {
      const s = String(formData.severity || "warning").toLowerCase();
      if (s === "blocker") return "Blocker";
      if (s === "advisory") return "Advisory";
      return "Warning";
    })(),

    // backend expects STRING
    contributionType: String(formData.contributionType?.[0] || "source_code"),

    validationType: String(formData.validationType || "security").toLowerCase(),
  });

  const buildValidationCreateInput = (formData) => ({
    departmentId: Number(formData.departmentId),
    ...buildValidationUpdateInput(formData),
  });

  const handleSaveCheck = async (formData) => {
    try {
      setLoadError(null);

      const depId = Number(formData.departmentId);
      const checkName = String(formData.name || "").trim();

      if (!depId || !checkName) {
        setLoadError("Department and Check Name are required.");
        return;
      }

      const isExistingApiId =
        formData.id && /^\d+$/.test(String(formData.id).trim());

      if (isExistingApiId) {
        const input = buildValidationUpdateInput(formData);

        const res = await updateValidation({
          variables: {
            validationId: Number(formData.id),
            input,
          },
        });

        const payload = res?.data?.updateValidation;
        if (payload?.statusCode != null && Number(payload.statusCode) !== 200) {
          setLoadError(payload?.statusMessage || "Failed to update validation");
          return;
        }
      } else {
        const input = buildValidationCreateInput(formData);        
        const res = await addValidation({
          variables: { input },
        });

        const payload = res?.data?.addValidation;
        if (payload?.statusCode != null && Number(payload.statusCode) !== 200) {
          setLoadError(payload?.statusMessage || "Failed to add validation");
          return;
        }
      }

      setEditingCheck(null);
      setIsDialogOpen(false);
      await refetchValidations({ departmentId: Number(departmentId) });
    } catch (e) {
      setLoadError(e?.message || "Failed to save validation");
    }
  };

  const handleDeleteCheck = (id) => {
    setChecks((prev) => prev.filter((c) => c.id !== id));
  };

  // Bulk save toggles
  const handleSaveValidationSettings = async () => {
    try {
      setLoadError(null);

      const payloadChecks = checks
        .filter((c) => /^\d+$/.test(String(c.id)))
        .map((c) => ({
          validationId: Number(c.id),
          isActive: !!c.enabled,
          isMandatory: !!c.mandatory,
        }));

      const res = await saveValidation({
        variables: {
          input: {
            departmentId: Number(departmentId),
            checks: payloadChecks,
          },
        },
      });

      const payload = res?.data?.saveValidation;
      if (payload?.statusCode != null && Number(payload.statusCode) !== 200) {
        setLoadError(payload?.statusMessage || "Failed to save validation settings");
        return;
      }

      await refetchValidations({ departmentId: Number(departmentId) });
    } catch (e) {
      setLoadError(e?.message || "Failed to save validation settings");
    }
  };

  const internalChecks = useMemo(
    () => checks.filter((c) => c.appliesTo.includes("internal")),
    [checks]
  );
  const consumerChecks = useMemo(
    () => checks.filter((c) => c.appliesTo.includes("consumer")),
    [checks]
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5" />
                {department
                  ? `${department} — Validation Checks`
                  : "Validation Check Configuration"}
              </CardTitle>
              <CardDescription>
                {department
                  ? `Define validation checks applied to ${department} asset contributions`
                  : "Define and manage validation checks applied during asset contribution"}
              </CardDescription>

              {isLoading ? (
                <div className="mt-2 text-sm text-muted-foreground">
                  Loading validations...
                </div>
              ) : null}

              {!isLoading && loadError ? (
                <div className="mt-2 text-sm text-destructive">
                  {loadError}{" "}
                  <button
                    type="button"
                    className="underline"
                    onClick={() =>
                      refetchValidations({ departmentId: Number(departmentId) })
                    }
                  >
                    Try again
                  </button>
                </div>
              ) : null}
            </div>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  className="gap-2"
                  disabled={!departmentId || isLoading}
                  onClick={() =>
                    setEditingCheck({
                      id: "",
                      departmentId: Number(departmentId),
                      name: "",
                      description: "",
                      fixSuggestion: "",
                      docsUrl: "",
                      mandatory: false,
                      enabled: true,
                      appliesTo: ["internal"],
                      assetTypes: ["agent"],
                      contributionType: ["source_code"],
                      validationType: "security",
                      severity: "warning",
                      category: "Security",
                      isCustom: true,
                    })
                  }
                >
                  <Plus className="h-4 w-4" />
                  Add Check
                </Button>
              </DialogTrigger>

              {editingCheck && (
                <ComplianceCheckDialog
                  check={editingCheck}
                  onSave={handleSaveCheck}
                  onCancel={() => {
                    setEditingCheck(null);
                    setIsDialogOpen(false);
                  }}
                />
              )}
            </Dialog>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border bg-muted/30 p-4">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-primary" />
                <span className="font-medium">{tr("settings.validationConfig.summary.internalChecks", { defaultValue: "Internal Checks" })}</span>
              </div>
              <p className="mt-1 text-2xl font-bold">
                {internalChecks.filter((c) => c.enabled).length}
              </p>
              <p className="text-xs text-muted-foreground">
                {internalChecks.filter((c) => c.mandatory && c.enabled).length}{" "}
                {tr("common.mandatory", { defaultValue: "Mandatory" })}
              </p>
            </div>

            <div className="rounded-lg border bg-muted/30 p-4">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-amber-600" />
                <span className="font-medium">{tr("settings.validationConfig.summary.consumerChecks", { defaultValue: "Consumer Checks" })}</span>
              </div>
              <p className="mt-1 text-2xl font-bold">
                {consumerChecks.filter((c) => c.enabled).length}
              </p>
              <p className="text-xs text-muted-foreground">
                {consumerChecks.filter((c) => c.mandatory && c.enabled).length}{" "}
                {tr("common.mandatory", { defaultValue: "Mandatory" })}
              </p>
            </div>

            <div className="rounded-lg border bg-muted/30 p-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-destructive" />
                <span className="font-medium">{tr("settings.validationConfig.summary.blockers", { defaultValue: "Blockers" })}</span>
              </div>
              <p className="mt-1 text-2xl font-bold">
                {checks.filter((c) => c.severity === "blocker" && c.enabled).length}
              </p>
              <p className="text-xs text-muted-foreground">{tr("settings.validationConfig.summary.blockersHelp", { defaultValue: "Will prevent deployment" })}</p>
            </div>
          </div>

          <Separator />

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[40px]"></TableHead>
                  <TableHead>{tr("settings.validationConfig.table.checkName", { defaultValue: "Check Name" })}</TableHead>
                  <TableHead>{tr("settings.validationConfig.table.audience", { defaultValue: "Audience" })}</TableHead>
                  <TableHead>{tr("settings.validationConfig.table.assetTypes", { defaultValue: "Asset Types" })}</TableHead>
                  <TableHead>{tr("settings.validationConfig.table.severity", { defaultValue: "Severity" })}</TableHead>
                  <TableHead>{tr("common.mandatory", { defaultValue: "Mandatory" })}</TableHead>
                  <TableHead>{tr("common.enabled", { defaultValue: "Enabled" })}</TableHead>
                  <TableHead className="w-[100px]">{tr("common.actions", { defaultValue: "Actions" })}</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="py-6 text-sm text-muted-foreground"
                    >
                      {tr("common.loading", { defaultValue: "Loading..." })}
                    </TableCell>
                  </TableRow>
                ) : null}

                {!isLoading && !loadError
                  ? checks.map((check) => (
                      <TableRow key={check.id}>
                        <TableCell>
                          <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" />
                        </TableCell>

                        <TableCell>
                          <div>
                            <p className="font-medium">{check.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {check.description}
                            </p>
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="flex gap-1">
                            {check.appliesTo.includes("internal") && (
                              <Badge variant="secondary" className="text-xs">
                                {tr("settings.validationConfig.audience.internal", { defaultValue: "Internal" })}
                              </Badge>
                            )}
                            {check.appliesTo.includes("consumer") && (
                              <Badge
                                variant="secondary"
                                className="text-xs bg-amber-500/10 text-amber-700"
                              >
                                {tr("settings.validationConfig.audience.consumer", { defaultValue: "Consumer" })}
                              </Badge>
                            )}
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {(check.assetTypes || []).slice(0, 2).map((type) => (
                              <Badge key={type} variant="outline" className="text-xs">
                                {assetTypeLabels[type] || type}
                              </Badge>
                            ))}
                            {(check.assetTypes || []).length > 2 && (
                              <Badge variant="outline" className="text-xs">
                                +{check.assetTypes.length - 2}
                              </Badge>
                            )}
                          </div>
                        </TableCell>

                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-xs",
                              check.severity === "blocker" &&
                                "border-destructive text-destructive",
                              check.severity === "warning" &&
                                "border-amber-500 text-amber-600",
                              check.severity === "advisory" &&
                                "border-blue-500 text-blue-600"
                            )}
                          >
                            {check.severity}
                          </Badge>
                        </TableCell>

                        <TableCell>
                          <Switch
                            checked={check.mandatory}
                            onCheckedChange={() =>
                              handleToggleCheck(check.id, "mandatory")
                            }
                            disabled={!check.enabled}
                          />
                        </TableCell>

                        <TableCell>
                          <Switch
                            checked={check.enabled}
                            onCheckedChange={() =>
                              handleToggleCheck(check.id, "enabled")
                            }
                          />
                        </TableCell>

                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => {
                                setEditingCheck({
                                  ...check,
                                  departmentId:
                                    check.departmentId ?? Number(departmentId),
                                  category: titleCaseCategory(check.category),
                                  appliesTo: Array.isArray(check.appliesTo)
                                    ? check.appliesTo
                                    : [],
                                  assetTypes: Array.isArray(check.assetTypes)
                                    ? check.assetTypes
                                    : [],
                                  contributionType: Array.isArray(check.contributionType)
                                    ? check.contributionType
                                    : ["source_code"],
                                  validationType: check.validationType || "security",
                                  severity: check.severity || "warning",
                                });
                                setIsDialogOpen(true);
                              }}
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>

                            {check.isCustom && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive hover:text-destructive"
                                onClick={() => handleDeleteCheck(check.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  : null}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-start gap-2 rounded-lg bg-muted/50 p-3">
            <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-muted-foreground" />
            <div className="text-sm text-muted-foreground">
              <p>
                <strong>{tr("settings.validationConfig.severity.blocker", { defaultValue: "Blocker" })}</strong>{" "}
                {tr("settings.validationConfig.severityHelp.blocker", { defaultValue: "checks prevent deployment if failed." })}{" "}
                <strong>{tr("settings.validationConfig.severity.warning", { defaultValue: "Warning" })}</strong>{" "}
                {tr("settings.validationConfig.severityHelp.warning", { defaultValue: "checks show alerts but allow deployment." })}{" "}
                <strong>{tr("settings.validationConfig.severity.advisory", { defaultValue: "Advisory" })}</strong>{" "}
                {tr("settings.validationConfig.severityHelp.advisory", { defaultValue: "checks are recommendations only." })}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          className="gap-2"
          onClick={handleSaveValidationSettings}
          disabled={!departmentId || isLoading || isSaving}
        >
          <Save className="h-4 w-4" />
          {isSaving ? tr("common.saving", { defaultValue: "Saving..." }) : tr("settings.validationConfig.save", { defaultValue: "Save Validation Configuration" })}
        </Button>
      </div>
    </div>
  );
}

/** ---------------- Dialog ---------------- */
function ComplianceCheckDialog({ check, onSave, onCancel }) {
  const [formData, setFormData] = useState(check);
  const { t: tr } = useTranslation();

  useEffect(() => {
    setFormData(check);
  }, [check]);

  const {
    data: departmentsData,
    error: departmentsError,
    loading: departmentsLoading,
  } = useQuery(fetchDepartmentsQuery, { notifyOnNetworkStatusChange: true });

  const deptPayload = departmentsData?.fetchDepartments;
  const deptList = Array.isArray(deptPayload?.data)
    ? deptPayload.data
        .filter((d) => d?.isActive)
        .map((d) => ({ id: d.departmentId, name: d.departmentName }))
    : [];

  const handleAudienceToggle = (audience) => {
    const list = Array.isArray(formData.appliesTo) ? formData.appliesTo : [];
    const newAppliesTo = list.includes(audience)
      ? list.filter((a) => a !== audience)
      : [...list, audience];

    setFormData({
      ...formData,
      appliesTo: newAppliesTo.length > 0 ? newAppliesTo : [audience],
    });
  };

  const handleAssetTypeToggle = (type) => {
    const list = Array.isArray(formData.assetTypes) ? formData.assetTypes : [];
    const newTypes = list.includes(type)
      ? list.filter((t) => t !== type)
      : [...list, type];

    setFormData({
      ...formData,
      assetTypes: newTypes.length > 0 ? newTypes : [type],
    });
  };

  return (
    <DialogContent
      className="max-w-2xl"
      style={{ maxHeight: "70vh", overflowY: "auto", padding: "16px" }}
    >
      <DialogHeader>
        <DialogTitle>
          {check?.id ? tr("settings.validationConfig.dialog.editTitle", { defaultValue: "Edit Validation Check" }) : tr("settings.validationConfig.dialog.addTitle", { defaultValue: "Add Custom Validation Check" })}
        </DialogTitle>
        <DialogDescription>
          {tr("settings.validationConfig.dialog.subtitle", { defaultValue: "Configure the check details and define when it should be applied" })}
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-3 py-2">
        {/* Department dropdown */}
        <div className="space-y-2">
          <Label>{tr("common.department", { defaultValue: "Department" })} *</Label>

          {departmentsLoading ? (
            <p className="text-xs text-muted-foreground">{tr("settings.validation.loadingDepts", { defaultValue: "Loading departments..." })}</p>
          ) : null}

          {!departmentsLoading && departmentsError ? (
            <p className="text-xs text-destructive">
              {departmentsError?.message || tr("settings.validation.failedToLoadDepts", { defaultValue: "Failed to load departments" })}
            </p>
          ) : null}

          {!departmentsLoading && !departmentsError ? (
            <Select
              value={formData.departmentId ? String(formData.departmentId) : ""}
              onValueChange={(value) =>
                setFormData({ ...formData, departmentId: Number(value) })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select department" />
              </SelectTrigger>
              <SelectContent className="bg-card">
                {deptList.map((d) => (
                  <SelectItem key={d.id} value={String(d.id)}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
        </div>

        {/* name + category */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="name">Check Name *</Label>
            <Input
              id="name"
              value={formData.name || ""}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., SSL Enabled"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select
              value={formData.category || "Security"}
              onValueChange={(value) => setFormData({ ...formData, category: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent className="bg-card">
                <SelectItem value="Security">Security</SelectItem>
                <SelectItem value="Privacy">Privacy</SelectItem>
                <SelectItem value="Safety">Safety</SelectItem>
                <SelectItem value="Protocol">Protocol</SelectItem>
                <SelectItem value="Regulatory">Regulatory</SelectItem>
                <SelectItem value="Accessibility">Accessibility</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Description</Label>
          <Textarea
            value={formData.description || ""}
            onChange={(e) =>
              setFormData({ ...formData, description: e.target.value })
            }
            placeholder="What does this check validate?"
            rows={2}
          />
        </div>

        <div className="space-y-2">
          <Label>{tr("settings.validationConfig.dialog.fixSuggestion", { defaultValue: "Fix Suggestion" })}</Label>
          <Textarea
            value={formData.fixSuggestion || ""}
            onChange={(e) =>
              setFormData({ ...formData, fixSuggestion: e.target.value })
            }
            placeholder={tr("settings.validationConfig.dialog.fixSuggestionPlaceholder", { defaultValue: "How to resolve failures..." })}
            rows={2}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>{tr("settings.validationConfig.table.severity", { defaultValue: "Severity" })}</Label>
            <Select
              value={formData.severity || "warning"}
              onValueChange={(value) =>
                setFormData({ ...formData, severity: value })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-card">
                <SelectItem value="blocker">{tr("settings.validationConfig.severity.blocker", { defaultValue: "Blocker" })}</SelectItem>
                <SelectItem value="warning">{tr("settings.validationConfig.severity.warning", { defaultValue: "Warning" })}</SelectItem>
                <SelectItem value="advisory">{tr("settings.validationConfig.severity.advisory", { defaultValue: "Advisory" })}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>{tr("settings.validationConfig.dialog.docsUrl", { defaultValue: "Documentation URL" })}</Label>
            <Input
              value={formData.docsUrl || ""}
              onChange={(e) => setFormData({ ...formData, docsUrl: e.target.value })}
              placeholder="https://docs..."
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>{tr("settings.validationConfig.table.audience", { defaultValue: "Audience" })}</Label>
          <div className="flex gap-3">
            {["internal", "consumer"].map((aud) => (
              <label key={aud} className="flex items-center gap-2">
                <Checkbox
                  checked={(formData.appliesTo || []).includes(aud)}
                  onCheckedChange={() => handleAudienceToggle(aud)}
                />
                <span className="text-sm">
                  {aud === "internal"
                    ? tr("settings.validationConfig.audience.internal", { defaultValue: "Internal" })
                    : tr("settings.validationConfig.audience.consumer", { defaultValue: "Consumer" })}
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Label>Asset Types</Label>
          <div className="flex flex-wrap gap-3">
            {["agent", "mcp", "skill", "product", "method"].map((type) => (
              <label key={type} className="flex items-center gap-2">
                <Checkbox
                  checked={(formData.assetTypes || []).includes(type)}
                  onCheckedChange={() => handleAssetTypeToggle(type)}
                />
                <span className="text-sm">{assetTypeLabels[type]}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Switch
            checked={!!formData.mandatory}
            onCheckedChange={(checked) =>
              setFormData({ ...formData, mandatory: checked })
            }
          />
          <Label>Mandatory check</Label>
        </div>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>

        <Button
          onClick={() => onSave(formData)}
          disabled={!String(formData.name || "").trim() || !formData.departmentId}
        >
          {check?.id && /^\d+$/.test(String(check.id)) ? "Update Check" : "Add Check"}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}