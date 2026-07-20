import React, { useRef } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useEffect } from "react";
import { useDispatch, useSelector } from 'react-redux';
import { HashRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { ApolloClient, ApolloLink, InMemoryCache, Observable } from "@apollo/client";
import UploadHttpLink from "apollo-upload-client/UploadHttpLink.mjs";
import { ApolloProvider } from "@apollo/client/react";
import { onError } from "@apollo/client/link/error";
import LoginPage from "./pages/Loginpage";
import "./index.css";
import { encryptWithKeyIvAES } from "./helpers/util-common";
import AuthProvider from "./helpers/auth/AuthProvider";
import { setEnterpriseId } from "./store/actions/common.action";
import { setCookie } from "../src/helpers/Local/Cookies"
import { cookiesSection } from '../src/helpers/dynamicValues.config';
import getToken from "@/helpers/auth/tokenService";
import keycloak from "@/helpers/auth/keycloak";
import { isUserActive } from "@/helpers/auth/userActivityService";
import { setContext } from "@apollo/client/link/context";
import ToastController from "./shared-components/GlobalToastAlert/ToastController";
import ScrollToTop from "./components/ScrollToTop";
import ScrollRestoration from "./components/ScrollRestoration";
import AuthRoute from "./helpers/AuthRoute";
import brandConfig from "../config.json";

export default function App() {
  const email = useSelector((state) => state.UserReducer?.email ?? "");
  const { roles = [] } = useSelector((state) => state.UserReducer || {});
  const user = email?.split('@')[0]
  const enterpriseId = encryptWithKeyIvAES(user);
  const dispatch = useDispatch();
  const { cookiesAndSessionCommonKey = "" } = cookiesSection || {};
  const isHandling401Ref = useRef(false);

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

  const authLink = setContext(async (_, { headers }) => {
    try {
      if (!isUserActive()) {
        return {
          headers: {
            ...headers,
            Authorization: keycloak.token ? `Bearer ${keycloak.token}` : "",
          },
        };
      }

      await keycloak.updateToken(5);
      return {
        headers: {
          ...headers,
          Authorization: keycloak.token ? `Bearer ${keycloak.token}` : "",
        },
      };
    } catch (err) {
      console.error("Token refresh failed", err);
      return { headers };
    }
  });

  const httpLink = new UploadHttpLink({
    uri: `${process.env.API_URL}/graphql/`,
    fetch: async (uri, options) => {
      const response = await fetch(uri, options);
      return response;
    }
  });

  let refreshPromise = null;

  const refreshToken = () => {
    if (!isUserActive()) {
      return Promise.resolve("expired");
    }

    if (!refreshPromise) {
      refreshPromise = keycloak
        .updateToken(0)
        .then((refreshed) => {
          return refreshed ? "refreshed" : "valid";
        })
        .catch(() => "expired")
        .finally(() => {
          refreshPromise = null;
        });
    }

    return refreshPromise;
  };

  const errorLink = onError(({ networkError, operation, forward }) => {
    const statusCode =
      networkError?.status ||
      networkError?.statusCode ||
      networkError?.response?.status ||
      operation.getContext()?.response?.status;

    if (statusCode !== 401) return;

    if (isHandling401Ref.current) return;
    isHandling401Ref.current = true;

    return new Observable((observer) => {
      refreshToken()
        .then((status) => {
          if (status === "refreshed") {
            forward(operation).subscribe(observer);
            return;
          }

          ToastController.show(status === "expired"
            ? "Session expired. Please login again."
            : "Invalid request or unauthorized. Please login again.", {
            onFinish: () => {
              keycloak.logout({
                redirectUri: `${window.location.origin}${window.location.pathname}#/login`
              });
            }
          });
          observer.error(new Error("Unauthorized"));
        })
        .catch((err) => {
          ToastController.show("Authentication error", {
            onFinish: () => {
              keycloak.logout({
                redirectUri: `${window.location.origin}${window.location.pathname}#/login`
              });
            }
          });
          observer.error(err);
        });
    });
  });

  const apiBaseUrl = process.env.API_URL.replace(/\/+$/, "");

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
  }, [apiBaseUrl, cookiesAndSessionCommonKey, enterpriseId]);

  const client = new ApolloClient({
    link: ApolloLink.from([errorLink, authLink, httpLink]),
    cache: new InMemoryCache(),
  });

  return (
    <AuthProvider>
      <ApolloProvider client={client}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <Router basename="/">
            <ScrollToTop />
            <ScrollRestoration />
            <AuthRoute rules={[]} userRoles={roles}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                {/* Add your new UI pages/routes here */}
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </AuthRoute>
          </Router>
        </TooltipProvider>
      </ApolloProvider>
    </AuthProvider>
  );
}