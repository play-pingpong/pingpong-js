# Changelog

All notable changes to pingpong-fetch will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- `getStatusText`, the text for a status code

### Fixed
- Bundles for browsers no longer include `undici`, which stopped web apps from starting

### Removed
- Unused dependency on `@pingpong-js/core`

## [1.4.1] - 2026-01-02

### Changed
- **Plugin Architecture**: Moved to Lodash-style separate npm packages 🎉
  - Plugins are now **separate npm packages** for true modularity
  - Install only what you need, no bloat in the main package
  - Each plugin is independently versioned and published

### New Plugin Packages

| Package | Description | Install |
|---------|-------------|---------|
| [\`@pingpong-js/plugin-cache\`](https://www.npmjs.com/package/@pingpong-js/plugin-cache) | Smart caching (memory, localStorage, IndexedDB) | \`npm i @pingpong-js/plugin-cache\` |
| [\`@pingpong-js/plugin-retry\`](https://www.npmjs.com/package/@pingpong-js/plugin-retry) | Circuit breaker, re limiting, advanced retry | \`npm i @pingpong-js/plugin-retry\` |
| [\`@pingpong-js/plugin-zod\`](https://www.npmjs.com/package/@pingpong-js/plugin-zod) | Zod schema validation for type-safe responses | \`npm i @pingpong-js/plugin-zod\` |

### Usage

\`\`\`typescript
// Main package - lightweight HTTP client
import pingpong from '@pingpong-js/fetch';

// Install plugins separately (like lodash.debounce)
import { createCache, withCachePlugin } from '@pingpong-js/plugin-cache';
import { createCircuitBreaker, withAdvancedRetry } from '@pingpong-js/plugin-retry';
import { withZod, createTypedClient } from '@pingpong-js/plugin-zod';

// Use with pingpong
const cache = createCache({ storage: 'memory', ttl: 60000 });
pingpong.onRequest(cache.request);
pingpong.onResponse(cache.response);
\`\`\`

### Removed
- Removed subpath exports (\`/cache\`, \`/retry\`, \`/zod\`) from main package
- Removed \`zod\` as peer dependency from main package (now in \`@pingpong-js/plugin-zod\`)

### Why This Change?
- **Smaller bundle**: Main package stays lean (~5-6KB gzipped)
- **Install what you need**: Like \`lodash.debounce\`, only add what you use
- **Independent versioning**: Plugins can evolve independently
- **Better tree-shaking**: Bundlers can completely exclude unused plugins

---

## [1.4.0] - 2026-01-01

### Added
- **Axios-style \`response.data\`** 🎉
  - JSON responses are now auto-parsed and available via \`response.data\`
  - No more \`.then(r => r.json())\` boilerplate!

- **TypeScript Generics for All Methods** 🎉
  - Full type inference with \`get<T>()\`, \`post<T>()\`, etc.
  - \`response.data\` is properly typed

- **\gpong\` Default Export** 🎉
  - More intuitive: \`import pingpong from '@pingpong-js/fetch'\`

- **Event Listeners (Interceptors)** 🎉
  - \`onRequest\`, \`onResponse\`, \`onError\`, \`onRetry\`, \`onAbort\`
  - Multiple listeners per event, unsubscribe functions

- **Built-in Plugins** 🔌
  - Authentication: \`withAuth\`, \`withApiKey\`, \`withBasicAuth\`
  - Request: \`withRequestId\`, \`withHeaders\`, \`withTimeout\`
  - Logging: \`withRequestLogging\`, \`withResponseLogging\`
  - Error handling: \`withErrorReporting\`, \`withValidation\`

---

## [1.3.0] - 2025-12-27

### Added
- **Credentials Control (Browser)** 🍪 - Cookie control with \`crs\` option

---

## [1.2.0] - 2025-12-12

### Added
- **Query Parameter Support** 🎉 - \`params\` option at client and request level
- **Case-Insensitive Header Access** 🎉 - RFC 2616 compliant

---

## [1.1.0] - 2025-12-12

### Fixed
- Base URL resolution with relative paths
- Browser & Node exports with all convenience methods

### Added
- Comprehensive documentation (2000+ lines)
- 19 working examples

---

## [1.0.0] - 2025-12-07

### Added
- Universal HTTP client (Node.js + Browser)
- Node.js: Built on Undici for high performance
- Browser: Native Fetch API
- Convenience methods: \`.get()\`, \`.post()\`, \`.put()\`, \`.delete()\`, etc.
- Full TypeScript support

---

## Plugin Packages

### pong-fetch.cache v1.0.0
- \`createCache()\` - Configurable storage (memory, localStorage, IndexedDB)
- \`withCachePlugin()\` - Quick setup helper
- \`withDedupe()\` - Deduplicate concurrent requests
- Stale-while-revalidate support

### @pingpong-js/plugin-retry v1.0.0
- \`createCircuitBreaker()\` - Circuit breaker pattern
- \`withAdvancedRetry()\` - Exponential, linear, fibonacci backoff
- \`withRateLimit()\` - Client-side rate limiting
- \`withFallback()\` - Fallback data on failure

### @pingpong-js/plugin-zod v1.0.0
- \`withZod()\` - Validate responses with Zod schemas
- \`withZodParse()\` - Parse and transform responses
- \`createTypedClient()\` - Fully typed API client

---

## Links

- [npm Package](https://www.npmjs.com/package/pingpong-fetch)
- [GitHub Repository](https://github.com/play-pingpong/pingpong-js)
