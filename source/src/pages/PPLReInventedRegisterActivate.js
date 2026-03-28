import React from "react";
import { RegisterActivateTab } from "@/components/contributions/RegisterActivateTab";
import { contributionThemeVars, usePPLTheme } from "@/components/ppl/PPLThemeContext";

export default function PPLReInventedRegisterActivate({user}) {
  const { theme } = usePPLTheme();

  return (
    <div
      className={theme === "dark" ? "dark" : undefined}
      data-theme={theme}
      style={contributionThemeVars(theme)}
    >
      <RegisterActivateTab baseRoute = "/ppl-reinv-engineering" user ={user} />
    </div>
  );
}

