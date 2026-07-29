// Vite/esbuild has no `require.context` — `import.meta.glob` is the native equivalent
// for eagerly importing every `*/middleware.js` file relative to this one.
const modules = import.meta.glob('./**/middleware.js', { eager: true });
export default Object.values(modules).map((mod) => mod.default);
