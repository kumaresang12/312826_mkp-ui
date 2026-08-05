/**
 * mkp-api helpers — same auth pattern:
 *  - credentials: 'include'
 *  - strip Authorization 
 */

export function getMkpApiBaseUrl() {
  const raw = String(process.env.API_URL || "")
    .trim()
    .replace(/\/+$/, "");
  // Unreplaced replaceenv.sh token — treat as missing (never use as relative URL).
  if (!raw || /^###[A-Z0-9_]+###$/i.test(raw)) return "";
  return raw;
}

export function mkpApiUrl(path = "") {
  const base = getMkpApiBaseUrl();
  const normalized = !path
    ? ""
    : path.startsWith("/")
      ? path
      : `/${path}`;
  if (!base) {
    console.error(
      "[mkpApi] API_URL is missing or still a ###PLACEHOLDER###. " +
        "Set source/.env for local preview, or run replaceenv.sh in the cluster.",
    );
    return `http://127.0.0.1:0${normalized || "/"}`;
  }
  return `${base}${normalized}`;
}

/**
 * fetch against mkp-api with session cookie.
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
