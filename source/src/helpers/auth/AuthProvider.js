import React, { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import keycloak from "./keycloak";
import { setUser } from "../../store/actions/common.action";

const LOGIN_HASH_ROUTE = "#/ppl-reinv/login";

let isPopupShown = false;

const navigateToLoginPage = (expired = false) => {
    const suffix = expired ? "?expired=true" : "";
    window.location.replace(
        `${window.location.pathname}${window.location.search}${LOGIN_HASH_ROUTE}${suffix}`
    );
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

console.log("AuthProvider loaded - Keycloak instance:", keycloak);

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
        let tokenRefreshInterval;

        const handleSessionExpiry = () => {
            console.error("Session expired → redirecting to custom login");

            keycloak.clearToken();
            dispatch(setUser(null));

            navigateToLoginPage(true); // 👈 always your custom page
        };

        //const initKeycloak = async () => {
        //    try {
        //        const isLoginRoute = window.location.hash.startsWith("#/ppl-reinv/login");

        //        const authenticated = await keycloak.init({
        //            onLoad: "check-sso",
        //            pkceMethod: "S256",
        //            checkLoginIframe: false,
        //        });

        //        if (!authenticated) {
        //            dispatch(setUser(null));
        //            if (!isLoginRoute) {
        //                navigateToLoginPage();
        //            }
        //            if (!cancelled) setInitialized(true);
        //            return;
        //        }

        //        // Set user data
        //        const userData = extractUserData(keycloak.tokenParsed);
        //        dispatch(setUser(userData));

        //        // Handle token expiry
        //        keycloak.onTokenExpired = async () => {
        //            console.warn("Token expired, attempting refresh...");

        //            try {
        //                const refreshed = await keycloak.updateToken(0);
        //                if (refreshed) {
        //                    console.log("Token refreshed successfully");
        //                }
        //            } catch (err) {
        //                console.error("Token refresh failed:", err);
        //                handleSessionExpiry();
        //            }
        //        };

        //        //Proactive token refresh
        //        tokenRefreshInterval = setInterval(() => {
        //            keycloak
        //                .updateToken(70)
        //                .then((refreshed) => {
        //                    if (refreshed) {
        //                        console.log("Token refreshed proactively");
        //                    }
        //                })
        //                .catch((err) => {
        //                    console.error("Token refresh failed:", err);
        //                    handleSessionExpiry();
        //                });
        //        }, 60000);

        //        //Clean OAuth params
        //        cleanupOAuthParams();

        //        if (!cancelled) setInitialized(true);
        //    } catch (err) {
        //        console.error("Keycloak init failed:", err);
        //        if (!cancelled) {
        //            setError(err);
        //            setInitialized(true);
        //        }
        //    }
        //};

        const initKeycloak = async () => {
            try {
                const isLoginRoute = window.location.hash.startsWith("#/ppl-reinv/login");

                // 👉 Always init Keycloak (needed to detect session)
                const authenticated = await keycloak.init({
                    onLoad: "check-sso",
                    pkceMethod: "S256",
                    checkLoginIframe: false,
                });

                // ================================
                // 🟡 CASE 1: USER ON LOGIN PAGE
                // ================================
                if (isLoginRoute) {
                    if (authenticated) {
                        console.log("User already logged in → redirecting to app");
                        window.location.replace(
                            `${window.location.pathname}${window.location.search}#/ppl-reinv`
                        );
                        return;
                    }

                    console.log("User not logged in → show custom login page");
                    if (!cancelled) setInitialized(true);
                    return;
                }

                // ================================
                // 🔴 CASE 2: NOT AUTHENTICATED
                // ================================
                if (!authenticated) {
                    console.log("No session → redirect to custom login page");

                    dispatch(setUser(null));
                    navigateToLoginPage(false);

                    if (!cancelled) setInitialized(true);
                    return;
                }

                // ================================
                // 🟢 CASE 3: AUTHENTICATED
                // ================================
                const userData = extractUserData(keycloak.tokenParsed);
                dispatch(setUser(userData));

                // ================================
                // 🔁 TOKEN EXPIRY HANDLING
                // ================================
                keycloak.onTokenExpired = async () => {
                    console.warn("Token expired → trying refresh");

                    try {
                        const refreshed = await keycloak.updateToken(0);

                        if (refreshed) {
                            console.log("Token refreshed successfully");
                        } else {
                            console.warn("Token still valid (edge case)");
                        }
                    } catch (err) {
                        console.error("Refresh failed → session expired", err);

                        // ❌ SESSION EXPIRED
                        handleSessionExpiry();
                    }
                };

                // ================================
                // 🔁 PROACTIVE REFRESH
                // ================================
                tokenRefreshInterval = setInterval(() => {
                    keycloak
                        .updateToken(70)
                        .then((refreshed) => {
                            if (refreshed) {
                                console.log("Token refreshed proactively");
                            }
                        })
                        .catch((err) => {
                            console.error("Proactive refresh failed → logout", err);
                            handleSessionExpiry();
                        });
                }, 60000);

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