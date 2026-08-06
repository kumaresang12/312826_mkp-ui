import React, { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bot, Server, XCircle } from "lucide-react";
import { useLocation, useNavigate, useOutletContext } from "react-router-dom";
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from "react-i18next";
import PPLAgentCard from "@/components/ppl/PPLAgentCard";
import PPLAssetPreviewCard from "@/components/ppl/PPLAssetPreviewCard";
import PPLMcpCard from "@/components/ppl/PPLMcpCard";
import { accent, usePPLTheme } from "@/components/ppl/PPLThemeContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious} from "@/components/ui/pagination";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

import { fetchFavoriteAgentsQuery, fetchAgentRunCountsQuery } from "../helpers/GraphQL/Queries";
import { useMutation, useQuery } from "@apollo/client/react";
import { addFavoriteAssetMutation, removeFavoriteAssetMutation } from "../helpers/GraphQL/Mutations";
import { setSelectedFavorite } from "../store/actions/common.action";
import { runAgentFlow } from "@/helpers/runAgentFlow";
import { buildPrioritizedSearchIds } from "@/components/ppl/PPLReInventedUtils";

/** @typedef {'employee'|'consumer'|'orgadmin'|'engineering'} Persona */

// eslint no-unused-vars doesn't count JSX member usage (e.g. <motion.div />)
const _motion = motion;
const EMPTY_ASSETS = [];
const EMPTY_FILTER = { category: null, value: null, catalogDataId: null };

function getAssetCatalogMetadata(asset) {
  const catalogIds = Array.isArray(asset?.catalog_id)
    ? asset.catalog_id
    : Array.isArray(asset?.catalogId)
      ? asset.catalogId
      : Array.isArray(asset?.catalogIds)
        ? asset.catalogIds
        : Array.isArray(asset?.catalog)
          ? asset.catalog
          : asset?.catalog_id != null
            ? [asset.catalog_id]
            : asset?.catalogId != null
              ? [asset.catalogId]
              : [];

  const catalogDataIds = Array.isArray(asset?.catalog_data_id)
    ? asset.catalog_data_id
    : Array.isArray(asset?.catalogDataId)
      ? asset.catalogDataId
      : Array.isArray(asset?.catalogDataIds)
        ? asset.catalogDataIds
        : Array.isArray(asset?.catalog_data)
          ? asset.catalog_data
          : Array.isArray(asset?.catalogData)
            ? asset.catalogData
            : asset?.catalog_data_id != null
              ? [asset.catalog_data_id]
              : asset?.catalogDataId != null
                ? [asset.catalogDataId]
                : [];

  const catalogDataNames = Array.isArray(asset?.catalog_data_names)
    ? asset.catalog_data_names
    : asset?.catalog_data_name
      ? [asset.catalog_data_name]
      : Array.isArray(asset?.catalogDataNames)
        ? asset.catalogDataNames
        : asset?.catalogDataName
          ? [asset.catalogDataName]
          : [];

  const integrationsRaw =
    asset?.integrations ??
    asset?.clients ??
    asset?.supportedClients ??
    asset?.supported_clients ??
    asset?.clientConfigurations;

  const integrations = Array.isArray(integrationsRaw)
    ? integrationsRaw.filter(Boolean)
    : typeof integrationsRaw === "string"
      ? integrationsRaw.split(",").map((value) => String(value).trim()).filter(Boolean)
      : [];

  return { catalogIds, catalogDataIds, catalogDataNames, integrations };
}

export function matchesCatalogFilter(asset, filter) {
  if (!filter) return true;

  const category = Number(filter.category);
  const catalogDataIdNum = filter.catalogDataId == null ? Number.NaN : Number(filter.catalogDataId);
  const needle = String(filter.value || "").toLowerCase().trim();
  const { catalogIds, catalogDataIds, catalogDataNames, integrations } = getAssetCatalogMetadata(asset);

  const matchesIds =
    Number.isFinite(category) &&
    Number.isFinite(catalogDataIdNum) &&
    catalogIds.some((id) => Number(id) === category) &&
    catalogDataIds.some((id) => Number(id) === catalogDataIdNum);

  if (matchesIds) return true;
  if (!needle) return false;

  const nameMatches = catalogDataNames.some((name) => String(name || "").toLowerCase().trim() === needle);

  if (category === 4) {
    return integrations.some((integration) => String(integration || "").toLowerCase().trim() === needle) || nameMatches;
  }

  return nameMatches;
}


export default function PPLReInventedMarketplace() {
  const { t, filtered, totalAgentCount, agentPage, agentPageSize, setAgentPage, setRunningAgent, filterLabel, onClearFilter, activeFilter, activeFilters, setActiveFilters, onClearActiveFilters, marketplaceView, setMarketplaceView, marketplaceVariant, searchText, searchData, allAgentsData = [], allMcpsData = [], searchTriggered, SearcgAgentLoading, fetchAgentLoading, persona = "employee" } = useOutletContext();
  const navigate = useNavigate();
  const location = useLocation();

  const onOpenDetails = (agent, view = "agents") => {
    navigate(`../details/${agent.asset_id}`, { state: { from: location.pathname, view } });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex-1">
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
          activeFilters={activeFilters}
          setActiveFilters={setActiveFilters}
          onClearActiveFilters={onClearActiveFilters}
          marketplaceView={marketplaceView}
          setMarketplaceView={setMarketplaceView}
          marketplaceVariant={marketplaceVariant}
          onClearFilter={onClearFilter}
          searchText={searchText}
          searchData={searchData}
          allAgentsData={allAgentsData}
          allMcpsData={allMcpsData}
          SearcgAgentLoading={SearcgAgentLoading}
          fetchAgentLoading={fetchAgentLoading}
          persona={persona}
          searchTriggered={searchTriggered}
        />
      </div>
    </div>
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
 * @param {Array<any>} [props.activeFilters]
 * @param {(filters: Array<any>) => void} [props.setActiveFilters]
 * @param {() => void} props.onClearFilter
 * @param {() => void} [props.onClearActiveFilters]
 * @param {string} [props.marketplaceView]
 * @param {(view: string) => void} [props.setMarketplaceView]
 * @param {string} [props.marketplaceVariant]
 * @param {Persona} [props.persona]
 */
function MarketplaceTab({ t, filtered, totalAgentCount = 0, agentPage = 1, agentPageSize = 9, setAgentPage, setRunningAgent, onOpenDetails, filterLabel, activeFilter, activeFilters = [], setActiveFilters, onClearActiveFilters, marketplaceView, setMarketplaceView, marketplaceVariant = "default", searchData, searchText, allAgentsData = [], allMcpsData = [], searchTriggered, SearcgAgentLoading, fetchAgentLoading, onClearFilter, persona = "employee" }) {
  const marketplaceLocation = useLocation();
  const MCP_PAGE_SIZE = 6;
  const DATA_PRODUCT_PAGE_SIZE = 6;
  const [mcpPage, setMcpPage] = useState(1);
  const [dataProductPage, setDataProductPage] = useState(1);
  const [isFiltersModalOpen, setIsFiltersModalOpen] = useState(false);
  const { theme } = usePPLTheme();
  const isDarkTheme = theme === "dark";
  const a = accent(theme);
  const { t: tr } = useTranslation();
  const dispatch = useDispatch();
  const {enterpriseId} = useSelector((state) => state?.UserReducer);
  const selectedFavorite = useSelector((state) => state?.commonReducer?.selectedFavorite) ?? [];
  const selectedLanguage = useSelector((state) => state?.commonReducer?.currentLang);
  const allAgents = useSelector((state) => state?.commonReducer?.allAssetsDetails) || EMPTY_ASSETS;
  const allMcps = useSelector((state) => state?.commonReducer?.allMcpDetails) || EMPTY_ASSETS;
  const allDataProducts = useSelector((state) => state?.commonReducer?.allDataProductDetails) || EMPTY_ASSETS;
  const activeView = marketplaceView || marketplaceLocation.state?.view || "agents";
  const [addFavoriteAsset] = useMutation(addFavoriteAssetMutation);
  const [removeFavoriteAsset] = useMutation(removeFavoriteAssetMutation);

  const handleViewChange = (value) => {
    if (typeof setMarketplaceView === "function" && value !== activeView) {
      setMarketplaceView(value);
    }
  };

  const { data: fetchFavoriteAgentsData, refetch:refetchFavoriteAgents } = useQuery(fetchFavoriteAgentsQuery, { variables: { enterpriseId: enterpriseId, lang: selectedLanguage }, skip: !enterpriseId });
  const isSearching = searchText && searchText.trim().length > 0;

  // ── Agent run counts (rendered on each agent tile, bumped on "Run Agent") ──
  const [agentRunCounts, setAgentRunCounts] = useState({});
  const agentAssetIds = React.useMemo(
    () => (Array.isArray(allAgents) ? allAgents.map((a) => a?.asset_id).filter(Boolean) : []),
    [allAgents]
  );
  const { data: fetchAgentRunCountsData } = useQuery(fetchAgentRunCountsQuery, {
    variables: { assetIds: agentAssetIds },
    skip: agentAssetIds.length === 0,
  });

  useEffect(() => {
    const result = fetchAgentRunCountsData?.fetchAgentRunCounts;
    if (result?.statusCode === 200 && Array.isArray(result.data)) {
      setAgentRunCounts((prev) => {
        const next = { ...prev };
        result.data.forEach((row) => {
          if (row?.asset_id) next[row.asset_id] = row.runagent_count ?? 0;
        });
        return next;
      });
    }
  }, [fetchAgentRunCountsData]);

  const handleAgentRunCountChange = useCallback((assetId, newCount) => {
    setAgentRunCounts((prev) => ({ ...prev, [assetId]: newCount }));
  }, []);

  const normalizedActiveFilter = React.useMemo(() => (
    activeFilter && typeof activeFilter === "object"
      ? activeFilter
      : EMPTY_FILTER
  ), [activeFilter]);

  const localSearchAssets = React.useMemo(() => [...allAgents, ...allMcps, ...allDataProducts], [allAgents, allMcps, allDataProducts]);

  const searchIds = React.useMemo(() => {
    if (!isSearching || !searchTriggered) return [];
    return buildPrioritizedSearchIds(searchData, localSearchAssets, searchText);
  }, [isSearching, localSearchAssets, searchText, searchTriggered, searchData]);

  useEffect(() => {
    if (fetchFavoriteAgentsData?.fetchFavoriteAgents?.statusCode === 200) {
      dispatch(setSelectedFavorite(fetchFavoriteAgentsData?.fetchFavoriteAgents?.data?.favoriteAssets))
    }
  }, [fetchFavoriteAgentsData, dispatch])

  const handleToggleFavorite = async (asset) => {
    if (!enterpriseId || !asset?.asset_id) return;

    const isFavorite = selectedFavorite.some((item) => item?.asset_id === asset.asset_id);

    try {
      if (isFavorite) {
        const response = await removeFavoriteAsset({
          variables: { assetId: asset.asset_id, enterpriseId },
        });

        if (response?.data?.removeFavoriteAsset?.statusCode === 200) {
          await refetchFavoriteAgents();
        }
        return;
      }

      const response = await addFavoriteAsset({
        variables: { assetId: asset.asset_id, enterpriseId },
      });

      if (response?.data?.addFavoriteAsset?.statusCode === 200) {
        await refetchFavoriteAgents();
      }
    } catch (error) {
      console.error("Favorite update error", error);
    }
  };

  const handleRunAgent = async (agent) => {
    try {
      await runAgentFlow({
        agent,
        enterpriseId,
        dispatch,
        onRunNoUi: setRunningAgent,
      });
    } catch (error) {
      console.error("Session error", error);
    }
  };

  const normalizedActiveFilters = React.useMemo(() => (
    Array.isArray(activeFilters)
      ? activeFilters.filter((filter) => filter && (filter.catalogDataId != null || filter.value != null))
      : []
  ), [activeFilters]);
  const hasSidebarFilter =
    normalizedActiveFilter?.category != null &&
    normalizedActiveFilter?.catalogDataId != null;
  const effectiveFilters = React.useMemo(() => (
    normalizedActiveFilters.length > 0
      ? normalizedActiveFilters
      : hasSidebarFilter
        ? [normalizedActiveFilter]
        : []
  ), [hasSidebarFilter, normalizedActiveFilter, normalizedActiveFilters]);
  const hasEffectiveFilters = effectiveFilters.length > 0;

  const matchesEffectiveFilters = React.useCallback(
    (asset) => !hasEffectiveFilters || effectiveFilters.some((filter) => matchesCatalogFilter(asset, filter)),
    [effectiveFilters, hasEffectiveFilters]
  );

  const singleFilterKey = `${normalizedActiveFilter?.category ?? ""}-${normalizedActiveFilter?.catalogDataId ?? ""}-${normalizedActiveFilter?.value ?? ""}`;
  const activeFiltersKey = React.useMemo(
    () => normalizedActiveFilters
      .map((filter) => `${filter.category ?? ""}-${filter.catalogDataId ?? ""}-${filter.value ?? ""}`)
      .sort()
      .join("|"),
    [normalizedActiveFilters]
  );

  const sourceAgents = React.useMemo(() => {
    const hasAllAgents = Array.isArray(allAgents) && allAgents.length > 0;
    const pageAgents = Array.isArray(filtered) ? filtered : [];

    // Explore/filter-heavy view should use the full dataset only
    // to avoid flicker between paged and full query results.
    if (marketplaceVariant === "preview") {
      return hasAllAgents ? allAgents : [];
    }

    return hasAllAgents ? allAgents : pageAgents;
  }, [allAgents, filtered, marketplaceVariant]);

  const filteredAgentsResults = React.useMemo(() => {
    let nextAgents = sourceAgents;

    if (hasEffectiveFilters) {
      nextAgents = nextAgents.filter(matchesEffectiveFilters);
    }

    if (isSearching && searchTriggered) {
      if (searchIds.length === 0) {
        return [];
      }

      const agentMap = new Map(
        nextAgents.map((agent) => [String(agent?.asset_id || "").trim(), agent])
      );

      return searchIds
        .map((id) => agentMap.get(String(id || "").trim()))
        .filter(Boolean);
    }

    return nextAgents;
  }, [hasEffectiveFilters, isSearching, matchesEffectiveFilters, searchIds, searchTriggered, sourceAgents]);

  const filteredMcpResults = React.useMemo(() => {
    let nextMcps = Array.isArray(allMcps) ? allMcps : [];

    if (hasEffectiveFilters) {
      nextMcps = nextMcps.filter(matchesEffectiveFilters);
    }

    if (isSearching && searchTriggered) {
      if (searchIds.length === 0) {
        return [];
      }

      const mcpMap = new Map(
        nextMcps.map((mcp) => [String(mcp?.asset_id || "").trim(), mcp])
      );

      return searchIds
        .map((id) => mcpMap.get(String(id || "").trim()))
        .filter(Boolean);
    }

    return nextMcps;
  }, [allMcps, hasEffectiveFilters, isSearching, matchesEffectiveFilters, searchIds, searchTriggered]);

  const filteredDataProductResults = React.useMemo(() => {
    let nextDataProducts = Array.isArray(allDataProducts) ? allDataProducts : [];

    if (hasEffectiveFilters) {
      nextDataProducts = nextDataProducts.filter(matchesEffectiveFilters);
    }

    if (isSearching && searchTriggered) {
      if (searchIds.length === 0) {
        return [];
      }
      const dataProductMap = new Map(
        nextDataProducts.map((dp) => [String(dp?.asset_id || "").trim(), dp])
      );
      return searchIds
        .map((id) => dataProductMap.get(String(id || "").trim()))
        .filter(Boolean);
    }

    return nextDataProducts;
  }, [allDataProducts, hasEffectiveFilters, isSearching, matchesEffectiveFilters, searchIds, searchTriggered]);

  // Auto-switch tab when search results only contain one type
  useEffect(() => {
    if (isSearching && searchTriggered && !SearcgAgentLoading && typeof setMarketplaceView === "function") {
      const hasAgents = filteredAgentsResults.length > 0;
      const hasMcps = filteredMcpResults.length > 0;
      const hasDataProducts = filteredDataProductResults.length > 0;
      if (!hasAgents && !hasDataProducts && hasMcps && activeView !== "mcps") {
        setMarketplaceView("mcps");
      } else if (hasAgents && !hasMcps && activeView !== "agents") {
        setMarketplaceView("agents");
      } else if (!hasAgents && !hasMcps && hasDataProducts && activeView !== "data_products") {
        setMarketplaceView("data_products");
      }
    }
  }, [activeView, filteredAgentsResults.length, filteredDataProductResults.length, filteredMcpResults.length, isSearching, searchTriggered, SearcgAgentLoading, setMarketplaceView]);

  useEffect(() => {
    if (isSearching || typeof setMarketplaceView !== "function") return;

    const hasFilterContext = hasEffectiveFilters;
    if (!hasFilterContext) return;

    const hasAgents = filteredAgentsResults.length > 0;
    const hasMcps = filteredMcpResults.length > 0;
    const hasDataProducts = filteredDataProductResults.length > 0;

    if (!hasAgents && !hasDataProducts && hasMcps && activeView !== "mcps") {
      setMarketplaceView("mcps");
    } else if (hasAgents && !hasMcps && activeView !== "agents") {
      setMarketplaceView("agents");
    } else if (!hasAgents && !hasMcps && hasDataProducts && activeView !== "data_products") {
      setMarketplaceView("data_products");
    }
  }, [activeView, filteredAgentsResults.length, filteredDataProductResults.length, filteredMcpResults.length, hasEffectiveFilters, isSearching, setMarketplaceView]);

  const isAgentView = activeView === "agents";
  const isDataProductsView = activeView === "data_products";
  const showInitialAgentLoader = isAgentView && !isSearching && fetchAgentLoading && sourceAgents.length === 0;
  const showInitialMcpLoader = false;
  const showSectionLoader = showInitialAgentLoader || showInitialMcpLoader;
  const isSearchLoading = isSearching && searchTriggered && SearcgAgentLoading;
  const usePreviewCards = marketplaceVariant === "preview";
  const totalAgentTiles = filteredAgentsResults.length;
  const totalMcpTiles = filteredMcpResults.length;
  const totalDataProductTiles = filteredDataProductResults.length;

  const totalPages = Math.max(1, Math.ceil(Number(totalAgentTiles || 0) / Number(agentPageSize || 6)));
  const currentPage = Math.min(Math.max(Number(agentPage || 1), 1), totalPages);
  const totalMcpPages = Math.max(1, Math.ceil(Number(totalMcpTiles || 0) / Number(MCP_PAGE_SIZE || 6)));
  const currentMcpPage = Math.min(Math.max(Number(mcpPage || 1), 1), totalMcpPages);
  const totalDataProductPages = Math.max(1, Math.ceil(Number(totalDataProductTiles || 0) / Number(DATA_PRODUCT_PAGE_SIZE || 6)));
  const currentDataProductPage = Math.min(Math.max(Number(dataProductPage || 1), 1), totalDataProductPages);

  const agentsForDisplay = React.useMemo(() => {
    if (isSearching) return filteredAgentsResults;
    const start = (currentPage - 1) * agentPageSize;
    return filteredAgentsResults.slice(start, start + agentPageSize);
  }, [agentPageSize, currentPage, filteredAgentsResults, isSearching]);

  const mcpsForDisplay = React.useMemo(() => {
    if (isSearching) return filteredMcpResults;
    const start = (currentMcpPage - 1) * MCP_PAGE_SIZE;
    return filteredMcpResults.slice(start, start + MCP_PAGE_SIZE);
  }, [MCP_PAGE_SIZE, currentMcpPage, filteredMcpResults, isSearching]);

  const dataProductsForDisplay = React.useMemo(() => {
    if (isSearching) return filteredDataProductResults;
    const start = (currentDataProductPage - 1) * DATA_PRODUCT_PAGE_SIZE;
    return filteredDataProductResults.slice(start, start + DATA_PRODUCT_PAGE_SIZE);
  }, [DATA_PRODUCT_PAGE_SIZE, currentDataProductPage, filteredDataProductResults, isSearching]);

  useEffect(() => {
    if (typeof setAgentPage === "function") {
      setAgentPage(1);
    }
    setMcpPage(1);
    setDataProductPage(1);
  }, [activeFiltersKey, activeView, searchTriggered, selectedLanguage, setAgentPage, singleFilterKey]);

  const selectedCount = isAgentView
    ? totalAgentTiles
    : isDataProductsView
      ? totalDataProductTiles
      : totalMcpTiles;
  const selectedCountLabel = tr(
    isAgentView
      ? selectedCount === 1
        ? "common.agent"
        : "common.agents"
      : isDataProductsView
        ? "ppl.reinventedLanding.tabs.dataProducts"
        : selectedCount === 1
          ? "common.mcp"
          : "common.mcps",
    {
      defaultValue: isAgentView
        ? selectedCount === 1
          ? "Agent"
          : "Agents"
        : isDataProductsView
          ? "Data Products"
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
    {
      id: "data_products",
      label: tr("ppl.reinventedLanding.tabs.dataProducts", { defaultValue: "Data Products" }),
    },
  ];

  const showAgentPagination = isAgentView && !isSearching && typeof setAgentPage === "function" && totalPages > 1 && agentsForDisplay.length > 0;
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

  const showMcpPagination = !isAgentView && !isDataProductsView && !isSearching && typeof setMcpPage === "function" && totalMcpPages > 1 && mcpsForDisplay.length > 0;
  const showDataProductPagination = isDataProductsView && !isSearching && totalDataProductPages > 1 && dataProductsForDisplay.length > 0;
  const mcpPaginationItems = React.useMemo(() => {
    if (totalMcpPages <= 7) return Array.from({ length: totalMcpPages }, (_, i) => i + 1);
    if (currentMcpPage <= 4) return [1, 2, 3, 4, 5, "ellipsis", totalMcpPages];
    if (currentMcpPage >= totalMcpPages - 3) return [1, "ellipsis", totalMcpPages - 4, totalMcpPages - 3, totalMcpPages - 2, totalMcpPages - 1, totalMcpPages];
    return [1, "ellipsis", currentMcpPage - 1, currentMcpPage, currentMcpPage + 1, "ellipsis", totalMcpPages];
  }, [currentMcpPage, totalMcpPages]);

  const dataProductPaginationItems = React.useMemo(() => {
    if (totalDataProductPages <= 7) return Array.from({ length: totalDataProductPages }, (_, i) => i + 1);
    if (currentDataProductPage <= 4) return [1, 2, 3, 4, 5, "ellipsis", totalDataProductPages];
    if (currentDataProductPage >= totalDataProductPages - 3) return [1, "ellipsis", totalDataProductPages - 4, totalDataProductPages - 3, totalDataProductPages - 2, totalDataProductPages - 1, totalDataProductPages];
    return [1, "ellipsis", currentDataProductPage - 1, currentDataProductPage, currentDataProductPage + 1, "ellipsis", totalDataProductPages];
  }, [currentDataProductPage, totalDataProductPages]);

  useEffect(() => {
    if (!showMcpPagination) return;
    if (mcpPage > totalMcpPages) setMcpPage(totalMcpPages);
  }, [mcpPage, setMcpPage, showMcpPagination, totalMcpPages]);

  useEffect(() => {
    if (!showDataProductPagination) return;
    if (dataProductPage > totalDataProductPages) setDataProductPage(totalDataProductPages);
  }, [dataProductPage, showDataProductPagination, totalDataProductPages]);

  const showHeaderRow = !usePreviewCards || filterLabel || hasEffectiveFilters;
  const layoutSpacing = usePreviewCards ? "space-y-6" : "space-y-10 pt-2 md:space-y-12 md:pt-3";
  const sectionSpacing = usePreviewCards
    ? (showHeaderRow ? "space-y-4" : "space-y-0")
    : "space-y-8 md:space-y-8";
  const hasPagination = showAgentPagination || showMcpPagination || showDataProductPagination;

  return (
    <div className={`${layoutSpacing} ${hasPagination ? "flex h-full flex-col" : ""}`}>
      <div className={`${sectionSpacing} ${hasPagination ? "flex flex-1 flex-col" : ""}`}>
        {showHeaderRow && (
          <div className={usePreviewCards ? "flex flex-col gap-3 md:flex-row md:items-center md:justify-between" : "flex flex-col gap-5 md:flex-row md:items-start md:justify-between md:gap-10"}>
            <div className={usePreviewCards ? "flex flex-col gap-3 flex-1" : "flex flex-col gap-3 flex-1 md:pb-1"}>
              {!usePreviewCards && (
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
                          : isDataProductsView
                            ? tr("ppl.reinventedLanding.tabs.dataProducts", { defaultValue: "Data Products" })
                            : tr("common.mcps", { defaultValue: "MCPs" })}
                  </h2>
                  {showSectionLoader && (
                    <p className={`text-sm ${t.textMuted}`}>{tr("common.loading", { defaultValue: "Loading..." })}</p>
                  )}
                  {isSearching && searchTriggered && isSearchLoading && (
                    <p className={`text-sm ${t.textMuted}`}>{tr("common.searching", { defaultValue: "Searching..." })}</p>
                  )}
                </div>
              )}
              {(filterLabel || hasEffectiveFilters) && (
                 <div className="flex items-center gap-2 overflow-hidden">
                  {hasEffectiveFilters ? (
                    <>
                      <span className={`text-xs font-medium ${t.textMuted} flex-shrink-0`}>Filters:</span>
                      {(() => {
                        const MAX_VISIBLE_FILTERS = 4;
                        const visibleFilters = effectiveFilters.slice(0, MAX_VISIBLE_FILTERS);
                        const remainingCount = effectiveFilters.length - MAX_VISIBLE_FILTERS;
                        
                        return (
                          <>
                            {visibleFilters.map((filter, index) => (
                              <button
                                key={`${filter.category}-${filter.catalogDataId}-${index}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (typeof setActiveFilters === "function") {
                                    const nextFilters = effectiveFilters.filter(
                                      (f) => !(Number(f.category) === Number(filter.category) && Number(f.catalogDataId) === Number(filter.catalogDataId))
                                    );
                                    setActiveFilters(nextFilters);
                                  }
                                }}
                                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${a.softBg} ${a.softText} ${a.softHover} transition-colors flex-shrink-0`}
                              >
                                <span>{filter.value}</span>
                                <XCircle className="h-3 w-3 flex-shrink-0" />
                              </button>
                            ))}
                            {remainingCount > 0 && (
                              <Popover open={isFiltersModalOpen} onOpenChange={setIsFiltersModalOpen}>
                                <PopoverTrigger asChild>
                                  <button
                                    className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${a.softBg} ${a.softText} ${a.softHover} transition-colors flex-shrink-0 cursor-pointer`}
                                  >
                                    +{remainingCount}
                                  </button>
                                </PopoverTrigger>
                                <PopoverContent 
                                  side="bottom" 
                                  align="start"
                                  className={`w-auto max-w-[350px] p-0 ${t.cardBg} ${t.border} ${t.textPrimary}`}
                                >
                                  <div 
                                    className={`p-3 filters-popover-scroll ${remainingCount > 4 ? 'max-h-[150px] overflow-y-scroll' : ''}`}
                                  >
                                    <div className="flex flex-wrap gap-2">
                                      {effectiveFilters.slice(4).map((filter, index) => (
                                        <button
                                          key={`${filter.category}-${filter.catalogDataId}-${index}`}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            if (typeof setActiveFilters === "function") {
                                              const nextFilters = effectiveFilters.filter(
                                                (f) => !(Number(f.category) === Number(filter.category) && Number(f.catalogDataId) === Number(filter.catalogDataId))
                                              );
                                              setActiveFilters(nextFilters);
                                              if (nextFilters.length <= 4) {
                                                setIsFiltersModalOpen(false);
                                              }
                                            }
                                          }}
                                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${a.softBg} ${a.softText} ${a.softHover} transition-colors`}
                                        >
                                          <span>{filter.value}</span>
                                          <XCircle className="h-3.5 w-3.5 flex-shrink-0" />
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                </PopoverContent>
                              </Popover>
                            )}
                            <button
                              onClick={
                                typeof onClearActiveFilters === "function"
                                  ? onClearActiveFilters
                                  : () => {
                                      if (typeof setActiveFilters === "function") {
                                        setActiveFilters([]);
                                      }
                                    }
                              }
                              className={`text-xs font-semibold ${a.softText} hover:opacity-80 underline flex-shrink-0 ml-1`}
                            >
                              {tr("common.clearAll", { defaultValue: "Clear All" })}
                            </button>
                          </>
                        );
                      })()}
                    </>
                  ) : (
                    <button
                      onClick={onClearFilter}
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${a.softBg} ${a.softText} ${a.softHover} transition-colors`}
                    >
                      <span>{filterLabel}</span>
                      <XCircle className="h-3 w-3 flex-shrink-0" />
                    </button>
                  )}
                </div>
              )}
            </div>
            {!usePreviewCards && (
              <div className="flex flex-col items-start gap-5 md:items-end md:self-stretch md:justify-end">
                <Select value={activeView} onValueChange={handleViewChange}>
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
            )}
          </div>
        )}
        <AnimatePresence mode="wait">
          {isAgentView ? (
            <motion.div
              key={(filterLabel || hasEffectiveFilters) ? `${filterLabel || "filters"}-agents` : "agents"}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-3 gap-5"
            >
              {!showInitialAgentLoader && !isSearchLoading && agentsForDisplay.length > 0 && (
                agentsForDisplay.map((agent, i) => (
                  usePreviewCards ? (
                    <PPLAssetPreviewCard
                      key={agent.asset_id}
                      asset={agent}
                      type="agents"
                      light={!isDarkTheme}
                      isFavorite={selectedFavorite.some((item) => item?.asset_id === agent.asset_id)}
                      onToggleFavorite={handleToggleFavorite}
                      onPrimary={() => handleRunAgent(agent)}
                      onDetails={() => onOpenDetails(agent, "agents")}
                    />
                  ) : (
                    <PPLAgentCard
                      key={agent.asset_id}
                      agent={agent}
                      index={i}
                      onRun={() => setRunningAgent(agent)}
                      onDetails={() => onOpenDetails(agent, "agents")}
                      hideRun={agent.category === "skill"}
                      fetchFavorite={() => refetchFavoriteAgents()}
                      filterLabel={filterLabel}
                      runCount={agentRunCounts[agent.asset_id]}
                      onRunCountChange={handleAgentRunCountChange}
                    />
                  )
                ))
              )}
              {!showInitialAgentLoader && !isSearchLoading && isSearching && agentsForDisplay.length === 0 && (
                <p className={`text-sm ${t.textMuted}`}>
                  {tr("ppl.marketplace.noAgentsFound", { defaultValue: 'No agents found for "{{query}}"', query: searchText })}
                </p>
              )}

              {!showInitialAgentLoader && !isSearching && agentsForDisplay.length === 0 && (
                <p className={`text-sm ${t.textMuted}`}>{tr("common.noDataFound", { defaultValue: "No data found" })}</p>
              )}
            </motion.div>
          ) : isDataProductsView ? (
            <motion.div
              key={(filterLabel || hasEffectiveFilters) ? `${filterLabel || "filters"}-data_products` : "data_products"}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-3 gap-5"
            >
              {!SearcgAgentLoading && dataProductsForDisplay.length > 0 && (
                dataProductsForDisplay.map((dp, i) => {
                  const assetId = dp?.asset_id ?? dp?.id ?? `dp_${i}`;
                  const dpWithId = dp?.asset_id ? dp : { ...dp, asset_id: assetId };
                  return usePreviewCards ? (
                    <PPLAssetPreviewCard
                      key={String(assetId)}
                      asset={dpWithId}
                      type="data_products"
                      light={!isDarkTheme}
                      isFavorite={selectedFavorite.some((item) => item?.asset_id === dpWithId.asset_id)}
                      onToggleFavorite={handleToggleFavorite}
                      onPrimary={() => onOpenDetails(dpWithId, "data_products")}
                      onDetails={() => onOpenDetails(dpWithId, "data_products")}
                    />
                  ) : (
                    <PPLAgentCard
                      key={String(assetId)}
                      agent={dpWithId}
                      index={i}
                      onRun={() => setRunningAgent(dpWithId)}
                      onDetails={() => onOpenDetails(dpWithId, "data_products")}
                      filterLabel={filterLabel}
                      fetchFavorite={() => refetchFavoriteAgents()}
                    />
                  );
                })
              )}
              {!SearcgAgentLoading && !isSearchLoading && isSearching && dataProductsForDisplay.length === 0 && (
                <p className={`text-sm ${t.textMuted}`}>
                  {tr("common.noDataFound", { defaultValue: "No data found" })}
                </p>
              )}
              {!SearcgAgentLoading && !isSearching && dataProductsForDisplay.length === 0 && (
                <p className={`text-sm ${t.textMuted}`}>{tr("common.noDataFound", { defaultValue: "No data found" })}</p>
              )}
            </motion.div>
          ) : (
            <motion.div
              key={(filterLabel || hasEffectiveFilters) ? `${filterLabel || "filters"}-mcps` : "mcps"}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-3 gap-5"
            >
              {!showInitialMcpLoader && !SearcgAgentLoading && mcpsForDisplay.length > 0 && (
                mcpsForDisplay.map((mcp, i) => {
                  const assetId = mcp?.asset_id ?? mcp?.assetId ?? mcp?.id ?? mcp?.mcpId ?? `mcp_${i}`;
                  const mcpWithId = mcp?.asset_id ? mcp : { ...mcp, asset_id: assetId };
                  return usePreviewCards ? (
                    <PPLAssetPreviewCard
                      key={String(assetId)}
                      asset={mcpWithId}
                      type="mcps"
                      light={!isDarkTheme}
                      isFavorite={selectedFavorite.some((item) => item?.asset_id === mcpWithId.asset_id)}
                      onToggleFavorite={handleToggleFavorite}
                      onPrimary={() => onOpenDetails(mcpWithId, "mcps")}
                      onDetails={() => onOpenDetails(mcpWithId, "mcps")}
                    />
                  ) : (
                    <PPLMcpCard
                      key={String(assetId)}
                      mcp={mcpWithId}
                      index={i}
                      onDetails={() => onOpenDetails(mcpWithId, "mcps")}
                      filterLabel={filterLabel}
                      fetchFavorite={() => refetchFavoriteAgents()}
                    />
                  );
                })
              )}
              {!showInitialMcpLoader && !SearcgAgentLoading && !isSearchLoading && isSearching && mcpsForDisplay.length === 0 && (
                <p className={`text-sm ${t.textMuted}`}>
                  {tr("ppl.marketplace.noMcpsFound", { defaultValue: 'No MCPs found for "{{query}}"', query: searchText })}
                </p>
              )}
              {!showInitialMcpLoader && !SearcgAgentLoading && !isSearching && mcpsForDisplay.length === 0 && (
                <p className={`text-sm ${t.textMuted}`}>{tr("common.noDataFound", { defaultValue: "No data found" })}</p>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {showAgentPagination && (
          <div className="mt-auto pb-6 pt-10">
            <Pagination>
              <PaginationContent className="gap-1">
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (currentPage > 1) setAgentPage(currentPage - 1);
                    }}
                    className={`mr-1 h-7 rounded-none border-r border-[#d4dbe0] px-2 text-[12px] text-[#4f5f6d] hover:bg-transparent ${currentPage === 1 ? "pointer-events-none opacity-50" : ""}`}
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
                        size="icon"
                        isActive={item === currentPage}
                        onClick={(e) => {
                          e.preventDefault();
                          if (item !== currentPage) setAgentPage(item);
                        }}
                        style={item === currentPage ? {
                          border: "2px solid transparent",
                          backgroundImage: isDarkTheme
                            ? "linear-gradient(hsl(183 30% 12%),hsl(183 30% 12%)), linear-gradient(90deg,#53c0c8 0%,#d5a84d 100%)"
                            : "linear-gradient(#ffffff,#ffffff), linear-gradient(90deg,#53c0c8 0%,#d5a84d 100%)",
                          backgroundOrigin: "border-box",
                          backgroundClip: "padding-box, border-box",
                          color: isDarkTheme ? "hsl(0 0% 96%)" : "#2f2947",
                        } : undefined}
                        className={item === currentPage
                          ? `mx-[1px] h-7 w-7 rounded-full text-[12px] font-semibold ${isDarkTheme ? "text-[hsl(0_0%_96%)]" : "text-[#2f2947]"}`
                          : "mx-[1px] h-7 w-7 rounded-full bg-transparent text-[12px] text-[#4a5f6c] hover:bg-transparent"}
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
                    className={`ml-1 h-7 rounded-none border-l border-[#d4dbe0] px-2 text-[12px] text-[#4f5f6d] hover:bg-transparent ${currentPage === totalPages ? "pointer-events-none opacity-50" : ""}`}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}

        {showMcpPagination && (
          <div className="mt-auto pb-6 pt-10">
            <Pagination>
              <PaginationContent className="gap-1">
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (currentMcpPage > 1) setMcpPage(currentMcpPage - 1);
                    }}
                    className={`mr-1 h-7 rounded-none border-r border-[#d4dbe0] px-2 text-[12px] text-[#4f5f6d] hover:bg-transparent ${currentMcpPage === 1 ? "pointer-events-none opacity-50" : ""}`}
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
                        size="icon"
                        isActive={item === currentMcpPage}
                        onClick={(e) => {
                          e.preventDefault();
                          if (item !== currentMcpPage) setMcpPage(item);
                        }}
                        style={item === currentMcpPage ? {
                          border: "2px solid transparent",
                          backgroundImage: isDarkTheme
                            ? "linear-gradient(hsl(183 30% 12%),hsl(183 30% 12%)), linear-gradient(90deg,#53c0c8 0%,#d5a84d 100%)"
                            : "linear-gradient(#ffffff,#ffffff), linear-gradient(90deg,#53c0c8 0%,#d5a84d 100%)",
                          backgroundOrigin: "border-box",
                          backgroundClip: "padding-box, border-box",
                          color: isDarkTheme ? "hsl(0 0% 96%)" : "#2f2947",
                        } : undefined}
                        className={item === currentMcpPage
                          ? `mx-[1px] h-7 w-7 rounded-full text-[12px] font-semibold ${isDarkTheme ? "text-[hsl(0_0%_96%)]" : "text-[#2f2947]"}`
                          : "mx-[1px] h-7 w-7 rounded-full bg-transparent text-[12px] text-[#4a5f6c] hover:bg-transparent"}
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
                    className={`ml-1 h-7 rounded-none border-l border-[#d4dbe0] px-2 text-[12px] text-[#4f5f6d] hover:bg-transparent ${currentMcpPage === totalMcpPages ? "pointer-events-none opacity-50" : ""}`}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}

        {showDataProductPagination && (
          <div className="mt-auto pb-6 pt-10">
            <Pagination>
              <PaginationContent className="gap-1">
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (currentDataProductPage > 1) setDataProductPage(currentDataProductPage - 1);
                    }}
                    className={`mr-1 h-7 rounded-none border-r border-[#d4dbe0] px-2 text-[12px] text-[#4f5f6d] hover:bg-transparent ${currentDataProductPage === 1 ? "pointer-events-none opacity-50" : ""}`}
                  />
                </PaginationItem>

                {dataProductPaginationItems.map((item, idx) => (
                  item === "ellipsis" ? (
                    <PaginationItem key={`dp_ellipsis_${idx}`}>
                      <PaginationEllipsis />
                    </PaginationItem>
                  ) : (
                    <PaginationItem key={`dp_${item}`}>
                      <PaginationLink
                        href="#"
                        size="icon"
                        isActive={item === currentDataProductPage}
                        onClick={(e) => {
                          e.preventDefault();
                          if (item !== currentDataProductPage) setDataProductPage(item);
                        }}
                        style={item === currentDataProductPage ? {
                          border: "2px solid transparent",
                          backgroundImage: isDarkTheme
                            ? "linear-gradient(hsl(183 30% 12%),hsl(183 30% 12%)), linear-gradient(90deg,#53c0c8 0%,#d5a84d 100%)"
                            : "linear-gradient(#ffffff,#ffffff), linear-gradient(90deg,#53c0c8 0%,#d5a84d 100%)",
                          backgroundOrigin: "border-box",
                          backgroundClip: "padding-box, border-box",
                          color: isDarkTheme ? "hsl(0 0% 96%)" : "#2f2947",
                        } : undefined}
                        className={item === currentDataProductPage
                          ? `mx-[1px] h-7 w-7 rounded-full text-[12px] font-semibold ${isDarkTheme ? "text-[hsl(0_0%_96%)]" : "text-[#2f2947]"}`
                          : "mx-[1px] h-7 w-7 rounded-full bg-transparent text-[12px] text-[#4a5f6c] hover:bg-transparent"}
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
                      if (currentDataProductPage < totalDataProductPages) setDataProductPage(currentDataProductPage + 1);
                    }}
                    className={`ml-1 h-7 rounded-none border-l border-[#d4dbe0] px-2 text-[12px] text-[#4f5f6d] hover:bg-transparent ${currentDataProductPage === totalDataProductPages ? "pointer-events-none opacity-50" : ""}`}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </div>
    </div>
  );
}