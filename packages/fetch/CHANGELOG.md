# Changelog

All notable changes to pingpong-fetch will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.4.0] - 2026-01-01

### Added
- **Axios-style `response.data`** 🎉
  - JSON responses are now auto-parsed and available via `response.data`
  - No more `.then(r => r.json())` boilerplate!
  - Examples:
    ```typescript
    // Before (still works)
    const user = await pingpong.get('/users/1').then(r => r.json());
    
    // After (new way!)
    const response = await pingpong.get('/users/1');
    console.log(response.data);  // Already parsed JSON!
    ```

- **TypeScript Generics for All Methods** 🎉
  - Full type inference with `get<T>()`, `post<T>()`, `put<T>()`, `patch<T>()`, `delete<T>()`
  - `response.data` is properly typed
  - Examples:
    ```typescript
    interface User {
      id: number;
      name: string;
    }
    
    const response = await pingpong.get<User>('/users/1');
    console.log(response.data.name);  // TypeScript knows this is string!
    ```

- **`pingpong` Default Export** 🎉
  - More intuitive import: `import pingpong from 'pingpong-fetch'`
  - Better brand recognition: `pingpong.get()`, `pingpong.post()`, etc.
  - Examples:
    ```typescript
    import pingpong from 'pingpong-fetch';
    
    const response = await pingpong.get('https://api.example.com/users');
    console.log(response.data);
    ```

- **`json` Option for Non-JSON Responses**
  - Set `{ json: false }` to disable auto-parsing
  - Useful for text, HTML, XML, or binary responses
  - Examples:
    ```typescript
    // Auto-parse JSON (default)
    const jsonRes = await pingpong.get('/api/users');
    console.log(jsonRes.data);  // Parsed JSON
    
    // Disable for non-JSON
    const textRes = await pingpong.get('/robots.txt', { json: false });
    console.log(textRes.body);  // Raw text
    console.log(textRes.data);  // null
    ```

### Changed
- **Renamed `getHeader()` to `header()`** for cleaner API
  - `response.header('content-type')` instead of `response.getHeader('content-type')`
  - Still case-insensitive (RFC 2616 compliant)
  - Examples:
    ```typescript
    const response = await pingpong.get('/api/data');
    response.header('content-type');   // 'application/json'
    response.header('Content-Type');   // Same result
    ```

### Verified
- ✅ `response.data` contains auto-parsed JSON
- ✅ TypeScript generics work on all convenience methods
- ✅ `json: false` option correctly disables auto-parsing
- ✅ `header()` method works with case-insensitive names
- ✅ Legacy `.json()` method still works
- ✅ Full backwards compatibility maintained

## [1.3.0] - 2025-12-27

### Added
- **HTTP Types & Utilities** (moved from core package)
  - Added `http-types.ts` with `HttpRequest`, `HttpResponse`, `HttpClientOptions`, `RequestOptions`, etc.
  - Added HTTP utilities: `utils/url.ts` (buildURL, parseQueryString, etc.) and `utils/headers.ts` (getHeader, setHeader, etc.)
  - **Rationale**: Core focus is now shared utilities; fetch package owns all HTTP-specific definitions
  - **Exports**: All utilities are now exported from `pingpong-fetch` for direct use

- **Credentials Control (Browser)** 🍪
  - Added `credentials` option to `HttpClientOptions` for client-level cookie control
  - Added `credentials` option to `RequestOptions` for per-request override
  - Support for three modes: `'omit'`, `'same-origin'`, `'include'`
  - Follows Fetch API standard for cookie sending behavior
  - Examples:
    ```typescript
    // Client-level credentials (applies to all requests)
    const client = new HttpClient({
      credentials: 'include'  // Send cookies with all requests
    });

    // Per-request override
    await client.get('/public', {
      credentials: 'omit'  // Don't send cookies for this request
    });

    // Same-origin only (browser default)
    await client.get('/api/data', {
      credentials: 'same-origin'
    });
    ```
  - **Options:**
    - `'omit'` - Never send cookies
    - `'same-origin'` - Send cookies only for same-origin requests (browser default)
    - `'include'` - Always send cookies, even for CORS/cross-origin requests
  - **Note:** This option only works in browsers. Node.js requests should manage cookies manually using headers.

### Changed
- **Type System**: Updated core types in `pingpong-core` to include `credentials` field
  - Added to `HttpRequest`, `HttpClientOptions`, and `RequestOptions` interfaces
  - Added to `http-types.ts` for proper type exports
- **Browser Implementation**: Updated `BrowserHttpClient` to pass credentials to fetch API
  - Merges credentials from request, options, and client config (request takes precedence)

### Documentation
- Updated README with credentials section and examples
- Added credentials example to examples suite (`credentials-example.js`)
- Added interactive credentials demo to browser example HTML
- Updated examples README to include credentials in feature table
- Added credentials to features comparison table (Browser only)

### Verified
- ✅ Credentials option works at both client and request level
- ✅ Per-request credentials override client-level settings
- ✅ All three credential modes supported
- ✅ Browser example demonstrates all options
- ✅ Full backwards compatibility maintained (optional parameter)

## [1.2.0] - 2025-12-12

### Added
- **Query Parameter Support** 🎉
  - Added `params` option to `HttpClientOptions` for client-level default parameters
  - Added `params` option to `RequestOptions` for request-level parameters
  - Request-level params automatically override client-level params
  - Automatic URL encoding and query string building
  - Array parameter support (automatically converts to repeated params: `tags=a&tags=b`)
  - Examples:
    ```typescript
    // Client-level default params (applied to all requests)
    const client = new HttpClient({
      baseURL: 'https://api.example.com',
      params: { api_key: 'secret', version: 'v1' }
    });

    // Request-level params (merged with client params)
    await client.get('/users', {
      params: { page: 1, limit: 10 }  // Final: api_key, version, page, limit
    });

    // Override client params
    await client.get('/users', {
      params: { version: 'v2' }  // Overrides client version
    });

    // Array parameters
    await client.get('/products', {
      params: { tags: ['new', 'featured'] }  // → ?tags=new&tags=featured
    });
    ```

- **Case-Insensitive Header Access** 🎉
  - Added `getHeader(name: string)` method to `HttpResponse`
  - Access response headers with any casing
  - Complies with RFC 2616 (HTTP headers are case-insensitive)
  - Examples:
    ```typescript
    const response = await client.get('/api/data');
    
    // All of these return the same value
    response.getHeader('content-type');    // "application/json"
    response.getHeader('Content-Type');    // "application/json"
    response.getHeader('CONTENT-TYPE');    // "application/json"
    ```

### Changed
- **Architecture Improvement**: Now depends on `pingpong-core@^1.1.0`
  - HTTP types moved to `pingpong-core` for reusability across packages
  - URL utilities (`buildURL`, `joinURL`, `mergeParams`) from core
  - Header utilities (`getHeader`, `normalizeHeaders`) from core
  - Better separation of concerns: core utilities → fetch implementation
- **URL Building**: Improved URL construction using core utilities
  - Better handling of base URL + path + params
  - Consistent encoding and joining behavior

### Technical
- Re-exports all HTTP types from `pingpong-core`
- Uses `buildURL()` from core for proper query string construction
- Uses `mergeParams()` from core for client/request param merging
- Uses `joinURL()` from core for base URL resolution
- 100% backwards compatible - all existing code continues to work

### Verified
- ✅ Query parameters work at both client and request level
- ✅ Param merging works correctly (request overrides client)
- ✅ Array parameters properly converted to repeated params
- ✅ Case-insensitive headers work with all casing variations
- ✅ All existing examples continue to pass
- ✅ Full backwards compatibility maintained

## [1.1.1] - 2025-12-12

### Fixed
- **CRITICAL: Browser & Node Exports Missing Convenience Methods**
  - Fixed `dist/browser.js` incorrectly exporting `BrowserHttpClient` aliased as `HttpClient`
  - Fixed `dist/node.js` incorrectly exporting `NodeHttpClient` aliased as `HttpClient`
  - Both now properly export the full `HttpClient` wrapper class with all convenience methods
  - **Impact:** Browser environments (Next.js, Vite, etc.) and Node.js-specific imports now have access to:
    - `client.get()`, `client.post()`, `client.put()`, `client.patch()`, `client.delete()`
    - `client.head()`, `client.options()`
    - All methods now work correctly in conditional exports (browser/node)
  - **Breaking for:** Anyone who was directly using `BrowserHttpClient` or `NodeHttpClient` as `HttpClient` from browser/node exports (rare edge case)
  - **Root cause:** Source files `src/browser.ts` and `src/node.ts` were aliasing low-level implementation classes instead of exporting the wrapper

### Verified
- ✅ Browser export (`dist/browser.js`) now has all 9 methods
- ✅ Node export (`dist/node.js`) now has all 9 methods
- ✅ Default export (`dist/index.js`) continues to work as expected
- ✅ All examples continue to pass
## [1.1.0] - 2025-12-12

### Fixed
- **Base URL Resolution**: Fixed URL joining with base URL and relative paths using proper URL constructor
  - Previously caused "Invalid URL" errors when using baseURL with relative paths
  - Now correctly resolves `baseURL: 'https://api.example.com'` + `/users/1` = `https://api.example.com/users/1`
- **Response Methods**: Improved documentation for `.ok()`, `.isError()`, `.redirected()` methods
- **FormData Handling**: Added explicit documentation and examples for FormData uploads

### Added
- **Comprehensive Documentation**: Added 2000+ lines across 7 new documentation files
  - `IMPLEMENTATION_GUIDE.md` - Complete implementation guide with examples
  - `QUICK_REFERENCE.md` - Quick reference for common use cases
  - `ISSUES_RESOLUTION.md` - Detailed issue resolutions and fixes
  - Additional guides for testing, patterns, and advanced usage
- **Examples Suite**: Added 19 working examples demonstrating all features
  - Basic requests (GET, POST, headers)
  - Response handling (JSON, text, raw, methods)
  - Convenience methods and base URL
  - Error handling and status validation
  - Advanced features (retry, timeout, abort, redirects, proxy)
  - Environment detection
  - Mockly API integration examples
- **All Examples Runner**: Single `examples/index.js` file that runs all 19 examples sequentially
  - Colored terminal output with emoji indicators
  - Timing and statistics
  - Comprehensive test coverage

### Changed
- **AbortSignal Behavior**: Documented that aborted requests return status 0 with statusText "Cancelled"
  - Consistent with error handling philosophy (returns response instead of throwing)
  - Check `response.status === 0 && response.statusText === 'Cancelled'` to detect cancellation
- **API Endpoint**: All examples now use `https://api.mockly.codes` for testing
  - Consistent mock API with 100+ resources
  - Supports pagination, sorting, filtering, delays, and chaos engineering

### Improved
- **TypeScript Imports**: Fixed import paths in examples to use `../dist/index.js`
- **Error Messages**: Enhanced error messages for better debugging
- **Code Quality**: Improved code organization and consistency

## [1.0.0] - 2025-12-07

### Added
- **Universal HTTP Client** - Works in both Node.js and browser environments
  - Automatic environment detection
  - Conditional exports for optimal bundling
  - Zero configuration required
- **Node.js Implementation**
  - Built on Undici for high performance (2-3x faster than native fetch)
  - Full HTTP/1.1 and HTTP/2 support
  - Proxy support for routing requests
  - Request timeout configuration
  - Redirect following with configurable max redirects
- **Browser Implementation**
  - Uses native Fetch API
  - No Node.js dependencies in browser builds
  - Smaller bundle size
  - CORS support
- **Convenience Methods**
  - `.get()`, `.post()`, `.put()`, `.delete()`, `.patch()`, `.head()`, `.options()`
  - Consistent API across environments
- **TypeScript Support**
  - Full type definitions included
  - Strict mode compatible
  - Type-safe request/response handling

### Features
- **Environment Detection**: Automatically selects the right implementation
- **Conditional Exports**: Browser and Node.js entry points
- **Request Options**: Headers, body, timeout, proxy, redirects
- **Response Format**: Status, headers, body, timing, size
- **Error Handling**: Comprehensive error types and messages
- **AbortSignal Support**: Request cancellation support

### Technical
- Built with TypeScript (strict mode)
- Minimal dependencies (only Undici for Node.js)
- Tree-shakeable ES modules
- CommonJS compatibility
- Source maps included

### Documentation
- Complete API documentation
- Usage examples for Node.js and browser
- Bundler configuration guides
- TypeScript integration examples

---

## Future Plans

### Planned for v1.1.0
- [ ] Request/response interceptors
- [ ] Automatic retry logic
- [ ] Request/response transformers
- [ ] Progress tracking for uploads/downloads
- [ ] WebSocket support

### Planned for v2.0.0
- [ ] HTTP/3 support
- [ ] Advanced caching strategies
- [ ] Request queuing
- [ ] Rate limiting utilities
- [ ] Streaming response support

---

## Links

- [npm Package](https://www.npmjs.com/package/pingpong-fetch)
- [GitHub Repository](https://github.com/0xdps/pingpong-extension)
- [Issues](https://github.com/0xdps/pingpong-extension/issues)
- [Discussions](https://github.com/0xdps/pingpong-extension/discussions)

