import React, { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import keycloak from "./keycloak";
import { setUser } from "../../store/actions/common.action";

const LOGIN_HASH_ROUTE = "#/ppl-reinv/login";
// const SESSION_DURATION = 60 * 60 * 1000; // 1 hour in milliseconds
const SESSION_DURATION = 1 * 60 * 1000; // 1 minute in milliseconds (FOR TESTING)
const SESSION_START_KEY = "session_start_time";

const navigateToLoginPage = () => {
  window.location.replace(`${window.location.pathname}${window.location.search}${LOGIN_HASH_ROUTE}`);
};

const getSessionStartTime = () => {
  try {
    const startTime = sessionStorage.getItem(SESSION_START_KEY);
    return startTime ? parseInt(startTime, 10) : null;
  } catch {
    return null;
  }
};

const setSessionStartTime = () => {
  try {
    sessionStorage.setItem(SESSION_START_KEY, Date.now().toString());
  } catch (e) {
    console.error("Failed to set session start time:", e);
  }
};

const clearSessionStartTime = () => {
  try {
    sessionStorage.removeItem(SESSION_START_KEY);
  } catch (e) {
    console.error("Failed to clear session start time:", e);
  }
};

const isSessionValid = () => {
  const startTime = getSessionStartTime();
  if (!startTime) return false;

  const elapsed = Date.now() - startTime;
  return elapsed < SESSION_DURATION;
};

const AuthProvider = ({ children }) => {
  const [initialized, setInitialized] = useState(false); // tracks init + auth
  const [error, setError] = useState(null); // tracks any init errors
  const dispatch = useDispatch();

  useEffect(() => {
    let cancelled = false;
    let tokenRefreshInterval;
    let sessionCheckInterval;

    const initKeycloak = async () => {
      try {
        const isLoginRoute = window.location.hash.startsWith(LOGIN_HASH_ROUTE);
        const authenticated = await keycloak.init({
          // onLoad: "login-required",  // Automatically redirect to login if not authenticated
          onLoad: "check-sso",
          pkceMethod: "S256",
          checkLoginIframe: false,
        });

        if (!authenticated) {
          dispatch(setUser(null));

          if (!isLoginRoute) {
            navigateToLoginPage();
          }

          if (!cancelled) {
            setInitialized(true);
          }

          return;
        }

        // Extract user info from token
        const { preferred_username: username, email, realm_access } = keycloak.tokenParsed || {};
        const roles = realm_access?.roles || [];

        // Remove domain from username (everything after @)
        const enterpriseId = username ? username.split('@')[0] : '';

        const userData = { 
          username: enterpriseId,  
          email,                     
          roles 
        };

        // Store in Redux
        dispatch(setUser(userData));

        // Initialize session start time
        if (!getSessionStartTime()) {
          setSessionStartTime();
          console.log('Session started - will expire in 1 minute (TESTING MODE)');
        }

        // Token refresh handler (fallback for expired tokens)
        keycloak.onTokenExpired = async () => {
          console.warn('Token expired, attempting to refresh...');

          // Check if session is still valid before refreshing
          if (!isSessionValid()) {
            console.error('Session expired (1 minute limit reached - TESTING), redirecting to login...');
            clearSessionStartTime();

            // For session expiry, just clear tokens and navigate (no keycloak.logout() to avoid prompts)
            keycloak.clearToken();
            dispatch(setUser(null));

            // Force Keycloak to re-authenticate by adding prompt=login parameter
            window.location.replace(`${window.location.pathname}${window.location.search}#/ppl-reinv/login?expired=true`);
            return;
          }

          try {
            const refreshed = await keycloak.updateToken(-1); // Force refresh (token already expired while system was idle)
            if (!refreshed) {
              console.error("Token could not be refreshed");
              clearSessionStartTime();
              keycloak.clearToken();
              dispatch(setUser(null));
              navigateToLoginPage();
            } else {
              console.log('Token successfully refreshed after expiration');
            }
          } catch (err) {
            console.error("Token refresh failed:", err);
            // Check if it's a refresh token expiration issue
            if (err.error === 'invalid_grant' || err.error === 'token_expired') {
              console.error('Refresh token expired, logging out...');
            }
            clearSessionStartTime();
            keycloak.clearToken();
            dispatch(setUser(null));
            navigateToLoginPage();
          }
        };

        // Mark as fully initialized
        if (keycloak.token) {
          if (!cancelled) {
            setInitialized(true);
          }

          // Set up automatic token refresh (every 1 minute)
          tokenRefreshInterval = setInterval(() => {
            // Check session validity first
            if (!isSessionValid()) {
              console.error('Session expired (1 minute limit reached - TESTING), redirecting to login...');
              clearInterval(tokenRefreshInterval);
              if (sessionCheckInterval) clearInterval(sessionCheckInterval);
              clearSessionStartTime();

              // For session expiry, just clear tokens and navigate (no keycloak.logout())
              keycloak.clearToken();
              dispatch(setUser(null));

              // Force re-authentication
              window.location.replace(`${window.location.pathname}${window.location.search}#/ppl-reinv/login?expired=true`);
              return;
            }

            keycloak.updateToken(70) // Refresh if token expires in less than 70 seconds
              .then((refreshed) => {
                if (refreshed) {
                  console.log('Token refreshed automatically');
                }
              })
              .catch((err) => {
                console.error('Failed to refresh token automatically:', err);
                clearInterval(tokenRefreshInterval);
                if (sessionCheckInterval) clearInterval(sessionCheckInterval);
                clearSessionStartTime();
                keycloak.clearToken();
                dispatch(setUser(null));
                navigateToLoginPage();
              });
          }, 60000); // Check every 60 seconds

          // Set up session timeout check (every 10 seconds for testing)
          sessionCheckInterval = setInterval(() => {
            if (!isSessionValid()) {
              console.error('Session expired (1 minute limit reached - TESTING), redirecting to login...');
              clearInterval(tokenRefreshInterval);
              clearInterval(sessionCheckInterval);
              clearSessionStartTime();

              // For session expiry, just clear tokens and navigate (no keycloak.logout())
              keycloak.clearToken();
              dispatch(setUser(null));

              // Force re-authentication
              window.location.replace(`${window.location.pathname}${window.location.search}#/ppl-reinv/login?expired=true`);
            } else {
              const startTime = getSessionStartTime();
              const elapsed = Date.now() - startTime;
              const remaining = SESSION_DURATION - elapsed;
              const remainingSeconds = Math.floor(remaining / 1000);
              if (remainingSeconds <= 30 && remainingSeconds > 0) {
                console.warn(`[TESTING] Session will expire in ${remainingSeconds} second(s)`);
              }
            }
          }, 10000); // Check every 10 seconds (for testing)

          // Clean OAuth parameters from URL after successful authentication
          if (window.location.hash.includes('state=') || window.location.hash.includes('code=')) {
            const cleanPath = window.location.pathname + window.location.search + '#/ppl-reinv';
            window.history.replaceState(null, '', cleanPath);
          }
        }
      } catch (err) {
        console.error("Keycloak initialization failed:", err);
        if (!cancelled) {
          setError(err);
          setInitialized(true);
        }
        // keycloak.login();
      }
    };

    // Run on mount and when initialized state changes
    void initKeycloak();

    return () => {
      cancelled = true;
      if (tokenRefreshInterval) {
        clearInterval(tokenRefreshInterval);
      }
      if (sessionCheckInterval) {
        clearInterval(sessionCheckInterval);
      }
    };
  }, [dispatch]);

  // Render fallback while initializing or redirecting
  if (error) {
    return (
      <div style={{ padding: "2rem", textAlign: "center", color: "red" }}>
        Authentication failed. Please refresh the page or contact your administrator.
      </div>
    );
  }

  if (!initialized) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
        <div className="mpDeployLoading__spinner" />
      </div>
    );
  }

  // Render app only after successful authentication
  return children;
};

export default AuthProvider;