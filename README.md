## neump-ui

### Project structure
- **UI app root**: `source/`
- **Vite config**: `source/vite.config.js`
- **Build output**: `source/servebuild/build/`
- **Static server (for built assets)**: `source/servebuild/server.js`

### Module Federation (remote)
- **Remote name**: `neump`
- **Remote entry**: `remoteEntry.js`
- **Exposes**: `./App`, `./plugin`

### Module Federation (host for child apps)
The shell can also host multiple child apps inside mkpui while still exposing itself as the `neump` remote for Canvas.

Child apps are configured from either:

- `config.json` via `child_apps`
- runtime env `CHILD_APPS_B64` as base64-encoded JSON array

Example shape:

```json
[
	{
		"label": "Agent Studio",
		"scope": "agentstudio",
		"entry": "https://example-host/agentstudio/remoteEntry.js",
		"module": "./plugin",
		"icon": "CircuitBoard",
		"personas": ["employee", "engineering"],
		"navOrder": 10,
		"enabled": true
	}
]
```

Notes:

- `module` defaults to `./plugin`; use `./App` only if the child does not expose a Canvas-style plugin manifest.
- Child apps are mounted under persona routes like `/ppl-reinv/apps/:childAppId`.
- `personas` controls which shell variants show the child app in the sidebar.
- Remote entries must be valid `http` or `https` URLs.

### Environment files
The child app reads env values from `source/` using Vite `loadEnv(...)`.

- **Common template**: `source/.env.example`
- **Development template**: `source/.env.development.example`
- **Production template**: `source/.env.production.example`
- **Local files**: `source/.env`, `source/.env.development`

Recommended layout:

- `.env` for shared defaults
- `.env.development` for local dev overrides
- `.env.production` for production build values or placeholder tokens

### Run standalone without parent app
Run from `source/`:

```bash
npm install
npm start
```

- **Local URL**: `http://localhost:5001/`

Use this mode when working on the child app by itself. It uses the Vite dev server, hot reload, and local env files. This is the fastest workflow for UI-only development.

### Build production bundle
Run from `source/`:

```bash
npm install
npm run build
```

Artifacts are emitted to `source/servebuild/build/`.

### Run locally with Canvas parent
Build the child first, then serve the built remote:

From `source/`:

```bash
npm run build
```

From `source/servebuild/`:

```bash
npm install
npm start
```

- **Local child URL**: `http://localhost:5001/`
- **Local remote entry**: `http://localhost:5001/assets/remoteEntry.js`

Use this mode when Canvas needs to consume the child through Module Federation. The built Express server serves the compiled assets from `source/servebuild/build/` and is more reliable for remote loading than the plain Vite dev server.

### Run built app locally without Canvas
After building, run from `source/servebuild/`:

```bash
npm install
npm start
```

- **Local URL**: `http://localhost:5001/`

This serves the built app the same way the container-style local server does, but without the parent app.

### Production/container behavior
For deployed environments, the production build can keep placeholder tokens such as `###APP_URL###` and `###API_URL###`.

Before starting the static server in a container, `source/servebuild/replaceenv.sh` replaces those placeholders across the built files using real environment variables, then starts `server.js`.

### URL behavior
The app is built with `base: '/'` in `source/vite.config.js`.

- Standalone local app loads from `/`
- Built federation assets are served from `/assets/...`
- The Express server also serves the same app under `/neump` for compatibility paths

### Notes
- `npm start` is for standalone child development.
- `npm run build` plus `source/servebuild/npm start` is the correct local flow for Canvas integration.
- If port `5001` is already in use, stop the existing process before starting another local server.

### Environment placeholders
The build uses placeholder tokens (example: `###APP_URL###`, `###API_URL###`, etc.).
For container/deployment, `source/servebuild/replaceenv.sh` replaces these tokens across the `build/` folder before starting `server.js`.

### Styling
- **Tailwind**: `source/tailwind.config.js`
- **PostCSS**: `source/postcss.config.js`
