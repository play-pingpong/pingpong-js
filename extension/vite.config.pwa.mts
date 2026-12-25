import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { copyFileSync, cpSync, readFileSync } from 'fs';

const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const OUT_DIR = resolve(__dirname, '../builds/pwa');

console.log('Building PWA version...');

// Copies the manifest, the headers for the host, the page after signing in and the icons
function copyPWAAssets(): Plugin {
  return {
    name: 'copy-pwa-assets',
    closeBundle() {
      copyFileSync(resolve(__dirname, 'manifests/pwa-manifest.webmanifest'), resolve(OUT_DIR, 'manifest.webmanifest'));
      copyFileSync(resolve(__dirname, 'manifests/pwa-headers'), resolve(OUT_DIR, '_headers'));
      for (const file of ['signed-in.html', 'signed-in.js']) copyFileSync(resolve(__dirname, 'assets', file), resolve(OUT_DIR, file));
      cpSync(resolve(__dirname, 'assets/icons'), resolve(OUT_DIR, 'icons'), { recursive: true });
    }
  };
}

// Writes the page, and tells the service worker which files belong to this version
function writePage(): Plugin {
  return {
    name: 'write-page',
    enforce: 'post', // After Vite has added the styles
    generateBundle(_options, bundle) {
      const names = Object.keys(bundle).filter((name) => name !== 'service-worker.js' && !name.endsWith('.map'));
      const scripts = Object.values(bundle).flatMap((file) => (file.type === 'chunk' && file.isEntry && file.fileName !== 'service-worker.js' ? [file.fileName] : []));
      const html = readFileSync(resolve(__dirname, 'assets/pwa-index.html'), 'utf-8').replace('</head>', [
        ...names.filter((name) => name.endsWith('.css')).map((name) => `  <link rel="stylesheet" href="./${name}">\n`),
        ...scripts.map((name) => `  <script type="module" src="./${name}"></script>\n`),
        '</head>'
      ].join(''));
      this.emitFile({ type: 'asset', fileName: 'index.html', source: html });

      const worker = bundle['service-worker.js'];
      if (worker?.type !== 'chunk' || !worker.code.includes('__FILES__')) this.error('The service worker has no place for the list of files');
      worker.code = worker.code.replaceAll('__FILES__', JSON.stringify(['./', ...names.map((name) => `./${name}`)]));
    }
  };
}

export default defineConfig({
  // Addresses relative to the page, so the same build works at any path. wrangler.jsonc has the path.
  base: './',

  plugins: [
    react(),
    copyPWAAssets(),
    writePage()
  ],
  
  build: {
    outDir: '../builds/pwa',
    emptyOutDir: true,
    minify: IS_PRODUCTION,
    sourcemap: !IS_PRODUCTION,
    
    rollupOptions: {
      input: {
        app: resolve(__dirname, 'pages/index.tsx'),
        pwa: resolve(__dirname, 'pwa.ts'),
        'service-worker': resolve(__dirname, 'pwa-service-worker.ts')
      },
      output: {
        // Names change with the content, so a new version never mixes with an old one. The service worker keeps its address.
        entryFileNames: ({ name }) => (name === 'service-worker' ? 'service-worker.js' : 'assets/[name]-[hash].js'),
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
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
      '@': resolve(__dirname, '.')
    }
  },
  
  define: {
    // Exclude Node.js-only dependencies
    'undici': 'undefined',
    // Set PWA mode
    'import.meta.env.VITE_PWA_MODE': JSON.stringify('true')
  },
  
  css: {
    postcss: './postcss.config.mjs'
  },
  
  // Optimize dependencies
  optimizeDeps: {
    exclude: ['undici']
  }
});

