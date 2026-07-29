// MF entry for Canvas (@riai/canvas-federation loadRemote(`${id}/plugin`)).
// Side-effect CSS imports attach styles to this exposed module's graph so the
// remote runtime loads them with the plugin. Selectors are scoped at build time
// to [data-canvas-remote="neump"] (see vite.config.mjs scopePluginCss).
import "./index.css";
import "./styles/hub-theme.css";
import "./styles/tower-theme.css";

export { default, isPluginManifest } from "./plugin";
