# Changelog

All notable changes to 0xPingPong Browser Extension will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed
- **Architecture Refactor**: Migrated from `pingpong-core` to `pingpong-agent` for HTTP requests
  - Extension now uses universal HTTP client that works in both Node.js and browsers
  - Improved webpack bundling with conditional exports
  - Smaller bundle size (no Node.js-specific dependencies in browser builds)
- Request timeout now configurable via Settings panel (dynamically loaded from storage)
- Updated documentation to reflect new 4-product architecture (Extension, CLI, Agent, Core)

### Fixed
- Webpack build errors related to Node.js `node:*` protocol imports
- Browser extension now correctly uses browser-specific HTTP client entry point

### Added
- Support for `pingpong-agent` universal HTTP client
- Configurable timeout setting (loads from Settings, defaults to 30 seconds)
- Architecture documentation (ARCHITECTURE.md)

## [1.0.0] - 2024-11-15

### Added
- HTTP methods support (GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS)
- Request body editor with syntax highlighting (JSON, XML, HTML)
- Full-featured code editor with CodeMirror 6
  - Smart indentation and tab support
  - IDE-like editing experience
- cURL import functionality
  - Paste cURL commands to auto-fill request form
  - Automatic parsing of headers, body, and URL
- Request history with automatic sync
  - Persistent storage across browser sessions
  - Sync across multiple tabs
- Multiple content types support
  - form-data
  - x-www-form-urlencoded
  - binary (file upload)
  - raw (JSON, XML, HTML, Text)
- Dark theme UI optimized for developers
- Chrome (Manifest V3) and Firefox (Manifest V2) support
- Cross-browser compatibility via webextension-polyfill

### Features
- **Request Building**
  - URL management with automatic query parameter parsing
  - Parameters management via URL or dedicated form
  - Headers management with enable/disable toggles
  - Basic Authentication support
  - File upload for binary content
  - Automatic Content-Type header updates
- **UI/UX**
  - Collapsible sections for better organization
  - Field checkboxes to enable/disable without deletion
  - Responsive design for different window sizes
  - Modern, clean interface with Tailwind CSS
- **Response Viewing**
  - Formatted responses with status indicators
  - Response headers inspection
  - Syntax highlighting for JSON/XML/HTML
  - Status code color coding (2xx green, 3xx/4xx yellow, 5xx red)

### Technical
- Built with React 18 and TypeScript
- Tailwind CSS for styling
- CodeMirror 6 for code editing
- Lucide React for icons
- Webextension Polyfill for cross-browser support
- Webpack 5 for bundling

### Browser Support
- Chrome 88+ (Manifest V3)
- Firefox 91+ (Manifest V2)

---

## Future Plans

### Planned for v1.1.0
- [ ] Export/Import collections
- [ ] Environment variables support
- [ ] Request templates
- [ ] Bulk operations on history
- [ ] Custom themes

### Planned for v2.0.0
- [ ] WebSocket support
- [ ] GraphQL support
- [ ] Request chaining
- [ ] Response assertions
- [ ] Mock responses
- [ ] Team collaboration features

---

## Links

- [Chrome Web Store](https://chrome.google.com/webstore) (coming soon)
- [Firefox Add-ons](https://addons.mozilla.org) (coming soon)
- [GitHub Repository](https://github.com/0xdps/pingpong-extension)
- [Issues](https://github.com/0xdps/pingpong-extension/issues)
- [Discussions](https://github.com/0xdps/pingpong-extension/discussions)

---

**Note:** For CLI and Core Library changelogs, see:
- [CLI CHANGELOG](packages/cli/CHANGELOG.md)
- [Core CHANGELOG](packages/core/CHANGELOG.md)
