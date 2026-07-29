import React, { useEffect } from "react";
import { Provider } from "react-redux";
import App from "./App";
import { store } from "./store/store";
import { ToastProvider } from "./shared-components/GlobalToastAlert/ToastProvider";
// `?url` + remote-base resolution: when the host injects <link href="/assets/...">
// into Canvas (localhost:3000), the browser requests Canvas — not the mkp remote.
// Resolve against this chunk's import.meta.url so CSS loads from the remote origin
// (e.g. /__mkp_remote/assets/... or /riai/marketplace-ui/assets/...).
import appStylesHref from "./index.css?url";
import hubThemeHref from "./styles/hub-theme.css?url";
import towerThemeHref from "./styles/tower-theme.css?url";

const NEUMP_STYLE_LINK_ID = "neump-federated-styles";

/**
 * Turn a Vite `?url` asset path into an absolute URL on the remote's origin.
 * Absolute paths like `/assets/foo.css` would otherwise resolve against the host.
 */
function resolveRemoteAssetUrl(href) {
  if (!href || typeof href !== "string") return href;
  if (/^https?:\/\//i.test(href)) return href;
  try {
    // This module is served from `<remoteBase>/assets/AppContainer-*.js`
    const chunkUrl = import.meta.url;
    const remoteBase = chunkUrl.replace(/\/assets\/[^/]+$/, "");
    const path = href.startsWith("/") ? href : `/${href}`;
    return `${remoteBase}${path}`;
  } catch {
    return href;
  }
}

function injectStylesheet(id, href) {
  if (typeof document === "undefined" || !href || document.getElementById(id)) return;
  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = resolveRemoteAssetUrl(href);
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
        {/* Host also sets data-canvas-remote; keep for standalone preview. */}
        <div data-canvas-remote="neump" className="h-full min-h-0 w-full overflow-hidden">
          <App {...props} />
        </div>
      </ToastProvider>
    </Provider>
  );
}
