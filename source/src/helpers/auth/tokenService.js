import keycloak from "./keycloak";

let refreshPromise = null;

const getToken = async () => {
  // Check if user is authenticated
  if (!keycloak.authenticated) {
    return null;
  }

  // Return existing refresh promise if already in progress
  if (refreshPromise) {
    return refreshPromise;
  }

  // Refresh token if it expires in less than 30 seconds
  refreshPromise = keycloak
    .updateToken(30)
    .then(() => keycloak.token)
    .catch((err) => {
      console.error("Token refresh failed:", err);
      throw err;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
};

export default getToken;