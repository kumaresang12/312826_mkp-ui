import React, { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import keycloak from "./keycloak";
import { setUser } from "../../store/actions/common.action";
import { isUserActive, markUserActivity } from "./userActivityService";

const LOGIN_HASH_ROUTE = "#/reinv/login";

const navigateToLoginPage = (expired = false) => {
    const suffix = expired ? "?expired=true" : "";
    window.location.replace(
        `${window.location.pathname}${window.location.search}${LOGIN_HASH_ROUTE}${suffix}`
    );
};


const extractUserData = (keycloak) => {
    const tokenParsed = keycloak.tokenParsed;

    const username = tokenParsed?.preferred_username;
    const email = tokenParsed?.email;

    // Get roles only from the 'KEYCLOAK_AUDIENCE_CLIENT_ID' client as requested.
    const roles = keycloak.resourceAccess?.[process.env.KEYCLOAK_AUDIENCE_CLIENT_ID]?.roles || [];

    /* gathered roles from all clients.
    const roles = [
        ...new Set([
            //...(keycloak.realmAccess?.roles || []),
            ...Object.values(keycloak.resourceAccess || {}).flatMap(
                (client) => client.roles || []
            )
        ])
    ];
    */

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
        // safe fallback
    }
};

const AuthProvider = ({ children }) => {
    const [initialized, setInitialized] = useState(false);
    const [error, setError] = useState(null);
    const dispatch = useDispatch();

    useEffect(() => {
        let cancelled = false;
        let inactivityCheckInterval;
        let isLoggingOut = false;

        const activityEvents = [
            "pointerdown",
            "click",
            "mousemove",
            "keydown",
            "scroll",
            "touchstart",
            "focus",
        ];
        const handleVisibilityChange = () => {
            if (document.visibilityState === "visible") {
                markUserActivity();
            }
        };

        activityEvents.forEach((eventName) => {
            window.addEventListener(eventName, markUserActivity, { passive: true });
        });
        document.addEventListener("visibilitychange", handleVisibilityChange);

        const logoutUser = (expired = false, reason = "Logging out user") => {
            if (isLoggingOut) return;
            isLoggingOut = true;
            if (inactivityCheckInterval) clearInterval(inactivityCheckInterval);
            console.warn(reason);
            keycloak.clearToken();
            dispatch(setUser(null));
            navigateToLoginPage(expired);
        };

        const handleSessionExpiry = () => {
            logoutUser(true, "Session expired → redirecting to custom login");
        };

        const initKeycloak = async () => {
            try {
                const isLoginRoute = window.location.hash.startsWith("#/reinv/login");

                // init Keycloak (needed for keycloak.login() to work)
                const authenticated = await keycloak.init({
                    onLoad: "check-sso",
                    pkceMethod: "S256",
                    checkLoginIframe: false,
                });

                // USER ON LOGIN PAGE             
                if (isLoginRoute) {
                    if (authenticated) {
                        window.location.replace(
                            `${window.location.pathname}${window.location.search}#/reinv`
                        );
                        return;
                    }

                    if (!cancelled) setInitialized(true);
                    return;
                }

                // NOT AUTHENTICATED    
                if (!authenticated) {
                    dispatch(setUser(null));
                    navigateToLoginPage(false);
                    if (!cancelled) setInitialized(true);
                    return;
                }

                //  AUTHENTICATED   
                const userData = extractUserData(keycloak);
                dispatch(setUser(userData));
                markUserActivity();

                //  TOKEN EXPIRY HANDLING             
                keycloak.onTokenExpired = async () => {
                    if (!isUserActive()) {
                        logoutUser(false, "Token expired while user inactive → logging out");
                        return;
                    }

                    console.warn("Token expired while user active → trying refresh");

                    try {
                        const refreshed = await keycloak.updateToken(30);

                        if (refreshed) {
                            console.log("Token refreshed successfully");
                        } else {
                            console.warn("Token still valid (edge case)");
                        }
                    } catch (err) {
                        console.error("Refresh failed → session expired", err);
                        // SESSION EXPIRED
                        handleSessionExpiry();
                    }
                };
                keycloak.onAuthRefreshError = () => {
                    handleSessionExpiry();
                };

                inactivityCheckInterval = setInterval(() => {
                    if (!keycloak.authenticated || isLoggingOut) return;
                    if (!isUserActive()) {
                        logoutUser(false, "User inactive for 30 minutes → logging out");
                    }
                }, 15000);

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
            if (inactivityCheckInterval) clearInterval(inactivityCheckInterval);
            keycloak.onTokenExpired = null;      
            keycloak.onAuthRefreshError = null; 
            activityEvents.forEach((eventName) => {
                window.removeEventListener(eventName, markUserActivity);
            });
            document.removeEventListener("visibilitychange", handleVisibilityChange);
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

    return <>{children}</>;
};

export default AuthProvider;