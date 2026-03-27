import React, { useEffect, useState } from "react";
import { Provider } from "react-redux";
import App from "./App";
import setupAxiosInterceptor from "./helpers/auth/axiosInterceptor";
import { store } from "./store/store";

export default function AppContainer(props) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setupAxiosInterceptor();
    setReady(true);
  }, []);

  if (!ready) return <div>Loading...</div>;

  return (
    <Provider store={store}>
      <App {...props} />
    </Provider>
  );
}

