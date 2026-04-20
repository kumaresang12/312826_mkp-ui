import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, ChevronDown, Search, XCircle } from "lucide-react";
import { useOutletContext } from "react-router-dom";

import { accent, usePPLTheme } from "@/components/ppl/PPLThemeContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import PPLReInventedMarketplace from "./PPLReInventedMarketplace";

const assetTypeOptions = [
  { id: "agents", label: "AI Agents" },
  { id: "mcps", label: "MCP Servers" },
];

export default function PPLReInventedMarketplaceExplore() {
  const {
    t,
    activeFilter,
    setActiveFilter,
    activeFilters = [],
    setActiveFilters,
    onClearFilter,
    onClearActiveFilters,
    catalogSections = [],
    marketplaceView,
    setMarketplaceView,
    searchText,
    setSearchText,
    triggerSearch,
  } = useOutletContext();
  const { theme } = usePPLTheme();
  const a = accent(theme);
  const [filterQuery, setFilterQuery] = useState("");
  const [expandedSectionId, setExpandedSectionId] = useState(null);

  const selectedFilters = Array.isArray(activeFilters) ? activeFilters : [];
  const normalizedFilter = activeFilter && typeof activeFilter === "object"
    ? activeFilter
    : { category: null, value: null, catalogDataId: null };

  const visibleSections = useMemo(() => {
    const query = filterQuery.trim().toLowerCase();
    if (!query) return catalogSections;

    return catalogSections
      .map((section) => ({
        ...section,
        catalogData: (section.catalogData || []).filter((item) =>
          String(item?.catalogDataName || "").toLowerCase().includes(query)
        ),
      }))
      .filter((section) => (section.catalogData || []).length > 0);
  }, [catalogSections, filterQuery]);

  const totalFilterOptions = useMemo(() => {
    const optionKeys = new Set();
    catalogSections.forEach((section) => {
      (section.catalogData || []).forEach((item) => {
        optionKeys.add(`${section.catalogId}-${item.catalogDataId}`);
      });
    });
    return optionKeys.size;
  }, [catalogSections]);

  useEffect(() => {
    if (catalogSections.length === 0) return;
    setExpandedSectionId((prev) => (prev == null ? catalogSections[0].catalogId : prev));
  }, [catalogSections]);

  const handleToggleSection = (sectionId) => {
    setExpandedSectionId((prev) => (prev === sectionId ? null : sectionId));
  };

  const handleToggleFilter = (section, item) => {
    const isActive = selectedFilters.some(
      (filter) =>
        Number(filter.category) === Number(section.catalogId) &&
        Number(filter.catalogDataId) === Number(item.catalogDataId)
    );
    const nextFilters = isActive
      ? selectedFilters.filter(
        (filter) =>
          !(Number(filter.category) === Number(section.catalogId) &&
            Number(filter.catalogDataId) === Number(item.catalogDataId))
      )
      : [
        ...selectedFilters,
        {
          category: section.catalogId,
          value: item.catalogDataName,
          catalogDataId: item.catalogDataId,
        },
      ];

    if (typeof setActiveFilters === "function") {
      const normalizedCount = totalFilterOptions || 0;
      setActiveFilters(normalizedCount > 0 && nextFilters.length >= normalizedCount ? [] : nextFilters);
    }

    if (typeof setActiveFilter === "function") {
      setActiveFilter({ category: null, value: null, catalogDataId: null });
    }
  };

  const handleClearFilters = () => {
    if (typeof onClearActiveFilters === "function") {
      onClearActiveFilters();
    } else if (typeof setActiveFilters === "function") {
      setActiveFilters([]);
    }

    if (typeof setActiveFilter === "function") {
      setActiveFilter({ category: null, value: null, catalogDataId: null });
    }
  };

  const handleSearchSubmit = (event) => {
    if (event.key === "Enter" && typeof triggerSearch === "function") {
      triggerSearch(searchText);
    }
  };

  const handleViewSelection = (nextView) => {
    if (typeof setMarketplaceView === "function") {
      setMarketplaceView(nextView);
    }
    if (selectedFilters.length > 0 || normalizedFilter.value) {
      handleClearFilters();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div className="rounded-[12px] bg-[linear-gradient(90deg,#53c0c8_0%,#d5a84d_100%)] p-px md:w-[210px]">
              <button
                type="button"
                className="inline-flex h-[60px] w-full items-center justify-between rounded-[11px] bg-white/95 px-6 text-[16px] font-medium shadow-[0_8px_22px_rgba(214,227,232,0.18)]"
              >
                <span className="bg-[linear-gradient(90deg,#5dbfc7_0%,#7fc09f_58%,#c6aa56_100%)] bg-clip-text text-transparent">
                  {assetTypeOptions.find((option) => option.id === marketplaceView)?.label || "AI Agents"}
                </span>
                <ChevronDown className="h-[18px] w-[18px] text-[#c8ab57]" />
              </button>
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-44 rounded-2xl">
            {assetTypeOptions.map((option) => (
              <DropdownMenuItem
                key={option.id}
                onClick={() => handleViewSelection(option.id)}
                className={`cursor-pointer ${marketplaceView === option.id ? "font-semibold" : "font-normal"}`}
              >
                {option.label}
                {marketplaceView === option.id && <CheckCircle2 className="ml-auto h-4 w-4" style={{ color: a.color }} />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="relative flex-1 overflow-hidden rounded-[12px] border border-[#d9e3e8] bg-white/94 shadow-[0_8px_22px_rgba(214,227,232,0.18)]">
          <Search className="absolute left-6 top-1/2 h-6 w-6 -translate-y-1/2 text-[hsl(210_10%_68%)]" />
          <input
            type="text"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            onKeyDown={handleSearchSubmit}
            placeholder="Search"
            className="h-[60px] w-full bg-transparent pl-[58px] pr-14 text-[16px] text-[#667085] placeholder:text-[#98a2b3] focus:outline-none"
          />
          {searchText && (
            <button
              type="button"
              onClick={() => setSearchText("")}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-[hsl(210_8%_68%)] hover:opacity-70"
            >
              <XCircle className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className={`w-full max-w-[210px] rounded-none border p-4 shadow-sm lg:max-h-[670px] lg:overflow-y-auto ${t.cardBg} ${t.border}`}>
        <div className="flex items-center justify-between">
          <h3 className={`text-sm font-semibold ${t.textPrimary}`}>Filters</h3>
          {(selectedFilters.length > 0 || normalizedFilter.value) && (
            <button
              type="button"
              onClick={handleClearFilters}
              className={`text-xs font-semibold ${a.softText} hover:opacity-80`}
            >
              Clear
            </button>
          )}
        </div>

        <div className="mt-4 relative">
          <Search className={`absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${t.textMuted}`} />
          <input
            type="text"
            value={filterQuery}
            onChange={(event) => setFilterQuery(event.target.value)}
            placeholder="Search filters"
            className={`h-10 w-full rounded-[10px] border bg-white/90 pl-9 pr-8 text-xs text-[#667085] placeholder:text-[#98a2b3] shadow-[0_6px_16px_rgba(214,227,232,0.18)] ${t.inputBorder} ${a.focusRing} focus:outline-none focus:ring-2`}
          />
          {filterQuery && (
            <button
              type="button"
              onClick={() => setFilterQuery("")}
              className={`absolute right-3 top-1/2 -translate-y-1/2 ${t.textMuted} hover:opacity-70`}
            >
              <XCircle className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="mt-5 space-y-5">
          {visibleSections.length === 0 && (
            <p className={`text-xs ${t.textMuted}`}>No matching filters.</p>
          )}
          {visibleSections.map((section) => (
            <div key={section.catalogId} className="space-y-2">
              <button
                type="button"
                onClick={() => handleToggleSection(section.catalogId)}
                className={`flex w-full items-center justify-between text-[11px] font-semibold uppercase ${t.textMuted}`}
              >
                <span>{section.catalogName}</span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${expandedSectionId === section.catalogId ? "rotate-180" : ""}`} />
              </button>
              {expandedSectionId === section.catalogId && (
                <div className="space-y-1.5">
                  {(section.catalogData || []).map((item) => {
                    const isActive = selectedFilters.some(
                      (filter) =>
                        Number(filter.category) === Number(section.catalogId) &&
                        Number(filter.catalogDataId) === Number(item.catalogDataId)
                    );
                    return (
                      <label
                        key={`${section.catalogId}-${item.catalogDataId}`}
                        className={`flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs transition-colors ${isActive ? `${a.softBg} ${a.softText}` : `${t.textSecondary} hover:bg-[hsl(180_27%_96%)]`}`}
                      >
                        <input
                          type="checkbox"
                          checked={isActive}
                          onChange={() => handleToggleFilter(section, item)}
                          className={`h-3.5 w-3.5 rounded border ${isActive ? a.border : t.border}`}
                        />
                        <span className="truncate">{item.catalogDataName}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </aside>

      <section className="min-w-0 flex-1 space-y-6">
        <PPLReInventedMarketplace />
      </section>
      </div>
    </div>
  );
}
