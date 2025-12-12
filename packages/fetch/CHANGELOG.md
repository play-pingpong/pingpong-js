# Changelog

All notable changes to pingpong-fetch will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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

