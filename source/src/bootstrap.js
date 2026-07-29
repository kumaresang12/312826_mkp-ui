import React from "react";
import ReactDOM from "react-dom/client";
import "./i18n";
import AppContainer from "./AppContainer";
import StandaloneAuthProvider from "./StandaloneAuthProvider";

// Standalone entry (`npm start` / preview root). Federated loads use plugin.js →
// AppContainer only, under the Canvas shell's AuthProvider.
const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <StandaloneAuthProvider>
    <AppContainer />
  </StandaloneAuthProvider>,
);
