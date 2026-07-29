import React, { useEffect } from "react";
import { Provider } from "react-redux";
import App from "./App";
import { store } from "./store/store";
import { ToastProvider } from "./shared-components/GlobalToastAlert/ToastProvider";
// `?url` gives the built, hashed asset URL instead of letting Vite inline/extract
// the CSS as a side-effect import. We need the URL form here because, despite
// the official Module Federation guide's claim that CSS is auto-delivered by
// loadRemote(), the installed @riai/canvas-federation/@module-federation/vite
// version does NOT actually wire an exposed module's plain CSS side-effect
// imports into the remote's JS graph — confirmed by rebuilding with plain
// imports: the CSS ended up in a completely orphaned asset, referenced by
// nothing in AppContainer's chunk, plugin.js, or remoteEntry.js. So we still
// need to manually inject a <link rel="stylesheet"> pointing at the built,
// scoped CSS asset URL when this module mounts in the host document.
import appStylesHref from "./index.css?url";
import hubThemeHref from "./styles/hub-theme.css?url";
import towerThemeHref from "./styles/tower-theme.css?url";

const NEUMP_STYLE_LINK_ID = "neump-federated-styles";

/**
 * Injects a <link rel="stylesheet"> into the host document if not already present.
 * Safe to call multiple times (e.g. on repeated mounts) — it's a no-op after the
 * first injection since the tag is looked up by id.
 * @param {string} id - unique DOM id for the link tag (prevents duplicate injection).
 * @param {string} href - built CSS asset URL to load.
 */
function injectStylesheet(id, href) {
  if (typeof document === "undefined" || !href || document.getElementById(id)) return;
  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = href;
  document.head.appendChild(link);
}

export default function AppContainer(props) {
  useEffect(() => {
    injectStylesheet(`${NEUMP_STYLE_LINK_ID}-base`, appStylesHref);
    injectStylesheet(`${NEUMP_STYLE_LINK_ID}-hub`, hubThemeHref);
    injectStylesheet(`${NEUMP_STYLE_LINK_ID}-tower`, towerThemeHref);
  }, []);

  return (
    <Provider store={store}>
      <ToastProvider>
        {/* data-canvas-remote scopes federated CSS (vite prefixwrap). Height chain enables scroll in Canvas. */}
        <div data-canvas-remote="neump" className="h-full min-h-0 w-full overflow-hidden">
          <App {...props} />
        </div>
      </ToastProvider>
    </Provider>
  );
}

