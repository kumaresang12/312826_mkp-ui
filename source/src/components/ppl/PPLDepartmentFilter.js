import React from "react";
import { pplDepartments } from "@/data/pplAgents";
import { usePPLTheme, p } from "./PPLThemeContext";

const PPLDepartmentFilter = ({ active, onChange }) => {
  const { theme } = usePPLTheme();
  const tk = p(theme);

  return (
    <div className="flex flex-wrap gap-2">
      {pplDepartments.map(d => (
        <button key={d} onClick={() => onChange(d)}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
            active === d
              ? "bg-[hsl(187_100%_27%)] text-white shadow-[0_2px_8px_hsl(187_100%_27%/0.3)]"
              : `${tk.filterInactiveBg} ${tk.filterInactiveText} ${tk.filterInactiveHover} border ${tk.filterInactiveBorder}`
          }`}>
          {d}
        </button>
      ))}
    </div>
  );
};

export default PPLDepartmentFilter;
