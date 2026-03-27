import React from "react";
import { ValidationTab } from "@/components/contributions/ValidationTab";
import { contributionThemeVars, usePPLTheme } from "@/components/ppl/PPLThemeContext";

export default function PPLReInventedValidation() {
  const { theme } = usePPLTheme();

  return (
    <div
      className={theme === "dark" ? "dark" : undefined}
      data-theme={theme}
      style={contributionThemeVars(theme)}
    >
      <ValidationTab />
    </div>
  );
}

