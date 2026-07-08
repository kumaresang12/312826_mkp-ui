import React from "react";
import ReactDOM from "react-dom/client";
import "./i18n";
import AppContainer from "./AppContainer";
// Agent OAuth popup: detect when THIS window is the auth popup returning from login (by window.name
// + a code/error in the query) and render only the isolated callback handler.
import { isAgentAuthPopupWindow } from "./components/contributions/DeployedAgent/oauthPopupUtils";
import AgentAuthPopupCallback from "./components/contributions/DeployedAgent/AgentAuthPopupCallback";

// Configure Store
const root = ReactDOM.createRoot(document.getElementById("root"));

// Agent OAuth popup return: when the login popup is redirected back to this same app URL with
// ?code=... (identified via window.name), render ONLY the lightweight callback handler. This
// bypasses the full Marketplace app/router/Keycloak, so it never processes the Agent OAuth code;
// the handler hands the code back to the opener and closes the popup.
if (isAgentAuthPopupWindow()) {
    root.render(<AgentAuthPopupCallback />);
} else {
    root.render(<AppContainer />);
}