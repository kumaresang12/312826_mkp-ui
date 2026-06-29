import webpack from "webpack";
import paths from "./paths";

const ESLintPlugin = require("eslint-webpack-plugin");

module.exports = {
  mode: "development",
  output: {
    publicPath: `http://localhost:5001/riai/marketplace-ui/`,
    filename: "[name].[contenthash].js",
    path: paths.outputPath,
    chunkFilename: "[name].[contenthash].js",
    uniqueName: "neump",
  },
  performance: {
    hints: "warning",
    maxAssetSize: 20000000,
    maxEntrypointSize: 8500000,
    assetFilter: (assetFilename) => {
      return assetFilename.endsWith(".css") || assetFilename.endsWith(".js") || assetFilename.endsWith(".jsx");
    },
  },
  optimization: {
    splitChunks: {
      chunks: "all",
    },
  },
  devServer: {
    static: paths.outputPath,
    compress: true,
    hot: true,
    historyApiFallback: true,
    port: 5001,
    headers: {
      "Access-Control-Allow-Origin": "*",
    },
  },
  plugins: [
    new webpack.EnvironmentPlugin({
      DEBUG: true,
      API_URL: "https://reinvention-marketplace.gvsmb.com/riai/marketplace-api",
      APP_URL: "https://reinvention-marketplace.gvsmb.com",
      AUTH_BASE_PATH: "auth",
      CDN_URL: "https://reinvention-marketplace-cdn.gvsmb.com",
      CORS_ORIGINS: "",
      IMGDIRPATH: "/assets/images",
      KEYCLOAK_AUDIENCE_CLIENT_ID: "marketplace-backend-core",
      KEYCLOAK_CLIENT_ID: "marketplace-web-core",
      KEYCLOAK_IP_ALIAS: "accenture-oidc",
      KEYCLOAK_REALM: "devopsplatform",
      KEYCLOAK_URL: "https://reinvention-marketplace.gvsmb.com/auth/",
      MYWD_IV: "RkJSRWxQbzc5dEtzVHlwdg==",
      MYWD_KEY: "N1U2OTB4TTEyaDRkelhiZUhxb3VQUURSWkw4M2lFQ3c=",
      RUN_AGENT_ENDPOINT: "/riai/marketplace-runagent",
      SUPERADMIN_APP_URL: "https://tenant.reinvention-marketplace.gvsmb.com/superadmin/",
      VIDEODIRPATH: "/assets/videos",
      WEBSOCKET_URL: "wss://reinvention-marketplace.gvsmb.com/riai/marketplace-api"
    }),
    new webpack.HotModuleReplacementPlugin(),
    new ESLintPlugin({
      configType: "eslintrc",
      extensions: ["js", "jsx"],
      emitWarning: true,
      emitError: false,
      failOnWarning: false,
      failOnError: false,
    }),
  ],
};
