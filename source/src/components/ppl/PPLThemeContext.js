import React from "react";
import { createContext, useContext, useState } from "react";

/** @typedef {'dark'|'light'} Theme */

const PPLThemeContext = createContext({
  theme: "light",
  /** @type {(next: Theme | ((prev: Theme) => Theme)) => void} */
  setTheme: () => {},
  toggle: () => {},
});

export const usePPLTheme = () => useContext(PPLThemeContext);

/**
 * @param {{
 *  children: import("react").ReactNode,
 *  theme?: Theme,
 *  onThemeChange?: (theme: Theme) => void
 * }} props
 */
export const PPLThemeProvider = ({ children, theme: controlledTheme, onThemeChange }) => {
  const isControlled = controlledTheme === "light" || controlledTheme === "dark";
  const [uncontrolledTheme, setUncontrolledTheme] = useState(/** @type {Theme} */ (controlledTheme || "light"));
  const theme = isControlled ? controlledTheme : uncontrolledTheme;

  /** @type {(next: Theme | ((prev: Theme) => Theme)) => void} */
  const setTheme = (next) => {
    const resolved = typeof next === "function" ? next(theme) : next;
    if (!isControlled) setUncontrolledTheme(resolved);
    onThemeChange?.(resolved);
  };

  const toggle = () => setTheme((t) => (t === "dark" ? "light" : "dark"));
  return (
    <PPLThemeContext.Provider value={{ theme, setTheme, toggle }}>
      {children}
    </PPLThemeContext.Provider>
  );
};

// PPL Electric brand: Primary teal hsl(187,100%,27%), accent orange hsl(25,95%,53%)
export const p = (theme) => {
  const light = theme === "light";
  return {
    pageBg: light ? "bg-[hsl(200_15%_97%)]" : "bg-[hsl(200_30%_6%)]",
    sidebarBg: light ? "bg-white" : "bg-[hsl(200_30%_8%)]",
    headerBg: light ? "bg-white/90" : "bg-[hsl(200_30%_8%/0.9)]",
    border: light ? "border-[hsl(200_15%_90%)]" : "border-[hsl(200_30%_15%)]",
    borderSubtle: light ? "border-[hsl(200_15%_92%)]" : "border-[hsl(200_30%_12%)]",
    cardBg: light ? "bg-white" : "bg-[hsl(200_25%_10%)]",
    cardHoverBorder: light ? "hover:border-[hsl(187_100%_27%/0.4)]" : "hover:border-[hsl(187_100%_40%/0.4)]",
    textPrimary: light ? "text-[hsl(200_30%_15%)]" : "text-white",
    textSecondary: light ? "text-[hsl(200_15%_40%)]" : "text-[hsl(200_15%_55%)]",
    textMuted: light ? "text-[hsl(200_10%_55%)]" : "text-[hsl(200_10%_45%)]",
    textLabel: light ? "text-[hsl(200_15%_45%)]" : "text-[hsl(200_15%_60%)]",
    navText: light ? "text-[hsl(200_15%_40%)]" : "text-[hsl(200_15%_60%)]",
    navHover: light ? "hover:text-[hsl(200_30%_15%)] hover:bg-[hsl(200_15%_95%)]" : "hover:text-white hover:bg-[hsl(200_30%_14%)]",
    inputBg: light ? "bg-[hsl(200_15%_96%)]" : "bg-[hsl(200_25%_12%)]",
    inputBorder: light ? "border-[hsl(200_15%_88%)]" : "border-[hsl(200_30%_18%)]",
    inputText: light ? "text-[hsl(200_30%_15%)]" : "text-white",
    inputPlaceholder: light ? "placeholder:text-[hsl(200_10%_60%)]" : "placeholder:text-[hsl(200_10%_40%)]",
    filterInactiveBg: light ? "bg-[hsl(200_15%_96%)]" : "bg-[hsl(200_25%_12%)]",
    filterInactiveText: light ? "text-[hsl(200_15%_40%)]" : "text-[hsl(200_15%_55%)]",
    filterInactiveBorder: light ? "border-[hsl(200_15%_88%)]" : "border-[hsl(200_30%_18%)]",
    filterInactiveHover: light ? "hover:text-[hsl(200_30%_15%)] hover:bg-[hsl(200_15%_93%)]" : "hover:text-white hover:bg-[hsl(200_25%_16%)]",
    sectionLabel: light ? "text-[hsl(200_10%_55%)]" : "text-[hsl(200_10%_50%)]",
    tableRowHover: light ? "hover:bg-[hsl(200_15%_97%)]" : "hover:bg-[hsl(200_25%_9%)]",
    heroSubtext: light ? "text-[hsl(200_15%_40%)]" : "text-[hsl(200_15%_55%)]",
    detailBtnText: light ? "text-[hsl(200_15%_40%)]" : "text-[hsl(200_15%_55%)]",
    detailBtnHover: light ? "hover:text-[hsl(200_30%_15%)] hover:bg-[hsl(200_15%_95%)]" : "hover:text-white hover:bg-[hsl(200_25%_14%)]",
    glowLine: light ? "via-[hsl(187_100%_27%/0.1)]" : "via-[hsl(187_100%_40%/0.2)]",
    glowLineHover: light ? "group-hover:via-[hsl(187_100%_27%/0.25)]" : "group-hover:via-[hsl(187_100%_40%/0.5)]",
    glowOrb: light ? "bg-[hsl(187_100%_27%/0.02)]" : "bg-[hsl(187_100%_40%/0.04)]",
    glowOrbHover: light ? "group-hover:bg-[hsl(187_100%_27%/0.05)]" : "group-hover:bg-[hsl(187_100%_40%/0.08)]",
    pillBg: light ? "bg-[hsl(187_100%_27%/0.08)]" : "bg-[hsl(187_100%_40%/0.12)]",
    pillBorder: light ? "border-[hsl(187_100%_27%/0.15)]" : "border-[hsl(187_100%_40%/0.2)]",
  };
};
