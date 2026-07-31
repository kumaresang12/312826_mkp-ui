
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
 * Same approach as Control Plane: inline each chunk's imported CSS into the JS as a
 * synchronous <style> inject. Avoids FOUC from async <link> loads after React paint.
 * Must run after scopePluginCss so inlined CSS is already prefix-wrapped.
 */
function inlineFederatedCss() {
  return {
    name: 'inline-federated-css',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const cssSources = {};
      for (const [fileName, chunk] of Object.entries(bundle)) {
        if (chunk.type === 'asset' && fileName.endsWith('.css') && chunk.source != null) {
          cssSources[fileName] = String(chunk.source);
        }
      }
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue;
        const importedCss = chunk.viteMetadata?.importedCss;
        if (!importedCss || importedCss.size === 0) continue;
        let injected = '';
        for (const cssFileName of importedCss) {
          const css = cssSources[cssFileName];
          if (css == null) continue;
          injected += `(function(){try{var d=document,id=${JSON.stringify(
            `inline-css-${cssFileName}`,
          )};if(!d.getElementById(id)){var s=d.createElement('style');s.id=id;s.textContent=${JSON.stringify(
            css,
          )};d.head.appendChild(s);}}catch(e){}})();\n`;
        }
        if (injected) {
          chunk.code = injected + chunk.code;
          // Stop Vite/MF from also injecting the same CSS via async <link> (FOUC/flicker).
          importedCss.clear();
        }
      }
      // virtualExposes / preload-helper still embed CSS paths in __vite__mapDeps even after
      // inlining. Strip .css entries so the loader does not await stylesheet links.
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk' || typeof chunk.code !== 'string') continue;
        chunk.code = chunk.code.replace(
          /m\.f\|\|\(m\.f=\[([^\]]*)\]\)/g,
          (_match, list) => {
            const kept = String(list)
              .split(',')
              .map((s) => s.trim())
              .filter((s) => s && !s.includes('.css'));
            return `m.f||(m.f=[${kept.join(',')}])`;
          },
        );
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
  // vite preview only serves pre-built outDir — skip federation rebuild (same as CP).
  const isPreview = process.argv.some((a) => a === 'preview');
  if (isPreview) {
    return {
      base: '/',
      build: { outDir: 'servebuild/build' },
      preview: {
        port: 5001,
        strictPort: true,
        cors: true,
        headers: { 'Access-Control-Allow-Origin': '*' },
      },
    };
  }

  // Loads `.env` / `.env.local` (plain, non-VITE_-prefixed keys included via the 3rd arg)
  // so local dev can set real values; CI/prod builds leave these unset and get the
  // `###NAME###` placeholder tokens that `replaceenv.sh` substitutes at container startup.
  const env = loadEnv(mode, __dirname, '');

  // Control Plane uses:
  //   mergeConfig(createPluginConfig('controlplane-superadmin', './src/plugin.tsx'), { inlineFederatedCss })
  // Installed @riai/canvas-federation@0.0.2-alpha.1 hardcodes `shared` to react only and
  // cannot add @riai/canvas-contracts — required so shell AuthContext is a singleton.
  // So we mirror createPluginConfig (name, expose ./plugin, react singletons) + contracts
  // + scopePluginCss + inlineFederatedCss (CP FOUC fix).
  const pluginConfigWithoutReact = {
    plugins: [
      federation({
        name: 'neump',
        filename: 'remoteEntry.js',
        dts: false,
        exposes: {
          './plugin': './src/plugin.mf.js',
        },
        shared: {
          react: { singleton: true, requiredVersion: '^18.3.1' },
          'react-dom': { singleton: true, requiredVersion: '^18.3.1' },
          'react/jsx-runtime': { singleton: true, requiredVersion: '^18.3.1' },
          '@riai/canvas-contracts': { singleton: true, requiredVersion: '0.0.2-alpha.1' },
        },
      }),
      scopePluginCss('neump'),
      inlineFederatedCss(),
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
      // Per-chunk CSS so inlineFederatedCss can attach styles to the JS that imports them
      // (cssCodeSplit:false orphans CSS and caused async <link> FOUC in Canvas).
      cssCodeSplit: true,
    },
  });
});
