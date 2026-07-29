// `bootstrap.js` is imported dynamically so it loads asynchronously after Module
// Federation has resolved shared singletons (react/react-dom) — the same "async
// boundary" `bundle-loader({ lazy: true })` provided under webpack. Vite/Rollup
// has no `bundle-loader`; a native dynamic import achieves the same effect.
import("./bootstrap");

