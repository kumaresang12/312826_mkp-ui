module.exports = [
  {
    test: /bootstrap\.js$/,
    loader: "bundle-loader",
    options: {
      lazy: true,
    },
  },
  {
    test: /\.jsx?$/,
    exclude: /node_modules/,
    use: {
      loader: "babel-loader",
    },
  },
  {
    test: /\.css$/,
    use: [
      {
        loader: "style-loader",
      },
      {
        loader: "css-loader",
      },
      {
        loader: "postcss-loader",
      },
    ],
  },
  {
    test: /\.s(a|c)ss$/,
    use: ["style-loader", "css-loader", "postcss-loader", "sass-loader"],
  },
  {
    test: /\.(png|jpg|gif|ico)$/i,
    exclude: /node_modules/,
    type: "asset",
  },
  {
    test: /\.(woff(2)?|ttf|eot)(\?v=\d+\.\d+\.\d+)?$/,
    exclude: /node_modules/,
    type: "asset",
  },
  {
    test: /\.ttf(\?v=\d+\.\d+\.\d+)?$/,
    exclude: /node_modules/,
    type: "asset",
  },
  {
    test: /\.svg$/,
    type: "asset",
  },
  {
    test: /\.txt$/,
    exclude: /node_modules/,
    type: "asset/resource",
  },
  {
    test: /\.m?js/,
    resolve: {
      fullySpecified: false,
    },
  },
];

