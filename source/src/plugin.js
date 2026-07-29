// Plugin manifest consumed by @riai/canvas-federation/runtime's loadPlugin(), which does:
//   const mod = await loadRemote(`${remoteId}/plugin`);
//   const component = mod?.default?.routeManifest?.routes?.[0]?.component;
// Keep this shape in sync with that contract (see node_modules/@riai/canvas-federation/dist/runtime.js).
//
// NOTE: @originjs/vite-plugin-federation's remote runtime auto-unwraps modules that only
// have a `default` export (flattening `{ default: X }` down to `X`), which breaks the
// `mod.default.routeManifest` access above. The extra named export below prevents that
// flattening so `mod.default` stays intact — do not remove it.
import AppContainer from './AppContainer';

export const isPluginManifest = true;

export default {
  routeManifest: {
    routes: [
      {
        path: '/',
        component: AppContainer,
      },
    ],
  },
};
