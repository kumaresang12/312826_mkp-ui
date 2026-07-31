# Tiered Marketplace — Front-end code

React + TypeScript port of four screens, structured so you bind them to your DB/API
in **one place** (`src/api.ts`).

## Screens
| Component | Replaces mockup |
|---|---|
| `components/CatalogPage.tsx` | `Catalog_Page_With_Tenants_Enabled.html` |
| `components/ManageAssets.tsx` | `Manage_Assets.html` |
| `components/TieredMarketplaceSettings.tsx` | `Tiered_Marketplace_Settings.html` (V2) |
| `components/TieredMarketplaceSettingsV1.tsx` | `Tiered_Marketplace_Settings_V1.html` |

`ManageAssets` is reused inside Settings V2 (the "Manage assets →" drill-in).

## Architecture
```
src/
  types.ts        domain models (Tenant, Asset, CategoryNode, ChangeEvent …)
  api.ts          ← THE binding point. Point BASE_URL at your gateway.
  hooks.ts        useAsync / usePolling (swap for React Query/SWR if you like)
  theme.css       teal tokens + shared classes (light default, dark fallback)
  components/     one .tsx + .css per screen, plus Toggle.tsx
```

## How to bind to your backend
1. Set the API base: env `VITE_API_BASE` (defaults to `/api`).
2. Implement the endpoints in `api.ts` on your server — they map 1:1 to
   `Implementation_Spec.html` §2. Key ones:
   - `GET /tenants`, `PATCH /tenants/:id`, `POST /tenants/:id/sync`, `DELETE /tenants/:id`
   - `GET /assets?tenant=&type=&category=&status=`, `PATCH /assets/:urn`, `POST /assets/bulk`
   - `GET /tenants/:id/taxonomy`  (L1–Ln tree)
   - `POST /search`, `POST /invoke/:urn`
   - `GET /changes?tenant=`  (change feed; upgrade to SSE/WS when ready)
   - `GET /catalog/nav`, `GET /catalog/featured?source=`
3. Adjust field names in `types.ts` to match your API, or map them in `api.ts`.
4. `hooks.ts` handles loading/error/reload; every screen already shows loading states.

## Data flow (matches the spec)
- Change feed (`ChangeApi.list`) is polled every 15s via `usePolling`.
  For real-time, replace with an SSE/WebSocket subscription to `catalog.published`.
- Invocation (`InvokeApi.run`) returns `{ result }` or `{ jobId }`; poll
  `InvokeApi.status(jobId)` for long-running A2A runs.
- Milvus semantic search sits behind `POST /search`.

## Notes
- No UI framework dependency — plain React + CSS, so it drops into any stack.
- Icons use the Tabler webfont; include it once in your app shell:
  `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3/dist/tabler-icons.min.css">`
- Import `theme.css` once at the app root; each component imports its own `.css`.
- Styling is intentionally token-based (`var(--…)`) so it matches the HTML mockups
  and adapts to light/dark automatically.

## Minimal wiring example
```tsx
import './src/theme.css';
import { TieredMarketplaceSettings } from './src/components/TieredMarketplaceSettings';

export default function App() {
  return <TieredMarketplaceSettings />;
}
```
