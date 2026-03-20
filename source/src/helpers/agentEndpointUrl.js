import { getDeployedManifestEndpoints, isDeployedAgentContributionType } from "./deployedManifestMap";

const hasUiEnabled = (v) => v === true || String(v ?? "").trim().toLowerCase() === "true";

/** agent_endpoint / agentEndpoint from API, else manifest (root, deployment, static_manifest): hasUI or service + invocation. */
export function resolveAgentEndpointUrl(agent, manifest) {
  const fromAgent = String(
    agent?.agentEndpoint
      ?? agent?.agent_endpoint
      ?? agent?.agentUrl
      ?? agent?.agent_url
      ?? agent?.endpoint
      ?? "",
  ).trim();
  if (fromAgent) return fromAgent;

  const m = manifest && typeof manifest === "object" ? manifest : {};
  const candidates = [
    m,
    typeof m.deployment === "object" ? m.deployment : null,
    ...(Array.isArray(m.static_manifest)
      ? m.static_manifest.filter((x) => x && typeof x === "object")
      : []),
  ].filter(Boolean);

  for (const obj of candidates) {
    const hasUiEp = String(obj.hasUI?.endpoint ?? "").trim();
    if (hasUiEnabled(obj.hasUI?.enabled) && hasUiEp) return hasUiEp;
  }

  const smart = getDeployedManifestEndpoints(m);
  const smartBase = String(smart.baseUrl || "").trim().replace(/\/+$/, "");
  const smartRoute = String(smart.route || "").trim();
  if (smartBase && smartRoute) {
    const path = smartRoute.startsWith("/") ? smartRoute : `/${smartRoute}`;
    try {
      return new URL(path, `${smartBase}/`).href;
    } catch {
      return `${smartBase}${path}`;
    }
  }
  if (smartBase) return smartBase;

  for (const obj of candidates) {
    const se = obj.serviceEndpoint || obj.service_endpoint;
    const ie = obj.invocationEndpoint || obj.invocation_endpoint;
    const baseUrl =
      se && typeof se === "object"
        ? String(se.baseUrl ?? se.base_url ?? "").trim().replace(/\/+$/, "")
        : "";
    const route =
      ie && typeof ie === "object"
        ? String(ie.route ?? ie.path ?? "").trim()
        : "";
    if (baseUrl && route) {
      const path = route.startsWith("/") ? route : `/${route}`;
      try {
        return new URL(path, `${baseUrl}/`).href;
      } catch {
        return `${baseUrl}${path}`;
      }
    }
    if (baseUrl) return baseUrl;
  }
  return "";
}

/** Decode a single path segment; on invalid % sequences return the segment unchanged. */
function safeDecodePathSegment(segment) {
  if (!segment) return segment;
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/**
 * Re-encode pathname so spaces, "&", and other reserved chars in segments are valid for navigation.
 * Fixes e.g. .../v1/Workforce%20Planning%20&%20Scheduling%20Agent → .../%26 for the ampersand.
 */
function encodeHttpUrlPathname(u) {
  const nextPath = u.pathname
    .split("/")
    .map((seg) => {
      if (seg === "") return "";
      return encodeURIComponent(safeDecodePathSegment(seg));
    })
    .join("/");
  if (nextPath !== u.pathname) {
    u.pathname = nextPath;
  }
}

/**
 * When `new URL` throws (e.g. literal spaces in path), split origin from path and encode segments.
 */
function tryParseHttpUrlWithEncodedPath(urlStr) {
  const m = String(urlStr).match(/^(https?:\/\/[^/?#]+)(\/[\s\S]*)?$/i);
  if (!m) return null;
  const origin = m[1];
  let rest = m[2] || "/";

  let hash = "";
  const hashIdx = rest.indexOf("#");
  if (hashIdx >= 0) {
    hash = rest.slice(hashIdx);
    rest = rest.slice(0, hashIdx);
  }
  let query = "";
  const qIdx = rest.indexOf("?");
  if (qIdx >= 0) {
    query = rest.slice(qIdx);
    rest = rest.slice(0, qIdx);
  }

  const pathOnly = rest || "/";
  const encodedPath = pathOnly
    .split("/")
    .map((seg) => {
      if (seg === "") return "";
      return encodeURIComponent(safeDecodePathSegment(seg));
    })
    .join("/");

  try {
    return new URL(`${origin}${encodedPath}${query}${hash}`);
  } catch {
    return null;
  }
}

export function normalizeAgentEndpointForNavigation(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  const urlStr = /^\/\//.test(s) ? `https:${s}` : s;

  let u;
  try {
    u = new URL(urlStr);
  } catch {
    u = tryParseHttpUrlWithEncodedPath(urlStr);
    if (!u) return urlStr;
  }

  if (u.protocol !== "http:" && u.protocol !== "https:") {
    return urlStr;
  }

  encodeHttpUrlPathname(u);
  return u.href;
}

/** Returns an http(s) href suitable for navigation/probing, or "" if invalid. */
export function resolveNavigableAgentEndpointUrl(raw) {
  const n = normalizeAgentEndpointForNavigation(String(raw || "").trim());
  if (!n) return "";
  if (/^https?:\/\//i.test(n)) return n;
  try {
    const u = new URL(n);
    if (u.protocol === "http:" || u.protocol === "https:") return u.href;
  } catch {
    return "";
  }
  return "";
}

const PROBE_TIMEOUT_MS = 20000;

/**
 * Best-effort reachability check (CORS must allow the app origin to read the response).
 * Uses HEAD, then GET if HEAD is not allowed or fails.
 */
export async function probeAgentEndpointReachable(rawUrl) {
  const href = resolveNavigableAgentEndpointUrl(rawUrl);
  if (!href) return { ok: false, reason: "invalid" };

  const fetchProbe = async (method) => {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
    try {
      return await fetch(href, {
        method,
        mode: "cors",
        credentials: "omit",
        redirect: "follow",
        cache: "no-store",
        signal: controller.signal,
      });
    } finally {
      clearTimeout(tid);
    }
  };

  try {
    let res = await fetchProbe("HEAD");
    if (res.status === 405 || res.status === 501) {
      res = await fetchProbe("GET");
    }
    if (res.ok) return { ok: true, status: res.status };
    return { ok: false, status: res.status };
  } catch {
    try {
      const res = await fetchProbe("GET");
      if (res.ok) return { ok: true, status: res.status };
      return { ok: false, status: res.status };
    } catch {
      return { ok: false, reason: "network" };
    }
  }
}

/**
 * Deployed-type agents: open resolved endpoint in a new tab; otherwise invoke in-app run (e.g. chat).
 * @param {object} agent
 * @param {object|null|undefined} manifest optional manifest for endpoint resolution
 * @param {(a: object) => void} [setRunningAgent]
 */
export function handleAgentRunNavigation(agent, manifest, setRunningAgent) {
  if (isDeployedAgentContributionType(agent, manifest)) {
    const raw = resolveAgentEndpointUrl(agent, manifest);
    if (openAgentEndpointInNewTab(raw)) return;
  }
  setRunningAgent?.(agent);
}

/** Opens the agent endpoint in a new browser tab (new top-level browsing context). */
export function openAgentEndpointInNewTab(url) {
  const raw = normalizeAgentEndpointForNavigation(url);
  if (!raw) return false;
  if (/^https?:\/\//i.test(raw)) {
    window.open(raw, "_blank", "noopener,noreferrer");
    return true;
  }
  try {
    const u = new URL(raw);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    window.open(u.href, "_blank", "noopener,noreferrer");
    return true;
  } catch {
    return false;
  }
}
