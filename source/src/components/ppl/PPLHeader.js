import React from "react";
import { Bell, Search, Sun, Moon } from "lucide-react";
import { usePPLTheme, p } from "./PPLThemeContext";
import { useSelector } from "react-redux";
import { getTwoInitials } from "../../helpers/util-common";
import { useTranslation } from "react-i18next";

const PPLHeader = () => {
  const { theme, toggle } = usePPLTheme();
  const tk = p(theme);
  const { t: tr } = useTranslation();
  const { username } = useSelector((state) => state.UserReducer);
  const nameInitials = username ? getTwoInitials(username) : "";

  return (
    <header className={`sticky top-0 z-50 ${tk.headerBg} backdrop-blur-xl border-b ${tk.border}`}>
      <div className="flex items-center justify-between h-14 px-6">
        <span className={`text-sm font-semibold ${tk.textLabel}`}>
          {tr("ppl.legacyHeader.title", { defaultValue: "AI Agent Marketplace" })}
        </span>

        <div className="hidden md:flex flex-1 max-w-md mx-8">
          <div className="relative w-full">
            <Search className={`absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 ${tk.textMuted}`} />
            <input
              type="text"
              placeholder={tr("ppl.legacyHeader.searchPlaceholder", { defaultValue: "Search agents, workflows..." })}
              className={`w-full h-9 pl-10 pr-4 rounded-full ${tk.inputBg} border ${tk.inputBorder} text-sm ${tk.inputText} ${tk.inputPlaceholder} focus:outline-none focus:ring-2 focus:ring-[hsl(187_100%_27%/0.3)] focus:border-[hsl(187_100%_27%/0.5)] transition-all`}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggle}
            aria-label={tr("common.toggleTheme", { defaultValue: "Toggle theme" })}
            className={`h-9 w-9 rounded-xl flex items-center justify-center ${tk.textSecondary} ${tk.navHover} transition-colors`}>
            {theme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          </button>
          <button
            aria-label={tr("common.notifications", { defaultValue: "Notifications" })}
            className={`h-9 w-9 rounded-xl flex items-center justify-center ${tk.textSecondary} ${tk.navHover} transition-colors`}
          >
            <Bell className="h-[18px] w-[18px]" />
          </button>
          <div className="h-9 w-9 rounded-full bg-[hsl(187_100%_27%)] flex items-center justify-center text-xs font-semibold text-white ml-1">
            {nameInitials}
          </div>
        </div>
      </div>
    </header>
  );
};

export default PPLHeader;
