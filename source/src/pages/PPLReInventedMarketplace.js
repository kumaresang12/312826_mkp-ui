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
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious} from "@/components/ui/pagination";

import { accPplActiveAgents } from "@/data/accenturePplAgents";
import { fetchAgentQuery, fetchFavoriteAgentsQuery, fetchMCPsQuery } from "../helpers/GraphQL/Queries";
import { useLazyQuery, useQuery } from "@apollo/client/react";
import { setSelectedFavorite, setAllMcpDetails } from "../store/actions/common.action";
import { normalizeAgentsData, normalizeMcpsData } from "@/components/ppl/PPLReInventedUtils";

/** @typedef {'employee'|'consumer'|'orgadmin'|'engineering'} Persona */

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;

export default function PPLReInventedMarketplace() {
  const { t, filtered, totalAgentCount, agentPage, agentPageSize, setAgentPage, setRunningAgent, filterLabel, onClearFilter, activeFilter, searchText, searchData, searchTriggered, SearcgAgentLoading, fetchAgentLoading, persona = "employee" } = useOutletContext();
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
      agentPage={agentPage}
      agentPageSize={agentPageSize}
      setAgentPage={setAgentPage}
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
function MarketplaceTab({ t, filtered, totalAgentCount = 0, agentPage = 1, agentPageSize = 9, setAgentPage, setRunningAgent, onOpenDetails, filterLabel, activeFilter, searchData, searchText, searchTriggered, SearcgAgentLoading, fetchAgentLoading, onClearFilter, persona = "employee" }) {
  const marketplaceLocation = useLocation();
  const [activeView, setActiveView] = useState(marketplaceLocation.state?.view || "agents");
  const MCP_PAGE_SIZE = 9;
  const [mcpPage, setMcpPage] = useState(1);
  const { theme } = usePPLTheme();
  const isDarkTheme = theme === "dark";
  const a = accent(theme);
  const { t: tr } = useTranslation();
  const dispatch = useDispatch();
  const {enterpriseId} = useSelector((state) => state?.UserReducer);
  const selectedLanguage = useSelector((state) => state?.commonReducer?.currentLang);

  const { data: fetchFavoriteAgentsData, refetch:refetchFavoriteAgents } = useQuery(fetchFavoriteAgentsQuery, { variables: { enterpriseId: enterpriseId }, skip: !enterpriseId });
  const isSearching = searchText && searchText.trim().length > 0;
  const [fetchSearchAgents, { data: searchAgentsData, loading: searchAgentsLoading }] = useLazyQuery(fetchAgentQuery);

  const normalizedActiveFilter = activeFilter && typeof activeFilter === "object"
    ? activeFilter
    : { category: null, value: null, catalogDataId: null };
  const hasSidebarFilter =
    normalizedActiveFilter?.category != null && normalizedActiveFilter?.value != null;
  const hasSidebarCatalogFilter =
    normalizedActiveFilter?.category != null && normalizedActiveFilter?.catalogDataId != null;

  const searchIds = React.useMemo(() => {
    if (!isSearching || !searchTriggered) return [];
    const raw = Array.isArray(searchData) ? searchData : [];
    const ids = raw
      .map((item) => item?.assetId)
      .filter(Boolean)
      .map((id) => String(id).trim())
      .filter(Boolean);
    return Array.from(new Set(ids));
  }, [isSearching, searchTriggered, searchData]);

  const mcpFilterCategory = Number(normalizedActiveFilter.category);
  const shouldApplyMcpCatalogFilter =
    hasSidebarCatalogFilter && Number.isFinite(mcpFilterCategory);

  const fetchMcpsVariables = React.useMemo(() => ({
    lang: selectedLanguage,
    page: (isSearching && searchTriggered) ? null : mcpPage,
    limit: (isSearching && searchTriggered) ? null : MCP_PAGE_SIZE,
    assetIds: (isSearching && searchTriggered) ? searchIds : null,
    catalogId: shouldApplyMcpCatalogFilter ? Number(normalizedActiveFilter.category) : null,
    catalogDataId: shouldApplyMcpCatalogFilter ? Number(normalizedActiveFilter.catalogDataId) : null,
  }), [
    MCP_PAGE_SIZE,
    isSearching,
    mcpPage,
    normalizedActiveFilter.category,
    normalizedActiveFilter.catalogDataId,
    searchIds,
    searchTriggered,
    selectedLanguage,
    shouldApplyMcpCatalogFilter,
  ]);

  const { data: fetchMcpsData, loading: fetchMcpsLoading, error: fetchMcpsError } = useQuery(fetchMCPsQuery, {
    variables: fetchMcpsVariables,
    skip: (activeView !== "mcps" && !isSearching) || !selectedLanguage,
    fetchPolicy: "network-only",
    notifyOnNetworkStatusChange: true,
  });

  const[filterdData,setFilteredData]=useState([])
  const[filteredMcpData,setFilteredMcpData]=useState([])

  useEffect(() => {
    if (fetchFavoriteAgentsData?.fetchFavoriteAgents?.statusCode === 200) {
      dispatch(setSelectedFavorite(fetchFavoriteAgentsData?.fetchFavoriteAgents?.data?.favoriteAssets))
    }
  }, [fetchFavoriteAgentsData, dispatch])

  const allMcps = normalizeMcpsData(fetchMcpsData?.fetchMCPs?.data);

  const sidebarFilteredMcps = React.useMemo(() => {
    if (!hasSidebarFilter) return allMcps;

    const category = Number(normalizedActiveFilter.category);
    const value = normalizedActiveFilter.value;
    const catalogDataId = normalizedActiveFilter.catalogDataId;

    return allMcps.filter((mcp) => {
      const needle = String(value || "").toLowerCase().trim();
      const catalogIds = Array.isArray(mcp?.catalog_id)
        ? mcp.catalog_id
        : Array.isArray(mcp?.catalogId)
          ? mcp.catalogId
          : Array.isArray(mcp?.catalogIds)
            ? mcp.catalogIds
            : Array.isArray(mcp?.catalog)
              ? mcp.catalog
            : [];

      const catalogDataIds = Array.isArray(mcp?.catalog_data_id)
        ? mcp.catalog_data_id
        : Array.isArray(mcp?.catalogDataId)
          ? mcp.catalogDataId
          : Array.isArray(mcp?.catalogDataIds)
            ? mcp.catalogDataIds
            : Array.isArray(mcp?.catalog_data)
              ? mcp.catalog_data
              : Array.isArray(mcp?.catalogData)
                ? mcp.catalogData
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
      const nameMatches = catalogDataNames.some(
        (n) => String(n || "").toLowerCase().trim() === needle
      );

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

      const catalogDataIdNum = catalogDataId == null ? Number.NaN : Number(catalogDataId);
      const matchesIds =
        Number.isFinite(category) &&
        Number.isFinite(catalogDataIdNum) &&
        (Array.isArray(catalogIds) ? catalogIds : []).some((id) => Number(id) === category) &&
        (Array.isArray(catalogDataIds) ? catalogDataIds : []).some((id) => Number(id) === catalogDataIdNum);

      if (matchesIds) return true;

      if (category === 4) {
        // "System/Integration" filters can come from either integrations metadata
        // or catalog tagging, so support both.
        return (
          integrations.some((n) => String(n || "").toLowerCase().trim() === needle) ||
          nameMatches
        );
      }

      // Default: treat any other category as a catalog tag filter (works for new sidebar sections).
      return nameMatches;
    });
  }, [allMcps, hasSidebarFilter, normalizedActiveFilter]);
  const agentAudience = React.useMemo(() => {
    if (persona === "consumer") return ["external"];
    return ["internal"];
  }, [persona]);

  useEffect(() => {
    if (!isSearching || !searchTriggered) return;
    if (!selectedLanguage) return;

    if (searchIds.length === 0) {
      setFilteredData([]);
      return;
    }

    setFilteredData([]);
    fetchSearchAgents({
      variables: {
        lang: selectedLanguage,
        assetIds: searchIds,
        audience: agentAudience,
        catalogId: hasSidebarCatalogFilter ? Number(normalizedActiveFilter.category) : null,
        catalogDataId: hasSidebarCatalogFilter ? Number(normalizedActiveFilter.catalogDataId) : null,
      },
      fetchPolicy: "network-only",
    });
  }, [
    agentAudience,
    fetchSearchAgents,
    hasSidebarCatalogFilter,
    isSearching,
    normalizedActiveFilter.category,
    normalizedActiveFilter.catalogDataId,
    searchIds,
    searchTriggered,
    selectedLanguage,
  ]);

  useEffect(() => {
    if (!isSearching || !searchTriggered) return;
    if (searchAgentsData?.fetchAgents?.statusCode === 200) {
      const agents = normalizeAgentsData(searchAgentsData?.fetchAgents?.data);
      const byId = new Map(agents.map((ag) => [ag.asset_id, ag]));
      const ordered = searchIds.map((id) => byId.get(id)).filter(Boolean);
      setFilteredData(ordered);
    } else if (!searchAgentsLoading) {
      setFilteredData([]);
    }
  }, [isSearching, searchAgentsData, searchAgentsLoading, searchIds, searchTriggered]);

  useEffect(() => {
    if (isSearching && searchTriggered) {
      const mcpMap = new Map(sidebarFilteredMcps.map((item) => [item.asset_id, item]));
      const filteredMcps = searchIds.map((id) => mcpMap.get(id)).filter(Boolean);
      setFilteredMcpData(filteredMcps);
    } else {
      setFilteredData([]);
      setFilteredMcpData([]);
    }
  }, [isSearching, searchIds, searchTriggered, sidebarFilteredMcps]);

  // Auto-switch tab when search results only contain one type
  useEffect(() => {
    if (isSearching && searchTriggered && !SearcgAgentLoading && !searchAgentsLoading && !fetchMcpsLoading) {
      const hasAgents = filterdData.length > 0;
      const hasMcps = filteredMcpData.length > 0;
      if (!hasAgents && hasMcps) {
        setActiveView("mcps");
      } else if (hasAgents && !hasMcps) {
        setActiveView("agents");
      }
    }
  }, [filterdData, filteredMcpData, isSearching, searchTriggered, SearcgAgentLoading, searchAgentsLoading, fetchMcpsLoading]);

  const isAgentView = activeView === "agents";
  const showInitialAgentLoader = isAgentView && !isSearching && fetchAgentLoading;
  const showInitialMcpLoader = !isAgentView && !isSearching && fetchMcpsLoading;
  const showSectionLoader = showInitialAgentLoader || showInitialMcpLoader;
  const isSearchLoading = isSearching && searchTriggered && (SearcgAgentLoading || searchAgentsLoading || fetchMcpsLoading);
  const agentsToShow = isSearching && searchTriggered ? filterdData : filtered;
  const mcpsToShow = isSearching && searchTriggered ? filteredMcpData : sidebarFilteredMcps;

  useEffect(() => {
    setMcpPage(1);
  }, [activeView, normalizedActiveFilter.category, normalizedActiveFilter.catalogDataId, selectedLanguage]);

  useEffect(() => {
    if (allMcps.length > 0) {
      dispatch(setAllMcpDetails(allMcps));
    }
  }, [allMcps, dispatch]);

  const totalMcpCount = React.useMemo(() => {
    const c = fetchMcpsData?.fetchMCPs?.totalCount;
    return typeof c === "number" ? c : 0;
  }, [fetchMcpsData]);
  const selectedCount = isAgentView
    ? (isSearching && searchTriggered ? agentsToShow.length : totalAgentCount)
    : (isSearching && searchTriggered)
      ? mcpsToShow.length
      : (!hasSidebarFilter || shouldApplyMcpCatalogFilter)
        ? (totalMcpCount > 0 ? totalMcpCount : mcpsToShow.length)
        : mcpsToShow.length;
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
      label: tr("ppl.marketplace.view.mcpServers", { defaultValue: "MCP Servers" }),
    },
  ];

  const totalPages = Math.max(1, Math.ceil(Number(totalAgentCount || 0) / Number(agentPageSize || 9)));
  const currentPage = Math.min(Math.max(Number(agentPage || 1), 1), totalPages);
  const showAgentPagination = isAgentView && !isSearching && typeof setAgentPage === "function" && totalPages > 1;
  const paginationItems = React.useMemo(() => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    if (currentPage <= 4) return [1, 2, 3, 4, 5, "ellipsis", totalPages];
    if (currentPage >= totalPages - 3) return [1, "ellipsis", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    return [1, "ellipsis", currentPage - 1, currentPage, currentPage + 1, "ellipsis", totalPages];
  }, [currentPage, totalPages]);

  useEffect(() => {
    if (!showAgentPagination) return;
    if (agentPage > totalPages) setAgentPage(totalPages);
  }, [agentPage, setAgentPage, showAgentPagination, totalPages]);

  const totalMcpPages = Math.max(1, Math.ceil(Number(totalMcpCount || 0) / Number(MCP_PAGE_SIZE || 9)));
  const currentMcpPage = Math.min(Math.max(Number(mcpPage || 1), 1), totalMcpPages);
  const showMcpPagination = !isAgentView && !isSearching && typeof setMcpPage === "function" && totalMcpPages > 1;
  const mcpPaginationItems = React.useMemo(() => {
    if (totalMcpPages <= 7) return Array.from({ length: totalMcpPages }, (_, i) => i + 1);
    if (currentMcpPage <= 4) return [1, 2, 3, 4, 5, "ellipsis", totalMcpPages];
    if (currentMcpPage >= totalMcpPages - 3) return [1, "ellipsis", totalMcpPages - 4, totalMcpPages - 3, totalMcpPages - 2, totalMcpPages - 1, totalMcpPages];
    return [1, "ellipsis", currentMcpPage - 1, currentMcpPage, currentMcpPage + 1, "ellipsis", totalMcpPages];
  }, [currentMcpPage, totalMcpPages]);

  useEffect(() => {
    if (!showMcpPagination) return;
    if (mcpPage > totalMcpPages) setMcpPage(totalMcpPages);
  }, [mcpPage, setMcpPage, showMcpPagination, totalMcpPages]);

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
            {isSearching && searchTriggered && isSearchLoading && (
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
              {!showInitialAgentLoader && !isSearchLoading && agentsToShow.length > 0 && (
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
              {!showInitialAgentLoader && !isSearchLoading && isSearching && agentsToShow.length === 0 && (
                <p className={`text-sm ${t.textMuted}`}>
                  {tr("ppl.marketplace.noAgentsFound", { defaultValue: 'No agents found for "{{query}}"', query: searchText })}
                </p>
              )}

              {!showInitialAgentLoader && !isSearching && agentsToShow.length === 0 && (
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
              {!showInitialMcpLoader && !SearcgAgentLoading && !fetchMcpsError && !isSearchLoading && isSearching && mcpsToShow.length === 0 && (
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

        {showAgentPagination && (
          <div className="pt-4">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (currentPage > 1) setAgentPage(currentPage - 1);
                    }}
                    className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>

                {paginationItems.map((item, idx) => (
                  item === "ellipsis" ? (
                    <PaginationItem key={`ellipsis_${idx}`}>
                      <PaginationEllipsis />
                    </PaginationItem>
                  ) : (
                    <PaginationItem key={item}>
                      <PaginationLink
                        href="#"
                        isActive={item === currentPage}
                        onClick={(e) => {
                          e.preventDefault();
                          if (item !== currentPage) setAgentPage(item);
                        }}
                      >
                        {item}
                      </PaginationLink>
                    </PaginationItem>
                  )
                ))}

                <PaginationItem>
                  <PaginationNext
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (currentPage < totalPages) setAgentPage(currentPage + 1);
                    }}
                    className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}

        {showMcpPagination && (
          <div className="pt-4">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (currentMcpPage > 1) setMcpPage(currentMcpPage - 1);
                    }}
                    className={currentMcpPage === 1 ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>

                {mcpPaginationItems.map((item, idx) => (
                  item === "ellipsis" ? (
                    <PaginationItem key={`mcp_ellipsis_${idx}`}>
                      <PaginationEllipsis />
                    </PaginationItem>
                  ) : (
                    <PaginationItem key={`mcp_${item}`}>
                      <PaginationLink
                        href="#"
                        isActive={item === currentMcpPage}
                        onClick={(e) => {
                          e.preventDefault();
                          if (item !== currentMcpPage) setMcpPage(item);
                        }}
                      >
                        {item}
                      </PaginationLink>
                    </PaginationItem>
                  )
                ))}

                <PaginationItem>
                  <PaginationNext
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (currentMcpPage < totalMcpPages) setMcpPage(currentMcpPage + 1);
                    }}
                    className={currentMcpPage === totalMcpPages ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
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
