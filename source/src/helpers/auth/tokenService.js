import keycloak from "./keycloak";

let refreshPromise = null;

// let initPromise;

// const initKeycloakOnce = () => {
//   if (!initPromise) {
//     initPromise = keycloak.init({
//       onLoad: "login-required",
//       pkceMethod: "S256",
//       checkLoginIframe: false,
//     });
//   }
//   return initPromise;
// };

const getToken = async () => {
  // await initKeycloakOnce();

  if (!keycloak.authenticated) {
    keycloak.login();
    return null;
  }

  if (refreshPromise) return refreshPromise;

  refreshPromise = keycloak.updateToken(30)
    .then(() => keycloak.token)
    .catch((err) => {
      keycloak.logout();
      throw err;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
};

export default getToken;