// Plugin manifest — same shape Control Plane uses for Canvas loadFederatedPlugin /
// @riai/canvas-federation loadPlugin:
//   const mod = await loadRemote(`${remoteId}/plugin`);
//   const component = mod?.default?.routeManifest?.routes?.[0]?.component;
//
// Named export `isPluginManifest` prevents MF runtimes that flatten default-only
// modules from breaking `mod.default.routeManifest` access.
import AppContainer from "./AppContainer";

export const isPluginManifest = true;

export default {
  id: "neump",
  routeManifest: {
    guestId: "neump",
    basePath: "/",
    routes: [
      {
        path: "/",
        component: AppContainer,
        navLabel: "Marketplace",
      },
    ],
  },
  onLoad: () => {
    if (typeof console !== "undefined") {
      console.info("[neump] marketplace plugin loaded");
    }
  },
  onUnload: () => {},
};
