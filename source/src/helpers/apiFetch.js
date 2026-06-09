/**
 * apiFetch — authenticated REST API client.
 *
 * Usage:
 *   import { apiFetch } from "@/helpers/apiFetch";
 *   const res = await apiFetch("/some/endpoint", { method: "POST", body: JSON.stringify(payload) });
 *   const data = await res.json();
 *
 * @module apiFetch
 */

import keycloak from "@/helpers/auth/keycloak";
import ToastController from "@/shared-components/GlobalToastAlert/ToastController";

  //shared refresh promise (prevents multiple calls)
let _refreshPromise = null;

/**
 * Refresh the Keycloak token, deduplicating concurrent callers.
 * @returns {Promise<"refreshed"|"valid"|"expired">}
 */
function refreshKeycloakToken() {
  if (!_refreshPromise) {
    _refreshPromise = keycloak
      .updateToken(0)
      .then((refreshed) => (refreshed ? "refreshed" : "valid"))
      .catch(() => "expired")
      .finally(() => {
        _refreshPromise = null;
      });
  }
  return _refreshPromise;
}

/**
 * Merge the current Keycloak Bearer token into the provided fetch options.
 * @param {RequestInit} options
 * @returns {RequestInit}
 */
function withAuth(options) {
  return {
    ...options,
    headers: {
      ...options.headers,
      Authorization: keycloak.token ? `Bearer ${keycloak.token}` : "",
    },
  };
}

/**
 * @param {string} url - Full URL to fetch.
 * @param {RequestInit} [options={}] - Standard fetch options (method, headers, body, signal…).
 * @returns {Promise<Response>} Raw fetch Response — callers decide how to consume the body
 *   (json(), text(), body.getReader() for streaming, etc.).
 * @throws {Error} On network failure or unrecoverable 401.
 */
export async function apiFetch(url, options = {}) {

  try {
    await keycloak.updateToken(5); // refresh if token expires in < 5 s
  } catch (_err) {
    // Pre-request refresh failed — send the request anyway with whatever token we have;
    // the 401 handler below will catch it if the token is actually expired.
  }

  const firstResponse = await fetch(url, withAuth(options));

  if (firstResponse.status !== 401) {
    return firstResponse; // happy path — caller receives the Response
  }

  const status = await refreshKeycloakToken();

  if (status === "refreshed") {
    return fetch(url, withAuth(options));
  }
  ToastController.show(
    status === "expired"
      ? "Session expired. Please login again."
      : "Unauthorized. Please login again.",
    {
      onFinish: () => {
        keycloak.logout({
          redirectUri: `${window.location.origin}${window.location.pathname}#/ppl-reinv/login?expired=true`,
        });
      },
    }
  );

  throw new Error("Unauthorized — session expired or token could not be refreshed.");
}
