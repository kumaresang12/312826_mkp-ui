import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import keycloak from "./keycloak";
import { setUser } from "../../store/actions/common.action";

const AuthProvider = ({ children }) => {
  const [initialized, setInitialized] = useState(false); // tracks init + auth
  const [error, setError] = useState(null); // tracks any init errors
  const dispatch = useDispatch();

  useEffect(() => {
    const initKeycloak = async () => {
      try {
        // Initialize Keycloak
        const authenticated = await keycloak.init({
          onLoad: "login-required",  // automatically redirect if unauthenticated
          pkceMethod: "S256",        // required for public clients
          checkLoginIframe: false,   // avoids iframe issues in clusters
        });

        if (!authenticated) {
          // Fallback if init didn't trigger redirect
          keycloak.login();
          return;
        }

        // Extract user info from token
        const { preferred_username: username, email, realm_access } = keycloak.tokenParsed || {};
        const roles = realm_access?.roles || [];

        const userData = { username, email, roles };

        // Store in Redux
        dispatch(setUser(userData));

        // Token refresh handler
        keycloak.onTokenExpired = async () => {
          try {
            const refreshed = await keycloak.updateToken(30); // refresh if <30s left
            if (!refreshed) {
              console.log("Token not refreshed — logging out");
              keycloak.logout();
            }
          } catch (err) {
            console.error("Token refresh failed — logging out", err);
            keycloak.logout();
          }
        };

        // Mark as fully initialized
        setInitialized(true);
      } catch (err) {
        console.error("Keycloak initialization failed:", err);
        setError(err);

        // Optional: redirect to Keycloak login if initialization fails
        keycloak.login();
      }
    };

    initKeycloak();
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