# Changelog

All notable changes to @pingpong/fetch will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Initial stable release

## [1.0.0] - 2024-11-15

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

- [npm Package](https://www.npmjs.com/package/@pingpong/fetch)
- [GitHub Repository](https://github.com/0xdps/pingpong-extension)
- [Issues](https://github.com/0xdps/pingpong-extension/issues)
- [Discussions](https://github.com/0xdps/pingpong-extension/discussions)

