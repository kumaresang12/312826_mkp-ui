// MF entry for Canvas — same contract as Control Plane `plugin.tsx`:
//   loadRemote(`${remoteId}/plugin`) → default.routeManifest.routes[0].component
//
// Scoped plugin styles only (plugin-entry.css). Never import ./index.css here
// (@import 'tailwindcss' includes Preflight that fights the Canvas shell).
import "./styles/plugin-entry.css";

export { default, isPluginManifest } from "./plugin";
