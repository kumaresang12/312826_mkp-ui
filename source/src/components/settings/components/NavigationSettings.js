import React, { useEffect, useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { useSelector } from "react-redux";
import {
  PanelLeft,
  GripVertical,
  Briefcase,
  Bot,
  Factory,
  Cpu,
  LayoutDashboard,
  Save,
  Plus,
  X,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { FETCH_NAVIGATION_PANE } from "../../../helpers/GraphQL/Queries";
import {
  ADD_NAVIGATION_PANE,
  SAVE_NAVIGATION_PANE_CONFIG,
  DELETE_NAVIGATION_PANE,
} from "../../../helpers/GraphQL/Mutations";

import "../../../styles/settings_css/navigation.css";

const navIconMap = {
  marketplace: LayoutDashboard,
  "my agents": Bot,
  contribute: Briefcase,
  validation: Briefcase,
  "departments section": Briefcase,
  "industries section": Factory,
  "partners section": Factory,
  "platforms section": Cpu,
};

export function NavigationSettings({ tenantName = "PPL Electric" }) {
  const { t: tr } = useTranslation();
  const [navItems, setNavItems] = useState([]);
  const [loadError, setLoadError] = useState(null);
  const [saveError, setSaveError] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [deletingPaneId, setDeletingPaneId] = useState(null);
  const [pendingRefresh, setPendingRefresh] = useState(false);
  const [newPane, setNewPane] = useState({
    navigationPaneName: "",
    navigationPaneDescription: "",
    isActive: true,
  });
  const selectedLanguage = useSelector((state) => state?.commonReducer.currentLang);

  const {
    data: navigationPaneData,
    error: navigationPaneError,
    loading: navigationPaneLoading,
    networkStatus,
    refetch: refetchNavigationPane,
  } = useQuery(FETCH_NAVIGATION_PANE, {
    variables: { lang: selectedLanguage },
    notifyOnNetworkStatusChange: true,
  });

  const [saveNavigationPaneConfig, { loading: saveLoading }] = useMutation(
    SAVE_NAVIGATION_PANE_CONFIG
  );

  const [addNavigationPane, { loading: addLoading }] = useMutation(
    ADD_NAVIGATION_PANE
  );

  const [deleteNavigationPane, { loading: deleteLoading }] = useMutation(
    DELETE_NAVIGATION_PANE
  );

  const isLoading = navigationPaneLoading || networkStatus === 4;
  const isSaving = saveLoading || addLoading || deleteLoading;

  useEffect(() => {
    if (navigationPaneError) {
      setLoadError(
        navigationPaneError?.message ||
          tr("settings.navigation.errors.failedToLoad", {
            defaultValue: "Failed to load navigation pane",
          })
      );
      setNavItems([]);
      return;
    }

    const payload = navigationPaneData?.fetchNavigationPane;
    if (!payload) return;

    if (payload?.statusCode != null && Number(payload.statusCode) !== 200) {
      setLoadError(
        payload?.statusMessage ||
          tr("settings.navigation.errors.failedToLoad", {
            defaultValue: "Failed to load navigation pane",
          })
      );
      setNavItems([]);
      return;
    }

    const list = Array.isArray(payload?.data)
      ? payload.data.map((item) => ({
          navigationPaneId: item.navigationPaneId,
          navigationPaneName: item.navigationPaneName,
          navigationPaneDescription: item.navigationPaneDescription,
          isActive: item.isActive,
        }))
      : [];

    setNavItems(list);
    setLoadError(null);
  }, [navigationPaneData, navigationPaneError, tr]);

  const clearMainMessage = () => {
    setSaveError(null);
    setSuccessMessage("");
    setPendingRefresh(false);
  };

  const handleCloseSuccessMessage = async () => {
    const shouldRefresh = pendingRefresh;
    clearMainMessage();

    if (shouldRefresh) {
      await refetchNavigationPane();
    }
  };

  const toggleNavItem = (id) => {
    setNavItems((prev) =>
      prev.map((item) =>
        item.navigationPaneId === id
          ? { ...item, isActive: !item.isActive }
          : item
      )
    );
    setSaveError(null);
    setSuccessMessage("");
    setPendingRefresh(false);
  };

  const handleSaveNavigationSettings = async () => {
    try {
      setSaveError(null);
      setSuccessMessage("");
      setPendingRefresh(false);

      const input = {
        panes: navItems.map((item) => ({
          navigationPaneId: Number(item.navigationPaneId),
          isActive: !!item.isActive,
        })),
      };

      const res = await saveNavigationPaneConfig({
        variables: { input },
      });

      const payload = res?.data?.saveNavigationPaneConfig;

      if (!payload) {
        setSaveError(
          tr("settings.navigation.errors.noResponseSave", {
            defaultValue: "No response received from save navigation pane config",
          })
        );
        return;
      }

      if (payload?.statusCode != null && Number(payload.statusCode) !== 200) {
        setSaveError(
          payload?.statusMessage ||
            tr("settings.navigation.errors.failedToSave", {
              defaultValue: "Failed to save navigation pane configuration",
            })
        );
        return;
      }

      setSuccessMessage(
        payload?.statusMessage ||
          tr("settings.navigation.messages.saved", {
            defaultValue: "Navigation pane configuration saved successfully",
          })
      );
      setPendingRefresh(true);
    } catch (e) {
      setSaveError(
        e?.message ||
          tr("settings.navigation.errors.failedToSave", {
            defaultValue: "Failed to save navigation pane configuration",
          })
      );
      setPendingRefresh(false);
    }
  };

  const handleAddPane = async () => {
    try {
      setSaveError(null);
      setSuccessMessage("");
      setPendingRefresh(false);

      const input = {
        navigationPaneName: String(newPane.navigationPaneName || "").trim(),
        navigationPaneDescription: String(
          newPane.navigationPaneDescription || ""
        ).trim(),
        isActive: !!newPane.isActive,
      };

      if (!input.navigationPaneName) {
        setSaveError(
          tr("settings.navigation.errors.paneNameRequired", {
            defaultValue: "Pane name is required.",
          })
        );
        return;
      }

      const res = await addNavigationPane({
        variables: { input },
      });

      const payload = res?.data?.addNavigationPane;

      if (!payload) {
        setSaveError(
          tr("settings.navigation.errors.noResponseAdd", {
            defaultValue: "No response received from add navigation pane",
          })
        );
        return;
      }

      if (payload?.statusCode != null && Number(payload.statusCode) !== 200) {
        setSaveError(
          payload?.statusMessage ||
            tr("settings.navigation.errors.failedToAdd", {
              defaultValue: "Failed to add navigation pane",
            })
        );
        return;
      }

      setSuccessMessage(
        payload?.statusMessage ||
          tr("settings.navigation.messages.paneAdded", {
            defaultValue: "Navigation pane added successfully",
          })
      );
      setIsDialogOpen(false);
      setNewPane({
        navigationPaneName: "",
        navigationPaneDescription: "",
        isActive: true,
      });
      setPendingRefresh(true);

      await refetchNavigationPane();
    } catch (e) {
      setSaveError(
        e?.message ||
          tr("settings.navigation.errors.failedToAdd", {
            defaultValue: "Failed to add navigation pane",
          })
      );
      setPendingRefresh(false);
    }
  };

  const handleDeletePane = async (navigationPaneId) => {
    try {
      setSaveError(null);
      setSuccessMessage("");
      setPendingRefresh(false);

      const paneId = Number(navigationPaneId);

      if (!Number.isFinite(paneId)) {
        setSaveError(
          tr("settings.navigation.errors.invalidPaneId", {
            defaultValue: "Invalid navigation pane id",
          })
        );
        return;
      }

      setDeletingPaneId(paneId);

      const res = await deleteNavigationPane({
        variables: {
          navigationPaneId: paneId,
        },
      });

      const payload = res?.data?.deleteNavigationPane;

      if (!payload) {
        setSaveError(
          tr("settings.navigation.errors.noResponseDelete", {
            defaultValue: "No response received from delete navigation pane",
          })
        );
        return;
      }

      if (payload?.statusCode != null && Number(payload.statusCode) !== 200) {
        setSaveError(
          payload?.statusMessage ||
            tr("settings.navigation.errors.failedToDelete", {
              defaultValue: "Failed to delete navigation pane",
            })
        );
        return;
      }

      setSuccessMessage(
        payload?.statusMessage ||
          tr("settings.navigation.messages.deleted", {
            defaultValue: "Navigation pane deleted successfully",
          })
      );
      setPendingRefresh(true);

      await refetchNavigationPane();
    } catch (e) {
      setSaveError(
        e?.message ||
          tr("settings.navigation.errors.failedToDelete", {
            defaultValue: "Failed to delete navigation pane",
          })
      );
      setPendingRefresh(false);
    } finally {
      setDeletingPaneId(null);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <PanelLeft className="h-5 w-5" />
                {tr("settings.navigation.title", {
                  defaultValue: "Navigation Pane Configuration",
                })}
              </CardTitle>
              <CardDescription>
                {tr("settings.navigation.subtitle", {
                  defaultValue:
                    "Control which sections and links appear in the {{tenant}} marketplace sidebar",
                  tenant: tenantName,
                })}
              </CardDescription>
            </div>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  className="gap-2"
                  disabled={isLoading}
                  onClick={() =>
                    setNewPane({
                      navigationPaneName: "",
                      navigationPaneDescription: "",
                      isActive: true,
                    })
                  }
                >
                  <Plus className="h-4 w-4" />
                  {tr("settings.navigation.actions.addPane", {
                    defaultValue: "Add Pane",
                  })}
                </Button>
              </DialogTrigger>

              <DialogContent
                className="max-w-2xl"
                style={{ maxHeight: "70vh", overflowY: "auto", padding: "16px" }}
              >
                <DialogHeader>
                  <DialogTitle>
                    {tr("settings.navigation.dialog.addTitle", {
                      defaultValue: "Add Navigation Pane",
                    })}
                  </DialogTitle>
                  <DialogDescription>
                    {tr("settings.navigation.dialog.addDescription", {
                      defaultValue:
                        "Create a new navigation pane for the marketplace sidebar",
                    })}
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-3 py-2">
                  <div className="space-y-2">
                    <Label htmlFor="navigationPaneName">
                      {tr("settings.navigation.dialog.paneNameLabel", {
                        defaultValue: "Pane Name *",
                      })}
                    </Label>
                    <Input
                      id="navigationPaneName"
                      value={newPane.navigationPaneName}
                      onChange={(e) =>
                        setNewPane((prev) => ({
                          ...prev,
                          navigationPaneName: e.target.value,
                        }))
                      }
                      placeholder={tr(
                        "settings.navigation.dialog.paneNamePlaceholder",
                        { defaultValue: "e.g., testnavigation" }
                      )}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="navigationPaneDescription">
                      {tr("common.description", { defaultValue: "Description" })}
                    </Label>
                    <Textarea
                      id="navigationPaneDescription"
                      value={newPane.navigationPaneDescription}
                      onChange={(e) =>
                        setNewPane((prev) => ({
                          ...prev,
                          navigationPaneDescription: e.target.value,
                        }))
                      }
                      placeholder={tr(
                        "settings.navigation.dialog.paneDescriptionPlaceholder",
                        { defaultValue: "Enter navigation pane description" }
                      )}
                      rows={3}
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <Switch
                      checked={!!newPane.isActive}
                      onCheckedChange={(checked) =>
                        setNewPane((prev) => ({
                          ...prev,
                          isActive: checked,
                        }))
                      }
                    />
                    <Label>
                      {tr("settings.navigation.dialog.activeLabel", {
                        defaultValue: "Active",
                      })}
                    </Label>
                  </div>
                </div>

                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setIsDialogOpen(false)}
                  >
                    {tr("common.cancel", { defaultValue: "Cancel" })}
                  </Button>

                  <Button
                    onClick={handleAddPane}
                    disabled={
                      addLoading ||
                      !String(newPane.navigationPaneName || "").trim()
                    }
                  >
                    {addLoading
                      ? tr("common.adding", { defaultValue: "Adding..." })
                      : tr("settings.navigation.actions.addPane", {
                          defaultValue: "Add Pane",
                        })}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="space-y-2">
            {isLoading ? (
              <p className="text-xs text-muted-foreground">
                {tr("settings.navigation.loading", {
                  defaultValue: "Loading navigation pane...",
                })}
              </p>
            ) : null}

            {!isLoading && loadError ? (
              <p className="text-xs text-destructive">
                {loadError}{" "}
                <button
                  type="button"
                  className="underline"
                  onClick={() => refetchNavigationPane()}
                >
                  {tr("common.tryAgain", { defaultValue: "Try again" })}
                </button>
              </p>
            ) : null}

            {!isLoading && !loadError && saveError ? (
              <p className="text-xs text-destructive">{saveError}</p>
            ) : null}

            {!isLoading && !loadError && navItems.length > 0 ? (
              <div className="space-y-2">
                {navItems.map((item) => {
                  const iconKey = String(item.navigationPaneName || "").toLowerCase();
                  const IconComp = navIconMap[iconKey] || Briefcase;
                  const isAlwaysVisible =
                    String(item.navigationPaneName || "").toLowerCase() === "marketplace";
                  const isDeleting = deletingPaneId === item.navigationPaneId;

                  return (
                    <div
                      key={item.navigationPaneId}
                      className={`flex items-center justify-between p-3.5 rounded-xl border transition-colors ${
                        item.isActive
                          ? "border-primary/30 bg-primary/5"
                          : "border-border bg-muted/20 opacity-60"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <GripVertical className="h-4 w-4 text-muted-foreground/50 cursor-grab" />

                        <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                          <IconComp className="h-4 w-4 text-primary" />
                        </div>

                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {item.navigationPaneName}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {item.navigationPaneDescription}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        {isAlwaysVisible ? (
                          <Badge variant="secondary" className="text-[10px]">
                            {tr("settings.navigation.alwaysVisible", {
                              defaultValue: "Always visible",
                            })}
                          </Badge>
                        ) : (
                          <>
                            <Switch
                              checked={!!item.isActive}
                              onCheckedChange={() =>
                                toggleNavItem(item.navigationPaneId)
                              }
                              disabled={isDeleting}
                            />
                            <button
                              type="button"
                              onClick={() => handleDeletePane(item.navigationPaneId)}
                              className="text-destructive hover:text-destructive/80 transition-colors"
                              title={tr("settings.navigation.actions.deletePane", {
                                defaultValue: "Delete pane",
                              })}
                              disabled={isDeleting}
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>

          <Separator />

          <div className="space-y-3">
            <Label className="text-sm font-medium">
              {tr("settings.navigation.behavior.title", {
                defaultValue: "Sidebar Behavior",
              })}
            </Label>

            <div className="grid grid-cols-2 gap-3">
              <div
                className="flex items-center justify-between p-3 rounded-lg border border-border"
                title="Coming soon"
                style={{ opacity: 0.5, cursor: "not-allowed" }}
              >
                <div>
                  <p className="text-xs font-medium text-foreground">
                    {tr("settings.navigation.behavior.defaultCollapsed.title", {
                      defaultValue: "Default Collapsed",
                    })}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {tr("settings.navigation.behavior.defaultCollapsed.help", {
                      defaultValue: "Start with sidebar minimized",
                    })}
                  </p>
                </div>
                <Switch defaultChecked disabled />
              </div>

              <div
                className="flex items-center justify-between p-3 rounded-lg border border-border"
                title="Coming soon"
                style={{ opacity: 0.5, cursor: "not-allowed" }}
              >
                <div>
                  <p className="text-xs font-medium text-foreground">
                    {tr("settings.navigation.behavior.showDeptCounts.title", {
                      defaultValue: "Show Department Counts",
                    })}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {tr("settings.navigation.behavior.showDeptCounts.help", {
                      defaultValue: "Display agent count per dept",
                    })}
                  </p>
                </div>
                <Switch defaultChecked disabled />
              </div>

              <div
                className="flex items-center justify-between p-3 rounded-lg border border-border"
                title="Coming soon"
                style={{ opacity: 0.5, cursor: "not-allowed" }}
              >
                <div>
                  <p className="text-xs font-medium text-foreground">
                    {tr("settings.navigation.behavior.collapsibleSections.title", {
                      defaultValue: "Collapsible Sections",
                    })}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {tr("settings.navigation.behavior.collapsibleSections.help", {
                      defaultValue: "Allow section expand/collapse",
                    })}
                  </p>
                </div>
                <Switch defaultChecked disabled />
              </div>

              <div
                className="flex items-center justify-between p-3 rounded-lg border border-border"
                title="Coming soon"
                style={{ opacity: 0.5, cursor: "not-allowed" }}
              >
                <div>
                  <p className="text-xs font-medium text-foreground">
                    {tr("settings.navigation.behavior.showBrand.title", {
                      defaultValue: "Show Brand Label",
                    })}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {tr("settings.navigation.behavior.showBrand.help", {
                      defaultValue: "Display org name in sidebar",
                    })}
                  </p>
                </div>
                <Switch defaultChecked disabled />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {(successMessage || saveError) && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm font-medium ${
            successMessage
              ? "border-green-200 bg-green-50 text-green-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="pr-2">
              <p>{successMessage || saveError}</p>
              {!!successMessage && pendingRefresh && (
                <p className="mt-1 text-xs opacity-80">
                  {tr("settings.navigation.refreshHint", {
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
          className="gap-2"
          onClick={handleSaveNavigationSettings}
          disabled={isLoading || isSaving}
        >
          <Save className="h-4 w-4" />
          {saveLoading
            ? tr("common.saving", { defaultValue: "Saving..." })
            : tr("settings.navigation.actions.save", {
                defaultValue: "Save Navigation Configuration",
              })}
        </Button>
      </div>
    </div>
  );
}