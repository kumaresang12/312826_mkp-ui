import * as React from 'react';
import { useState } from 'react';
import { 
  PanelLeft, GripVertical, Briefcase, Bot, Factory, Cpu, LayoutDashboard, Plus,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { useTranslation } from "react-i18next";

const navIconMap = {
  LayoutDashboard, Bot, Briefcase, Factory, Cpu,
};

export function NavigationSettings({ tenantName = 'PPL Electric' }) {
  const { t: tr } = useTranslation();
  const [navItems, setNavItems] = useState([
    { key: 'marketplace', label: 'Marketplace', icon: 'LayoutDashboard', enabled: true },
    { key: 'my-agents', label: 'My Agents', icon: 'Bot', enabled: true },
    { key: 'functions', label: 'Functions Section', icon: 'Briefcase', enabled: true },
    { key: 'systems', label: 'Systems Section', icon: 'Cpu', enabled: true },
    { key: 'service-areas', label: 'Service Areas Section', icon: 'Factory', enabled: true },
  ]);

  const toggleNavItem = (key) => {
    setNavItems(prev => prev.map(item => item.key === key ? { ...item, enabled: !item.enabled } : item));
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PanelLeft className="h-5 w-5" />
            {tr("settings.navigation.title", { defaultValue: "Navigation Pane Configuration" })}
          </CardTitle>
          <CardDescription>
            {tr("settings.navigation.subtitle", {
              defaultValue: "Control which sections and links appear in the {{tenant}} marketplace sidebar",
              tenant: tenantName,
            })}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            {navItems.map((item) => {
              const IconComp = navIconMap[item.icon] || Briefcase;
              return (
                <div key={item.key}
                  className={`flex items-center justify-between p-3.5 rounded-xl border transition-colors ${
                    item.enabled ? 'border-primary/30 bg-primary/5' : 'border-border bg-muted/20 opacity-60'
                  }`}>
                  <div className="flex items-center gap-3">
                    <GripVertical className="h-4 w-4 text-muted-foreground/50 cursor-grab" />
                    <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                      <IconComp className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {tr(`settings.navigation.items.${item.key}.label`, { defaultValue: item.label })}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {item.key === 'marketplace' ? tr("settings.navigation.items.marketplace.help", { defaultValue: "Main marketplace landing page" }) :
                         item.key === 'my-agents' ? tr("settings.navigation.items.my-agents.help", { defaultValue: "User's deployed agents dashboard" }) :
                         item.key === 'functions' ? tr("settings.navigation.items.functions.help", { defaultValue: "Department filter sidebar section" }) :
                         item.key === 'systems' ? tr("settings.navigation.items.systems.help", { defaultValue: "Enterprise systems filter section" }) :
                         tr("settings.navigation.items.service-areas.help", { defaultValue: "Service area filter section" })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {item.key === 'marketplace' ? (
                      <Badge variant="secondary" className="text-[10px]">{tr("settings.navigation.alwaysVisible", { defaultValue: "Always visible" })}</Badge>
                    ) : (
                      <Switch checked={item.enabled} onCheckedChange={() => toggleNavItem(item.key)} />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <Separator />

          <div className="space-y-3">
            <Label className="text-sm font-medium">{tr("settings.navigation.behavior.title", { defaultValue: "Sidebar Behavior" })}</Label>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center justify-between p-3 rounded-lg border border-border">
                <div>
                  <p className="text-xs font-medium text-foreground">{tr("settings.navigation.behavior.defaultCollapsed.title", { defaultValue: "Default Collapsed" })}</p>
                  <p className="text-[10px] text-muted-foreground">{tr("settings.navigation.behavior.defaultCollapsed.help", { defaultValue: "Start with sidebar minimized" })}</p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg border border-border">
                <div>
                  <p className="text-xs font-medium text-foreground">{tr("settings.navigation.behavior.showDeptCounts.title", { defaultValue: "Show Department Counts" })}</p>
                  <p className="text-[10px] text-muted-foreground">{tr("settings.navigation.behavior.showDeptCounts.help", { defaultValue: "Display agent count per dept" })}</p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg border border-border">
                <div>
                  <p className="text-xs font-medium text-foreground">{tr("settings.navigation.behavior.collapsibleSections.title", { defaultValue: "Collapsible Sections" })}</p>
                  <p className="text-[10px] text-muted-foreground">{tr("settings.navigation.behavior.collapsibleSections.help", { defaultValue: "Allow section expand/collapse" })}</p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg border border-border">
                <div>
                  <p className="text-xs font-medium text-foreground">{tr("settings.navigation.behavior.showBrand.title", { defaultValue: "Show Brand Label" })}</p>
                  <p className="text-[10px] text-muted-foreground">{tr("settings.navigation.behavior.showBrand.help", { defaultValue: "Display org name in sidebar" })}</p>
                </div>
                <Switch defaultChecked />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
