
import { fileURLToPath, URL } from 'url';

import react from '@vitejs/plugin-react';
import { federation } from '@module-federation/vite';
import postcss from 'postcss';
import prefixwrap from 'postcss-prefixwrap';
import { defineConfig, loadEnv, mergeConfig } from 'vite';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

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
          importedCss.clear();
        }
      }
      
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

 
  const env = loadEnv(mode, __dirname, '');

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
          
          '@riai/canvas-contracts': {
            singleton: true,
            requiredVersion: false,
            strictVersion: false,
          },
        },
      }),
      scopePluginCss('neump'),
      inlineFederatedCss(),
    ],
    build: {
      // Keep off for committed servebuild artifacts — AppContainer maps exceed
      // GitHub's 10 MB push limit.
      sourcemap: false,
      emptyOutDir: true,
    },
  };

  return mergeConfig(pluginConfigWithoutReact, {
    root: __dirname,
  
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
     
      cssCodeSplit: true,
    },
  });
});
