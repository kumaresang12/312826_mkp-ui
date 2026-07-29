
import { fileURLToPath, URL } from 'url';

import react from '@vitejs/plugin-react';
import { federation } from '@module-federation/vite';
import postcss from 'postcss';
import prefixwrap from 'postcss-prefixwrap';
import { defineConfig, loadEnv, mergeConfig } from 'vite';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

// Reimplementation of @riai/canvas-federation's internal `scopePluginCss` Rollup
// plugin (see node_modules/@riai/canvas-federation/dist/index.js) — wraps every
// selector this remote's built CSS emits in `[data-canvas-remote="<pluginId>"]`.
// We can't reuse createPluginConfig() directly anymore (see below), so this is
// copied verbatim rather than reinvented.
function scopePluginCss(pluginId) {
  const scope = `[data-canvas-remote="${pluginId}"]`;
  const processor = postcss([prefixwrap(scope)]);
  return {
    name: 'canvas-federation:scope-plugin-css',
    async generateBundle(_options, bundle) {
      for (const chunk of Object.values(bundle)) {
        if (chunk.type === 'asset' && chunk.fileName.endsWith('.css')) {
          const css = typeof chunk.source === 'string' ? chunk.source : chunk.source.toString();
          const result = await processor.process(css, { from: undefined });
          chunk.source = result.css;
        }
      }
    },
  };
}

/**
 * Runtime-substituted env vars (see servebuild/replaceenv.sh). At build time these are
 * baked into the bundle either as a real value (from a local `.env`/`.env.local` file,
 * used for `vite dev`) or as a literal `###NAME###` placeholder token (used for CI/prod
 * builds, where `replaceenv.sh` sed-replaces the token with the real value at container
 * startup). Keep this list in sync with config/webpack/webpack.*.babel.js (legacy) and
 * servebuild/replaceenv.sh.
 */
// Keep in sync with servebuild/replaceenv.sh token list.
const RUNTIME_ENV_KEYS = [
  'APP_URL',
  'API_URL',
  'MYWD_KEY',
  'MYWD_IV',
  'WEBSOCKET_URL',
  'CDN_URL',
  'AUTH_BASE_PATH',
  'KEYCLOAK_URL',
  'KEYCLOAK_REALM',
  'KEYCLOAK_CLIENT_ID',
  'KEYCLOAK_AUDIENCE_CLIENT_ID',
  'KEYCLOAK_IP_ALIAS',
  'CORS_ORIGINS',
  'RUN_AGENT_ENDPOINT',
  'CHILD_APPS_B64',
];

function buildRuntimeEnvDefines(env, mode) {
  const defines = {
    'process.env.NODE_ENV': JSON.stringify(mode === 'production' ? 'production' : 'development'),
    'process.env.DEBUG': JSON.stringify(mode !== 'production'),
  };
  for (const key of RUNTIME_ENV_KEYS) {
    defines[`process.env.${key}`] = JSON.stringify(env[key] || `###${key}###`);
  }
  return defines;
}

export default defineConfig(({ mode }) => {
  // Loads `.env` / `.env.local` (plain, non-VITE_-prefixed keys included via the 3rd arg)
  // so local dev can set real values; CI/prod builds leave these unset and get the
  // `###NAME###` placeholder tokens that `replaceenv.sh` substitutes at container startup.
  const env = loadEnv(mode, __dirname, '');

  // Canvas's official plugin config factory (createPluginConfig) hardcodes its MF v2
  // `shared` list to just react/react-dom/react-jsx-runtime — there's no way to extend
  // it from outside since @module-federation/vite's federation() bakes `shared` into
  // many internal plugins at construction time (not just one we could patch after the
  // fact). Because neump needs `@riai/canvas-contracts` to be a *singleton* shared
  // module (so useAuth()'s AuthContext is the exact same React context instance as the
  // Canvas shell's <AuthProvider>, not a second bundled copy with an empty context —
  // that mismatch caused "useAuth must be called inside <AuthProvider>"), we call
  // federation() directly here with an expanded `shared` list, and keep the CSS-scoping
  // plugin (scopePluginCss above) which createPluginConfig also provides.
  const pluginConfigWithoutReact = {
    plugins: [
      federation({
        name: 'neump',
        filename: 'remoteEntry.js',
        dts: false,
        exposes: {
          './plugin': './src/plugin.js',
        },
        shared: {
          react: { singleton: true, requiredVersion: '^18.3.1' },
          'react-dom': { singleton: true, requiredVersion: '^18.3.1' },
          'react/jsx-runtime': { singleton: true, requiredVersion: '^18.3.1' },
          // Must match construct-ui shell version for shared AuthProvider singleton.
          '@riai/canvas-contracts': { singleton: true, requiredVersion: '0.0.2-alpha.1' },
        },
      }),
      scopePluginCss('neump'),
    ],
    build: {
      sourcemap: true,
      emptyOutDir: true,
    },
  };

  return mergeConfig(pluginConfigWithoutReact, {
    root: __dirname,
    // The ingress rewrites `/riai/marketplace-ui(/|$)(.*)` → `/$2` (see
    // helmcharts/neumpuichart/values.yaml), stripping the sub-path before the request
    // reaches this app's container. So the app is actually served from `/` at every
    // layer (dev, servebuild/server.js, and behind the ingress) — do NOT prefix base
    // with `/riai/marketplace-ui`, or built asset URLs (incl. remoteEntry.js) 404.
    base: '/',
    plugins: [react({ include: /\.(jsx|js)$/ })],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    esbuild: {
      include: /src\/.*\.js$/,
      exclude: [],
      loader: 'jsx',
    },
    // .js files in this project (CRA-style) contain JSX; tell esbuild's dependency
    // pre-bundler to treat them as JSX too (mirrors babel-loader's `.jsx?` test).
    optimizeDeps: {
      esbuildOptions: {
        loader: { '.js': 'jsx' },
      },
    },
    define: buildRuntimeEnvDefines(env, mode),
    css: {
      postcss: './postcss.config.js',
    },
    server: {
      port: 5001,
      strictPort: true,
      cors: true,
      headers: { 'Access-Control-Allow-Origin': '*' },
    },
    preview: {
      port: 5001,
      strictPort: true,
      cors: true,
      headers: { 'Access-Control-Allow-Origin': '*' },
    },
    build: {
      outDir: 'servebuild/build',
      cssCodeSplit: false,
    },
  });
});
