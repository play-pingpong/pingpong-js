// vite.config.ext.mts
import { defineConfig } from "file:///Users/devendrapratapsingh/personal/pingpong-extension/node_modules/vite/dist/node/index.js";
import react from "file:///Users/devendrapratapsingh/personal/pingpong-extension/node_modules/@vitejs/plugin-react/dist/index.js";
import { resolve } from "path";
import { copyFileSync, mkdirSync, existsSync, readFileSync, writeFileSync } from "fs";
import { readdirSync } from "fs";
var __vite_injected_original_dirname = "/Users/devendrapratapsingh/personal/pingpong-extension/extension";
var TARGET_BROWSER = process.env.TARGET_BROWSER || "chrome";
var IS_PRODUCTION = process.env.NODE_ENV === "production";
console.log(`Building for: ${TARGET_BROWSER}`);
function bundleBackgroundScript() {
  return {
    name: "bundle-background-script",
    writeBundle(options, bundle) {
      if (TARGET_BROWSER !== "chrome" && TARGET_BROWSER !== "firefox") return;
      const outDir = options.dir || resolve(__vite_injected_original_dirname, `builds/${TARGET_BROWSER}`);
      const backgroundChunk = Object.values(bundle).find(
        (chunk) => chunk.type === "chunk" && chunk.isEntry && chunk.name === "background"
      );
      if (!backgroundChunk) return;
      if (backgroundChunk.imports && backgroundChunk.imports.length > 0) {
        try {
          const backgroundPath = resolve(outDir, "background.js");
          let backgroundCode = readFileSync(backgroundPath, "utf-8");
          const inlineImports = (code, visited) => {
            const importRegex = /import\s*([^'"]*?)\s*from\s*['"]([^'"]+)['"];?\s*/g;
            let match;
            let result = code;
            const matches = [];
            while ((match = importRegex.exec(code)) !== null) {
              let importName = match[1].trim() || "default";
              const destructuredMatch = importName.match(/\{\s*\w+\s+as\s+(\w+)\s*\}/);
              if (destructuredMatch) {
                importName = destructuredMatch[1];
              } else if (importName.startsWith("{")) {
                const simpleDestructuredMatch = importName.match(/\{\s*(\w+)\s*\}/);
                if (simpleDestructuredMatch) {
                  importName = simpleDestructuredMatch[1];
                }
              }
              matches.push({
                fullMatch: match[0],
                importPath: match[2],
                importName
              });
            }
            for (const matchInfo of matches.reverse()) {
              let importPath = matchInfo.importPath;
              importPath = importPath.replace(/^\.\//, "");
              if (visited.has(importPath)) {
                result = result.replace(matchInfo.fullMatch, "");
                continue;
              }
              visited.add(importPath);
              let importChunk = Object.values(bundle).find(
                (chunk) => chunk.type === "chunk" && chunk.fileName === importPath
              );
              if (!importChunk) {
                importChunk = Object.values(bundle).find(
                  (chunk) => chunk.type === "chunk" && chunk.fileName === `./${importPath}`
                );
              }
              if (!importChunk) {
                importChunk = Object.values(bundle).find(
                  (chunk) => chunk.type === "chunk" && chunk.fileName === matchInfo.importPath
                );
              }
              if (importChunk) {
                const importPathFull = resolve(outDir, importPath);
                if (existsSync(importPathFull)) {
                  let importCode = readFileSync(importPathFull, "utf-8");
                  importCode = inlineImports(importCode, visited);
                  const varName = matchInfo.importName.trim() || "t";
                  const exportAsDefaultRegex = /export\s*\{([^}]+)\}/g;
                  let exportMatch;
                  let defaultExportValue = null;
                  const allExportMatches = [...importCode.matchAll(exportAsDefaultRegex)];
                  for (const exportMatch2 of allExportMatches) {
                    const exportContent = exportMatch2[1];
                    const asDefaultMatch = exportContent.match(/(\w+)\s+as\s+default/);
                    if (asDefaultMatch) {
                      defaultExportValue = asDefaultMatch[1];
                      importCode = importCode.replace(exportMatch2[0], "");
                      break;
                    }
                  }
                  const exportDefaultObjRegex = /export\s*\{\s*default\s*:\s*([^}]+)\s*\}/g;
                  exportMatch = exportDefaultObjRegex.exec(importCode);
                  if (exportMatch && !defaultExportValue) {
                    defaultExportValue = exportMatch[1].trim();
                    importCode = importCode.replace(exportDefaultObjRegex, "");
                  }
                  const exportDefaultRegex = /export\s+default\s+([^;]+);?/g;
                  exportMatch = exportDefaultRegex.exec(importCode);
                  if (exportMatch && !defaultExportValue) {
                    defaultExportValue = exportMatch[1].trim();
                    importCode = importCode.replace(exportDefaultRegex, "");
                  }
                  const varAlreadyDeclared = new RegExp(`(?:const|let|var)\\s+${varName}\\s*=`).test(importCode);
                  if (defaultExportValue && defaultExportValue !== varName && !varAlreadyDeclared) {
                    importCode += `
const ${varName} = ${defaultExportValue};`;
                  } else if (!defaultExportValue && !varAlreadyDeclared) {
                    const lastVarMatch = importCode.match(/(?:const|let|var)\s+(\w+)\s*=[^;]+;?\s*(?:export|$)/);
                    if (lastVarMatch) {
                      const foundVar = lastVarMatch[1];
                      if (foundVar !== varName) {
                        importCode += `
const ${varName} = ${foundVar};`;
                      }
                    } else {
                      console.warn(`No default export found in ${importPath}, code may not work correctly`);
                    }
                  }
                  importCode = importCode.replace(/export\s+\{[^}]+\}/g, "");
                  importCode = importCode.replace(/export\s+const\s+/g, "const ");
                  importCode = importCode.replace(/export\s+let\s+/g, "let ");
                  importCode = importCode.replace(/export\s+var\s+/g, "var ");
                  importCode = importCode.replace(/export\s+function\s+/g, "function ");
                  importCode = importCode.replace(/export\s+class\s+/g, "class ");
                  importCode = importCode.replace(/const\s+\w+\s*=\s*require\s*\(\s*['"]webextension-polyfill['"]\s*\)/g, "const browserPolyfill = null");
                  importCode = importCode.replace(/const\s+\w+\s*=\s*require\s*\(\s*['"]webextension-polyfill['"]\s*\)/g, "const polyfill = null");
                  result = result.replace(matchInfo.fullMatch, "");
                  result = importCode + "\n" + result;
                } else {
                  result = result.replace(matchInfo.fullMatch, "");
                }
              } else {
                result = result.replace(matchInfo.fullMatch, "");
              }
            }
            return result;
          };
          const originalSize = backgroundCode.length;
          backgroundCode = inlineImports(backgroundCode, /* @__PURE__ */ new Set());
          backgroundCode = backgroundCode.replace(/const\s+(\w+)\s*=\s*require\s*\(\s*['"]webextension-polyfill['"]\s*\)/g, (match, varName) => {
            return `const ${varName} = null; // require() not available in browser context`;
          });
          backgroundCode = backgroundCode.replace(/require\s*\(\s*['"]webextension-polyfill['"]\s*\)/g, "null");
          backgroundCode = backgroundCode.replace(/const\s+browserPolyfill\s*=\s*null[^;]*;\s*if\s*\(\s*polyfill\s*&&/g, "const polyfill = null; if (polyfill &&");
          if (TARGET_BROWSER === "firefox") {
            backgroundCode = 'console.log("[PingPong] Background script loading...");\n' + backgroundCode;
            backgroundCode = backgroundCode.replace(
              /const platformAPI = getPlatformAPI\(\);[\s;]*/,
              'const platformAPI = getPlatformAPI();\nconsole.log("[PingPong] Platform API initialized:", typeof platformAPI.action);\nconsole.log("[PingPong] Platform detected:", detectPlatform());\nconsole.log("[PingPong] platformAPI.action.onClicked type:", typeof platformAPI.action.onClicked);\n'
            );
            backgroundCode = backgroundCode.replace(
              /platformAPI\.action\.onClicked\(handleIconClick\);[\s]*/,
              'const removeListener = platformAPI.action.onClicked(handleIconClick);\nconsole.log("[PingPong] Browser action listener registered:", typeof removeListener === "function");\n'
            );
            backgroundCode = backgroundCode.replace(
              /const actionAPI = \(\(_a = this\.browserAPI\) == null \? void 0 : _a\.browserAction\) \|\| \(\(_b = this\.browserAPI\) == null \? void 0 : _b\.action\);[\s]*if \(!actionAPI \|\| !actionAPI\.onClicked\)/,
              'console.log("[PingPong] onClicked called, browserAPI:", !!this.browserAPI, "type:", typeof this.browserAPI);\n        const actionAPI = ((_a = this.browserAPI) == null ? void 0 : _a.browserAction) || ((_b = this.browserAPI) == null ? void 0 : _b.action);\n        console.log("[PingPong] Action API check:", "hasBrowserAPI:", !!this.browserAPI, "hasBrowserAction:", !!(this.browserAPI && this.browserAPI.browserAction), "hasAction:", !!(this.browserAPI && this.browserAPI.action), "actionAPI:", !!actionAPI);\n        if (!actionAPI || !actionAPI.onClicked)'
            );
            backgroundCode = backgroundCode.replace(
              /const removeListener = platformAPI\.action\.onClicked\(handleIconClick\);[\s]*console\.log\("\[PingPong\] Browser action listener registered:"/,
              'console.log("[PingPong] About to register browser action listener...");\nconst removeListener = platformAPI.action.onClicked(handleIconClick);\nconsole.log("[PingPong] Browser action listener registered:"'
            );
            backgroundCode = backgroundCode.replace(
              /const handleIconClick = \(\) => \{[\s]*const extensionUrl = platformAPI\.runtime\.getURL\(/,
              'const handleIconClick = () => {\n  console.log("[PingPong] Icon clicked!");\n  const extensionUrl = platformAPI.runtime.getURL('
            );
            backgroundCode = backgroundCode.replace(
              /platformAPI\.tabs\.create\(\{ url: extensionUrl \}\);[\s]*\};/,
              'platformAPI.tabs.create({ url: extensionUrl }).then(() => {\n    console.log("[PingPong] Tab created successfully");\n  }).catch((error) => {\n    console.error("[PingPong] Failed to create tab:", error);\n  });\n};'
            );
          }
          const newSize = backgroundCode.length;
          writeFileSync(backgroundPath, backgroundCode, "utf-8");
          if (newSize > originalSize) {
            console.log(`\u2713 Inlined background script dependencies (${originalSize} \u2192 ${newSize} bytes)`);
          }
        } catch (error) {
          console.error("Error inlining background script:", error);
        }
      }
    }
  };
}
function copyManifestAndAssets() {
  return {
    name: "copy-manifest-and-assets",
    closeBundle() {
      const outDir = resolve(__vite_injected_original_dirname, `../builds/${TARGET_BROWSER}`);
      const manifestSrc = resolve(__vite_injected_original_dirname, `manifests/${TARGET_BROWSER}-manifest.json`);
      const manifestDest = resolve(outDir, "manifest.json");
      copyFileSync(manifestSrc, manifestDest);
      const iconsSrc = resolve(__vite_injected_original_dirname, "assets/icons");
      const iconsDest = resolve(outDir, "icons");
      if (!existsSync(iconsDest)) {
        mkdirSync(iconsDest, { recursive: true });
      }
      const iconFiles = readdirSync(iconsSrc);
      iconFiles.forEach((file) => {
        copyFileSync(
          resolve(iconsSrc, file),
          resolve(iconsDest, file)
        );
      });
    }
  };
}
function generateHtml() {
  let cssFileName = null;
  return {
    name: "generate-html",
    writeBundle(options, bundle) {
      const outDir = options.dir || resolve(__vite_injected_original_dirname, `../builds/${TARGET_BROWSER}`);
      try {
        const files = readdirSync(outDir);
        const cssFile = files.find((f) => f.endsWith(".css"));
        if (cssFile) {
          cssFileName = cssFile;
        }
      } catch (e) {
      }
    },
    closeBundle() {
      const outDir = resolve(__vite_injected_original_dirname, `../builds/${TARGET_BROWSER}`);
      if (!cssFileName) {
        try {
          const files = readdirSync(outDir);
          const cssFile = files.find((f) => f.endsWith(".css"));
          if (cssFile) {
            cssFileName = cssFile;
          }
        } catch (e) {
          console.warn("Could not find CSS file:", e);
        }
      }
      const htmlTemplate = readFileSync(resolve(__vite_injected_original_dirname, "assets/index.html"), "utf-8");
      let html = htmlTemplate;
      if (cssFileName) {
        html = html.replace(
          "</head>",
          `  <link rel="stylesheet" href="./${cssFileName}">
</head>`
        );
      }
      html = html.replace(
        "</body>",
        '  <script type="module" src="./app.js"></script>\n</body>'
      );
      writeFileSync(resolve(outDir, "index.html"), html);
    }
  };
}
var vite_config_ext_default = defineConfig({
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
    minify: false,
    // Disable minification for now to fix service worker issues
    sourcemap: !IS_PRODUCTION,
    rollupOptions: {
      input: {
        background: resolve(__vite_injected_original_dirname, "background/background.ts"),
        app: resolve(__vite_injected_original_dirname, "pages/index.tsx")
      },
      output: {
        entryFileNames: "[name].js",
        chunkFileNames: (chunkInfo) => {
          if (TARGET_BROWSER === "chrome" && chunkInfo.isEntry && chunkInfo.name === "background") {
            return "background.js";
          }
          return "vendors.js";
        },
        assetFileNames: (assetInfo) => {
          if (assetInfo.name && assetInfo.name.endsWith(".css")) {
            return "[name][extname]";
          }
          return "assets/[name][extname]";
        },
        // Inline all dynamic imports for background script (Chrome service workers)
        manualChunks: (id, { getModuleInfo }) => {
          const moduleInfo = getModuleInfo(id);
          if (moduleInfo) {
            const isBackgroundEntry = id.includes("background/background");
            const isImportedByBackground = isBackgroundEntry || moduleInfo.importers && moduleInfo.importers.some(
              (importer) => importer.includes("background/") || importer.includes("background.ts")
            );
            const isPlatformAPI = id.includes("utils/platformAPI");
            if (isBackgroundEntry || isImportedByBackground && !id.includes("pages/")) {
              return null;
            }
            if (isPlatformAPI && isImportedByBackground) {
              const isUsedByApp = moduleInfo.importers && moduleInfo.importers.some(
                (importer) => importer.includes("pages/") || importer.includes("components/")
              );
              if (!isUsedByApp) {
                return null;
              }
            }
          }
          if (id.includes("node_modules")) {
            return "vendors";
          }
          return null;
        }
      }
    },
    // Code splitting configuration
    chunkSizeWarningLimit: 1e3
  },
  resolve: {
    extensions: [".ts", ".tsx", ".js", ".jsx"],
    alias: {
      "@": resolve(__vite_injected_original_dirname, "."),
      "@components": resolve(__vite_injected_original_dirname, "components"),
      "@pages": resolve(__vite_injected_original_dirname, "pages"),
      "@lib": resolve(__vite_injected_original_dirname, "lib"),
      // Force browser entry point for @pingpong/fetch
      "@pingpong/fetch": resolve(__vite_injected_original_dirname, "../packages/fetch/dist/browser.js")
    }
  },
  define: {
    // Exclude Node.js-only dependencies
    "undici": "undefined"
  },
  css: {
    postcss: "./postcss.config.cjs"
  },
  // Optimize dependencies
  optimizeDeps: {
    exclude: ["undici"]
  }
});
export {
  vite_config_ext_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcuZXh0Lm10cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiY29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2Rpcm5hbWUgPSBcIi9Vc2Vycy9kZXZlbmRyYXByYXRhcHNpbmdoL3BlcnNvbmFsL3Bpbmdwb25nLWV4dGVuc2lvbi9leHRlbnNpb25cIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZmlsZW5hbWUgPSBcIi9Vc2Vycy9kZXZlbmRyYXByYXRhcHNpbmdoL3BlcnNvbmFsL3Bpbmdwb25nLWV4dGVuc2lvbi9leHRlbnNpb24vdml0ZS5jb25maWcuZXh0Lm10c1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9pbXBvcnRfbWV0YV91cmwgPSBcImZpbGU6Ly8vVXNlcnMvZGV2ZW5kcmFwcmF0YXBzaW5naC9wZXJzb25hbC9waW5ncG9uZy1leHRlbnNpb24vZXh0ZW5zaW9uL3ZpdGUuY29uZmlnLmV4dC5tdHNcIjtpbXBvcnQgeyBkZWZpbmVDb25maWcgfSBmcm9tICd2aXRlJztcbmltcG9ydCByZWFjdCBmcm9tICdAdml0ZWpzL3BsdWdpbi1yZWFjdCc7XG5pbXBvcnQgeyByZXNvbHZlIH0gZnJvbSAncGF0aCc7XG5pbXBvcnQgeyBjb3B5RmlsZVN5bmMsIG1rZGlyU3luYywgZXhpc3RzU3luYywgcmVhZEZpbGVTeW5jLCB3cml0ZUZpbGVTeW5jIH0gZnJvbSAnZnMnO1xuaW1wb3J0IHsgcmVhZGRpclN5bmMgfSBmcm9tICdmcyc7XG5cbi8vIEdldCBidWlsZCB0YXJnZXQgZnJvbSBlbnZpcm9ubWVudCB2YXJpYWJsZSAoY2hyb21lIG9yIGZpcmVmb3gpXG5jb25zdCBUQVJHRVRfQlJPV1NFUiA9IHByb2Nlc3MuZW52LlRBUkdFVF9CUk9XU0VSIHx8ICdjaHJvbWUnO1xuY29uc3QgSVNfUFJPRFVDVElPTiA9IHByb2Nlc3MuZW52Lk5PREVfRU5WID09PSAncHJvZHVjdGlvbic7XG5cbmNvbnNvbGUubG9nKGBCdWlsZGluZyBmb3I6ICR7VEFSR0VUX0JST1dTRVJ9YCk7XG5cbi8vIFBsdWdpbiB0byBlbnN1cmUgYmFja2dyb3VuZCBzY3JpcHQgaXMgYnVuZGxlZCBhcyBhIHNpbmdsZSBmaWxlIChubyBFUzYgaW1wb3J0cylcbmZ1bmN0aW9uIGJ1bmRsZUJhY2tncm91bmRTY3JpcHQoKSB7XG4gIHJldHVybiB7XG4gICAgbmFtZTogJ2J1bmRsZS1iYWNrZ3JvdW5kLXNjcmlwdCcsXG4gICAgd3JpdGVCdW5kbGUob3B0aW9ucywgYnVuZGxlKSB7XG4gICAgICAvLyBQcm9jZXNzIGZvciBib3RoIENocm9tZSAoc2VydmljZSB3b3JrZXJzKSBhbmQgRmlyZWZveCAoYmFja2dyb3VuZCBzY3JpcHRzKVxuICAgICAgLy8gQm90aCBuZWVkIHRvIGJlIHNpbmdsZSBmaWxlcyB3aXRob3V0IEVTNiBpbXBvcnRzXG4gICAgICBpZiAoVEFSR0VUX0JST1dTRVIgIT09ICdjaHJvbWUnICYmIFRBUkdFVF9CUk9XU0VSICE9PSAnZmlyZWZveCcpIHJldHVybjtcbiAgICAgIFxuICAgICAgY29uc3Qgb3V0RGlyID0gb3B0aW9ucy5kaXIgfHwgcmVzb2x2ZShfX2Rpcm5hbWUsIGBidWlsZHMvJHtUQVJHRVRfQlJPV1NFUn1gKTtcbiAgICAgIGNvbnN0IGJhY2tncm91bmRDaHVuayA9IE9iamVjdC52YWx1ZXMoYnVuZGxlKS5maW5kKFxuICAgICAgICAoY2h1bms6IGFueSkgPT4gY2h1bmsudHlwZSA9PT0gJ2NodW5rJyAmJiBjaHVuay5pc0VudHJ5ICYmIGNodW5rLm5hbWUgPT09ICdiYWNrZ3JvdW5kJ1xuICAgICAgKSBhcyBhbnk7XG4gICAgICBcbiAgICAgIGlmICghYmFja2dyb3VuZENodW5rKSByZXR1cm47XG4gICAgICBcbiAgICAgIC8vIElmIGJhY2tncm91bmQgaGFzIGltcG9ydHMsIGlubGluZSB0aGVtXG4gICAgICBpZiAoYmFja2dyb3VuZENodW5rLmltcG9ydHMgJiYgYmFja2dyb3VuZENodW5rLmltcG9ydHMubGVuZ3RoID4gMCkge1xuICAgICAgICB0cnkge1xuICAgICAgICAgIGNvbnN0IGJhY2tncm91bmRQYXRoID0gcmVzb2x2ZShvdXREaXIsICdiYWNrZ3JvdW5kLmpzJyk7XG4gICAgICAgICAgbGV0IGJhY2tncm91bmRDb2RlID0gcmVhZEZpbGVTeW5jKGJhY2tncm91bmRQYXRoLCAndXRmLTgnKTtcbiAgICAgICAgICBcbiAgICAgICAgICAvLyBJbmxpbmUgZWFjaCBpbXBvcnQgcmVjdXJzaXZlbHlcbiAgICAgICAgICBjb25zdCBpbmxpbmVJbXBvcnRzID0gKGNvZGU6IHN0cmluZywgdmlzaXRlZDogU2V0PHN0cmluZz4pOiBzdHJpbmcgPT4ge1xuICAgICAgICAgICAgLy8gRmluZCBhbGwgaW1wb3J0IHN0YXRlbWVudHMgKGhhbmRsZXMgYm90aCBmb3JtYXR0ZWQgYW5kIG1pbmlmaWVkKVxuICAgICAgICAgICAgLy8gTWF0Y2g6IGltcG9ydCAuLi4gZnJvbSBcIi4vcGF0aFwiIG9yIGltcG9ydC4uLmZyb21cIi4vcGF0aFwiIG9yIGltcG9ydCB0IGZyb21cIi4vcGF0aFwiXG4gICAgICAgICAgICBjb25zdCBpbXBvcnRSZWdleCA9IC9pbXBvcnRcXHMqKFteJ1wiXSo/KVxccypmcm9tXFxzKlsnXCJdKFteJ1wiXSspWydcIl07P1xccyovZztcbiAgICAgICAgICAgIGxldCBtYXRjaDtcbiAgICAgICAgICAgIGxldCByZXN1bHQgPSBjb2RlO1xuICAgICAgICAgICAgY29uc3QgbWF0Y2hlczogQXJyYXk8e2Z1bGxNYXRjaDogc3RyaW5nLCBpbXBvcnRQYXRoOiBzdHJpbmcsIGltcG9ydE5hbWU6IHN0cmluZ30+ID0gW107XG4gICAgICAgICAgICBcbiAgICAgICAgICAgIC8vIENvbGxlY3QgYWxsIG1hdGNoZXMgZmlyc3RcbiAgICAgICAgICAgIHdoaWxlICgobWF0Y2ggPSBpbXBvcnRSZWdleC5leGVjKGNvZGUpKSAhPT0gbnVsbCkge1xuICAgICAgICAgICAgICBsZXQgaW1wb3J0TmFtZSA9IG1hdGNoWzFdLnRyaW0oKSB8fCAnZGVmYXVsdCc7XG4gICAgICAgICAgICAgIFxuICAgICAgICAgICAgICAvLyBIYW5kbGUgZGVzdHJ1Y3R1cmVkIGltcG9ydHMgbGlrZSBcIntwIGFzIHBsYXRmb3JtQVBJfVwiIG9yIFwieyBkZWZhdWx0IGFzIHBsYXRmb3JtQVBJIH1cIlxuICAgICAgICAgICAgICAvLyBFeHRyYWN0IHRoZSBmaW5hbCBuYW1lICh3aGF0IHRoZSB2YXJpYWJsZSB3aWxsIGJlIGNhbGxlZClcbiAgICAgICAgICAgICAgY29uc3QgZGVzdHJ1Y3R1cmVkTWF0Y2ggPSBpbXBvcnROYW1lLm1hdGNoKC9cXHtcXHMqXFx3K1xccythc1xccysoXFx3KylcXHMqXFx9Lyk7XG4gICAgICAgICAgICAgIGlmIChkZXN0cnVjdHVyZWRNYXRjaCkge1xuICAgICAgICAgICAgICAgIGltcG9ydE5hbWUgPSBkZXN0cnVjdHVyZWRNYXRjaFsxXTsgLy8gVXNlIHRoZSBhbGlhc2VkIG5hbWVcbiAgICAgICAgICAgICAgfSBlbHNlIGlmIChpbXBvcnROYW1lLnN0YXJ0c1dpdGgoJ3snKSkge1xuICAgICAgICAgICAgICAgIC8vIEhhbmRsZSB7bmFtZX0gd2l0aG91dCBhbGlhc1xuICAgICAgICAgICAgICAgIGNvbnN0IHNpbXBsZURlc3RydWN0dXJlZE1hdGNoID0gaW1wb3J0TmFtZS5tYXRjaCgvXFx7XFxzKihcXHcrKVxccypcXH0vKTtcbiAgICAgICAgICAgICAgICBpZiAoc2ltcGxlRGVzdHJ1Y3R1cmVkTWF0Y2gpIHtcbiAgICAgICAgICAgICAgICAgIGltcG9ydE5hbWUgPSBzaW1wbGVEZXN0cnVjdHVyZWRNYXRjaFsxXTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgXG4gICAgICAgICAgICAgIG1hdGNoZXMucHVzaCh7XG4gICAgICAgICAgICAgICAgZnVsbE1hdGNoOiBtYXRjaFswXSxcbiAgICAgICAgICAgICAgICBpbXBvcnRQYXRoOiBtYXRjaFsyXSxcbiAgICAgICAgICAgICAgICBpbXBvcnROYW1lOiBpbXBvcnROYW1lXG4gICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgXG4gICAgICAgICAgICAvLyBQcm9jZXNzIG1hdGNoZXMgaW4gcmV2ZXJzZSBvcmRlciB0byBtYWludGFpbiBzdHJpbmcgcG9zaXRpb25zXG4gICAgICAgICAgICBmb3IgKGNvbnN0IG1hdGNoSW5mbyBvZiBtYXRjaGVzLnJldmVyc2UoKSkge1xuICAgICAgICAgICAgICBsZXQgaW1wb3J0UGF0aCA9IG1hdGNoSW5mby5pbXBvcnRQYXRoO1xuICAgICAgICAgICAgICBcbiAgICAgICAgICAgICAgLy8gTm9ybWFsaXplIGltcG9ydCBwYXRoIChyZW1vdmUgLi8gcHJlZml4IGFuZCByZXNvbHZlIHJlbGF0aXZlIHBhdGhzKVxuICAgICAgICAgICAgICBpbXBvcnRQYXRoID0gaW1wb3J0UGF0aC5yZXBsYWNlKC9eXFwuXFwvLywgJycpOyAvLyBSZW1vdmUgLi8gcHJlZml4XG4gICAgICAgICAgICAgIFxuICAgICAgICAgICAgICBpZiAodmlzaXRlZC5oYXMoaW1wb3J0UGF0aCkpIHtcbiAgICAgICAgICAgICAgICAvLyBSZW1vdmUgZHVwbGljYXRlIGltcG9ydFxuICAgICAgICAgICAgICAgIHJlc3VsdCA9IHJlc3VsdC5yZXBsYWNlKG1hdGNoSW5mby5mdWxsTWF0Y2gsICcnKTtcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICB2aXNpdGVkLmFkZChpbXBvcnRQYXRoKTtcbiAgICAgICAgICAgICAgXG4gICAgICAgICAgICAgIC8vIEZpbmQgdGhlIGNodW5rIGZpbGUgKHRyeSBib3RoIG5vcm1hbGl6ZWQgYW5kIG9yaWdpbmFsIHBhdGhzKVxuICAgICAgICAgICAgICBsZXQgaW1wb3J0Q2h1bmsgPSBPYmplY3QudmFsdWVzKGJ1bmRsZSkuZmluZChcbiAgICAgICAgICAgICAgICAoY2h1bms6IGFueSkgPT4gY2h1bmsudHlwZSA9PT0gJ2NodW5rJyAmJiBjaHVuay5maWxlTmFtZSA9PT0gaW1wb3J0UGF0aFxuICAgICAgICAgICAgICApIGFzIGFueTtcbiAgICAgICAgICAgICAgXG4gICAgICAgICAgICAgIC8vIElmIG5vdCBmb3VuZCwgdHJ5IHdpdGggLi8gcHJlZml4XG4gICAgICAgICAgICAgIGlmICghaW1wb3J0Q2h1bmspIHtcbiAgICAgICAgICAgICAgICBpbXBvcnRDaHVuayA9IE9iamVjdC52YWx1ZXMoYnVuZGxlKS5maW5kKFxuICAgICAgICAgICAgICAgICAgKGNodW5rOiBhbnkpID0+IGNodW5rLnR5cGUgPT09ICdjaHVuaycgJiYgY2h1bmsuZmlsZU5hbWUgPT09IGAuLyR7aW1wb3J0UGF0aH1gXG4gICAgICAgICAgICAgICAgKSBhcyBhbnk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgXG4gICAgICAgICAgICAgIC8vIElmIHN0aWxsIG5vdCBmb3VuZCwgdHJ5IG9yaWdpbmFsIHBhdGhcbiAgICAgICAgICAgICAgaWYgKCFpbXBvcnRDaHVuaykge1xuICAgICAgICAgICAgICAgIGltcG9ydENodW5rID0gT2JqZWN0LnZhbHVlcyhidW5kbGUpLmZpbmQoXG4gICAgICAgICAgICAgICAgICAoY2h1bms6IGFueSkgPT4gY2h1bmsudHlwZSA9PT0gJ2NodW5rJyAmJiBjaHVuay5maWxlTmFtZSA9PT0gbWF0Y2hJbmZvLmltcG9ydFBhdGhcbiAgICAgICAgICAgICAgICApIGFzIGFueTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICBcbiAgICAgICAgICAgICAgaWYgKGltcG9ydENodW5rKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgaW1wb3J0UGF0aEZ1bGwgPSByZXNvbHZlKG91dERpciwgaW1wb3J0UGF0aCk7XG4gICAgICAgICAgICAgICAgaWYgKGV4aXN0c1N5bmMoaW1wb3J0UGF0aEZ1bGwpKSB7XG4gICAgICAgICAgICAgICAgICBsZXQgaW1wb3J0Q29kZSA9IHJlYWRGaWxlU3luYyhpbXBvcnRQYXRoRnVsbCwgJ3V0Zi04Jyk7XG4gICAgICAgICAgICAgICAgICBcbiAgICAgICAgICAgICAgICAgIC8vIFJlY3Vyc2l2ZWx5IGlubGluZSBpbXBvcnRzIGZyb20gdGhlIGltcG9ydGVkIGNodW5rXG4gICAgICAgICAgICAgICAgICBpbXBvcnRDb2RlID0gaW5saW5lSW1wb3J0cyhpbXBvcnRDb2RlLCB2aXNpdGVkKTtcbiAgICAgICAgICAgICAgICAgIFxuICAgICAgICAgICAgICAgICAgLy8gRGV0ZXJtaW5lIHRoZSBpbXBvcnQgdmFyaWFibGUgbmFtZVxuICAgICAgICAgICAgICAgICAgY29uc3QgdmFyTmFtZSA9IG1hdGNoSW5mby5pbXBvcnROYW1lLnRyaW0oKSB8fCAndCc7XG4gICAgICAgICAgICAgICAgICBcbiAgICAgICAgICAgICAgICAgIC8vIEhhbmRsZSBkZWZhdWx0IGV4cG9ydHM6IGV4cG9ydCBkZWZhdWx0IC4uLiBvciBleHBvcnR7ZGVmYXVsdDouLi59IG9yIGV4cG9ydHt3IGFzIGRlZmF1bHR9XG4gICAgICAgICAgICAgICAgICAvLyBGaXJzdCwgaGFuZGxlIGV4cG9ydHt3IGFzIGRlZmF1bHQsIC4uLn0gb3IgZXhwb3J0ey4uLncgYXMgZGVmYXVsdC4uLn0gcGF0dGVyblxuICAgICAgICAgICAgICAgICAgY29uc3QgZXhwb3J0QXNEZWZhdWx0UmVnZXggPSAvZXhwb3J0XFxzKlxceyhbXn1dKylcXH0vZztcbiAgICAgICAgICAgICAgICAgIGxldCBleHBvcnRNYXRjaDtcbiAgICAgICAgICAgICAgICAgIGxldCBkZWZhdWx0RXhwb3J0VmFsdWU6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICAgICAgICAgICAgICAgICAgXG4gICAgICAgICAgICAgICAgICBjb25zdCBhbGxFeHBvcnRNYXRjaGVzID0gWy4uLmltcG9ydENvZGUubWF0Y2hBbGwoZXhwb3J0QXNEZWZhdWx0UmVnZXgpXTtcbiAgICAgICAgICAgICAgICAgIGZvciAoY29uc3QgZXhwb3J0TWF0Y2ggb2YgYWxsRXhwb3J0TWF0Y2hlcykge1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBleHBvcnRDb250ZW50ID0gZXhwb3J0TWF0Y2hbMV07XG4gICAgICAgICAgICAgICAgICAgIC8vIExvb2sgZm9yIFwidyBhcyBkZWZhdWx0XCIgb3IgXCJzb21ldGhpbmcgYXMgZGVmYXVsdFwiXG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGFzRGVmYXVsdE1hdGNoID0gZXhwb3J0Q29udGVudC5tYXRjaCgvKFxcdyspXFxzK2FzXFxzK2RlZmF1bHQvKTtcbiAgICAgICAgICAgICAgICAgICAgaWYgKGFzRGVmYXVsdE1hdGNoKSB7XG4gICAgICAgICAgICAgICAgICAgICAgZGVmYXVsdEV4cG9ydFZhbHVlID0gYXNEZWZhdWx0TWF0Y2hbMV07XG4gICAgICAgICAgICAgICAgICAgICAgLy8gUmVtb3ZlIHRoZSBleHBvcnQgc3RhdGVtZW50XG4gICAgICAgICAgICAgICAgICAgICAgaW1wb3J0Q29kZSA9IGltcG9ydENvZGUucmVwbGFjZShleHBvcnRNYXRjaFswXSwgJycpO1xuICAgICAgICAgICAgICAgICAgICAgIGJyZWFrOyAvLyBGb3VuZCBkZWZhdWx0IGV4cG9ydCwgc3RvcCBsb29raW5nXG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgIFxuICAgICAgICAgICAgICAgICAgLy8gSGFuZGxlIGV4cG9ydHtkZWZhdWx0OnZhbHVlfSBwYXR0ZXJuXG4gICAgICAgICAgICAgICAgICBjb25zdCBleHBvcnREZWZhdWx0T2JqUmVnZXggPSAvZXhwb3J0XFxzKlxce1xccypkZWZhdWx0XFxzKjpcXHMqKFtefV0rKVxccypcXH0vZztcbiAgICAgICAgICAgICAgICAgIGV4cG9ydE1hdGNoID0gZXhwb3J0RGVmYXVsdE9ialJlZ2V4LmV4ZWMoaW1wb3J0Q29kZSk7XG4gICAgICAgICAgICAgICAgICBpZiAoZXhwb3J0TWF0Y2ggJiYgIWRlZmF1bHRFeHBvcnRWYWx1ZSkge1xuICAgICAgICAgICAgICAgICAgICBkZWZhdWx0RXhwb3J0VmFsdWUgPSBleHBvcnRNYXRjaFsxXS50cmltKCk7XG4gICAgICAgICAgICAgICAgICAgIGltcG9ydENvZGUgPSBpbXBvcnRDb2RlLnJlcGxhY2UoZXhwb3J0RGVmYXVsdE9ialJlZ2V4LCAnJyk7XG4gICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICBcbiAgICAgICAgICAgICAgICAgIC8vIEhhbmRsZSBleHBvcnQgZGVmYXVsdCB2YWx1ZSBwYXR0ZXJuXG4gICAgICAgICAgICAgICAgICBjb25zdCBleHBvcnREZWZhdWx0UmVnZXggPSAvZXhwb3J0XFxzK2RlZmF1bHRcXHMrKFteO10rKTs/L2c7XG4gICAgICAgICAgICAgICAgICBleHBvcnRNYXRjaCA9IGV4cG9ydERlZmF1bHRSZWdleC5leGVjKGltcG9ydENvZGUpO1xuICAgICAgICAgICAgICAgICAgaWYgKGV4cG9ydE1hdGNoICYmICFkZWZhdWx0RXhwb3J0VmFsdWUpIHtcbiAgICAgICAgICAgICAgICAgICAgZGVmYXVsdEV4cG9ydFZhbHVlID0gZXhwb3J0TWF0Y2hbMV0udHJpbSgpO1xuICAgICAgICAgICAgICAgICAgICBpbXBvcnRDb2RlID0gaW1wb3J0Q29kZS5yZXBsYWNlKGV4cG9ydERlZmF1bHRSZWdleCwgJycpO1xuICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgXG4gICAgICAgICAgICAgICAgICAvLyBJZiB3ZSBmb3VuZCBhIGRlZmF1bHQgZXhwb3J0IHZhbHVlLCBjaGVjayBpZiB3ZSBuZWVkIHRvIGFzc2lnbiBpdFxuICAgICAgICAgICAgICAgICAgLy8gSWYgdGhlIGltcG9ydCBuYW1lIG1hdGNoZXMgdGhlIGV4cG9ydCBuYW1lLCB0aGUgdmFyaWFibGUgaXMgYWxyZWFkeSBkZWZpbmVkXG4gICAgICAgICAgICAgICAgICAvLyBpbiB0aGUgcHJlcGVuZGVkIGNvZGUsIHNvIHdlIGRvbid0IG5lZWQgdG8gYWRkIGFub3RoZXIgYXNzaWdubWVudFxuICAgICAgICAgICAgICAgICAgXG4gICAgICAgICAgICAgICAgICAvLyBGaXJzdCwgY2hlY2sgaWYgdGhlIHZhcmlhYmxlIGlzIGFscmVhZHkgZGVjbGFyZWQgaW4gdGhlIGltcG9ydGVkIGNvZGVcbiAgICAgICAgICAgICAgICAgIGNvbnN0IHZhckFscmVhZHlEZWNsYXJlZCA9IG5ldyBSZWdFeHAoYCg/OmNvbnN0fGxldHx2YXIpXFxcXHMrJHt2YXJOYW1lfVxcXFxzKj1gKS50ZXN0KGltcG9ydENvZGUpO1xuICAgICAgICAgICAgICAgICAgXG4gICAgICAgICAgICAgICAgICBpZiAoZGVmYXVsdEV4cG9ydFZhbHVlICYmIGRlZmF1bHRFeHBvcnRWYWx1ZSAhPT0gdmFyTmFtZSAmJiAhdmFyQWxyZWFkeURlY2xhcmVkKSB7XG4gICAgICAgICAgICAgICAgICAgIGltcG9ydENvZGUgKz0gYFxcbmNvbnN0ICR7dmFyTmFtZX0gPSAke2RlZmF1bHRFeHBvcnRWYWx1ZX07YDtcbiAgICAgICAgICAgICAgICAgIH0gZWxzZSBpZiAoIWRlZmF1bHRFeHBvcnRWYWx1ZSAmJiAhdmFyQWxyZWFkeURlY2xhcmVkKSB7XG4gICAgICAgICAgICAgICAgICAgIC8vIElmIG5vIGRlZmF1bHQgZXhwb3J0IGZvdW5kLCBjaGVjayBpZiB0aGUgY29kZSBlbmRzIHdpdGggYSB2YXJpYWJsZSBhc3NpZ25tZW50XG4gICAgICAgICAgICAgICAgICAgIC8vIFRyeSB0byBmaW5kIHRoZSBsYXN0IGNvbnN0L2xldC92YXIgZGVjbGFyYXRpb24gYmVmb3JlIGV4cG9ydFxuICAgICAgICAgICAgICAgICAgICBjb25zdCBsYXN0VmFyTWF0Y2ggPSBpbXBvcnRDb2RlLm1hdGNoKC8oPzpjb25zdHxsZXR8dmFyKVxccysoXFx3KylcXHMqPVteO10rOz9cXHMqKD86ZXhwb3J0fCQpLyk7XG4gICAgICAgICAgICAgICAgICAgIGlmIChsYXN0VmFyTWF0Y2gpIHtcbiAgICAgICAgICAgICAgICAgICAgICBjb25zdCBmb3VuZFZhciA9IGxhc3RWYXJNYXRjaFsxXTtcbiAgICAgICAgICAgICAgICAgICAgICBpZiAoZm91bmRWYXIgIT09IHZhck5hbWUpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIGltcG9ydENvZGUgKz0gYFxcbmNvbnN0ICR7dmFyTmFtZX0gPSAke2ZvdW5kVmFyfTtgO1xuICAgICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgICAgICBjb25zb2xlLndhcm4oYE5vIGRlZmF1bHQgZXhwb3J0IGZvdW5kIGluICR7aW1wb3J0UGF0aH0sIGNvZGUgbWF5IG5vdCB3b3JrIGNvcnJlY3RseWApO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgICAvLyBJZiBkZWZhdWx0RXhwb3J0VmFsdWUgPT09IHZhck5hbWUgb3IgdmFyQWxyZWFkeURlY2xhcmVkLCB0aGUgdmFyaWFibGUgaXMgYWxyZWFkeSBkZWZpbmVkLCBubyBhc3NpZ25tZW50IG5lZWRlZFxuICAgICAgICAgICAgICAgICAgXG4gICAgICAgICAgICAgICAgICAvLyBSZW1vdmUgb3RoZXIgZXhwb3J0IHN0YXRlbWVudHNcbiAgICAgICAgICAgICAgICAgIGltcG9ydENvZGUgPSBpbXBvcnRDb2RlLnJlcGxhY2UoL2V4cG9ydFxccytcXHtbXn1dK1xcfS9nLCAnJyk7XG4gICAgICAgICAgICAgICAgICBpbXBvcnRDb2RlID0gaW1wb3J0Q29kZS5yZXBsYWNlKC9leHBvcnRcXHMrY29uc3RcXHMrL2csICdjb25zdCAnKTtcbiAgICAgICAgICAgICAgICAgIGltcG9ydENvZGUgPSBpbXBvcnRDb2RlLnJlcGxhY2UoL2V4cG9ydFxccytsZXRcXHMrL2csICdsZXQgJyk7XG4gICAgICAgICAgICAgICAgICBpbXBvcnRDb2RlID0gaW1wb3J0Q29kZS5yZXBsYWNlKC9leHBvcnRcXHMrdmFyXFxzKy9nLCAndmFyICcpO1xuICAgICAgICAgICAgICAgICAgaW1wb3J0Q29kZSA9IGltcG9ydENvZGUucmVwbGFjZSgvZXhwb3J0XFxzK2Z1bmN0aW9uXFxzKy9nLCAnZnVuY3Rpb24gJyk7XG4gICAgICAgICAgICAgICAgICBpbXBvcnRDb2RlID0gaW1wb3J0Q29kZS5yZXBsYWNlKC9leHBvcnRcXHMrY2xhc3NcXHMrL2csICdjbGFzcyAnKTtcbiAgICAgICAgICAgICAgICAgIFxuICAgICAgICAgICAgICAgICAgLy8gUmVtb3ZlIHJlcXVpcmUoKSBjYWxscyB0aGF0IGRvbid0IHdvcmsgaW4gYnJvd3NlciBjb250ZXh0c1xuICAgICAgICAgICAgICAgICAgLy8gUmVwbGFjZSByZXF1aXJlKCd3ZWJleHRlbnNpb24tcG9seWZpbGwnKSB3aXRoIG51bGwgc2luY2UgYnJvd3NlciBBUEkgaXMgbmF0aXZlXG4gICAgICAgICAgICAgICAgICBpbXBvcnRDb2RlID0gaW1wb3J0Q29kZS5yZXBsYWNlKC9jb25zdFxccytcXHcrXFxzKj1cXHMqcmVxdWlyZVxccypcXChcXHMqWydcIl13ZWJleHRlbnNpb24tcG9seWZpbGxbJ1wiXVxccypcXCkvZywgJ2NvbnN0IGJyb3dzZXJQb2x5ZmlsbCA9IG51bGwnKTtcbiAgICAgICAgICAgICAgICAgIGltcG9ydENvZGUgPSBpbXBvcnRDb2RlLnJlcGxhY2UoL2NvbnN0XFxzK1xcdytcXHMqPVxccypyZXF1aXJlXFxzKlxcKFxccypbJ1wiXXdlYmV4dGVuc2lvbi1wb2x5ZmlsbFsnXCJdXFxzKlxcKS9nLCAnY29uc3QgcG9seWZpbGwgPSBudWxsJyk7XG4gICAgICAgICAgICAgICAgICBcbiAgICAgICAgICAgICAgICAgIC8vIFJlbW92ZSB0aGUgaW1wb3J0IHN0YXRlbWVudCBmaXJzdFxuICAgICAgICAgICAgICAgICAgcmVzdWx0ID0gcmVzdWx0LnJlcGxhY2UobWF0Y2hJbmZvLmZ1bGxNYXRjaCwgJycpO1xuICAgICAgICAgICAgICAgICAgXG4gICAgICAgICAgICAgICAgICAvLyBQcmVwZW5kIHRoZSBpbXBvcnRlZCBjb2RlIChtdXN0IGJlIGJlZm9yZSB0aGUgY29kZSB0aGF0IHVzZXMgaXQpXG4gICAgICAgICAgICAgICAgICAvLyBUaGUgaW1wb3J0ZWQgY29kZSBzaG91bGQgZGVmaW5lIHRoZSB2YXJpYWJsZSB0aGF0IHdhcyBpbXBvcnRlZFxuICAgICAgICAgICAgICAgICAgcmVzdWx0ID0gaW1wb3J0Q29kZSArICdcXG4nICsgcmVzdWx0O1xuICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAvLyBGaWxlIGRvZXNuJ3QgZXhpc3QsIGp1c3QgcmVtb3ZlIHRoZSBpbXBvcnRcbiAgICAgICAgICAgICAgICAgIHJlc3VsdCA9IHJlc3VsdC5yZXBsYWNlKG1hdGNoSW5mby5mdWxsTWF0Y2gsICcnKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgLy8gQ2h1bmsgbm90IGZvdW5kIGluIGJ1bmRsZSwganVzdCByZW1vdmUgdGhlIGltcG9ydFxuICAgICAgICAgICAgICAgIHJlc3VsdCA9IHJlc3VsdC5yZXBsYWNlKG1hdGNoSW5mby5mdWxsTWF0Y2gsICcnKTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgXG4gICAgICAgICAgICByZXR1cm4gcmVzdWx0O1xuICAgICAgICAgIH07XG4gICAgICAgICAgXG4gICAgICAgICAgLy8gSW5saW5lIGFsbCBpbXBvcnRzXG4gICAgICAgICAgY29uc3Qgb3JpZ2luYWxTaXplID0gYmFja2dyb3VuZENvZGUubGVuZ3RoO1xuICAgICAgICAgIGJhY2tncm91bmRDb2RlID0gaW5saW5lSW1wb3J0cyhiYWNrZ3JvdW5kQ29kZSwgbmV3IFNldCgpKTtcbiAgICAgICAgICBcbiAgICAgICAgICAvLyBSZW1vdmUgcmVxdWlyZSgpIGNhbGxzIHRoYXQgZG9uJ3Qgd29yayBpbiBicm93c2VyIGNvbnRleHRzIChGaXJlZm94L0Nocm9tZSlcbiAgICAgICAgICAvLyBUaGVzZSBhcmUgZmFsbGJhY2tzIHRoYXQgYXJlbid0IG5lZWRlZCBzaW5jZSBicm93c2VyIEFQSXMgYXJlIG5hdGl2ZVxuICAgICAgICAgIC8vIFJlcGxhY2U6IGNvbnN0IHZhck5hbWUgPSByZXF1aXJlKCd3ZWJleHRlbnNpb24tcG9seWZpbGwnKSB3aXRoOiBjb25zdCB2YXJOYW1lID0gbnVsbFxuICAgICAgICAgIC8vIFRoaXMgcHJlc2VydmVzIHRoZSB2YXJpYWJsZSBuYW1lIHNvIHN1YnNlcXVlbnQgY2hlY2tzIHdvcmsgY29ycmVjdGx5XG4gICAgICAgICAgYmFja2dyb3VuZENvZGUgPSBiYWNrZ3JvdW5kQ29kZS5yZXBsYWNlKC9jb25zdFxccysoXFx3KylcXHMqPVxccypyZXF1aXJlXFxzKlxcKFxccypbJ1wiXXdlYmV4dGVuc2lvbi1wb2x5ZmlsbFsnXCJdXFxzKlxcKS9nLCAobWF0Y2gsIHZhck5hbWUpID0+IHtcbiAgICAgICAgICAgIHJldHVybiBgY29uc3QgJHt2YXJOYW1lfSA9IG51bGw7IC8vIHJlcXVpcmUoKSBub3QgYXZhaWxhYmxlIGluIGJyb3dzZXIgY29udGV4dGA7XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgLy8gQWxzbyByZXBsYWNlIHN0YW5kYWxvbmUgcmVxdWlyZSgpIGNhbGxzXG4gICAgICAgICAgYmFja2dyb3VuZENvZGUgPSBiYWNrZ3JvdW5kQ29kZS5yZXBsYWNlKC9yZXF1aXJlXFxzKlxcKFxccypbJ1wiXXdlYmV4dGVuc2lvbi1wb2x5ZmlsbFsnXCJdXFxzKlxcKS9nLCAnbnVsbCcpO1xuICAgICAgICAgIFxuICAgICAgICAgIC8vIEZpeCBhbnkgdmFyaWFibGUgbmFtZSBtaXNtYXRjaGVzIChicm93c2VyUG9seWZpbGwgdnMgcG9seWZpbGwpXG4gICAgICAgICAgLy8gSWYgd2Ugc2VlIGEgY2hlY2sgZm9yIGEgdmFyaWFibGUgdGhhdCB3YXMgc2V0IHRvIG51bGwsIG1ha2Ugc3VyZSB0aGUgbmFtZXMgbWF0Y2hcbiAgICAgICAgICBiYWNrZ3JvdW5kQ29kZSA9IGJhY2tncm91bmRDb2RlLnJlcGxhY2UoL2NvbnN0XFxzK2Jyb3dzZXJQb2x5ZmlsbFxccyo9XFxzKm51bGxbXjtdKjtcXHMqaWZcXHMqXFwoXFxzKnBvbHlmaWxsXFxzKiYmL2csICdjb25zdCBwb2x5ZmlsbCA9IG51bGw7IGlmIChwb2x5ZmlsbCAmJicpO1xuICAgICAgICAgIFxuICAgICAgICAgIC8vIEFkZCBkZWJ1ZyBsb2dnaW5nIGZvciBGaXJlZm94IHRvIGhlbHAgdHJvdWJsZXNob290XG4gICAgICAgICAgaWYgKFRBUkdFVF9CUk9XU0VSID09PSAnZmlyZWZveCcpIHtcbiAgICAgICAgICAgIC8vIEFkZCBhIGxvZyBhdCB0aGUgc3RhcnQgdG8gY29uZmlybSBzY3JpcHQgaXMgbG9hZGluZ1xuICAgICAgICAgICAgYmFja2dyb3VuZENvZGUgPSAnY29uc29sZS5sb2coXCJbUGluZ1BvbmddIEJhY2tncm91bmQgc2NyaXB0IGxvYWRpbmcuLi5cIik7XFxuJyArIGJhY2tncm91bmRDb2RlO1xuICAgICAgICAgICAgLy8gQWRkIGEgbG9nIGFmdGVyIHBsYXRmb3JtQVBJIGlzIGluaXRpYWxpemVkXG4gICAgICAgICAgICBiYWNrZ3JvdW5kQ29kZSA9IGJhY2tncm91bmRDb2RlLnJlcGxhY2UoXG4gICAgICAgICAgICAgIC9jb25zdCBwbGF0Zm9ybUFQSSA9IGdldFBsYXRmb3JtQVBJXFwoXFwpO1tcXHM7XSovLFxuICAgICAgICAgICAgICAnY29uc3QgcGxhdGZvcm1BUEkgPSBnZXRQbGF0Zm9ybUFQSSgpO1xcbmNvbnNvbGUubG9nKFwiW1BpbmdQb25nXSBQbGF0Zm9ybSBBUEkgaW5pdGlhbGl6ZWQ6XCIsIHR5cGVvZiBwbGF0Zm9ybUFQSS5hY3Rpb24pO1xcbmNvbnNvbGUubG9nKFwiW1BpbmdQb25nXSBQbGF0Zm9ybSBkZXRlY3RlZDpcIiwgZGV0ZWN0UGxhdGZvcm0oKSk7XFxuY29uc29sZS5sb2coXCJbUGluZ1BvbmddIHBsYXRmb3JtQVBJLmFjdGlvbi5vbkNsaWNrZWQgdHlwZTpcIiwgdHlwZW9mIHBsYXRmb3JtQVBJLmFjdGlvbi5vbkNsaWNrZWQpO1xcbidcbiAgICAgICAgICAgICk7XG4gICAgICAgICAgICAvLyBBZGQgYSBsb2cgd2hlbiByZWdpc3RlcmluZyB0aGUgY2xpY2sgaGFuZGxlclxuICAgICAgICAgICAgYmFja2dyb3VuZENvZGUgPSBiYWNrZ3JvdW5kQ29kZS5yZXBsYWNlKFxuICAgICAgICAgICAgICAvcGxhdGZvcm1BUElcXC5hY3Rpb25cXC5vbkNsaWNrZWRcXChoYW5kbGVJY29uQ2xpY2tcXCk7W1xcc10qLyxcbiAgICAgICAgICAgICAgJ2NvbnN0IHJlbW92ZUxpc3RlbmVyID0gcGxhdGZvcm1BUEkuYWN0aW9uLm9uQ2xpY2tlZChoYW5kbGVJY29uQ2xpY2spO1xcbmNvbnNvbGUubG9nKFwiW1BpbmdQb25nXSBCcm93c2VyIGFjdGlvbiBsaXN0ZW5lciByZWdpc3RlcmVkOlwiLCB0eXBlb2YgcmVtb3ZlTGlzdGVuZXIgPT09IFwiZnVuY3Rpb25cIik7XFxuJ1xuICAgICAgICAgICAgKTtcbiAgICAgICAgICAgIC8vIEFkZCBsb2dnaW5nIHRvIGNoZWNrIGJyb3dzZXJBY3Rpb24gYXZhaWxhYmlsaXR5XG4gICAgICAgICAgICBiYWNrZ3JvdW5kQ29kZSA9IGJhY2tncm91bmRDb2RlLnJlcGxhY2UoXG4gICAgICAgICAgICAgIC9jb25zdCBhY3Rpb25BUEkgPSBcXChcXChfYSA9IHRoaXNcXC5icm93c2VyQVBJXFwpID09IG51bGwgXFw/IHZvaWQgMCA6IF9hXFwuYnJvd3NlckFjdGlvblxcKSBcXHxcXHwgXFwoXFwoX2IgPSB0aGlzXFwuYnJvd3NlckFQSVxcKSA9PSBudWxsIFxcPyB2b2lkIDAgOiBfYlxcLmFjdGlvblxcKTtbXFxzXSppZiBcXCghYWN0aW9uQVBJIFxcfFxcfCAhYWN0aW9uQVBJXFwub25DbGlja2VkXFwpLyxcbiAgICAgICAgICAgICAgJ2NvbnNvbGUubG9nKFwiW1BpbmdQb25nXSBvbkNsaWNrZWQgY2FsbGVkLCBicm93c2VyQVBJOlwiLCAhIXRoaXMuYnJvd3NlckFQSSwgXCJ0eXBlOlwiLCB0eXBlb2YgdGhpcy5icm93c2VyQVBJKTtcXG4gICAgICAgIGNvbnN0IGFjdGlvbkFQSSA9ICgoX2EgPSB0aGlzLmJyb3dzZXJBUEkpID09IG51bGwgPyB2b2lkIDAgOiBfYS5icm93c2VyQWN0aW9uKSB8fCAoKF9iID0gdGhpcy5icm93c2VyQVBJKSA9PSBudWxsID8gdm9pZCAwIDogX2IuYWN0aW9uKTtcXG4gICAgICAgIGNvbnNvbGUubG9nKFwiW1BpbmdQb25nXSBBY3Rpb24gQVBJIGNoZWNrOlwiLCBcImhhc0Jyb3dzZXJBUEk6XCIsICEhdGhpcy5icm93c2VyQVBJLCBcImhhc0Jyb3dzZXJBY3Rpb246XCIsICEhKHRoaXMuYnJvd3NlckFQSSAmJiB0aGlzLmJyb3dzZXJBUEkuYnJvd3NlckFjdGlvbiksIFwiaGFzQWN0aW9uOlwiLCAhISh0aGlzLmJyb3dzZXJBUEkgJiYgdGhpcy5icm93c2VyQVBJLmFjdGlvbiksIFwiYWN0aW9uQVBJOlwiLCAhIWFjdGlvbkFQSSk7XFxuICAgICAgICBpZiAoIWFjdGlvbkFQSSB8fCAhYWN0aW9uQVBJLm9uQ2xpY2tlZCknXG4gICAgICAgICAgICApO1xuICAgICAgICAgICAgLy8gQWRkIGxvZyByaWdodCBiZWZvcmUgY2FsbGluZyBvbkNsaWNrZWRcbiAgICAgICAgICAgIGJhY2tncm91bmRDb2RlID0gYmFja2dyb3VuZENvZGUucmVwbGFjZShcbiAgICAgICAgICAgICAgL2NvbnN0IHJlbW92ZUxpc3RlbmVyID0gcGxhdGZvcm1BUElcXC5hY3Rpb25cXC5vbkNsaWNrZWRcXChoYW5kbGVJY29uQ2xpY2tcXCk7W1xcc10qY29uc29sZVxcLmxvZ1xcKFwiXFxbUGluZ1BvbmdcXF0gQnJvd3NlciBhY3Rpb24gbGlzdGVuZXIgcmVnaXN0ZXJlZDpcIi8sXG4gICAgICAgICAgICAgICdjb25zb2xlLmxvZyhcIltQaW5nUG9uZ10gQWJvdXQgdG8gcmVnaXN0ZXIgYnJvd3NlciBhY3Rpb24gbGlzdGVuZXIuLi5cIik7XFxuY29uc3QgcmVtb3ZlTGlzdGVuZXIgPSBwbGF0Zm9ybUFQSS5hY3Rpb24ub25DbGlja2VkKGhhbmRsZUljb25DbGljayk7XFxuY29uc29sZS5sb2coXCJbUGluZ1BvbmddIEJyb3dzZXIgYWN0aW9uIGxpc3RlbmVyIHJlZ2lzdGVyZWQ6XCInXG4gICAgICAgICAgICApO1xuICAgICAgICAgICAgLy8gQWRkIGxvZ2dpbmcgaW5zaWRlIHRoZSBjbGljayBoYW5kbGVyIHRvIHNlZSBpZiBpdCdzIGJlaW5nIGNhbGxlZFxuICAgICAgICAgICAgYmFja2dyb3VuZENvZGUgPSBiYWNrZ3JvdW5kQ29kZS5yZXBsYWNlKFxuICAgICAgICAgICAgICAvY29uc3QgaGFuZGxlSWNvbkNsaWNrID0gXFwoXFwpID0+IFxce1tcXHNdKmNvbnN0IGV4dGVuc2lvblVybCA9IHBsYXRmb3JtQVBJXFwucnVudGltZVxcLmdldFVSTFxcKC8sXG4gICAgICAgICAgICAgICdjb25zdCBoYW5kbGVJY29uQ2xpY2sgPSAoKSA9PiB7XFxuICBjb25zb2xlLmxvZyhcIltQaW5nUG9uZ10gSWNvbiBjbGlja2VkIVwiKTtcXG4gIGNvbnN0IGV4dGVuc2lvblVybCA9IHBsYXRmb3JtQVBJLnJ1bnRpbWUuZ2V0VVJMKCdcbiAgICAgICAgICAgICk7XG4gICAgICAgICAgICAvLyBBZGQgbG9nZ2luZyBhZnRlciB0YWJzLmNyZWF0ZSB0byBzZWUgaWYgaXQgc3VjY2VlZHNcbiAgICAgICAgICAgIGJhY2tncm91bmRDb2RlID0gYmFja2dyb3VuZENvZGUucmVwbGFjZShcbiAgICAgICAgICAgICAgL3BsYXRmb3JtQVBJXFwudGFic1xcLmNyZWF0ZVxcKFxceyB1cmw6IGV4dGVuc2lvblVybCBcXH1cXCk7W1xcc10qXFx9Oy8sXG4gICAgICAgICAgICAgICdwbGF0Zm9ybUFQSS50YWJzLmNyZWF0ZSh7IHVybDogZXh0ZW5zaW9uVXJsIH0pLnRoZW4oKCkgPT4ge1xcbiAgICBjb25zb2xlLmxvZyhcIltQaW5nUG9uZ10gVGFiIGNyZWF0ZWQgc3VjY2Vzc2Z1bGx5XCIpO1xcbiAgfSkuY2F0Y2goKGVycm9yKSA9PiB7XFxuICAgIGNvbnNvbGUuZXJyb3IoXCJbUGluZ1BvbmddIEZhaWxlZCB0byBjcmVhdGUgdGFiOlwiLCBlcnJvcik7XFxuICB9KTtcXG59OydcbiAgICAgICAgICAgICk7XG4gICAgICAgICAgfVxuICAgICAgICAgIFxuICAgICAgICAgIGNvbnN0IG5ld1NpemUgPSBiYWNrZ3JvdW5kQ29kZS5sZW5ndGg7XG4gICAgICAgICAgXG4gICAgICAgICAgLy8gV3JpdGUgdGhlIGlubGluZWQgY29kZSBiYWNrXG4gICAgICAgICAgd3JpdGVGaWxlU3luYyhiYWNrZ3JvdW5kUGF0aCwgYmFja2dyb3VuZENvZGUsICd1dGYtOCcpO1xuICAgICAgICAgIFxuICAgICAgICAgIGlmIChuZXdTaXplID4gb3JpZ2luYWxTaXplKSB7XG4gICAgICAgICAgICBjb25zb2xlLmxvZyhgXHUyNzEzIElubGluZWQgYmFja2dyb3VuZCBzY3JpcHQgZGVwZW5kZW5jaWVzICgke29yaWdpbmFsU2l6ZX0gXHUyMTkyICR7bmV3U2l6ZX0gYnl0ZXMpYCk7XG4gICAgICAgICAgfVxuICAgICAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgICAgIGNvbnNvbGUuZXJyb3IoJ0Vycm9yIGlubGluaW5nIGJhY2tncm91bmQgc2NyaXB0OicsIGVycm9yKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfTtcbn1cblxuLy8gUGx1Z2luIHRvIGNvcHkgbWFuaWZlc3QgYW5kIGljb25zXG5mdW5jdGlvbiBjb3B5TWFuaWZlc3RBbmRBc3NldHMoKSB7XG4gIHJldHVybiB7XG4gICAgbmFtZTogJ2NvcHktbWFuaWZlc3QtYW5kLWFzc2V0cycsXG4gICAgY2xvc2VCdW5kbGUoKSB7XG4gICAgICBjb25zdCBvdXREaXIgPSByZXNvbHZlKF9fZGlybmFtZSwgYC4uL2J1aWxkcy8ke1RBUkdFVF9CUk9XU0VSfWApO1xuICAgICAgXG4gICAgICAvLyBDb3B5IG1hbmlmZXN0XG4gICAgICBjb25zdCBtYW5pZmVzdFNyYyA9IHJlc29sdmUoX19kaXJuYW1lLCBgbWFuaWZlc3RzLyR7VEFSR0VUX0JST1dTRVJ9LW1hbmlmZXN0Lmpzb25gKTtcbiAgICAgIGNvbnN0IG1hbmlmZXN0RGVzdCA9IHJlc29sdmUob3V0RGlyLCAnbWFuaWZlc3QuanNvbicpO1xuICAgICAgY29weUZpbGVTeW5jKG1hbmlmZXN0U3JjLCBtYW5pZmVzdERlc3QpO1xuICAgICAgXG4gICAgICAvLyBDb3B5IGljb25zXG4gICAgICBjb25zdCBpY29uc1NyYyA9IHJlc29sdmUoX19kaXJuYW1lLCAnYXNzZXRzL2ljb25zJyk7XG4gICAgICBjb25zdCBpY29uc0Rlc3QgPSByZXNvbHZlKG91dERpciwgJ2ljb25zJyk7XG4gICAgICBcbiAgICAgIGlmICghZXhpc3RzU3luYyhpY29uc0Rlc3QpKSB7XG4gICAgICAgIG1rZGlyU3luYyhpY29uc0Rlc3QsIHsgcmVjdXJzaXZlOiB0cnVlIH0pO1xuICAgICAgfVxuICAgICAgXG4gICAgICBjb25zdCBpY29uRmlsZXMgPSByZWFkZGlyU3luYyhpY29uc1NyYyk7XG4gICAgICBpY29uRmlsZXMuZm9yRWFjaChmaWxlID0+IHtcbiAgICAgICAgY29weUZpbGVTeW5jKFxuICAgICAgICAgIHJlc29sdmUoaWNvbnNTcmMsIGZpbGUpLFxuICAgICAgICAgIHJlc29sdmUoaWNvbnNEZXN0LCBmaWxlKVxuICAgICAgICApO1xuICAgICAgfSk7XG4gICAgfVxuICB9O1xufVxuXG4vLyBQbHVnaW4gdG8gZ2VuZXJhdGUgSFRNTCBmaWxlIHdpdGggQ1NTIGFuZCBKUyByZWZlcmVuY2VzXG5mdW5jdGlvbiBnZW5lcmF0ZUh0bWwoKSB7XG4gIGxldCBjc3NGaWxlTmFtZTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIFxuICByZXR1cm4ge1xuICAgIG5hbWU6ICdnZW5lcmF0ZS1odG1sJyxcbiAgICB3cml0ZUJ1bmRsZShvcHRpb25zLCBidW5kbGUpIHtcbiAgICAgIC8vIEZpbmQgdGhlIENTUyBmaWxlIGluIHRoZSBidW5kbGUgYWZ0ZXIgaXQncyB3cml0dGVuXG4gICAgICBjb25zdCBvdXREaXIgPSBvcHRpb25zLmRpciB8fCByZXNvbHZlKF9fZGlybmFtZSwgYC4uL2J1aWxkcy8ke1RBUkdFVF9CUk9XU0VSfWApO1xuICAgICAgXG4gICAgICAvLyBMb29rIGZvciBDU1MgZmlsZXMgaW4gdGhlIG91dHB1dCBkaXJlY3RvcnlcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IGZpbGVzID0gcmVhZGRpclN5bmMob3V0RGlyKTtcbiAgICAgICAgY29uc3QgY3NzRmlsZSA9IGZpbGVzLmZpbmQoZiA9PiBmLmVuZHNXaXRoKCcuY3NzJykpO1xuICAgICAgICBpZiAoY3NzRmlsZSkge1xuICAgICAgICAgIGNzc0ZpbGVOYW1lID0gY3NzRmlsZTtcbiAgICAgICAgfVxuICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICAvLyBEaXJlY3RvcnkgbWlnaHQgbm90IGV4aXN0IHlldFxuICAgICAgfVxuICAgIH0sXG4gICAgY2xvc2VCdW5kbGUoKSB7XG4gICAgICBjb25zdCBvdXREaXIgPSByZXNvbHZlKF9fZGlybmFtZSwgYC4uL2J1aWxkcy8ke1RBUkdFVF9CUk9XU0VSfWApO1xuICAgICAgXG4gICAgICAvLyBUcnkgdG8gZmluZCBDU1MgZmlsZSBvbmUgbW9yZSB0aW1lXG4gICAgICBpZiAoIWNzc0ZpbGVOYW1lKSB7XG4gICAgICAgIHRyeSB7XG4gICAgICAgICAgY29uc3QgZmlsZXMgPSByZWFkZGlyU3luYyhvdXREaXIpO1xuICAgICAgICAgIGNvbnN0IGNzc0ZpbGUgPSBmaWxlcy5maW5kKGYgPT4gZi5lbmRzV2l0aCgnLmNzcycpKTtcbiAgICAgICAgICBpZiAoY3NzRmlsZSkge1xuICAgICAgICAgICAgY3NzRmlsZU5hbWUgPSBjc3NGaWxlO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICAgIGNvbnNvbGUud2FybignQ291bGQgbm90IGZpbmQgQ1NTIGZpbGU6JywgZSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIFxuICAgICAgY29uc3QgaHRtbFRlbXBsYXRlID0gcmVhZEZpbGVTeW5jKHJlc29sdmUoX19kaXJuYW1lLCAnYXNzZXRzL2luZGV4Lmh0bWwnKSwgJ3V0Zi04Jyk7XG4gICAgICBcbiAgICAgIC8vIEJ1aWxkIHRoZSBIVE1MIHdpdGggQ1NTIGFuZCBKUyByZWZlcmVuY2VzXG4gICAgICBsZXQgaHRtbCA9IGh0bWxUZW1wbGF0ZTtcbiAgICAgIFxuICAgICAgLy8gQWRkIENTUyBsaW5rIGlmIGl0IGV4aXN0c1xuICAgICAgaWYgKGNzc0ZpbGVOYW1lKSB7XG4gICAgICAgIGh0bWwgPSBodG1sLnJlcGxhY2UoXG4gICAgICAgICAgJzwvaGVhZD4nLFxuICAgICAgICAgIGAgIDxsaW5rIHJlbD1cInN0eWxlc2hlZXRcIiBocmVmPVwiLi8ke2Nzc0ZpbGVOYW1lfVwiPlxcbjwvaGVhZD5gXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgICBcbiAgICAgIC8vIEFkZCBzY3JpcHQgdGFnXG4gICAgICBodG1sID0gaHRtbC5yZXBsYWNlKFxuICAgICAgICAnPC9ib2R5PicsXG4gICAgICAgICcgIDxzY3JpcHQgdHlwZT1cIm1vZHVsZVwiIHNyYz1cIi4vYXBwLmpzXCI+PC9zY3JpcHQ+XFxuPC9ib2R5PidcbiAgICAgICk7XG4gICAgICBcbiAgICAgIHdyaXRlRmlsZVN5bmMocmVzb2x2ZShvdXREaXIsICdpbmRleC5odG1sJyksIGh0bWwpO1xuICAgIH1cbiAgfTtcbn1cblxuZXhwb3J0IGRlZmF1bHQgZGVmaW5lQ29uZmlnKHtcbiAgcGx1Z2luczogW1xuICAgIHJlYWN0KCksXG4gICAgYnVuZGxlQmFja2dyb3VuZFNjcmlwdCgpLFxuICAgIGNvcHlNYW5pZmVzdEFuZEFzc2V0cygpLFxuICAgIGdlbmVyYXRlSHRtbCgpXG4gIF0sXG4gIFxuICBidWlsZDoge1xuICAgIG91dERpcjogYC4uL2J1aWxkcy8ke1RBUkdFVF9CUk9XU0VSfWAsXG4gICAgZW1wdHlPdXREaXI6IHRydWUsXG4gICAgLy8gRG9uJ3QgbWluaWZ5IGJhY2tncm91bmQgc2NyaXB0IC0gaXQgbmVlZHMgdG8gYmUgcmVhZGFibGUgZm9yIHNlcnZpY2Ugd29ya2VyIGRlYnVnZ2luZ1xuICAgIC8vIGFuZCBvdXIgaW5saW5pbmcgcGx1Z2luIHdvcmtzIGJldHRlciB3aXRoIHVubWluaWZpZWQgY29kZVxuICAgIG1pbmlmeTogZmFsc2UsIC8vIERpc2FibGUgbWluaWZpY2F0aW9uIGZvciBub3cgdG8gZml4IHNlcnZpY2Ugd29ya2VyIGlzc3Vlc1xuICAgIHNvdXJjZW1hcDogIUlTX1BST0RVQ1RJT04sXG4gICAgXG4gICAgcm9sbHVwT3B0aW9uczoge1xuICAgICAgaW5wdXQ6IHtcbiAgICAgICAgYmFja2dyb3VuZDogcmVzb2x2ZShfX2Rpcm5hbWUsICdiYWNrZ3JvdW5kL2JhY2tncm91bmQudHMnKSxcbiAgICAgICAgYXBwOiByZXNvbHZlKF9fZGlybmFtZSwgJ3BhZ2VzL2luZGV4LnRzeCcpXG4gICAgICB9LFxuICAgICAgb3V0cHV0OiB7XG4gICAgICAgIGVudHJ5RmlsZU5hbWVzOiAnW25hbWVdLmpzJyxcbiAgICAgICAgY2h1bmtGaWxlTmFtZXM6IChjaHVua0luZm8pID0+IHtcbiAgICAgICAgICAvLyBGb3IgQ2hyb21lIHNlcnZpY2Ugd29ya2Vycywgd2UgbmVlZCB0byBpbmxpbmUgZXZlcnl0aGluZ1xuICAgICAgICAgIC8vIENyZWF0ZSBzZXBhcmF0ZSBjaHVua3Mgb25seSBmb3IgdGhlIGFwcCwgbm90IGJhY2tncm91bmRcbiAgICAgICAgICBpZiAoVEFSR0VUX0JST1dTRVIgPT09ICdjaHJvbWUnICYmIGNodW5rSW5mby5pc0VudHJ5ICYmIGNodW5rSW5mby5uYW1lID09PSAnYmFja2dyb3VuZCcpIHtcbiAgICAgICAgICAgIC8vIFRoaXMgc2hvdWxkbid0IGhhcHBlbiBpZiB3ZSBpbmxpbmUgcHJvcGVybHksIGJ1dCBqdXN0IGluIGNhc2VcbiAgICAgICAgICAgIHJldHVybiAnYmFja2dyb3VuZC5qcyc7XG4gICAgICAgICAgfVxuICAgICAgICAgIHJldHVybiAndmVuZG9ycy5qcyc7XG4gICAgICAgIH0sXG4gICAgICAgIGFzc2V0RmlsZU5hbWVzOiAoYXNzZXRJbmZvKSA9PiB7XG4gICAgICAgICAgLy8gQ1NTIGZpbGVzIHNob3VsZCBiZSBpbiB0aGUgcm9vdCBmb3IgZWFzaWVyIHJlZmVyZW5jZVxuICAgICAgICAgIGlmIChhc3NldEluZm8ubmFtZSAmJiBhc3NldEluZm8ubmFtZS5lbmRzV2l0aCgnLmNzcycpKSB7XG4gICAgICAgICAgICByZXR1cm4gJ1tuYW1lXVtleHRuYW1lXSc7XG4gICAgICAgICAgfVxuICAgICAgICAgIHJldHVybiAnYXNzZXRzL1tuYW1lXVtleHRuYW1lXSc7XG4gICAgICAgIH0sXG4gICAgICAgIC8vIElubGluZSBhbGwgZHluYW1pYyBpbXBvcnRzIGZvciBiYWNrZ3JvdW5kIHNjcmlwdCAoQ2hyb21lIHNlcnZpY2Ugd29ya2VycylcbiAgICAgICAgbWFudWFsQ2h1bmtzOiAoaWQsIHsgZ2V0TW9kdWxlSW5mbyB9KSA9PiB7XG4gICAgICAgICAgLy8gQ2hlY2sgaWYgdGhpcyBpcyB0aGUgYmFja2dyb3VuZCBlbnRyeSBvciBpdHMgZGVwZW5kZW5jaWVzXG4gICAgICAgICAgY29uc3QgbW9kdWxlSW5mbyA9IGdldE1vZHVsZUluZm8oaWQpO1xuICAgICAgICAgIGlmIChtb2R1bGVJbmZvKSB7XG4gICAgICAgICAgICAvLyBDaGVjayBpZiB0aGlzIG1vZHVsZSBpcyBpbXBvcnRlZCBieSBiYWNrZ3JvdW5kXG4gICAgICAgICAgICBjb25zdCBpc0JhY2tncm91bmRFbnRyeSA9IGlkLmluY2x1ZGVzKCdiYWNrZ3JvdW5kL2JhY2tncm91bmQnKTtcbiAgICAgICAgICAgIGNvbnN0IGlzSW1wb3J0ZWRCeUJhY2tncm91bmQgPSBpc0JhY2tncm91bmRFbnRyeSB8fCBcbiAgICAgICAgICAgICAgKG1vZHVsZUluZm8uaW1wb3J0ZXJzICYmIG1vZHVsZUluZm8uaW1wb3J0ZXJzLnNvbWUoKGltcG9ydGVyOiBzdHJpbmcpID0+IFxuICAgICAgICAgICAgICAgIGltcG9ydGVyLmluY2x1ZGVzKCdiYWNrZ3JvdW5kLycpIHx8IFxuICAgICAgICAgICAgICAgIGltcG9ydGVyLmluY2x1ZGVzKCdiYWNrZ3JvdW5kLnRzJylcbiAgICAgICAgICAgICAgKSk7XG4gICAgICAgICAgICBcbiAgICAgICAgICAgIC8vIEFsc28gY2hlY2sgaWYgdGhpcyBpcyBhIGRlcGVuZGVuY3kgb2YgYmFja2dyb3VuZCAobGlrZSBwbGF0Zm9ybUFQSSlcbiAgICAgICAgICAgIGNvbnN0IGlzUGxhdGZvcm1BUEkgPSBpZC5pbmNsdWRlcygndXRpbHMvcGxhdGZvcm1BUEknKTtcbiAgICAgICAgICAgIFxuICAgICAgICAgICAgLy8gRm9yIGJhY2tncm91bmQgc2NyaXB0IGFuZCBpdHMgZGlyZWN0IGRlcGVuZGVuY2llcywgZG9uJ3QgY3JlYXRlIGNodW5rc1xuICAgICAgICAgICAgaWYgKGlzQmFja2dyb3VuZEVudHJ5IHx8IChpc0ltcG9ydGVkQnlCYWNrZ3JvdW5kICYmICFpZC5pbmNsdWRlcygncGFnZXMvJykpKSB7XG4gICAgICAgICAgICAgIHJldHVybiBudWxsOyAvLyBJbmxpbmUgLSBkb24ndCBjcmVhdGUgc2VwYXJhdGUgY2h1bmtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIFxuICAgICAgICAgICAgLy8gRm9yIHBsYXRmb3JtQVBJIGlmIGl0J3Mgb25seSB1c2VkIGJ5IGJhY2tncm91bmQsIGlubGluZSBpdFxuICAgICAgICAgICAgaWYgKGlzUGxhdGZvcm1BUEkgJiYgaXNJbXBvcnRlZEJ5QmFja2dyb3VuZCkge1xuICAgICAgICAgICAgICAvLyBDaGVjayBpZiBpdCdzIGFsc28gdXNlZCBieSBhcHBcbiAgICAgICAgICAgICAgY29uc3QgaXNVc2VkQnlBcHAgPSBtb2R1bGVJbmZvLmltcG9ydGVycyAmJiBtb2R1bGVJbmZvLmltcG9ydGVycy5zb21lKChpbXBvcnRlcjogc3RyaW5nKSA9PiBcbiAgICAgICAgICAgICAgICBpbXBvcnRlci5pbmNsdWRlcygncGFnZXMvJykgfHwgaW1wb3J0ZXIuaW5jbHVkZXMoJ2NvbXBvbmVudHMvJylcbiAgICAgICAgICAgICAgKTtcbiAgICAgICAgICAgICAgaWYgKCFpc1VzZWRCeUFwcCkge1xuICAgICAgICAgICAgICAgIHJldHVybiBudWxsOyAvLyBJbmxpbmUgaWYgb25seSB1c2VkIGJ5IGJhY2tncm91bmRcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgICBcbiAgICAgICAgICAvLyBGb3IgYXBwIGRlcGVuZGVuY2llcywgY3JlYXRlIHZlbmRvciBjaHVua3NcbiAgICAgICAgICBpZiAoaWQuaW5jbHVkZXMoJ25vZGVfbW9kdWxlcycpKSB7XG4gICAgICAgICAgICByZXR1cm4gJ3ZlbmRvcnMnO1xuICAgICAgICAgIH1cbiAgICAgICAgICBcbiAgICAgICAgICByZXR1cm4gbnVsbDsgLy8gRGVmYXVsdDogaW5saW5lXG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9LFxuICAgIFxuICAgIC8vIENvZGUgc3BsaXR0aW5nIGNvbmZpZ3VyYXRpb25cbiAgICBjaHVua1NpemVXYXJuaW5nTGltaXQ6IDEwMDBcbiAgfSxcbiAgXG4gIHJlc29sdmU6IHtcbiAgICBleHRlbnNpb25zOiBbJy50cycsICcudHN4JywgJy5qcycsICcuanN4J10sXG4gICAgYWxpYXM6IHtcbiAgICAgICdAJzogcmVzb2x2ZShfX2Rpcm5hbWUsICcuJyksXG4gICAgICAnQGNvbXBvbmVudHMnOiByZXNvbHZlKF9fZGlybmFtZSwgJ2NvbXBvbmVudHMnKSxcbiAgICAgICdAcGFnZXMnOiByZXNvbHZlKF9fZGlybmFtZSwgJ3BhZ2VzJyksXG4gICAgICAnQGxpYic6IHJlc29sdmUoX19kaXJuYW1lLCAnbGliJyksXG4gICAgICAvLyBGb3JjZSBicm93c2VyIGVudHJ5IHBvaW50IGZvciBAcGluZ3BvbmcvZmV0Y2hcbiAgICAgICdAcGluZ3BvbmcvZmV0Y2gnOiByZXNvbHZlKF9fZGlybmFtZSwgJy4uL3BhY2thZ2VzL2ZldGNoL2Rpc3QvYnJvd3Nlci5qcycpXG4gICAgfVxuICB9LFxuICBcbiAgZGVmaW5lOiB7XG4gICAgLy8gRXhjbHVkZSBOb2RlLmpzLW9ubHkgZGVwZW5kZW5jaWVzXG4gICAgJ3VuZGljaSc6ICd1bmRlZmluZWQnXG4gIH0sXG4gIFxuICBjc3M6IHtcbiAgICBwb3N0Y3NzOiAnLi9wb3N0Y3NzLmNvbmZpZy5janMnXG4gIH0sXG4gIFxuICAvLyBPcHRpbWl6ZSBkZXBlbmRlbmNpZXNcbiAgb3B0aW1pemVEZXBzOiB7XG4gICAgZXhjbHVkZTogWyd1bmRpY2knXVxuICB9XG59KTtcblxuIl0sCiAgIm1hcHBpbmdzIjogIjtBQUE0WCxTQUFTLG9CQUFvQjtBQUN6WixPQUFPLFdBQVc7QUFDbEIsU0FBUyxlQUFlO0FBQ3hCLFNBQVMsY0FBYyxXQUFXLFlBQVksY0FBYyxxQkFBcUI7QUFDakYsU0FBUyxtQkFBbUI7QUFKNUIsSUFBTSxtQ0FBbUM7QUFPekMsSUFBTSxpQkFBaUIsUUFBUSxJQUFJLGtCQUFrQjtBQUNyRCxJQUFNLGdCQUFnQixRQUFRLElBQUksYUFBYTtBQUUvQyxRQUFRLElBQUksaUJBQWlCLGNBQWMsRUFBRTtBQUc3QyxTQUFTLHlCQUF5QjtBQUNoQyxTQUFPO0FBQUEsSUFDTCxNQUFNO0FBQUEsSUFDTixZQUFZLFNBQVMsUUFBUTtBQUczQixVQUFJLG1CQUFtQixZQUFZLG1CQUFtQixVQUFXO0FBRWpFLFlBQU0sU0FBUyxRQUFRLE9BQU8sUUFBUSxrQ0FBVyxVQUFVLGNBQWMsRUFBRTtBQUMzRSxZQUFNLGtCQUFrQixPQUFPLE9BQU8sTUFBTSxFQUFFO0FBQUEsUUFDNUMsQ0FBQyxVQUFlLE1BQU0sU0FBUyxXQUFXLE1BQU0sV0FBVyxNQUFNLFNBQVM7QUFBQSxNQUM1RTtBQUVBLFVBQUksQ0FBQyxnQkFBaUI7QUFHdEIsVUFBSSxnQkFBZ0IsV0FBVyxnQkFBZ0IsUUFBUSxTQUFTLEdBQUc7QUFDakUsWUFBSTtBQUNGLGdCQUFNLGlCQUFpQixRQUFRLFFBQVEsZUFBZTtBQUN0RCxjQUFJLGlCQUFpQixhQUFhLGdCQUFnQixPQUFPO0FBR3pELGdCQUFNLGdCQUFnQixDQUFDLE1BQWMsWUFBaUM7QUFHcEUsa0JBQU0sY0FBYztBQUNwQixnQkFBSTtBQUNKLGdCQUFJLFNBQVM7QUFDYixrQkFBTSxVQUE4RSxDQUFDO0FBR3JGLG9CQUFRLFFBQVEsWUFBWSxLQUFLLElBQUksT0FBTyxNQUFNO0FBQ2hELGtCQUFJLGFBQWEsTUFBTSxDQUFDLEVBQUUsS0FBSyxLQUFLO0FBSXBDLG9CQUFNLG9CQUFvQixXQUFXLE1BQU0sNEJBQTRCO0FBQ3ZFLGtCQUFJLG1CQUFtQjtBQUNyQiw2QkFBYSxrQkFBa0IsQ0FBQztBQUFBLGNBQ2xDLFdBQVcsV0FBVyxXQUFXLEdBQUcsR0FBRztBQUVyQyxzQkFBTSwwQkFBMEIsV0FBVyxNQUFNLGlCQUFpQjtBQUNsRSxvQkFBSSx5QkFBeUI7QUFDM0IsK0JBQWEsd0JBQXdCLENBQUM7QUFBQSxnQkFDeEM7QUFBQSxjQUNGO0FBRUEsc0JBQVEsS0FBSztBQUFBLGdCQUNYLFdBQVcsTUFBTSxDQUFDO0FBQUEsZ0JBQ2xCLFlBQVksTUFBTSxDQUFDO0FBQUEsZ0JBQ25CO0FBQUEsY0FDRixDQUFDO0FBQUEsWUFDSDtBQUdBLHVCQUFXLGFBQWEsUUFBUSxRQUFRLEdBQUc7QUFDekMsa0JBQUksYUFBYSxVQUFVO0FBRzNCLDJCQUFhLFdBQVcsUUFBUSxTQUFTLEVBQUU7QUFFM0Msa0JBQUksUUFBUSxJQUFJLFVBQVUsR0FBRztBQUUzQix5QkFBUyxPQUFPLFFBQVEsVUFBVSxXQUFXLEVBQUU7QUFDL0M7QUFBQSxjQUNGO0FBQ0Esc0JBQVEsSUFBSSxVQUFVO0FBR3RCLGtCQUFJLGNBQWMsT0FBTyxPQUFPLE1BQU0sRUFBRTtBQUFBLGdCQUN0QyxDQUFDLFVBQWUsTUFBTSxTQUFTLFdBQVcsTUFBTSxhQUFhO0FBQUEsY0FDL0Q7QUFHQSxrQkFBSSxDQUFDLGFBQWE7QUFDaEIsOEJBQWMsT0FBTyxPQUFPLE1BQU0sRUFBRTtBQUFBLGtCQUNsQyxDQUFDLFVBQWUsTUFBTSxTQUFTLFdBQVcsTUFBTSxhQUFhLEtBQUssVUFBVTtBQUFBLGdCQUM5RTtBQUFBLGNBQ0Y7QUFHQSxrQkFBSSxDQUFDLGFBQWE7QUFDaEIsOEJBQWMsT0FBTyxPQUFPLE1BQU0sRUFBRTtBQUFBLGtCQUNsQyxDQUFDLFVBQWUsTUFBTSxTQUFTLFdBQVcsTUFBTSxhQUFhLFVBQVU7QUFBQSxnQkFDekU7QUFBQSxjQUNGO0FBRUEsa0JBQUksYUFBYTtBQUNmLHNCQUFNLGlCQUFpQixRQUFRLFFBQVEsVUFBVTtBQUNqRCxvQkFBSSxXQUFXLGNBQWMsR0FBRztBQUM5QixzQkFBSSxhQUFhLGFBQWEsZ0JBQWdCLE9BQU87QUFHckQsK0JBQWEsY0FBYyxZQUFZLE9BQU87QUFHOUMsd0JBQU0sVUFBVSxVQUFVLFdBQVcsS0FBSyxLQUFLO0FBSS9DLHdCQUFNLHVCQUF1QjtBQUM3QixzQkFBSTtBQUNKLHNCQUFJLHFCQUFvQztBQUV4Qyx3QkFBTSxtQkFBbUIsQ0FBQyxHQUFHLFdBQVcsU0FBUyxvQkFBb0IsQ0FBQztBQUN0RSw2QkFBV0EsZ0JBQWUsa0JBQWtCO0FBQzFDLDBCQUFNLGdCQUFnQkEsYUFBWSxDQUFDO0FBRW5DLDBCQUFNLGlCQUFpQixjQUFjLE1BQU0sc0JBQXNCO0FBQ2pFLHdCQUFJLGdCQUFnQjtBQUNsQiwyQ0FBcUIsZUFBZSxDQUFDO0FBRXJDLG1DQUFhLFdBQVcsUUFBUUEsYUFBWSxDQUFDLEdBQUcsRUFBRTtBQUNsRDtBQUFBLG9CQUNGO0FBQUEsa0JBQ0Y7QUFHQSx3QkFBTSx3QkFBd0I7QUFDOUIsZ0NBQWMsc0JBQXNCLEtBQUssVUFBVTtBQUNuRCxzQkFBSSxlQUFlLENBQUMsb0JBQW9CO0FBQ3RDLHlDQUFxQixZQUFZLENBQUMsRUFBRSxLQUFLO0FBQ3pDLGlDQUFhLFdBQVcsUUFBUSx1QkFBdUIsRUFBRTtBQUFBLGtCQUMzRDtBQUdBLHdCQUFNLHFCQUFxQjtBQUMzQixnQ0FBYyxtQkFBbUIsS0FBSyxVQUFVO0FBQ2hELHNCQUFJLGVBQWUsQ0FBQyxvQkFBb0I7QUFDdEMseUNBQXFCLFlBQVksQ0FBQyxFQUFFLEtBQUs7QUFDekMsaUNBQWEsV0FBVyxRQUFRLG9CQUFvQixFQUFFO0FBQUEsa0JBQ3hEO0FBT0Esd0JBQU0scUJBQXFCLElBQUksT0FBTyx3QkFBd0IsT0FBTyxPQUFPLEVBQUUsS0FBSyxVQUFVO0FBRTdGLHNCQUFJLHNCQUFzQix1QkFBdUIsV0FBVyxDQUFDLG9CQUFvQjtBQUMvRSxrQ0FBYztBQUFBLFFBQVcsT0FBTyxNQUFNLGtCQUFrQjtBQUFBLGtCQUMxRCxXQUFXLENBQUMsc0JBQXNCLENBQUMsb0JBQW9CO0FBR3JELDBCQUFNLGVBQWUsV0FBVyxNQUFNLHFEQUFxRDtBQUMzRix3QkFBSSxjQUFjO0FBQ2hCLDRCQUFNLFdBQVcsYUFBYSxDQUFDO0FBQy9CLDBCQUFJLGFBQWEsU0FBUztBQUN4QixzQ0FBYztBQUFBLFFBQVcsT0FBTyxNQUFNLFFBQVE7QUFBQSxzQkFDaEQ7QUFBQSxvQkFDRixPQUFPO0FBQ0wsOEJBQVEsS0FBSyw4QkFBOEIsVUFBVSwrQkFBK0I7QUFBQSxvQkFDdEY7QUFBQSxrQkFDRjtBQUlBLCtCQUFhLFdBQVcsUUFBUSx1QkFBdUIsRUFBRTtBQUN6RCwrQkFBYSxXQUFXLFFBQVEsc0JBQXNCLFFBQVE7QUFDOUQsK0JBQWEsV0FBVyxRQUFRLG9CQUFvQixNQUFNO0FBQzFELCtCQUFhLFdBQVcsUUFBUSxvQkFBb0IsTUFBTTtBQUMxRCwrQkFBYSxXQUFXLFFBQVEseUJBQXlCLFdBQVc7QUFDcEUsK0JBQWEsV0FBVyxRQUFRLHNCQUFzQixRQUFRO0FBSTlELCtCQUFhLFdBQVcsUUFBUSx3RUFBd0UsOEJBQThCO0FBQ3RJLCtCQUFhLFdBQVcsUUFBUSx3RUFBd0UsdUJBQXVCO0FBRy9ILDJCQUFTLE9BQU8sUUFBUSxVQUFVLFdBQVcsRUFBRTtBQUkvQywyQkFBUyxhQUFhLE9BQU87QUFBQSxnQkFDL0IsT0FBTztBQUVMLDJCQUFTLE9BQU8sUUFBUSxVQUFVLFdBQVcsRUFBRTtBQUFBLGdCQUNqRDtBQUFBLGNBQ0YsT0FBTztBQUVMLHlCQUFTLE9BQU8sUUFBUSxVQUFVLFdBQVcsRUFBRTtBQUFBLGNBQ2pEO0FBQUEsWUFDRjtBQUVBLG1CQUFPO0FBQUEsVUFDVDtBQUdBLGdCQUFNLGVBQWUsZUFBZTtBQUNwQywyQkFBaUIsY0FBYyxnQkFBZ0Isb0JBQUksSUFBSSxDQUFDO0FBTXhELDJCQUFpQixlQUFlLFFBQVEsMEVBQTBFLENBQUMsT0FBTyxZQUFZO0FBQ3BJLG1CQUFPLFNBQVMsT0FBTztBQUFBLFVBQ3pCLENBQUM7QUFFRCwyQkFBaUIsZUFBZSxRQUFRLHNEQUFzRCxNQUFNO0FBSXBHLDJCQUFpQixlQUFlLFFBQVEsdUVBQXVFLHdDQUF3QztBQUd2SixjQUFJLG1CQUFtQixXQUFXO0FBRWhDLDZCQUFpQiw4REFBOEQ7QUFFL0UsNkJBQWlCLGVBQWU7QUFBQSxjQUM5QjtBQUFBLGNBQ0E7QUFBQSxZQUNGO0FBRUEsNkJBQWlCLGVBQWU7QUFBQSxjQUM5QjtBQUFBLGNBQ0E7QUFBQSxZQUNGO0FBRUEsNkJBQWlCLGVBQWU7QUFBQSxjQUM5QjtBQUFBLGNBQ0E7QUFBQSxZQUNGO0FBRUEsNkJBQWlCLGVBQWU7QUFBQSxjQUM5QjtBQUFBLGNBQ0E7QUFBQSxZQUNGO0FBRUEsNkJBQWlCLGVBQWU7QUFBQSxjQUM5QjtBQUFBLGNBQ0E7QUFBQSxZQUNGO0FBRUEsNkJBQWlCLGVBQWU7QUFBQSxjQUM5QjtBQUFBLGNBQ0E7QUFBQSxZQUNGO0FBQUEsVUFDRjtBQUVBLGdCQUFNLFVBQVUsZUFBZTtBQUcvQix3QkFBYyxnQkFBZ0IsZ0JBQWdCLE9BQU87QUFFckQsY0FBSSxVQUFVLGNBQWM7QUFDMUIsb0JBQVEsSUFBSSxrREFBNkMsWUFBWSxXQUFNLE9BQU8sU0FBUztBQUFBLFVBQzdGO0FBQUEsUUFDRixTQUFTLE9BQU87QUFDZCxrQkFBUSxNQUFNLHFDQUFxQyxLQUFLO0FBQUEsUUFDMUQ7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFDRjtBQUdBLFNBQVMsd0JBQXdCO0FBQy9CLFNBQU87QUFBQSxJQUNMLE1BQU07QUFBQSxJQUNOLGNBQWM7QUFDWixZQUFNLFNBQVMsUUFBUSxrQ0FBVyxhQUFhLGNBQWMsRUFBRTtBQUcvRCxZQUFNLGNBQWMsUUFBUSxrQ0FBVyxhQUFhLGNBQWMsZ0JBQWdCO0FBQ2xGLFlBQU0sZUFBZSxRQUFRLFFBQVEsZUFBZTtBQUNwRCxtQkFBYSxhQUFhLFlBQVk7QUFHdEMsWUFBTSxXQUFXLFFBQVEsa0NBQVcsY0FBYztBQUNsRCxZQUFNLFlBQVksUUFBUSxRQUFRLE9BQU87QUFFekMsVUFBSSxDQUFDLFdBQVcsU0FBUyxHQUFHO0FBQzFCLGtCQUFVLFdBQVcsRUFBRSxXQUFXLEtBQUssQ0FBQztBQUFBLE1BQzFDO0FBRUEsWUFBTSxZQUFZLFlBQVksUUFBUTtBQUN0QyxnQkFBVSxRQUFRLFVBQVE7QUFDeEI7QUFBQSxVQUNFLFFBQVEsVUFBVSxJQUFJO0FBQUEsVUFDdEIsUUFBUSxXQUFXLElBQUk7QUFBQSxRQUN6QjtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFBQSxFQUNGO0FBQ0Y7QUFHQSxTQUFTLGVBQWU7QUFDdEIsTUFBSSxjQUE2QjtBQUVqQyxTQUFPO0FBQUEsSUFDTCxNQUFNO0FBQUEsSUFDTixZQUFZLFNBQVMsUUFBUTtBQUUzQixZQUFNLFNBQVMsUUFBUSxPQUFPLFFBQVEsa0NBQVcsYUFBYSxjQUFjLEVBQUU7QUFHOUUsVUFBSTtBQUNGLGNBQU0sUUFBUSxZQUFZLE1BQU07QUFDaEMsY0FBTSxVQUFVLE1BQU0sS0FBSyxPQUFLLEVBQUUsU0FBUyxNQUFNLENBQUM7QUFDbEQsWUFBSSxTQUFTO0FBQ1gsd0JBQWM7QUFBQSxRQUNoQjtBQUFBLE1BQ0YsU0FBUyxHQUFHO0FBQUEsTUFFWjtBQUFBLElBQ0Y7QUFBQSxJQUNBLGNBQWM7QUFDWixZQUFNLFNBQVMsUUFBUSxrQ0FBVyxhQUFhLGNBQWMsRUFBRTtBQUcvRCxVQUFJLENBQUMsYUFBYTtBQUNoQixZQUFJO0FBQ0YsZ0JBQU0sUUFBUSxZQUFZLE1BQU07QUFDaEMsZ0JBQU0sVUFBVSxNQUFNLEtBQUssT0FBSyxFQUFFLFNBQVMsTUFBTSxDQUFDO0FBQ2xELGNBQUksU0FBUztBQUNYLDBCQUFjO0FBQUEsVUFDaEI7QUFBQSxRQUNGLFNBQVMsR0FBRztBQUNWLGtCQUFRLEtBQUssNEJBQTRCLENBQUM7QUFBQSxRQUM1QztBQUFBLE1BQ0Y7QUFFQSxZQUFNLGVBQWUsYUFBYSxRQUFRLGtDQUFXLG1CQUFtQixHQUFHLE9BQU87QUFHbEYsVUFBSSxPQUFPO0FBR1gsVUFBSSxhQUFhO0FBQ2YsZUFBTyxLQUFLO0FBQUEsVUFDVjtBQUFBLFVBQ0Esb0NBQW9DLFdBQVc7QUFBQTtBQUFBLFFBQ2pEO0FBQUEsTUFDRjtBQUdBLGFBQU8sS0FBSztBQUFBLFFBQ1Y7QUFBQSxRQUNBO0FBQUEsTUFDRjtBQUVBLG9CQUFjLFFBQVEsUUFBUSxZQUFZLEdBQUcsSUFBSTtBQUFBLElBQ25EO0FBQUEsRUFDRjtBQUNGO0FBRUEsSUFBTywwQkFBUSxhQUFhO0FBQUEsRUFDMUIsU0FBUztBQUFBLElBQ1AsTUFBTTtBQUFBLElBQ04sdUJBQXVCO0FBQUEsSUFDdkIsc0JBQXNCO0FBQUEsSUFDdEIsYUFBYTtBQUFBLEVBQ2Y7QUFBQSxFQUVBLE9BQU87QUFBQSxJQUNMLFFBQVEsYUFBYSxjQUFjO0FBQUEsSUFDbkMsYUFBYTtBQUFBO0FBQUE7QUFBQSxJQUdiLFFBQVE7QUFBQTtBQUFBLElBQ1IsV0FBVyxDQUFDO0FBQUEsSUFFWixlQUFlO0FBQUEsTUFDYixPQUFPO0FBQUEsUUFDTCxZQUFZLFFBQVEsa0NBQVcsMEJBQTBCO0FBQUEsUUFDekQsS0FBSyxRQUFRLGtDQUFXLGlCQUFpQjtBQUFBLE1BQzNDO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTixnQkFBZ0I7QUFBQSxRQUNoQixnQkFBZ0IsQ0FBQyxjQUFjO0FBRzdCLGNBQUksbUJBQW1CLFlBQVksVUFBVSxXQUFXLFVBQVUsU0FBUyxjQUFjO0FBRXZGLG1CQUFPO0FBQUEsVUFDVDtBQUNBLGlCQUFPO0FBQUEsUUFDVDtBQUFBLFFBQ0EsZ0JBQWdCLENBQUMsY0FBYztBQUU3QixjQUFJLFVBQVUsUUFBUSxVQUFVLEtBQUssU0FBUyxNQUFNLEdBQUc7QUFDckQsbUJBQU87QUFBQSxVQUNUO0FBQ0EsaUJBQU87QUFBQSxRQUNUO0FBQUE7QUFBQSxRQUVBLGNBQWMsQ0FBQyxJQUFJLEVBQUUsY0FBYyxNQUFNO0FBRXZDLGdCQUFNLGFBQWEsY0FBYyxFQUFFO0FBQ25DLGNBQUksWUFBWTtBQUVkLGtCQUFNLG9CQUFvQixHQUFHLFNBQVMsdUJBQXVCO0FBQzdELGtCQUFNLHlCQUF5QixxQkFDNUIsV0FBVyxhQUFhLFdBQVcsVUFBVTtBQUFBLGNBQUssQ0FBQyxhQUNsRCxTQUFTLFNBQVMsYUFBYSxLQUMvQixTQUFTLFNBQVMsZUFBZTtBQUFBLFlBQ25DO0FBR0Ysa0JBQU0sZ0JBQWdCLEdBQUcsU0FBUyxtQkFBbUI7QUFHckQsZ0JBQUkscUJBQXNCLDBCQUEwQixDQUFDLEdBQUcsU0FBUyxRQUFRLEdBQUk7QUFDM0UscUJBQU87QUFBQSxZQUNUO0FBR0EsZ0JBQUksaUJBQWlCLHdCQUF3QjtBQUUzQyxvQkFBTSxjQUFjLFdBQVcsYUFBYSxXQUFXLFVBQVU7QUFBQSxnQkFBSyxDQUFDLGFBQ3JFLFNBQVMsU0FBUyxRQUFRLEtBQUssU0FBUyxTQUFTLGFBQWE7QUFBQSxjQUNoRTtBQUNBLGtCQUFJLENBQUMsYUFBYTtBQUNoQix1QkFBTztBQUFBLGNBQ1Q7QUFBQSxZQUNGO0FBQUEsVUFDRjtBQUdBLGNBQUksR0FBRyxTQUFTLGNBQWMsR0FBRztBQUMvQixtQkFBTztBQUFBLFVBQ1Q7QUFFQSxpQkFBTztBQUFBLFFBQ1Q7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBO0FBQUEsSUFHQSx1QkFBdUI7QUFBQSxFQUN6QjtBQUFBLEVBRUEsU0FBUztBQUFBLElBQ1AsWUFBWSxDQUFDLE9BQU8sUUFBUSxPQUFPLE1BQU07QUFBQSxJQUN6QyxPQUFPO0FBQUEsTUFDTCxLQUFLLFFBQVEsa0NBQVcsR0FBRztBQUFBLE1BQzNCLGVBQWUsUUFBUSxrQ0FBVyxZQUFZO0FBQUEsTUFDOUMsVUFBVSxRQUFRLGtDQUFXLE9BQU87QUFBQSxNQUNwQyxRQUFRLFFBQVEsa0NBQVcsS0FBSztBQUFBO0FBQUEsTUFFaEMsbUJBQW1CLFFBQVEsa0NBQVcsbUNBQW1DO0FBQUEsSUFDM0U7QUFBQSxFQUNGO0FBQUEsRUFFQSxRQUFRO0FBQUE7QUFBQSxJQUVOLFVBQVU7QUFBQSxFQUNaO0FBQUEsRUFFQSxLQUFLO0FBQUEsSUFDSCxTQUFTO0FBQUEsRUFDWDtBQUFBO0FBQUEsRUFHQSxjQUFjO0FBQUEsSUFDWixTQUFTLENBQUMsUUFBUTtBQUFBLEVBQ3BCO0FBQ0YsQ0FBQzsiLAogICJuYW1lcyI6IFsiZXhwb3J0TWF0Y2giXQp9Cg==
