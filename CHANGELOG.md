# Changelog

All notable changes to PingPong products will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

> **Note:** This is a unified changelog for all PingPong products. Click on each product section below to see detailed changes.

---

## [Unreleased]

<details>
<summary><strong>🌐 Browser Extension</strong> - Click to expand</summary>

### Changed
- **New Design**: Every screen is rebuilt, with a light and a dark theme that follow your system
- **Side Panel**: The toolbar button opens PingPong next to the page you are on instead of in a new tab. "Open in workspace" continues in a full tab
- Settings, environments, collection settings and runs open in tabs, so open requests stay as they are
- Assertions are called checks. The settings of a request are in its menu
- The question about a passphrase waits in History instead of appearing on the first start
- While an encrypted history is locked, new requests aren't added to it. They used to be saved unencrypted
- Backups and exports no longer contain credentials, also those typed in a request. A message names the requests they were left out of
- `{{name}}` is the only way to write a variable. `$name` and `${name}` in your collections are updated once, and `$id` in a GraphQL query stays as it is
- The history keeps up to about 4 MB, and no bodies over 1 MB, so it can't fill the browser's storage. The limit on the number of requests counts for each workspace
- **Postman Import** keeps authorization, also of folders and the collection, url-encoded forms, GraphQL bodies, variables, and headers and parameters that are switched off. It lists what isn't supported
- **Postman Export** has authorization, variables, and headers that are switched off. Secret values are left out
- Needs Chrome 114 or Firefox 128
- The project is now at [play-pingpong/pingpong-js](https://github.com/play-pingpong/pingpong-js), and its links lead there
- PingPong starts empty. The 100 example requests that used to be added are now a small example you can open: five requests with checks and a test suite, at [LeMock](https://www.lemock.dev). An example you already have stays, with its addresses updated because `mockly.codes` is offline
- **Settings** are in one list with a menu. "Export data" and "Import data" are now "Back up everything" and "Restore a backup"
- **Shared Project Format**: Requests, assertions and collection runs now use the same engine and rules as the [PingPong project format](format/README.md)
  - A mistake in a request, such as an unknown variable, is reported before anything is sent
  - Requests without an `Accept` or `Content-Type` header get the format's defaults
  - Custom JavaScript assertions, which never ran, are reported as unsupported
- **Build System Migration**: Migrated from Webpack 5 to Vite 5 for faster builds and better developer experience
  - Faster build times with esbuild
  - Improved hot module replacement in development
  - Simpler configuration and better TypeScript support
- **Architecture Refactor**: Migrated to `pingpong-fetch` for HTTP requests
  - Extension now uses universal HTTP client (`pingpong-fetch`) that works in both Node.js and browsers
  - Improved bundling with conditional exports
  - Smaller bundle size (no Node.js-specific dependencies in browser builds)
- Request timeout now configurable via Settings panel (dynamically loaded from storage)
- Updated documentation to reflect new 4-product architecture (Extension, CLI, Fetch (pingpong-fetch), Core (pingpong-core))

### Fixed
- The PWA showed a blank page
- **Run Collection** did nothing, the collection properties panel crashed, and environment variables couldn't be saved
- Opening a saved request dropped its authorization and assertions, and rewrote its url
- Saving a request inside a folder reported success without saving it
- Settings and form fields from one request or tab showed up in another
- Url-encoded form fields were never sent
- Collection variables, environment binding and nested folders were ignored by the runner
- Dropping a request on another collection deleted it
- Open requests that weren't saved, and the results of a run, were lost when PingPong closed. They open again the next time
- A collection run stopped when you switched to another workspace
- When a value couldn't be saved from a response, its checks weren't reported
- Images, PDFs and other files were damaged. They can be saved as the server sent them
- Requests were saved unencrypted when another open page had set the passphrase
- Importing a backup deleted the encrypted history
- Secret variables of a collection had no value in its requests
- A new name given in the sidebar was undone by saving the open request
- Headers that the browser doesn't let extensions set, such as `Cookie` and `User-Agent` in Chrome, were left out without a word
- Build errors related to Node.js `node:*` protocol imports
- Browser extension now correctly uses browser-specific HTTP client entry point

### Removed
- Binary bodies, which never worked
- Settings for the HTTP version, which browsers don't let extensions choose, and for the headers view, debug mode, and hiding time and size
- The help panel. Settings lists the keyboard shortcuts
- The copy of the last 15 requests that was kept in the browser account and never used

### Added
- **Collection Runs**: A new screen with every request by folder, the reason for each failure in words, and the checks, the response and what was sent next to it. Requests that only suffer from another failure are "not sent"
- **Earlier Runs**: The last 20 runs of a collection, without their responses. See what is new since the last one, what fails often, and compare two
- Run a collection several times, or once for each row of a CSV or JSON file. The set up is remembered, and says when a request needs a value from one that is off
- **After Response**: Checks and saved values are together in one tab. Click a value in a response to save it as a variable or to check it, and keep it for this session or in the environment
- **Missing Values**: When a variable has no value, fill it in on the spot, or first send the request that saves it
- **Forms with Files**, which drop in from your computer, and **GraphQL** requests with their own editor and variables
- **OAuth 2.0**: Sign in with your browser and PKCE, or with the client's own secret. Tokens are renewed and never exported. The extension asks for the `identity` permission for this
- Cancel a request that is on its way
- Preview images, and see what changed since the last response to the same request
- The line of a JSON body that a server complains about is marked, with its message
- See the address with its variables filled in, and where inherited auth comes from
- **Collection and Folder Settings**: Set auth, headers, variables, checks, the timeout and redirects once for every request in a collection or a folder, and see which requests use the auth. The overview has the last run, and the values the requests need with a way to fill in what is missing
- **Suite Editor**: Make test suites, and choose their requests, order, environment, and what happens when a request fails
- **Environments Side by Side**: Compare and edit the values of all environments in one table, which marks what isn't set
- **Import**: See what is in a file before it comes in, and update a collection from a newer file without losing ids, secret values or credentials you typed
- **Export**: Choose the format and the environments, and see what stays on your device. Tokens and passwords you typed can become secret variables with one click
- **First Start**: Send a request right away, bring your collections, or look at an example
- **Search Everything**: Find requests, history, variables and commands with the search button or `Cmd/Ctrl+Shift+P` (`Cmd/Ctrl+J` in Firefox), and send a request from there. Type `>` for commands only
- **Closing a Tab** shows what would be lost, next to what is saved, and can save it. Credentials are hidden. A request that was never saved also asks, unless it is in the history
- **Storage Meter**: See how full the browser's storage is, and what takes it
- Choose the text size of the editors
- The environment menu shows the address of each environment
- **Workspaces**: Keep the collections, environments and history of different products apart
- **Past Requests**: Open any request from the history to see the address, headers and body as they were sent, its response, how often and how fast it was sent, and what changed in the saved request since. Secret values and credentials are hidden
- **Compare Responses**: See in words and line by line what changed between two responses, in their bodies and headers. Choose any earlier response for each side
- Replay or edit any request from the history
- Unlock an encrypted history right where it is shown
- Rename, duplicate and move folders
- **Project Import and Export**: Open and save PingPong and OpenCollection projects as `.zip` files. Files, fields and comments the extension doesn't use are kept, and secret values are never exported
- **Test Suites**: Run the suites that came with a project
- Support for `pingpong-fetch` universal HTTP client
- Collections management with folders and organization
- **Folder Creation UI**: Create new folders within collections with visual UI button and inline form
- Collection runner for sequential request execution with variable chaining
- **Collection-Level Assertions**: Global assertions that apply to all requests when running collections
- **Folder-Based Request Selection**: Select entire folders or individual requests to run in Collection Runner
  - Hierarchical folder view with expand/collapse
  - Three-state checkboxes (checked, unchecked, indeterminate)
  - Select All / Deselect All buttons
  - Visual selection counts per folder
  - Only selected requests execute during collection run
- Assertions panel for response validation
- JSONPath filtering in response viewer
- Configurable timeout setting (loads from Settings, defaults to 30 seconds)
- Multi-tab support for working on multiple requests simultaneously
- Environment variable support with `{{VAR}}` syntax
- Enhanced settings panel with more customization options
- Collection import/export (Postman v2.1.0 format compatibility)
- Environment variable import/export with encryption
- Request history encryption with AES-256-GCM
- Passphrase protection for sensitive data

</details>

<details>
<summary><strong>⚡ CLI (pingpong-cli)</strong> - Click to expand</summary>

### Added
- Initial stable release

</details>

<details>
<summary><strong>🚀 Fetch (pingpong-fetch)</strong> - Click to expand</summary>

### Added
- **Axios-style `response.data`** - Auto-parsed JSON responses without calling `.json()`
  - JSON is automatically parsed and available via `response.data`
  - Full TypeScript generics support: `get<User>()`, `post<T>()`, etc.
  - Opt-out with `{ json: false }` for non-JSON responses
- **`pingpong` default export** - Import as `import pingpong from '@pingpong-js/fetch'`
  - More intuitive API: `pingpong.get()`, `pingpong.post()`, etc.
  - Better brand recognition in the developer community
- **Event Listeners (Interceptors)** - Hook into HTTP lifecycle
  - `onRequest(fn)` - Called before each request, can modify request
  - `onResponse(fn)` - Called after each response, can modify response
  - `onError(fn)` - Called when a request fails
  - `onRetry(fn)` - Called before each retry attempt
  - `onAbort(fn)` - Called when a request is aborted
  - Support for multiple listeners per event type
  - Easy cleanup with unsubscribe functions and `off()` method

### Changed
- Renamed `getHeader()` to `header()` for cleaner API
  - `response.header('content-type')` instead of `response.getHeader('content-type')`
- All convenience methods now support TypeScript generics
  - `get<T>()`, `post<T>()`, `put<T>()`, `patch<T>()`, `delete<T>()`

</details>

<details>
<summary><strong>📦 Core (pingpong-core)</strong> - Click to expand</summary>

### Added
- Initial stable release

</details>

---

## [1.0.0] - 2024-12-XX

<details>
<summary><strong>🌐 Browser Extension</strong> - Click to expand</summary>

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
  - Import/Export environments (JSON format)
- **Variable Resolution**:
  - Use `{{VARIABLE_NAME}}` syntax anywhere (URLs, headers, body, auth)
  - Real-time variable interpolation
  - Support for nested and complex variable structures
  - Variable chaining in Collection Runner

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

#### Collections & Organization
- **Collections Management**:
  - Create unlimited collections with custom names and descriptions
  - Organize requests into folders (nested folders supported)
  - Drag-and-drop organization
  - Collection-level base URLs and shared settings
  - Import/Export collections in Postman v2.1.0 format
  - Clone collections and requests
- **Collection Runner**:
  - Run entire collections or specific requests sequentially
  - Variable extraction and chaining between requests
  - Per-request delay configuration
  - Stop on error or continue on failure
  - Real-time execution progress with visual feedback
  - Response preview for each request in the run
  - Export collection run results

#### Assertions & Validation
- **Assertion Engine**:
  - Validate HTTP status codes
  - Check response headers (existence, values, patterns)
  - Validate response body (JSON path, text contains, regex)
  - Response time validation
  - Add multiple assertions per request
- **Assertion Results Panel**:
  - Visual pass/fail indicators
  - Detailed error messages for failed assertions
  - Assertion execution time tracking
  - Export assertion results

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
  - Assertions tab with validation results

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
  - `pingpong-fetch` universal HTTP client
  - Support for HTTP/1.1 and HTTP/2
  - Cookie management (CookieJar from `pingpong-core`)
  - Variable resolution (VariableResolver from `pingpong-core`)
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

</details>

<details>
<summary><strong>⚡ CLI (pingpong-cli)</strong> - Click to expand</summary>

### Added
- Fast HTTP client built with Undici (2-3x faster than native fetch)
- Interactive request mode with guided prompts
- Collections management for organizing requests
- Environments with variable substitution ({{VAR}}, ${VAR}, $VAR)
- Request chaining with JSONPath extraction (--extract flag)
- Cookie management with persistent storage and domain/path handling
- Response assertions for CI/CD pipelines (--assert flag)
- Load testing with detailed metrics and real-time display
  - Concurrent request handling (-c flag)
  - Duration-based testing (--duration flag)
  - Rate limiting (--rate flag)
  - Ramp-up support (-r flag)
  - Collection load testing (--load flag)
  - Percentile latency calculations (p95, p99)
  - Virtual user simulation
  - Status code distribution
  - Error breakdown
  - JSON export (-o flag)
- File upload support with multipart form data (-f flag)
- Proxy support for routing requests (-x flag)
- Request history with auto-save and management
- JSON file support for collections (--file flag)
- Export/Import functionality for collections and history
- Beautiful, colorful output with syntax highlighting
- Configuration management (timeout, history size, theme)

### Features
- **Commands**: send, request, collection, env, load, history, cookies, config
- **Request Options**: headers (-H), body (-d), files (-f), timeout (-t), proxy (-x)
- **Chaining**: Extract values with JSONPath, use in subsequent requests
- **Assertions**: Validate status, headers, body, response time
- **Collections**: Base URLs, request templates, variable chaining
- **Environments**: Switch between dev/staging/prod configurations
- **Load Testing**: Real-time metrics, performance indicators, detailed reports
- **Cookie Jar**: Automatic cookie capture and sending
- **History**: Last 100 requests with full details
- **Interactive Mode**: Build requests with CLI prompts

### Technical
- Built with TypeScript
- Uses Undici for HTTP client
- Conf for persistent storage
- Commander for CLI framework
- Chalk, Ora, Inquirer for beautiful UI
- CLI Table3 for formatted output
- Zero telemetry or tracking

### Storage
All data stored in `~/.config/pingpong/`:
- `collections.json` - Request collections
- `environments.json` - Environment variables
- `history.json` - Request history
- `cookies.json` - Cookie storage
- `config.json` - CLI configuration

### Documentation
- Complete CLI usage guide
- Request chaining examples
- Load testing best practices
- CI/CD integration examples
- Collection workflow examples

</details>

<details>
<summary><strong>🚀 Fetch (pingpong-fetch)</strong> - Click to expand</summary>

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

</details>

<details>
<summary><strong>📦 Core (pingpong-core)</strong> - Click to expand</summary>

### Added
- **VariableResolver** - Environment variable substitution utility
  - Supports multiple formats: {{VAR}}, ${VAR}, $VAR
  - Nested object support
  - Deep object resolution
- **CookieJar** - Cookie management with full RFC 6265 compliance
  - Domain and path matching
  - Expiration handling
  - HttpOnly and Secure flags
  - Export/Import functionality
- **JSONPath** - JSON value extraction utility
  - Root property access ($.property)
  - Nested property access ($.nested.value)
  - Array indexing ($.array[0], $.array[-1])
  - Wildcard support ($.array[*])
- **AssertionEngine** - Response validation utility
  - Status code assertions
  - Response time assertions
  - Header assertions
  - JSON body assertions
  - Operators: ==, !=, >, >=, <, <=, exists, contains, startsWith, endsWith
- **LoadTester** - Performance testing utility
  - Concurrent request handling
  - Duration-based testing
  - Rate limiting with arrival rates
  - Ramp-up support
  - Phase-based load testing
  - Virtual user simulation
  - Detailed metrics collection:
    - Latency percentiles (min, mean, median, p95, p99, max)
    - Throughput (requests/sec, bytes/sec)
    - Status code distribution
    - Error breakdown
    - Virtual user statistics

### TypeScript Types
- `Cookie` - Cookie object interface
- `LoadTestConfig` - Load test configuration
- `LoadTestPhase` - Load test phase definition
- `LoadTestResult` - Load test results
- `LoadTestMetrics` - Performance metrics
- `LoadTestScenario` - Scenario configuration
- `LoadTestOptions` - Advanced options
- `AssertionResult` - Assertion validation result
- `HttpResponse` - HTTP response structure

### Features
- Zero external dependencies
- Full TypeScript support with strict mode
- Works in Node.js and browser environments
- Tree-shakeable ES modules
- CommonJS compatibility
- Comprehensive type definitions

### Documentation
- Complete API documentation
- Usage examples for all utilities
- TypeScript type definitions
- Integration examples

### Technical
- Built with TypeScript 5.x
- Strict type checking
- No runtime dependencies
- ESM and CommonJS builds
- Source maps included

</details>

---

## Future Plans

<details>
<summary><strong>🌐 Browser Extension</strong> - Click to expand</summary>

### ✅ Completed Features (Now in v1.0.0)
- [x] Export/Import collections (Postman format support)
- [x] Environment variables support (with encryption)
- [x] Request chaining (via Collection Runner)
- [x] Response assertions (AssertionsPanel)
- [x] Folder creation UI within collections
- [x] Collection-level assertions (global assertions for collection runner)

### Planned for v1.1.0
- [ ] Request templates
- [ ] Bulk operations on history (select multiple, delete, export)
- [ ] Custom theme editor (color customization)
- [ ] Enhanced cURL export (additional formats)
- [ ] Response diffing (compare two responses)

### Planned for v2.0.0 (Better suited for Desktop App)
- [ ] WebSocket support (browser limitations apply)
- [ ] GraphQL support (introspection, schema validation)
- [ ] Mock responses / Mock server
- [ ] Team collaboration features (sharing, sync)
- [ ] Pre-request scripts / Post-response scripts
- [ ] Advanced authentication flows (OAuth 2.0)

</details>

<details>
<summary><strong>⚡ CLI (pingpong-cli)</strong> - Click to expand</summary>

### Planned for v1.1.0
- [ ] GraphQL introspection
- [ ] WebSocket support
- [ ] Request templates
- [ ] Custom scripts (pre-request, post-request)
- [ ] HTML/XML response formatting
- [ ] CSV export for load test results

### Planned for v2.0.0
- [ ] Cloud sync (optional)
- [ ] Team collaboration features
- [ ] Mock server
- [ ] API documentation generation
- [ ] Contract testing

</details>

<details>
<summary><strong>🚀 Fetch (pingpong-fetch)</strong> - Click to expand</summary>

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

</details>

<details>
<summary><strong>📦 Core (pingpong-core)</strong> - Click to expand</summary>

### Planned for v1.1.0
- [ ] XML/HTML parsing utilities
- [ ] Schema validation (JSON Schema)
- [ ] Request builder utility
- [ ] Response transformer utility
- [ ] Rate limiter utility

### Planned for v2.0.0
- [ ] GraphQL utilities
- [ ] WebSocket utilities
- [ ] Streaming response handling
- [ ] Advanced JSONPath features (filters, expressions)
- [ ] Mock server utilities

</details>

---

## Links

- [GitHub Repository](https://github.com/play-pingpong/pingpong-js)
- [Issues](https://github.com/play-pingpong/pingpong-js/issues)

---

**Note:** Individual product changelogs are also available:
- [CLI Changelog](packages/cli/CHANGELOG.md) - Detailed CLI changes
- [Fetch Changelog](packages/fetch/CHANGELOG.md) - Detailed Fetch changes
- [Core Changelog](packages/core/CHANGELOG.md) - Detailed Core changes
