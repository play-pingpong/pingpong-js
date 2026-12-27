# Changelog

All notable changes to pingpong-fetch will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [3.0.0] - 2026-12-27

The readme says [what to look at](README.md#migrating-from-version-2) when you update.

### Security
- With a `baseURL`, headers, `params` and `credentials` of the client aren't sent to another origin
- A redirect to another origin only takes `Accept`, `Accept-Language`, `Content-Type` and `User-Agent` along, in Node also without `maxRedirects`. API keys in other headers used to go along
- Errors showed header values and passwords of addresses

### Changed
- Needs Node 22.19, because `proxyFetch` uses undici 8, and Node 18 and 20 get no more fixes
- `retries` don't send POST and PATCH again without a `retryCondition`
- The pause between retries grows to 30 seconds at most, or to `retryDelay` if longer. `Retry-After` is followed, and a longer wish than that ends the retries

### Fixed
- A `ReadableStream` body was sent again after it was used up
- Streams kept a listener on their signal
- `parseQueryString` mixed up names such as `constructor` and `__proto__`

## [2.0.0] - 2026-12-26

The client is built on `fetch` alone, in browsers and Node. Frontends no longer need any setup to keep `undici` out.

### Changed
- `proxy: 'http://…'` is now `fetch: proxyFetch('http://…')`, with `proxyFetch` from `@pingpong-js/fetch/node`
- `getStream` and `sendStream` give a web `ReadableStream` in Node too
- `timeout` counts for the whole answer. In Node it didn't stop slow servers, and there was a fixed limit of 10 seconds
- `isError()` is also true when there was no answer
- `set-cookie` is always a list
- Needs Node 18.17. Version 1 said Node 18, but couldn't send anything there

### Added
- `use` for middleware, which can answer itself or send again, and `createResponse` for it
- The option `fetch`, `response.request`, `response.error`, `response.bytes()`, `mergeHeaders` and `getStatusText`

### Fixed
- Redirects weren't followed in Node
- `import { withAuth } from '@pingpong-js/fetch'` and all other plugins failed in Node and in bundles for browsers
- `baseURL` lost its path, and parameters went behind a `#`
- Forms, files, bytes and `URLSearchParams` were sent as `{}` by `post`, `put` and `patch`
- Files in answers lost their bytes, and compressed answers weren't unpacked
- `onRetry` was never called, `onError` not when the server was down, and `onAbort` twice
- Options of a request didn't win over those of the client, such as `timeout`
- A header in another case than the default one was sent together with it
- A cancel during the pause before a retry had to wait
- `withMetrics` reported the start of the answer instead of the address

### Removed
- `withCache`, which could give the answer of another request. Use `@pingpong-js/plugin-cache`
- `NodeHttpClient`, `BrowserHttpClient`, `calculateSize` and `EventContext`
- The dependency on `@pingpong-js/core`

## Before 2.0.0

The numbers below are from before the package moved to `@pingpong-js/fetch`, where it started again at 1.0.0.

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
