import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bot, Server, XCircle } from "lucide-react";
import { useLocation, useNavigate, useOutletContext } from "react-router-dom";
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from "react-i18next";
import PPLAgentCard from "@/components/ppl/PPLAgentCard";
import PPLMcpCard from "@/components/ppl/PPLMcpCard";
import { accent, usePPLTheme } from "@/components/ppl/PPLThemeContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { accPplActiveAgents } from "@/data/accenturePplAgents";
import { fetchFavoriteAgentsQuery, fetchMCPsQuery } from "../helpers/GraphQL/Queries";
import { useQuery } from "@apollo/client/react";
import { setSelectedFavorite, setAllMcpDetails } from "../store/actions/common.action";
import { normalizeMcpsData } from "@/components/ppl/PPLReInventedUtils";

/** @typedef {'employee'|'consumer'|'orgadmin'|'engineering'} Persona */

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

export default function PPLReInventedMarketplace() {
  const { t, filtered, totalAgentCount, setRunningAgent, filterLabel, onClearFilter, activeFilter, searchText, searchData, searchTriggered, SearcgAgentLoading, fetchAgentLoading, persona = "employee" } = useOutletContext();
  const navigate = useNavigate();
  const location = useLocation();

  const onOpenDetails = (agent, view = "agents") => {
    navigate(`../details/${agent.asset_id}`, { state: { from: location.pathname, view } });
  };

  return (
    <MarketplaceTab
      t={t}
      filtered={filtered}
      totalAgentCount={totalAgentCount}
      setRunningAgent={setRunningAgent}
      onOpenDetails={onOpenDetails}
      filterLabel={filterLabel}
      activeFilter={activeFilter}
      onClearFilter={onClearFilter}
      searchText={searchText}
      searchData={searchData}
      SearcgAgentLoading={SearcgAgentLoading}
      fetchAgentLoading={fetchAgentLoading}
      persona={persona}
      searchTriggered={searchTriggered}
    />
  );
}

/**
 * @param {object} props
 * @param {any} props.t
 * @param {Array<any>} props.filtered
 * @param {number} [props.totalAgentCount]
 * @param {(a: any) => void} props.setRunningAgent
 * @param {(a: any) => void} props.onOpenDetails
 * @param {string|null} props.filterLabel
 * @param {any} props.activeFilter
 * @param {() => void} props.onClearFilter
 * @param {Persona} [props.persona]
 */
function MarketplaceTab({ t, filtered, totalAgentCount = 0, setRunningAgent, onOpenDetails, filterLabel, activeFilter, searchData, searchText, searchTriggered, SearcgAgentLoading, fetchAgentLoading, onClearFilter, persona = "employee" }) {
  const marketplaceLocation = useLocation();
  const [activeView, setActiveView] = useState(marketplaceLocation.state?.view || "agents");
  const { theme } = usePPLTheme();
  const isDarkTheme = theme === "dark";
  const a = accent(theme);
  const { t: tr } = useTranslation();
  const dispatch = useDispatch();
  const {enterpriseId} = useSelector((state) => state?.UserReducer);
  const selectedLanguage = useSelector((state) => state?.commonReducer?.currentLang);

  const { data: fetchFavoriteAgentsData, refetch:refetchFavoriteAgents } = useQuery(fetchFavoriteAgentsQuery, { variables: { enterpriseId: enterpriseId }, skip: !enterpriseId });
  const isSearching = searchText && searchText.trim().length > 0;
  const { data: fetchMcpsData, loading: fetchMcpsLoading, error: fetchMcpsError } = useQuery(fetchMCPsQuery, {
    variables: { lang: selectedLanguage },
    skip: (activeView !== "mcps" && !isSearching) || !selectedLanguage, 
  });

  const[filterdData,setFilteredData]=useState([])
  const[filteredMcpData,setFilteredMcpData]=useState([])

  useEffect(() => {
    if (fetchFavoriteAgentsData?.fetchFavoriteAgents?.statusCode === 200) {
      dispatch(setSelectedFavorite(fetchFavoriteAgentsData?.fetchFavoriteAgents?.data?.favoriteAssets))
    }
  }, [fetchFavoriteAgentsData, dispatch])

  const allMcps = normalizeMcpsData(fetchMcpsData?.fetchMCPs?.data);
  const normalizedActiveFilter = activeFilter && typeof activeFilter === "object"
    ? activeFilter
    : { category: null, value: null, catalogDataId: null };
  const hasSidebarFilter =
    normalizedActiveFilter?.category != null && normalizedActiveFilter?.value != null;

  const sidebarFilteredMcps = React.useMemo(() => {
    if (!hasSidebarFilter) return allMcps;

    const category = Number(normalizedActiveFilter.category);
    const value = normalizedActiveFilter.value;
    const catalogDataId = normalizedActiveFilter.catalogDataId;

    return allMcps.filter((mcp) => {
      const catalogIds = Array.isArray(mcp?.catalog_id)
        ? mcp.catalog_id
        : Array.isArray(mcp?.catalogId)
          ? mcp.catalogId
          : Array.isArray(mcp?.catalogIds)
            ? mcp.catalogIds
            : [];

      const catalogDataIds = Array.isArray(mcp?.catalog_data_id)
        ? mcp.catalog_data_id
        : Array.isArray(mcp?.catalogDataId)
          ? mcp.catalogDataId
          : Array.isArray(mcp?.catalogDataIds)
            ? mcp.catalogDataIds
            : [];

      const catalogDataNames = Array.isArray(mcp?.catalog_data_names)
        ? mcp.catalog_data_names
        : mcp?.catalog_data_names
          ? [mcp.catalog_data_names]
          : Array.isArray(mcp?.catalogDataNames)
            ? mcp.catalogDataNames
            : mcp?.catalogDataName
              ? [mcp.catalogDataName]
              : [];

      const integrationsRaw =
        mcp?.integrations ??
        mcp?.clients ??
        mcp?.supportedClients ??
        mcp?.supported_clients ??
        mcp?.clientConfigurations;
      const integrations = Array.isArray(integrationsRaw)
        ? integrationsRaw.filter(Boolean)
        : typeof integrationsRaw === "string"
          ? integrationsRaw.split(",").map((s) => String(s).trim()).filter(Boolean)
          : [];

      if ([1, 2, 3, 5].includes(category)) {
        const matchesIds =
          (Array.isArray(catalogIds) ? catalogIds : []).includes(category) &&
          (Array.isArray(catalogDataIds) ? catalogDataIds : []).includes(catalogDataId);

        if (matchesIds) return true;

        // Fallback to name match if IDs are missing
        return catalogDataNames.some(
          (n) => String(n || "").toLowerCase().trim() === String(value || "").toLowerCase().trim()
        );
      }

      if (category === 4) {
        return integrations.some(
          (n) => String(n || "").toLowerCase().trim() === String(value || "").toLowerCase().trim()
        );
      }

      return true;
    });
  }, [allMcps, hasSidebarFilter, normalizedActiveFilter]);

  useEffect(() => {
    if (isSearching && searchTriggered) {
      const searchIds = searchData.map(item => item.assetId);
      // Filter agents by search results
      const filteredMap = new Map(filtered?.map(item => [item.asset_id, item]));
      const filterd_data = searchIds.map(id => filteredMap.get(id)).filter(Boolean);
      setFilteredData(filterd_data);
      // Filter MCPs by search results
      const mcpMap = new Map(sidebarFilteredMcps.map(item => [item.asset_id, item]));
      const filteredMcps = searchIds.map(id => mcpMap.get(id)).filter(Boolean);
      setFilteredMcpData(filteredMcps);
    }
    else {
      setFilteredData([]);
      setFilteredMcpData([]);
    }
  }, [searchText, searchData, filtered, sidebarFilteredMcps, searchTriggered])

  // Auto-switch tab when search results only contain one type
  useEffect(() => {
    if (isSearching && searchTriggered && !SearcgAgentLoading && !fetchMcpsLoading) {
      const hasAgents = filterdData.length > 0;
      const hasMcps = filteredMcpData.length > 0;
      if (!hasAgents && hasMcps) {
        setActiveView("mcps");
      } else if (hasAgents && !hasMcps) {
        setActiveView("agents");
      }
    }
  }, [filterdData, filteredMcpData, isSearching, searchTriggered, SearcgAgentLoading, fetchMcpsLoading]);

  const isAgentView = activeView === "agents";
  const showInitialAgentLoader = isAgentView && !isSearching && fetchAgentLoading;
  const showInitialMcpLoader = !isAgentView && !isSearching && fetchMcpsLoading;
  const showSectionLoader = showInitialAgentLoader || showInitialMcpLoader;
  const agentsToShow = isSearching && searchTriggered ? filterdData : filtered;
  const mcpsToShow = isSearching && searchTriggered ? filteredMcpData : sidebarFilteredMcps;

  useEffect(() => {
    if (allMcps.length > 0) {
      dispatch(setAllMcpDetails(allMcps));
    }
  }, [allMcps, dispatch]);
  const selectedCount = isAgentView ? agentsToShow.length : mcpsToShow.length;
  const selectedCountLabel = tr(
    isAgentView
      ? selectedCount === 1
        ? "common.agent"
        : "common.agents"
      : selectedCount === 1
        ? "common.mcp"
        : "common.mcps",
    {
      defaultValue: isAgentView
        ? selectedCount === 1
          ? "Agent"
          : "Agents"
        : selectedCount === 1
          ? "MCP"
          : "MCPs",
    }
  );
  const viewOptions = [
    {
      id: "agents",
      label: tr("common.agents", { defaultValue: "Agents" }),
    },
    {
      id: "mcps",
      label: tr("common.mcps", { defaultValue: "MCP Servers" }),
    },
  ];

  return (
    <div className="space-y-10 pt-2 md:space-y-12 md:pt-3">
      <div className="space-y-8 md:space-y-8">
        <div className="flex flex-col gap-5 md:min-h-[5.5rem] md:flex-row md:items-end md:justify-between md:gap-10">
          <div className="flex items-center gap-3 md:pb-1">
            <div className="flex flex-col">
            <h2 className={`text-xl font-semibold ${t.textPrimary}`}>
              {isSearching
                ? tr("ppl.marketplace.title.search", { defaultValue: "Search: {{query}}", query: searchText })
                : filterLabel
                  ? String(filterLabel).includes(":")
                    ? filterLabel.split(": ")[1]
                    : filterLabel
                  : isAgentView
                    ? tr("ppl.marketplace.title.allAgents", { defaultValue: "All Agents" })
                    : tr("common.mcps", { defaultValue: "MCPs" })}
            </h2>
            {showSectionLoader && (
              <p className={`text-sm ${t.textMuted}`}>{tr("common.loading", { defaultValue: "Loading..." })}</p>
            )}
            {isSearching && searchTriggered && SearcgAgentLoading && (
              <p className={`text-sm ${t.textMuted}`}>{tr("common.searching", { defaultValue: "Searching..." })}</p>
        )}
        </div>
            {filterLabel && (
              <button
                onClick={onClearFilter}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${a.softBg} ${a.softText} ${a.softHover} transition-colors`}
              >
                {filterLabel}
                <XCircle className="h-3 w-3" />
              </button>
            )}
          </div>
          <div className="flex flex-col items-start gap-5 md:items-end md:self-stretch md:justify-end">
            <Select value={activeView} onValueChange={setActiveView}>
              <SelectTrigger className={`h-10 w-[160px] px-3.5 text-sm font-medium ${isDarkTheme ? "rounded-[24px] border-[hsl(230_55%_34%)] bg-[hsl(183_34%_12%)] text-white shadow-none [&_svg]:text-[hsl(180_16%_72%)]" : `rounded-full border shadow-sm ${t.cardBg} ${t.border} ${t.textPrimary}`}`}>
                <SelectValue className={isDarkTheme ? "text-white" : ""} />
              </SelectTrigger>
              <SelectContent className={`${isDarkTheme ? "rounded-none border-[hsl(183_20%_40%)] bg-[hsl(183_31%_14%)] p-0 text-white shadow-none" : `${t.cardBg} ${t.border}`}`}>
                {viewOptions.map((viewOption) => (
                  <SelectItem key={viewOption.id} value={viewOption.id} className={`${isDarkTheme ? "rounded-none bg-transparent py-2 pl-8 pr-4 text-sm text-white focus:bg-[hsl(215_65%_49%)] focus:text-white data-[state=checked]:bg-[hsl(215_65%_49%)] data-[state=checked]:text-white data-[state=checked]:font-semibold [&_[data-radix-select-item-indicator]]:text-white" : "text-sm"}`}>
                    {viewOption.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {!(isSearching && searchTriggered && SearcgAgentLoading) && (
              <span className={`text-sm ${t.textMuted}`}>
                {selectedCount}{" "}{selectedCountLabel}
              </span>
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
              {!showInitialAgentLoader && !SearcgAgentLoading && agentsToShow.length > 0 && (
                agentsToShow.map((agent, i) => (
                  <PPLAgentCard
                    key={agent.asset_id}
                    agent={agent}
                    index={i}
                    onRun={() => setRunningAgent(agent)}
                    onDetails={() => onOpenDetails(agent, "agents")}
                    hideRun={agent.category === "skill"}
                    fetchFavorite={() => refetchFavoriteAgents()}
                    filterLabel={filterLabel}
                  />
                ))
              )}
              {!showInitialAgentLoader && !SearcgAgentLoading && isSearching && agentsToShow.length === 0 && (
                <p className={`text-sm ${t.textMuted}`}>
                  {tr("ppl.marketplace.noAgentsFound", { defaultValue: 'No agents found for "{{query}}"', query: searchText })}
                </p>
              )}

              {!showInitialAgentLoader && !isSearching && !SearcgAgentLoading && agentsToShow.length === 0 && (
                <p className={`text-sm ${t.textMuted}`}>{tr("common.noDataFound", { defaultValue: "No data found" })}</p>
              )}
            </motion.div>
          ) : (
            <motion.div
              key={filterLabel || "mcps"}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-3 gap-5"
            >
              {!showInitialMcpLoader && fetchMcpsError && (
                <p className={`text-sm ${t.textMuted}`}>
                  {fetchMcpsError?.message || tr("common.error.generic", { defaultValue: "Failed to load data" })}
                </p>
              )}
              {!showInitialMcpLoader && !SearcgAgentLoading && !fetchMcpsError && mcpsToShow.length > 0 && (
                mcpsToShow.map((mcp, i) => {
                  const assetId = mcp?.asset_id ?? mcp?.assetId ?? mcp?.id ?? mcp?.mcpId ?? `mcp_${i}`;
                  const mcpWithId = mcp?.asset_id ? mcp : { ...mcp, asset_id: assetId };
                  return (
                    <PPLMcpCard
                      key={String(assetId)}
                      mcp={mcpWithId}
                      index={i}
                      onDetails={() => onOpenDetails(mcpWithId, "mcps")}
                      filterLabel={filterLabel}
                    />
                  );
                })
              )}
              {!showInitialMcpLoader && !SearcgAgentLoading && !fetchMcpsError && isSearching && mcpsToShow.length === 0 && (
                <p className={`text-sm ${t.textMuted}`}>
                  {tr("ppl.marketplace.noMcpsFound", { defaultValue: 'No MCPs found for "{{query}}"', query: searchText })}
                </p>
              )}
              {!showInitialMcpLoader && !SearcgAgentLoading && !fetchMcpsError && !isSearching && mcpsToShow.length === 0 && (
                <p className={`text-sm ${t.textMuted}`}>{tr("common.noDataFound", { defaultValue: "No data found" })}</p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Active Runs Table */}
      {/* {isAgentView && (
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
      )} */}
    </div>
  );
}
