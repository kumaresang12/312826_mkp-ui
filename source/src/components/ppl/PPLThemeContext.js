import React from "react";
import { createContext, useContext, useEffect, useState } from "react";

/** @typedef {'dark'|'light'} Theme */

export const PPL_THEME_STORAGE_KEY = "ppl-theme";

const PPLThemeContext = createContext({
  theme: "light",
  /** @type {(next: Theme | ((prev: Theme) => Theme)) => void} */
  setTheme: () => {},
  toggle: () => {},
});

export const usePPLTheme = () => useContext(PPLThemeContext);

/**
 * @param {'light'|'dark'} theme
 * @param {string} token
 * @param {string} fallback
 * @returns {string}
 */
function themeVar(theme, token, fallback) {
  return `var(--brand-${theme}-${token}, ${fallback})`;
}

export const contributionThemeVars = (theme) => {
  const dark = theme === "dark";
  const mode = dark ? "dark" : "light";

  return {
    "--background": themeVar(mode, "background", dark ? "183 43% 8%" : "200 23% 97%"),
    "--foreground": themeVar(mode, "foreground", dark ? "0 0% 96%" : "183 43% 13%"),
    "--card": themeVar(mode, "card", dark ? "183 30% 12%" : "0 0% 100%"),
    "--card-foreground": themeVar(mode, "card-foreground", dark ? "0 0% 96%" : "183 43% 13%"),
    "--popover": themeVar(mode, "popover", dark ? "183 30% 12%" : "0 0% 100%"),
    "--popover-foreground": themeVar(mode, "popover-foreground", dark ? "0 0% 96%" : "183 43% 13%"),
    "--primary": themeVar(mode, "primary", dark ? "174 33% 49%" : "187 100% 27%"),
    "--primary-foreground": themeVar(mode, "primary-foreground", "0 0% 100%"),
    "--secondary": themeVar(mode, "secondary", dark ? "183 25% 14%" : "200 23% 94%"),
    "--secondary-foreground": themeVar(mode, "secondary-foreground", dark ? "0 0% 96%" : "183 43% 13%"),
    "--muted": themeVar(mode, "muted", dark ? "183 25% 14%" : "200 23% 94%"),
    "--muted-foreground": themeVar(mode, "muted-foreground", dark ? "174 12% 55%" : "183 18% 38%"),
    "--accent": themeVar(mode, "accent", "174 33% 49%"),
    "--accent-foreground": themeVar(mode, "accent-foreground", dark ? "183 43% 8%" : "0 0% 100%"),
    "--destructive": themeVar(mode, "destructive", dark ? "0 68% 56%" : "0 72% 51%"),
    "--destructive-foreground": themeVar(mode, "destructive-foreground", "0 0% 100%"),
    "--border": themeVar(mode, "border", dark ? "183 30% 20%" : "216 12% 84%"),
    "--input": themeVar(mode, "input", dark ? "183 30% 20%" : "216 12% 84%"),
    "--ring": themeVar(mode, "ring", dark ? "174 33% 49%" : "187 100% 27%"),
    "--sidebar-background": themeVar(mode, "sidebar-background", dark ? "183 35% 10%" : "0 0% 100%"),
    "--sidebar-foreground": themeVar(mode, "sidebar-foreground", dark ? "174 15% 72%" : "183 30% 35%"),
    "--sidebar-primary": themeVar(mode, "sidebar-primary", dark ? "174 33% 49%" : "187 100% 27%"),
    "--sidebar-primary-foreground": themeVar(mode, "sidebar-primary-foreground", "0 0% 100%"),
    "--sidebar-accent": themeVar(mode, "sidebar-accent", dark ? "183 25% 14%" : "200 23% 94%"),
    "--sidebar-accent-foreground": themeVar(mode, "sidebar-accent-foreground", dark ? "0 0% 96%" : "183 43% 13%"),
    "--sidebar-border": themeVar(mode, "sidebar-border", dark ? "183 30% 18%" : "216 12% 88%"),
    "--sidebar-ring": themeVar(mode, "sidebar-ring", dark ? "174 33% 49%" : "187 100% 27%"),
    "--surface-elevated": themeVar(mode, "surface-elevated", dark ? "183 30% 12%" : "0 0% 100%"),
    "--surface-glass": themeVar(mode, "surface-glass", dark ? "183 35% 10% / 0.84" : "200 23% 97% / 0.82"),
    "--gradient-primary": themeVar(mode, "gradient-primary", dark ? "linear-gradient(135deg, hsl(174 33% 49%), hsl(188 78% 36%))" : "linear-gradient(135deg, hsl(187 100% 27%), hsl(174 33% 49%))"),
    "--gradient-subtle": themeVar(mode, "gradient-subtle", dark ? "linear-gradient(135deg, hsl(174 33% 49% / 0.16), hsl(188 78% 36% / 0.08))" : "linear-gradient(135deg, hsl(187 100% 27% / 0.08), hsl(174 33% 49% / 0.05))"),
    "--gradient-border": themeVar(mode, "gradient-border", dark ? "linear-gradient(135deg, hsl(174 33% 49% / 0.4), hsl(188 78% 36% / 0.18))" : "linear-gradient(135deg, hsl(187 100% 27% / 0.3), hsl(174 33% 49% / 0.15))"),
    "--shadow-sm": themeVar(mode, "shadow-sm", dark ? "0 1px 3px hsl(183 43% 4% / 0.5), 0 1px 2px hsl(183 43% 4% / 0.3)" : "0 1px 3px hsl(183 43% 13% / 0.05), 0 1px 2px hsl(183 43% 13% / 0.03)"),
    "--shadow-md": themeVar(mode, "shadow-md", dark ? "0 8px 24px hsl(183 43% 4% / 0.45), 0 2px 8px hsl(183 43% 4% / 0.28)" : "0 4px 16px hsl(183 43% 13% / 0.08), 0 2px 4px hsl(183 43% 13% / 0.04)"),
    "--shadow-lg": themeVar(mode, "shadow-lg", dark ? "0 16px 48px hsl(183 43% 3% / 0.55), 0 6px 18px hsl(183 43% 4% / 0.35)" : "0 12px 40px hsl(183 43% 13% / 0.1), 0 4px 12px hsl(183 43% 13% / 0.05)"),
    "--shadow-glow": themeVar(mode, "shadow-glow", dark ? "0 0 32px hsl(174 33% 49% / 0.18)" : "0 0 30px hsl(187 100% 27% / 0.14)"),
    "--success": themeVar(mode, "success", dark ? "152 52% 48%" : "152 69% 40%"),
    "--success-foreground": themeVar(mode, "success-foreground", "0 0% 100%"),
    "--warning": themeVar(mode, "warning", dark ? "38 92% 58%" : "38 92% 50%"),
    "--warning-foreground": themeVar(mode, "warning-foreground", "0 0% 100%"),
    "--info": themeVar(mode, "info", dark ? "188 78% 52%" : "187 100% 27%"),
    "--info-foreground": themeVar(mode, "info-foreground", "0 0% 100%"),
  };
};

/**
 * @param {{
 *  children: import("react").ReactNode,
 *  theme?: Theme,
 *  onThemeChange?: (theme: Theme) => void
 * }} props
 */
export const PPLThemeProvider = ({ children, theme: controlledTheme, onThemeChange }) => {
  const isControlled = controlledTheme === "light" || controlledTheme === "dark";
  const [uncontrolledTheme, setUncontrolledTheme] = useState(/** @type {Theme} */ (() => {
    if (isControlled) return controlledTheme;
    try {
      const savedTheme = window.localStorage.getItem(PPL_THEME_STORAGE_KEY);
      if (savedTheme === "light" || savedTheme === "dark") {
        return savedTheme;
      }
      if (savedTheme === "accenture") {
        return "light";
      }
    } catch {
      // ignore storage failures
    }
    return "light";
  }));
  const theme = isControlled ? controlledTheme : uncontrolledTheme;

  /** @type {(next: Theme | ((prev: Theme) => Theme)) => void} */
  const setTheme = (next) => {
    const resolved = typeof next === "function" ? next(theme) : next;
    if (!isControlled) setUncontrolledTheme(resolved);
    onThemeChange?.(resolved);
  };

  useEffect(() => {
    if (isControlled) return;
    try {
      window.localStorage.setItem(PPL_THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage failures
    }
  }, [isControlled, theme]);

  useEffect(() => {
    const root = document.documentElement;
    const themeVars = contributionThemeVars(theme);

    root.setAttribute("data-theme", theme);
    root.classList.toggle("dark", theme === "dark");

    Object.entries(themeVars).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });
  }, [theme]);

  const toggle = () => setTheme((t) => (t === "dark" ? "light" : "dark"));
  return (
    <PPLThemeContext.Provider value={{ theme, setTheme, toggle }}>
      {children}
    </PPLThemeContext.Provider>
  );
};

export const accent = (theme) => {
  return {
    color: "hsl(var(--primary))",
    softBg: "bg-primary/15",
    softText: "text-primary",
    softHover: "hover:bg-primary/20",
    border: "border-primary",
    borderHover: "hover:border-primary/50",
    solidBg: "bg-primary",
    solidHover: "hover:bg-primary/90",
    solidShadow: "shadow-enterprise-sm",
    gradient: "from-[hsl(var(--primary))] to-[hsl(var(--accent))]",
    focusRing: "focus:ring-primary/30",
    metadataBadgeBg: "bg-success/10",
    metadataBadgeText: "text-success",
    runAgentBg: "bg-[var(--gradient-primary)]",
    runAgentHover: "hover:opacity-90",
    runAgentShadow: "shadow-enterprise-md",
  };
};

// Reinvention.AI color system from the reference application.
export const p = (theme) => {
  return {
    pageBg: "bg-background",
    sidebarBg: "bg-sidebar",
    headerBg: "bg-background/90",
    border: "border-border",
    borderSubtle: "border-border/80",
    cardBg: "bg-card",
    cardHoverBorder: "hover:border-primary/40",
    textPrimary: "text-foreground",
    textSecondary: "text-foreground/85",
    textMuted: "text-muted-foreground",
    textLabel: "text-sidebar-foreground",
    navText: "text-sidebar-foreground",
    navHover: "hover:text-foreground hover:bg-accent/50",
    inputBg: "bg-muted/60",
    inputBorder: "border-input",
    inputText: "text-foreground",
    inputPlaceholder: "placeholder:text-muted-foreground",
    filterInactiveBg: "bg-muted/60",
    filterInactiveText: "text-sidebar-foreground",
    filterInactiveBorder: "border-input",
    filterInactiveHover: "hover:text-foreground hover:bg-accent/60",
    sectionLabel: "text-muted-foreground",
    tableRowHover: "hover:bg-accent/30",
    heroSubtext: "text-muted-foreground",
    detailBtnText: "text-sidebar-foreground",
    detailBtnHover: "hover:text-foreground hover:bg-accent/50",
    glowLine: "via-primary/10",
    glowLineHover: "group-hover:via-primary/25",
    glowOrb: "bg-primary/5",
    glowOrbHover: "group-hover:bg-primary/10",
    pillBg: "bg-primary/10",
    pillBorder: "border-primary/20",
  };
};
