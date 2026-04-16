import React from "react";
import { Provider } from "react-redux";
import App from "./App";
import { BrandingProvider } from "./branding/BrandingProvider";
import { store } from "./store/store";

export default function AppContainer(props) {
  return (
    <Provider store={store}>
      <BrandingProvider>
        <App {...props} />
      </BrandingProvider>
    </Provider>
  );
}

