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
      APP_URL: "###APP_URL###",
      API_URL: "###API_URL###",
      MYWD_KEY: "###MYWD_KEY###",
      MYWD_IV: "###MYWD_IV###",
      WEBSOCKET_URL: "###WEBSOCKET_URL###",
      CDN_URL: "###CDN_URL###",
      CONFIG_COMPANY_NAME: "###CONFIG_COMPANY_NAME###",
      KEYCLOAK_URL: "###KEYCLOAK_URL###",
      KEYCLOAK_REALM: "###KEYCLOAK_REALM###",
      KEYCLOAK_CLIENT_ID: "###KEYCLOAK_CLIENT_ID###",
      KEYCLOAK_AUDIENCE_CLIENT_ID: "###KEYCLOAK_AUDIENCE_CLIENT_ID###",
      KEYCLOAK_IP_ALIAS: "###KEYCLOAK_IP_ALIAS###",
      CORS_ORIGINS: "###CORS_ORIGINS###",
      AUTH_BASE_PATH: "###AUTH_BASE_PATH###",
      RUN_AGENT_ENDPOINT: "###RUN_AGENT_ENDPOINT###"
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