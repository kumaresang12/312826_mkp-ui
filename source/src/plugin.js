// Plugin manifest — Canvas construct-ui / @riai/canvas-shell contract:
//   VITE_CANVAS_PLUGINS id "neump" → loadRemote(`neump/plugin`)
//   entryPoint = ${ENV}/riai/marketplace-ui/remoteEntry.js  (assets)
//   shell basePath / sidebarHref = /marketplace              (router mount)
//
// Match Control Plane: routeManifest.basePath + route path must equal the
// shell PluginConfig.basePath (`/marketplace`), NOT the ingress asset path.
import AppContainer from "./AppContainer";

// Importing this module means we were loaded as a federated remote by Canvas.
// Set before first render so App uses MemoryRouter / embedded chrome.
if (typeof window !== "undefined") {
  window.__NEUMP_EMBEDDED__ = true;
}

export const isPluginManifest = true;

export default {
  id: "neump",
  routeManifest: {
    guestId: "neump",
    // Must match construct-ui ConfigMap / VITE_CANVAS_PLUGINS basePath.
    basePath: "/marketplace",
    routes: [
      {
        // Full path (not relative) — same pattern as CP `/control-plane/*`.
        path: "/marketplace/*",
        component: AppContainer,
        // No navLabel: AppSidebar already owns the Marketplace nav item
        // (appearInSidebar:false on the PluginConfig).
        layout: "full-bleed",
      },
    ],
  },
  onLoad: () => {
    if (typeof window !== "undefined") {
      window.__NEUMP_EMBEDDED__ = true;
    }
    if (typeof console !== "undefined") {
      console.info("[neump] marketplace plugin loaded (basePath=/marketplace)");
    }
  },
  onUnload: () => {},
};
