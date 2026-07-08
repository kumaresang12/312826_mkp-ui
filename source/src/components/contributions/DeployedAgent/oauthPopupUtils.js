/**
 * oauthPopupUtils.js
 *
 * Helpers for the Deployed Agent (external Agent Keycloak) OAuth -> User Token popup flow.
 *
 * How the popup OAuth flow works:
 *   1. The Deployed Agent "Basic Info" page (parent window) calls LOGIN_URL_GENERATION to get
 *      the Agent Keycloak login URL, then opens it in a centered popup (openCenteredPopup).
 *   2. The user logs in to the EXTERNAL Agent Keycloak inside the popup.
 *   3. Agent Keycloak redirects the popup to AGENT_AUTH_CALLBACK_PATH?code=... (a real path,
 *      not a hash route). The lightweight AgentAuthPopupCallback page renders there.
 *   4. AgentAuthPopupCallback reads the code/error and postMessage()s it back to window.opener
 *      (the parent), then closes the popup.
 *   5. The parent validates the message origin, receives the code, and calls
 *      USER_TOKEN_GENERATION to exchange the code for a token.
 *
 * Security / isolation notes:
 *   - This flow is completely separate from the Marketplace Keycloak (keycloak-js) session.
 *   - The Agent token is NEVER assigned to keycloak.token and NEVER stored in
 *     localStorage/sessionStorage. Only an in-UI "authenticated: true/false" status is kept.
 *   - The popup callback path is served by this SPA; bootstrap renders ONLY the callback
 *     component for that path so Marketplace Keycloak.init never processes the Agent code.
 */

import {
  DEPLOYED_AGENT_MCP_AUTH_TYPES,
  OAUTH_TOKEN_TYPES,
  resolveOAuthTokenType,
} from "./registerActivateDeployedAgentHelpers";

/**
 * Path (relative to origin) that the Agent Keycloak redirects the popup back to.
 * This is a real application path (NOT a HashRouter route) served by the SPA.
 */
export const AGENT_AUTH_CALLBACK_PATH = "/riai/marketplace-ui/agent-auth/popup-callback";

/** Window name used when opening the OAuth popup. */
export const AGENT_AUTH_POPUP_NAME = "agent-auth-popup";

/** postMessage `type` used to pass the popup result back to the parent window. */
export const AGENT_AUTH_MESSAGE_TYPE = "AGENT_AUTH_CALLBACK";

/** Max time (ms) to wait for the popup to complete before giving up. */
export const AGENT_AUTH_POPUP_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes

/** App mount base path (index.html is served here) used to build fallback redirects. */
export const AGENT_AUTH_APP_BASE_PATH = "/riai/marketplace-ui/";

/**
 * Default Deployed Agent hash route to fall back to when the popup callback has no opener and
 * must continue the flow in its own tab.
 */
export const DEFAULT_DEPLOYED_AGENT_HASH_ROUTE =
  "#/ppl-reinv-engineering/register/asset/agent/catalog/deployed";

/**
 * BroadcastChannel name used to deliver the popup result back to the ORIGINAL tab even when
 * window.opener was lost (e.g. the login opened in a new tab or COOP severed the opener).
 */
export const AGENT_AUTH_CHANNEL_NAME = "agent-auth-channel";

/**
 * localStorage key used as a cross-tab fallback signal: writing it fires a `storage` event in the
 * original tab. Holds only { code/error, ts } - never a token.
 */
export const AGENT_AUTH_STORAGE_KEY = "agentAuthCallbackSignal";

/**
 * Build the OAuth redirect URI.
 *
 * We use the CURRENT Marketplace page URL (origin + pathname, without the "#" hash route) as the
 * redirect_uri - NOT a dedicated callback route. After login the popup is redirected back to this
 * same app URL with `?code=...`; the popup identifies itself via window.name (see
 * isAgentAuthPopupWindow) and closes after handing the code back to the opener.
 * The SAME value is sent to LOGIN_URL_GENERATION and USER_TOKEN_GENERATION.
 */
export function buildAgentAuthRedirectUri() {
  try {
    return `${window.location.origin}${window.location.pathname}`;
  } catch {
    return "";
  }
}

/**
 * True when THIS window is the Agent OAuth popup that has returned from login (identified by its
 * window.name, which the browser preserves/restores across the OAuth round-trip) and carries a
 * `code`/`error` in the query. Used by bootstrap and the Marketplace AuthProvider to short-circuit
 * so the full Marketplace app never boots (and never processes the Agent OAuth code) in the popup.
 */
export function isAgentAuthPopupWindow() {
  try {
    if (typeof window === "undefined") return false;
    if (window.name !== AGENT_AUTH_POPUP_NAME) return false;
    const params = new URLSearchParams(window.location.search || "");
    return params.has("code") || params.has("error");
  } catch {
    return false;
  }
}

/**
 * Open a centered popup window. Returns the popup handle, or null when blocked/unavailable.
 */
export function openCenteredPopup(url, name = AGENT_AUTH_POPUP_NAME, width = 520, height = 640) {
  try {
    if (typeof window === "undefined" || typeof window.open !== "function") return null;
    const dualScreenLeft = window.screenLeft ?? window.screenX ?? 0;
    const dualScreenTop = window.screenTop ?? window.screenY ?? 0;
    const outerWidth = window.outerWidth || window.innerWidth || width;
    const outerHeight = window.outerHeight || window.innerHeight || height;
    const left = Math.max(0, dualScreenLeft + (outerWidth - width) / 2);
    const top = Math.max(0, dualScreenTop + (outerHeight - height) / 2);
    const features = `scrollbars=yes,resizable=yes,width=${width},height=${height},top=${top},left=${left}`;
    const popup = window.open(url, name, features);
    if (popup && typeof popup.focus === "function") {
      popup.focus();
    }
    return popup || null;
  } catch {
    return null;
  }
}

/**
 * Validate that a postMessage event origin is trusted.
 * The popup callback is served by THIS SPA, so its origin must match this window's origin.
 */
export function isTrustedAgentAuthOrigin(origin) {
  try {
    return String(origin ?? "") === String(window?.location?.origin ?? "");
  } catch {
    return false;
  }
}

/**
 * Build the full URL the popup should navigate to when it CANNOT close itself (so it does not get
 * stuck on the bare redirect URL). Points at the current app URL (origin + pathname) + the saved
 * (or default) Deployed Agent hash route. The authorization code travels via sessionStorage, not
 * the URL.
 */
export function buildDeployedAgentFallbackUrl(hashRoute) {
  try {
    const route = String(hashRoute || "").trim() || DEFAULT_DEPLOYED_AGENT_HASH_ROUTE;
    const normalizedRoute = route.startsWith("#") ? route : `#${route.replace(/^#*/, "")}`;
    return `${window.location.origin}${window.location.pathname}${normalizedRoute}`;
  } catch {
    return "";
  }
}

/** True when the value is a parseable http(s) URL. */
export function isValidHttpUrl(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/** True when Authentication Type = OAuth and OAuth Token Type = User Token. */
export function isDeployedAgentOAuthUserTokenSelected(basicInfo) {
  if (!basicInfo || typeof basicInfo !== "object") return false;
  const authType = String(basicInfo.mcpAuthenticationType ?? "").trim();
  if (authType !== DEPLOYED_AGENT_MCP_AUTH_TYPES.OAUTH) return false;
  return resolveOAuthTokenType(basicInfo.oauthTokenType) === OAUTH_TOKEN_TYPES.USER;
}

/**
 * Validate ONLY the visible User Token OAuth fields before starting authentication:
 *   Client ID, Client Scope, Authorize URL, Client Secret, Token URL.
 * @returns {{ ok: boolean, reason?: string }}
 */
export function validateUserTokenOAuthFields(basicInfo) {
  const clientId = String(basicInfo?.mcpOAuthClientId ?? "").trim();
  const clientScope = String(basicInfo?.mcpOAuthClientScope ?? "").trim();
  const authorizeUrl = String(basicInfo?.mcpOAuthAuthorizeUrl ?? "").trim();
  const clientSecret = String(basicInfo?.mcpOAuthClientSecret ?? "").trim();
  const tokenUrl = String(basicInfo?.mcpOAuthTokenUrl ?? "").trim();
  if (!clientId) return { ok: false, reason: "clientId_missing" };
  if (!clientScope) return { ok: false, reason: "clientScope_missing" };
  if (!authorizeUrl) return { ok: false, reason: "authorizeUrl_missing" };
  if (!isValidHttpUrl(authorizeUrl)) return { ok: false, reason: "authorizeUrl_invalid" };
  if (!clientSecret) return { ok: false, reason: "clientSecret_missing" };
  if (!tokenUrl) return { ok: false, reason: "tokenUrl_missing" };
  if (!isValidHttpUrl(tokenUrl)) return { ok: false, reason: "tokenUrl_invalid" };
  return { ok: true };
}

/**
 * Validate the USER_TOKEN_GENERATION (tokenCallback) variables built after a code is received.
 * @returns {{ ok: boolean, reason?: string }}
 */
export function validateUserTokenCallbackFields(vars) {
  if (!vars || typeof vars !== "object") return { ok: false, reason: "code_missing" };
  if (!String(vars.code ?? "").trim()) return { ok: false, reason: "code_missing" };
  if (!String(vars.tokenUrl ?? "").trim()) return { ok: false, reason: "tokenUrl_missing" };
  if (!isValidHttpUrl(vars.tokenUrl)) return { ok: false, reason: "tokenUrl_invalid" };
  if (!String(vars.clientId ?? "").trim()) return { ok: false, reason: "clientId_missing" };
  if (!String(vars.clientSecret ?? "").trim()) return { ok: false, reason: "clientSecret_missing" };
  if (!String(vars.redirectUri ?? "").trim()) return { ok: false, reason: "redirectUri_missing" };
  return { ok: true };
}
