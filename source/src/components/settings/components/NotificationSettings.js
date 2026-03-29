import * as React from 'react';
import { Bell, Mail, Users, MessageSquare, Save } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { useTranslation } from "react-i18next";

export function NotificationSettings({ settings, setSettings }) {
  const { t: tr } = useTranslation();
  const comingSoonTitle = String(
    tr("ppl.registerActivate.modes.comingSoon", { defaultValue: "Coming soon..." })
  ).replace(/\s*(?:\.{3}|…)\s*$/, "");

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            {tr("settings.notifications.title", { defaultValue: "Notification Preferences" })}
          </CardTitle>
          <CardDescription>
            {tr("settings.notifications.subtitle", { defaultValue: "Configure how your organization receives notifications" })}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-muted-foreground" />
              <div>
                <Label>{tr("settings.notifications.email.label", { defaultValue: "Email Notifications" })}</Label>
                <p className="text-sm text-muted-foreground">{tr("settings.notifications.email.help", { defaultValue: "Receive updates via email" })}</p>
              </div>
            </div>
            <div title={comingSoonTitle} style={{ opacity: 0.5, cursor: "not-allowed" }}>
              <Switch
                checked={settings.emailNotifications}
                onCheckedChange={(checked) => setSettings({ ...settings, emailNotifications: checked })}
                disabled
              />
            </div>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Users className="h-5 w-5 text-muted-foreground" />
              <div>
                <Label>
                  {tr("settings.notifications.teams.label", {
                    defaultValue: "Microsoft Teams",
                  })}
                </Label>
                <p className="text-sm text-muted-foreground">{tr("settings.notifications.teams.help", { defaultValue: "Post to Teams channels" })}</p>
              </div>
            </div>
            <div title={comingSoonTitle} style={{ opacity: 0.5, cursor: "not-allowed" }}>
              <Switch
                checked={settings.teamsNotifications}
                onCheckedChange={(checked) => setSettings({ ...settings, teamsNotifications: checked })}
                disabled
              />
            </div>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <MessageSquare className="h-5 w-5 text-muted-foreground" />
              <div>
                <Label>
                  {tr("settings.notifications.slack.label", { defaultValue: "Slack" })}
                </Label>
                <p className="text-sm text-muted-foreground">{tr("settings.notifications.slack.help", { defaultValue: "Post to Slack channels" })}</p>
              </div>
            </div>
            <div title={comingSoonTitle} style={{ opacity: 0.5, cursor: "not-allowed" }}>
              <Switch
                checked={settings.slackNotifications}
                onCheckedChange={(checked) => setSettings({ ...settings, slackNotifications: checked })}
                disabled
              />
            </div>
          </div>
        </CardContent>
      </Card>
      <div className="flex justify-end">
        <Button
          className="gap-2"
          style={{ opacity: 0.5, cursor: "not-allowed" }}
          disabled
          title={comingSoonTitle}
        >
          <Save className="h-4 w-4" />
          {tr("settings.notifications.actions.save", {
            defaultValue: "Save Notification Settings",
          })}
        </Button>
      </div>
    </div>
  );
}
