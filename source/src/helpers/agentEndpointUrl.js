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
    if (obj.hasUI?.enabled === true && hasUiEp) return hasUiEp;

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
