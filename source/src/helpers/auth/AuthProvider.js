import React, { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import keycloak from "./keycloak";
import { setUser } from "../../store/actions/common.action";

const LOGIN_HASH_ROUTE = "#/ppl-reinv/login?expired=true";

const SESSION_DURATION = 60 * 60 * 1000; // 1 hour in milliseconds
//const SESSION_DURATION = 60 * 1000;
const SESSION_START_KEY = "session_start_time";

const navigateToLoginPage = () => {
    window.location.replace(
        `${window.location.pathname}${window.location.search}${LOGIN_HASH_ROUTE}`
    );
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

const extractUserData = (tokenParsed) => {
    const { preferred_username: username, email, realm_access } = tokenParsed || {};
    const roles = realm_access?.roles || [];
    const enterpriseId = username ? username.split("@")[0] : "";

    return {
        username: enterpriseId,
        email,
        roles,
    };
};

const cleanupOAuthParams = () => {
    try {
        const url = new URL(window.location.href);
        if (
            url.searchParams.has("state") ||
            url.searchParams.has("session_state") ||
            url.searchParams.has("code")
        ) {
            url.searchParams.delete("state");
            url.searchParams.delete("session_state");
            url.searchParams.delete("code");
            window.history.replaceState({}, document.title, url.toString());
        }
    } catch (e) {
        // URL parsing can fail in some browsers for malformed URLs, ignore safely
    }
};

const AuthProvider = ({ children }) => {
    const [initialized, setInitialized] = useState(false);
    const [error, setError] = useState(null);
    const dispatch = useDispatch();

    useEffect(() => {
        let cancelled = false;
        let tokenRefreshInterval;
        let sessionCheckInterval;

        const handleSessionExpiry = () => {
            console.error("Session expired or token refresh failed, logging out...");
            clearSessionStartTime();
            keycloak.clearToken();
            dispatch(setUser(null));
            navigateToLoginPage();
        };

        const initKeycloak = async () => {
            try {
                const isLoginRoute = window.location.hash.startsWith("#/ppl-reinv/login");
                const authenticated = await keycloak.init({
                    onLoad: "check-sso",
                    pkceMethod: "S256",
                    checkLoginIframe: false,
                });

                if (!authenticated) {
                    dispatch(setUser(null));
                    if (!isLoginRoute) {
                        navigateToLoginPage();
                    }
                    if (!cancelled) setInitialized(true);
                    return;
                }

                // Extract and store user data
                const userData = extractUserData(keycloak.tokenParsed);
                dispatch(setUser(userData));

                // Set session start if not present
                if (!getSessionStartTime()) {
                    setSessionStartTime();
                    console.log(
                        `Session started - will expire in ${SESSION_DURATION / 1000 / 60} minutes`
                    );
                }

                // Token expired event: force refresh or logout if session expired
                keycloak.onTokenExpired = async () => {
                    console.warn("Token expired, attempting forced refresh...");
                    if (!isSessionValid()) {
                        handleSessionExpiry();
                        return;
                    }

                    try {
                        const refreshed = await keycloak.updateToken(-1); // force refresh
                        if (refreshed) {
                            console.log("Token refreshed successfully after expiration");
                        }
                    } catch (err) {
                        console.error("Forced token refresh failed:", err);
                        handleSessionExpiry();
                    }
                };

                // Proactive token refresh interval (every 60s)
                tokenRefreshInterval = setInterval(() => {
                    if (!isSessionValid()) {
                        handleSessionExpiry();
                        return;
                    }

                    keycloak
                        .updateToken(70) // refresh if token expires in less than 70 seconds
                        .then((refreshed) => {
                            if (refreshed) {
                                console.log("Token refreshed proactively");
                            }
                        })
                        .catch((err) => {
                            console.error("Proactive token refresh failed:", err);
                            handleSessionExpiry();
                        });
                }, 60000);

                // Session validity check interval (every 10s)
                sessionCheckInterval = setInterval(() => {
                    if (!isSessionValid()) {
                        handleSessionExpiry();
                    } else {
                        // Optionally, log time remaining or warnings
                        const startTime = getSessionStartTime();
                        const elapsed = Date.now() - startTime;
                        const remaining = SESSION_DURATION - elapsed;
                        const remainingSeconds = Math.floor(remaining / 1000);
                        if (remainingSeconds <= 30 && remainingSeconds > 0) {
                            console.warn(`Session expires in ${remainingSeconds} seconds`);
                        }
                    }
                }, 10000);

                // Clean OAuth params from URL after login redirect
                cleanupOAuthParams();

                if (!cancelled) setInitialized(true);
            } catch (err) {
                console.error("Keycloak init failed:", err);
                if (!cancelled) {
                    setError(err);
                    setInitialized(true);
                }
            }
        };

        initKeycloak();

        return () => {
            cancelled = true;
            if (tokenRefreshInterval) clearInterval(tokenRefreshInterval);
            if (sessionCheckInterval) clearInterval(sessionCheckInterval);
        };
    }, [dispatch]);

    if (error) {
        return (
            <div style={{ padding: "2rem", textAlign: "center", color: "red" }}>
                Authentication failed. Please refresh or contact support.
            </div>
        );
    }

    if (!initialized) {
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

    // If user is not authenticated, navigation to login is handled by init logic

    return <>{children}</>;
};

export default AuthProvider;