import { useState } from "react";
import { useNavigate } from "react-router-dom";
import ManifestSidebar from "./ManifestSidebar";
import {
  ArrowLeft,
  FileText,
  Shield,
} from "lucide-react";
import AgentDetailsAuthentication from "./AgentDetailsAuthentication";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Bot, Zap, BookOpen, Users } from "lucide-react";
import { ChevronRight } from "lucide-react";

const sections = [
  {
    title: "Agent details & Authentication",
    description: "Configure and validate your deployed agent endpoint and authentication.",
    icon: Bot,
    iconBg: "bg-cyan-50",
    iconColor: "text-cyan-500",
    start: true,
  },
  {
    title: "ROI info",
    description: "Provide Agent accurate ROI metrics helps calculate expected vs actual return on investment.",
    icon: Zap,
    iconBg: "bg-green-50",
    iconColor: "text-green-500",
  },
  {
    title: "Additional Info",
    description: "Add Agent health, observability, monitoring, permissions, Rate limit and Error handling.",
    icon: BookOpen,
    iconBg: "bg-purple-50",
    iconColor: "text-purple-500",
  },
  {
    title: "Catalog policy data",
    description: "Add media, documentations, metric & analysis, Meta data.",
    icon: Bot,
    iconBg: "bg-cyan-50",
    iconColor: "text-cyan-500",
  },
  {
    title: "Select Audience Info",
    description: "Select audience, visibility and marketplace access.",
    icon: Users,
    iconBg: "bg-cyan-50",
    iconColor: "text-cyan-500",
  },
];

export default function DeployedAgentBeta() {
    const [isManifestSidebarOpen, setIsManifestSidebarOpen] = useState(false);
    const [selectedSection, setSelectedSection] = useState(null);
    const navigate = useNavigate();
    if (selectedSection === "agent-details") {
      return (
        <AgentDetailsAuthentication onBack={() => setSelectedSection(null)}/>
        );
      }
  return (
    <div className="w-full flex gap-8">
      {/* LEFT SECTION */}
      <div className="flex-1">
        <Button
          variant="ghost"
          className="mb-6 pl-0"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>

        {/* Manifest Card */}
        <Card className="mb-8">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <h3 className="font-semibold">
                Pre-fill information through manifest template.
              </h3>
              <p className="text-sm text-muted-foreground">
                Upload a completed manifest to populate all the information.
              </p>
            </div>
            <Button
                variant="outline"
                onClick={() => setIsManifestSidebarOpen(true)}
                >
                Use Manifest template
            </Button>
          </CardContent>
        </Card>

        {/* Heading */}
        <h1 className="mb-2 text-3xl font-semibold">
          Complete your Agent registration
        </h1>
        <p className="mb-8 text-muted-foreground">
          Complete the required sections to publish your deployed agent. You can submit once the 
          required publishing threshold is reached.
        </p>

        {/* Section Cards */}
        <div className="space-y-3">
          {sections.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title}>
                <CardContent className="flex items-center justify-between p-5">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-cyan-50">
                      <Icon className="h-5 w-5 text-cyan-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-3">
                        <h3 className="font-medium">
                          {item.title}
                        </h3>
                        {item.start && (
                          <span className="text-cyan-500 text-lg">
                            🚀 Start Here
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {item.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-10">
                    <span className="text-sm text-muted-foreground">
                      0%
                    </span>
                    <Button variant="outline" size="sm"
                      onClick={() => {
                        if (
                          item.title === "Agent details & Authentication"
                        ) {
                          setSelectedSection("agent-details");
                        }
                      }}
                    >
                      Add Details
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Submit */}
        <div className="mt-12 flex justify-end">
          <Button
            disabled
            className="w-64"
          >
            Submit for review
          </Button>
        </div>
      </div>

      {/* RIGHT SECTION */}
      <div className="w-[340px] shrink-0">
        <Card>
          <CardContent className="p-6">
            <h3 className="mb-4 text-lg font-semibold">
              Registration Progress
            </h3>
            <div className="text-4xl font-bold">
              0%
            </div>
            <p className="mb-4 text-sm text-muted-foreground">
              Complete
            </p>
            <div className="h-2 rounded-full bg-slate-200">
              <div className="h-2 w-0 rounded-full bg-cyan-500" />
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              You can publish once the required information
              is completed.Additional documentation can be added later.
            </p>
          </CardContent>
        </Card>
      </div>
      <ManifestSidebar
        open={isManifestSidebarOpen}
        onOpenChange={setIsManifestSidebarOpen}
      />
    </div>
  );
}