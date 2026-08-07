import React, { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import keycloak from "./keycloak";
import { setUser } from "../../store/actions/common.action";
import { beginUserSession, isUserActive, markUserActivity } from "./userActivityService";
import ToastController from "../../shared-components/GlobalToastAlert/ToastController";
import { navigateToLoginPage } from "./logoutFlow";
import { clearUserSession } from "./logoutActions";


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
    const logoutToastDurationMs = 10000;

    useEffect(() => {
        let cancelled = false;
        let inactivityCheckInterval;
        let isLoggingOut = false;
        let logoutTimer;

        const activityEvents = [
            "pointerdown",
            "click",
            "mousemove",
            "wheel",
            "keydown",
            "touchstart",
            "touchmove",
            "focus",
        ];
        const addPassiveListener = (target, eventName, handler, useCapture = false) => {
            target.addEventListener(eventName, handler, { passive: true, capture: useCapture });
        };

        const removePassiveListener = (target, eventName, handler, useCapture = false) => {
            target.removeEventListener(eventName, handler, useCapture);
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState === "visible") {
                markUserActivity();
            }
        };

        activityEvents.forEach((eventName) => {
            addPassiveListener(window, eventName, markUserActivity);
        });
        addPassiveListener(document, "scroll", markUserActivity, true);
        document.addEventListener("visibilitychange", handleVisibilityChange);

        const finalizeLogout = (expired = false, reason = "Logging out user") => {
            if (isLoggingOut) return;
            isLoggingOut = true;
            if (logoutTimer) {
                window.clearTimeout(logoutTimer);
                logoutTimer = null;
            }
            if (inactivityCheckInterval) clearInterval(inactivityCheckInterval);
            console.warn(reason);
            clearUserSession(dispatch, expired);
        };

        const scheduleLogout = (
            message,
            expired = false,
            reason = "Logging out user"
        ) => {
            if (isLoggingOut) return;
            isLoggingOut = true;
            if (logoutTimer) {
                window.clearTimeout(logoutTimer);
            }
            if (inactivityCheckInterval) clearInterval(inactivityCheckInterval);
            console.warn(reason);

            logoutTimer = window.setTimeout(() => {
                logoutTimer = null;
                isLoggingOut = false;
                finalizeLogout(expired, reason);
            }, logoutToastDurationMs);

            ToastController.show(message, {
                duration: logoutToastDurationMs,
                onFinish: () => {
                    if (logoutTimer) {
                        window.clearTimeout(logoutTimer);
                        logoutTimer = null;
                    }
                    isLoggingOut = false;
                    finalizeLogout(expired, reason);
                },
            });
        };

        const handleSessionExpiry = () => {
            scheduleLogout(
                "Session expired. Please login again.",
                true,
                "Session expired → showing timer before redirect"
            );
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
                beginUserSession();

                //  TOKEN EXPIRY HANDLING             
                keycloak.onTokenExpired = async () => {
                    if (!isUserActive()) {
                        scheduleLogout(
                            "Session expired due to inactivity. Please login again.",
                            true,
                            "Token expired while user inactive → showing timer before redirect"
                        );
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
                        scheduleLogout(
                            "Session expired due to inactivity. Please login again.",
                            true,
                            "User inactive for 30 minutes → showing timer before redirect"
                        );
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
            if (logoutTimer) {
                window.clearTimeout(logoutTimer);
            }
            if (inactivityCheckInterval) clearInterval(inactivityCheckInterval);
            keycloak.onTokenExpired = null;      
            keycloak.onAuthRefreshError = null; 
            activityEvents.forEach((eventName) => {
                removePassiveListener(window, eventName, markUserActivity);
            });
            removePassiveListener(document, "scroll", markUserActivity, true);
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