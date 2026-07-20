import React from "react";
import { Provider } from "react-redux";
import App from "./App";
import { store } from "./store/store";

export default function AppContainer(props) {

  return (
    <Provider store={store}>
        <App {...props} />
    </Provider>
  );
}

