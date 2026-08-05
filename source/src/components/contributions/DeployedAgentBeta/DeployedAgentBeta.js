import { useState } from "react";
import { useNavigate } from "react-router-dom";
import ManifestSidebar from "./ManifestSidebar";
import AgentDetailsAuthentication from "./AgentDetailsAuthentication";
import {
  Workflow,
  DollarSign,
  UsersRound,
  Image,
  Activity,
  ClipboardList,
  BotIcon,
} from "lucide-react";
import {
  ArrowLeft,
  Bot,
  Zap,
  Users,
  FileText,
  Shield,
  Rocket,
  ChevronRight,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import AgentTypeSelection from "./AgentTypeSelection";
import ROIValue, { INITIAL_ROI_VALUE } from "./section/ROIValue";
import { AudienceInfo } from "./section/AudienceInfo";
import { CatalogPolicyData, INITIAL_CATALOG_POLICY } from "./section/CatalogPolicyData";
import AdditionalInfoSection, { INITIAL_ADDITIONAL_INFO } from "./section/AdditionalInfoSection";

const sections = [
  {
    key: "agent-details",
    title: "Agent Details & Authentication",
    description:
      "Configure primary endpoints, credentials, and authentication types.",
    icon: BotIcon,
  },
  {
    key: "roi",
    title: "ROI & Cost Metrics",
    description:
      "Define pricing models, cost per execution, and expected business value.",
    icon: DollarSign,
  },
  {
    key: "audience",
    title: "Audience & Access",
    description:
      "Define target user groups and marketplace permissions.",
    icon: UsersRound,
  },
  {
    key: "catalog",
    title: "Catalog & Media",
    description:
      "Upload media, documentation links, and discovery keywords.",
    icon: Image,
  },
  {
    key: "runtime",
    title: "Runtime & Performance",
    description:
      "Configure timeout thresholds, concurrency limits, and latency targets.",
    icon: Zap,
  },
  {
    key: "additional",
    title: "Additional Info",
    description:
      "Set up health checks, monitoring endpoints, and operational logging.",
    icon: FileText,
  },
];

export default function DeployedAgentBeta() {
  const navigate = useNavigate();
  const [isManifestSidebarOpen, setIsManifestSidebarOpen] = useState(false);
  const [selectedSection, setSelectedSection] = useState(null);
  const [manifestData, setManifestData] = useState(null);
  const [roiValue, setRoiValue] = useState(INITIAL_ROI_VALUE);
  const [audience, setAudience] = useState([]);
  const [additionalInfo, setAdditionalInfo] = useState(INITIAL_ADDITIONAL_INFO);
  const [catalogPolicy, setCatalogPolicy] = useState(INITIAL_CATALOG_POLICY);
  if (selectedSection === "agent-type") {
  return (
    <AgentTypeSelection
      onBack={() => setSelectedSection(null)}
      onSelectAgent={() =>
        setSelectedSection("agent-details")
      }
    />
    );
  }
  if (selectedSection === "agent-details") {
    return (
      <AgentDetailsAuthentication
        onBack={() => setSelectedSection("agent-type")}
        manifestData={manifestData}
      />
    );
  }
  if (selectedSection === "roi") {
    return (
      <ROIValue
        roiValue={roiValue}
        setRoiValue={setRoiValue}
        onBack={() => setSelectedSection(null)}
      />
    );
  }
  if (selectedSection === "audience") {
    return (
      <AudienceInfo
        audience={audience}
        onAudienceChange={setAudience}
        onBack={() => setSelectedSection(null)}
      />
    );
  }
  if (selectedSection === "catalog") {
    return (
      <CatalogPolicyData
        catalogPolicy={catalogPolicy}
        setCatalogPolicy={setCatalogPolicy}
        onBack={() => setSelectedSection(null)}
      />
    );
  }
  if (selectedSection === "additional") {
    return (
      <AdditionalInfoSection
        additionalInfo={additionalInfo}
        setAdditionalInfo={setAdditionalInfo}
        onBack={() => setSelectedSection(null)}
      />
    );
  }
  return (
    <div className="min-h-screen px-8 py-6">
      <div className="mb-6 border-b border-[#E5E7EB] pb-4">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-[#70757F]">
            Register and Activate
          </span>
          <ChevronRight className="h-4 w-4 text-[#B7BDC6]" />
          <span className="font-medium text-[#23867F]">
            Deployed Agent
          </span>
        </div>
      </div>
      {/* Title and Progress */}
      <div className="mb-6">
        <h1 className="text-[32px] font-semibold text-[#1F2937]">
          Deployed Agent
        </h1>
        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <span className="text-sm font-medium text-[#4B5563]">
              Provide the required details to publish your agent
            </span>
            <Info className="h-4 w-4 text-[#9CA3AF]" />
          </div>
          <div className="flex items-center gap-5">
            <div className="flex items-center gap-1 cursor-pointer">
              <Info className="h-4 w-4 text-[#23867F]" />
              <span className="text-sm font-medium text-[#23867F]">
                View prerequisite guidelines
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-2 w-24 rounded-full bg-[#E5E7EB]">
                <div className="h-2 w-[10%] rounded-full bg-[#23867F]" />
              </div>
              <span className="text-sm font-semibold text-[#374151]">
                0%
              </span>
              <span className="text-xs font-medium text-[#D97706]">
                Min. to publish: 80%
              </span>
            </div>
          </div>
        </div>
      </div>
      {/* Manifest Banner */}
      <div className="mb-4 rounded-lg border border-[#D7EEF1] bg-[#F5FBFD] p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-md border bg-white p-2">
              <FileText className="h-4 w-4 text-[#6B7280]" />
            </div>
            <div className="text-sm">
              <span className="font-medium text-[#374151]">
                Pre-fill information through manifest template.
              </span>
              <span className="text-[#6B7280]">
                {" "}
                Upload a completed manifest to populate all the data
              </span>
            </div>
          </div>
          <Button
            variant="outline"
            className="border-[#8CC8C2] text-[#23867F]"
            onClick={() => setIsManifestSidebarOpen(true)}
          >
            Use Manifest template
          </Button>
        </div>
      </div>
      {/* Section List */}
      <div className="overflow-hidden rounded-lg border border-[#E5E7EB]">
        {sections.map((item, index) => {
          const Icon = item.icon;
          return (
            <div
              key={item.key}
              className={`flex items-center justify-between px-5 py-5 ${
                index !== sections.length - 1
                  ? "border-b border-[#E5E7EB]"
                  : ""
              }`}
            >
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#DDF6F3]">
                  <Icon className="h-5 w-5 text-[#23867F]" />
                </div>
                <div>
                  <h3 className="font-medium text-[#1F2937]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#70757F]">
                    {item.description}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-6">
                {index === 0 && (
                  <span className="text-sm text-[#70757F]">
                    Begin registration here
                  </span>
                )}
                <span className="rounded border border-[#D1D5DB] bg-[#F9FAFB] px-2 py-1 text-xs text-[#6B7280]">
                  • Not started
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-[#8CC8C2] text-[#23867F]"
                  onClick={() => {
                    if (item.key === "agent-details") {
                      setSelectedSection("agent-type");
                    } else {
                      setSelectedSection(item.key);
                    }
                  }}
                >
                  Add Details
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>
      {/* Bottom Actions */}
      <div className="mt-24 flex justify-end gap-4">
        <Button
          variant="outline"
          onClick={() => navigate(-1)}
          className="border-[#8CC8C2]"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <Button className="bg-[#A9D4D0] text-white hover:bg-[#A9D4D0]">
          Submit for review
        </Button>
      </div>
      <ManifestSidebar
        open={isManifestSidebarOpen}
        onOpenChange={setIsManifestSidebarOpen}
        onManifestLoaded={setManifestData}
        onBack={() => {
          setIsManifestSidebarOpen(false);
        }}
      />
    </div>
  );
}