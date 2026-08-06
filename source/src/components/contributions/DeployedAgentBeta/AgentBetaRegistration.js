import { useState, useRef, useEffect } from "react";
import { ArrowRight ,ArrowLeft} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

import CatalogSelector from "./CatalogSelector";
import RegistrationMethodSelection from "./RegistrationMethodSelection";

export default function AgentBetaRegistration({contributeBasePath,}) {
  const [catalogID, setCatalogID] = useState("");
  const [selectedMethod, setSelectedMethod] = useState("");
  const step2Ref = useRef(null);
  const [catalogChildName, setCatalogChildName] = useState("");
  const [catalogParentName, setCatalogParentName] = useState("");
  const [catalogChildId, setCatalogChildId] = useState("");
  console.log("The catalog data is", catalogChildName, catalogParentName);

  // Keep sessionStorage in sync so DeployedAgentBeta always reads the latest values
  useEffect(() => {
    sessionStorage.setItem(
      "agent-beta-registration",
      JSON.stringify({
        catalogParentName,
        catalogChildName,
        catalogChildId: catalogChildId !== "" ? Number(catalogChildId) : null,
        selectedMethod: selectedMethod || "deployed-agent",
      })
    );
  }, [catalogParentName, catalogChildName, catalogChildId, selectedMethod]);

  const navigate = useNavigate();

      const handleNext = () => {
        const effectiveMethod = selectedMethod || "deployed-agent";
        if (effectiveMethod === "deployed-agent") {
          navigate(
            `${contributeBasePath}/asset/agentbeta/catalog/deployedagentbeta`
          );
          return;
        }

        step2Ref.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      };

  return (
    <div className="min-h-screen ">
      <div className="mx-auto max-w-[1200px] px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            type="button"
            onClick={() => navigate(`${contributeBasePath}/asset`)}
            className="mb-5 flex items-center gap-2 text-xl font-semibold text-[#2F8C83]"
          >
            <ArrowLeft className="h-6 w-6" />
            Register and Activate
          </button>
          <h1 className="text-[30px] font-semibold text-[#1F2937]">
            Agent Registration -
          </h1>

          <p className="mt-1 text-[18px] text-[#4B5563]">
            Provide the initial details to begin your agent registration.
          </p>
        </div>

        {/* STEP 1 */}
        <div className="mb-10">
          <p className="text-sm font-semibold text-[#596273]">
            Step 1
          </p>

          <h2 className="mt-1 text-[18px] font-semibold text-[#1F2937]">
            Choose Catalog, where your agent should be register in the marketplace.
          </h2>

          <div className="mt-5">
            <CatalogSelector
              setCatalogChildId={setCatalogChildId}
              setCatalogChildName={setCatalogChildName}
              catalogParentName={catalogParentName}
              setCatalogParentName={setCatalogParentName}
            />
          </div>
        </div>

        {/* STEP 2 */}
       <div ref={step2Ref} className="mb-32">
          <p className="text-sm font-semibold text-[#596273]">
            Step 2
          </p>

          <h2 className="mt-1 text-[18px] font-semibold text-[#1F2937]">
            Choose Registration Method, How would you like to contribute your agent?
          </h2>

          <div className="mt-5">
            <RegistrationMethodSelection
               onBack={() => navigate(`${contributeBasePath}/asset`)}
              selectedMethod={selectedMethod}
              setSelectedMethod={setSelectedMethod}
              hideLayout
            />
          </div>
        </div>
      </div>

      {/* Sticky Footer */}
      <div className="fixed bottom-0 left-0 right-0 border-t bg-white px-8 py-4">
        <div className="mx-auto flex max-w-[1200px] justify-end">
         <Button
            variant="outline"
            className="
              border-[#8CC8C2]
              bg-white
              text-[#23867F]
              font-medium
              hover:bg-[#23867F]
              hover:text-white
              hover:border-[#23867F]
              transition-all
            "
            onClick={handleNext}
          >
            Next
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}