## neump-ui

### Project structure
- **UI app root**: `source/`
- **Webpack configs**: `source/config/webpack/` and `source/webpack.config.js`
- **Build output**: `source/servebuild/build/`
- **Static server (for built assets)**: `source/servebuild/server.js`

### Module Federation (remote)
- **Remote name**: `neump`
- **Remote entry**: `remoteEntry.js`
- **Exposes**: `./App`

### Development
Run from `source/`:

```bash
npm install
npm start
```

- **Dev URL**: `http://localhost:5001/`
- **Remote entry (dev)**: `http://localhost:5001/neump/remoteEntry.js`

### Production build
Run from `source/`:

```bash
npm run build
```

Artifacts are emitted to `source/servebuild/build/`.

### Serve the production build locally
After building, run from `source/servebuild/`:

```bash
npm install
npm start
```

### Environment placeholders
The build uses placeholder tokens (example: `###APP_URL###`, `###API_URL###`, etc.).
For container/deployment, `source/servebuild/replaceenv.sh` replaces these tokens across the `build/` folder before starting `server.js`.

### Styling
- **Tailwind**: `source/tailwind.config.js`
- **PostCSS**: `source/postcss.config.js`
