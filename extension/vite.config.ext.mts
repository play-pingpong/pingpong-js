import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { copyFileSync, mkdirSync, existsSync, readFileSync, writeFileSync } from 'fs';
import { readdirSync } from 'fs';

// Get build target from environment variable (chrome or firefox)
const TARGET_BROWSER = process.env.TARGET_BROWSER || 'chrome';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

console.log(`Building for: ${TARGET_BROWSER}`);

// Plugin to copy manifest and icons
function copyManifestAndAssets() {
  return {
    name: 'copy-manifest-and-assets',
    closeBundle() {
      const outDir = resolve(__dirname, `../builds/${TARGET_BROWSER}`);
      
      // Copy manifest
      const manifestSrc = resolve(__dirname, `manifests/${TARGET_BROWSER}-manifest.json`);
      const manifestDest = resolve(outDir, 'manifest.json');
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
    }
  };
}

// Plugin to generate HTML file with CSS and JS references
function generateHtml() {
  let cssFileName: string | null = null;
  
  return {
    name: 'generate-html',
    writeBundle(options, bundle) {
      // Find the CSS file in the bundle after it's written
      const outDir = options.dir || resolve(__dirname, `../builds/${TARGET_BROWSER}`);
      
      // Look for CSS files in the output directory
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
      const outDir = resolve(__dirname, `../builds/${TARGET_BROWSER}`);
      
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
      
      const htmlTemplate = readFileSync(resolve(__dirname, 'assets/index.html'), 'utf-8');
      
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
    }
  };
}

export default defineConfig({
  plugins: [
    react(),
    copyManifestAndAssets(),
    generateHtml()
  ],
  
  build: {
    outDir: `../builds/${TARGET_BROWSER}`,
    emptyOutDir: true,
    // Extension stores review the code, so keep it readable
    minify: false,
    sourcemap: !IS_PRODUCTION,
    
    rollupOptions: {
      input: {
        background: resolve(__dirname, 'background/background.ts'),
        app: resolve(__dirname, 'pages/index.tsx')
      },
      external: [
        // Exclude Node.js-only packages from browser builds
        'undici',
        /^node:/
      ],
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: '[name].js',
        assetFileNames: (assetInfo) => {
          // CSS files should be in the root for easier reference
          if (assetInfo.name && assetInfo.name.endsWith('.css')) {
            return '[name][extname]';
          }
          return 'assets/[name][extname]';
        },
        manualChunks: (id) => (id.includes('node_modules') ? 'vendors' : null)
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
      // Force browser entry point for pingpong-fetch
      'pingpong-fetch': resolve(__dirname, '../packages/fetch/dist/browser.js')
    },
    conditions: ['browser']
  },
  
  css: {
    postcss: './postcss.config.mjs'
  },
  
  // Optimize dependencies
  optimizeDeps: {
    exclude: ['undici'],
    esbuildOptions: {
      conditions: ['browser']
    }
  }
});

