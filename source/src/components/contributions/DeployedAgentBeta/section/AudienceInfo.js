import React from "react";
import {
  ArrowRight,
  ChevronRight,
  Info,
  Layers2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const AUDIENCE_INTERNAL = "Internal";
const AUDIENCE_CONSUMER_FACING = "Consumer-Facing";

export function AudienceInfo({
  audience = [],
  onAudienceChange,
  onBack,
}) {
  const selected = Array.isArray(audience)
    ? audience
    : [];

  const isInternalSelected =
    selected.includes(AUDIENCE_INTERNAL);

  const isConsumerSelected =
    selected.includes(AUDIENCE_CONSUMER_FACING);

  const toggleAudience = (type) => {
    const updatedAudience = selected.includes(type)
      ? selected.filter((item) => item !== type)
      : [...selected, type];

    onAudienceChange(updatedAudience);
  };

  return (
    <div className="px-8 py-6">
      {/* Breadcrumb */}
      <div className="mb-6 border-b pb-4">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-[#70757F]">
            Register and Activate
          </span>

          <ChevronRight className="h-4 w-4 text-[#B7BDC6]" />

          <span className="text-[#70757F]">
            Deployed Agent
          </span>

          <ChevronRight className="h-4 w-4 text-[#B7BDC6]" />

          <span className="font-medium text-[#23867F]">
            Audience and Access
          </span>
        </div>
      </div>

      <div className="grid grid-cols-[220px_1fr] gap-10">
        {/* Left Section */}

        <div>
          <h2 className="text-2xl font-semibold">
            Audience and Access
          </h2>

          <p className="mt-2 text-sm text-[#6B7280]">
            Define target user groups and marketplace
            permissions.
          </p>

          <div className="mt-4 flex cursor-pointer items-center gap-1">
            <Info
              className="h-4 w-4 text-[#23867F]"
              strokeWidth={2}
            />

            <span className="text-sm font-medium text-[#23867F]">
              Audience Guidelines
            </span>
          </div>
        </div>

        {/* Right Section */}

        <div>
          <div className="mb-6">
            <h3 className="font-semibold text-[#111827]">
              Target Audience *
            </h3>

            <p className="text-sm text-[#6B7280]">
              Choose the audience and access permissions
              for your agent.
            </p>
          </div>

          {/* Audience Cards */}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Internal */}

            <Card
              onClick={() =>
                toggleAudience(AUDIENCE_INTERNAL)
              }
              className={cn(
                "cursor-pointer rounded-2xl border border-[#D9DDE3] p-6 transition-all",
                isInternalSelected &&
                  "border-[#23867F] bg-[#F4FBFA]"
              )}
            >
              <div className="flex items-start gap-4">
                <input
                  type="checkbox"
                  checked={isInternalSelected}
                  onChange={() =>
                    toggleAudience(
                      AUDIENCE_INTERNAL
                    )
                  }
                  onClick={(e) =>
                    e.stopPropagation()
                  }
                  className="mt-1 h-4 w-4 cursor-pointer accent-[#23867F]"
                />

                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EFF6F5]">
                  <Layers2 className="h-6 w-6 text-[#6B7280]" />
                </div>

                <div className="flex-1">
                  <h4 className="text-lg font-semibold text-[#1F2937]">
                    Internal
                  </h4>

                  <p className="mt-1 text-sm text-[#6B7280]">
                    For employees, internal teams, and
                    enterprise workflows
                  </p>

                  <div className="mt-4">
                    <p className="text-sm font-medium text-[#111827]">
                      Access Includes
                    </p>

                    <ul className="mt-2 list-disc pl-5 text-sm text-[#6B7280]">
                      <li>
                        Internal Marketplace
                      </li>
                      <li>Enterprise Users</li>
                      <li>
                        Organization Access
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </Card>

            {/* Consumer Facing */}

            <Card
              onClick={() =>
                toggleAudience(
                  AUDIENCE_CONSUMER_FACING
                )
              }
              className={cn(
                "cursor-pointer rounded-2xl border border-[#D9DDE3] p-6 transition-all",
                isConsumerSelected &&
                  "border-[#23867F] bg-[#F4FBFA]"
              )}
            >
              <div className="flex items-start gap-4">
                <input
                  type="checkbox"
                  checked={isConsumerSelected}
                  onChange={() =>
                    toggleAudience(
                      AUDIENCE_CONSUMER_FACING
                    )
                  }
                  onClick={(e) =>
                    e.stopPropagation()
                  }
                  className="mt-1 h-4 w-4 cursor-pointer accent-[#23867F]"
                />

                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EFF6F5]">
                  <Layers2 className="h-6 w-6 text-[#6B7280]" />
                </div>

                <div className="flex-1">
                  <h4 className="text-lg font-semibold text-[#1F2937]">
                    Consumer-Facing
                  </h4>

                  <p className="mt-1 text-sm text-[#6B7280]">
                    For external users, partners,
                    and public-facing experiences
                  </p>

                  <div className="mt-4">
                    <p className="text-sm font-medium text-[#111827]">
                      Access Includes
                    </p>

                    <ul className="mt-2 list-disc pl-5 text-sm text-[#6B7280]">
                      <li>
                        Marketplace Exposure
                      </li>
                      <li>Customer Usage</li>
                      <li>Partner Access</li>
                    </ul>
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {/* Footer */}

          <div className="mt-8 border-t pt-5">
            <div className="flex justify-end">
              <Button
                className="
                  bg-[#2F8C83]
                  text-white
                  hover:bg-[#26766F]
                "
                onClick={onBack}
              >
                Continue
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AudienceInfo;