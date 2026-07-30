import React, { useEffect, useMemo, useRef, useState } from "react";
import { HashRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { ApolloClient, ApolloLink, InMemoryCache, Observable } from "@apollo/client";
import UploadHttpLink from "apollo-upload-client/UploadHttpLink.mjs";
import { ApolloProvider } from "@apollo/client/react";
import { onError } from "@apollo/client/link/error";
import { setContext } from "@apollo/client/link/context";
import "./assets/toolkit/styles/toolkit.css";
import "./assets/rm/styles/rm.css";
import "./assets/css/style.css";
import ScrollToTop from "./shared-components/ScrollToTop";
import LandingPage from "./components/landingPage/landingPage";
import keycloak from "./helpers/auth/keycloak";
import getToken from "./helpers/auth/tokenService";
import { markUserActivity } from "./helpers/auth/userActivityService";
import DetailsPage from "./components/detailsPage/detailsPage";
import ExploreAll from "./components/exploreAll/exploreAll";

export default function App() {
  const [authInitialized, setAuthInitialized] = useState(false);
  const isHandling401Ref = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const activityEvents = ["mousemove", "keydown", "scroll", "touchstart", "focus"];

    const initKeycloak = async () => {
      try {
        await keycloak.init({
          onLoad: "login-required",
          pkceMethod: "S256",
          checkLoginIframe: false,
        });

        if (typeof window !== "undefined") {
          window.keycloak = keycloak;
        }
      } catch (error) {
        console.error("Keycloak init failed:", error);
      } finally {
        if (!cancelled) {
          setAuthInitialized(true);
        }
      }
    };

    activityEvents.forEach((eventName) => {
      window.addEventListener(eventName, markUserActivity, { passive: true });
    });

    initKeycloak();

    return () => {
      cancelled = true;
      activityEvents.forEach((eventName) => {
        window.removeEventListener(eventName, markUserActivity);
      });
    };
  }, []);

  const httpLink = useMemo(
    () =>
      new UploadHttpLink({
        uri: `${process.env.API_URL}/graphql/`,
        fetch: async (uri, options) => {
          const response = await fetch(uri, options);
          return response;
        },
      }),
    []
  );

  const authLink = useMemo(
    () =>
      setContext(async (_, { headers }) => {
        const token = await getToken();

        return {
          headers: {
            ...headers,
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        };
      }),
    []
  );

  const errorLink = useMemo(
    () =>
      onError(({ networkError, graphQLErrors, operation, forward }) => {
        if (Array.isArray(graphQLErrors) && graphQLErrors.length > 0) {
          console.error("GraphQL errors:", graphQLErrors);
        }

        if (networkError) {
          const statusCode =
            networkError?.status ||
            networkError?.statusCode ||
            networkError?.response?.status ||
            operation.getContext()?.response?.status;

          if (statusCode === 401) {
            if (isHandling401Ref.current) {
              return undefined;
            }

            isHandling401Ref.current = true;

            return new Observable((observer) => {
              keycloak
                .updateToken(0)
                .then(() => {
                  const retriedToken = keycloak.token || null;

                  if (retriedToken) {
                    operation.setContext(({ headers = {} }) => ({
                      headers: {
                        ...headers,
                        Authorization: `Bearer ${retriedToken}`,
                      },
                    }));

                    const subscription = forward(operation).subscribe({
                      next: (value) => observer.next(value),
                      error: (error) => observer.error(error),
                      complete: () => observer.complete(),
                    });

                    return () => subscription.unsubscribe();
                  }

                  observer.error(new Error("Unauthorized - token missing or expired."));
                  return null;
                })
                .catch((error) => {
                  observer.error(error);
                })
                .finally(() => {
                  isHandling401Ref.current = false;
                });
            });
          }

          console.error("Network error:", networkError);
        }

        return undefined;
      }),
    []
  );

  const client = useMemo(
    () =>
      new ApolloClient({
        link: ApolloLink.from([errorLink, authLink, httpLink]),
        cache: new InMemoryCache(),
      }),
    [authLink, errorLink, httpLink]
  );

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

  if (!authInitialized) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
        }}
      >
        <div className="mpDeployLoading__spinner" />
      </div>
    );
  }

  return (
    <ApolloProvider client={client}>
      <Router basename="/">
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<Navigate to="/riai-marketplace" replace />} />
          <Route path="/ppl-reinv" element={<Navigate to="/riai-marketplace" replace />} />
          <Route path="/riai-marketplace" element={<LandingPage />} />
          <Route path="/details" element={<DetailsPage />} />
          <Route path="/explore-all" element={<ExploreAll />} />
        </Routes>
      </Router>
    </ApolloProvider>
  );
}