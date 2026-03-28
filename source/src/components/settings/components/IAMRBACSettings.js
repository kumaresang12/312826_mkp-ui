import * as React from 'react';
import { Shield, Plus, Save } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { useTranslation } from "react-i18next";

export function IAMRBACSettings() {
  const { t: tr } = useTranslation();

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            {tr("settings.iam.title", { defaultValue: "Organization IAM & RBAC" })}
          </CardTitle>
          <CardDescription>
            {tr("settings.iam.subtitle", {
              defaultValue: "Configure organization-level access control and role mappings"
            })}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>
              {tr("settings.iam.identityProvider", { defaultValue: "Identity Provider" })}
            </Label>
            <div title="Coming soon" style={{ opacity: 0.5, cursor: "not-allowed" }}>
              <Select disabled>
                <SelectTrigger className="bg-background">
                  <SelectValue
                    placeholder={tr("settings.iam.selectProvider", { defaultValue: "Select provider" })}
                  />
                </SelectTrigger>
                <SelectContent className="bg-card">
                  <SelectItem value="azure">
                    {tr("settings.iam.providers.azureAd", { defaultValue: "Azure AD" })}
                  </SelectItem>
                  <SelectItem value="okta">
                    {tr("settings.iam.providers.okta", { defaultValue: "Okta" })}
                  </SelectItem>
                  <SelectItem value="google">
                    {tr("settings.iam.providers.googleWorkspace", {
                      defaultValue: "Google Workspace",
                    })}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Separator />

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium text-foreground">
                {tr("settings.iam.roleMappings", { defaultValue: "Organization Role Mappings" })}
              </h4>

              <div title="Coming soon" style={{ opacity: 0.5, cursor: "not-allowed" }}>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1"
                  disabled
                >
                  <Plus className="h-4 w-4" />
                  {tr("settings.iam.addRole", { defaultValue: "Add Role" })}
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              {['engineering', 'Employee', 'consumer', 'Org admin'].map((role) => (
                <div
                  key={role}
                  className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-3"
                >
                  <div className="flex items-center gap-3">
                    <Badge variant="secondary" className="capitalize">
                      {role}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {role === 'Org admin'
                        ? tr("settings.iam.roleDesc.Org admin", { defaultValue: "Full org access" })
                        : role === 'consumer'
                        ? tr("settings.iam.roleDesc.consumer", { defaultValue: "Review & approve assets" })
                        : role === 'engineering'
                        ? tr("settings.iam.roleDesc.engineering", { defaultValue: "Contribute & consume assets" })
                        : tr("settings.iam.roleDesc.employee", { defaultValue: "Consume assets only" })}
                    </span>
                  </div>

                  <div title="Coming soon" style={{ opacity: 0.5, cursor: 'not-allowed' }}>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      disabled
                    >
                      {tr("common.edit", { defaultValue: "Edit" })}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          className="gap-2"
          style={{ opacity: 0.5, cursor: "not-allowed" }}
          disabled
          title="Coming soon"
        >
          <Save className="h-4 w-4" />
          {tr("settings.iam.save", { defaultValue: "Save IAM Settings" })}
        </Button>
      </div>
    </>
  );
}