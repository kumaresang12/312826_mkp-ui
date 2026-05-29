import webpack from "webpack";
import paths from "./paths";

const { CleanWebpackPlugin } = require("clean-webpack-plugin");

module.exports = {
  mode: "production",
  output: {
    publicPath: `###APP_URL###/riai/marketplace-ui/`,
    filename: `${paths.jsFolder}/[name].[contenthash].js`,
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
  plugins: [
    new webpack.EnvironmentPlugin({
      DEBUG: false,
      APP_URL: "###APP_URL###",
      API_URL: "###API_URL###",
      MYWD_KEY: "###MYWD_KEY###",
      MYWD_IV: "###MYWD_IV###",
      WEBSOCKET_URL: "###WEBSOCKET_URL###",
      KEYCLOAK_URL: "###KEYCLOAK_URL###",
      KEYCLOAK_REALM: "###KEYCLOAK_REALM###",
      KEYCLOAK_CLIENT_ID: "###KEYCLOAK_CLIENT_ID###",
      KEYCLOAK_AUDIENCE_CLIENT_ID: "###KEYCLOAK_AUDIENCE_CLIENT_ID###",
      KEYCLOAK_IP_ALIAS: "###KEYCLOAK_IP_ALIAS###",
      CDN_URL: "###CDN_URL###",
      KEYCLOAK_URL: "###KEYCLOAK_URL###",
      KEYCLOAK_REALM: "###KEYCLOAK_REALM###",
      KEYCLOAK_CLIENT_ID: "###KEYCLOAK_CLIENT_ID###",
      KEYCLOAK_IP_ALIAS: "###KEYCLOAK_IP_ALIAS###",
      AUTH_BASE_PATH: "###AUTH_BASE_PATH###",
      RUN_AGENT_ENDPOINT: "###RUN_AGENT_ENDPOINT###",
      CORS_ORIGINS: "###CORS_ORIGINS###",
    }),
    new CleanWebpackPlugin({ cleanOnceBeforeBuildPatterns: [paths.outputPath] }),
  ],
  devtool: false,
};

