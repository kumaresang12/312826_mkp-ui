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
      MYWD_IV: "RkJSRWxQbzc5dEtzVHlwdg==",
      MYWD_KEY: "N1U2OTB4TTEyaDRkelhiZUhxb3VQUURSWkw4M2lFQ3c=",
      CDN_URL: "https://reinvention-marketplace-cdn.gvsmb.com",
      WEBSOCKET_URL: "wss://reinvention-marketplace.gvsmb.com/riai/marketplace-api",
      KEYCLOAK_URL: "https://reinvention-marketplace.gvsmb.com/auth/",
      KEYCLOAK_REALM: "devopsplatform",
      KEYCLOAK_CLIENT_ID: "marketplace-web-core",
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