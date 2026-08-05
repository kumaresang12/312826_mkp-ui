import React, { useState, useRef } from "react";
import { ArrowLeft, Search, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import DeployedAgentBeta from "./DeployedAgentBeta";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";


const CATALOGS = [
  "HR",
  "Legal",
  "IT",
  "Sales",
  "Marketing",
  "Engineering",
  "Machine Learning",
  "Business Optimisation",
];

export default function AgentBetaCatalog({
  contributeBasePath,
}) {
  const navigate = useNavigate();
  const step2Ref = useRef(null);
  const [search, setSearch] = useState("");
  const [selectedCatalog, setSelectedCatalog] = useState("");
  const [showRegistration, setShowRegistration] = useState(false);
  const filteredCatalogs = CATALOGS.filter((item) =>
    item.toLowerCase().includes(search.toLowerCase())
  );
  if (showRegistration) {
    return <DeployedAgentBeta />;
}
  return (
    <div className="mx-auto max-w-6xl p-6 space-y-6">
      {/* Back */}
      <button
        className="flex items-center gap-2 text-sm text-primary"
        onClick={() => navigate(-1)}
      >
        <ArrowLeft className="h-4 w-4" />
        Register and Activate
      </button>

      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold">
          Agent Registration -
        </h1>

        <p className="text-[22px] font-bold text-[#374151]">
          Provide the initial details to begin your agent registration.
        </p>
      </div>

      {/* Step 1 */}
      {/* Step 1 */}
<div>
  <h2 className="text-sm font-semibold text-[#6B7280]">
    Step 1
  </h2>

  <p className="mt-3 text-[16px] font-semibold text-[#374151]">
    Choose Catalog, where your agent should register in the marketplace.
  </p>


        <Card className="mt-5">
        <CardContent className="p-0">
            <div className="px-6 pt-6 pb-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />

              <Input
                placeholder="Search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            </div>
            <div className="px-6 pb-6">
            <div className="border rounded-lg min-h-[350px] p-4">
              <div className="space-y-2">
                {filteredCatalogs.map((catalog) => (
                  <button
                    key={catalog}
                    className={`w-full flex items-center gap-3 rounded-md p-2 text-left hover:bg-muted ${
                      selectedCatalog === catalog
                        ? "bg-primary/10 border border-primary"
                        : ""
                    }`}
                    onClick={() => {
                      setSelectedCatalog(catalog);

                      setTimeout(() => {
                        step2Ref.current?.scrollIntoView({
                          behavior: "smooth",
                          block: "start",
                        });
                      }, 100);
                    }}
                  >
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span>{catalog}</span>
                  </button>
                ))}
              </div>
            </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Step 2 */}
      <div ref={step2Ref} className="space-y-3">
        <h2 className="text-sm font-medium">
          Step 2
        </h2>

        <p className="text-sm text-muted-foreground">
          Choose Registration Method. How would you like to contribute your
          agent?
        </p>
      </div>

      <div className="flex justify-end">
        <Button
  disabled={!selectedCatalog}
  onClick={() => setShowRegistration(true)}
>
  Next
</Button>
      </div>
    </div>
  );
}