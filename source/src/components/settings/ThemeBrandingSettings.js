import React from "react";
import { useState, useRef } from 'react';
import {
  Palette, Sun, Moon, Monitor, Upload, Trash2, RotateCcw,
  Save, Send, AlertCircle, Check, Image, Building2, Globe,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Input } from '@/components/ui/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Alert, AlertDescription, AlertTitle,
} from '@/components/ui/alert';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from "react-i18next";

/** @typedef {'light'|'dark'|'system'} ThemeMode */
/** @typedef {'global'|'department'} ThemeScope */

const colorPresets = [
  { name: 'Blue', hsl: '200 98% 39%' },
  { name: 'Indigo', hsl: '234 89% 63%' },
  { name: 'Purple', hsl: '271 91% 65%' },
  { name: 'Pink', hsl: '330 81% 60%' },
  { name: 'Red', hsl: '0 84% 60%' },
  { name: 'Orange', hsl: '25 95% 53%' },
  { name: 'Green', hsl: '142 76% 36%' },
  { name: 'Brand Accent', hsl: '173 80% 40%' },
  { name: 'Slate', hsl: '215 24% 26%' },
];

const departments = [
  {
    value: "engineering",
    labelKey: "settings.branding.theme.departments.engineering",
    defaultLabel: "Engineering",
  },
  {
    value: "operations",
    labelKey: "settings.branding.theme.departments.operations",
    defaultLabel: "Operations",
  },
  {
    value: "marketing",
    labelKey: "settings.branding.theme.departments.marketing",
    defaultLabel: "Marketing",
  },
  {
    value: "finance",
    labelKey: "settings.branding.theme.departments.finance",
    defaultLabel: "Finance",
  },
  {
    value: "sales",
    labelKey: "settings.branding.theme.departments.sales",
    defaultLabel: "Sales",
  },
  {
    value: "support",
    labelKey: "settings.branding.theme.departments.support",
    defaultLabel: "Support",
  },
];

export function ThemeBrandingSettings() {
  const { toast } = useToast();
  const { t: tr } = useTranslation();
  const comingSoonTitle = String(
    tr("ppl.registerActivate.modes.comingSoon", { defaultValue: "Coming soon..." })
  ).replace(/\s*(?:\.\.\.|…)\s*$/, "");
  const fileInputRef = useRef(null);
  const [uploadTarget, setUploadTarget] = useState(null);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const [config, setConfig] = useState({
    themeMode: 'system',
    scope: 'global',
    scopeDepartment: '',
    colors: { primary: '200 98% 39%', secondary: '215 24% 26%' },
    branding: { headerLogo: null, favicon: null, footerLogo: null },
  });

  const markChanged = () => setHasUnsavedChanges(true);

  const handleFileUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast({
        title: tr("settings.branding.toasts.invalidFileType.title", { defaultValue: "Invalid file type" }),
        description: tr("settings.branding.toasts.invalidFileType.desc", { defaultValue: "Please upload an image file (PNG, JPG, SVG)" }),
        variant: 'destructive',
      });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: tr("settings.branding.toasts.fileTooLarge.title", { defaultValue: "File too large" }),
        description: tr("settings.branding.toasts.fileTooLarge.desc", { defaultValue: "Please upload an image smaller than 2MB" }),
        variant: 'destructive',
      });
      return;
    }
    const url = URL.createObjectURL(file);
    setConfig(prev => ({
      ...prev,
      branding: { ...prev.branding, [uploadTarget === 'header' ? 'headerLogo' : uploadTarget === 'favicon' ? 'favicon' : 'footerLogo']: url }
    }));
    markChanged();
    toast({
      title: tr("settings.branding.toasts.imageUploaded.title", { defaultValue: "Image uploaded" }),
      description: tr("settings.branding.toasts.imageUploaded.desc", { defaultValue: "Preview your changes below. Publish to apply." }),
    });
  };

  const triggerUpload = (target) => {
    setUploadTarget(target);
    fileInputRef.current?.click();
  };

  return (
    <div className="space-y-6">
      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />

      {hasUnsavedChanges && (
        <Alert className="border-amber-500/50 bg-amber-500/10">
          <AlertCircle className="h-4 w-4 text-amber-500" />
          <AlertTitle className="text-amber-700 dark:text-amber-400">{tr("settings.branding.unsaved.title", { defaultValue: "Unsaved Changes" })}</AlertTitle>
          <AlertDescription className="text-amber-600 dark:text-amber-300">
            {tr("settings.branding.unsaved.desc", { defaultValue: "You have unpublished changes. Save as draft or publish to apply them." })}
          </AlertDescription>
        </Alert>
      )}

      {/* Theme Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="fmt-4 text-[15px] font-semibold leading-[1.2] md:text-[17px] text-foreground flex items-center gap-2">
            <Palette className="h-5 w-5 text-[var(--brand-primary)]" />
            {tr("settings.branding.theme.title", { defaultValue: "Theme Settings" })}
          </CardTitle>
          <CardDescription>{tr("settings.branding.theme.subtitle", { defaultValue: "Configure the visual appearance of your marketplace" })}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-3">
            <Label className="text-base font-medium">{tr("settings.branding.theme.colorMode", { defaultValue: "Color Mode" })}</Label>
            <RadioGroup value={config.themeMode}
              onValueChange={(value) => { setConfig(prev => ({ ...prev, themeMode: value })); markChanged(); }}
              className="grid grid-cols-3 gap-4">
              {[
                { value: 'light', icon: Sun, label: tr("common.light", { defaultValue: "Light" }) },
                { value: 'dark', icon: Moon, label: tr("common.dark", { defaultValue: "Dark" }) },
                { value: 'system', icon: Monitor, label: tr("common.system", { defaultValue: "System" }) },
              ].map(({ value, icon, label }) => {
                const Icon = icon;
                return (
                  <Label key={value} htmlFor={value}
                    className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 p-4 transition-all hover:bg-muted/50 ${
                      config.themeMode === value ? 'border-primary bg-primary/5' : 'border-border'
                    }`}
                    style={{ opacity: 0.5, cursor: "not-allowed" }}
                    title={comingSoonTitle}
                  >
                    <RadioGroupItem value={value} id={value} className="sr-only" disabled />
                    <Icon className={`h-6 w-6 ${config.themeMode === value ? 'text-primary' : 'text-muted-foreground'}`} />
                    <span className="text-sm font-medium">{label}</span>
                  </Label>
                );
              })}
            </RadioGroup>
          </div>

          <Separator />

          <div className="space-y-4">
            <Label className="text-base font-medium">{tr("settings.branding.theme.brandColors", { defaultValue: "Brand Colors" })}</Label>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-3">
                <Label className="text-sm text-muted-foreground">{tr("settings.branding.theme.primaryColor", { defaultValue: "Primary Color" })}</Label>
                <div className="flex flex-wrap gap-2">
                  {colorPresets.map((color) => (
                    <button key={color.name}
                      onClick={() => { setConfig(prev => ({ ...prev, colors: { ...prev.colors, primary: color.hsl } })); markChanged(); }}
                      className={`group relative h-8 w-8 rounded-full transition-all hover:scale-110 ${
                        config.colors.primary === color.hsl ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : ''
                      }`}
                      style={{ backgroundColor: `hsl(${color.hsl})`, opacity: 0.5, cursor: "not-allowed" }}
                      title={comingSoonTitle}
                      disabled
                    >
                      {config.colors.primary === color.hsl && (
                        <Check className="absolute inset-0 m-auto h-4 w-4 text-white" />
                      )}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <Label htmlFor="customPrimary" className="text-xs text-muted-foreground">{tr("settings.branding.theme.customHsl", { defaultValue: "Custom HSL:" })}</Label>
                  <Input id="customPrimary" value={config.colors.primary}
                    onChange={(e) => { setConfig(prev => ({ ...prev, colors: { ...prev.colors, primary: e.target.value } })); markChanged(); }}
                    placeholder="200 98% 39%" className="h-8 w-40 bg-background font-mono text-xs"
                    disabled
                    style={{ opacity: 0.5, cursor: "not-allowed" }}
                    title={comingSoonTitle}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <Label className="text-sm text-muted-foreground">{tr("settings.branding.theme.secondaryColor", { defaultValue: "Secondary Color" })}</Label>
                <div className="flex flex-wrap gap-2">
                  {colorPresets.map((color) => (
                    <button key={color.name}
                      onClick={() => { setConfig(prev => ({ ...prev, colors: { ...prev.colors, secondary: color.hsl } })); markChanged(); }}
                      className={`group relative h-8 w-8 rounded-full transition-all hover:scale-110 ${
                        config.colors.secondary === color.hsl ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : ''
                      }`}
                      style={{ backgroundColor: `hsl(${color.hsl})`, opacity: 0.5, cursor: "not-allowed" }}
                      title={comingSoonTitle}
                      disabled
                    >
                      {config.colors.secondary === color.hsl && (
                        <Check className="absolute inset-0 m-auto h-4 w-4 text-white" />
                      )}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <Label htmlFor="customSecondary" className="text-xs text-muted-foreground">{tr("settings.branding.theme.customHsl", { defaultValue: "Custom HSL:" })}</Label>
                  <Input id="customSecondary" value={config.colors.secondary}
                    onChange={(e) => { setConfig(prev => ({ ...prev, colors: { ...prev.colors, secondary: e.target.value } })); markChanged(); }}
                    placeholder="215 24% 26%" className="h-8 w-40 bg-background font-mono text-xs"
                    disabled
                    style={{ opacity: 0.5, cursor: "not-allowed" }}
                    title={comingSoonTitle}
                  />
                </div>
              </div>
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <Label className="text-base font-medium">{tr("settings.branding.theme.applyTheme", { defaultValue: "Apply Theme" })}</Label>
            <RadioGroup value={config.scope}
              onValueChange={(value) => { setConfig(prev => ({ ...prev, scope: value })); markChanged(); }}
              className="space-y-3">
              <Label htmlFor="global"
                className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 p-4 transition-all hover:bg-muted/50 ${
                  config.scope === 'global' ? 'border-primary bg-primary/5' : 'border-border'
                }`}
                style={{ opacity: 0.5, cursor: "not-allowed" }}
                title={comingSoonTitle}
              >
                <RadioGroupItem value="global" id="global" disabled />
                <Globe className="h-5 w-5 text-muted-foreground" />
                <div>
                  <span className="font-medium">{tr("settings.branding.theme.scope.global", { defaultValue: "Globally" })}</span>
                  <p className="text-sm text-muted-foreground">{tr("settings.branding.theme.scope.globalHelp", { defaultValue: "Apply to all users and departments" })}</p>
                </div>
              </Label>
              <Label htmlFor="department"
                className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 p-4 transition-all hover:bg-muted/50 ${
                  config.scope === 'department' ? 'border-primary bg-primary/5' : 'border-border'
                }`}
                style={{ opacity: 0.5, cursor: "not-allowed" }}
                title={comingSoonTitle}
              >
                <RadioGroupItem value="department" id="department" disabled />
                <Building2 className="h-5 w-5 text-muted-foreground" />
                <div className="flex-1">
                  <span className="font-medium">{tr("settings.branding.theme.scope.department", { defaultValue: "Per Department" })}</span>
                  <p className="text-sm text-muted-foreground">{tr("settings.branding.theme.scope.departmentHelp", { defaultValue: "Apply to a specific department only" })}</p>
                </div>
              </Label>
            </RadioGroup>

            {config.scope === 'department' && (
              <div className="ml-10 space-y-2">
                <Label>{tr("settings.branding.theme.selectDepartment", { defaultValue: "Select Department" })}</Label>
                <Select value={config.scopeDepartment}
                  onValueChange={(value) => { setConfig(prev => ({ ...prev, scopeDepartment: value })); markChanged(); }}
                  disabled
                >
                  <SelectTrigger className="w-60 bg-background" style={{ opacity: 0.5, cursor: "not-allowed" }} title={comingSoonTitle}>
                    <SelectValue placeholder={tr("settings.branding.theme.chooseDepartment", { defaultValue: "Choose department" })} />
                  </SelectTrigger>
                  <SelectContent className="bg-card">
                    {departments.map((dept) => (
                      <SelectItem key={dept.value} value={dept.value}>
                        {tr(dept.labelKey, { defaultValue: dept.defaultLabel })}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Branding Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Image className="h-5 w-5" />
            {tr("settings.branding.assets.title", { defaultValue: "Branding Settings" })}
          </CardTitle>
          <CardDescription>{tr("settings.branding.assets.subtitle", { defaultValue: "Upload logos and configure branding assets" })}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-3">
            <Label className="text-base font-medium">{tr("settings.branding.assets.headerLogo", { defaultValue: "Portal Header Logo" })}</Label>
            <p className="text-sm text-muted-foreground">{tr("settings.branding.assets.headerLogoHelp", { defaultValue: "Recommended size: 200×50px. Supports PNG, JPG, SVG." })}</p>
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-48 items-center justify-center rounded-lg border-2 border-dashed border-border bg-muted/30">
                {config.branding.headerLogo ? (
                  <img
                    src={config.branding.headerLogo}
                    alt={tr("settings.branding.assets.headerLogo", { defaultValue: "Portal Header Logo" })}
                    className="max-h-12 max-w-40 object-contain"
                  />
                ) : (
                  <span className="text-xs text-muted-foreground">{tr("settings.branding.assets.noLogo", { defaultValue: "No logo uploaded" })}</span>
                )}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="gap-2" onClick={() => triggerUpload('header')}
                  disabled
                  style={{ opacity: 0.5, cursor: "not-allowed" }}
                  title={comingSoonTitle}
                >
                  <Upload className="h-4 w-4" />{tr("common.upload", { defaultValue: "Upload" })}
                </Button>
                {config.branding.headerLogo && (
                  <Button variant="ghost" size="sm" className="gap-2 text-destructive hover:text-destructive"
                    onClick={() => { setConfig(prev => ({ ...prev, branding: { ...prev.branding, headerLogo: null } })); markChanged(); }}
                    disabled
                    style={{ opacity: 0.5, cursor: "not-allowed" }}
                    title={comingSoonTitle}
                  >
                    <Trash2 className="h-4 w-4" />{tr("common.remove", { defaultValue: "Remove" })}
                  </Button>
                )}
              </div>
            </div>
          </div>

          <Separator />

          <div className="space-y-3">
            <Label className="text-base font-medium">{tr("settings.branding.assets.favicon", { defaultValue: "Favicon" })}</Label>
            <p className="text-sm text-muted-foreground">{tr("settings.branding.assets.faviconHelp", { defaultValue: "Recommended size: 32×32px or 64×64px. Supports ICO, PNG, SVG." })}</p>
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-lg border-2 border-dashed border-border bg-muted/30">
                {config.branding.favicon ? (
                  <img
                    src={config.branding.favicon}
                    alt={tr("settings.branding.assets.favicon", { defaultValue: "Favicon" })}
                    className="max-h-10 max-w-10 object-contain"
                  />
                ) : (
                  <span className="text-[10px] text-muted-foreground text-center">{tr("settings.branding.assets.noFavicon", { defaultValue: "No favicon" })}</span>
                )}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="gap-2" onClick={() => triggerUpload('favicon')}
                  disabled
                  style={{ opacity: 0.5, cursor: "not-allowed" }}
                  title={comingSoonTitle}
                >
                  <Upload className="h-4 w-4" />{tr("common.upload", { defaultValue: "Upload" })}
                </Button>
                {config.branding.favicon && (
                  <Button variant="ghost" size="sm" className="gap-2 text-destructive hover:text-destructive"
                    onClick={() => { setConfig(prev => ({ ...prev, branding: { ...prev.branding, favicon: null } })); markChanged(); }}
                    disabled
                    style={{ opacity: 0.5, cursor: "not-allowed" }}
                    title={comingSoonTitle}
                  >
                    <Trash2 className="h-4 w-4" />{tr("common.remove", { defaultValue: "Remove" })}
                  </Button>
                )}
              </div>
            </div>
          </div>

          <Separator />

          <div className="space-y-3">
            <Label className="text-base font-medium">{tr("settings.branding.assets.footerLogo", { defaultValue: "Footer Logo" })}</Label>
            <p className="text-sm text-muted-foreground">{tr("settings.branding.assets.footerLogoHelp", { defaultValue: "Recommended size: 150×40px. Supports PNG, JPG, SVG." })}</p>
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-48 items-center justify-center rounded-lg border-2 border-dashed border-border bg-muted/30">
                {config.branding.footerLogo ? (
                  <img
                    src={config.branding.footerLogo}
                    alt={tr("settings.branding.assets.footerLogo", { defaultValue: "Footer Logo" })}
                    className="max-h-12 max-w-40 object-contain"
                  />
                ) : (
                  <span className="text-xs text-muted-foreground">{tr("settings.branding.assets.noLogo", { defaultValue: "No logo uploaded" })}</span>
                )}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="gap-2" onClick={() => triggerUpload('footer')}
                  disabled
                  style={{ opacity: 0.5, cursor: "not-allowed" }}
                  title={comingSoonTitle}
                >
                  <Upload className="h-4 w-4" />{tr("common.upload", { defaultValue: "Upload" })}
                </Button>
                {config.branding.footerLogo && (
                  <Button variant="ghost" size="sm" className="gap-2 text-destructive hover:text-destructive"
                    onClick={() => { setConfig(prev => ({ ...prev, branding: { ...prev.branding, footerLogo: null } })); markChanged(); }}
                    disabled
                    style={{ opacity: 0.5, cursor: "not-allowed" }}
                    title={comingSoonTitle}
                  >
                    <Trash2 className="h-4 w-4" />{tr("common.remove", { defaultValue: "Remove" })}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <Dialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
            <Button variant="outline" className="gap-2" onClick={() => setResetDialogOpen(true)}
              disabled
              style={{ opacity: 0.5, cursor: "not-allowed" }}
              title={comingSoonTitle}
            >
              <RotateCcw className="h-4 w-4" />
              {tr("settings.branding.actions.resetToDefault", { defaultValue: "Reset to Default" })}
            </Button>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{tr("settings.branding.resetDialog.title", { defaultValue: "Reset Theme & Branding?" })}</DialogTitle>
                <DialogDescription>
                  {tr("settings.branding.resetDialog.desc", { defaultValue: "This will reset all theme and branding settings to their default values. This action cannot be undone." })}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setResetDialogOpen(false)}
                  disabled
                  style={{ opacity: 0.5, cursor: "not-allowed" }}
                  title={comingSoonTitle}
                >{tr("common.cancel", { defaultValue: "Cancel" })}</Button>
                <Button variant="destructive" onClick={() => {
                  setConfig({
                    themeMode: 'system', scope: 'global', scopeDepartment: '',
                    colors: { primary: '200 98% 39%', secondary: '215 24% 26%' },
                    branding: { headerLogo: null, favicon: null, footerLogo: null },
                  });
                  setHasUnsavedChanges(false);
                  setResetDialogOpen(false);
                  toast({ title: tr("settings.branding.toasts.resetComplete.title", { defaultValue: "Reset complete" }), description: tr("settings.branding.toasts.resetComplete.desc", { defaultValue: "All settings have been reset to defaults." }) });
                }}
                  disabled
                  style={{ opacity: 0.5, cursor: "not-allowed" }}
                  title={comingSoonTitle}
                >{tr("common.reset", { defaultValue: "Reset" })}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          {hasUnsavedChanges && (
            <Button variant="ghost" className="gap-2" onClick={() => setHasUnsavedChanges(false)}
              disabled
              style={{ opacity: 0.5, cursor: "not-allowed" }}
              title={comingSoonTitle}
            >
              {tr("settings.branding.actions.discardChanges", { defaultValue: "Discard Changes" })}
            </Button>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" onClick={() => {
            setHasUnsavedChanges(false);
            toast({ title: tr("settings.branding.toasts.draftSaved.title", { defaultValue: "Draft saved" }), description: tr("settings.branding.toasts.draftSaved.desc", { defaultValue: "Your changes have been saved as a draft." }) });
          }}
            disabled
            style={{ opacity: 0.5, cursor: "not-allowed" }}
            title={comingSoonTitle}
          >
            <Save className="h-4 w-4" />
            {tr("settings.branding.actions.saveDraft", { defaultValue: "Save Draft" })}
          </Button>
          <Button className="gap-2 opacity-50 cursor-not-allowed bg-[var(--brand-primary)]" onClick={() => {
            setHasUnsavedChanges(false);
            toast({ title: tr("settings.branding.toasts.published.title", { defaultValue: "Changes published" }), description: tr("settings.branding.toasts.published.desc", { defaultValue: "Theme and branding changes are now live." }) });
          }}
            disabled
            style={{ opacity: 0.5, cursor: "not-allowed" }}
            title={comingSoonTitle}
          >
            <Send className="h-4 w-4" />
            {tr("common.publish", { defaultValue: "Publish" })}
          </Button>
        </div>
      </div>
      <div className="flex justify-end">
              <Button
                className="gap-2 opacity-50 cursor-not-allowed bg-[var(--brand-primary)]"
                disabled
                style={{ opacity: 0.5, cursor: "not-allowed" }}
                title={comingSoonTitle}
              >
                <Save className="h-4 w-4" />
                {tr("settings.branding.actions.saveBrandingSettings", {
                  defaultValue: "Save Branding Settings",
                })}
              </Button>
            </div>
    </div>
  );
}
