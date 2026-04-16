import React, { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import keycloak from "./keycloak";
import { setUser } from "../../store/actions/common.action";

const LOGIN_HASH_ROUTE = "#/ppl-reinv/login";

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

    // Get roles only from the 'marketplace-backend-core' client as requested.
    const roles = keycloak.resourceAccess?.['marketplace-backend-core']?.roles || [];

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
        let tokenRefreshInterval;

        const handleSessionExpiry = () => {
            console.error("Session expired → redirecting to custom login");

            keycloak.clearToken();
            dispatch(setUser(null));

            navigateToLoginPage(true); //  custom page
        };

        const initKeycloak = async () => {
            try {
                const isLoginRoute = window.location.hash.startsWith("#/ppl-reinv/login");

                // init Keycloak (needed for keycloak.login() to work)
                const authenticated = await keycloak.init({
                    onLoad: "check-sso",
                    pkceMethod: "S256",
                    checkLoginIframe: false,
                });

                // USER ON LOGIN PAGE             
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

                // NOT AUTHENTICATED    
                if (!authenticated) {
                    console.log("No session → redirect to custom login page");
                    dispatch(setUser(null));
                    navigateToLoginPage(false);
                    if (!cancelled) setInitialized(true);
                    return;
                }

                //  AUTHENTICATED   
                const userData = extractUserData(keycloak);
                dispatch(setUser(userData));

                //  TOKEN EXPIRY HANDLING             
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
                        // SESSION EXPIRED
                        handleSessionExpiry();
                    }
                };

                // PROACTIVE REFRESH           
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