import React, { useRef } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useEffect } from "react";
import { useDispatch, useSelector } from 'react-redux';
import { HashRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { ApolloClient, ApolloLink, InMemoryCache, Observable } from "@apollo/client";
import { HttpLink } from "@apollo/client";
import { ApolloProvider } from "@apollo/client/react";
import { onError } from "@apollo/client/link/error";
import { CombinedGraphQLErrors, ServerError } from "@apollo/client/errors";
import PPLExternalMarketplace from "./pages/PPLExternalMarketplace";
import PPLReInventedOrgAdmin from "./pages/PPLReInventedOrgAdmin";
import PPLReInventedConsumer from "./pages/PPLReInventedConsumer";
import PPLReInventedEngineering from "./pages/PPLReInventedEngineering";
import PPLReInvented from "./pages/PPLReInvented";
import PPLReInventedLanding from "./pages/PPLReInventedLanding";
import { PPLReInventedHubRoute, PPLReInventedTowerRoute } from "@/components/ppl/PPLReInventedRoutes";
import PPLReInventedMarketplace from "./pages/PPLReInventedMarketplace";
import PPLReInventedMyAgents from "./pages/PPLReInventedMyAgents";
import PPLReInventedConsumerMarketplace from "./pages/PPLReInventedConsumerMarketplace";
import PPLReInventedSettings from "./pages/PPLReInventedSettings";
import PPLReInventedRegisterActivate from "./pages/PPLReInventedRegisterActivate";
import PPLReInventedValidation from "./pages/PPLReInventedValidation";
import PPLReInventedAssetDetails from "./pages/PPLReInventedAssetDetails";
import NotFound from "./pages/NotFound";
import LoginPage from "./helpers/auth/Loginpage";
import "./index.css"
import "./styles/hub-theme.css"
import "./styles/tower-theme.css"
import { encryptWithKeyIvAES } from "./helpers/util-common";
import AuthProvider from "./helpers/auth/AuthProvider";
// import { setEnterpriseId, setValidatorStatusMap } from "./store/actions/common.action";
// import AuthProvider from "./auth/AuthProvider";
import { setEnterpriseId, setImageGenerationStatusMap, setValidatorStatusMap } from "./store/actions/common.action";
import { setCookie } from "../src/helpers/Local/Cookies"
import { cookiesSection } from '../src/helpers/dynamicValues.config';
import getToken from "@/helpers/auth/tokenService";
import keycloak from "@/helpers/auth/keycloak";
import { SetContextLink } from "@apollo/client/link/context";
import { setContext } from "@apollo/client/link/context";
/**
 * Auto-redirects to Keycloak/ADO login page immediately.
 */

console.log("App initialized, checking authentication..."); ")
function PPLLoginPage() {
    React.useEffect(() => {
        if (!keycloak.authenticated) {
            console.log('Not authenticated, redirecting to Keycloak/ADO login page...');

            // Check if this is due to session expiry
            const urlParams = new URLSearchParams(window.location.hash.split('?')[1]);
            const isExpired = urlParams.get('expired') === 'true';

            void keycloak.login({
                redirectUri: `${window.location.origin}${window.location.pathname}${window.location.search}#/ppl-reinv`,
                // Force re-authentication if session expired (bypass SSO)
                prompt: isExpired ? 'login' : undefined,
            });
        }
    }, []);

  if (keycloak.authenticated) {
    return <Navigate to="/ppl-reinv" replace />;
  }

  // Show minimal loading state while redirecting to Keycloak
  return null;
}


export default function App() {

    const email = useSelector((state) => state.UserReducer?.email ?? "");
    const user = email?.split('@')[0]
    const enterpriseId = encryptWithKeyIvAES(user);
    const dispatch = useDispatch();
    const bufferRef = useRef([]);
    const { cookiesAndSessionCommonKey = "" } = cookiesSection || {};
    let isPopupShown = false;

    useEffect(() => {
    if (enterpriseId && dispatch) {
        dispatch(setEnterpriseId(enterpriseId));
    }
    }, [dispatch, enterpriseId]);

    const authLink = setContext(async (_, { headers }) => {
        try {
            await keycloak.updateToken(5);
            return {
                headers: {
                    ...headers,
                    Authorization: keycloak.token ? `Bearer ${keycloak.token}` : "",
                },
            };
        } catch (err) {
            console.error("Token refresh failed", err);
            return { headers }; // send request anyway, let errorLink handle 401
        }
    });
    const customFetch = async (uri, options) => {
        const response = await fetch(uri, options);

        if (!response.ok) {
            const error = new Error(`HTTP error! status: ${response.status}`);
            error.statusCode = response.status;
            error.response = response;
            throw error; // 🔥 THIS is the key
        }

        return response;
    };


    const httpLink = new HttpLink({
        uri: `${process.env.API_URL}/graphql/`, credentials: 'same-origin', fetch: customFetch, // ✅ plug it here
    });
    


    //shared refresh promise (prevents multiple calls)
    let refreshPromise = null;

    const refreshToken = () => {
        if (!refreshPromise) {
            refreshPromise = keycloak
                .updateToken(0)
                .then((refreshed) => {
                    return refreshed ? "refreshed" : "valid";
                })
                .catch(() => "expired")
                .finally(() => {
                    refreshPromise = null; // reset after done
                });
        }

        return refreshPromise;
    };

    const errorLink = onError(({ networkError, operation, forward }) => {
        console.log("GraphQL Network Error:", networkError);
        if (!networkError) return;

        const statusCode =
            networkError?.status || networkError?.statusCode || (networkError?.response && networkError.response.status);

        if (statusCode !== 401) return;

        // Use Observable to handle async refresh
        return new Observable((observer) => {
            refreshToken().then((status) => {
                if (status === "refreshed") {
                    // Token was refreshed → retry the original request
                    forward(operation).subscribe(observer);
                    return;
                }

                if (status === "valid") {
                    // Token is still valid but backend rejected request → force logout
                    window.alert("Invalid request or unauthorized. Redirecting to login...");
                    keycloak.logout({
                        redirectUri: `${window.location.origin}${window.location.pathname}#/ppl-reinv/login?expired=true`
                    });
                    observer.error(networkError);
                    return;
                }

                if (status === "expired") {
                    // Session fully expired → alert and logout
                    window.alert("Session expired. Please login again.");
                    keycloak.logout({
                        redirectUri: `${window.location.origin}${window.location.pathname}#/ppl-reinv/login?expired=true`
                    });
                    observer.error(networkError);
                }
            });
        });
    });

  const apiBaseUrl = process.env.API_URL.replace(/\/+$/, "");
  const wsBaseUrl = process.env.WEBSOCKET_URL.replace(/\/+$/, "");


  useEffect(() => {
    let cancelled = false;
    const fetchAndSetCookies = async () => {
      try {
        const token = await getToken();

        if (cancelled || !token) {
          return;
        }

        const resp = await fetch(`${apiBaseUrl}/getcookies`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (cancelled) return;
        if (!resp.ok) {
          console.error("API Error:", resp.status, resp.statusText);
          return;
        }
        const data = await resp.json();
        const signedCookie = data.signed_cookies;
        setCookie(`${cookiesAndSessionCommonKey}CloudFront-Key-Pair-Id`, signedCookie["CloudFront-Key-Pair-Id"], { path: "/" });
        setCookie(`${cookiesAndSessionCommonKey}CloudFront-Policy`, signedCookie["CloudFront-Policy"], { path: "/" });
        setCookie(`${cookiesAndSessionCommonKey}CloudFront-Signature`, signedCookie["CloudFront-Signature"], { path: "/" });

      } catch (error) {
        console.error("Unexpected Error:", error);
      }
    };
    fetchAndSetCookies();
    return () => {
      cancelled = true;
    };
  }, [apiBaseUrl, cookiesAndSessionCommonKey]);

  const client = new ApolloClient({
    link: ApolloLink.from([errorLink, authLink, httpLink]),
    cache: new InMemoryCache(),
  });


  useEffect(() => {
    if (!user) return;

    let ws;

    const connect = async () => {
      const token = await getToken();

      ws = new WebSocket(
        `${wsBaseUrl}/ws_contribution?token=${token}`
      );

      ws.onerror = (event) => {
        console.error('WebSocket connection error:', event);
      };

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.type === "validation_event" || msg.type === "image_generation_event") {
          bufferRef.current.push(msg);
        }
      };

      ws.onclose = () => {
        setTimeout(connect, 5000);
      };
    };

    connect();

    return () => ws?.close();
  }, [wsBaseUrl, user]);


  useEffect(() => {
    const timer = setInterval(() => {
      if (bufferRef.current.length > 0) {
        const inner = bufferRef.current.shift();
        if (inner?.type === "validation_event") {
          let contStatus = "in_progress"
          if (inner?.event?.data?.type === "status" && inner?.event?.data?.state === "failed" && inner?.event?.data?.final === true) {
            contStatus = "failed"
          }
          if (inner?.event?.data?.type === "status" && inner?.event?.data?.state === "completed" && inner?.event?.data?.final === true) {
            contStatus = "passed"
          }
          dispatch(setValidatorStatusMap(
            {
              contribution_id: inner.contribution_id,
              validation_id: inner.validation_id,
              status: contStatus,
              message: inner?.event?.data?.message,
              timestamp: inner?.event?.data?.timestamp
            }
          ))
        }
        if (inner?.type === "image_generation_event") {
          const rawStatus = String(
            inner?.status ||
            inner?.event?.data?.status ||
            inner?.event?.data?.state ||
            ""
          ).trim().toLowerCase();
          const normalizedStatus =
            rawStatus === "completed" ? "succeeded" :
              rawStatus === "in_progress" ? "running" :
                rawStatus || "running";
          dispatch(setImageGenerationStatusMap(
            {
              contribution_id: inner?.contribution_id ?? inner?.event?.data?.contribution_id ?? "",
              agent_id: inner?.agent_id ?? inner?.event?.data?.agent_id ?? "",
              status: normalizedStatus,
              image_name:
                inner?.image_name ??
                inner?.full_image_name ??
                inner?.event?.data?.image_name ??
                inner?.event?.data?.full_image_name ??
                "",
              port:
                inner?.port ??
                inner?.exposed_port ??
                inner?.event?.data?.port ??
                inner?.event?.data?.exposed_port ??
                "",
              timestamp: inner?.event?.data?.timestamp ?? Date.now(),
            }
          ))
        }
      }
    }, 200);

    return () => clearInterval(timer);
  }, [dispatch]);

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
    <AuthProvider>
      <ApolloProvider client={client}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <Router basename="/">
            <Routes>
              <Route path="/" element={<Navigate to="/ppl-reinv" replace />} />
              <Route path="/newdashboard" element={<Navigate to="/ppl-reinv" replace />} />
                          <Route path="/ppl-services" element={<PPLExternalMarketplace />} />
                          <Route path="/ppl-reinv/login" element={<LoginPage />} />
              <Route path="/ppl-reinv-landing" element={<PPLReInventedLanding />} />
              <Route path="/ppl-reinv" element={<PPLReInvented client={client} />}>    {/* <RequireAuth><PPLReInvented /></RequireAuth> */}
                <Route index element={<Navigate to="marketplace" replace />} />
                <Route path="marketplace" element={<PPLReInventedMarketplace />} />
                <Route path="myagents" element={<PPLReInventedMyAgents />} />
                <Route path="hub" element={<PPLReInventedHubRoute />} />
                <Route path="tower" element={<PPLReInventedTowerRoute />} />
                <Route path="details/:assetsId" element={<PPLReInventedAssetDetails />} />
                <Route path="*" element={<Navigate to="marketplace" replace />} />
              </Route>

              <Route path="/ppl-reinv-orgadmin" element={<PPLReInventedOrgAdmin />}>
                <Route index element={<Navigate to="marketplace" replace />} />
                <Route path="marketplace" element={<PPLReInventedMarketplace />} />
                <Route path="myagents" element={<PPLReInventedMyAgents />} />
                <Route path="hub" element={<PPLReInventedHubRoute />} />
                <Route path="tower" element={<PPLReInventedTowerRoute />} />
                <Route path="details/:assetsId" element={<PPLReInventedAssetDetails />} />
                <Route path="settings" element={<PPLReInventedSettings />} />
                <Route path="*" element={<Navigate to="marketplace" replace />} />
              </Route>

              <Route path="/ppl-reinv-consumer" element={<PPLReInventedConsumer />}>
                <Route index element={<Navigate to="marketplace" replace />} />
                <Route path="marketplace" element={<PPLReInventedConsumerMarketplace />} />
                <Route path="myagents" element={<PPLReInventedMyAgents />} />
                <Route path="hub" element={<PPLReInventedHubRoute />} />
                <Route path="tower" element={<PPLReInventedTowerRoute />} />
                <Route path="details/:assetsId" element={<PPLReInventedAssetDetails />} />
                <Route path="*" element={<Navigate to="marketplace" replace />} />
              </Route>

              <Route path="/ppl-reinv-engineering" element={<PPLReInventedEngineering />}>
                <Route index element={<Navigate to="marketplace" replace />} />
                <Route path="marketplace" element={<PPLReInventedMarketplace />} />
                <Route path="myagents" element={<PPLReInventedMyAgents />} />
                <Route path="hub" element={<PPLReInventedHubRoute />} />
                <Route path="tower" element={<PPLReInventedTowerRoute />} />
                <Route path="details/:assetsId" element={<PPLReInventedAssetDetails />} />
                <Route path="register/*" element={<PPLReInventedRegisterActivate baseRoute="/ppl-reinv-engineering" user={user} />} />
                <Route path="review" element={<PPLReInventedValidation />} />
                <Route path="*" element={<Navigate to="marketplace" replace />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Router>
        </TooltipProvider>
      </ApolloProvider>
    </AuthProvider>
  );
}