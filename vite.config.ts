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
      const outDir = resolve(__dirname, `builds/${TARGET_BROWSER}`);
      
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
      const outDir = options.dir || resolve(__dirname, `builds/${TARGET_BROWSER}`);
      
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
      const outDir = resolve(__dirname, `builds/${TARGET_BROWSER}`);
      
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
    outDir: `builds/${TARGET_BROWSER}`,
    emptyOutDir: true,
    minify: IS_PRODUCTION ? 'esbuild' : false,
    sourcemap: !IS_PRODUCTION,
    
    rollupOptions: {
      input: {
        background: resolve(__dirname, 'extension/background/background.ts'),
        app: resolve(__dirname, 'extension/pages/index.tsx')
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'vendors.js',
        assetFileNames: (assetInfo) => {
          // CSS files should be in the root for easier reference
          if (assetInfo.name && assetInfo.name.endsWith('.css')) {
            return '[name][extname]';
          }
          return 'assets/[name][extname]';
        }
      }
    },
    
    // Code splitting configuration
    chunkSizeWarningLimit: 1000
  },
  
  resolve: {
    extensions: ['.ts', '.tsx', '.js', '.jsx'],
    alias: {
      '@': resolve(__dirname, 'extension'),
      '@components': resolve(__dirname, 'extension/components'),
      '@pages': resolve(__dirname, 'extension/pages'),
      // Force browser entry point for pingpong-agent
      'pingpong-agent': resolve(__dirname, 'packages/agent/dist/browser.js')
    }
  },
  
  define: {
    // Exclude Node.js-only dependencies
    'undici': 'undefined'
  },
  
  css: {
    postcss: './postcss.config.js'
  },
  
  // Optimize dependencies
  optimizeDeps: {
    exclude: ['undici']
  }
});

