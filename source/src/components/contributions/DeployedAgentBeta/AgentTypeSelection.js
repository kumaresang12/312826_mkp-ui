import { ChevronRight, Info, Layers2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function AgentTypeSelection({
  onBack,
  onSelectAgent,
}) {
  return (
    <div className="px-8 py-6">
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
            onClick={onBack}
          >
            Deployed Agent
          </button>

          <ChevronRight className="h-4 w-4 text-[#B7BDC6]" />

          <span className="font-medium text-[#23867F]">
            Agent Details & Authentication
          </span>
        </div>
      </div>

      <div className="grid grid-cols-[220px_1fr] gap-10">
        {/* Left Column */}
        <div>
          <h2 className="text-2xl font-semibold">
            Agent Details & Authentication
          </h2>

          <p className="mt-2 text-sm text-[#6B7280]">
            Configure primary endpoints, credentials and authentication types.
          </p>

          <div className="mt-4 flex cursor-pointer items-center gap-1">
            <Info
              className="h-4 w-4 text-[#23867F]"
              strokeWidth={2}
            />

            <span className="text-sm font-medium text-[#23867F]">
              What is Agent type?
            </span>
          </div>
        </div>

        {/* Right Column */}
        <div>
          <div className="mb-6">
            <h3 className="font-semibold">
              Agent Type
            </h3>

            <p className="text-sm text-[#6B7280]">
              Choose the agent type to configure your agent
            </p>
          </div>

          {/* A2A */}
          <Card className="mb-4 p-6">
            <div className="flex justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md border border-[#D9DDE3] bg-[#F7F7F8]">
                    <Layers2
                      className="h-4 w-4 text-[#4B5563]"
                      strokeWidth={2}
                    />
                  </div>

                  <h4 className="font-semibold">
                    A2A Agent
                  </h4>
                </div>

                <p className="mt-2 text-sm text-[#6B7280]">
                  Independent agent endpoint exposed through Agent-to-Agent
                  (A2A) protocol.
                </p>

                <div className="mt-4">
                  <p className="text-sm font-medium">
                    Required Details
                  </p>

                  <ul className="mt-2 list-disc pl-5 text-sm text-[#6B7280]">
                    <li>Agent Details</li>
                    <li>Authentication</li>
                    <li>Consent</li>
                  </ul>
                </div>
              </div>

              <div className="flex items-end">
                <Button
                  variant="outline"
                  className="border-[#8CC8C2]"
                  onClick={() => onSelectAgent?.("a2a")}
                >
                  Choose
                </Button>
              </div>
            </div>
          </Card>

          {/* MCP */}
          <Card className="p-6">
            <div className="flex justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md border border-[#D9DDE3] bg-[#F7F7F8]">
                    <Layers2
                      className="h-4 w-4 text-[#4B5563]"
                      strokeWidth={2}
                    />
                  </div>

                  <h4 className="font-semibold">
                    MCP Wrapped Agent
                  </h4>
                </div>

                <p className="mt-2 text-sm text-[#6B7280]">
                  Expose an MCP server as a marketplace-ready agent using
                  Model Context Protocol (MCP).
                </p>

                <div className="mt-4">
                  <p className="text-sm font-medium">
                    Required Details
                  </p>

                  <ul className="mt-2 list-disc pl-5 text-sm text-[#6B7280]">
                    <li>MCP server details</li>
                    <li>Available tools & capabilities</li>
                    <li>Consent</li>
                  </ul>
                </div>
              </div>

              <div className="flex items-end">
                <Button
                  variant="outline"
                  className="border-[#8CC8C2]"
                  onClick={() => onSelectAgent?.("mcp")}
                >
                  Choose
                </Button>
              </div>
            </div>
          </Card>

          <div className="mt-10 flex justify-end border-t pt-6">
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
              onClick={onBack}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}