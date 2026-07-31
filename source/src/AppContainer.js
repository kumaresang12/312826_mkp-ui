import React, { useEffect } from "react";
import { Provider } from "react-redux";
import { useTranslation } from "react-i18next";
import App from "./App";
import { store } from "./store/store";
import { ToastProvider } from "./shared-components/GlobalToastAlert/ToastProvider";
import { applyMarketplaceLanguageDirection } from "./i18n";

/**
 * Root mounted by Canvas MF (and standalone bootstrap).
 * `.neump-root` scopes tokens like Control Plane's `.cp-root`.
 * Host also sets `data-canvas-remote="neump"` for prefixwrap isolation.
 */
function NeumpRoot({ children }) {
  const { i18n } = useTranslation();

  // Re-apply after mount so embedded flag + remote root exist (i18n may have
  // run before Canvas set __NEUMP_EMBEDDED__ / before this node was in the DOM).
  useEffect(() => {
    applyMarketplaceLanguageDirection(i18n.resolvedLanguage || i18n.language);
  }, [i18n.resolvedLanguage, i18n.language]);

  return (
    <div
      data-canvas-remote="neump"
      className="neump-root relative h-full min-h-0 w-full"
    >
      {/* Inner clip keeps layout; portals (persona/language menus) append on
          the root so they are not clipped by overflow-hidden. */}
      <div className="h-full min-h-0 w-full overflow-hidden">{children}</div>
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
