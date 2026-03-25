import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bot, FileDown, Server, ShieldCheck, TrendingUp, XCircle, Zap } from "lucide-react";
import { useLocation, useNavigate, useOutletContext } from "react-router-dom";
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from "react-i18next";
import PPLAgentCard from "@/components/ppl/PPLAgentCard";
import CatalogMCPPanel from "@/components/ppl/CatalogMCPPanel";

import { accPplActiveAgents, enrichAgent } from "@/data/accenturePplAgents";
import { fetchFavoriteAgentsQuery } from "../helpers/GraphQL/Queries";
import { useQuery } from "@apollo/client/react";
import { setSelectedFavorite } from "../store/actions/common.action";
import { handleAgentRunNavigation } from "@/helpers/agentEndpointUrl";

/** @typedef {'consumer'|'orgadmin'|'engineering'} Persona */

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

export default function PPLReInventedMarketplace() {
  const { t, filtered, setRunningAgent, light, filterLabel, onClearFilter, searchText, searchData, searchTriggered, SearcgAgentLoading, persona = "consumer" } = useOutletContext();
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
function MarketplaceTab({ t, filtered, setRunningAgent, onOpenDetails, light, filterLabel, searchData, searchText, searchTriggered, SearcgAgentLoading, onClearFilter, persona = "consumer" }) {
  const isOrgAdmin = persona === "orgadmin";
  const [showMCPPanel, setShowMCPPanel] = useState(false);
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

  const stats = [
    { label: tr("ppl.marketplace.stats.agentsAvailable", { defaultValue: "Agents Available" }), value: String(filtered?.length ?? 0), icon: Bot },
    { label: tr("ppl.marketplace.stats.runsThisMonth", { defaultValue: "Runs This Month" }), value: "384K", icon: Zap },
    { label: tr("ppl.marketplace.stats.nercCompliance", { defaultValue: "NERC Compliance" }), value: "100%", icon: ShieldCheck },
    { label: tr("ppl.marketplace.stats.deliveryVelocity", { defaultValue: "Delivery Velocity" }), value: "+41%", icon: TrendingUp },
  ];

  return (
    <div className="space-y-8">
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.05 }}
            className={`${t.cardBg} rounded-2xl border ${t.border} p-5`}
          >
            <s.icon className="h-5 w-5 text-[hsl(25_95%_53%)] mb-2" />
            <p className={`text-2xl font-bold ${t.textPrimary}`}>{s.value}</p>
            <p className={`text-xs ${t.textMuted} mt-1`}>{s.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Agent Grid */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
             <div className="flex flex-col">
            <h2 className={`text-xl font-semibold ${t.textPrimary}`}>
              {searchText
                ? tr("ppl.marketplace.title.search", { defaultValue: "Search: {{query}}", query: searchText })
                : filterLabel
                  ? filterLabel.split(": ")[1]
                  : tr("ppl.marketplace.title.allAgents", { defaultValue: "All Agents" })}
            </h2>
            {SearcgAgentLoading && (
              <p className={`text-sm ${t.textMuted}`}>{tr("common.searching", { defaultValue: "Searching..." })}</p>
        )}
        </div>
            {filterLabel && (
              <button
                onClick={onClearFilter}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[hsl(187_100%_27%/0.12)] text-[hsl(187_100%_35%)] hover:bg-[hsl(187_100%_27%/0.2)] transition-colors"
              >
                {filterLabel}
                <XCircle className="h-3 w-3" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className={`text-sm ${t.textMuted}`}>
              {agentsToShow.length}{" "}
              {tr(agentsToShow.length === 1 ? "common.agent" : "common.agents", {
                defaultValue: agentsToShow.length === 1 ? "Agent" : "Agents",
              })}
            </span>
            {isOrgAdmin && (
              <>
                <button
                  onClick={() => setShowMCPPanel(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[hsl(187_100%_27%)] text-[hsl(187_100%_27%)] hover:bg-[hsl(187_100%_27%/0.08)] transition-colors"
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
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[hsl(187_100%_27%)] text-white hover:bg-[hsl(187_100%_32%)] transition-colors shadow-sm"
                >
                  <FileDown className="h-3.5 w-3.5" /> {tr("common.downloadJson", { defaultValue: "Download JSON" })}
                </button>
              </>
            )}
          </div>
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={filterLabel || "all"}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
          >

            {!SearcgAgentLoading && agentsToShow.length > 0 && (
              agentsToShow.map((agent, i) => (
                <PPLAgentCard
                  key={agent.asset_id}
                  agent={agent}
                  index={i}
                  onRun={() => handleAgentRunNavigation(agent, null, setRunningAgent)}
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
        </AnimatePresence>
      </div>

      {/* Active Runs Table */}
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
                {accPplActiveAgents.map((a, i) => (
                  <tr key={i} className={`border-b ${t.borderSubtle} last:border-0 ${t.tableRowHover} transition-colors`}>
                    <td className={`px-5 py-4 font-medium ${t.textPrimary}`}>{a.agent}</td>
                    <td className={`px-5 py-4 ${t.textSecondary}`}>{a.department}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${a.status === "Running"
                          ? "bg-[hsl(187_100%_27%/0.12)] text-[hsl(187_100%_35%)]"
                          : a.status === "Completed"
                            ? "bg-[hsl(152_50%_40%/0.12)] text-[hsl(152_60%_45%)]"
                            : "bg-[hsl(25_95%_53%/0.12)] text-[hsl(25_95%_50%)]"
                          }`}
                      >
                        {a.status}
                      </span>
                    </td>
                    <td className={`px-5 py-4 ${t.textSecondary}`}>{a.lastRun}</td>
                    <td
                      className={`px-5 py-4 font-medium ${a.riskLevel === "Low"
                        ? "text-[hsl(152_60%_45%)]"
                        : a.riskLevel === "Medium"
                          ? "text-[hsl(25_95%_53%)]"
                          : "text-[hsl(0_72%_55%)]"
                        }`}
                    >
                      {a.riskLevel}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Catalog MCP Panel */}
      <AnimatePresence>
        {showMCPPanel && <CatalogMCPPanel light={light} onClose={() => setShowMCPPanel(false)} />}
      </AnimatePresence>
    </div>
  );
}
