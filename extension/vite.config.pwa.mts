import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { copyFileSync, mkdirSync, existsSync, readFileSync, writeFileSync, readdirSync } from 'fs';

const IS_PRODUCTION = process.env.NODE_ENV === 'production';

console.log('Building PWA version...');

// Plugin to copy PWA manifest and assets
function copyPWAAssets() {
  return {
    name: 'copy-pwa-assets',
    closeBundle() {
      const outDir = resolve(__dirname, '../builds/pwa');
      
      // Copy PWA manifest
      const manifestSrc = resolve(__dirname, 'manifests/pwa-manifest.webmanifest');
      const manifestDest = resolve(outDir, 'manifest.webmanifest');
      copyFileSync(manifestSrc, manifestDest);
      
      // Copy icons
      const iconsSrc = resolve(__dirname, 'assets/icons');
      const iconsDest = resolve(outDir, 'icons');
      
      if (!existsSync(iconsDest)) {
        mkdirSync(iconsDest, { recursive: true });
      }
      
      const iconFiles = readdirSync(iconsSrc);
      iconFiles.forEach(file => {
        copyFileSync(
          resolve(iconsSrc, file),
          resolve(iconsDest, file)
        );
      });

      console.log('✓ PWA assets copied');
    }
  };
}

// Plugin to generate PWA HTML file
function generatePWAHtml() {
  let cssFileName: string | null = null;
  
  return {
    name: 'generate-pwa-html',
    writeBundle(options, bundle) {
      // Find the CSS file in the bundle
      const outDir = options.dir || resolve(__dirname, '../builds/pwa');
      
      try {
        const files = readdirSync(outDir);
        const cssFile = files.find(f => f.endsWith('.css'));
        if (cssFile) {
          cssFileName = cssFile;
        }
      } catch (e) {
        // Directory might not exist yet
      }
    },
    closeBundle() {
      const outDir = resolve(__dirname, '../builds/pwa');
      
      // Try to find CSS file one more time
      if (!cssFileName) {
        try {
          const files = readdirSync(outDir);
          const cssFile = files.find(f => f.endsWith('.css'));
          if (cssFile) {
            cssFileName = cssFile;
          }
        } catch (e) {
          console.warn('Could not find CSS file:', e);
        }
      }
      
      const htmlTemplate = readFileSync(resolve(__dirname, 'assets/pwa-index.html'), 'utf-8');
      
      // Build the HTML with CSS and JS references
      let html = htmlTemplate;
      
      // Add CSS link if it exists
      if (cssFileName) {
        html = html.replace(
          '</head>',
          `  <link rel="stylesheet" href="./${cssFileName}">\n</head>`
        );
      }
      
      // Add script tag
      html = html.replace(
        '</body>',
        '  <script type="module" src="./app.js"></script>\n</body>'
      );
      
      writeFileSync(resolve(outDir, 'index.html'), html);
      console.log('✓ PWA HTML generated');
    }
  };
}

export default defineConfig({
  plugins: [
    react(),
    copyPWAAssets(),
    generatePWAHtml()
  ],
  
  build: {
    outDir: '../builds/pwa',
    emptyOutDir: true,
    minify: IS_PRODUCTION,
    sourcemap: !IS_PRODUCTION,
    
    rollupOptions: {
      input: {
        app: resolve(__dirname, 'pages/index.tsx'),
        'service-worker': resolve(__dirname, 'pwa-service-worker.ts')
      },
      output: {
        entryFileNames: (chunkInfo) => {
          // Service worker should be at root level
          if (chunkInfo.name === 'service-worker') {
            return 'service-worker.js';
          }
          return '[name].js';
        },
        chunkFileNames: 'vendors/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name && assetInfo.name.endsWith('.css')) {
            return '[name][extname]';
          }
          return 'assets/[name][extname]';
        },
        // Optimize chunk splitting for PWA
        manualChunks: (id) => {
          // Vendor chunks for better caching
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom')) {
              return 'vendor-react';
            }
            if (id.includes('@pingpong')) {
              return 'vendor-pingpong';
            }
            return 'vendor-core';
          }
          return null;
        }
      }
    },
    
    // Code splitting configuration
    chunkSizeWarningLimit: 1000
  },
  
  resolve: {
    extensions: ['.ts', '.tsx', '.js', '.jsx'],
    alias: {
      '@': resolve(__dirname, '.'),
      '@components': resolve(__dirname, 'components'),
      '@pages': resolve(__dirname, 'pages'),
      '@lib': resolve(__dirname, 'lib'),
      // Force browser entry point for @pingpong/fetch
      '@pingpong/fetch': resolve(__dirname, '../packages/fetch/dist/browser.js')
    }
  },
  
  define: {
    // Exclude Node.js-only dependencies
    'undici': 'undefined',
    // Set PWA mode
    'import.meta.env.VITE_PWA_MODE': JSON.stringify('true')
  },
  
  css: {
    postcss: './postcss.config.cjs'
  },
  
  // Optimize dependencies
  optimizeDeps: {
    exclude: ['undici']
  }
});

