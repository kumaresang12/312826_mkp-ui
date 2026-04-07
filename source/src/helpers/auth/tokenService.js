import keycloak from "./keycloak";

let refreshPromise = null;

// const SESSION_DURATION = 60 * 60 * 1000; // 1 hour in milliseconds
const SESSION_DURATION = 1 * 60 * 1000; // 1 minute in milliseconds (FOR TESTING)
const SESSION_START_KEY = "session_start_time";

const getSessionStartTime = () => {
  try {
    const startTime = sessionStorage.getItem(SESSION_START_KEY);
    return startTime ? parseInt(startTime, 10) : null;
  } catch {
    return null;
  }
};

const isSessionValid = () => {
  const startTime = getSessionStartTime();
  if (!startTime) return false;

  const elapsed = Date.now() - startTime;
  return elapsed < SESSION_DURATION;
};

const getToken = async () => {
  if (!keycloak.authenticated) {
    return null;
  }

  // Check session validity before returning token
  if (!isSessionValid()) {
    console.error("Session expired in tokenService");
    return null;
  }

  if (refreshPromise) return refreshPromise;

  refreshPromise = keycloak.updateToken(30)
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