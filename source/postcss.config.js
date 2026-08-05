/**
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

    require('@tailwindcss/postcss')({}),
    prefixCascadeLayers('neump'),
  ],
};
