import React, { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { useSelector } from "react-redux";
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
  X,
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
import i18n from "@/i18n";

import {
  ADD_VALIDATION,
  SAVE_VALIDATION,
  UPDATE_VALIDATION,
} from "../../helpers/GraphQL/Mutations";
import {
  FETCH_VALIDATIONS_BY_DEPARTMENT,
  fetchAgentQuery,
} from "../../helpers/GraphQL/Queries";

/** ---------------- Helpers ---------------- */
const normalizeArray = (val) => {
  if (Array.isArray(val)) return val;
  if (typeof val === "string" && val.trim()) return [val];
  return [];
};

function getGqlErrorMessage(err) {
  if (!err) {
    return i18n.t("common.unknownError", { defaultValue: "Unknown error" });
  }

  const gql = err?.graphQLErrors
    ?.map((e) => e?.message)
    .filter(Boolean)
    .join(" | ");
  if (gql) return gql;

  const net = err?.networkError?.message;
  if (net) return net;

  if (err?.message) return err.message;

  try {
    return JSON.stringify(err);
  } catch {
    return i18n.t("common.unknownError", { defaultValue: "Unknown error" });
  }
}

const mapApiSeverityToUi = (sev) => {
  const s = String(sev || "").toLowerCase();
  if (s === "high" || s === "critical" || s === "blocker") return "blocker";
  if (s === "medium" || s === "advisory") return "advisory";
  return "warning";
};

const mapApiAudienceToUi = (audience) => {
  const arr = normalizeArray(audience).map((a) => String(a).toLowerCase());

  const out = [];
  if (
    arr.some(
      (a) =>
        a === "internal" ||
        a === "inside" ||
        a === "employee" ||
        a === "enterprise"
    )
  ) {
    out.push("internal");
  }

  if (
    arr.some(
      (a) =>
        a === "consumer-facing" ||
        a === "consumer" ||
        a === "external" ||
        a === "public"
    )
  ) {
    out.push("consumer");
  }

  return out.length ? out : ["internal"];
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
    appliesTo: mapApiAudienceToUi(v?.audience),
    assetTypes: normalizeArray(v?.assetType).map((a) => String(a).toLowerCase()),
    contributionType: normalizeArray(v?.contributionType),
    validationType: String(v?.validationType ?? "security").toLowerCase(),
    severity: mapApiSeverityToUi(v?.severity),
    category: String(v?.category || "Security"),
    isCustom: false,
    selectedAssetId: "",
  }));
};

const mapAudienceToApi = (appliesTo = []) => {
  const list = Array.isArray(appliesTo) ? appliesTo : [];
  const result = [];

  if (list.includes("internal")) result.push("Internal");
  if (list.includes("consumer")) result.push("Consumer-Facing");
  if (result.length === 0) result.push("Internal");

  return result;
};

const mapAssetTypeToApi = (assetTypes = []) => {
  const list = Array.isArray(assetTypes) ? assetTypes : [];
  const result = [];

  list.forEach((t) => {
    const value = String(t).toLowerCase();
    if (value === "agent") result.push("Agent");
    else if (value === "mcp") result.push("Mcp");
    else if (value === "skill") result.push("Skill");
    else if (value === "product") result.push("Product");
    else if (value === "method") result.push("Method");
  });

  return result.length ? result : ["Agent"];
};

const mapSeverityToApi = (severity) => {
  const s = String(severity || "warning").toLowerCase();
  if (s === "blocker") return "Blocker";
  if (s === "advisory") return "Advisory";
  return "Warning";
};

const mapFetchedAssetAudienceToUi = (asset) => {
  const audienceArr = normalizeArray(asset?.audience).map((a) =>
    String(a).toLowerCase()
  );

  const isExternal =
    audienceArr.includes("external") ||
    audienceArr.includes("consumer") ||
    audienceArr.includes("consumer-facing") ||
    audienceArr.includes("public") ||
    asset?.isExternal === true;

  return isExternal ? ["consumer"] : ["internal"];
};

const parseAssetsFromResponse = (raw) => {
  if (Array.isArray(raw)) return raw;

  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
      if (Array.isArray(parsed?.data)) return parsed.data;
      return [];
    } catch {
      return [];
    }
  }

  if (Array.isArray(raw?.data)) return raw.data;
  return [];
};

/** ---------------- Default UI data ---------------- */
const getDefaultChecks = (tr) => [
  {
    id: "a2a",
    departmentId: null,
    name: tr("settings.validationConfig.defaults.a2a.name", { defaultValue: "A2A Protocol" }),
    description: tr("settings.validationConfig.defaults.a2a.description", {
      defaultValue: "Agent-to-Agent communication protocol compliance",
    }),
    fixSuggestion: tr("settings.validationConfig.defaults.a2a.fixSuggestion", {
      defaultValue:
        "Implement the A2A protocol interface and ensure all inter-agent messages follow the standard schema.",
    }),
    docsUrl: "/docs/a2a-protocol",
    mandatory: true,
    enabled: true,
    appliesTo: ["internal"],
    assetTypes: ["agent"],
    contributionType: ["source_code"],
    validationType: "security",
    severity: "blocker",
    category: "Protocol",
    isCustom: false,
    selectedAssetId: "",
  },
];

const assetTypeLabels = {
  agent: "Agent",
  mcp: "MCP",
  skill: "Skills",
  product: "Products",
  method: "Methods",
};

/** ---------------- Component ---------------- */
export function ComplianceConfigSettings({ department, departmentId }) {
  const { t: tr } = useTranslation();
  const [checks, setChecks] = useState(() => getDefaultChecks(tr));
  const [editingCheck, setEditingCheck] = useState(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [pendingRefresh, setPendingRefresh] = useState(false);
  const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);

  const {
    data: validationsData,
    error: validationsError,
    loading: validationsLoading,
    networkStatus,
    refetch: refetchValidations,
  } = useQuery(FETCH_VALIDATIONS_BY_DEPARTMENT, {
    variables: { departmentId: Number(departmentId), lang: selectedLanguage },
    notifyOnNetworkStatusChange: true,
    skip: !departmentId,
  });

  useEffect(() => {
    if (!departmentId) return;

    if (validationsError) {
      setLoadError(
        validationsError?.message ||
          tr("settings.validationConfig.errors.failedToLoadValidations", {
            defaultValue: "Failed to load validations",
          })
      );
      setChecks([]);
      return;
    }

    const payload = validationsData?.fetchValidationsByDepartment;
    if (!payload) return;

    if (payload?.statusCode != null && Number(payload.statusCode) !== 200) {
      setLoadError(
        payload?.statusMessage ||
          tr("settings.validationConfig.errors.failedToLoadValidations", {
            defaultValue: "Failed to load validations",
          })
      );
      setChecks([]);
      return;
    }

    setChecks(mapValidationsToChecks(payload?.data));
    setLoadError(null);
  }, [validationsData, validationsError, departmentId, tr]);

  const [saveValidation, { loading: saveLoading }] = useMutation(SAVE_VALIDATION);
  const [addValidation, { loading: addLoading }] = useMutation(ADD_VALIDATION);
  const [updateValidation, { loading: updateLoading }] =
    useMutation(UPDATE_VALIDATION);

  const isLoading = validationsLoading || networkStatus === 4;
  const isSaving = saveLoading || addLoading || updateLoading;

  const clearMainMessage = () => {
    setLoadError(null);
    setSuccessMessage("");
    setPendingRefresh(false);
  };

  const handleCloseSuccessMessage = async () => {
    const shouldRefresh = pendingRefresh;
    clearMainMessage();

    if (shouldRefresh) {
      await refetchValidations({
        departmentId: Number(departmentId),
        lang: selectedLanguage,
      });
    }
  };

  const handleToggleCheck = (id, field) => {
    setChecks((prev) =>
      prev.map((check) =>
        check.id === id ? { ...check, [field]: !check[field] } : check
      )
    );
    setLoadError(null);
    setSuccessMessage("");
    setPendingRefresh(false);
  };

  const buildValidationUpdateInput = (formData) => ({
    validationName: (formData.name || "").trim(),
    description: (formData.description || "").trim(),
    fixSuggestion: (formData.fixSuggestion || "").trim() || null,
    category: String(formData.category || "security").toLowerCase(),
    isActive: !!formData.enabled,
    isMandatory: !!formData.mandatory,
    url: (formData.docsUrl || "").trim() || null,
    audience: mapAudienceToApi(formData.appliesTo),
    assetType: mapAssetTypeToApi(formData.assetTypes),
    severity: mapSeverityToApi(formData.severity),
    contributionType:
      Array.isArray(formData.contributionType) && formData.contributionType.length
        ? formData.contributionType
        : ["source_code"],
    validationType: String(formData.validationType || "security"),
  });

  const buildValidationCreateInput = (formData) => ({
    departmentId: Number(formData.departmentId),
    ...buildValidationUpdateInput(formData),
  });

  const handleSaveCheck = async (formData) => {
    try {
      setLoadError(null);
      setSuccessMessage("");
      setPendingRefresh(false);

      const depId = Number(formData.departmentId);
      const checkName = String(formData.name || "").trim();
      const hasValidAssetType =
        Array.isArray(formData.assetTypes) &&
        (formData.assetTypes.includes("agent") || formData.assetTypes.includes("mcp"));

      if (!depId || !checkName) {
        setLoadError(
          tr("settings.validationConfig.errors.departmentAndCheckNameRequired", {
            defaultValue: "Department and Check Name are required.",
          })
        );
        return;
      }

      if (!hasValidAssetType) {
        setLoadError(
          tr("settings.validationConfig.errors.assetTypeAgentOrMcpRequired", {
            defaultValue: "Please select either Agent or MCP for the asset type.",
          })
        );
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
          setLoadError(
            payload?.statusMessage ||
              tr("settings.validationConfig.errors.failedToUpdateValidation", {
                defaultValue: "Failed to update validation",
              })
          );
          return;
        }

        setSuccessMessage(
          payload?.statusMessage ||
            tr("settings.validationConfig.messages.validationUpdated", {
              defaultValue: "Validation updated successfully",
            })
        );
      } else {
        const input = buildValidationCreateInput(formData);

        const res = await addValidation({
          variables: { input },
        });

        const payload = res?.data?.addValidation;
        if (payload?.statusCode != null && Number(payload.statusCode) !== 200) {
          setLoadError(
            payload?.statusMessage ||
              tr("settings.validationConfig.errors.failedToAddValidation", {
                defaultValue: "Failed to add validation",
              })
          );
          return;
        }

        setSuccessMessage(
          payload?.statusMessage ||
            tr("settings.validationConfig.messages.validationAdded", {
              defaultValue: "Validation added successfully",
            })
        );
      }

      setEditingCheck(null);
      setIsDialogOpen(false);
      setPendingRefresh(true);

      await refetchValidations({
        departmentId: Number(departmentId),
        lang: selectedLanguage,
      });
    } catch (e) {
      setLoadError(getGqlErrorMessage(e));
      setPendingRefresh(false);
    }
  };

  const handleDeleteCheck = (id) => {
    setChecks((prev) => prev.filter((c) => c.id !== id));
    setLoadError(null);
    setSuccessMessage("");
    setPendingRefresh(false);
  };

  const handleSaveValidationSettings = async () => {
    try {
      setLoadError(null);
      setSuccessMessage("");
      setPendingRefresh(false);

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
        setLoadError(
          payload?.statusMessage ||
            tr("settings.validationConfig.errors.failedToSaveValidationSettings", {
              defaultValue: "Failed to save validation settings",
            })
        );
        return;
      }

      setSuccessMessage(
        payload?.statusMessage ||
          tr("settings.validationConfig.messages.validationSettingsSaved", {
            defaultValue: "Validation settings saved successfully",
          })
      );
      setPendingRefresh(true);

      await refetchValidations({
        departmentId: Number(departmentId),
        lang: selectedLanguage,
      });
    } catch (e) {
      setLoadError(getGqlErrorMessage(e));
      setPendingRefresh(false);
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
      <style>{`
        .custom-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: #334155 transparent;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: #334155;
          border-radius: 9999px;
          border: 2px solid transparent;
          background-clip: content-box;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background-color: #1e293b;
        }
      `}</style>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="fmt-4 text-[15px] font-semibold leading-[1.2] md:text-[17px] text-foreground flex items-center gap-2">
                
                <ShieldCheck className="h-5 w-5 text-[var(--brand-primary)]" />
                {department
                  ? tr("settings.validationConfig.titleWithDept", {
                      defaultValue: "{{department}} — Validation Checks",
                      department,
                    })
                  : tr("settings.validationConfig.title", {
                      defaultValue: "Validation Check Configuration",
                    })}
              </CardTitle>

              <CardDescription>
                {department
                  ? tr("settings.validationConfig.descriptionWithDept", {
                      defaultValue:
                        "Define validation checks applied to {{department}} asset contributions",
                      department,
                    })
                  : tr("settings.validationConfig.description", {
                      defaultValue:
                        "Define and manage validation checks applied during asset contribution",
                    })}
              </CardDescription>

              {isLoading ? (
                <div className="mt-2 text-sm text-muted-foreground">
                  {tr("settings.validationConfig.loadingValidations", {
                    defaultValue: "Loading validations...",
                  })}
                </div>
              ) : null}

              {!isLoading && loadError ? (
                <div className="mt-2 text-sm text-destructive">
                  {loadError}{" "}
                  <button
                    type="button"
                    className="underline"
                    onClick={() =>
                      refetchValidations({
                        departmentId: Number(departmentId),
                        lang: selectedLanguage,
                      })
                    }
                  >
                    {tr("common.tryAgain", { defaultValue: "Try again" })}
                  </button>
                </div>
              ) : null}
            </div>

            <Dialog
              open={isDialogOpen}
              onOpenChange={(open) => {
                setIsDialogOpen(open);
                if (!open) setEditingCheck(null);
              }}
            >
              <DialogTrigger asChild>
                <div className="group relative inline-flex">
                  <div className="pointer-events-none">
                    <Button
                      className="gap-2 opacity-50 cursor-not-allowed bg-[var(--brand-primary)]"
                      disabled
                    >
                      <Plus className="h-4 w-4" />
                      {tr("settings.validationConfig.actions.addCheck", {
                        defaultValue: "Add Check",
                      })}
                    </Button>
                  </div>

                  <div className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 rounded-md border border-border bg-background px-2 py-1 text-[10px] text-muted-foreground opacity-0 shadow-md transition-opacity whitespace-nowrap group-hover:opacity-100" >
                    {tr("common.comingSoon", { defaultValue: "Coming Soon" })}
                  </div>
                </div>
              </DialogTrigger>

              {editingCheck && (
                <ComplianceCheckDialog
                  check={editingCheck}
                  departmentName={department}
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
              <div className="fmt-4 text-[15px] font-semibold leading-[1.2] md:text-[17px] text-foreground flex items-center gap-2">
                <Building2 className="h-5 w-5 text-primary" />
                <span className="font-medium">
                  {tr("settings.validationConfig.summary.internalChecks", {
                    defaultValue: "Internal Checks",
                  })}
                </span>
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
              <div className="fmt-4 text-[15px] font-semibold leading-[1.2] md:text-[17px] text-foreground flex items-center gap-2">
                <Users className="h-5 w-5 text-amber-600" />
                <span className="font-medium">
                  {tr("settings.validationConfig.summary.consumerChecks", {
                    defaultValue: "Consumer Checks",
                  })}
                </span>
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
              <div className="fmt-4 text-[15px] font-semibold leading-[1.2] md:text-[17px] text-foreground flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-destructive " />
                <span className="font-medium">
                  {tr("settings.validationConfig.summary.blockers", {
                    defaultValue: "Blockers",
                  })}
                </span>
              </div>
              <p className="mt-1 text-2xl font-bold">
                {checks.filter((c) => c.severity === "blocker" && c.enabled).length}
              </p>
              <p className="text-xs text-muted-foreground">
                {tr("settings.validationConfig.summary.blockersHelp", {
                  defaultValue: "Will prevent deployment",
                })}
              </p>
            </div>
          </div>

          <Separator />

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[40px]"></TableHead>
                  <TableHead>
                    {tr("settings.validationConfig.table.checkName", {
                      defaultValue: "Check Name",
                    })}
                  </TableHead>
                  <TableHead>
                    {tr("settings.validationConfig.table.audience", {
                      defaultValue: "Audience",
                    })}
                  </TableHead>
                  <TableHead>
                    {tr("settings.validationConfig.table.assetTypes", {
                      defaultValue: "Asset Types",
                    })}
                  </TableHead>
                  <TableHead>
                    {tr("settings.validationConfig.table.severity", {
                      defaultValue: "Severity",
                    })}
                  </TableHead>
                  <TableHead>
                    {tr("common.mandatory", { defaultValue: "Mandatory" })}
                  </TableHead>
                  <TableHead>
                    {tr("common.enabled", { defaultValue: "Enabled" })}
                  </TableHead>
                  <TableHead className="w-[100px]">
                    {tr("common.actions", { defaultValue: "Actions" })}
                  </TableHead>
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
                                {tr("settings.validationConfig.audience.internal", {
                                  defaultValue: "Internal",
                                })}
                              </Badge>
                            )}
                            {check.appliesTo.includes("consumer") && (
                              <Badge
                                variant="secondary"
                                className="text-xs bg-amber-500/10 text-amber-700"
                              >
                                {tr("settings.validationConfig.audience.consumer", {
                                  defaultValue: "Consumer",
                                })}
                              </Badge>
                            )}
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {(check.assetTypes || []).slice(0, 2).map((type) => (
                              <Badge key={type} variant="outline" className="text-xs">
                                {tr(`settings.validationConfig.assetTypes.${type}`, {
                                  defaultValue: assetTypeLabels[type] || type,
                                })}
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
                            {tr(`settings.validationConfig.severity.${check.severity}`, {
                              defaultValue: check.severity,
                            })}
                          </Badge>
                        </TableCell>

                        <TableCell>
                          <Switch
                            checked={check.mandatory}
                            onCheckedChange={() =>
                              handleToggleCheck(check.id, "mandatory")
                            }
                            disabled={!check.enabled}
                            className="data-[state=checked]:bg-[var(--brand-primary)]"
                          />
                        </TableCell>

                        <TableCell>
                          <Switch
                            checked={check.enabled}
                            onCheckedChange={() =>
                              handleToggleCheck(check.id, "enabled")
                            }
                            className="data-[state=checked]:bg-[var(--brand-primary)]"
                          />
                        </TableCell>

                        <TableCell>
                          <div className="flex items-center gap-1">
                            <div className="group relative inline-flex">
                              <div className="pointer-events-none">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 opacity-50 cursor-not-allowed"
                                  disabled
                                  aria-label={tr("common.edit", { defaultValue: "Edit" })}
                                >
                                  <Edit2 className="h-4 w-4" />
                                </Button>
                              </div>

                              <div className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 rounded-md border border-border bg-background px-2 py-1 text-[10px] text-muted-foreground opacity-0 shadow-md transition-opacity whitespace-nowrap group-hover:opacity-100 z-10">
                                {tr("common.comingSoon", {
                                  defaultValue: "Coming Soon",
                                })}
                              </div>
                            </div>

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
                <strong>
                  {tr("settings.validationConfig.severity.blocker", {
                    defaultValue: "Blocker",
                  })}
                </strong>{" "}
                {tr("settings.validationConfig.severityHelp.blocker", {
                  defaultValue: "checks prevent deployment if failed.",
                })}{" "}
                <strong>
                  {tr("settings.validationConfig.severity.warning", {
                    defaultValue: "Warning",
                  })}
                </strong>{" "}
                {tr("settings.validationConfig.severityHelp.warning", {
                  defaultValue: "checks show alerts but allow deployment.",
                })}{" "}
                <strong>
                  {tr("settings.validationConfig.severity.advisory", {
                    defaultValue: "Advisory",
                  })}
                </strong>{" "}
                {tr("settings.validationConfig.severityHelp.advisory", {
                  defaultValue: "checks are recommendations only.",
                })}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {(successMessage || loadError) && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm font-medium ${
            successMessage
              ? "border-green-200 bg-green-50 text-green-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="pr-2">
              <p>{successMessage || loadError}</p>
              {!!successMessage && pendingRefresh && (
                <p className="mt-1 text-xs opacity-80">
                  {tr("settings.catalog.refreshHint", {
                    defaultValue: "Click close to refresh and load the updated data.",
                  })}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleCloseSuccessMessage}
              className="shrink-0 rounded-md p-1 hover:bg-black/5 transition-colors"
              title={tr("common.closeMessage", { defaultValue: "Close message" })}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <Button
          className="gap-2 bg-[var(--brand-primary)] hover:opacity-80"
          onClick={handleSaveValidationSettings}
          disabled={!departmentId || isLoading || isSaving}
        >
          <Save className="h-4 w-4" />
          {isSaving
            ? tr("common.saving", { defaultValue: "Saving..." })
            : tr("settings.validationConfig.save", {
                defaultValue: "Save Validation Configuration",
              })}
        </Button>
      </div>
    </div>
  );
}

/** ---------------- Dialog ---------------- */
function ComplianceCheckDialog({ check, departmentName, onSave, onCancel }) {
  const [formData, setFormData] = useState(check);
  const { t: tr } = useTranslation();
  const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);

  useEffect(() => {
    setFormData(check);
  }, [check]);

  const disabledAssetTypes = ["skill", "product", "method"];

  const selectedPrimaryAssetType = useMemo(() => {
    const list = Array.isArray(formData.assetTypes) ? formData.assetTypes : [];
    if (list.includes("mcp")) return "mcp";
    if (list.includes("agent")) return "agent";
    return "agent";
  }, [formData.assetTypes]);

  const isAgentSelected = selectedPrimaryAssetType === "agent";
  const isAssetTypeValid =
    Array.isArray(formData.assetTypes) &&
    (formData.assetTypes.includes("agent") || formData.assetTypes.includes("mcp"));

  const {
    data: assetsData,
    error: assetsError,
    loading: assetsLoading,
  } = useQuery(fetchAgentQuery, {
    variables: { lang: selectedLanguage },
    notifyOnNetworkStatusChange: true,
    fetchPolicy: "network-only",
    skip: !isAgentSelected,
  });

  const assetList = useMemo(() => {
    if (!isAgentSelected) return [];

    const response = assetsData?.fetchAgents;
    if (!response || Number(response?.statusCode) !== 200) return [];

    const parsed = parseAssetsFromResponse(response?.data);

    return parsed.map((item, index) => ({
      id: String(item?.asset_id || item?.agent_id || index),
      name:
        item?.name ||
        `${tr("common.agent", { defaultValue: "Agent" })} ${index + 1}`,
      description: item?.description || "",
      appliesTo: mapFetchedAssetAudienceToUi(item),
      departmentId: item?.department_id ?? null,
      isActive:
        String(item?.is_active).toLowerCase() === "true" || item?.is_active === true,
    }));
  }, [assetsData, isAgentSelected, tr]);

  const filteredAssetList = useMemo(() => {
    return assetList.filter((item) => {
      if (!item.isActive) return false;
      if (!formData.departmentId) return true;
      if (item.departmentId == null) return true;
      return Number(item.departmentId) === Number(formData.departmentId);
    });
  }, [assetList, formData.departmentId]);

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
    if (disabledAssetTypes.includes(type)) return;
    if (type !== "agent" && type !== "mcp") return;

    setFormData((prev) => ({
      ...prev,
      assetTypes: [type],
      selectedAssetId: "",
      name: "",
      description: "",
      appliesTo: ["internal"],
    }));
  };

  const handleAssetSelect = (value) => {
    const selected = filteredAssetList.find(
      (asset) => String(asset.id) === String(value)
    );

    if (!selected) {
      setFormData((prev) => ({
        ...prev,
        selectedAssetId: value,
      }));
      return;
    }

    setFormData((prev) => ({
      ...prev,
      selectedAssetId: value,
      name: selected.name || prev.name,
      description: selected.description || prev.description,
      appliesTo: selected.appliesTo,
    }));
  };

  return (
    <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-4 custom-scrollbar">
      <DialogHeader>
        <DialogTitle>
          {check?.id && /^\d+$/.test(String(check.id))
            ? tr("settings.validationConfig.dialog.editTitle", {
                defaultValue: "Edit Validation Check",
              })
            : `${tr("settings.validationConfig.dialog.addTitle", {
                defaultValue: "Add Custom Validation Check",
              })}${departmentName ? ` — ${departmentName}` : ""}`}
        </DialogTitle>

        <DialogDescription>
          {tr("settings.validationConfig.dialog.subtitle", {
            defaultValue:
              "Configure the check details and define when it should be applied",
          })}
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4 py-2">
        <div className="space-y-2">
          <Label>
            {tr("settings.validationConfig.table.assetTypes", {
              defaultValue: "Asset Types",
            })}
          </Label>

          <div className="flex flex-wrap gap-3">
            {["agent", "mcp", "skill", "product", "method"].map((type) => {
              const isDisabled = disabledAssetTypes.includes(type);

              return (
                <label
                  key={type}
                  className={cn(
                    "fmt-4 text-[15px] font-semibold leading-[1.2] md:text-[17px] text-[#111827] rounded-md px-1 py-1",
                    isDisabled && "cursor-not-allowed opacity-40"
                  )}
                >
                  <Checkbox
                    checked={(formData.assetTypes || []).includes(type)}
                    onCheckedChange={() => handleAssetTypeToggle(type)}
                    disabled={isDisabled}
                  />
                  <span className="text-sm">
                    {tr(`settings.validationConfig.assetTypes.${type}`, {
                      defaultValue: assetTypeLabels[type],
                    })}
                  </span>
                </label>
              );
            })}
          </div>

          {!isAssetTypeValid ? (
            <p className="text-xs text-destructive">
              {tr("settings.validationConfig.errors.assetTypeAgentOrMcpRequired", {
                defaultValue: "Please select either Agent or MCP for the asset type.",
              })}
            </p>
          ) : null}
        </div>

        {isAgentSelected && (
          <div className="space-y-2">
            <Label>
              {tr("common.agent", { defaultValue: "Agent" })} *
            </Label>

            {assetsLoading ? (
              <p className="text-xs text-muted-foreground">
                {tr("settings.validationConfig.dialog.loadingAgents", {
                  defaultValue: "Loading agents...",
                })}
              </p>
            ) : null}

            {!assetsLoading && assetsError ? (
              <p className="text-xs text-destructive">
                {assetsError?.message ||
                  tr("settings.validationConfig.errors.failedToLoadAgents", {
                    defaultValue: "Failed to load agents",
                  })}
              </p>
            ) : null}

            {!assetsLoading && !assetsError ? (
              <Select
                value={formData.selectedAssetId ? String(formData.selectedAssetId) : ""}
                onValueChange={handleAssetSelect}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={tr("settings.validationConfig.dialog.selectAgent", {
                      defaultValue: "Select agent",
                    })}
                  />
                </SelectTrigger>

                <SelectContent className="bg-card max-h-72 custom-scrollbar">
                  {filteredAssetList.length > 0 ? (
                    filteredAssetList.map((asset) => (
                      <SelectItem key={asset.id} value={String(asset.id)}>
                        {asset.name}
                      </SelectItem>
                    ))
                  ) : (
                    <div className="px-3 py-2 text-sm text-muted-foreground">
                      {tr("settings.validationConfig.dialog.noAgentsFound", {
                        defaultValue: "No agents found",
                      })}
                    </div>
                  )}
                </SelectContent>
              </Select>
            ) : null}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="name">
              {tr("settings.validationConfig.table.checkName", {
                defaultValue: "Check Name",
              })}{" "}
              *
            </Label>
            <Input
              id="name"
              value={formData.name || ""}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder={tr("settings.validationConfig.dialog.checkNamePlaceholder", {
                defaultValue: "e.g., SSL Enabled",
              })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">
              {tr("common.category", { defaultValue: "Category" })}
            </Label>
            <Select
              value={formData.category || "Security"}
              onValueChange={(value) => setFormData({ ...formData, category: value })}
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={tr("settings.validationConfig.dialog.selectCategory", {
                    defaultValue: "Select category",
                  })}
                />
              </SelectTrigger>
              <SelectContent className="bg-card">
                <SelectItem value="Security">
                  {tr("settings.validationConfig.categories.security", {
                    defaultValue: "Security",
                  })}
                </SelectItem>
                <SelectItem value="Privacy">
                  {tr("settings.validationConfig.categories.privacy", {
                    defaultValue: "Privacy",
                  })}
                </SelectItem>
                <SelectItem value="Safety">
                  {tr("settings.validationConfig.categories.safety", {
                    defaultValue: "Safety",
                  })}
                </SelectItem>
                <SelectItem value="Protocol">
                  {tr("settings.validationConfig.categories.protocol", {
                    defaultValue: "Protocol",
                  })}
                </SelectItem>
                <SelectItem value="Regulatory">
                  {tr("settings.validationConfig.categories.regulatory", {
                    defaultValue: "Regulatory",
                  })}
                </SelectItem>
                <SelectItem value="Accessibility">
                  {tr("settings.validationConfig.categories.accessibility", {
                    defaultValue: "Accessibility",
                  })}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label>{tr("common.description", { defaultValue: "Description" })}</Label>
          <Textarea
            value={formData.description || ""}
            onChange={(e) =>
              setFormData({ ...formData, description: e.target.value })
            }
            placeholder={tr("settings.validationConfig.dialog.descriptionPlaceholder", {
              defaultValue: "What does this check validate?",
            })}
            rows={2}
          />
        </div>

        <div className="space-y-2">
          <Label>
            {tr("settings.validationConfig.dialog.fixSuggestion", {
              defaultValue: "Fix Suggestion",
            })}
          </Label>
          <Textarea
            value={formData.fixSuggestion || ""}
            onChange={(e) =>
              setFormData({ ...formData, fixSuggestion: e.target.value })
            }
            placeholder={tr(
              "settings.validationConfig.dialog.fixSuggestionPlaceholder",
              { defaultValue: "How to resolve failures..." }
            )}
            rows={2}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>
              {tr("settings.validationConfig.table.severity", {
                defaultValue: "Severity",
              })}
            </Label>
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
                <SelectItem value="blocker">
                  {tr("settings.validationConfig.severity.blocker", {
                    defaultValue: "Blocker",
                  })}
                </SelectItem>
                <SelectItem value="warning">
                  {tr("settings.validationConfig.severity.warning", {
                    defaultValue: "Warning",
                  })}
                </SelectItem>
                <SelectItem value="advisory">
                  {tr("settings.validationConfig.severity.advisory", {
                    defaultValue: "Advisory",
                  })}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>
              {tr("settings.validationConfig.dialog.docsUrl", {
                defaultValue: "Documentation URL",
              })}
            </Label>
            <Input
              value={formData.docsUrl || ""}
              onChange={(e) => setFormData({ ...formData, docsUrl: e.target.value })}
              placeholder={tr("settings.validationConfig.dialog.docsUrlPlaceholder", {
                defaultValue: "https://docs...",
              })}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>
            {tr("settings.validationConfig.table.audience", {
              defaultValue: "Audience",
            })}
          </Label>

          <div className="flex gap-3">
            {["internal", "consumer"].map((aud) => (
              <label key={aud} className="fmt-4 text-[15px] font-semibold leading-[1.2] md:text-[17px] text-foreground flex items-center gap-2">
                <Checkbox
                  checked={(formData.appliesTo || []).includes(aud)}
                  onCheckedChange={() => handleAudienceToggle(aud)}
                />
                <span className="text-sm">
                  {aud === "consumer"
                    ? tr("settings.validationConfig.audience.consumer", {
                        defaultValue: "Consumer",
                      })
                    : tr("settings.validationConfig.audience.internal", {
                        defaultValue: "Internal",
                      })}
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="fmt-4 text-[15px] font-semibold leading-[1.2] md:text-[17px] text-foreground flex items-center gap-2">
          <Switch
            checked={!!formData.mandatory}
            onCheckedChange={(checked) =>
              setFormData({ ...formData, mandatory: checked })
            }
            className="data-[state=checked]:bg-[var(--brand-primary)]"
          />
          <Label>
            {tr("settings.validationConfig.dialog.mandatoryCheckLabel", {
              defaultValue: "Mandatory check",
            })}
          </Label>
        </div>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          {tr("common.cancel", { defaultValue: "Cancel" })}
        </Button>

        <Button
          onClick={() => onSave(formData)}
          disabled={
            !String(formData.name || "").trim() ||
            !formData.departmentId ||
            !isAssetTypeValid ||
            (isAgentSelected && !String(formData.selectedAssetId || "").trim())
          }
        >
          {check?.id && /^\d+$/.test(String(check.id))
            ? tr("settings.validationConfig.actions.updateCheck", {
                defaultValue: "Update Check",
              })
            : tr("settings.validationConfig.actions.addCheck", {
                defaultValue: "Add Check",
              })}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}