import AppContainer from "./AppContainer";
if (typeof window !== "undefined") {
  window.__NEUMP_EMBEDDED__ = true;
}

export const isPluginManifest = true;

export default {
  id: "neump",
  routeManifest: {
    guestId: "neump",
   
    basePath: "/marketplace",
    routes: [
      {
      
        path: "/marketplace/*",
        component: AppContainer,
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
