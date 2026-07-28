import React, { useRef, useMemo, useCallback, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useDispatch, useSelector } from 'react-redux';
import { HashRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { ApolloClient, ApolloLink, InMemoryCache, Observable } from "@apollo/client";
import UploadHttpLink from "apollo-upload-client/UploadHttpLink.mjs";
import { ApolloProvider } from "@apollo/client/react";
import { onError } from "@apollo/client/link/error";
import { setContext } from "@apollo/client/link/context";
import PPLExternalMarketplace from "./pages/PPLExternalMarketplace";
import PPLReInventedOrgAdmin from "./pages/PPLReInventedOrgAdmin";
import PPLReInventedConsumer from "./pages/PPLReInventedConsumer";
import PPLReInventedEngineering from "./pages/PPLReInventedEngineering";
import PPLReInvented from "./pages/PPLReInvented";
import PPLReInventedLanding from "./pages/PPLReInventedLanding";
import { PPLReInventedHubRoute, PPLReInventedTowerRoute } from "@/components/ppl/PPLReInventedRoutes";
import PPLReInventedMarketplace from "./pages/PPLReInventedMarketplace";
import PPLReInventedMarketplaceExplore from "./pages/PPLReInventedMarketplaceExplore";
import PPLReInventedMyAgents from "./pages/PPLReInventedMyAgents";
import PPLReInventedConsumerMarketplace from "./pages/PPLReInventedConsumerMarketplace";
import PPLReInventedSettings from "./pages/PPLReInventedSettings";
import PPLReInventedRegisterActivate from "./pages/PPLReInventedRegisterActivate";
import PPLReInventedValidation from "./pages/PPLReInventedValidation";
import PPLReInventedAssetDetails from "./pages/PPLReInventedAssetDetails";
import NotFound from "./pages/NotFound";
import LoginPage from "./pages/Loginpage";
import "./index.css"
import "./styles/hub-theme.css"
import "./styles/tower-theme.css"
import { encryptWithKeyIvAES } from "./helpers/util-common";
import AuthProvider from "./helpers/auth/AuthProvider";
import { setEnterpriseId, setImageGenerationStatusMap, setValidatorStatusMap } from "./store/actions/common.action";
import { setCookie } from "../src/helpers/Local/Cookies"
import { cookiesSection } from '../src/helpers/dynamicValues.config';
import getToken from "@/helpers/auth/tokenService";
import keycloak from "@/helpers/auth/keycloak";
import { isUserActive } from "@/helpers/auth/userActivityService";
import ToastController from "./shared-components/GlobalToastAlert/ToastController";
import ScrollToTop from "./components/ScrollToTop";
import ScrollRestoration from "./components/ScrollRestoration";
import AuthRoute from "./helpers/AuthRoute";
import brandConfig from "../config.json";
import { primary as brandPrimary, secondary as brandSecondary, hasBrandColors, grad, gradAlpha } from "@/components/ppl/brandColors";

// Consistent with AuthProvider — local token clear + hash redirect (no SSO server logout)
const LOGIN_HASH_ROUTE = "#/reinv/login";
const navigateToLoginPage = (expired = false) => {
  const suffix = expired ? "?expired=true" : "";
  window.location.replace(
    `${window.location.pathname}${window.location.search}${LOGIN_HASH_ROUTE}${suffix}`
  );
};

export default function App() {
  const email = useSelector((state) => state.UserReducer?.email ?? "");
  const { roles = [] } = useSelector((state) => state.UserReducer || {});
  const user = email?.split('@')[0];
  const enterpriseId = encryptWithKeyIvAES(user);
  const dispatch = useDispatch();
  const bufferRef = useRef([]);
  const { cookiesAndSessionCommonKey = "" } = cookiesSection || {};
  const isHandling401Ref = useRef(false);
  const refreshPromiseRef = useRef(null);

  const authRouteRules = [
    {
      path: "/reinv-engineering/register/*",
      allowedRoles: ["contributor"],
    },
    {
      path: "/reinv-engineering/review",
      allowedRoles: ["reviewer"],
    },
  ];

  // ─── Token helpers ────────────────────────────────────────────────────────

  // Consistent with AuthProvider: clear local token + redirect (no keycloak.logout())
  const logoutUser = useCallback((expired = false) => {
    keycloak.clearToken();
    navigateToLoginPage(expired);
  }, []);

  // Shared refresh promise — prevents duplicate updateToken calls on concurrent 401s
  const refreshToken = useCallback(() => {
    if (!isUserActive()) return Promise.resolve("expired");

    if (!refreshPromiseRef.current) {
      refreshPromiseRef.current = keycloak
        .updateToken(5)                                    // matches authLink threshold
        .then((refreshed) => refreshed ? "refreshed" : "valid")
        .catch(() => "expired")
        .finally(() => { refreshPromiseRef.current = null; });
    }

    return refreshPromiseRef.current;
  }, []);

  // ─── Apollo Client (created once) ─────────────────────────────────────────

  const client = useMemo(() => {
    const authLink = setContext(async (_, { headers }) => {
      try {
        if (!isUserActive()) {
          // User inactive: send existing token as-is; 401 will be caught by errorLink
          return {
            headers: {
              ...headers,
              Authorization: keycloak.token ? `Bearer ${keycloak.token}` : "",
            },
          };
        }

        // Refresh if token expires within 5 seconds
        await keycloak.updateToken(5);
        return {
          headers: {
            ...headers,
            Authorization: keycloak.token ? `Bearer ${keycloak.token}` : "",
          },
        };
      } catch (err) {
        console.error("Token refresh failed in authLink", err);
        return { headers }; // let errorLink handle the resulting 401
      }
    });

    const httpLink = new UploadHttpLink({
      uri: `${process.env.API_URL}/graphql/`,
    });

    const errorLink = onError(({ networkError, operation, forward }) => {
      const statusCode =
        networkError?.status ||
        networkError?.statusCode ||
        networkError?.response?.status ||
        operation.getContext()?.response?.status;

      if (statusCode !== 401) return;

      // Prevent handling multiple 401s simultaneously
      if (isHandling401Ref.current) return;
      isHandling401Ref.current = true;

      return new Observable((observer) => {
        refreshToken()
          .then((status) => {
            isHandling401Ref.current = false;

            if (status === "refreshed") {
              // Token refreshed successfully → retry the original request
              forward(operation).subscribe(observer);
              return;
            }

            // "expired" → session dead
            // "valid"   → token fine but server rejected (permissions issue)
            // Both cases → logout with appropriate message
            ToastController.show(
              status === "expired"
                ? "Session expired. Please login again."
                : "You are not authorized. Please login again.",
              {
                onFinish: () => logoutUser(true)
              }
            );
            observer.error(new Error("Unauthorized"));
          })
          .catch((err) => {
            isHandling401Ref.current = false;
            ToastController.show("Authentication error. Please login again.", {
              onFinish: () => logoutUser(true)
            });
            observer.error(err);
          });
      });
    });

    return new ApolloClient({
      link: ApolloLink.from([errorLink, authLink, httpLink]),
      cache: new InMemoryCache(),
    });
  }, [refreshToken, logoutUser]);

  // ─── Side effects ─────────────────────────────────────────────────────────

  const apiBaseUrl = process.env.API_URL.replace(/\/+$/, "");
  const wsBaseUrl = process.env.WEBSOCKET_URL.replace(/\/+$/, "");

  useEffect(() => {
    if (enterpriseId && dispatch) {
      dispatch(setEnterpriseId(enterpriseId));
    }
  }, [dispatch, enterpriseId]);

  useEffect(() => {
    const faviconSrc = brandConfig.favicon?.src;
    if (faviconSrc) {
      const link = document.querySelector('link[rel="icon"]') || document.createElement("link");
      link.rel = "icon";
      link.href = faviconSrc;
      if (!link.parentNode) {
        document.head.appendChild(link);
      }
    }
  }, []);

  useEffect(() => {
    if (!hasBrandColors) return;
    const root = document.documentElement;
    root.style.setProperty("--brand-primary", brandPrimary);
    root.style.setProperty("--brand-secondary", brandSecondary);
    root.style.setProperty("--brand-gradient", grad(90));
    root.style.setProperty("--brand-gradient-135", grad(135));
    root.style.setProperty("--brand-gradient-subtle", gradAlpha(90, 0.18, 0.18));
    root.style.setProperty("--brand-primary-border", `${brandPrimary}73`);
  }, []);

  useEffect(() => {
    const btnColor = brandConfig.button?.color;
    if (!btnColor) return;
    document.documentElement.style.setProperty("--brand-button", btnColor);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchAndSetCookies = async () => {
      try {
        const token = await getToken();
        if (cancelled || !token) return;

        const resp = await fetch(`${apiBaseUrl}/getcookies`, {
          headers: { Authorization: `Bearer ${token}` },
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
    return () => { cancelled = true; };
  }, [apiBaseUrl, cookiesAndSessionCommonKey, enterpriseId]);

  useEffect(() => {
    if (!user) return;

    let ws;

    const connect = async () => {
      ws = new WebSocket(
        `${wsBaseUrl}/ws_contribution?user=${encodeURIComponent(user)}`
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
          let contStatus = "in_progress";
          if (inner?.event?.data?.type === "status" && inner?.event?.data?.state === "failed" && inner?.event?.data?.final === true) {
            contStatus = "failed";
          }
          if (inner?.event?.data?.type === "status" && inner?.event?.data?.state === "completed" && inner?.event?.data?.final === true) {
            contStatus = "passed";
          }
          dispatch(setValidatorStatusMap({
            contribution_id: inner.contribution_id,
            validation_id: inner.validation_id,
            status: contStatus,
            message: inner?.event?.data?.message,
            timestamp: inner?.event?.data?.timestamp,
          }));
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

          dispatch(setImageGenerationStatusMap({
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
          }));
        }
      }
    }, 200);

    return () => clearInterval(timer);
  }, [dispatch]);


  return (
    <AuthProvider>
      <ApolloProvider client={client}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <Router basename="/">
            <ScrollToTop />
            <ScrollRestoration />
            <AuthRoute rules={authRouteRules} userRoles={roles}>
              <Routes>
                <Route path="/" element={<Navigate to="/reinv" replace />} />
                <Route path="/newdashboard" element={<Navigate to="/reinv" replace />} />
                <Route path="/services" element={<PPLExternalMarketplace />} />
                <Route path="/reinv/login" element={<LoginPage />} />
                <Route path="/reinv-landing" element={<PPLReInventedLanding />} />
                <Route path="/reinv" element={<PPLReInvented />}>
                  <Route index element={<Navigate to="marketplace" replace />} />
                  <Route path="marketplace" element={<PPLReInventedMarketplace />} />
                  <Route path="marketplace/explore" element={<PPLReInventedMarketplaceExplore />} />
                  <Route path="myagents" element={<PPLReInventedMyAgents />} />
                  <Route path="hub" element={<PPLReInventedHubRoute />} />
                  <Route path="tower" element={<PPLReInventedTowerRoute />} />
                  <Route path="details/:assetsId" element={<PPLReInventedAssetDetails />} />
                  <Route path="*" element={<Navigate to="marketplace" replace />} />
                </Route>

                <Route path="/reinv-orgadmin" element={<PPLReInventedOrgAdmin />}>
                  <Route index element={<Navigate to="marketplace" replace />} />
                  <Route path="marketplace" element={<PPLReInventedMarketplace />} />
                  <Route path="marketplace/explore" element={<PPLReInventedMarketplaceExplore />} />
                  <Route path="myagents" element={<PPLReInventedMyAgents />} />
                  <Route path="hub" element={<PPLReInventedHubRoute />} />
                  <Route path="tower" element={<PPLReInventedTowerRoute />} />
                  <Route path="details/:assetsId" element={<PPLReInventedAssetDetails />} />
                  <Route path="settings" element={<PPLReInventedSettings />} />
                  <Route path="*" element={<Navigate to="marketplace" replace />} />
                </Route>

                <Route path="/reinv-consumer" element={<PPLReInventedConsumer />}>
                  <Route index element={<Navigate to="marketplace" replace />} />
                  <Route path="marketplace" element={<PPLReInventedConsumerMarketplace />} />
                  <Route path="myagents" element={<PPLReInventedMyAgents />} />
                  <Route path="hub" element={<PPLReInventedHubRoute />} />
                  <Route path="tower" element={<PPLReInventedTowerRoute />} />
                  <Route path="details/:assetsId" element={<PPLReInventedAssetDetails />} />
                  <Route path="*" element={<Navigate to="marketplace" replace />} />
                </Route>

                <Route path="/reinv-engineering" element={<PPLReInventedEngineering />}>
                  <Route index element={<Navigate to="marketplace" replace />} />
                  <Route path="marketplace" element={<PPLReInventedMarketplace />} />
                  <Route path="marketplace/explore" element={<PPLReInventedMarketplaceExplore />} />
                  <Route path="myagents" element={<PPLReInventedMyAgents />} />
                  <Route path="hub" element={<PPLReInventedHubRoute />} />
                  <Route path="tower" element={<PPLReInventedTowerRoute />} />
                  <Route path="details/:assetsId" element={<PPLReInventedAssetDetails />} />
                  <Route path="register/*" element={<PPLReInventedRegisterActivate baseRoute="/reinv-engineering" user={user} />} />
                  <Route path="review" element={<PPLReInventedValidation />} />
                  <Route path="*" element={<Navigate to="marketplace" replace />} />
                </Route>

                <Route path="*" element={<NotFound />} />
              </Routes>
            </AuthRoute>
          </Router>
        </TooltipProvider>
      </ApolloProvider>
    </AuthProvider>
  );
}