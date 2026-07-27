/**
 * AgentAuthPopupCallback.jsx
 *
 * Lightweight handler rendered ONLY on the Agent OAuth popup callback path:
 *   /riai/marketplace-ui/agent-auth/popup-callback?code=...
 *
 * bootstrap detects this path via isAgentAuthPopupWindow() and renders THIS component instead of
 * the full Marketplace app (so Marketplace Keycloak never processes the Agent OAuth code).
 *
 * Responsibilities (nothing else):
 *   1. Read `code` / `error` from window.location.search.
 *   2. Notify the ORIGINAL Marketplace tab of the result through every same-origin channel
 *      (window.opener postMessage, BroadcastChannel, and a localStorage `storage` signal), so it
 *      works even when COOP severed window.opener.
 *   3. Close this popup so the original page continues. If the browser blocks closing it, fall
 *      back to navigating this window to the Deployed Agent Basic Info route (state is restored
 *      from sessionStorage there).
 *
 * It intentionally does NOT touch the Marketplace Keycloak session, does NOT store any token,
 * and does NOT exchange the code (the parent does that via USER_TOKEN_GENERATION on "Next").
 */

import React, { useEffect } from "react";
import {
  AGENT_AUTH_CHANNEL_NAME,
  AGENT_AUTH_MESSAGE_TYPE,
  AGENT_AUTH_STORAGE_KEY,
  buildDeployedAgentFallbackUrl,
} from "./oauthPopupUtils";
import {
  getDeployedAgentOAuthSession,
  saveDeployedAgentOAuthCallbackResult,
} from "./DeployedAgentSessionStorageHelper";

export default function AgentAuthPopupCallback() {
  useEffect(() => {
    let code = "";
    let error = "";
    let errorDescription = "";
    try {
      const params = new URLSearchParams(window.location.search);
      code = params.get("code") || "";
      error = params.get("error") || "";
      errorDescription = params.get("error_description") || "";
    } catch {
      // Ignore parse issues; treated as "no code" below. Never log the raw values.
    }

    const payload = { type: AGENT_AUTH_MESSAGE_TYPE, code, error, errorDescription };

    // Deliver the result to the ORIGINAL Deployed Agent tab through every available same-origin
    // channel, so the flow returns to the page where "Authenticate" was clicked - whether or not
    // window.opener survived the OAuth redirect. No token is ever sent or stored here.
    // 1) postMessage to the opener (when it is still available).
    try {
      if (window.opener && !window.opener.closed) {
        window.opener.postMessage(payload, window.location.origin);
      }
    } catch {
      // ignore
    }
    // 2) BroadcastChannel (cross-tab; works without an opener).
    try {
      const bc = new BroadcastChannel(AGENT_AUTH_CHANNEL_NAME);
      bc.postMessage(payload);
      bc.close();
    } catch {
      // ignore
    }
    // 3) localStorage signal (fires a `storage` event in the opener tab). The timestamp ensures
    // repeated attempts always change the value so the event fires every time.
    try {
      window.localStorage.setItem(AGENT_AUTH_STORAGE_KEY, JSON.stringify({ ...payload, ts: Date.now() }));
    } catch {
      // ignore
    }
    // 4) sessionStorage (resilience if this window itself is later reloaded into the app).
    try {
      saveDeployedAgentOAuthCallbackResult({ code, error, errorDescription });
    } catch {
      // ignore
    }

    // Try to close this tab so focus returns to the original Marketplace tab (which was notified
    // through the channels above). window.close() only works for script-opened windows.
    try {
      window.close();
    } catch {
      // ignore
    }

    // Fallback: if this tab could NOT be closed (e.g. the browser opened the login in a normal
    // new tab and blocks closing it, or COOP severed the opener), continue the flow in THIS tab
    // by returning to the saved Deployed Agent Basic Info route. The restore effect there reloads
    // the saved contribution state from sessionStorage and shows the "Next" button. This runs
    // only if window.close() did not already unload this page.
    const redirectTimer = setTimeout(() => {
      try {
        const session = getDeployedAgentOAuthSession();
        const hashRoute = session?.userTokenOAuth?.internalHashRoute || "";
        const fallbackUrl = buildDeployedAgentFallbackUrl(hashRoute);
        if (fallbackUrl) window.location.replace(fallbackUrl);
      } catch {
        // ignore
      }
    }, 400);
    return () => clearTimeout(redirectTimer);
  }, []);

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        fontFamily: "system-ui, sans-serif",
        color: "#334155",
      }}
    >
      <p>Completing authentication, you can close this window…</p>
    </div>
  );
}
