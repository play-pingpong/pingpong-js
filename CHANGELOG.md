# Changelog

All notable changes to PingPong Browser Extension will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed
- **Build System Migration**: Migrated from Webpack 5 to Vite 5 for faster builds and better developer experience
  - Faster build times with esbuild
  - Improved hot module replacement in development
  - Simpler configuration and better TypeScript support
- **Architecture Refactor**: Migrated from `pingpong-core` to `pingpong-agent` for HTTP requests
  - Extension now uses universal HTTP client that works in both Node.js and browsers
  - Improved bundling with conditional exports
  - Smaller bundle size (no Node.js-specific dependencies in browser builds)
- Request timeout now configurable via Settings panel (dynamically loaded from storage)
- Updated documentation to reflect new 4-product architecture (Extension, CLI, Agent, Core)

### Fixed
- Build errors related to Node.js `node:*` protocol imports
- Browser extension now correctly uses browser-specific HTTP client entry point

### Added
- Support for `pingpong-agent` universal HTTP client
- Configurable timeout setting (loads from Settings, defaults to 30 seconds)
- Architecture documentation (ARCHITECTURE.md)

## [1.0.0] - 2024-12-XX

### 🎉 Initial Release

PingPong Browser Extension v1.0.0 is a modern, privacy-focused API testing tool built for developers. This release includes a comprehensive feature set designed for efficient API development and testing workflows.

### 🚀 Core Features

#### Request Management
- **HTTP Methods**: Full support for GET, POST, PUT, PATCH, DELETE, HEAD, and OPTIONS
- **URL Management**: 
  - Automatic query parameter parsing and URL building
  - Environment variable substitution in URLs (e.g., `{{BASE_URL}}/api/users`)
  - Real-time parameter synchronization between URL and params form
- **Headers Management**:
  - Add, edit, and delete custom headers
  - Enable/disable headers without deleting them
  - Automatic Content-Type header management based on body type
  - Support for environment variables in header values
- **Query Parameters**:
  - Visual parameter editor with key-value pairs
  - Enable/disable parameters individually
  - Two-way sync between URL string and parameter form
  - Support for environment variables

#### Request Body
- **Multiple Content Types**:
  - **form-data**: File uploads and multipart forms
  - **x-www-form-urlencoded**: URL-encoded form submissions
  - **raw**: JSON, XML, HTML, and plain text with syntax highlighting
  - **binary**: Direct file upload support
- **Smart Body Editor**:
  - CodeMirror 6 integration with syntax highlighting
  - Auto-detection of JSON, XML, and HTML formats
  - Smart indentation and code folding
  - Line numbers and search functionality
  - Theme-aware (light/dark mode)

#### Authentication
- **Basic Auth**: Username and password support
- **Bearer Token**: Token-based authentication
- **Variable Support**: Use environment variables for credentials (e.g., `{{API_KEY}}`)

#### Environment Variables
- **Multiple Environments**: Create dev, staging, production, and custom environments
- **Variable Management**:
  - Key-value pairs with enable/disable toggles
  - Secret variables (masked values for sensitive data like API keys)
  - Environment-specific variable overrides
  - Quick environment switching with keyboard shortcuts
- **Variable Resolution**:
  - Use `{{VARIABLE_NAME}}` syntax anywhere (URLs, headers, body, auth)
  - Real-time variable interpolation
  - Support for nested and complex variable structures

#### Request History
- **Automatic Saving**: All requests saved automatically with timestamps
- **History Features**:
  - Replay any previous request with one click
  - Search and filter history
  - View request/response details from history
  - Export/import history for backup
- **Security**:
  - Optional AES-256-GCM encryption with passphrase
  - Automatic masking of sensitive data in exports
  - Local-only storage (never sent to cloud)
  - Clear history option for privacy

#### Response Viewer
- **Rich Response Display**:
  - Formatted JSON, XML, and HTML with syntax highlighting
  - Response headers inspection
  - Status code with color coding (green/yellow/red for success/warning/error)
  - Response size and timing information
  - Copy response to clipboard
- **JSONPath Filtering**:
  - Filter large JSON responses with JSONPath queries
  - Extract specific data from responses
  - Example: `$.users[*].email` extracts all user emails
- **Response Tabs**:
  - Body tab with formatted content
  - Headers tab with all response headers
  - Cookies tab (when present)

#### Multi-Tab Support
- **Tab Management**:
  - Work on multiple requests simultaneously
  - Each tab maintains independent state
  - Add/close tabs dynamically
  - Tab persistence across sessions

#### Settings & Configuration
- **Request Defaults**:
  - Default HTTP method (GET, POST, etc.)
  - Default timeout (configurable from 5s to 120s)
  - Default User-Agent string
  - HTTP version preference (HTTP/1.1 or HTTP/2)
  - Follow redirects toggle
- **History & Storage**:
  - Auto-save history option
  - History retention limit
  - Passphrase encryption setup
- **Appearance**:
  - Theme selection (Light, Dark, Auto)
  - Font size adjustment
  - Compact/comfortable layout modes
- **Security & Privacy**:
  - Encryption settings
  - Sensitive data masking
  - Clear data options
- **Data Management**:
  - Export all settings and history
  - Import configurations
  - Bulk delete operations

#### cURL Import
- **Smart Import**:
  - Paste cURL commands from anywhere (browser DevTools, documentation, etc.)
  - Automatic parsing of method, URL, headers, and body
  - Preserves authentication and query parameters
  - One-click import to fill request form

#### User Experience
- **Keyboard Shortcuts**:
  - `Cmd/Ctrl + Enter`: Send request
  - `Cmd/Ctrl + K`: Focus URL input
  - `Cmd/Ctrl + Shift + H`: Toggle help panel
  - `Cmd/Ctrl + Shift + S`: Toggle settings
  - `Cmd/Ctrl + Shift + E`: Toggle environments
  - `Escape`: Close open panels
  - `Enter`: Add new items in forms (headers, params, etc.)
- **Toast Notifications**:
  - Success/error feedback
  - Dismissible notifications (click to dismiss)
  - Short-lived for non-intrusive UX
- **Help System**:
  - Built-in documentation
  - Getting started guide
  - Keyboard shortcuts reference
  - Feature explanations
  - Security best practices
- **Modern UI**:
  - Clean, distraction-free interface
  - Responsive design
  - Smooth animations and transitions
  - Consistent form controls and spacing
  - High contrast for readability

### 🔒 Security & Privacy

- **Local-First**: All data stored locally in browser, never sent to cloud
- **Encryption**: AES-256-GCM encryption for request history with user-provided passphrase
- **Sensitive Data Protection**: Automatic masking of API keys, tokens, and passwords in exports
- **No Tracking**: No analytics, no telemetry, completely private
- **Open Source**: Fully auditable codebase

### 🛠️ Technical Details

- **Frontend Stack**:
  - React 18 with TypeScript for type safety
  - Tailwind CSS for modern, responsive styling
  - CodeMirror 6 for advanced code editing
  - Lucide React for beautiful icons
  - React Hot Toast for notifications
- **Browser Extension**:
  - Manifest V3 (Chrome, Edge, Brave)
  - Manifest V2 (Firefox)
  - Cross-browser polyfill support
  - Service worker architecture
- **Build System**:
  - Vite 5 with optimized bundling
  - Separate builds for Chrome and Firefox
  - Tree shaking for minimal bundle size
  - Source maps for debugging
- **HTTP Client**:
  - `pingpong-agent` universal HTTP client
  - Support for HTTP/1.1 and HTTP/2
  - Cookie management (CookieJar)
  - Variable resolution (VariableResolver)
  - Timeout and redirect configuration
- **Storage**:
  - Chrome Storage API (local and sync)
  - Encryption utilities for sensitive data
  - Automatic migration on updates

### 🌐 Browser Support

- **Chrome** 88+ (Manifest V3)
- **Edge** 88+ (Manifest V3)
- **Brave** 88+ (Manifest V3)
- **Firefox** 91+ (Manifest V2)

### 🐛 Enhanced Error Handling

- **Specific Error Messages**:
  - Timeout errors (ETIMEDOUT) with increase timeout suggestion
  - Connection refused (ECONNREFUSED) with server check guidance
  - DNS errors (ENOTFOUND) with URL verification help
  - CORS errors with explanation and solutions
  - SSL/TLS certificate errors with security info
  - Network errors with connectivity checks
  - JSON parse errors with response preview
  - Generic errors with detailed error messages
- **User-Friendly Guidance**: Each error includes actionable steps to resolve the issue
- **Toast Notifications**: Immediate visual feedback for all errors

### 📦 What's Included

- Full-page browser extension with optimized layout
- Comprehensive help documentation
- Getting started guide
- Example environments and variables
- Privacy policy and security documentation
- Support resources (GitHub, Buy Me a Coffee)

### 🎯 Perfect For

- API development and testing
- Frontend/backend developers
- QA engineers testing APIs
- DevOps debugging endpoints
- Anyone needing a privacy-focused Postman alternative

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
