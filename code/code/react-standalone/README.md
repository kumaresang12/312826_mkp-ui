# React standalone — 3 screens

Self-contained React + TypeScript ports of the current HTML mockups. Each file is
**one component with mock data and styles inlined** — drops into any React app and
renders immediately, no backend needed.

| File | HTML it ports | Notes |
|---|---|---|
| `CatalogPage.tsx` | Catalog_Page_With_Tenants_Enabled.html | SAP nav drills L1–L6; source + type filters |
| `ManageAssets.tsx` | Manage_Assets.html | Deep L1–L5 breadcrumbs, approve/toggle, version + delete simulation, change feed |
| `TieredMarketplaceSettings.tsx` | Tiered_Marketplace_Settings.html (V2) | Master-detail, L1–L5 category tree, 5-step wizard (Review-first + On-request defaults, deep section tree), inline Manage assets |

`TieredMarketplaceSettings` imports `ManageAssets` for the "Manage assets →" drill-in.

## Run it
1. Any React 18+ setup (Vite recommended).
2. Include the Tabler icons webfont once in your `index.html`:
   ```html
   <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3/dist/tabler-icons.min.css">
   ```
3. Render a screen:
   ```tsx
   import TieredMarketplaceSettings from './TieredMarketplaceSettings';
   export default function App() { return <TieredMarketplaceSettings />; }
   ```

## Wiring to your backend
These use inline mock arrays (`TENANTS`, `SEED`, `CARDS`, `CATTREE`, `ONBOARD_CATS`).
To go live, replace each array with a fetch and lift it into state. The API-bound
version with a typed client already exists in `../src/` (see `../README.md`) — use
that structure (`api.ts` + `hooks.ts`) as the data layer and keep these components'
JSX/CSS. The two sets share the same class names and shapes so it's a small merge.

## Styling
Each component injects its own `<style>` with the teal token set (light default,
dark via `prefers-color-scheme`). No global CSS required; nothing leaks (scoped
under `.cat` / `.mgr` / `.tms`).
