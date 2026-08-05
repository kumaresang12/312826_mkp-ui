import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronRight, Info,Check,} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function AgentDetailsAuthentication({
  onBack,
  onRedirectSetup,
  manifestData
}) {
  //const [agentType, setAgentType] = useState("a2a");
  const [currentStep, setCurrentStep] = useState(1);
  //const [showSuccess, setShowSuccess] = useState(false);
  const [authType, setAuthType] = useState("authorization");
  const [oauthOption, setOauthOption] = useState("userToken");
  const [a2aVersion, setA2AVersion] = useState("");
  const [customHeaders, setCustomHeaders] = useState([
    { key: "", value: "" },
  ]);
  //const [showAuthorizePopup, setShowAuthorizePopup] = useState(false);
  const [isClientDeployable, setIsClientDeployable] = useState("");
  const [agentDetails, setAgentDetails] = useState({
    agentName: "",
    version: "",
    description: "",
    contributorId: "",
    secondaryContributorId: "",
    agentUrl: "",
    agentCardUrl: "",
  });
  useEffect(() => {
    if (!manifestData) return;

    setAgentDetails({
      agentName: manifestData.agentName || "",
      version: manifestData.version || "",
      description: manifestData.description || "",
      contributorId: manifestData.contributorId || "",
      secondaryContributorId: manifestData.secondaryContributorId || "",
      agentUrl: manifestData.agentUrl || "",
      agentCardUrl: manifestData.agentCardUrl || "",
    });
  }, [manifestData]);
  {/*const handleAuthorize = () => {
    setShowSuccess(true);

    setTimeout(() => {
      onBack?.();
    }, 1500);
  };*/}       
  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      <div className="mb-6 border-b pb-4">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-[#70757F]">
            Register and Activate
          </span>
          <ChevronRight className="h-4 w-4 text-[#B7BDC6]" />
          <button
            type="button"
            className="
              cursor-pointer
              text-[#70757F]
              hover:text-[#23867F]
              hover:underline
            "
            onClick={() => {
              window.history.back();
            }}
          >
            Deployed Agent
          </button>

          <ChevronRight className="h-4 w-4 text-[#B7BDC6]" />
          <span className="font-medium text-[#23867F]">
            Agent Details & Authentication
          </span>
        </div>
        </div>
      <div className="grid grid-cols-[240px_1fr] gap-8">
        <div>
          <h2 className="text-[18px] font-semibold text-[#1F2937]">
            Agent Details & Authentication
          </h2>
          <p className="mt-2 text-sm text-[#6B7280]">
            Configure primary endpoints,
            credentials and authentication types.
          </p>
          <div className="mt-4 flex items-center gap-1">
            <Info className="h-4 w-4 text-[#23867F]" />
            <span className="text-sm font-medium text-[#23867F]">
              Authentication Guidelines
            </span>
          </div>
        </div>
        <div>
          {currentStep === 1 && (
          <> 
            {/* Form */}
            <h3 className="mb-4 text-[18px] font-semibold text-[#111827]">
              A2A Agent
            </h3>
            <Card className="rounded-xl border border-[#E5E7EB] shadow-none">
              <CardContent className="p-6 space-y-6">
                <div className="mb-8 flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-[18px] font-semibold text-[#111827]">
                        Add Agent Details
                      </h3>
                      <Info
                        className="h-4 w-4 text-[#9CA3AF]"
                        strokeWidth={2}
                      />
                    </div>
                    <p className="mt-1 text-sm text-[#6B7280]">
                      Provide basic agent details and the base url
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-[#374151]">
                      Step 1 of 3
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="flex h-6 w-6 items-center justify-center rounded-full border border-[#2F8C83]">
                        <div className="h-3 w-3 rounded-full bg-[#2F8C83]" />
                      </div>
                      <div className="flex h-6 w-6 items-center justify-center rounded-full border border-[#D1D5DB]">
                        <div className="h-2.5 w-2.5 rounded-full bg-[#D1D5DB]" />
                      </div>
                      <div className="flex h-6 w-6 items-center justify-center rounded-full border border-[#D1D5DB]">
                        <div className="h-2.5 w-2.5 rounded-full bg-[#D1D5DB]" />
                      </div>
                    </div>
                  </div>
                </div>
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
                {/*<div>
                  <label className="mb-2 block text-sm font-medium">
                    Agent Name *
                  </label>
                  <Input
                    value={agentDetails.agentName}
                    onChange={(e) =>
                      setAgentDetails(prev => ({
                        ...prev,
                        agentName: e.target.value
                      }))
                    }
                    placeholder="e.g Customer Insights Analyzer"
                  />
                </div>*/}
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                    Agent Name *
                  </label>
                  <Input
                    value={agentDetails.agentName}
                    onChange={(e) =>
                      setAgentDetails(prev => ({
                        ...prev,
                        agentName: e.target.value
                      }))
                    }
                    placeholder="e.g Customer Insights Analyzer"
                  />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Version *
                    </label>
                    <Input placeholder="e.g 1.10" value="1.0.0" />
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Description *
                  </label>
                  <Textarea
                    rows={4}
                    value={agentDetails.description}
                    onChange={(e) =>
                      setAgentDetails(prev => ({
                        ...prev,
                        description: e.target.value
                      }))
                    }
                    placeholder="Describe what your agent does..."
                  />
                </div>
                <div className="space-y-2">
                  <label className="mb-2 block text-sm font-medium">
                    A2A Version *
                  </label>

                  <Select
                    value={a2aVersion}
                    onValueChange={(value) => setA2AVersion(value)}
                  >
                    <SelectTrigger className="w-full bg-background">
                      <SelectValue placeholder="Select A2A Version" />
                    </SelectTrigger>

                    <SelectContent className="bg-card">
                      <SelectItem value="v0.3">v0.3</SelectItem>
                      <SelectItem value="v1.0">v1.0</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="mb-2 block text-sm font-medium">
                    Is it Client Deployable? *
                  </label>
                  <Select
                    value={isClientDeployable}
                    onValueChange={(value) => setIsClientDeployable(value)}
                  >
                    <SelectTrigger className="bg-background w-full">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent className="bg-card">
                      <SelectItem value="yes">Yes</SelectItem>
                      <SelectItem value="no">No</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Contributor ID *
                    </label>
                    <Input
                      value={agentDetails.contributorId}
                      onChange={(e) =>
                        setAgentDetails(prev => ({
                          ...prev,
                          contributorId: e.target.value
                        }))
                      }
                      placeholder="teamx-org@gmail.com"
                    />
                    <p className="mt-1 text-xs text-muted-foreground">
                      Receives token expiry warnings and incident alerts.
                    </p>
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Secondary Contributor ID*
                    </label>
                    <Input
                      value={agentDetails.secondaryContributorId}
                      onChange={(e) =>
                        setAgentDetails((prev) => ({
                        ...prev,
                        secondaryContributorId: e.target.value,
                        }))
                      }
                      placeholder="teamx-org@gmail.com"
                    />
                    <p className="mt-1 text-xs text-muted-foreground">
                      Receives token expiry warnings and incident alerts.
                    </p>
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Agent URL *
                  </label>
                  <Input
                    value={agentDetails.agentUrl}
                    onChange={(e) =>
                      setAgentDetails((prev) => ({
                        ...prev,
                        agentUrl: e.target.value,
                      }))
                    }
                    placeholder="https://agent.team-x.com"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    Base URL of the agent. The task endpoint path is appended to this.
                  </p>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Agent Card URL *
                  </label>
                  <Input
                    value={agentDetails.agentCardUrl}
                    onChange={(e) =>
                      setAgentDetails((prev) => ({
                        ...prev,
                        agentCardUrl: e.target.value,
                      }))
                    }
                    placeholder="e.g. https://agent.team-x.com/card"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    URL of the agent card.
                  </p>
                </div>
              </CardContent>
            </Card>
            <div className="mt-6 flex justify-end gap-3 border-t pt-5">
              <Button
                variant="outline"
                className="
                  border-[#D1D5DB]
                  bg-white
                  text-[#374151]
                  hover:bg-[#2F8C83]
                  hover:text-white
                  hover:border-[#2F8C83]
                "
                onClick={onBack}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
              <Button
                variant="outline"
                className="
                  border-[#8CC8C2]
                  bg-white
                  text-[#374151]
                  hover:bg-[#2F8C83]
                  hover:text-white
                  hover:border-[#2F8C83]
                "
                onClick={() => setCurrentStep(2)}
              >
                Configure Authentication
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
            {/* Existing Agent Details UI */}
            </>
          )}
          {currentStep === 2 && (
            <>
            <h3 className="mb-4 text-[18px] font-semibold text-[#111827]">
              A2A Agent
            </h3>
              {/* Step Header */}
              <Card className="rounded-xl border border-[#E5E7EB] shadow-none">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-6">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-[18px] font-semibold text-[#111827]">
                          Configure Authentication
                        </h3>
                        <Info className="h-4 w-4 text-[#9CA3AF]" />
                      </div>
                      <p className="text-sm text-[#6B7280]">
                        Tell the platform how to authenticate when calling Code Compliance 3.
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium">
                        Step 2 of 3
                      </span>
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2F8C83] text-white text-[12px] font-bold">
                        <Check className="h-3.5 w-3.5 text-white"strokeWidth={3}/>
                      </div>
                      <div className="flex h-6 w-6 items-center justify-center rounded-full border border-[#2F8C83]">
                        <div className="h-3 w-3 rounded-full bg-[#2F8C83]" />
                      </div>
                      <div className="flex h-6 w-6 items-center justify-center rounded-full border border-[#D1D5DB]">
                        <div className="h-2.5 w-2.5 rounded-full bg-[#D1D5DB]" />
                      </div>
                    </div>
                  </div>
                  {/* Authentication Type */}
                  <div className="rounded-xl border border-[#E5E7EB] overflow-hidden bg-white">
                    {/* API Key */}
                    <div className="border-b">
                    <label className="flex cursor-pointer items-start gap-3 p-5">
                      <input
                        type="radio"
                        name="authType"
                        checked={authType === "apiKey"}
                        onChange={() => setAuthType("apiKey")}
                        className="mt-1 h-4 w-4 accent-[#2F8C83] cursor-pointer"
                      />
                      <div>
                        <p className="font-semibold text-[#303030]">
                          API key
                        </p>
                        <p className="mt-1 text-xs text-[#7A7A7A]">
                          Mark the gateway as Failed and halt journey execution.
                        </p>
                      </div>
                    </label>
                    {authType === "apiKey" && (
    <div className="px-5 pb-5">
      <div className="rounded-xl border-[#E5E7EB] bg-white p-5">
        <div>
<label className="mb-2 block text-sm font-medium">
API Key *
</label>
<Input
placeholder="Enter API key"
/>
</div>
        <div className="mt-6 grid grid-cols-2 gap-4">
          <div>
            <label className="mb-2 block text-sm font-medium">
              Header
            </label>
            <Input value="Authorization" readOnly />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Env Key *
            </label>
            <Input placeholder="Enter Env Key" />
          </div>
        </div>

        <div className="mt-6">
  <label className="mb-3 block text-sm font-medium">
    Custom Headers
  </label>

  {customHeaders.map((header, index) => (
    <div
  key={index}
  className="mb-3 flex w-full items-center gap-4"
>
      <Input
        placeholder="Key"
        value={header.key}
        onChange={(e) => {
          const updated = [...customHeaders];
          updated[index].key = e.target.value;
          setCustomHeaders(updated);
        }}
        className="w-[220px] shrink-0"
      />

      <Input
        placeholder="Value"
        value={header.value}
        onChange={(e) => {
          const updated = [...customHeaders];
          updated[index].value = e.target.value;
          setCustomHeaders(updated);
        }}
        className="flex-1 min-w-0"
      />

      {index > 0 && (
        <Button
  type="button"
  variant="ghost"
  className="
    shrink-0
    whitespace-nowrap
    px-0
    text-red-500
    hover:bg-transparent
    hover:text-red-600
    hover:underline
  "
  onClick={() =>
    setCustomHeaders(
      customHeaders.filter((_, i) => i !== index)
    )
  }
>
  Remove
</Button>
      )}
    </div>
  ))}

  <Button
  type="button"
  variant="ghost"
  className="
    mt-2
    px-0
    text-[#23867F]
    font-semibold
    hover:bg-transparent
    hover:text-[#23867F]
    hover:underline
  "
  onClick={() =>
    setCustomHeaders([
      ...customHeaders,
      { key: "", value: "" }
    ])
  }
>
  + Add Row
</Button>
</div>

      </div>
    </div>
  )}
  </div>
                    {/* Bearer */}
                    <div className="border-b">
  <label className="flex cursor-pointer items-start gap-3 p-5">
    <input
      type="radio"
      name="authType"
      checked={authType === "bearer"}
      onChange={() => setAuthType("bearer")}
      className="mt-1 h-4 w-4 accent-[#2F8C83]"
    />

    <div>
      <p className="font-semibold text-[#303030]">
        Bearer
      </p>

      <p className="mt-1 text-xs text-[#7A7A7A]">
        Mark the gateway as Failed and halt journey execution.
      </p>
    </div>
  </label>

  {authType === "bearer" && (
    <div className="px-5 pb-5">
      <div className="rounded-xl border-[#E5E7EB] bg-white p-5">

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="mb-2 block text-sm font-medium">
              Header
            </label>
            <Input value="Authorization" readOnly />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Prefix
            </label>
            <Input value="Bearer" readOnly />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Env Key *
            </label>
            <Input placeholder="Enter Env Key" />
          </div>
        </div>

        <div className="mt-6">
  <label className="mb-3 block text-sm font-medium">
    Custom Headers
  </label>

  {customHeaders.map((header, index) => (
    <div
      key={index}
      className="mb-3 flex items-start gap-3"
    >
      <Input
        placeholder="Key"
        value={header.key}
        onChange={(e) => {
          const updated = [...customHeaders];
          updated[index].key = e.target.value;
          setCustomHeaders(updated);
        }}
        className="w-[220px] shrink-0"
      />

      <Input
        placeholder="Value"
        value={header.value}
        onChange={(e) => {
          const updated = [...customHeaders];
          updated[index].value = e.target.value;
          setCustomHeaders(updated);
        }}
        className="flex-1 min-w-0"
      />

      {index > 0 && (
        <Button
  type="button"
  variant="ghost"
  className="
    shrink-0
    whitespace-nowrap
    px-0
    text-red-500
    hover:bg-transparent
    hover:text-red-600
    hover:underline
  "
  onClick={() =>
    setCustomHeaders(
      customHeaders.filter((_, i) => i !== index)
    )
  }
>
  Remove
</Button>
      )}
    </div>
  ))}

  <Button
  type="button"
  variant="ghost"
  className="
    mt-2
    px-0
    text-[#23867F]
    font-semibold
    hover:bg-transparent
    hover:text-[#23867F]
    hover:underline
  "
  onClick={() =>
    setCustomHeaders([
      ...customHeaders,
      { key: "", value: "" }
    ])
  }
>
  + Add Row
</Button>
</div>

      </div>
    </div>
  )}
</div>
                    {/* JWT */}
                    <div className="border-b">
                    <label className="flex cursor-pointer items-start gap-3 p-5">
                      <input
                        type="radio"
                        name="authType"
                        checked={authType === "jwt"}
                        onChange={() => setAuthType("jwt")}
                        className="mt-1 h-4 w-4 accent-[#2F8C83] cursor-pointer"
                      />
                      <div>
                        <p className="font-semibold text-[#303030]">
                          JWT
                        </p>
                        <p className="mt-1 text-xs text-[#7A7A7A]">
                          Mark the gateway as Failed and halt journey execution.
                        </p>
                      </div>
                    </label>
                    {authType === "jwt" && (
    <div className="px-5 pb-5">
      <div className="rounded-xl border-[#E5E7EB] bg-white p-5">

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="mb-2 block text-sm font-medium">
              Header
            </label>
            <Input value="Authorization" readOnly />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Prefix
            </label>
            <Input value="Bearer" readOnly />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Env Key *
            </label>
            <Input placeholder="Enter Env Key" />
          </div>
        </div>

        <div className="mt-6">
  <label className="mb-3 block text-sm font-medium">
    Custom Headers
  </label>

  {customHeaders.map((header, index) => (
    <div
      key={index}
      className="mb-3 flex items-start gap-3"
    >
      <Input
        placeholder="Key"
        value={header.key}
        onChange={(e) => {
          const updated = [...customHeaders];
          updated[index].key = e.target.value;
          setCustomHeaders(updated);
        }}
        className="w-[220px] shrink-0"
      />

      <Input
        placeholder="Value"
        value={header.value}
        onChange={(e) => {
          const updated = [...customHeaders];
          updated[index].value = e.target.value;
          setCustomHeaders(updated);
        }}
        className="flex-1 min-w-0"
      />

      {index > 0 && (
        <Button
  type="button"
  variant="ghost"
  className="
    shrink-0
    whitespace-nowrap
    px-0
    text-red-500
    hover:bg-transparent
    hover:text-red-600
    hover:underline
  "
  onClick={() =>
    setCustomHeaders(
      customHeaders.filter((_, i) => i !== index)
    )
  }
>
  Remove
</Button>
      )}
    </div>
  ))}

  <Button
  type="button"
  variant="ghost"
  className="
    mt-2
    px-0
    text-[#23867F]
    font-semibold
    hover:bg-transparent
    hover:text-[#23867F]
    hover:underline
  "
  onClick={() =>
    setCustomHeaders([
      ...customHeaders,
      { key: "", value: "" }
    ])
  }
>
  + Add Row
</Button>
</div>

      </div>
    </div>
  )}
                    </div>
                    {/* OAuth */}
                    {/* OAuth */}
<div>
  <label className="flex cursor-pointer items-start gap-3 p-5">
    <input
      type="radio"
      name="authType"
      checked={authType === "oauth"}
      onChange={() => setAuthType("oauth")}
      className="mt-1 h-4 w-4 accent-[#2F8C83]"
    />

    <div>
      <p className="font-semibold text-[#303030]">
        OAuth
      </p>

      <p className="mt-1 text-xs text-[#7A7A7A]">
        Mark the gateway as Failed and halt journey execution.
      </p>
    </div>
  </label>

  {authType === "oauth" && (
    <div className="px-5 pb-5">
      <div className="flex w-full gap-4 mb-6">

<label className="flex flex-1 items-center gap-2 cursor-pointer">
      <input
      type="radio"
      name="oauthOption"
      checked={oauthOption === "userToken"}
      onChange={() => setOauthOption("userToken")}
      className="h-4 w-4 accent-[#2F8C83]"
    />
    <span className="text-sm font-medium text-[#374151]">
  User Token
</span>
  </label>

<label className="flex flex-1 items-center gap-2 cursor-pointer">
      <input
      type="radio"
      name="oauthOption"
      checked={oauthOption === "serviceAccount"}
      onChange={() => setOauthOption("serviceAccount")}
      className="h-4 w-4 accent-[#2F8C83]"
    />
    <span className="text-sm font-medium text-[#374151]">
  Service Account
</span>
  </label>

<label className="flex flex-1 items-center gap-2 cursor-pointer">
    <input
      type="radio"
      name="oauthOption"
      checked={oauthOption === "both"}
      onChange={() => setOauthOption("both")}
      className="h-4 w-4 accent-[#2F8C83]"
    />
    <span className="text-sm font-medium text-[#374151]">
  Both
</span>
  </label>

</div>
{oauthOption === "userToken" && (
  <div className="mt-6 grid grid-cols-2 gap-4">

    <div>
      <label className="mb-2 block text-sm font-medium">
        Client ID
      </label>
      <Input />
    </div>

    <div>
      <label className="mb-2 block text-sm font-medium">
        Client Secret
      </label>
      <Input />
    </div>

    <div>
      <label className="mb-2 block text-sm font-medium">
        Client Scope
      </label>
      <Input />
    </div>

    <div>
      <label className="mb-2 block text-sm font-medium">
        Authorization Endpoint
      </label>
      <Input />
    </div>

    <div>
      <label className="mb-2 block text-sm font-medium">
         Issuer URL
      </label>
      <Input />
    </div>

    <div>
      <label className="mb-2 block text-sm font-medium">
         Token URL     
      </label>
      <Input />
    </div>

    <div className="col-span-2">
  <label className="mb-2 block text-sm font-medium">
    Token Introspection URL
  </label>

  <Input className="w-full" />
</div>


  </div>
)}
{oauthOption === "serviceAccount" && (
  <div className="mt-6 grid grid-cols-2 gap-4">

    <div>
      <label className="mb-2 block text-sm font-medium">
        Client ID
      </label>
      <Input />
    </div>

    <div>
      <label className="mb-2 block text-sm font-medium">
        Client Secret
      </label>
      <Input />
    </div>

    <div>
      <label className="mb-2 block text-sm font-medium">
        Client Scope
      </label>
      <Input />
    </div>

    <div>
      <label className="mb-2 block text-sm font-medium">
        Token URL
      </label>
      <Input />
    </div>

  </div>
)}
{oauthOption === "both" && (
  <div className="mt-6 grid grid-cols-2 gap-4">

    <div>
      <label className="mb-2 block text-sm font-medium">
        Client ID
      </label>
      <Input />
    </div>

    <div>
      <label className="mb-2 block text-sm font-medium">
        CLient Secret
      </label>
      <Input />
    </div>

    <div>
      <label className="mb-2 block text-sm font-medium">
        Client Scope
      </label>
      <Input />
    </div>

    <div>
      <label className="mb-2 block text-sm font-medium">
        Authorization Endpoint
      </label>
      <Input />
    </div>

    <div>
      <label className="mb-2 block text-sm font-medium">
        Issuer URL
      </label>
      <Input />
    </div>

    <div>
      <label className="mb-2 block text-sm font-medium">
        Token URL
      </label>
      <Input />
    </div>

    <div className="col-span-2">
  <label className="mb-2 block text-sm font-medium">
    Token Introspection URL
  </label>

  <Input className="w-full" />
</div>


  </div>
)}
    </div>
  )}
</div>
                  </div>
                </CardContent>
              </Card>
              <div className="mt-10 flex justify-end gap-3 border-t pt-6">
                <Button
                  variant="outline"
                  onClick={() => setCurrentStep(1)}
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back
                </Button>
                <Button
  className="bg-[#2F8C83] text-white hover:bg-[#26766F]"
  onClick={() => onRedirectSetup?.()}
>
  Redirect Setup
  <ArrowRight className="ml-2 h-4 w-4" />
</Button>
              </div>
            </>
          )}
        </div>
      </div>
    {/*<Dialog
  open={showAuthorizePopup}
  onOpenChange={setShowAuthorizePopup}
>
  <DialogContent
  className="max-w-xl rounded-3xl"
  onPointerDownOutside={(e) => e.preventDefault()}
  onInteractOutside={(e) => e.preventDefault()}
>
    <DialogHeader>
      <DialogTitle className="text-3xl font-semibold">
        Authorization Successful
      </DialogTitle>

      <DialogDescription className="pt-4 text-lg text-slate-500">
        Your deployed agent has been authorized successfully.
      </DialogDescription>
    </DialogHeader>

    <DialogFooter className="mt-8 flex justify-end gap-3">
      <Button
        variant="outline"
        onClick={() => {
          setShowAuthorizePopup(false);
        }}
      >
        Cancel
      </Button>

      <Button
  className="bg-indigo-600 hover:bg-indigo-700"
  onClick={() => {
    setShowAuthorizePopup(false);

    onBack?.();
  }}
>
  Continue
</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>*/}
    </div>
  );
}