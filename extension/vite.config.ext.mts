import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { copyFileSync, mkdirSync, existsSync, readFileSync, writeFileSync } from 'fs';
import { readdirSync } from 'fs';

// Get build target from environment variable (chrome or firefox)
const TARGET_BROWSER = process.env.TARGET_BROWSER || 'chrome';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

console.log(`Building for: ${TARGET_BROWSER}`);

// Plugin to ensure background script is bundled as a single file (no ES6 imports)
function bundleBackgroundScript() {
  return {
    name: 'bundle-background-script',
    writeBundle(options, bundle) {
      // Process for both Chrome (service workers) and Firefox (background scripts)
      // Both need to be single files without ES6 imports
      if (TARGET_BROWSER !== 'chrome' && TARGET_BROWSER !== 'firefox') return;
      
      const outDir = options.dir || resolve(__dirname, `builds/${TARGET_BROWSER}`);
      const backgroundChunk = Object.values(bundle).find(
        (chunk: any) => chunk.type === 'chunk' && chunk.isEntry && chunk.name === 'background'
      ) as any;
      
      if (!backgroundChunk) return;
      
      // If background has imports, inline them
      if (backgroundChunk.imports && backgroundChunk.imports.length > 0) {
        try {
          const backgroundPath = resolve(outDir, 'background.js');
          let backgroundCode = readFileSync(backgroundPath, 'utf-8');
          
          // Inline each import recursively
          const inlineImports = (code: string, visited: Set<string>): string => {
            // Find all import statements (handles both formatted and minified)
            // Match: import ... from "./path" or import...from"./path" or import t from"./path"
            const importRegex = /import\s*([^'"]*?)\s*from\s*['"]([^'"]+)['"];?\s*/g;
            let match;
            let result = code;
            const matches: Array<{fullMatch: string, importPath: string, importName: string}> = [];
            
            // Collect all matches first
            while ((match = importRegex.exec(code)) !== null) {
              let importName = match[1].trim() || 'default';
              
              // Handle destructured imports like "{p as platformAPI}" or "{ default as platformAPI }"
              // Extract the final name (what the variable will be called)
              const destructuredMatch = importName.match(/\{\s*\w+\s+as\s+(\w+)\s*\}/);
              if (destructuredMatch) {
                importName = destructuredMatch[1]; // Use the aliased name
              } else if (importName.startsWith('{')) {
                // Handle {name} without alias
                const simpleDestructuredMatch = importName.match(/\{\s*(\w+)\s*\}/);
                if (simpleDestructuredMatch) {
                  importName = simpleDestructuredMatch[1];
                }
              }
              
              matches.push({
                fullMatch: match[0],
                importPath: match[2],
                importName: importName
              });
            }
            
            // Process matches in reverse order to maintain string positions
            for (const matchInfo of matches.reverse()) {
              let importPath = matchInfo.importPath;
              
              // Normalize import path (remove ./ prefix and resolve relative paths)
              importPath = importPath.replace(/^\.\//, ''); // Remove ./ prefix
              
              if (visited.has(importPath)) {
                // Remove duplicate import
                result = result.replace(matchInfo.fullMatch, '');
                continue;
              }
              visited.add(importPath);
              
              // Find the chunk file (try both normalized and original paths)
              let importChunk = Object.values(bundle).find(
                (chunk: any) => chunk.type === 'chunk' && chunk.fileName === importPath
              ) as any;
              
              // If not found, try with ./ prefix
              if (!importChunk) {
                importChunk = Object.values(bundle).find(
                  (chunk: any) => chunk.type === 'chunk' && chunk.fileName === `./${importPath}`
                ) as any;
              }
              
              // If still not found, try original path
              if (!importChunk) {
                importChunk = Object.values(bundle).find(
                  (chunk: any) => chunk.type === 'chunk' && chunk.fileName === matchInfo.importPath
                ) as any;
              }
              
              if (importChunk) {
                const importPathFull = resolve(outDir, importPath);
                if (existsSync(importPathFull)) {
                  let importCode = readFileSync(importPathFull, 'utf-8');
                  
                  // Recursively inline imports from the imported chunk
                  importCode = inlineImports(importCode, visited);
                  
                  // Determine the import variable name
                  const varName = matchInfo.importName.trim() || 't';
                  
                  // Handle default exports: export default ... or export{default:...} or export{w as default}
                  // First, handle export{w as default, ...} or export{...w as default...} pattern
                  const exportAsDefaultRegex = /export\s*\{([^}]+)\}/g;
                  let exportMatch;
                  let defaultExportValue: string | null = null;
                  
                  const allExportMatches = [...importCode.matchAll(exportAsDefaultRegex)];
                  for (const exportMatch of allExportMatches) {
                    const exportContent = exportMatch[1];
                    // Look for "w as default" or "something as default"
                    const asDefaultMatch = exportContent.match(/(\w+)\s+as\s+default/);
                    if (asDefaultMatch) {
                      defaultExportValue = asDefaultMatch[1];
                      // Remove the export statement
                      importCode = importCode.replace(exportMatch[0], '');
                      break; // Found default export, stop looking
                    }
                  }
                  
                  // Handle export{default:value} pattern
                  const exportDefaultObjRegex = /export\s*\{\s*default\s*:\s*([^}]+)\s*\}/g;
                  exportMatch = exportDefaultObjRegex.exec(importCode);
                  if (exportMatch && !defaultExportValue) {
                    defaultExportValue = exportMatch[1].trim();
                    importCode = importCode.replace(exportDefaultObjRegex, '');
                  }
                  
                  // Handle export default value pattern
                  const exportDefaultRegex = /export\s+default\s+([^;]+);?/g;
                  exportMatch = exportDefaultRegex.exec(importCode);
                  if (exportMatch && !defaultExportValue) {
                    defaultExportValue = exportMatch[1].trim();
                    importCode = importCode.replace(exportDefaultRegex, '');
                  }
                  
                  // If we found a default export value, check if we need to assign it
                  // If the import name matches the export name, the variable is already defined
                  // in the prepended code, so we don't need to add another assignment
                  
                  // First, check if the variable is already declared in the imported code
                  const varAlreadyDeclared = new RegExp(`(?:const|let|var)\\s+${varName}\\s*=`).test(importCode);
                  
                  if (defaultExportValue && defaultExportValue !== varName && !varAlreadyDeclared) {
                    importCode += `\nconst ${varName} = ${defaultExportValue};`;
                  } else if (!defaultExportValue && !varAlreadyDeclared) {
                    // If no default export found, check if the code ends with a variable assignment
                    // Try to find the last const/let/var declaration before export
                    const lastVarMatch = importCode.match(/(?:const|let|var)\s+(\w+)\s*=[^;]+;?\s*(?:export|$)/);
                    if (lastVarMatch) {
                      const foundVar = lastVarMatch[1];
                      if (foundVar !== varName) {
                        importCode += `\nconst ${varName} = ${foundVar};`;
                      }
                    } else {
                      console.warn(`No default export found in ${importPath}, code may not work correctly`);
                    }
                  }
                  // If defaultExportValue === varName or varAlreadyDeclared, the variable is already defined, no assignment needed
                  
                  // Remove other export statements
                  importCode = importCode.replace(/export\s+\{[^}]+\}/g, '');
                  importCode = importCode.replace(/export\s+const\s+/g, 'const ');
                  importCode = importCode.replace(/export\s+let\s+/g, 'let ');
                  importCode = importCode.replace(/export\s+var\s+/g, 'var ');
                  importCode = importCode.replace(/export\s+function\s+/g, 'function ');
                  importCode = importCode.replace(/export\s+class\s+/g, 'class ');
                  
                  // Remove require() calls that don't work in browser contexts
                  // Replace require('webextension-polyfill') with null since browser API is native
                  importCode = importCode.replace(/const\s+\w+\s*=\s*require\s*\(\s*['"]webextension-polyfill['"]\s*\)/g, 'const browserPolyfill = null');
                  importCode = importCode.replace(/const\s+\w+\s*=\s*require\s*\(\s*['"]webextension-polyfill['"]\s*\)/g, 'const polyfill = null');
                  
                  // Remove the import statement first
                  result = result.replace(matchInfo.fullMatch, '');
                  
                  // Prepend the imported code (must be before the code that uses it)
                  // The imported code should define the variable that was imported
                  result = importCode + '\n' + result;
                } else {
                  // File doesn't exist, just remove the import
                  result = result.replace(matchInfo.fullMatch, '');
                }
              } else {
                // Chunk not found in bundle, just remove the import
                result = result.replace(matchInfo.fullMatch, '');
              }
            }
            
            return result;
          };
          
          // Inline all imports
          const originalSize = backgroundCode.length;
          backgroundCode = inlineImports(backgroundCode, new Set());
          
          // Remove require() calls that don't work in browser contexts (Firefox/Chrome)
          // These are fallbacks that aren't needed since browser APIs are native
          // Replace: const varName = require('webextension-polyfill') with: const varName = null
          // This preserves the variable name so subsequent checks work correctly
          backgroundCode = backgroundCode.replace(/const\s+(\w+)\s*=\s*require\s*\(\s*['"]webextension-polyfill['"]\s*\)/g, (match, varName) => {
            return `const ${varName} = null; // require() not available in browser context`;
          });
          // Also replace standalone require() calls
          backgroundCode = backgroundCode.replace(/require\s*\(\s*['"]webextension-polyfill['"]\s*\)/g, 'null');
          
          // Fix any variable name mismatches (browserPolyfill vs polyfill)
          // If we see a check for a variable that was set to null, make sure the names match
          backgroundCode = backgroundCode.replace(/const\s+browserPolyfill\s*=\s*null[^;]*;\s*if\s*\(\s*polyfill\s*&&/g, 'const polyfill = null; if (polyfill &&');
          
          // Add debug logging for Firefox to help troubleshoot
          if (TARGET_BROWSER === 'firefox') {
            // Add a log at the start to confirm script is loading
            backgroundCode = 'console.log("[PingPong] Background script loading...");\n' + backgroundCode;
            // Add a log after platformAPI is initialized
            backgroundCode = backgroundCode.replace(
              /const platformAPI = getPlatformAPI\(\);[\s;]*/,
              'const platformAPI = getPlatformAPI();\nconsole.log("[PingPong] Platform API initialized:", typeof platformAPI.action);\nconsole.log("[PingPong] Platform detected:", detectPlatform());\nconsole.log("[PingPong] platformAPI.action.onClicked type:", typeof platformAPI.action.onClicked);\n'
            );
            // Add a log when registering the click handler
            backgroundCode = backgroundCode.replace(
              /platformAPI\.action\.onClicked\(handleIconClick\);[\s]*/,
              'const removeListener = platformAPI.action.onClicked(handleIconClick);\nconsole.log("[PingPong] Browser action listener registered:", typeof removeListener === "function");\n'
            );
            // Add logging to check browserAction availability
            backgroundCode = backgroundCode.replace(
              /const actionAPI = \(\(_a = this\.browserAPI\) == null \? void 0 : _a\.browserAction\) \|\| \(\(_b = this\.browserAPI\) == null \? void 0 : _b\.action\);[\s]*if \(!actionAPI \|\| !actionAPI\.onClicked\)/,
              'console.log("[PingPong] onClicked called, browserAPI:", !!this.browserAPI, "type:", typeof this.browserAPI);\n        const actionAPI = ((_a = this.browserAPI) == null ? void 0 : _a.browserAction) || ((_b = this.browserAPI) == null ? void 0 : _b.action);\n        console.log("[PingPong] Action API check:", "hasBrowserAPI:", !!this.browserAPI, "hasBrowserAction:", !!(this.browserAPI && this.browserAPI.browserAction), "hasAction:", !!(this.browserAPI && this.browserAPI.action), "actionAPI:", !!actionAPI);\n        if (!actionAPI || !actionAPI.onClicked)'
            );
            // Add log right before calling onClicked
            backgroundCode = backgroundCode.replace(
              /const removeListener = platformAPI\.action\.onClicked\(handleIconClick\);[\s]*console\.log\("\[PingPong\] Browser action listener registered:"/,
              'console.log("[PingPong] About to register browser action listener...");\nconst removeListener = platformAPI.action.onClicked(handleIconClick);\nconsole.log("[PingPong] Browser action listener registered:"'
            );
            // Add logging inside the click handler to see if it's being called
            backgroundCode = backgroundCode.replace(
              /const handleIconClick = \(\) => \{[\s]*const extensionUrl = platformAPI\.runtime\.getURL\(/,
              'const handleIconClick = () => {\n  console.log("[PingPong] Icon clicked!");\n  const extensionUrl = platformAPI.runtime.getURL('
            );
            // Add logging after tabs.create to see if it succeeds
            backgroundCode = backgroundCode.replace(
              /platformAPI\.tabs\.create\(\{ url: extensionUrl \}\);[\s]*\};/,
              'platformAPI.tabs.create({ url: extensionUrl }).then(() => {\n    console.log("[PingPong] Tab created successfully");\n  }).catch((error) => {\n    console.error("[PingPong] Failed to create tab:", error);\n  });\n};'
            );
          }
          
          const newSize = backgroundCode.length;
          
          // Write the inlined code back
          writeFileSync(backgroundPath, backgroundCode, 'utf-8');
          
          if (newSize > originalSize) {
            console.log(`✓ Inlined background script dependencies (${originalSize} → ${newSize} bytes)`);
          }
        } catch (error) {
          console.error('Error inlining background script:', error);
        }
      }
    }
  };
}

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
    bundleBackgroundScript(),
    copyManifestAndAssets(),
    generateHtml()
  ],
  
  build: {
    outDir: `../builds/${TARGET_BROWSER}`,
    emptyOutDir: true,
    // Don't minify background script - it needs to be readable for service worker debugging
    // and our inlining plugin works better with unminified code
    minify: false, // Disable minification for now to fix service worker issues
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
        chunkFileNames: (chunkInfo) => {
          // For Chrome service workers, we need to inline everything
          // Create separate chunks only for the app, not background
          if (TARGET_BROWSER === 'chrome' && chunkInfo.isEntry && chunkInfo.name === 'background') {
            // This shouldn't happen if we inline properly, but just in case
            return 'background.js';
          }
          return 'vendors.js';
        },
        assetFileNames: (assetInfo) => {
          // CSS files should be in the root for easier reference
          if (assetInfo.name && assetInfo.name.endsWith('.css')) {
            return '[name][extname]';
          }
          return 'assets/[name][extname]';
        },
        // Inline all dynamic imports for background script (Chrome service workers)
        manualChunks: (id, { getModuleInfo }) => {
          // Check if this is the background entry or its dependencies
          const moduleInfo = getModuleInfo(id);
          if (moduleInfo) {
            // Check if this module is imported by background
            const isBackgroundEntry = id.includes('background/background');
            const isImportedByBackground = isBackgroundEntry || 
              (moduleInfo.importers && moduleInfo.importers.some((importer: string) => 
                importer.includes('background/') || 
                importer.includes('background.ts')
              ));
            
            // Also check if this is a dependency of background (like platformAPI)
            const isPlatformAPI = id.includes('utils/platformAPI');
            
            // For background script and its direct dependencies, don't create chunks
            if (isBackgroundEntry || (isImportedByBackground && !id.includes('pages/'))) {
              return null; // Inline - don't create separate chunk
            }
            
            // For platformAPI if it's only used by background, inline it
            if (isPlatformAPI && isImportedByBackground) {
              // Check if it's also used by app
              const isUsedByApp = moduleInfo.importers && moduleInfo.importers.some((importer: string) => 
                importer.includes('pages/') || importer.includes('components/')
              );
              if (!isUsedByApp) {
                return null; // Inline if only used by background
              }
            }
          }
          
          // For app dependencies, create vendor chunks
          if (id.includes('node_modules')) {
            return 'vendors';
          }
          
          return null; // Default: inline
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
      // Force browser entry point for pingpong-fetch
      'pingpong-fetch': resolve(__dirname, '../packages/fetch/dist/browser.js')
    },
    conditions: ['browser']
  },
  
  css: {
    postcss: './postcss.config.cjs'
  },
  
  // Optimize dependencies
  optimizeDeps: {
    exclude: ['undici'],
    esbuildOptions: {
      conditions: ['browser']
    }
  }
});

