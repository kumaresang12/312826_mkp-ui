import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bot, FileDown, Server, XCircle } from "lucide-react";
import { useLocation, useNavigate, useOutletContext } from "react-router-dom";
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from "react-i18next";
import PPLAgentCard from "@/components/ppl/PPLAgentCard";
import CatalogMCPPanel from "@/components/ppl/CatalogMCPPanel";
import { accent, usePPLTheme } from "@/components/ppl/PPLThemeContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { accPplActiveAgents, enrichAgent } from "@/data/accenturePplAgents";
import { fetchFavoriteAgentsQuery } from "../helpers/GraphQL/Queries";
import { useQuery } from "@apollo/client/react";
import { setSelectedFavorite } from "../store/actions/common.action";
import { handleAgentRunNavigation } from "@/helpers/agentEndpointUrl";

/** @typedef {'employee'|'consumer'|'orgadmin'|'engineering'} Persona */

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

export default function PPLReInventedMarketplace() {
  const { t, filtered, setRunningAgent, light, filterLabel, onClearFilter, searchText, searchData, searchTriggered, SearcgAgentLoading, persona = "employee" } = useOutletContext();
  const navigate = useNavigate();
  const location = useLocation();

  const onOpenDetails = (agent) => {
    navigate(`../details/${agent.asset_id}`, { state: { from: location.pathname } });
  };

  return (
    <MarketplaceTab
      t={t}
      filtered={filtered}
      setRunningAgent={setRunningAgent}
      onOpenDetails={onOpenDetails}
      light={light}
      filterLabel={filterLabel}
      onClearFilter={onClearFilter}
      searchText={searchText}
      searchData={searchData}
      SearcgAgentLoading={SearcgAgentLoading}
      persona={persona}
      searchTriggered={searchTriggered}
    />
  );
}

/**
 * @param {object} props
 * @param {any} props.t
 * @param {Array<any>} props.filtered
 * @param {(a: any) => void} props.setRunningAgent
 * @param {(a: any) => void} props.onOpenDetails
 * @param {boolean} props.light
 * @param {string|null} props.filterLabel
 * @param {() => void} props.onClearFilter
 * @param {Persona} [props.persona]
 */
function MarketplaceTab({ t, filtered, setRunningAgent, onOpenDetails, light, filterLabel, searchData, searchText, searchTriggered, SearcgAgentLoading, onClearFilter, persona = "employee" }) {
  const isOrgAdmin = persona === "orgadmin";
  const [showMCPPanel, setShowMCPPanel] = useState(false);
  const [activeView, setActiveView] = useState("agents");
  const { theme } = usePPLTheme();
  const a = accent(theme);
  const { t: tr } = useTranslation();
  const dispatch = useDispatch();
  const {enterpriseId} = useSelector((state) => state?.UserReducer);

  const { data: fetchFavoriteAgentsData, refetch:refetchFavoriteAgents } = useQuery(fetchFavoriteAgentsQuery, { variables: { enterpriseId: enterpriseId }, skip: !enterpriseId });
  
  const[filterdData,setFilteredData]=useState([])

  useEffect(() => {
    if (fetchFavoriteAgentsData?.fetchFavoriteAgents?.statusCode === 200) {
      dispatch(setSelectedFavorite(fetchFavoriteAgentsData?.fetchFavoriteAgents?.data?.favoriteAssets))
    }
  }, [fetchFavoriteAgentsData, dispatch])

  useEffect(() => {
    if (searchText && searchText.trim().length > 0) {
      const searchIds = searchData.map(item => item.assetId);
      const filteredMap = new Map(filtered?.map(item => [item.asset_id, item]));
      const filterd_data = searchIds.map(id => filteredMap.get(id)).filter(Boolean);
      setFilteredData(filterd_data)
    }
    else {
      setFilteredData([]);
    }
  }, [searchText, searchData, filtered, setFilteredData])

  const isSearching = searchText && searchText.trim().length > 0;

  const agentsToShow = isSearching && searchTriggered? filterdData  : filtered; 
  const mcpItems = [
    {
      id: "catalog-mcp",
      name: tr("ppl.mcp.title", { defaultValue: "Catalog MCP Server" }),
      description: tr("ppl.mcp.subtitle", { defaultValue: "Connect your IDE or AI assistant to the PPL Agent Catalog" }),
      endpoint: "https://ppl-catalog-mcp.lovable.app/mcp",
    },
  ];
  const isAgentView = activeView === "agents";
  const visibleCount = isAgentView ? agentsToShow.length : mcpItems.length;
  const viewOptions = [
    {
      id: "agents",
      label: tr("common.agents", { defaultValue: "Agents" }),
      count: agentsToShow.length,
    },
    {
      id: "mcps",
      label: tr("common.mcps", { defaultValue: "MCP Servers" }),
      count: mcpItems.length,
    },
  ];

  return (
    <div className="space-y-10 pt-4 md:space-y-12 md:pt-8">
      <div className="space-y-8 md:space-y-10">
        <div className="flex justify-end">
          <Select value={activeView} onValueChange={setActiveView}>
            <SelectTrigger className={`w-[252px] rounded-[22px] border-2 px-5 py-6 text-base font-medium ${t.cardBg} ${t.border} ${t.textPrimary}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent className={`${t.cardBg} ${t.border}`}>
              {viewOptions.map((viewOption) => (
                <SelectItem key={viewOption.id} value={viewOption.id} className="text-base">
                  {viewOption.label} ({viewOption.count})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="flex items-center gap-3">
             <div className="flex flex-col">
            <h2 className={`text-xl font-semibold ${t.textPrimary}`}>
              {isAgentView && searchText
                ? tr("ppl.marketplace.title.search", { defaultValue: "Search: {{query}}", query: searchText })
                : isAgentView && filterLabel
                  ? filterLabel.split(": ")[1]
                  : isAgentView
                    ? tr("ppl.marketplace.title.allAgents", { defaultValue: "All Agents" })
                    : tr("common.mcps", { defaultValue: "MCPs" })}
            </h2>
            {isAgentView && SearcgAgentLoading && (
              <p className={`text-sm ${t.textMuted}`}>{tr("common.searching", { defaultValue: "Searching..." })}</p>
        )}
        </div>
            {isAgentView && filterLabel && (
              <button
                onClick={onClearFilter}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${a.softBg} ${a.softText} ${a.softHover} transition-colors`}
              >
                {filterLabel}
                <XCircle className="h-3 w-3" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-3 md:ml-auto">
            <span className={`text-sm ${t.textMuted}`}>
              {visibleCount}{" "}
              {tr(visibleCount === 1 ? (isAgentView ? "common.agent" : "common.mcp") : (isAgentView ? "common.agents" : "common.mcps"), {
                defaultValue: visibleCount === 1 ? (isAgentView ? "Agent" : "MCP") : (isAgentView ? "Agents" : "MCPs"),
              })}
            </span>
            {isOrgAdmin && (
              <>
                <button
                  onClick={() => setShowMCPPanel(true)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${a.border} ${a.softText} ${a.softHover} transition-colors`}
                >
                  <Server className="h-3.5 w-3.5" /> {tr("ppl.marketplace.catalogMcp", { defaultValue: "Catalog MCP" })}
                </button>
                <button
                  onClick={() => {
                    const detailed = agentsToShow.map((ag, i) => {
                      const e = enrichAgent(ag, i);
                      return {
                        stepName: e.name,
                        description: e.description,
                        about: e.about,
                        capabilities: e.capabilities,
                        useCases: e.useCases,
                        performanceStats: e.performanceStats,
                        integrations: e.integrations,
                        provider: e.provider,
                        model: e.model,
                        tag: e.tag,
                        status: e.status,
                        cost: e.cost,
                        Inputs: e.inputs,
                        Outputs: e.outputs,
                      };
                    });
                    const blob = new Blob([JSON.stringify(detailed, null, 2)], { type: "application/json" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = "ppl-agents-catalog.json";
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${a.solidBg} text-white ${a.solidHover} ${a.solidShadow} transition-colors`}
                >
                  <FileDown className="h-3.5 w-3.5" /> {tr("common.downloadJson", { defaultValue: "Download JSON" })}
                </button>
              </>
            )}
          </div>
        </div>
        <AnimatePresence mode="wait">
          {isAgentView ? (
            <motion.div
              key={filterLabel || "agents"}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-3 gap-5"
            >
              {!SearcgAgentLoading && agentsToShow.length > 0 && (
                agentsToShow.map((agent, i) => (
                  <PPLAgentCard
                    key={agent.asset_id}
                    agent={agent}
                    index={i}
                    onRun={() => setRunningAgent(agent)}
                    onDetails={() => onOpenDetails(agent)}
                    hideRun={agent.category === "skill"}
                    fetchFavorite={() => refetchFavoriteAgents()}
                  />
                ))
              )}
              {!SearcgAgentLoading && isSearching && agentsToShow.length === 0 && (
                <p className={`text-sm ${t.textMuted}`}>
                  {tr("ppl.marketplace.noAgentsFound", { defaultValue: 'No agents found for "{{query}}"', query: searchText })}
                </p>
              )}

              {!isSearching && !SearcgAgentLoading && agentsToShow.length === 0 && (
                <p className={`text-sm ${t.textMuted}`}>{tr("common.noDataFound", { defaultValue: "No data found" })}</p>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="mcps"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 xl:grid-cols-3 gap-5"
            >
              {mcpItems.map((mcp) => (
                <div key={mcp.id} className={`xl:col-span-2 ${t.cardBg} rounded-2xl border ${t.border} p-6`}>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full ${a.softBg} ${a.softText} text-xs font-semibold mb-4`}>
                        <Server className="h-3.5 w-3.5" />
                        MCP
                      </div>
                      <h3 className={`text-2xl font-semibold ${t.textPrimary}`}>{mcp.name}</h3>
                      <p className={`mt-2 max-w-2xl text-sm ${t.textSecondary}`}>{mcp.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowMCPPanel(true)}
                      className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold ${a.solidBg} text-white ${a.solidHover} ${a.solidShadow} transition-colors`}
                    >
                      {tr("ppl.marketplace.catalogMcp", { defaultValue: "Catalog MCP" })}
                    </button>
                  </div>
                  <div className={`mt-6 rounded-2xl ${t.inputBg} border ${t.borderSubtle} p-5`}>
                    <p className={`text-xs font-semibold uppercase tracking-[0.12em] ${t.textMuted}`}>
                      {tr("ppl.mcp.serverEndpoint", { defaultValue: "Server Endpoint" })}
                    </p>
                    <p className={`mt-2 break-all text-sm font-medium ${t.textPrimary}`}>{mcp.endpoint}</p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      {[
                        tr("ppl.mcp.availableTools", { defaultValue: "Available Tools" }),
                        tr("ppl.mcp.clientConfigurations", { defaultValue: "Client Configurations" }),
                        tr("ppl.mcp.securityAccess", { defaultValue: "Security & Access" }),
                      ].map((item) => (
                        <span key={item} className={`px-3 py-1 rounded-full text-xs font-medium ${t.pillBg} border ${t.pillBorder} ${a.softText}`}>
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Active Runs Table */}
      {isAgentView && (
      <div>
        <h2 className={`text-lg font-semibold ${t.textPrimary} mb-4`}>{tr("ppl.marketplace.activeAgentRuns", { defaultValue: "Active Agent Runs" })}</h2>
        <div className={`${t.cardBg} rounded-2xl border ${t.border} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className={`border-b ${t.border}`}>
                  {[
                    { key: "common.agent", dv: "Agent" },
                    { key: "common.department", dv: "Department" },
                    { key: "common.status", dv: "Status" },
                    { key: "common.lastRun", dv: "Last Run" },
                    { key: "common.risk", dv: "Risk" },
                  ].map((h) => (
                    <th key={h.key} className={`text-left font-medium ${t.textMuted} px-5 py-3.5`}>
                      {tr(h.key, { defaultValue: h.dv })}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {accPplActiveAgents.map((activeAgent, i) => (
                  <tr key={i} className={`border-b ${t.borderSubtle} last:border-0 ${t.tableRowHover} transition-colors`}>
                    <td className={`px-5 py-4 font-medium ${t.textPrimary}`}>{activeAgent.agent}</td>
                    <td className={`px-5 py-4 ${t.textSecondary}`}>{activeAgent.department}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${activeAgent.status === "Running"
                          ? `${a.softBg} ${a.softText}`
                          : activeAgent.status === "Completed"
                            ? "bg-[hsl(103_30%_58%/0.14)] text-[hsl(103_40%_38%)]"
                            : "bg-[hsl(42_70%_57%/0.14)] text-[hsl(42_70%_45%)]"
                          }`}
                      >
                        {activeAgent.status}
                      </span>
                    </td>
                    <td className={`px-5 py-4 ${t.textSecondary}`}>{activeAgent.lastRun}</td>
                    <td
                      className={`px-5 py-4 font-medium ${activeAgent.riskLevel === "Low"
                        ? "text-[hsl(103_40%_38%)]"
                        : activeAgent.riskLevel === "Medium"
                          ? "text-[hsl(42_70%_45%)]"
                          : "text-[hsl(0_72%_55%)]"
                        }`}
                    >
                      {activeAgent.riskLevel}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      )}

      {/* Catalog MCP Panel */}
      <AnimatePresence>
        {showMCPPanel && <CatalogMCPPanel light={light} onClose={() => setShowMCPPanel(false)} />}
      </AnimatePresence>
    </div>
  );
}
