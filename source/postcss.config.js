/**
 * Prefixes Tailwind's generic CSS cascade-layer names (theme, base, components,
 * utilities, properties) with `neump-`, so they never merge with the Canvas
 * host's identically-named layers once both stylesheets are loaded into the
 * same document. Per the CSS Cascade Layers spec, `@layer` names are global
 * to the whole document: two independently-built stylesheets that both emit
 * `@layer base { ... }` get merged into a single layer, and precedence
 * between them becomes unpredictable — this is what caused neump's utility
 * classes (e.g. grid/spacing) to silently lose to (or win over) Canvas's own
 * Tailwind rules when embedded. Renaming this build's layers avoids the
 * collision entirely. See docs/technical/micro-frontend-host-integration-
 * requirements.md (#2) in the Canvas repo for the host-side tracking issue.
 * @param {string} prefix - unique namespace to prepend to every layer name.
 * @returns {import('postcss').Plugin}
 */
function prefixCascadeLayers(prefix) {
  return {
    postcssPlugin: 'neump-prefix-cascade-layers',
    Once(root) {
      root.walkAtRules('layer', (atRule) => {
        const names = atRule.params.trim();
        if (!names) return;
        atRule.params = names
          .split(',')
          .map((name) => `${prefix}-${name.trim()}`)
          .join(', ');
      });
    },
  };
}
prefixCascadeLayers.postcss = true;

module.exports = {
  plugins: [
    // Tailwind v4: postcss integration moved to its own package, and vendor
    // prefixing is now handled internally (via Lightning CSS) — autoprefixer
    // is no longer needed.
    require('@tailwindcss/postcss')({}),
    prefixCascadeLayers('neump'),
  ],
};
