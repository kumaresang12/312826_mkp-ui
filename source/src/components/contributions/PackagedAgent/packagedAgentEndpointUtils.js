/**
 * Packaged Agent: compose agent URL from webpack APP_URL + manifest invocation route.
 */

/** Reads `deployment.invocation_endpoint.route` (snake or camel). */
export function getPackagedManifestInvocationRoute(manifestData) {
  if (!manifestData || typeof manifestData !== "object") return "";
  const dep = manifestData.deployment && typeof manifestData.deployment === "object" ? manifestData.deployment : {};
  const ie = dep.invocation_endpoint || dep.invocationEndpoint;
  if (!ie || typeof ie !== "object") return "";
  return String(ie.route ?? ie.path ?? "").trim();
}

/**
 * Join APP_URL with route (e.g. https://host/ + apid/ → https://host/apid).
 */
export function joinAppUrlAndInvocationRoute(appUrlRaw, routeRaw) {
  const base = String(appUrlRaw ?? "").trim().replace(/\/+$/, "");
  let r = String(routeRaw ?? "").trim();
  if (!base) {
    if (!r) return "";
    return r.startsWith("/") ? r : `/${r.replace(/^\/+/, "")}`;
  }
  if (!r) return base;
  const path = r.startsWith("/") ? r : `/${r.replace(/^\/+/, "")}`;
  return `${base}${path}`;
}

/** Read-only prefix shown before the editable route (keeps trailing slash for clarity). */
export function formatAppUrlPrefixDisplay(appUrlRaw) {
  const s = String(appUrlRaw ?? "").trim();
  if (!s) return "";
  return s.replace(/\/+$/, "") + "/";
}
