import React, { useEffect } from "react";
import { OrgSettings } from "@/components/settings/OrgSettings";
import { contributionThemeVars, usePPLTheme } from "@/components/ppl/PPLThemeContext";

export default function PPLReInventedSettings() {
  const { theme } = usePPLTheme();

  useEffect(() => {
    const root = document.documentElement;
    const previousTheme = root.getAttribute("data-theme");
    const previousDark = root.classList.contains("dark");
    const themeVars = contributionThemeVars(theme);
    const previousVars = Object.fromEntries(
      Object.keys(themeVars).map((key) => [key, root.style.getPropertyValue(key)])
    );

    root.setAttribute("data-theme", theme);
    root.classList.toggle("dark", theme === "dark");

    Object.entries(themeVars).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });

    return () => {
      if (previousTheme) {
        root.setAttribute("data-theme", previousTheme);
      } else {
        root.removeAttribute("data-theme");
      }

      root.classList.toggle("dark", previousDark);

      Object.entries(previousVars).forEach(([key, value]) => {
        if (value) {
          root.style.setProperty(key, value);
        } else {
          root.style.removeProperty(key);
        }
      });
    };
  }, [theme]);

  return (
    <div
      className={theme === "dark" ? "dark" : undefined}
      data-theme={theme}
      style={contributionThemeVars(theme)}
    >
      <OrgSettings />
    </div>
  );
}

