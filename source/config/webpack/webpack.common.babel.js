import path from "path";
import paths from "./paths";
import rules from "./rules";

const CopyWebpackPlugin = require("copy-webpack-plugin");
const HtmlWebpackPlugin = require("html-webpack-plugin");
const { ModuleFederationPlugin } = require("webpack").container;
const deps = require("../../package.json").dependencies;

module.exports = {
  entry: paths.entryPath,
  target: "web",
  module: {
    rules,
  },
  resolve: {
    // Restrict module resolution to this app's folders to avoid picking up
    // dependencies from parent `node_modules` (can cause multiple React copies).
    modules: [path.resolve(paths.root, "src"), path.resolve(paths.root, "node_modules")],
    extensions: ["*", ".js", ".jsx", ".scss", ".css"],
    alias: {
      crypto: false,
      "@": path.resolve(paths.root, "src"),
      "framer-motion": path.resolve(paths.root, "node_modules/framer-motion/dist/cjs/index.js"),
      react: path.resolve(paths.root, "node_modules/react"),
      "react-dom": path.resolve(paths.root, "node_modules/react-dom"),
    },
  },
  plugins: [
    new ModuleFederationPlugin({
      name: "neump",
      library: { type: "var", name: "neump" },
      filename: "remoteEntry.js",
      exposes: {
        "./App": "./src/AppContainer",
      },
      shared: {
        react: {
          requiredVersion: deps.react,
          import: "react",
          shareKey: "react",
          shareScope: "default",
          singleton: true,
        },
        "react-dom": {
          requiredVersion: deps["react-dom"],
          singleton: true,
        },
      },
    }),
    new CopyWebpackPlugin({
      patterns: [
        {
          from: path.resolve(paths.root, "public/config.json"),
          to: "config.json",
          noErrorOnMissing: true,
        },
        {
          from: path.resolve(paths.root, "src/assets/favicon.ico"),
          to: "assets/favicon.ico",
          noErrorOnMissing: true,
        },
        {
          from: path.resolve(paths.root, "src/assets/ADGP_banner.png"),
          to: "assets/ADGP_banner.png",
          noErrorOnMissing: true,
        },
        {
          from: path.resolve(paths.root, "src/assets/SAP_banner.png"),
          to: "assets/SAP_banner.png",
          noErrorOnMissing: true,
        },
      ],
    }),
    new HtmlWebpackPlugin({
      template: paths.templatePath,
      // Do not inject the federated container entry into the standalone page.
      // Hosts will load `remoteEntry.js` directly; the remote page should only run `main`.
      chunks: ["main"],
      minify: {
        collapseInlineTagWhitespace: true,
        collapseWhitespace: true,
        preserveLineBreaks: true,
        minifyURLs: true,
        removeComments: true,
        removeAttributeQuotes: true,
      },
    }),
  ],
};

