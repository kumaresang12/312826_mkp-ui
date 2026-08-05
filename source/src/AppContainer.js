import React, { useEffect, useState } from "react";
import { Provider } from "react-redux";
import { useTranslation } from "react-i18next";
import App from "./App";
import { store } from "./store/store";
import { ToastProvider } from "./shared-components/GlobalToastAlert/ToastProvider";
import { applyMarketplaceLanguageDirection } from "./i18n";
import {
  contributionThemeVars,
  readCanvasHostTheme,
} from "./components/ppl/PPLThemeContext";


function NeumpRoot({ children }) {
  const { i18n } = useTranslation();
  const embedded =
    typeof window !== "undefined" && window.__NEUMP_EMBEDDED__ === true;

  const [hostTheme, setHostTheme] = useState(() =>
    embedded ? readCanvasHostTheme() : "light",
  );


  useEffect(() => {
    applyMarketplaceLanguageDirection(i18n.resolvedLanguage || i18n.language);
  }, [i18n.resolvedLanguage, i18n.language]);

  useEffect(() => {
    if (!embedded) return undefined;
    const sync = () => setHostTheme(readCanvasHostTheme());
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme", "data-mode"],
    });
    return () => obs.disconnect();
  }, [embedded]);

  return (
    <div
      data-canvas-remote="neump"
      data-ppl-theme={embedded ? hostTheme : undefined}
      className={`neump-root relative h-full min-h-0 w-full bg-transparent${embedded ? ` ${hostTheme}` : ""
        }`}
      style={embedded ? contributionThemeVars(hostTheme) : undefined}
    >
      <div className="flex h-full min-h-0 w-full flex-col overflow-hidden">
        {children}
      </div>
    </div>
  );
}

export default function AppContainer(props) {
  return (
    <Provider store={store}>
      <ToastProvider>
        <NeumpRoot>
          <App {...props} />
        </NeumpRoot>
      </ToastProvider>
    </Provider>
  );
}
