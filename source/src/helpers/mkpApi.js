/**
 * mkp-api base URL helpers for Canvas cookie-session auth.
 *
 * Browser never holds JWTs. Calls use credentials: 'include' so the shared
 * canvas_bff_session cookie is sent; mkp-api resolves it via Redis.
 */

export function getMkpApiBaseUrl() {
  return String(process.env.API_URL || "")
    .trim()
    .replace(/\/+$/, "");
}

export function mkpApiUrl(path = "") {
  const base = getMkpApiBaseUrl();
  if (!base) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalized}`;
}

/**
 * fetch against mkp-api with session cookie. Strips any Authorization header
 * so callers cannot accidentally send a browser Bearer token.
 */
export async function mkpApiFetch(pathOrUrl, options = {}) {
  const url = /^https?:\/\//i.test(pathOrUrl)
    ? pathOrUrl
    : mkpApiUrl(pathOrUrl);

  const headers = { ...(options.headers || {}) };
  delete headers.authorization;
  delete headers.Authorization;

  return fetch(url, {
    ...options,
    credentials: "include",
    headers,
  });
}
