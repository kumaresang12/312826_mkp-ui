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
import { getToken } from "@/helpers/auth/authToken";
import { SetContextLink } from "@/helpers/apollo/SetContextLink";

/**
 * @param {{ children: import("react").ReactNode }} props
 */
function RequireAuth({ children }) {
  const isAuth = sessionStorage.getItem("ppl-auth") === "true";
  if (!isAuth) return <Navigate to="/ppl-reinv/login" replace />;
  return <>{children}</>;
}

export default function App() {
  const { email } = useSelector((state) => state.UserReducer.userdata);
  const user = email?.split('@')[0]
  const enterpriseId = encryptWithKeyIvAES(user);
  const dispatch = useDispatch();
  const bufferRef = useRef([]);
  const { cookiesAndSessionCommonKey = "" } = cookiesSection || {};

  useEffect(() => {
    if (enterpriseId && dispatch) {
      dispatch(setEnterpriseId(enterpriseId));
    }
  }, [dispatch, enterpriseId]);

  const authLink = new SetContextLink(async (_, { headers }) => {
    const token = await getToken();
    return {
      headers: {
        ...headers,
        Authorization: token ? `Bearer ${token}` : "",
      },
    };
  });

  const httpLink = new HttpLink({
    uri: `${process.env.API_URL}/graphql/`, credentials: 'same-origin'
  });

  const errorLink = onError(({ networkError }) => {
    if (networkError?.statusCode === 401) {
      window.location.reload();
    }
  });
  const apiBaseUrl = process.env.API_URL.replace(/\/+$/, "");
  const wsBaseUrl = process.env.WEBSOCKET_URL.replace(/\/+$/, "");
  const isDev = process.env.NODE_ENV !== "production";

  const redactHeaders = (headers = {}) => {
    if (!headers.Authorization) {
      return headers;
    }

    return {
      ...headers,
      Authorization: "Bearer [REDACTED]",
    };
  };


  const logLink = new ApolloLink((operation, forward) => {
    if (!isDev) {
      return forward(operation);
    }

    const startedAt = Date.now();
    const context = operation.getContext();

    console.log("[Apollo request]", {
      operationName: operation.operationName,
      variables: operation.variables,
      headers: redactHeaders(context?.headers),
    });

    return new Observable((observer) => {
      const subscription = forward(operation).subscribe({
        next: (result) => {
          console.log("[Apollo response]", {
            operationName: operation.operationName,
            durationMs: Date.now() - startedAt,
            data: result?.data,
            errors: result?.errors,
          });
          observer.next(result);
        },
        error: (error) => {
          console.error("[Apollo error]", {
            operationName: operation.operationName,
            durationMs: Date.now() - startedAt,
            networkError: error?.networkError || error,
            graphQLErrors: error?.graphQLErrors,
          });
          observer.error(error);
        },
        complete: () => observer.complete(),
      });

      return () => subscription.unsubscribe();
    });
  });


  useEffect(() => {
    let cancelled = false;
    const fetchAndSetCookies = async () => {
      try {
        const resp = await fetch(`${apiBaseUrl}/getcookies`);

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
  }, [apiBaseUrl]);

  const client = new ApolloClient({
    link: ApolloLink.from([errorLink, authLink, logLink, httpLink]),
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
  }, []);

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
              {/* <Route path="/" element={<Navigate to="/ppl-reinv/login" replace />} /> */}
              <Route path="/" element={<Navigate to="/ppl-reinv" replace />} />
              <Route path="/newdashboard" element={<Navigate to="/ppl-reinv" replace />} />
              <Route path="/ppl-services" element={<PPLExternalMarketplace />} />
              <Route path="/ppl-reinv-landing" element={<PPLReInventedLanding />} />
              <Route path="/ppl-reinv" element={<PPLReInvented />}>    {/* <RequireAuth><PPLReInvented /></RequireAuth> */}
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