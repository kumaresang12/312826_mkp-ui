/**
 * DeployedAgentSessionStorageHelper.js
 *
 * POC-only session storage helpers for the Deployed Agent OAuth -> User Token flow.
 *
 * Purpose:
 *   Before the future OAuth User Token login redirect, snapshot the current Deployed
 *   Agent contribution state into sessionStorage so it can be restored after the user
 *   returns from the (not-yet-implemented) OAuth login.
 *
 * Notes:
 *   - No API calls are made here.
 *   - File objects cannot be stored in sessionStorage, so uploaded files are stored as
 *     { name, type, content } and can be rebuilt with restoreFileFromSession().
 *   - Sensitive values (bearer token, API key, JWT, client secret, password) are never stored.
 *
 * TODO: Remove or replace this session storage POC logic when OAuth User Token API flow is finalized.
 */

import {
  DEPLOYED_AGENT_MCP_AUTH_TYPES,
  OAUTH_TOKEN_TYPES,
  resolveOAuthTokenType,
} from "./registerActivateDeployedAgentHelpers";

/** Single sessionStorage key holding the whole Deployed Agent OAuth snapshot. */
export const DEPLOYED_AGENT_OAUTH_SESSION_KEY = "deployedAgentOAuthSession";

/**
 * sessionStorage key holding ONLY the OAuth popup callback result (authorization code or error).
 * Used by the no-opener fallback: the callback page writes it, then redirects the tab back to the
 * Deployed Agent page where restore reads it. Never contains an access/refresh token.
 */
export const DEPLOYED_AGENT_OAUTH_CALLBACK_KEY = "deployedAgentOAuthCallbackResult";

/** basicInfo fields that must never be persisted to sessionStorage. */
const SENSITIVE_BASIC_INFO_KEYS = [
  "mcpBearerToken", // covers Bearer Token and API Key (shared field)
  "mcpJwtToken",
  "mcpOAuthClientSecret",
  "mcpPassword",
];

/** True when the browser sessionStorage is usable. */
export function isSessionStorageAvailable() {
  try {
    if (typeof window === "undefined" || !window.sessionStorage) return false;
    const probe = "__deployedAgentOAuthProbe__";
    window.sessionStorage.setItem(probe, "1");
    window.sessionStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

/** JSON.stringify that never throws; returns null on failure. */
function safeStringify(value) {
  try {
    return JSON.stringify(value);
  } catch {
    return null;
  }
}

/** JSON.parse that never throws; returns null on failure. */
function safeParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Returns a shallow copy of basicInfo with sensitive fields removed. */
function sanitizeBasicInfoForSession(basicInfo) {
  if (!basicInfo || typeof basicInfo !== "object") return {};
  const clone = { ...basicInfo };
  SENSITIVE_BASIC_INFO_KEYS.forEach((key) => {
    if (key in clone) delete clone[key];
  });
  return clone;
}

/**
 * Serialize an uploaded File into a sessionStorage-safe object.
 * Returns { name, type, content } or null on failure.
 * Async because reading file content is async.
 */
export async function serializeUploadedFileForSession(file) {
  try {
    if (!file || typeof file.text !== "function") return null;
    const content = await file.text();
    return {
      name: String(file.name ?? ""),
      type: String(file.type ?? "application/json"),
      content: String(content ?? ""),
    };
  } catch {
    return null;
  }
}

/**
 * Recreate a File object from a serialized { name, type, content } payload.
 * Returns null when data is missing or File is unavailable in the environment.
 */
export function restoreFileFromSession(fileData) {
  try {
    if (!fileData || typeof fileData !== "object") return null;
    if (typeof File === "undefined") return null;
    const { name, type, content } = fileData;
    if (typeof content !== "string") return null;
    return new File([content], String(name || "manifest.json"), {
      type: String(type || "application/json"),
    });
  } catch {
    return null;
  }
}

/** Save a prepared snapshot object to sessionStorage. Returns true on success. */
export function saveDeployedAgentOAuthSession(data) {
  if (!isSessionStorageAvailable()) return false;
  const serialized = safeStringify(data);
  if (serialized == null) return false;
  try {
    window.sessionStorage.setItem(DEPLOYED_AGENT_OAUTH_SESSION_KEY, serialized);
    return true;
  } catch {
    // e.g. QuotaExceededError for very large file content.
    return false;
  }
}

/** Read and parse the stored snapshot. Returns null when missing or malformed. */
export function getDeployedAgentOAuthSession() {
  if (!isSessionStorageAvailable()) return null;
  try {
    const raw = window.sessionStorage.getItem(DEPLOYED_AGENT_OAUTH_SESSION_KEY);
    if (!raw) return null;
    return safeParse(raw);
  } catch {
    return null;
  }
}

/** Remove the stored snapshot. */
export function clearDeployedAgentOAuthSession() {
  if (!isSessionStorageAvailable()) return;
  try {
    window.sessionStorage.removeItem(DEPLOYED_AGENT_OAUTH_SESSION_KEY);
  } catch {
    // ignore
  }
}

/** True when a restorable snapshot exists (flag set and parseable). */
export function hasDeployedAgentOAuthSession() {
  const session = getDeployedAgentOAuthSession();
  return Boolean(session && session.shouldRestoreDeployedAgentOAuthFlow === true);
}

/**
 * Save the OAuth popup callback result (authorization code / error) for the no-opener fallback.
 * Only { code, error, errorDescription } is stored - NEVER a token. Returns true on success.
 */
export function saveDeployedAgentOAuthCallbackResult(result) {
  if (!isSessionStorageAvailable()) return false;
  const payload = {
    code: String(result?.code ?? ""),
    error: String(result?.error ?? ""),
    errorDescription: String(result?.errorDescription ?? ""),
    savedAt: Date.now(),
  };
  const serialized = safeStringify(payload);
  if (serialized == null) return false;
  try {
    window.sessionStorage.setItem(DEPLOYED_AGENT_OAUTH_CALLBACK_KEY, serialized);
    return true;
  } catch {
    return false;
  }
}

/** Read the stored OAuth popup callback result. Returns null when missing or malformed. */
export function getDeployedAgentOAuthCallbackResult() {
  if (!isSessionStorageAvailable()) return null;
  try {
    const raw = window.sessionStorage.getItem(DEPLOYED_AGENT_OAUTH_CALLBACK_KEY);
    if (!raw) return null;
    return safeParse(raw);
  } catch {
    return null;
  }
}

/** Remove the stored OAuth popup callback result (so a code cannot be reused on refresh). */
export function clearDeployedAgentOAuthCallbackResult() {
  if (!isSessionStorageAvailable()) return;
  try {
    window.sessionStorage.removeItem(DEPLOYED_AGENT_OAUTH_CALLBACK_KEY);
  } catch {
    // ignore
  }
}

/** True when Authentication Type = OAuth and OAuth Token Type = User Token. */
export function isDeployedAgentOAuthUserTokenSelected(basicInfo) {
  if (!basicInfo || typeof basicInfo !== "object") return false;
  const authType = String(basicInfo.mcpAuthenticationType ?? "").trim();
  if (authType !== DEPLOYED_AGENT_MCP_AUTH_TYPES.OAUTH) return false;
  return resolveOAuthTokenType(basicInfo.oauthTokenType) === OAUTH_TOKEN_TYPES.USER;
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

/**
 * Validate the three visible User Token OAuth fields before the login redirect.
 * @returns {{ ok: boolean, reason?: string }}
 *
 * TODO: Remove or replace this session storage POC logic when OAuth User Token API flow is finalized.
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
 * Map the visible User Token OAuth fields to LOGIN_URL_GENERATION query variables.
 * @returns {{ authorizeUrl: string, clientId: string, scope: string }}
 *
 * TODO: Remove or replace this session storage POC logic when OAuth User Token API flow is finalized.
 */
export function extractUserTokenOAuthApiVariables(basicInfo) {
  return {
    authorizeUrl: String(basicInfo?.mcpOAuthAuthorizeUrl ?? "").trim(),
    clientId: String(basicInfo?.mcpOAuthClientId ?? "").trim(),
    // redirectUri is the current browser URL BEFORE the "#" (never hardcoded, no fragment).
    redirectUri: getOAuthRedirectParts().redirectUri,
    scope: String(basicInfo?.mcpOAuthClientScope ?? "").trim(),
  };
}

/** Current browser address-bar URL (full, including hash). Empty string when unavailable. */
export function getCurrentRedirectUri() {
  try {
    return String(window?.location?.href ?? "").trim();
  } catch {
    return "";
  }
}

/**
 * Split the current browser URL at "#":
 *   - redirectUri: everything BEFORE the "#" (no fragment; safe as an OAuth redirect_uri).
 *   - internalHashRoute: the "#..." hash route (so the SPA route can be restored after redirect).
 * Never throws.
 *
 * TODO: Replace/refine User Token POC logic once final OAuth flow is confirmed.
 */
export function getOAuthRedirectParts() {
  try {
    const currentUrl = String(window?.location?.href ?? "");
    const hashIndex = currentUrl.indexOf("#");
    const redirectUri = hashIndex === -1 ? currentUrl : currentUrl.slice(0, hashIndex);
    const hashPart = hashIndex === -1 ? "" : currentUrl.slice(hashIndex); // includes leading "#"
    return {
      redirectUri: redirectUri.trim(),
      internalHashRoute: hashPart || String(window?.location?.hash ?? ""),
    };
  } catch {
    return { redirectUri: getCurrentRedirectUri(), internalHashRoute: "" };
  }
}

// ---------------------------------------------------------------------------
// User Token post-authentication callback helpers (POC)
// TODO: Replace/refine User Token POC callback flow when final OAuth integration is confirmed.
// ---------------------------------------------------------------------------

/** OAuth params that must be stripped when reconstructing the login redirect URI. */
const OAUTH_REDIRECT_PARAM_KEYS = ["code", "state", "session_state"];

/** Read a query param from a raw "a=b&c=d" string (may include a leading "?"). */
function readParamFromQueryString(rawQuery, key) {
  try {
    const cleaned = String(rawQuery ?? "").replace(/^\?/, "");
    if (!cleaned) return "";
    const params = new URLSearchParams(cleaned);
    return String(params.get(key) ?? "").trim();
  } catch {
    return "";
  }
}

/**
 * Extract the OAuth authorization code from the current browser URL.
 * Supports both normal query params (?code=...) and hash-route query params (#/path?code=...).
 * Returns "" when missing. Never throws.
 */
export function extractAuthorizationCodeFromUrl() {
  try {
    const fromSearch = readParamFromQueryString(window?.location?.search, "code");
    if (fromSearch) return fromSearch;
    const hash = String(window?.location?.hash ?? "");
    const hashQueryIndex = hash.indexOf("?");
    if (hashQueryIndex === -1) return "";
    return readParamFromQueryString(hash.slice(hashQueryIndex + 1), "code");
  } catch {
    return "";
  }
}

/**
 * The OAuth redirect URI with the code params removed: the base URL (before "#") with
 * code/state/session_state stripped from its query string. This matches the redirect_uri
 * sent to LOGIN_URL_GENERATION, so it can be reused for the tokenCallback step.
 */
export function getRedirectUriWithoutCode() {
  try {
    const { redirectUri } = getOAuthRedirectParts();
    const url = new URL(redirectUri);
    OAUTH_REDIRECT_PARAM_KEYS.forEach((key) => url.searchParams.delete(key));
    return url.toString();
  } catch {
    return getCurrentRedirectUri();
  }
}

/**
 * Remove the OAuth code params from the address bar (best-effort) so the code is not reused,
 * while preserving the current SPA hash route.
 */
export function clearAuthorizationCodeFromUrl() {
  try {
    if (typeof window === "undefined" || !window.history?.replaceState) return;
    const { internalHashRoute } = getOAuthRedirectParts();
    const cleanedBase = getRedirectUriWithoutCode();
    window.history.replaceState(window.history.state, "", `${cleanedBase}${internalHashRoute || ""}`);
  } catch {
    // ignore
  }
}

/**
 * True when the User Token flow has returned from its OWN auth redirect and is awaiting
 * the tokenCallback step. This is driven by an explicit flag set during restore (NOT by the
 * mere presence of a `code` param, because the app's own SSO login also leaves `code` in the
 * URL). Without this, a fresh User Token entry would be misread as the callback step.
 */
export function isDeployedAgentUserTokenCallbackStep(basicInfo) {
  return isDeployedAgentOAuthUserTokenSelected(basicInfo) && basicInfo?.userTokenAwaitingCallback === true;
}

/**
 * Early bootstrap restore of the SPA hash route after the OAuth provider redirects back to the
 * base redirectUri (which has NO "#"). The app uses a HashRouter, so without re-adding the saved
 * hash route the router would land on "/" and the Deployed Agent page would never mount.
 *
 * Safe to call once before the React app renders. Runs ONLY when:
 *   - a restore flag is present in sessionStorage, AND
 *   - an authorization code is present in the URL, AND
 *   - a saved internalHashRoute exists, AND
 *   - the current hash does not already match it.
 * The "?code=..." query is preserved so the callback step can still read it. Never throws.
 *
 * TODO: Replace/refine User Token POC logic once final OAuth flow is confirmed.
 */
export function restoreDeployedAgentOAuthHashRoute() {
  try {
    if (typeof window === "undefined" || !window.history?.replaceState) return false;
    const session = getDeployedAgentOAuthSession();
    if (!session || session.shouldRestoreDeployedAgentOAuthFlow !== true) return false;
    if (!extractAuthorizationCodeFromUrl()) return false;
    const savedHashRoute = String(session.userTokenOAuth?.internalHashRoute ?? "").trim();
    if (!savedHashRoute) return false;
    const currentHash = String(window.location.hash ?? "");
    if (currentHash === savedHashRoute) return false;
    // Keep the current base + query (carries ?code=...) and re-attach the saved hash route.
    const base = `${window.location.origin}${window.location.pathname}${window.location.search}`;
    window.history.replaceState(window.history.state, "", `${base}${savedHashRoute}`);
    return true;
  } catch {
    return false;
  }
}

/**
 * Map restored User Token fields to USER_TOKEN_GENERATION (tokenCallback) query variables.
 * redirectUri prefers the value saved during login URL generation, then falls back to the
 * current URL without the code. Never hardcoded.
 *
 * TODO: Replace/refine User Token POC callback flow when final OAuth integration is confirmed.
 */
export function extractUserTokenCallbackApiVariables(basicInfo, code) {
  return {
    code: String(code ?? "").trim(),
    tokenUrl: String(basicInfo?.mcpOAuthTokenUrl ?? "").trim(),
    clientId: String(basicInfo?.mcpOAuthClientId ?? "").trim(),
    clientSecret: String(basicInfo?.mcpOAuthClientSecret ?? "").trim(),
    redirectUri:
      String(basicInfo?.userTokenLoginRedirectUri ?? "").trim() || getRedirectUriWithoutCode(),
  };
}

/**
 * Validate only the User Token callback fields (kept separate from Basic Info validation).
 * @returns {{ ok: boolean, reason?: string }}
 *
 * TODO: Replace/refine User Token POC callback flow when final OAuth integration is confirmed.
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

/** Pull the A2A config block from a manifest-like object, if present. */
function extractA2aConfigFromManifest(manifest) {
  const agentAsA2A = manifest?.deployment?.agentAsA2A;
  if (!agentAsA2A || typeof agentAsA2A !== "object") return null;
  return { deployment: { agentAsA2A } };
}

/**
 * Build the full Deployed Agent OAuth snapshot payload (without writing it).
 * Only the User Token-visible OAuth fields are kept; sensitive values are stripped.
 */
function buildDeployedAgentOAuthSessionPayload({
  basicInfo,
  manifestData,
  uploadedManifestData,
  manifestFileContent,
  manifestFile,
  additionalInfo,
  catalogPolicy,
  validationForm,
  returnToTab,
  postRestoreTab,
  redirectUri,
  internalHashRoute,
}) {
  const safeBasicInfo = sanitizeBasicInfoForSession(basicInfo);
  const a2aConfig =
    extractA2aConfigFromManifest(uploadedManifestData) || extractA2aConfigFromManifest(manifestData) || null;
  const mcpConfig =
    basicInfo?.mcpAgentJsonData && typeof basicInfo.mcpAgentJsonData === "object"
      ? basicInfo.mcpAgentJsonData
      : null;

  return {
    shouldRestoreDeployedAgentOAuthFlow: true,
    returnToTab: returnToTab || "basic",
    postRestoreTab: postRestoreTab || "additional-info",
    savedAt: Date.now(),
    communicationProtocol: basicInfo?.communicationProtocol ?? "",
    authenticationType: basicInfo?.mcpAuthenticationType ?? "",
    oauthTokenType: resolveOAuthTokenType(basicInfo?.oauthTokenType),
    // Only the fields visible for User Token. Client Secret / Token URL are POC-only and
    // kept here (outside the sanitized basicInfo blob); they are wiped when the session is
    // cleared after a successful restore. Never logged.
    userTokenOAuth: {
      clientId: basicInfo?.mcpOAuthClientId ?? "",
      clientScope: basicInfo?.mcpOAuthClientScope ?? "",
      authorizeUrl: basicInfo?.mcpOAuthAuthorizeUrl ?? "",
      clientSecret: basicInfo?.mcpOAuthClientSecret ?? "",
      tokenUrl: basicInfo?.mcpOAuthTokenUrl ?? "",
      tokenIntrospectionUrl: basicInfo?.mcpOAuthTokenIntrospectionUrl ?? "",
      issuerUrl: basicInfo?.mcpOAuthIssuerUrl ?? "",
      // redirectUri used during login URL generation; reused for the tokenCallback step.
      redirectUri: String(redirectUri ?? "").trim(),
      // SPA hash route (the part after "#") captured before redirect, so it can be restored
      // when the OAuth provider returns to the base redirectUri (no hash).
      internalHashRoute: String(internalHashRoute ?? "").trim(),
    },
    basicInfo: safeBasicInfo,
    manifestData: manifestData ?? null,
    uploadedManifestData: uploadedManifestData ?? null,
    manifestFileContent: typeof manifestFileContent === "string" ? manifestFileContent : "",
    manifestFile: manifestFile ?? null,
    a2aConfig,
    mcpConfig,
    additionalInfo: additionalInfo ?? null,
    catalogPolicy: catalogPolicy ?? null,
    validationForm: validationForm ?? null,
  };
}

/**
 * Collect the current Deployed Agent state, save it to sessionStorage, and set the
 * restore flag. Does NOT redirect and does NOT call any API.
 *
 * @returns {{ ok: boolean, reason?: string }}
 *
 * TODO: Remove or replace this session storage POC logic when OAuth User Token API flow is finalized.
 */
export function prepareUserTokenOAuthSession({
  basicInfo,
  manifestData,
  uploadedManifestData,
  manifestFileContent,
  manifestFile,
  additionalInfo,
  catalogPolicy,
  validationForm,
  returnToTab = "basic",
  postRestoreTab = "additional-info",
  redirectUri,
  internalHashRoute,
} = {}) {
  try {
    if (!isSessionStorageAvailable()) {
      return { ok: false, reason: "sessionStorage_unavailable" };
    }
    const payload = buildDeployedAgentOAuthSessionPayload({
      basicInfo,
      manifestData,
      uploadedManifestData,
      manifestFileContent,
      manifestFile,
      additionalInfo,
      catalogPolicy,
      validationForm,
      returnToTab,
      postRestoreTab,
      redirectUri,
      internalHashRoute,
    });
    const saved = saveDeployedAgentOAuthSession(payload);
    return saved ? { ok: true } : { ok: false, reason: "save_failed" };
  } catch {
    return { ok: false, reason: "unexpected_error" };
  }
}

/**
 * Restore a previously saved Deployed Agent OAuth (User Token) session into React state,
 * then navigate to the post-restore tab (Additional Info).
 *
 * Atomic: validates the stored data first, applies all setters, navigates, then clears
 * the stored session. On failure it performs no partial UI update, clears the invalid
 * session data, and surfaces a destructive toast in the existing style.
 *
 * No API calls are made. The Service Account Token flow is not affected.
 *
 * @returns {{ ok: boolean, reason?: string }}
 *
 * TODO: Remove or replace this session storage POC logic when OAuth User Token API flow is finalized.
 */
export function restoreDeployedAgentOAuthSession({
  setBasicInfo,
  setManifestData,
  setManifestFileName,
  setManifestFileContent,
  setAdditionalInfo,
  setCatalogPolicy,
  setValidationForm,
  setActiveFormTab,
  toast,
  tr,
} = {}) {
  const translate = typeof tr === "function" ? tr : (_key, opts) => opts?.defaultValue;

  const fail = (reason) => {
    // Remove invalid/corrupt data so we never loop on it.
    clearDeployedAgentOAuthSession();
    if (typeof toast === "function") {
      toast({
        title: translate("ppl.registerActivate.basic.errors.userTokenRestoreFailedTitle", {
          defaultValue: "Could not restore your progress",
        }),
        description: translate("ppl.registerActivate.basic.errors.userTokenRestoreFailed", {
          defaultValue: "Saved OAuth session data was missing or invalid. Please start again.",
        }),
        variant: "destructive",
      });
    }
    return { ok: false, reason };
  };

  try {
    const session = getDeployedAgentOAuthSession();
    // Missing data / parse failure already handled by getDeployedAgentOAuthSession (returns null).
    if (!session || typeof session !== "object") return { ok: false, reason: "no_session" };
    if (session.shouldRestoreDeployedAgentOAuthFlow !== true) return { ok: false, reason: "flag_not_set" };

    // ---- Validate stored data BEFORE touching any UI state (atomic restore) ----
    const storedBasicInfo =
      session.basicInfo && typeof session.basicInfo === "object" && !Array.isArray(session.basicInfo)
        ? session.basicInfo
        : null;
    // Restore flag exists but the core Basic Info is missing/empty/corrupt.
    if (!storedBasicInfo) return fail("empty_or_corrupt");

    const manifestData =
      session.uploadedManifestData && typeof session.uploadedManifestData === "object"
        ? session.uploadedManifestData
        : session.manifestData && typeof session.manifestData === "object"
          ? session.manifestData
          : null;
    const manifestFileContent =
      typeof session.manifestFileContent === "string" ? session.manifestFileContent : "";
    const manifestFileName =
      (session.manifestFile && typeof session.manifestFile === "object" && session.manifestFile.name) ||
      (manifestFileContent ? "restored-manifest.json" : "");
    const additionalInfo =
      session.additionalInfo && typeof session.additionalInfo === "object" ? session.additionalInfo : null;
    const catalogPolicy =
      session.catalogPolicy && typeof session.catalogPolicy === "object" ? session.catalogPolicy : null;
    const validationForm =
      session.validationForm && typeof session.validationForm === "object" ? session.validationForm : null;
    const postRestoreTab =
      typeof session.postRestoreTab === "string" && session.postRestoreTab ? session.postRestoreTab : "basic";

    // POC-only: Client Secret / Token URL are stored outside basicInfo (in userTokenOAuth).
    // Re-inject them so the User Token fields repopulate after the redirect.
    const userTokenOAuth =
      session.userTokenOAuth && typeof session.userTokenOAuth === "object" ? session.userTokenOAuth : null;
    // Read the popup callback result (code / error) written by the no-opener fallback path.
    const callbackResult = getDeployedAgentOAuthCallbackResult();
    const callbackCode = String(callbackResult?.code ?? "").trim();
    const callbackError = String(callbackResult?.error ?? "").trim();
    const restoredUserTokenFields = userTokenOAuth
      ? {
          mcpOAuthClientSecret: String(userTokenOAuth.clientSecret ?? ""),
          mcpOAuthTokenUrl: String(userTokenOAuth.tokenUrl ?? storedBasicInfo.mcpOAuthTokenUrl ?? ""),
          // redirectUri used during login URL generation, reused for the tokenCallback step.
          userTokenLoginRedirectUri: String(userTokenOAuth.redirectUri ?? ""),
          // Only enter the "Next -> tokenCallback" step when an authorization code was received.
          // (The app's own SSO `code` cannot trigger this because it is not stored here.)
          userTokenAwaitingCallback: Boolean(callbackCode),
          userTokenAuthCode: callbackCode,
        }
      : {};

    // ---- Apply (everything above already validated) ----
    if (typeof setBasicInfo === "function") {
      // Merge over current defaults so stripped/sensitive fields keep their empty values.
      // This restores authentication type (OAuth), OAuth Token Type (User Token),
      // Client ID, Client Scope, Authorize URL, Client Secret, Token URL, MCP config, etc.
      setBasicInfo((prev) => ({ ...prev, ...storedBasicInfo, ...restoredUserTokenFields }));
    }
    if (typeof setManifestData === "function") setManifestData(manifestData);
    if (typeof setManifestFileContent === "function") setManifestFileContent(manifestFileContent);
    if (typeof setManifestFileName === "function") setManifestFileName(manifestFileName);
    if (additionalInfo && typeof setAdditionalInfo === "function") setAdditionalInfo(additionalInfo);
    if (catalogPolicy && typeof setCatalogPolicy === "function") setCatalogPolicy(catalogPolicy);
    if (validationForm && typeof setValidationForm === "function") setValidationForm(validationForm);

    // Navigate to the Basic Info section after restoration completes.
    if (typeof setActiveFormTab === "function") setActiveFormTab(postRestoreTab);

    // Clear the one-time callback result so its code cannot be reused on refresh.
    clearDeployedAgentOAuthCallbackResult();
    // If the popup callback returned an error, surface it (user stays on Basic Info, button stays
    // "Authenticate"). Never log the raw error/code values.
    if (callbackError && typeof toast === "function") {
      toast({
        title: translate("ppl.registerActivate.basic.errors.userTokenRestoreFailedTitle", {
          defaultValue: "Could not complete authentication",
        }),
        description: translate("ppl.registerActivate.basic.errors.userTokenCallbackFailed", {
          defaultValue: "Could not complete authentication. Please try again.",
        }),
        variant: "destructive",
      });
    }
    // Success: clear the full backup so a refresh does not restore again.
    clearDeployedAgentOAuthSession();
    return { ok: true };
  } catch {
    return fail("unexpected_error");
  }
}
