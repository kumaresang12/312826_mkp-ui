import React, { useEffect } from "react";
import { useSelector } from "react-redux";
import { IHRegistryTable } from "@/components/contributions/IHRegistryTable";
import { contributionThemeVars, usePPLTheme } from "@/components/ppl/PPLThemeContext";

export default function PPLReInventedIHRegistry() {
  const { theme } = usePPLTheme();
  const username = useSelector((state) => state?.UserReducer?.username || "");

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
      <div className="riai-background space-y-6 p-6">
        <div>
          <h1 className="riai-header pb-1 text-[2.6rem] font-light leading-[1.16] tracking-[-0.035em] md:text-[2rem]">
            IH Registry
          </h1>
          <p className="text-muted-foreground">
            Manage assets installed to IntegrationHub
          </p>
        </div>
        <IHRegistryTable user={username} />
      </div>
    </div>
  );
}
