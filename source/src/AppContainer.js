import React from "react";
import { Provider } from "react-redux";
import App from "./App";
import { store } from "./store/store";
import { ToastProvider } from "./shared-components/GlobalToastAlert/ToastProvider";

export default function AppContainer(props) {

  return (
    <Provider store={store}>
      <ToastProvider>
        <App {...props} />
      </ToastProvider>
    </Provider>
  );
}

