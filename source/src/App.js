import React from "react";
import { HashRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { ApolloClient, ApolloLink, InMemoryCache } from "@apollo/client";
import UploadHttpLink from "apollo-upload-client/UploadHttpLink.mjs";
import { ApolloProvider } from "@apollo/client/react";
import { onError } from "@apollo/client/link/error";
import "./assets/toolkit/styles/toolkit.css";
import "./assets/rm/styles/rm.css";
import "./assets/css/style.css";
import ScrollToTop from "./shared-components/ScrollToTop";
import LandingPage from "./components/landingPage/landingPage";
import DetailsPage from "./components/detailsPage/detailsPage";
import DetailsHeader from "./components/detailsPage/detailsHeader";
import OverviewTab from "./components/detailsPage/overviewTab";

export default function App() {

  const httpLink = new UploadHttpLink({
    uri: `${process.env.API_URL}/graphql/`,
    fetch: async (uri, options) => {
      const response = await fetch(uri, options);
      return response;
    }
  });

  const errorLink = onError(({ networkError }) => {
    if (networkError && networkError.statusCode === 401) {
      console.error("Unauthorized access - 401. Redirect to login.");
    }
  });

  const client = new ApolloClient({
    link: ApolloLink.from([errorLink, httpLink]),
    cache: new InMemoryCache(),
  });

  // const baseObj = [];
  // let mcScope = [];


  // if (`${process.env.CHILD_SCOPE}` !== "N/A") {
  //     mcScope = `${process.env.CHILD_SCOPE}`.split(',');
  //     mcScope.forEach((childelement) => {
  //         if (childelement !== "N/A") {
  //             const scope = childelement;
  //             const remoteURL = `###APP_URL###/${scope}/remoteEntry.js`;
  //             baseObj.push({
  //                 url: remoteURL,
  //                 scope,
  //                 module: './App',
  //             });
  //         }
  //     }
  //     );
  // }

  return (
    <ApolloProvider client={client}>
      <Router basename="/">
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<Navigate to="/riai-marketplace" replace />} />
          <Route path="/ppl-reinv" element={<Navigate to="/riai-marketplace" replace />} />
          <Route path="/riai-marketplace" element={<LandingPage />} />
          <Route path="/details" element={<DetailsPage />} />
          <Route path="/details-header" element={<DetailsHeader />} />
          <Route path="/overview" element={<OverviewTab />} />
        </Routes>
      </Router>
    </ApolloProvider>
  );
}