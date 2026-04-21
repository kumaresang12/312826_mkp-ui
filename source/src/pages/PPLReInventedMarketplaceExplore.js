import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2, ChevronDown, Search, XCircle } from "lucide-react";
import { useOutletContext } from "react-router-dom";

import { accent } from "@/components/ppl/PPLThemeContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import PPLReInventedMarketplace from "./PPLReInventedMarketplace";
import AccentureMark from "@/components/ppl/AccentureMark";

// Footer columns copied from landing page
const footerColumns = [
  {
    titleKey: "ppl.reinventedLanding.footer.columns.customers",
    defaultTitle: "For customers",
    links: [
      { key: "ppl.reinventedLanding.footer.links.aiAgentCatalog", defaultText: "AI Agent Catalog" },
      { key: "ppl.reinventedLanding.footer.links.enterpriseSolutions", defaultText: "Enterprise Solutions" },
      { key: "ppl.reinventedLanding.footer.links.pricingPlans", defaultText: "Pricing Plans" },
      { key: "ppl.reinventedLanding.footer.links.supportCenter", defaultText: "Support Center" },
    ],
  },
  {
    titleKey: "ppl.reinventedLanding.footer.columns.partners",
    defaultTitle: "For partners",
    links: [
      { key: "ppl.reinventedLanding.footer.links.partnerProgram", defaultText: "Partner Program" },
      { key: "ppl.reinventedLanding.footer.links.apiDocumentation", defaultText: "API Documentation" },
      { key: "ppl.reinventedLanding.footer.links.integrationHub", defaultText: "Integration Hub" },
      { key: "ppl.reinventedLanding.footer.links.developerPortal", defaultText: "Developer Portal" },
    ],
  },
  {
    titleKey: "ppl.reinventedLanding.footer.columns.business",
    defaultTitle: "Business",
    links: [
      { key: "ppl.reinventedLanding.footer.links.caseStudies", defaultText: "Case Studies" },
      { key: "ppl.reinventedLanding.footer.links.industryInsights", defaultText: "Industry Insights" },
      { key: "ppl.reinventedLanding.footer.links.responsibleAi", defaultText: "Responsible AI" },
      { key: "ppl.reinventedLanding.footer.links.securityCompliance", defaultText: "Security & Compliance" },
    ],
  },
  {
    titleKey: "ppl.reinventedLanding.footer.columns.company",
    defaultTitle: "Company",
    links: [
      { key: "ppl.reinventedLanding.footer.links.aboutAccenture", defaultText: "About Accenture" },
      { key: "ppl.reinventedLanding.footer.links.careers", defaultText: "Careers" },
      { key: "ppl.reinventedLanding.footer.links.newsroom", defaultText: "Newsroom" },
      { key: "ppl.reinventedLanding.footer.links.contactUs", defaultText: "Contact Us" },
    ],
  },
];

function MarketplaceFooter() {
  return (
    <footer className="bg-[#f5f5f2] px-6 py-10 md:px-10 lg:px-12">
      <div className="mx-auto grid max-w-[1220px] gap-10 md:grid-cols-[1.45fr_repeat(4,1fr)]">
        <div>
          <h3 className="whitespace-nowrap bg-[linear-gradient(90deg,#4ebdc7_0%,#61c1bf_28%,#86b88c_48%,#99b67d_58%,#b8ae67_78%,#d29c30_100%)] bg-clip-text text-transparent md:text-[2rem]">About Marketplace</h3>
          <p className="mt-4 max-w-[275px] text-[12px] leading-6 text-[#6c726f]">
            Accenture&apos;s AI Agent Marketplace connects enterprise teams with production-ready AI assets, accelerating innovation and driving measurable business outcomes.
          </p>
        </div>

        {footerColumns.map((column) => (
          <div key={column.titleKey || column.defaultTitle}>
            <h4 className="text-[14px] font-medium text-[#3f718a]">{column.defaultTitle}</h4>
            <div className="mt-4 space-y-3 text-[13px] text-[#6f706d]">
              {column.links.map((link) => (
                <div key={link.key || link.defaultText}>{link.defaultText}</div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </footer>
  );
}

const assetTypeOptions = [
  { id: "agents", labelKey: "ppl.reinventedLanding.assetTypes.agents", defaultLabel: "AI Agents" },
  { id: "mcps", labelKey: "ppl.reinventedLanding.assetTypes.mcps", defaultLabel: "MCP Servers" },
];


export default function PPLReInventedMarketplaceExplore() {
  const { t: tr } = useTranslation();
  const {
    t,
    light,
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
  const a = accent(light ? "light" : "dark");
  const [filterQuery, setFilterQuery] = useState("");
  const [expandedSectionId, setExpandedSectionId] = useState(null);
  const landingBg = light
    ? {
        background:
          "radial-gradient(circle at 18% 18%, rgba(196, 236, 244, 0.34) 0%, rgba(196, 236, 244, 0.12) 18%, rgba(255, 255, 255, 0) 40%), " +
          "radial-gradient(circle at 82% 20%, rgba(197, 235, 242, 0.2) 0%, rgba(197, 235, 242, 0.08) 18%, rgba(255, 255, 255, 0) 40%), " +
          "radial-gradient(circle at 78% 78%, rgba(237, 209, 142, 0.18) 0%, rgba(237, 209, 142, 0.08) 20%, rgba(255, 255, 255, 0) 42%), " +
          "radial-gradient(circle at 24% 82%, rgba(237, 209, 142, 0.12) 0%, rgba(237, 209, 142, 0.05) 18%, rgba(255, 255, 255, 0) 40%), " +
          "linear-gradient(180deg, rgba(252, 252, 249, 0.92) 0%, rgba(251, 251, 248, 0.98) 100%)",
      }
    : {
        background:
          "radial-gradient(circle at 18% 18%, rgba(55, 122, 131, 0.28) 0%, rgba(55, 122, 131, 0.12) 18%, rgba(7, 19, 22, 0) 42%), " +
          "radial-gradient(circle at 82% 20%, rgba(196, 156, 78, 0.14) 0%, rgba(196, 156, 78, 0.05) 18%, rgba(7, 19, 22, 0) 40%), " +
          "radial-gradient(circle at 78% 78%, rgba(66, 112, 118, 0.18) 0%, rgba(66, 112, 118, 0.06) 20%, rgba(7, 19, 22, 0) 44%), " +
          "linear-gradient(180deg, rgba(8, 22, 24, 0.96) 0%, rgba(11, 27, 30, 0.98) 100%)",
      };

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
    <>
      <div className="space-y-6 min-h-screen" style={landingBg}>
        <div>
          <h1 className="riai-header pb-1 text-[2.6rem] font-light leading-[1.16] tracking-[-0.035em] md:text-[2rem]">
            {tr("ppl.marketplace.explore.heading", { defaultValue: "Explore Marketplace" })}
          </h1>
        </div>
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div className="rounded-[12px] bg-[linear-gradient(90deg,#53c0c8_0%,#d5a84d_100%)] p-px md:w-[210px]">
              <button
                type="button"
                className={`inline-flex h-[60px] w-full items-center justify-between rounded-[11px] px-6 text-[16px] font-medium ${light ? "bg-white/95 text-[hsl(183_43%_18%)] shadow-[0_8px_22px_rgba(214,227,232,0.18)]" : "bg-[hsl(183_30%_12%)] text-[hsl(0_0%_96%)] shadow-[0_10px_28px_rgba(5,18,20,0.34)]"}`}
              >
                <span className="bg-[linear-gradient(90deg,#5dbfc7_0%,#7fc09f_58%,#c6aa56_100%)] bg-clip-text text-transparent">
                  {tr(assetTypeOptions.find((option) => option.id === marketplaceView)?.labelKey || "ppl.reinventedLanding.assetTypes.agents", {
                    defaultValue: assetTypeOptions.find((option) => option.id === marketplaceView)?.defaultLabel || "AI Agents",
                  })}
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
                {tr(option.labelKey, { defaultValue: option.defaultLabel })}
                {marketplaceView === option.id && <CheckCircle2 className="ml-auto h-4 w-4" style={{ color: a.color }} />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <div className={`relative flex-1 overflow-hidden rounded-[12px] border ${light ? "border-[#d9e3e8] bg-white/94 shadow-[0_8px_22px_rgba(214,227,232,0.18)]" : "border-[hsl(183_30%_22%)] bg-[hsl(183_31%_10%/0.94)] shadow-[0_12px_32px_rgba(4,15,17,0.38)]"}`}>
          <Search className={`absolute left-6 top-1/2 h-6 w-6 -translate-y-1/2 ${light ? "text-[hsl(210_10%_68%)]" : "text-[hsl(174_12%_60%)]"}`} />
          <input
            type="text"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            onKeyDown={handleSearchSubmit}
            placeholder={tr("common.search", { defaultValue: "Search" })}
            className={`h-[60px] w-full bg-transparent pl-[58px] pr-14 text-[16px] focus:outline-none ${light ? "text-[#667085] placeholder:text-[#98a2b3]" : "text-[hsl(0_0%_96%)] placeholder:text-[hsl(174_12%_46%)]"}`}
          />
          {searchText && (
            <button
              type="button"
              onClick={() => setSearchText("")}
              className={`absolute right-4 top-1/2 -translate-y-1/2 hover:opacity-70 ${light ? "text-[hsl(210_8%_68%)]" : "text-[hsl(174_10%_62%)]"}`}
            >
              <XCircle className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className={`w-full max-w-[210px] rounded-none border p-4 shadow-sm lg:max-h-[670px] lg:overflow-y-auto ${t.cardBg} ${t.border}`}>
        <div className="flex items-center justify-between">
          <h3 className={`text-sm font-semibold ${t.textPrimary}`}>{tr("common.filters", { defaultValue: "Filters" })}</h3>
          {(selectedFilters.length > 0 || normalizedFilter.value) && (
            <button
              type="button"
              onClick={handleClearFilters}
              className={`text-xs font-semibold ${a.softText} hover:opacity-80`}
            >
              {tr("common.clear", { defaultValue: "Clear" })}
            </button>
          )}
        </div>

        <div className="mt-4 relative">
          <Search className={`absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${t.textMuted}`} />
          <input
            type="text"
            value={filterQuery}
            onChange={(event) => setFilterQuery(event.target.value)}
            placeholder={tr("common.searchFilters", { defaultValue: "Search filters" })}
            className={`h-10 w-full rounded-[10px] border pl-9 pr-8 text-xs ${t.inputBorder} ${a.focusRing} focus:outline-none focus:ring-2 ${light ? "bg-white/90 text-[#667085] placeholder:text-[#98a2b3] shadow-[0_6px_16px_rgba(214,227,232,0.18)]" : "bg-[hsl(183_30%_12%/0.9)] text-[hsl(0_0%_96%)] placeholder:text-[hsl(174_12%_50%)] shadow-[0_8px_20px_rgba(4,16,18,0.3)]"}`}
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
            <p className="text-xs text-gray-400">{tr("common.noMatchingFilters", { defaultValue: "No matching filters." })}</p>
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
                        className={`flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs transition-colors ${isActive ? `${a.softBg} ${a.softText}` : `${t.textSecondary} ${light ? "hover:bg-[hsl(180_27%_96%)]" : "hover:bg-[hsl(183_30%_16%)]"}`}`}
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
        <PPLReInventedMarketplace landingBg={landingBg} />
      </section>
        </div>
      </div>
      {/* Footer removed as per request */}
    </>
  );
}
