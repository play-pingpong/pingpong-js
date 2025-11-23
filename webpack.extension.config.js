const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const CopyWebpackPlugin = require('copy-webpack-plugin');

// Get build target from environment variable (chrome or firefox)
const TARGET_BROWSER = process.env.TARGET_BROWSER || 'chrome';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

console.log(`Building for: ${TARGET_BROWSER}`);

module.exports = {
  mode: IS_PRODUCTION ? 'production' : 'development',
  devtool: IS_PRODUCTION ? false : 'cheap-module-source-map',
  
  entry: {
    background: './/extension/background/background.ts',
    app: './/extension/pages/index.tsx'
  },
  
  output: {
    path: path.resolve(__dirname, `builds/${TARGET_BROWSER}`),
    filename: '[name].js',
    clean: true
  },
  
  resolve: {
    extensions: ['.ts', '.tsx', '.js', '.jsx'],
    alias: {
      '@': path.resolve(__dirname, '/extension'),
      '@components': path.resolve(__dirname, '/extension/components'),
      '@pages': path.resolve(__dirname, '/extension/pages'),
      // Force browser entry point for pingpong-agent
      'pingpong-agent': path.resolve(__dirname, 'packages/agent/dist/browser.js')
    },
    aliasFields: ['browser']
  },
  
  externals: {
    // Exclude Node.js-only dependencies
    'undici': 'undefined'
  },
  
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        use: 'ts-loader',
        exclude: /node_modules/
      },
      {
        test: /\.css$/,
        use: [
          'style-loader',
          'css-loader',
          'postcss-loader'
        ],
        include: path.resolve(__dirname, 'extension')
      },
      {
        test: /\.(png|jpg|jpeg|gif|svg)$/,
        type: 'asset/resource',
        generator: {
          filename: 'assets/[name][ext]'
        }
      }
    ]
  },
  
  plugins: [
    new HtmlWebpackPlugin({
      template: '/assets/index.html',
      filename: 'index.html',
      chunks: ['app']
    }),
    
    new CopyWebpackPlugin({
      patterns: [
        // Copy the appropriate manifest based on target browser
        {
          from: `manifests/${TARGET_BROWSER}-manifest.json`,
          to: 'manifest.json'
        },
        // Copy icons
        {
          from: 'assets/icons',
          to: 'icons'
        }
      ]
    })
  ],
  
  optimization: {
    splitChunks: {
      chunks: 'all',
      cacheGroups: {
        vendor: {
          test: /[\\/]node_modules[\\/]/,
          name: 'vendors',
          chunks: 'all'
        }
      }
    }
  }
};