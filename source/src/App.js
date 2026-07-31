import React, { useContext, useRef } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useEffect } from "react";
import { useDispatch, useSelector } from 'react-redux';
import { HashRouter, MemoryRouter, Routes, Route, Navigate } from "react-router-dom";
import { ApolloClient, ApolloLink, InMemoryCache } from "@apollo/client";
import UploadHttpLink from "apollo-upload-client/UploadHttpLink.mjs";
import { ApolloProvider } from "@apollo/client/react";
import { onError } from "@apollo/client/link/error";
import { CombinedGraphQLErrors } from "@apollo/client/errors";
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
// CSS: federated path uses plugin.mf.js → plugin-entry.css (CP pattern).
// Standalone path imports full index.css from bootstrap.js — do not import
// Preflight here or it ships into the Canvas host document.
import { encryptWithKeyIvAES } from "./helpers/util-common";
import { setEnterpriseId, setImageGenerationStatusMap, setValidatorStatusMap, setUser } from "./store/actions/common.action";
import { setCookie } from "../src/helpers/Local/Cookies"
import { cookiesSection } from '../src/helpers/dynamicValues.config';
// Same auth model as Control Plane child: shell @riai/canvas-contracts AuthContext
// for UI identity; API calls use cookie credentials (see mkpApiFetch) — never Bearer.
import { AuthContext, emitCanvasEvent } from "@riai/canvas-contracts";
import { setContext } from "@apollo/client/link/context";
import ToastController from "./shared-components/GlobalToastAlert/ToastController";
import ScrollToTop from "./components/ScrollToTop";
import ScrollRestoration from "./components/ScrollRestoration";
import MarketplacePersonaBridge from "./components/ppl/MarketplacePersonaBridge";
import AuthRoute from "./helpers/AuthRoute";
import brandConfig from "../config.json";
import { primary as brandPrimary, secondary as brandSecondary, hasBrandColors, grad, gradAlpha } from "@/components/ppl/brandColors";
import { mkpApiFetch, mkpApiUrl } from "@/helpers/mkpApi";

export default function App() {
  // Prefer shell AuthProvider (shared singleton from host). When running the
  // remote standalone there is no provider — fall back to cookie/session only.
  const shellAuth = useContext(AuthContext);
  const shellUser = shellAuth?.user ?? null;

  // Keep the existing Redux-backed UI (sidebar persona, route gating, etc.) working
  // unchanged by mirroring the shell's user into the same UserReducer shape it
  // already expects, instead of populating it from keycloak.tokenParsed.
  const dispatch = useDispatch();
  useEffect(() => {
    if (!shellAuth) {
      // Standalone / no shared AuthProvider — keep existing Redux user if any.
      return;
    }
    if (!shellUser) {
      dispatch(setUser(null));
      return;
    }
    dispatch(setUser({
      username: shellUser.email?.split('@')[0] ?? "",
      email: shellUser.email ?? "",
      roles: shellUser.roles ?? shellUser.groups ?? [],
      groups: shellUser.groups ?? [],
      isAuthenticated: shellAuth.isAuthenticated,
    }));
  }, [dispatch, shellAuth, shellUser, shellAuth?.isAuthenticated]);

  const email = useSelector((state) => state.UserReducer?.email ?? "");
  const { roles = [] } = useSelector((state) => state.UserReducer || {});

  // Prefer marketplace roles from mkp-api session token (resource_access client roles).
  // Shell groups alone may not include contributor/reviewer/admin.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await mkpApiFetch("/auth/me", { method: "GET" });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        const apiRoles = Array.isArray(data?.roles) ? data.roles : [];
        const apiGroups = Array.isArray(data?.groups) ? data.groups : [];
        if (apiRoles.length === 0 && apiGroups.length === 0) return;
        dispatch(setUser({
          username: data?.username || email?.split("@")[0] || "",
          email: data?.email || email || "",
          roles: apiRoles.length ? apiRoles : apiGroups,
          groups: apiGroups,
          isAuthenticated: true,
        }));
      } catch {
        /* shell roles remain */
      }
    })();
    return () => { cancelled = true; };
  }, [dispatch, email]);

  // Tell Canvas topbar which marketplace roles we resolved.
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("marketplace-roles", {
        detail: { roles: Array.isArray(roles) ? roles : [] },
      }),
    );
  }, [roles]);
  const user = email?.split('@')[0]
  const enterpriseId = encryptWithKeyIvAES(user);
  const bufferRef = useRef([]);
  const { cookiesAndSessionCommonKey = "" } = cookiesSection || {};
  const isHandling401Ref = useRef(false);
 
  const authRouteRules = [
    {
      path: "/ppl-reinv-engineering/register/*",
      allowedRoles: ["contributor"],
    },
    {
      path: "/ppl-reinv-engineering/review",
      allowedRoles: ["reviewer"],
    },
  ];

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

  // Inject brand color CSS variables only when configured — CSS fallbacks handle the defaults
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

  // Inject --brand-button from config.button.color — independent of color.primary
  useEffect(() => {
    const btnColor = brandConfig.button?.color;
    if (!btnColor) return;
    document.documentElement.style.setProperty("--brand-button", btnColor);
  }, []);

  // Cookie session auth against mkp-api: never attach Authorization from the browser.
  // mkp-api reads canvas_bff_session → Redis (see marketplace-api session_security).
  const authLink = setContext(async (_, { headers }) => {
    const next = { ...headers };
    delete next.authorization;
    delete next.Authorization;
    return { headers: next };
  });

  const httpLink = new UploadHttpLink({
    // Direct mkp-api GraphQL (API_URL), not the Canvas /v1/mkp-ui BFF proxy.
    uri: mkpApiUrl("/graphql"),
    credentials: "include",
    fetch: (uri, options) => mkpApiFetch(uri, options),
  });

  const triggerShellReauth = () => {
    if (isHandling401Ref.current) return;
    isHandling401Ref.current = true;

    // Session expired/invalid: Canvas shell owns the BFF cookie session.
    ToastController.show("Session expired. Please login again.", {
      onFinish: () => {
        emitCanvasEvent("auth:required");
        // CanvasAuthBridge listens for canvas-auth-required (shell re-login).
        window.dispatchEvent(new CustomEvent("canvas-auth-required"));
        isHandling401Ref.current = false;
      },
    });
  };

  const errorLink = onError(({ graphQLErrors, networkError, operation }) => {
    const statusCode =
      networkError?.status ||
      networkError?.statusCode ||
      networkError?.response?.status ||
      operation.getContext()?.response?.status;

    if (statusCode === 401) {
      triggerShellReauth();
      return;
    }

    const gqlErrors = graphQLErrors
      || (CombinedGraphQLErrors.is(networkError) ? networkError.errors : null)
      || [];
    const unauthenticated = gqlErrors.some(
      (err) =>
        err?.extensions?.code === "UNAUTHENTICATED"
        || /unauthenticated/i.test(err?.message || ""),
    );
    if (unauthenticated) {
      triggerShellReauth();
    }
  });

  const wsBaseUrl = process.env.WEBSOCKET_URL.replace(/\/+$/, "");

  useEffect(() => {
    let cancelled = false;
    const fetchAndSetCookies = async () => {
      try {
        // UI gate only: wait until Canvas shell reports signed-in. API auth is still
        // cookie → Redis on mkp-api (mkpApiFetch strips Authorization; no useAuth token).
        if (cancelled || (shellAuth && !shellAuth.isAuthenticated)) {
          return;
        }
        // Same CDN endpoint as before; mkp-api verifies session before minting cookies.
        const resp = await mkpApiFetch("/getcookies");

        if (cancelled) return;
        if (!resp.ok) {
          console.error("getcookies failed:", resp.status, resp.statusText);
          if (resp.status === 401) {
            triggerShellReauth();
          }
          return;
        }
        const data = await resp.json();
        const signedCookie = data.signed_cookies;
        if (!signedCookie) {
          console.error("getcookies: missing signed_cookies payload");
          return;
        }
        setCookie(`${cookiesAndSessionCommonKey}CloudFront-Key-Pair-Id`, signedCookie["CloudFront-Key-Pair-Id"], { path: "/" });
        setCookie(`${cookiesAndSessionCommonKey}CloudFront-Policy`, signedCookie["CloudFront-Policy"], { path: "/" });
        setCookie(`${cookiesAndSessionCommonKey}CloudFront-Signature`, signedCookie["CloudFront-Signature"], { path: "/" });

      } catch (error) {
        console.error("getcookies unexpected error:", error);
      }
    };
    fetchAndSetCookies();
    return () => {
      cancelled = true;
    };
  }, [shellAuth, shellAuth?.isAuthenticated, cookiesAndSessionCommonKey]);

  const client = new ApolloClient({
    link: ApolloLink.from([errorLink, authLink, httpLink]),
    cache: new InMemoryCache(),
  });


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

  // Embedded in Canvas: MemoryRouter (CP pattern) with persona initial entry — avoids
  // HashRouter remount + `/` → `/ppl-reinv` → `marketplace` Navigate cascade flicker.
  // Standalone keeps HashRouter for bookmarkable URLs.
  const isEmbedded =
    typeof window !== "undefined" && window.__NEUMP_EMBEDDED__ === true;
  const PERSONA_INITIAL = {
    employee: "/ppl-reinv/marketplace",
    consumer: "/ppl-reinv-consumer/marketplace",
    engineering: "/ppl-reinv-engineering/marketplace",
    orgadmin: "/ppl-reinv-orgadmin/marketplace",
  };
  let embeddedInitial = "/ppl-reinv/marketplace";
  if (isEmbedded) {
    try {
      const stored = localStorage.getItem("canvas.marketplace.persona");
      if (stored && PERSONA_INITIAL[stored]) embeddedInitial = PERSONA_INITIAL[stored];
    } catch {
      /* ignore */
    }
  }

  const routerTree = (
    <>
      <ScrollToTop />
      <ScrollRestoration />
      <MarketplacePersonaBridge />
      <AuthRoute rules={authRouteRules} userRoles={roles}>
        <Routes>
        <Route path="/" element={<Navigate to="/ppl-reinv" replace />} />
        <Route path="/newdashboard" element={<Navigate to="/ppl-reinv" replace />} />
        <Route path="/ppl-services" element={<PPLExternalMarketplace />} />
        <Route path="/ppl-reinv/login" element={<LoginPage />} />
        <Route path="/ppl-reinv-landing" element={<PPLReInventedLanding />} />
        <Route path="/ppl-reinv" element={<PPLReInvented />}>
          <Route index element={<Navigate to="marketplace" replace />} />
          <Route path="marketplace" element={<PPLReInventedMarketplace />} />
          <Route path="marketplace/explore" element={<PPLReInventedMarketplaceExplore />} />
          <Route path="myagents" element={<PPLReInventedMyAgents />} />
          <Route path="hub" element={<PPLReInventedHubRoute />} />
          <Route path="tower" element={<PPLReInventedTowerRoute />} />
          <Route path="details/:assetsId" element={<PPLReInventedAssetDetails />} />
          <Route path="*" element={<Navigate to="marketplace" replace />} />
        </Route>

        <Route path="/ppl-reinv-orgadmin" element={<PPLReInventedOrgAdmin />}>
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
          <Route path="marketplace/explore" element={<PPLReInventedMarketplaceExplore />} />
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
      </AuthRoute>
    </>
  );

  return (
    // Identity/session is owned entirely by the Canvas shell now (see useAuth()
    // above) — no local AuthProvider/Keycloak wrapper is needed here anymore.
      <ApolloProvider client={client}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <div className="flex h-full min-h-0 w-full flex-col overflow-hidden">
          {isEmbedded ? (
            <MemoryRouter initialEntries={[embeddedInitial]} initialIndex={0}>
              {routerTree}
            </MemoryRouter>
          ) : (
            <HashRouter basename="/">
              {routerTree}
            </HashRouter>
          )}
          </div>
        </TooltipProvider>
      </ApolloProvider>
  );
}