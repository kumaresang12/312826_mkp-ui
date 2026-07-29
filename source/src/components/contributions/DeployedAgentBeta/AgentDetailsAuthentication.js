import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function AgentDetailsAuthentication({ onBack }) {
  const [agentType, setAgentType] = useState("a2a");
  const [currentStep, setCurrentStep] = useState(1);
  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="text-primary hover:text-primary/80"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <h2 className="text-xl font-semibold">
          Agent details & Authentication
        </h2>
      </div>

      {/* Agent Type */}
      <div>
        <h3 className="text-sm font-medium">
          Agent type
        </h3>

        <p className="text-sm text-muted-foreground mb-4">
          Select the type of agent you are deploying
        </p>

        <div className="flex gap-4">
          <Card
            onClick={() => setAgentType("a2a")}
            className={`cursor-pointer w-[220px] ${
              agentType === "a2a"
                ? "border-primary ring-2 ring-primary/20"
                : ""
            }`}
          >
            <CardContent className="p-4 flex items-start gap-3">
              <input
                type="radio"
                checked={agentType === "a2a"}
                readOnly
              />

              <div>
                <p className="font-medium">
                  A2A agent
                </p>

                <p className="text-xs text-muted-foreground">
                  Agent-to-agent protocol
                </p>
              </div>
            </CardContent>
          </Card>

          <Card
            onClick={() => setAgentType("mcp")}
            className={`cursor-pointer w-[220px] ${
              agentType === "mcp"
                ? "border-primary ring-2 ring-primary/20"
                : ""
            }`}
          >
            <CardContent className="p-4 flex items-start gap-3">
              <input
                type="radio"
                checked={agentType === "mcp"}
                readOnly
              />

              <div>
                <p className="font-medium">
                  MCP wrapped agent
                </p>

                <p className="text-xs text-muted-foreground">
                  Model context protocol
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      {currentStep === 1 && (
  <>
      {/* Progress */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Step 1 Of 3 — Agent Details
        </p>

        <div className="flex items-center gap-2">
          <div className="h-2 w-14 rounded-full bg-primary" />
          <div className="h-2 w-6 rounded-full bg-muted" />
          <div className="h-2 w-2 rounded-full bg-muted" />
        </div>
      </div>

      {/* Form */}
      <Card>
        <CardContent className="p-6 space-y-6">

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="mb-2 block text-sm font-medium">
                Agent ID (slug) *
              </label>

              <Input placeholder="e.g Customer Insights Analyzer" />

              <p className="mt-1 text-xs text-muted-foreground">
                Unique identifier. Lowercase, hyphens only. Used in marketplace URL.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Display Name *
              </label>

              <Input placeholder="e.g. Customer Insights Analyzer" />

              <p className="mt-1 text-xs text-muted-foreground">
                Human readable name in the marketplace.
              </p>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Description *
            </label>

            <Textarea
              rows={4}
              placeholder="Describe what your agent does..."
            />
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="mb-2 block text-sm font-medium">
                Version
              </label>

              <Input placeholder="e.g. 1.1.0" />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Owner Email *
              </label>

              <Input placeholder="teamx-org@gmail.com" />

              <p className="mt-1 text-xs text-muted-foreground">
                Receives token expiry warnings and incident alerts.
              </p>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Agent Base URL *
            </label>

            <Input placeholder="https://agent.team-x.com" />

            <p className="mt-1 text-xs text-muted-foreground">
              Base URL of the agent. The task endpoint path is appended to this.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Task Endpoint Path
            </label>

            <Input placeholder="e.g. /tasks/send (leave blank to call base URL directly)" />

            <p className="mt-1 text-xs text-muted-foreground">
              Optional path appended to the base URL when running the agent - e.g. /tasks/send, /api/v1/chat, /analyze. Leave blank to post directly to base URL.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Health Check URL *
            </label>

            <Input placeholder="https://agent.team-x.com/health" />

            <p className="mt-1 text-xs text-muted-foreground">
              Platform polls this to track uptime. Leave blank to skip.
            </p>
          </div>

        </CardContent>
      </Card>

      {/* Footer */}
      <div className="flex justify-end">
        <Button
  className="riai-button-color"
  onClick={() => setCurrentStep(2)}
>
  Continue →
</Button>
        
      </div>
      {/* Existing Agent Details UI */}
  </>
)}
{currentStep === 2 && (
  <>
    {/* Step Header */}
    <div className="flex items-center justify-between">
      <p className="text-sm text-muted-foreground">
        Step 2 Of 3 — Tell the platform how to Authenticate when calling code compliance 3.
      </p>

      <div className="flex items-center gap-2">
        <div className="h-2 w-8 rounded-full bg-primary" />
        <div className="h-2 w-16 rounded-full bg-primary" />
        <div className="h-2 w-2 rounded-full bg-muted" />
      </div>
    </div>

    <Card>
      <CardContent className="p-6 space-y-6">

        {/* Warning Banner */}

        <div className="rounded-lg border border-orange-200 bg-orange-50 p-5">
          <p className="font-medium text-orange-700">
            Action required before filling this form
          </p>

          <p className="mt-2 text-sm text-muted-foreground">
            Register the following redirect URI in your auth server before
            submitting. The OAuth flow will fail if this URI is not whitelisted.
          </p>

          <div className="mt-4 flex items-center justify-between rounded-lg bg-slate-950 px-4 py-3">
            <code className="text-sm text-emerald-400">
              http://localhost:8080/oauth/callback
            </code>

            <Button variant="secondary" size="sm">
              Copy Code
            </Button>
          </div>

          <p className="mt-3 text-xs text-muted-foreground">
            In Keycloak Client → Valid Redirect URIs | Azure App Registration →
            Authentication → Redirect URIs | GitHub OAuth App → Callback URL |
            Okta → Application → Sign in redirect URIs
          </p>
        </div>

        {/* Authentication Type */}

        <div className="flex gap-8">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="authType"
              defaultChecked
            />
            Authorization Code (user must log in)
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="authType"
            />
            Client Credentials (service account)
          </label>
        </div>

        {/* Row 1 */}

        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="mb-2 block text-sm font-medium">
              Client ID *
            </label>

            <Input placeholder="abc123-platform-client" />

            <p className="mt-2 text-xs text-muted-foreground">
              Created when you registered the platform as an OAuth client in
              your auth server.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Client Secret *
            </label>

            <div className="relative">
              <Input
                type="password"
                placeholder="Paste your client secret here"
              />

              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-2 top-1/2 -translate-y-1/2"
              >
                Show
              </Button>
            </div>

            <p className="mt-2 text-xs text-muted-foreground">
              Click Show to reveal the field so you can paste freely, then hide
              again.
            </p>
          </div>
        </div>

        {/* Token URL */}

        <div>
          <label className="mb-2 block text-sm font-medium">
            Token URL *
          </label>

          <Input placeholder="https://auth.team-x.com/oauth/token" />

          <p className="mt-2 text-xs text-muted-foreground">
            Platform calls this to exchange auth codes or refresh tokens for
            access tokens.
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Mock Server: http://localhost:8000/mock-auth/token
          </p>
        </div>

        {/* Authorize URL */}

        <div>
          <label className="mb-2 block text-sm font-medium">
            Authorize URL *
          </label>

          <Input placeholder="https://auth.team-x.com/oauth/authorize" />

          <p className="mt-2 text-xs text-muted-foreground">
            Platform redirects users here to sign in and grant consent.
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Mock Server: http://localhost:8000/mock-auth/authorize
          </p>
        </div>

        {/* Row 2 */}

        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="mb-2 block text-sm font-medium">
              Scopes
            </label>

            <Input placeholder="finance:read reports:write" />

            <p className="mt-2 text-xs text-muted-foreground">
              Space-separated. Requested during user consent.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Refresh Token TTL (days)
            </label>

            <Input placeholder="90" />

            <p className="mt-2 text-xs text-muted-foreground">
              Platform sends re-auth email 14 days before expiry.
            </p>
          </div>
        </div>

      </CardContent>
    </Card>

    {/* Footer */}

    <div className="flex justify-between">
      <Button
        variant="outline"
        onClick={() => setCurrentStep(1)}
      >
        ← Back
      </Button>

      <Button
        className="riai-button-color"
        onClick={() => setCurrentStep(3)}
      >
        Get Consent →
      </Button>
    </div>
  </>
)}
    </div>
  );
}