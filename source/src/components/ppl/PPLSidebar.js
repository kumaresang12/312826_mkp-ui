import React from "react";
import { useState } from "react";
import { NavLink } from "@/components/NavLink";
import {
  LayoutDashboard, Bot, ChevronLeft, ChevronDown,
  Users, DollarSign, Monitor, Briefcase, Zap, Wrench, HardHat, HeartPulse,
  Shield, Cpu, Server, Phone, BarChart3, Factory, Building2,
} from "lucide-react";
import { usePPLTheme, p } from "./PPLThemeContext";
import { useTranslation } from "react-i18next";

/** @typedef {'function'|'system'|'serviceArea'} PPLFilterCategory */
/** @typedef {{ category: (PPLFilterCategory|null), value: (string|null) }} PPLSidebarFilter */

const mainNav = [
  { labelKey: "ppl.sidebar.marketplace", defaultLabel: "Marketplace", icon: LayoutDashboard, to: "/ppl" },
  { labelKey: "ppl.sidebar.myAgents", defaultLabel: "My Agents", icon: Bot, to: "/ppl/my-agents" },
];

const functions = [
  { value: "Customer Service", label: "Customer Service", labelKey: "ppl.legacySidebar.functions.customerService", icon: Phone },
  { value: "Engineering", label: "Engineering", labelKey: "ppl.legacySidebar.functions.engineering", icon: HardHat },
  { value: "Field Services", label: "Field Services", labelKey: "ppl.legacySidebar.functions.fieldServices", icon: Wrench },
  { value: "Finance", label: "Finance", labelKey: "ppl.legacySidebar.functions.finance", icon: DollarSign },
  { value: "Grid Operations", label: "Grid Operations", labelKey: "ppl.legacySidebar.functions.gridOperations", icon: Zap },
  { value: "HR", label: "HR", labelKey: "ppl.legacySidebar.functions.hr", icon: Users },
  { value: "IT", label: "IT", labelKey: "ppl.legacySidebar.functions.it", icon: Monitor },
  { value: "Safety & Compliance", label: "Safety & Compliance", labelKey: "ppl.legacySidebar.functions.safetyCompliance", icon: Shield },
];

const systems = [
  { value: "GIS", label: "GIS", labelKey: "ppl.legacySidebar.systems.gis", icon: BarChart3 },
  { value: "OMS", label: "OMS", labelKey: "ppl.legacySidebar.systems.oms", icon: Cpu },
  { value: "SAP", label: "SAP", labelKey: "ppl.legacySidebar.systems.sap", icon: Building2 },
  { value: "SCADA", label: "SCADA", labelKey: "ppl.legacySidebar.systems.scada", icon: Server },
  { value: "ServiceNow", label: "ServiceNow", labelKey: "ppl.legacySidebar.systems.serviceNow", icon: Monitor },
];

const serviceAreas = [
  { value: "Distribution", label: "Distribution", labelKey: "ppl.legacySidebar.serviceAreas.distribution", icon: Factory },
  { value: "Metering (AMI)", label: "Metering (AMI)", labelKey: "ppl.legacySidebar.serviceAreas.meteringAmi", icon: Cpu },
  { value: "Storm Response", label: "Storm Response", labelKey: "ppl.legacySidebar.serviceAreas.stormResponse", icon: Shield },
  { value: "Substations", label: "Substations", labelKey: "ppl.legacySidebar.serviceAreas.substations", icon: Server },
  { value: "Transmission", label: "Transmission", labelKey: "ppl.legacySidebar.serviceAreas.transmission", icon: Zap },
  { value: "Vegetation Mgmt", label: "Vegetation Mgmt", labelKey: "ppl.legacySidebar.serviceAreas.vegetationMgmt", icon: HeartPulse },
];

const CollapsibleSection = ({ label, collapsed, items, tk, defaultOpen = false, category, activeFilter, onFilter, tr }) => {
  const [open, setOpen] = useState(defaultOpen);

  const isActive = (itemValue) =>
    activeFilter.category === category && activeFilter.value === itemValue;

  return (
    <div className="space-y-0.5">
      {!collapsed ? (
        <button onClick={() => setOpen(!open)}
          className={`w-full flex items-center justify-between text-[10px] font-semibold ${tk.sectionLabel} uppercase tracking-wider px-3 mb-1 hover:opacity-80 transition-opacity`}>
          <span>{label}</span>
          <ChevronDown className={`h-3 w-3 transition-transform duration-200 ${open ? "" : "-rotate-90"}`} />
        </button>
      ) : (
        <div className="h-px mx-2 my-2 bg-current opacity-10" />
      )}
      {(open || collapsed) && items.map(item => {
        const itemValue = item.value ?? item.label;
        const itemLabel = tr ? tr(item.labelKey, { defaultValue: item.label }) : item.label;
        return (
        <button key={itemValue}
          onClick={() => {
            if (isActive(itemValue)) {
              onFilter({ category: null, value: null });
            } else {
              onFilter({ category, value: itemValue });
            }
          }}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors ${
            isActive(itemValue)
              ? "bg-[hsl(187_100%_27%/0.15)] text-[hsl(187_100%_35%)] font-medium"
              : `${tk.navText} ${tk.navHover}`
          }`}>
          <item.icon className="h-[18px] w-[18px] flex-shrink-0" />
          {!collapsed && <span className="truncate">{itemLabel}</span>}
        </button>
      );
      })}
    </div>
  );
};

const PPLSidebar = ({ activeFilter = { category: null, value: null }, onFilterChange }) => {
  const [collapsed, setCollapsed] = useState(false);
  const { theme } = usePPLTheme();
  const tk = p(theme);
  const { t: tr } = useTranslation();

  const handleFilter = (filter) => {
    onFilterChange?.(filter);
  };

  return (
    <aside className={`sticky top-0 h-screen ${tk.sidebarBg} border-r ${tk.border} flex flex-col transition-all duration-300 ${collapsed ? "w-[68px]" : "w-60"}`}>
      <div className={`flex items-center gap-3 h-16 px-4 border-b ${tk.border}`}>
        <div className="h-8 w-8 rounded-lg bg-[hsl(187_100%_27%)] flex items-center justify-center flex-shrink-0">
          <Zap className="h-4 w-4 text-white" />
        </div>
        {!collapsed && (
          <span className={`text-sm font-semibold ${tk.textPrimary} truncate`}>
            {tr("ppl.legacySidebar.brandTitle", { defaultValue: "PPL Electric AI Hub" })}
          </span>
        )}
      </div>

      <nav className="flex-1 py-3 px-2 space-y-4 overflow-y-auto">
        <div className="space-y-0.5">
          {!collapsed && (
            <p className={`text-[10px] font-semibold ${tk.sectionLabel} uppercase tracking-wider px-3 mb-2`}>
              {tr("ppl.sidebar.main", { defaultValue: "Main" })}
            </p>
          )}
          {mainNav.map(item => (
            <NavLink key={item.to} to={item.to} end={item.to === "/ppl"}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm ${tk.navText} ${tk.navHover} transition-colors`}
              activeClassName="bg-[hsl(187_100%_27%/0.15)] text-[hsl(187_100%_35%)] font-medium">
              <item.icon className="h-[18px] w-[18px] flex-shrink-0" />
              {!collapsed && (
                <span>{tr(item.labelKey, { defaultValue: item.defaultLabel })}</span>
              )}
            </NavLink>
          ))}
        </div>

        <CollapsibleSection
          label={tr("ppl.legacySidebar.sections.functions", { defaultValue: "Functions" })}
          collapsed={collapsed}
          items={functions}
          tk={tk}
          defaultOpen
          category="function"
          activeFilter={activeFilter}
          onFilter={handleFilter}
          tr={tr}
        />
        <CollapsibleSection
          label={tr("ppl.legacySidebar.sections.enterpriseSystems", { defaultValue: "Enterprise Systems" })}
          collapsed={collapsed}
          items={systems}
          tk={tk}
          category="system"
          activeFilter={activeFilter}
          onFilter={handleFilter}
          tr={tr}
        />
        <CollapsibleSection
          label={tr("ppl.legacySidebar.sections.serviceAreas", { defaultValue: "Service Areas" })}
          collapsed={collapsed}
          items={serviceAreas}
          tk={tk}
          category="serviceArea"
          activeFilter={activeFilter}
          onFilter={handleFilter}
          tr={tr}
        />
      </nav>

      <div className={`border-t ${tk.border} p-2`}>
        <button onClick={() => setCollapsed(!collapsed)}
          className={`w-full flex items-center justify-center h-9 rounded-xl ${tk.navText} ${tk.navHover} transition-colors`}>
          <ChevronLeft className={`h-4 w-4 transition-transform ${collapsed ? "rotate-180" : ""}`} />
        </button>
      </div>
    </aside>
  );
};

export default PPLSidebar;
