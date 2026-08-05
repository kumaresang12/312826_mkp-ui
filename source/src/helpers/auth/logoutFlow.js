const LOGIN_HASH_ROUTE = "#/reinv/login";

export const navigateToLoginPage = (expired = false) => {
  const suffix = expired ? "?expired=true" : "";
  window.location.replace(
    `${window.location.pathname}${window.location.search}${LOGIN_HASH_ROUTE}${suffix}`
  );
};