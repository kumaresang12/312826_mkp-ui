// ─────────────────────────────────────────────────────────────
// API CLIENT — the single place you bind the UI to your backend.
// Point BASE_URL at your gateway; implement the endpoints listed in
// Implementation_Spec.html. Every function returns data.
//
// Swap `http()` for your fetch wrapper / auth-token injection as needed.
// ─────────────────────────────────────────────────────────────

const BASE_URL = import.meta.env?.VITE_API_BASE ?? '/api';

async function http(path, init) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} — ${path}`);
  return res.status === 204 ? undefined : res.json();
}

// ── Tenants ──────────────────────────────────────────────────
export const TenantApi = {
  list: () => http('/tenants'),
  get: (id) => http(`/tenants/${id}`),
  health: (id) => http(`/tenants/${id}/health`),

  // Onboarding — POST /tenants
  onboard: (body) => http('/tenants', { method: 'POST', body: JSON.stringify(body) }),

  // Kick off OAuth against the tenant's Keycloak; returns an auth URL to open.
  authenticate: (id) => http(`/tenants/${id}/authenticate`, { method: 'POST' }),

  // Preview what the tenant exposes (used by wizard Discover step).
  discover: (id) => http(`/tenants/${id}/discover`),

  // Enable/disable, trust tier, sync schedule, asset-type filters, selected sections.
  patch: (id, body) => http(`/tenants/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),

  sync: (id) => http(`/tenants/${id}/sync`, { method: 'POST' }),
  disconnect: (id) => http(`/tenants/${id}`, { method: 'DELETE' }),
};

// ── Assets / catalog ─────────────────────────────────────────
export const AssetApi = {
  list: (query = {}) => {
    const p = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => v != null && p.set(k, String(v)));
    return http(`/assets?${p.toString()}`);
  },

  // Semantic search → Milvus (marketplace intent/keyword search).
  search: (body) => http('/search', { method: 'POST', body: JSON.stringify(body) }),

  // Enable/disable, approve/reject, re-map category.
  patch: (urn, body) => http(`/assets/${encodeURIComponent(urn)}`, {
    method: 'PATCH', body: JSON.stringify(body),
  }),

  // Bulk approve / enable / disable / re-map.
  bulk: (body) => http('/assets/bulk', { method: 'POST', body: JSON.stringify(body) }),
};

// ── Catalog page (end-user) ──────────────────────────────────
export const CatalogApi = {
  // Featured / trending cards for the landing grid, optionally scoped by source.
  featured: (source) =>
    http(`/catalog/featured${source ? `?source=${source}` : ''}`),
  // Left-nav category tree per tenant/org.
  navTree: () => http('/catalog/nav'),
};

// ── Taxonomy ─────────────────────────────────────────────────
export const TaxonomyApi = {
  tree: (tenantId) => http(`/tenants/${tenantId}/taxonomy`),
  suggestions: (tenantId) => http(`/tenants/${tenantId}/taxonomy/suggestions`),
  applyMapping: (tenantId, body) =>
    http(`/tenants/${tenantId}/taxonomy/mappings`, {
      method: 'POST', body: JSON.stringify(body),
    }),
};

// ── Invocation ───────────────────────────────────────────────
export const InvokeApi = {
  run: (urn, inputs) =>
    http(`/invoke/${encodeURIComponent(urn)}`, {
      method: 'POST', body: JSON.stringify({ inputs }),
    }),
  status: (jobId) => http(`/invocations/${jobId}`),
};

// ── Change feed ──────────────────────────────────────────────
export const ChangeApi = {
  // Poll or (better) subscribe via SSE/WebSocket. Poll shown here for simplicity.
  list: (tenant) =>
    http(`/changes${tenant ? `?tenant=${tenant}` : ''}`),
};
