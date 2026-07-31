# Code review & handoff notes

Read this before the team starts. Covers how to run, what's verified, known gaps,
and the path to wire the API.

## Run it (mock data, no backend)
```bash
cd new_tiered_MP/code
npm install
npm run dev        # opens http://localhost:5173 with a 3-screen switcher
npm run typecheck  # tsc --noEmit
npm run build      # production build
```
Node 18+ required. (Deps are declared in package.json, not vendored — run `npm install`.)

## What's in the repo — two sets, one purpose each
| Folder | Role | Use it for |
|---|---|---|
| `react-standalone/` | **Complete UI**, mock data inline, self-contained | The source of truth for markup + interactions. Runs instantly. |
| `src/` | **Data layer + API-bound components** (typed `api.ts`, `hooks.ts`, `types.ts`) | The contract to your backend. Copy `api.ts`/`hooks.ts`/`types.ts` into your app. |
| `app/` | Dev harness (Vite entry + screen switcher) | Local preview only. |

Recommended workflow: **build on `react-standalone/` components, replace their inline
mock arrays with calls from `src/api.ts` + `hooks.ts`.** Same class names and data
shapes across both sets, so it's a mechanical swap.

## Screens & the HTML they match
- `CatalogPage.tsx` → Catalog_Page_With_Tenants_Enabled.html (SAP nav L1–L6, source/type filters)
- `ManageAssets.tsx` → Manage_Assets.html (L1–L5 breadcrumbs, approve/toggle, bulk, version+delete sim, change feed)
- `TieredMarketplaceSettings.tsx` → Tiered_Marketplace_Settings.html V2 (master-detail, L1–L5 tree, 5-step wizard, inline Manage assets)

## Verified (static review)
- ✅ All components are React 18 function components; hooks used correctly.
- ✅ Settings → "Manage assets →" → **Back to tenant** now works (fixed: `onBack` prop).
- ✅ Wizard defaults match spec: **Trust tier = Review first**, **Sync = On request**, **Taxonomy = tenant-root**.
- ✅ Deep hierarchy: catalog L1–L6; settings/onboarding/manage L1–L5.
- ✅ Bulk-action typing hardened (no nested-ternary literal-widening).
- ✅ Styles are scoped (`.cat` / `.mgr` / `.tms`) — no global leakage; light default + dark via `prefers-color-scheme`.
- ✅ `strict`, `noUnusedLocals`, `noUnusedParameters` on in tsconfig.

## Known gaps / decisions (do these when wiring)
1. **`src/` Add-tenant wizard is a stub** — the full wizard lives only in
   `react-standalone/TieredMarketplaceSettings.tsx`. When you merge, lift that
   `Wizard` component into the API-bound settings and back it with
   `TenantApi.onboard/authenticate/discover/patch`.
2. **OAuth popup** — `TenantApi.authenticate()` returns an `authorizeUrl`; you must
   open it (popup/redirect) and handle the callback. Wizard step 2 currently fakes success.
3. **Change feed is polled** (`usePolling`, 15s). For real-time, replace with an
   SSE/WebSocket subscription to the `catalog.published` stream.
4. **Long-running invocations** — `InvokeApi.run` may return `{ jobId }`; poll
   `InvokeApi.status(jobId)`. The Run buttons currently fire-and-forget.
5. **Category filter dropdown** in standalone Manage assets is presentational —
   wire it to the `category` query param (the API-bound `ManageAssets` already does).
6. **Do not mix the two sets in one tree** — standalone injects scoped `<style>`;
   `src/` uses external `.css` with unscoped class names. Pick one per screen.

## Wiring checklist (per screen)
- [ ] Set `VITE_API_BASE` to your gateway.
- [ ] Implement the endpoints in `src/api.ts` (they map 1:1 to Implementation_Spec.html §2).
- [ ] Confirm field names in `src/types.ts` match your API (or map in `api.ts`).
- [ ] Replace mock arrays (`TENANTS`, `SEED`, `CARDS`, `CATTREE`, `ONBOARD_CATS`) with fetches.
- [ ] Swap polling change feed for SSE/WS when the backend supports it.
- [ ] Wire OAuth flow + invocation job polling.

## Tests (not included)
No unit tests are bundled. Suggested first targets: `hooks.ts` (useAsync states),
the lifecycle status→pill mapping, and the wizard step gating (auth-required-before-continue).
