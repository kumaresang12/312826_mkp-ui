import React from "react";
import ReactDOM from "react-dom/client";
import "./i18n";
// Full app CSS (incl. Tailwind Preflight) — standalone only.
// Federated Canvas loads use plugin-entry.css instead (Control Plane pattern).
import "./index.css";
import "./styles/hub-theme.css";
import "./styles/tower-theme.css";
import AppContainer from "./AppContainer";
import StandaloneAuthProvider from "./StandaloneAuthProvider";

// Standalone entry (`npm start` / preview root). Federated loads use plugin.mf.js →
// AppContainer only, under the Canvas shell's AuthProvider.
const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <StandaloneAuthProvider>
    <AppContainer />
  </StandaloneAuthProvider>,
);
