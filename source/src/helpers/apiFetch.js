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
      Authorization:"Bearer eyJhbGciOiJSUzI1NiIsInR5cCIgOiAiSldUIiwia2lkIiA6ICJQckZIeTdOZXE4cHd5VUY1UmFmUlJWQmFMM1doZkFXLTc2VG1wRC15VWY0In0.eyJleHAiOjE3ODQyNzQ2ODQsImlhdCI6MTc4NDI3Mjg4NCwiYXV0aF90aW1lIjoxNzg0MjcyODc4LCJqdGkiOiJvbnJ0YWM6ZmVmMmVhYTktMWZkOC00MmRjLWIwNmUtNjYwNDY4MDg4MDU0IiwiaXNzIjoiaHR0cHM6Ly9yZWludmVudGlvbi1tYXJrZXRwbGFjZS5ndnNtYi5jb20vYXV0aC9yZWFsbXMvZGV2b3BzcGxhdGZvcm0iLCJhdWQiOiJtYXJrZXRwbGFjZS1iYWNrZW5kLWNvcmUiLCJzdWIiOiJmZmE2YWRmMi1lZWFkLTQzOGEtYjdkNi0wNmYwOTA1M2RkY2QiLCJ0eXAiOiJCZWFyZXIiLCJhenAiOiJtYXJrZXRwbGFjZS13ZWItY29yZSIsInNpZCI6IjliZTYyNWVmLTQzODktNDk5MS04NDk5LTQ2ODliYzFkZjQ2ZiIsImFjciI6IjEiLCJhbGxvd2VkLW9yaWdpbnMiOlsiaHR0cHM6Ly9yZWludmVudGlvbi1tYXJrZXRwbGFjZS5ndnNtYi5jb20vcmlhaS9tYXJrZXRwbGFjZSIsImh0dHBzOi8vYWRvYmUucmVpbnZlbnRpb24tbWFya2V0cGxhY2UuZ3ZzbWIuY29tIiwiaHR0cHM6Ly9teWlzcC5yZWludmVudGlvbi1tYXJrZXRwbGFjZS5ndnNtYi5jb20vcmlhaS9tYXJrZXRwbGFjZSIsImh0dHBzOi8vcHl0aG9uMy5yZWludmVudGlvbi1tYXJrZXRwbGFjZS5ndnNtYi5jb20iLCJodHRwOi8vbG9jYWxob3N0OjMwMzAvKiIsImh0dHBzOi8vc2FwLnJlaW52ZW50aW9uLW1hcmtldHBsYWNlLmd2c21iLmNvbSIsImh0dHBzOi8vcGVnYS5yZWludmVudGlvbi1tYXJrZXRwbGFjZS5ndnNtYi5jb20iLCJodHRwczovL2ljaWNpYmFuay5yZWludmVudGlvbi1tYXJrZXRwbGFjZS5ndnNtYi5jb20iLCJodHRwczovL29yYWNsZS5yZWludmVudGlvbi1tYXJrZXRwbGFjZS5ndnNtYi5jb20iLCJodHRwczovL2ljaWNpYmFuay5yZWludmVudGlvbi1tYXJrZXRwbGFjZS5ndnNtYi5jb20vcmlhaS9tYXJrZXRwbGFjZSIsImh0dHBzOi8vYWVyb3B1ZXJ0b3NhcmdlbnRpbmEucmVpbnZlbnRpb24tbWFya2V0cGxhY2UuZ3ZzbWIuY29tL3JpYWkvbWFya2V0cGxhY2UiLCJodHRwczovL3J1bmFnZW50LnJlaW52ZW50aW9uLW1hcmtldHBsYWNlLmd2c21iLmNvbS9yaWFpL21hcmtldHBsYWNlIiwiaHR0cHM6Ly9kZXZvcHMxMS5yaWFpLWxlLmFjY2VudHVyZS5jb20iLCJodHRwczovL215aXNwLnJlaW52ZW50aW9uLW1hcmtldHBsYWNlLmd2c21iLmNvbSIsImh0dHA6Ly9sb2NhbGhvc3Q6NTAwMS9yaWFpL21hcmtldHBsYWNlLXVpLyIsImh0dHBzOi8vc2FwZGVtb3RlbmFudC5yZWludmVudGlvbi1tYXJrZXRwbGFjZS5ndnNtYi5jb20vcmlhaS9tYXJrZXRwbGFjZSIsImh0dHBzOi8vc2FwaW5kaWEucmVpbnZlbnRpb24tbWFya2V0cGxhY2UuZ3ZzbWIuY29tIiwiaHR0cHM6Ly9jc2xtYXkxNC5yZWludmVudGlvbi1tYXJrZXRwbGFjZS5ndnNtYi5jb20vcmlhaS9tYXJrZXRwbGFjZSIsImh0dHBzOi8vcHl0aG9uMy5yZWludmVudGlvbi1tYXJrZXRwbGFjZS5ndnNtYi5jb20vcmlhaS9tYXJrZXRwbGFjZSIsImh0dHBzOi8vdGVzdHNoYXJlZDIucmVpbnZlbnRpb24tbWFya2V0cGxhY2UuZ3ZzbWIuY29tIiwiaHR0cHM6Ly9zYXAucmVpbnZlbnRpb24tbWFya2V0cGxhY2UuZ3ZzbWIuY29tL3JpYWkvbWFya2V0cGxhY2UiLCJodHRwczovL3BlZ2EucmVpbnZlbnRpb24tbWFya2V0cGxhY2UuZ3ZzbWIuY29tL3JpYWkvbWFya2V0cGxhY2UiLCJodHRwOi8vbG9jYWxob3N0OjUwMDEiLCJodHRwczovL2FkZ3AucmVpbnZlbnRpb24tbWFya2V0cGxhY2UuZ3ZzbWIuY29tL3JpYWkvbWFya2V0cGxhY2UiLCJodHRwczovL3Rlc3RydW5hZ2VudC5yZWludmVudGlvbi1tYXJrZXRwbGFjZS5ndnNtYi5jb20vcmlhaS9tYXJrZXRwbGFjZSIsIioiLCJodHRwczovL3Rlc3RydW5hZ2VudC5yZWludmVudGlvbi1tYXJrZXRwbGFjZS5ndnNtYi5jb20iLCJodHRwOi8vbG9jYWxob3N0OjMwMDAiLCJodHRwczovL2Rldm9wczExLnJpYWktbGUuYWNjZW50dXJlLmNvbS9yaWFpL21hcmtldHBsYWNlIiwiaHR0cHM6Ly9zYXBpbmRpYS5yZWludmVudGlvbi1tYXJrZXRwbGFjZS5ndnNtYi5jb20vcmlhaS9tYXJrZXRwbGFjZSIsImh0dHBzOi8vYWRvYmUucmVpbnZlbnRpb24tbWFya2V0cGxhY2UuZ3ZzbWIuY29tL3JpYWkvbWFya2V0cGxhY2UiLCJodHRwczovL2FkZ3AucmVpbnZlbnRpb24tbWFya2V0cGxhY2UuZ3ZzbWIuY29tIiwiaHR0cHM6Ly9vcmFjbGUucmVpbnZlbnRpb24tbWFya2V0cGxhY2UuZ3ZzbWIuY29tL3JpYWkvbWFya2V0cGxhY2UiLCJodHRwczovL3Rlc3RzaGFyZWQyLnJlaW52ZW50aW9uLW1hcmtldHBsYWNlLmd2c21iLmNvbS9yaWFpL21hcmtldHBsYWNlIiwiaHR0cHM6Ly9hbXBsaWZvbi5yZWludmVudGlvbi1tYXJrZXRwbGFjZS5ndnNtYi5jb20iLCJodHRwczovL2FtcGxpZm9uLnJlaW52ZW50aW9uLW1hcmtldHBsYWNlLmd2c21iLmNvbS9yaWFpL21hcmtldHBsYWNlIiwiaHR0cHM6Ly9jc2xtYXkxNC5yZWludmVudGlvbi1tYXJrZXRwbGFjZS5ndnNtYi5jb20iLCJodHRwczovL3J1bmFnZW50LnJlaW52ZW50aW9uLW1hcmtldHBsYWNlLmd2c21iLmNvbSIsImh0dHBzOi8vYWVyb3B1ZXJ0b3NhcmdlbnRpbmEucmVpbnZlbnRpb24tbWFya2V0cGxhY2UuZ3ZzbWIuY29tIiwiaHR0cHM6Ly9yZWludmVudGlvbi1tYXJrZXRwbGFjZS5ndnNtYi5jb20vcmlhaS9zdXBlcmFkbWluIiwiaHR0cHM6Ly9zYXBkZW1vdGVuYW50LnJlaW52ZW50aW9uLW1hcmtldHBsYWNlLmd2c21iLmNvbSIsImh0dHBzOi8vcmVpbnZlbnRpb24tbWFya2V0cGxhY2UuZ3ZzbWIuY29tIl0sInJlc291cmNlX2FjY2VzcyI6eyJtYXJrZXRwbGFjZS1iYWNrZW5kLWNvcmUiOnsicm9sZXMiOlsiY29udHJpYnV0b3IiLCJhZG1pbiIsInJldmlld2VyIl19fSwic2NvcGUiOiJvcGVuaWQgZW1haWwgcHJvZmlsZSIsImVtYWlsX3ZlcmlmaWVkIjpmYWxzZSwibmFtZSI6IktpcnV0aGlnYSBLdW1hcmFuIiwicHJlZmVycmVkX3VzZXJuYW1lIjoia2lydXRoaWdhLmt1bWFyYW5AYWNjZW50dXJlLmNvbSIsImdpdmVuX25hbWUiOiJLaXJ1dGhpZ2EiLCJmYW1pbHlfbmFtZSI6Ikt1bWFyYW4iLCJlbWFpbCI6ImtpcnV0aGlnYS5rdW1hcmFuQGFjY2VudHVyZS5jb20ifQ.RpYsaPeMrwCzK1Rk5-T86zVNPl-5OU1kUH9KQBeTwsfB0Zae-l5egr4ETtDAMpWWijlOr2_NAApqubMBGYOFMLmCC6-8YiV02eGIru2KsbpH9QDXdiIW37Du7e2iuZRhpUllHLpDbwtBtaFqu4LAF02x1VV6d2isn63WMbKC3AlLv_KNFqmz6MHQnKRt-KFp3T7myLpEvhwTLM-kvv2UJpcxCMEfjY0GGQKkrRMXq_Ip2c-X8WsXJmMNUZUgXlnxKJtI9RgdiqYr_HrOK5kI8FWDd7HFlPN4mfybYHIW45vNjHOfYKlmL4TaE-FEHZJ9gOghXSM809_JTJu65YFkQg",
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
