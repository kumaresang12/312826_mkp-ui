import keycloak from "./keycloak";

export const getUserFromToken = () => {
  const parsed = keycloak.tokenParsed;

  return {
    email: parsed?.email,
    username: parsed?.preferred_username,
    roles: parsed?.realm_access?.roles || [],
  };
};