import keycloak from "./keycloak";
import { setUser } from "../../store/actions/common.action";
import { navigateToLoginPage } from "./logoutFlow";

export const clearUserSession = (dispatch, expired = false) => {
  keycloak.clearToken();
  dispatch?.(setUser(null));
  navigateToLoginPage(expired);
};

export const logoutWithSso = (dispatch) => {
  dispatch?.(setUser(null));

  return keycloak?.logout?.({
    redirectUri: `${window.location.origin}${window.location.pathname}#/reinv/login`,
    idpHint: process.env.KEYCLOAK_IP_ALIAS,
  });
};