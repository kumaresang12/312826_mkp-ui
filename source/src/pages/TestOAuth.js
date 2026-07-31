import React, { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";

// QA-only page for exercising the MCP OAuth connect + status polling flow.
// Not linked from any nav — reachable directly at /testoauth.

const API_BASE = `${process.env.API_URL}`;
const POLL_INTERVAL_MS = 1500;
const POLL_TIMEOUT_MS = 60000;
const POPUP_CLOSED_GRACE_MS = 5000;

export default function TestOAuth() {
  // enterpriseId is the encrypted user_id already computed/dispatched by App.js
  const userId = useSelector((state) => state.UserReducer?.enterpriseId ?? "");

  const [serverUrl, setServerUrl] = useState("");
  const [scopes, setScopes] = useState("");
  const [status, setStatus] = useState("idle"); // idle | connecting | connected | error | timeout
  const [errorMessage, setErrorMessage] = useState("");
  const [connectResponse, setConnectResponse] = useState(null);
  const [statusResponse, setStatusResponse] = useState(null);
  const [checkingStatus, setCheckingStatus] = useState(false);

  const pollIntervalRef = useRef(null);
  const pollTimeoutRef = useRef(null);
  const popupWatchRef = useRef(null);

  const clearAllTimers = () => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
    if (pollTimeoutRef.current) {
      clearTimeout(pollTimeoutRef.current);
      pollTimeoutRef.current = null;
    }
    if (popupWatchRef.current) {
      clearTimeout(popupWatchRef.current);
      popupWatchRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearAllTimers();
  }, []);

  const fetchStatus = async () => {
    const params = new URLSearchParams({ user_id: userId, server_url: serverUrl });
    const res = await fetch(`${API_BASE}/connection/status?${params.toString()}`);
    return res.json();
  };

  const startPolling = (popup) => {
    const startedAt = Date.now();
    let popupClosedAt = null;

    pollIntervalRef.current = setInterval(async () => {
      try {
        const body = await fetchStatus();
        setStatusResponse(body);

        if (body.status_code === 200 && body.data === "connected") {
          clearAllTimers();
          setStatus("connected");
          return;
        }
      } catch (err) {
        // transient network errors while polling are ignored — the 60s timeout is the failure signal
      }

      // popup.closed is readable cross-origin; give it a short grace window before giving up
      if (popup.closed && popupClosedAt === null) {
        popupClosedAt = Date.now();
      }
      if (popupClosedAt !== null && Date.now() - popupClosedAt > POPUP_CLOSED_GRACE_MS) {
        clearAllTimers();
        setStatus("timeout");
        return;
      }

      if (Date.now() - startedAt > POLL_TIMEOUT_MS) {
        clearAllTimers();
        setStatus("timeout");
      }
    }, POLL_INTERVAL_MS);

    pollTimeoutRef.current = setTimeout(() => {
      clearAllTimers();
      setStatus((prev) => (prev === "connected" ? prev : "timeout"));
    }, POLL_TIMEOUT_MS);
  };

  const handleConnect = async (e) => {
    e.preventDefault();
    if (!serverUrl || status === "connecting") return;

    // Must open synchronously, before any await, or popup blockers kick in.
    const popup = window.open("", "mcp_oauth", "width=520,height=680");
    if (!popup) {
      setStatus("error");
      setErrorMessage("Popup blocked. Please allow popups for this site and try again.");
      return;
    }

    setStatus("connecting");
    setErrorMessage("");
    setConnectResponse(null);

    try {
      const res = await fetch(`${API_BASE}/mcpconnect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          server_url: serverUrl,
          user_id: userId,
          ...(scopes.trim() ? { scopes: scopes.trim() } : {}),
        }),
      });
      const body = await res.json();
      setConnectResponse(body);

      if (body.status_code !== 200) {
        popup.close();
        setStatus("error");
        setErrorMessage(body.status_message || "Failed to initiate connection.");
        return;
      }

      popup.location.href = body.data;
      startPolling(popup);
    } catch (err) {
      popup.close();
      setStatus("error");
      setErrorMessage(err.message || "Network error while connecting.");
    }
  };

  const handleCheckStatus = async () => {
    if (!serverUrl || checkingStatus) return;
    setCheckingStatus(true);
    try {
      const body = await fetchStatus();
      setStatusResponse(body);
    } catch (err) {
      setStatusResponse({ status_code: 0, status_message: err.message || "Network error", data: "" });
    } finally {
      setCheckingStatus(false);
    }
  };

  const statusLabel = {
    idle: "Idle",
    connecting: "Connecting… (popup open, polling status)",
    connected: "Connected",
    error: `Error: ${errorMessage}`,
    timeout: "Timed out waiting for connection",
  }[status];

  return (
    <div style={{ maxWidth: 640, margin: "40px auto", padding: 16, fontFamily: "sans-serif" }}>
      <h1>MCP OAuth Test Page</h1>

      <form onSubmit={handleConnect} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <label>
          User ID (read-only)
          <input type="text" value={userId} readOnly style={{ width: "100%" }} />
        </label>

        <label>
          Server URL
          <input
            type="url"
            required
            value={serverUrl}
            onChange={(e) => setServerUrl(e.target.value)}
            placeholder="https://example.com/mcp"
            style={{ width: "100%" }}
          />
        </label>

        <label>
          Scopes (optional)
          <input
            type="text"
            value={scopes}
            onChange={(e) => setScopes(e.target.value)}
            placeholder="optional, space-separated"
            style={{ width: "100%" }}
          />
        </label>

        <div style={{ display: "flex", gap: 8 }}>
          <button type="submit" disabled={status === "connecting"}>
            Connect
          </button>
          <button type="button" onClick={handleCheckStatus} disabled={checkingStatus || !serverUrl}>
            Check status
          </button>
        </div>
      </form>

      <div style={{ marginTop: 16, padding: 12, border: "1px solid #ccc" }}>
        <strong>Status:</strong> {statusLabel}
      </div>

      <div style={{ marginTop: 16 }}>
        <h3>Debug — last /mcpconnect response</h3>
        <pre style={{ background: "#f5f5f5", padding: 8, overflowX: "auto" }}>
          {JSON.stringify(connectResponse, null, 2)}
        </pre>

        <h3>Debug — last /connection/status response</h3>
        <pre style={{ background: "#f5f5f5", padding: 8, overflowX: "auto" }}>
          {JSON.stringify(statusResponse, null, 2)}
        </pre>
      </div>
    </div>
  );
}
