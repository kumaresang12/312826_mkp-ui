import React from "react";
import { createContext, useContext, useEffect, useState } from "react";
import { hasBrandColors, primary as brandPrimary, hexToHslComponents } from "./brandColors";

/** @typedef {'dark'|'light'} Theme */

export const PPL_THEME_STORAGE_KEY = "ppl-theme";

const PPLThemeContext = createContext({
  theme: "light",
  /** @type {(next: Theme | ((prev: Theme) => Theme)) => void} */
  setTheme: () => {},
  toggle: () => {},
});

export const usePPLTheme = () => useContext(PPLThemeContext);

function isNeumpEmbedded() {
  return typeof window !== "undefined" && window.__NEUMP_EMBEDDED__ === true;
}

/**
 * Marketplace reads the same host signal when embedded.
 * @returns {Theme}
 */
export function readCanvasHostTheme() {
  if (typeof document === "undefined") return "light";
  const root = document.documentElement;
  if (root.classList.contains("dark")) return "dark";
  if (root.classList.contains("light")) return "light";
  const dataTheme =
    root.getAttribute("data-theme") ||
    root.getAttribute("data-mode") ||
    root.dataset?.theme ||
    root.dataset?.mode;
  if (dataTheme === "dark" || dataTheme === "light") return dataTheme;
  try {
    const stored = window.localStorage.getItem("app-theme-mode");
    if (stored === "dark" || stored === "light") return stored;
  } catch {
    /* ignore */
  }
  return "light";
}

function applyThemeToNeumpRoot(theme) {
  if (typeof document === "undefined") return;
  const roots = document.querySelectorAll('[data-canvas-remote="neump"].neump-root, .neump-root');
  roots.forEach((el) => {
    el.classList.toggle("dark", theme === "dark");
    el.classList.toggle("light", theme === "light");
    el.setAttribute("data-ppl-theme", theme);
  });
}

export const contributionThemeVars = (theme) => {
  const dark = theme === "dark";
  const brandHsl = hasBrandColors ? hexToHslComponents(brandPrimary) : null;
  const primaryHsl = brandHsl || (dark ? "174 33% 49%" : "187 100% 27%");

  return {
    "--background": dark ? "183 43% 8%" : "200 23% 97%",
    "--foreground": dark ? "0 0% 96%" : "183 43% 13%",
    "--card": dark ? "183 30% 12%" : "0 0% 100%",
    "--card-foreground": dark ? "0 0% 96%" : "183 43% 13%",
    "--popover": dark ? "183 30% 12%" : "0 0% 100%",
    "--popover-foreground": dark ? "0 0% 96%" : "183 43% 13%",
    "--primary": primaryHsl,
    "--primary-foreground": "0 0% 100%",
    "--secondary": dark ? "183 25% 14%" : "200 23% 94%",
    "--secondary-foreground": dark ? "0 0% 96%" : "183 43% 13%",
    "--muted": dark ? "183 25% 14%" : "200 23% 94%",
    "--muted-foreground": dark ? "174 12% 55%" : "183 18% 38%",
    "--accent": dark ? "174 33% 49%" : "174 33% 49%",
    "--accent-foreground": dark ? "183 43% 8%" : "0 0% 100%",
    "--destructive": dark ? "0 68% 56%" : "0 72% 51%",
    "--destructive-foreground": "0 0% 100%",
    "--border": dark ? "183 30% 20%" : "216 12% 84%",
    "--input": dark ? "183 30% 20%" : "216 12% 84%",
    "--ring": primaryHsl,
    "--sidebar-background": dark ? "183 35% 10%" : "0 0% 100%",
    "--sidebar-foreground": dark ? "174 15% 72%" : "183 30% 35%",
    "--sidebar-primary": primaryHsl,
    "--sidebar-primary-foreground": "0 0% 100%",
    "--sidebar-accent": dark ? "183 25% 14%" : "200 23% 94%",
    "--sidebar-accent-foreground": dark ? "0 0% 96%" : "183 43% 13%",
    "--sidebar-border": dark ? "183 30% 18%" : "216 12% 88%",
    "--sidebar-ring": primaryHsl,
    "--surface-elevated": dark ? "183 30% 12%" : "0 0% 100%",
    "--surface-glass": dark ? "183 35% 10% / 0.84" : "200 23% 97% / 0.82",
    "--gradient-primary": dark
      ? "linear-gradient(135deg, hsl(174 33% 49%), hsl(188 78% 36%))"
      : "linear-gradient(135deg, hsl(187 100% 27%), hsl(174 33% 49%))",
    "--gradient-subtle": dark
      ? "linear-gradient(135deg, hsl(174 33% 49% / 0.16), hsl(188 78% 36% / 0.08))"
      : "linear-gradient(135deg, hsl(187 100% 27% / 0.08), hsl(174 33% 49% / 0.05))",
    "--gradient-border": dark
      ? "linear-gradient(135deg, hsl(174 33% 49% / 0.4), hsl(188 78% 36% / 0.18))"
      : "linear-gradient(135deg, hsl(187 100% 27% / 0.3), hsl(174 33% 49% / 0.15))",
    "--shadow-sm": dark
      ? "0 1px 3px hsl(183 43% 4% / 0.5), 0 1px 2px hsl(183 43% 4% / 0.3)"
      : "0 1px 3px hsl(183 43% 13% / 0.05), 0 1px 2px hsl(183 43% 13% / 0.03)",
    "--shadow-md": dark
      ? "0 8px 24px hsl(183 43% 4% / 0.45), 0 2px 8px hsl(183 43% 4% / 0.28)"
      : "0 4px 16px hsl(183 43% 13% / 0.08), 0 2px 4px hsl(183 43% 13% / 0.04)",
    "--shadow-lg": dark
      ? "0 16px 48px hsl(183 43% 3% / 0.55), 0 6px 18px hsl(183 43% 4% / 0.35)"
      : "0 12px 40px hsl(183 43% 13% / 0.1), 0 4px 12px hsl(183 43% 13% / 0.05)",
    "--shadow-glow": dark
      ? "0 0 32px hsl(174 33% 49% / 0.18)"
      : "0 0 30px hsl(187 100% 27% / 0.14)",
    "--success": dark ? "152 52% 48%" : "152 69% 40%",
    "--success-foreground": "0 0% 100%",
    "--warning": dark ? "38 92% 58%" : "38 92% 50%",
    "--warning-foreground": "0 0% 100%",
    "--info": dark ? "188 78% 52%" : "187 100% 27%",
    "--info-foreground": "0 0% 100%",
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
  const embedded = isNeumpEmbedded();

  const followHost = embedded && !isControlled;

  const [hostTheme, setHostTheme] = useState(/** @type {Theme} */ (() => {
    return followHost ? readCanvasHostTheme() : "light";
  }));

  const [uncontrolledTheme, setUncontrolledTheme] = useState(/** @type {Theme} */ (() => {
    if (isControlled) return controlledTheme;
    if (followHost) return readCanvasHostTheme();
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

  useEffect(() => {
    if (!followHost) return undefined;
    const sync = () => setHostTheme(readCanvasHostTheme());
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme", "data-mode"],
    });
    window.addEventListener("storage", sync);
    return () => {
      obs.disconnect();
      window.removeEventListener("storage", sync);
    };
  }, [followHost]);

  const theme = isControlled
    ? controlledTheme
    : followHost
      ? hostTheme
      : uncontrolledTheme;

  /** @type {(next: Theme | ((prev: Theme) => Theme)) => void} */
  const setTheme = (next) => {
    if (followHost) return;
    const resolved = typeof next === "function" ? next(theme) : next;
    if (!isControlled) setUncontrolledTheme(resolved);
    onThemeChange?.(resolved);
  };

  useEffect(() => {
    if (isControlled || followHost) return;
    try {
      window.localStorage.setItem(PPL_THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage failures
    }
  }, [isControlled, followHost, theme]);

  useEffect(() => {
    if (!embedded) return;
    applyThemeToNeumpRoot(theme);
  }, [embedded, theme]);

  const toggle = () => setTheme((t) => (t === "dark" ? "light" : "dark"));
  return (
    <PPLThemeContext.Provider value={{ theme, setTheme, toggle }}>
      {children}
    </PPLThemeContext.Provider>
  );
};

export const accent = (theme) => {
  const acc = false;
  const dark = theme === "dark";

  return {
    color: acc ? "hsl(276 100% 50%)" : "hsl(174 33% 49%)",
    softBg: acc ? "bg-[hsl(276_100%_50%/0.15)]" : "bg-[hsl(174_33%_49%/0.15)]",
    softText: acc ? "text-[hsl(276_100%_60%)]" : "text-[#4ebdc7]",
    softHover: acc ? "hover:bg-[hsl(276_100%_50%/0.2)]" : "hover:bg-[hsl(174_33%_49%/0.2)]",
    border: acc ? "border-[hsl(276_100%_50%)]" : "border-[#4ebdc7]",
    borderHover: acc ? "hover:border-[hsl(276_100%_50%/0.5)]" : "hover:border-[hsl(174_33%_49%/0.5)]",
    solidBg: acc ? "bg-[hsl(276_100%_50%)]" : "bg-[#4ebdc7]",
    solidHover: acc ? "hover:bg-[hsl(276_100%_55%)]" : "hover:bg-[hsl(174_33%_44%)]",
    solidShadow: acc ? "shadow-[0_1px_8px_hsl(276_100%_50%/0.3)]" : "shadow-[0_1px_8px_hsl(174_33%_49%/0.25)]",
    gradient: acc ? "from-[hsl(276_100%_50%)] to-[hsl(264_80%_60%)]" : "from-[#4ebdc7] to-[hsl(42_70%_57%)]",
    focusRing: acc ? "focus:ring-[hsl(276_100%_50%/0.3)]" : "focus:ring-[hsl(174_33%_49%/0.3)]",
    metadataBadgeBg: hasBrandColors
      ? ""
      : acc
        ? "bg-[hsl(276_35%_95%)]"
        : dark
          ? "bg-[hsl(145_18%_20%)]"
          : "bg-[hsl(120_20%_94%)]",
    metadataBadgeBgStyle: hasBrandColors ? { background: `${brandPrimary}1a` } : undefined,
    metadataBadgeText: hasBrandColors
      ? ""
      : acc
        ? "text-[hsl(276_30%_42%)]"
        : dark
          ? "text-[hsl(118_28%_76%)]"
          : "text-[hsl(112_34%_39%)]",
    metadataBadgeTextStyle: hasBrandColors ? { color: brandPrimary } : undefined,
    runAgentBg: acc
      ? "bg-gradient-to-r from-[hsl(276_54%_61%)] to-[hsl(270_44%_57%)]"
      : dark
        ? "bg-gradient-to-r from-[hsl(191_86%_30%)] to-[hsl(180_56%_35%)]"
        : "bg-gradient-to-r from-[hsl(191_84%_33%)] to-[hsl(181_56%_37%)]",
    runAgentHover: acc
      ? "hover:from-[hsl(276_50%_57%)] hover:to-[hsl(270_40%_53%)]"
      : dark
        ? "hover:from-[hsl(191_86%_27%)] hover:to-[hsl(180_56%_32%)]"
        : "hover:from-[hsl(191_84%_30%)] hover:to-[hsl(181_56%_34%)]",
    runAgentShadow: acc
      ? "shadow-[0_8px_18px_hsl(276_52%_63%/0.24)]"
      : dark
        ? "shadow-[0_8px_18px_hsl(189_88%_28%/0.24)]"
        : "shadow-[0_8px_18px_hsl(190_84%_31%/0.28)]",
  };
};

export const p = (theme) => {
  const light = theme === "light";
  const acc = false;

  if (acc) {
    return {
      pageBg: "bg-[hsl(240_10%_97%)]",
      sidebarBg: "bg-white",
      headerBg: "bg-white/85",
      border: "border-[hsl(240_10%_90%)]",
      borderSubtle: "border-[hsl(240_10%_92%)]",
      cardBg: "bg-white",
      cardHoverBorder: "hover:border-[hsl(276_100%_50%/0.4)]",
      textPrimary: "text-[hsl(264_30%_15%)]",
      textSecondary: "text-[hsl(264_20%_40%)]",
      textMuted: "text-[hsl(264_20%_55%)]",
      textLabel: "text-[hsl(264_20%_50%)]",
      navText: "text-[hsl(264_20%_45%)]",
      navHover: "hover:text-[hsl(264_30%_15%)] hover:bg-[hsl(240_10%_94%)]",
      inputBg: "bg-[hsl(240_10%_95%)]",
      inputBorder: "border-[hsl(240_10%_88%)]",
      inputText: "text-[hsl(264_30%_15%)]",
      inputPlaceholder: "placeholder:text-[hsl(264_20%_60%)]",
      filterInactiveBg: "bg-[hsl(240_10%_95%)]",
      filterInactiveText: "text-[hsl(264_20%_40%)]",
      filterInactiveBorder: "border-[hsl(240_10%_88%)]",
      filterInactiveHover: "hover:text-[hsl(264_30%_15%)] hover:bg-[hsl(240_10%_92%)]",
      sectionLabel: "text-[hsl(264_20%_55%)]",
      tableRowHover: "hover:bg-[hsl(240_10%_96%)]",
      heroSubtext: "text-[hsl(264_20%_40%)]",
      detailBtnText: "text-[hsl(264_20%_40%)]",
      detailBtnHover: "hover:text-[hsl(264_30%_15%)] hover:bg-[hsl(240_10%_94%)]",
      glowLine: "via-[hsl(276_100%_50%/0.08)]",
      glowLineHover: "group-hover:via-[hsl(276_100%_50%/0.2)]",
      glowOrb: "bg-[hsl(276_100%_50%/0.02)]",
      glowOrbHover: "group-hover:bg-[hsl(276_100%_50%/0.04)]",
      pillBg: "bg-[hsl(276_100%_50%/0.08)]",
      pillBorder: "border-[hsl(276_100%_50%/0.15)]",
    };
  }

  return {
    pageBg: light ? "bg-[hsl(200_23%_97%)]" : "bg-[hsl(183_43%_8%)]",
    sidebarBg: light ? "bg-white" : "bg-[hsl(183_35%_10%)]",
    headerBg: light ? "bg-white/90" : "bg-[hsl(183_35%_10%/0.92)]",
    border: light ? "border-[hsl(216_12%_84%)]" : "border-[hsl(183_30%_18%)]",
    borderSubtle: light ? "border-[hsl(220_13%_91%)]" : "border-[hsl(183_30%_14%)]",
    cardBg: light ? "bg-white" : "bg-[hsl(183_30%_12%)]",
    cardHoverBorder: light ? "hover:border-[hsl(174_33%_49%/0.45)]" : "hover:border-[hsl(174_33%_49%/0.4)]",
    textPrimary: light ? "text-[hsl(183_43%_13%)]" : "text-[hsl(0_0%_96%)]",
    textSecondary: light ? "text-[hsl(183_43%_13%)]" : "text-[hsl(174_15%_72%)]",
    textMuted: light ? "text-[hsl(220_9%_65%)]" : "text-[hsl(174_12%_55%)]",
    textLabel: light ? "text-[hsl(183_30%_35%)]" : "text-[hsl(174_15%_68%)]",
    navText: light ? "text-[hsl(183_30%_35%)]" : "text-[hsl(174_15%_68%)]",
    navHover: light ? "hover:text-[hsl(183_43%_13%)] hover:bg-[hsl(140_18%_95%)]" : "hover:text-white hover:bg-[hsl(183_30%_16%)]",
    inputBg: light ? "bg-[hsl(200_23%_96%)]" : "bg-[hsl(183_25%_14%)]",
    inputBorder: light ? "border-[hsl(216_12%_84%)]" : "border-[hsl(183_30%_20%)]",
    inputText: light ? "text-[hsl(183_43%_13%)]" : "text-white",
    inputPlaceholder: light ? "placeholder:text-[hsl(220_9%_65%)]" : "placeholder:text-[hsl(174_12%_45%)]",
    filterInactiveBg: light ? "bg-[hsl(200_23%_96%)]" : "bg-[hsl(183_25%_14%)]",
    filterInactiveText: light ? "text-[hsl(183_30%_35%)]" : "text-[hsl(174_15%_68%)]",
    filterInactiveBorder: light ? "border-[hsl(216_12%_84%)]" : "border-[hsl(183_30%_20%)]",
    filterInactiveHover: light ? "hover:text-[hsl(183_43%_13%)] hover:bg-[hsl(140_18%_92%)]" : "hover:text-white hover:bg-[hsl(183_25%_18%)]",
    sectionLabel: light ? "text-[hsl(220_9%_65%)]" : "text-[hsl(174_12%_55%)]",
    tableRowHover: light ? "hover:bg-[hsl(140_18%_97%)]" : "hover:bg-[hsl(183_25%_11%)]",
    heroSubtext: light ? "text-[hsl(183_30%_35%)]" : "text-[hsl(174_15%_68%)]",
    detailBtnText: light ? "text-[hsl(183_30%_35%)]" : "text-[hsl(174_15%_68%)]",
    detailBtnHover: light ? "hover:text-[hsl(183_43%_13%)] hover:bg-[hsl(140_18%_95%)]" : "hover:text-white hover:bg-[hsl(183_25%_16%)]",
    glowLine: light ? "via-[hsl(174_33%_49%/0.1)]" : "via-[hsl(174_33%_49%/0.2)]",
    glowLineHover: light ? "group-hover:via-[hsl(174_33%_49%/0.25)]" : "group-hover:via-[hsl(174_33%_49%/0.5)]",
    glowOrb: light ? "bg-[hsl(174_33%_49%/0.03)]" : "bg-[hsl(174_33%_49%/0.05)]",
    glowOrbHover: light ? "group-hover:bg-[hsl(174_33%_49%/0.06)]" : "group-hover:bg-[hsl(174_33%_49%/0.1)]",
    pillBg: light ? "bg-[hsl(174_33%_49%/0.08)]" : "bg-[hsl(174_33%_49%/0.12)]",
    pillBorder: light ? "border-[hsl(174_33%_49%/0.15)]" : "border-[hsl(174_33%_49%/0.22)]",
  };
};
