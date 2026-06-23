import React from "react";
import ReactDOM from "react-dom/client";
import "./i18n";
import AppContainer from "./AppContainer";
// TODO: Replace/refine User Token POC logic once final OAuth flow is confirmed.
// After the OAuth User Token redirect returns to the base URL (no hash), re-attach the saved
// SPA hash route BEFORE the HashRouter renders so the Deployed Agent page mounts again.
import { restoreDeployedAgentOAuthHashRoute } from "./components/contributions/DeployedAgent/DeployedAgentSessionStorageHelper";

restoreDeployedAgentOAuthHashRoute();

// Configure Store
const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
    <AppContainer />
);