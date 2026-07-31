/**
 * mkp-api helpers — same auth pattern as Control Plane `auth-fetch.ts`:
 *  - credentials: 'include' (Canvas BFF HttpOnly cookie)
 *  - strip Authorization (browser must not send Bearer; mkp-api resolves
 *    canvas_bff_session → Redis → access_token server-side)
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
 * fetch against mkp-api with session cookie (CP authFetch equivalent).
 */
export async function mkpApiFetch(pathOrUrl, options = {}) {
  const url = /^https?:\/\//i.test(pathOrUrl)
    ? pathOrUrl
    : mkpApiUrl(pathOrUrl);

  const headers = new Headers(options.headers || {});
  headers.delete("authorization");
  headers.delete("Authorization");

  return fetch(url, {
    ...options,
    credentials: "include",
    headers,
  });
}
