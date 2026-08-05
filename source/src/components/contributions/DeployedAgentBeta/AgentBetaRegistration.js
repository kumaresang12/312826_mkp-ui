import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

import CatalogSelector from "./CatalogSelector";
import RegistrationMethodSelection from "./RegistrationMethodSelection";

export default function AgentBetaRegistration() {
  const [catalogID, setCatalogID] = useState("");
  const [selectedMethod, setSelectedMethod] = useState("");

  const navigate = useNavigate();

const handleNext = () => {
  if (selectedMethod === "deployed-agent") {
    navigate("/asset/agentbeta/catalog/deployedagentbeta");
    return;
  }

  console.log("Catalog:", catalogID);
  console.log("Method:", selectedMethod);
};

  return (
    <div className="min-h-screen bg-[#FBFBFA]">
      <div className="mx-auto max-w-[1200px] px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            className="mb-5 text-sm font-semibold text-[#2F8C83]"
            type="button"
          >
            ← Register and Activate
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
              catalogID={catalogID}
              setCatalogID={setCatalogID}
            />
          </div>
        </div>

        {/* STEP 2 */}
        <div className="mb-32">
          <p className="text-sm font-semibold text-[#596273]">
            Step 2
          </p>

          <h2 className="mt-1 text-[18px] font-semibold text-[#1F2937]">
            Choose Registration Method, How would you like to contribute your agent?
          </h2>

          <div className="mt-5">
            <RegistrationMethodSelection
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
            disabled={!catalogID || !selectedMethod}
            className="
              bg-[#B9DDD9]
              text-white
              hover:bg-[#2F8C83]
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