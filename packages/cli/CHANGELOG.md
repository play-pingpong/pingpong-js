# Changelog

All notable changes to pingpong-cli will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.1] - 2026-12-26

### Security
- The files in `~/.config/pingpong` are only for you. Everyone with an account on the computer could read and change them before, and they can hold tokens, passwords and cookies. Files you already have are changed the next time you run any command

## [2.0.0] - 2026-12-26

### Security
- Cookies for `.example.com` were also sent to `evilexample.com`, and every server could set cookies for any other

### Changed
- Commands that fail exit with 1. Before, some exited with 0: no answer from the server, an unknown variable, collection or environment, a value that isn't in the response, and failed exports and imports
- `send` uses the environment chosen with `env:use`, and so does `collection:run` without `--env`
- `send --extract` keeps the values in the active environment, for the next command. With `--no-save`, or without an active environment, they are not kept
- GET and HEAD can't have a body
- Needs Node 20

### Fixed
- Values saved with `collection:add --extract` reach the next requests of the collection, also in load tests and in collections saved by older versions
- `send --file` sends the files. Servers got unreadable text before
- Files can be read and written again: `--data @file`, `--output`, and the import and export of collections, history and cookies
- Redirects are followed, and `--timeout` stops slow servers
- Load tests count requests without an answer as failed. A server that was down had an "Excellent success rate"
- Checks with `>=` and `<=` on a body, and `body.x exists`
- Cookies keep their whole value, and deleted ones are gone
- A `$` in a value, and texts such as `$100`, are no longer an error

## [1.2.0] - 2025-12-27

### Changed
- **Import Updates** - CLI now imports HTTP types from `pingpong-fetch` instead of `pingpong-core`
  - `HttpRequest`, `HttpResponse`, `RequestOptions`, `HttpHeaders`, `HttpMethod` now imported from `pingpong-fetch`
  - Testing utilities continue to be imported from `pingpong-core`
  - **Reason**: Aligns with architecture refactor where HTTP types/utilities live in fetch package
  - **Impact**: No functional changes, ensures clean separation of concerns

### Technical
- Aligned with monorepo architecture: core = utilities, fetch = HTTP client + types
- All imports already in place; fetch package already a dependency

## [1.1.1] - 2025-12-12

### Fixed
- Fixed hardcoded version '1.0.0' - now dynamically reads from package.json
- CLI version command (`pingpong --version` or `pingpong -V`) now correctly displays current version

### Changed
- Updated `pingpong-fetch` dependency to ^1.2.0 (adds query params and case-insensitive headers)
- Updated `pingpong-core` dependency to ^1.1.0 (adds HTTP types and URL/header utilities)

### Benefits
- Version automatically updates with package.json changes
- Access to new fetch features: query parameters at client/request level
- Access to new core utilities: buildURL, getHeader, etc.
- Case-insensitive header support (RFC 2616 compliant)

## [1.1.0] - 2025-12-08

### Fixed
- Fixed ES module compatibility issue with `pingpong-fetch` package
- Changed module system from CommonJS to ES modules
- Added `ts-add-js-extension` to build process for proper ES module imports

### Changed
- Config files now consistently stored in `~/.config/pingpong/` on all platforms
- **macOS**: Changed from `~/Library/Preferences/pingpong-nodejs/` to `~/.config/pingpong/`
- **Linux**: Uses `~/.config/pingpong/` (unchanged)
- **Windows**: Uses `%USERPROFILE%\.config\pingpong\` for consistency
- Improved cross-platform config path handling

### Fixed
- Fixed ES module compatibility issue with `pingpong-fetch` package
- Changed module system from CommonJS to ES modules
- Added `ts-add-js-extension` to build process for proper ES module imports

### Changed
- Config files now consistently stored in `~/.config/pingpong/` on all platforms
- **macOS**: Changed from `~/Library/Preferences/pingpong-nodejs/` to `~/.config/pingpong/`
- **Linux**: Uses `~/.config/pingpong/` (unchanged)
- **Windows**: Uses `%USERPROFILE%\.config\pingpong\` for consistency
- Improved cross-platform config path handling

## [1.0.0] - 2025-12-07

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

---

## Future Plans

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

---

## Links

- [npm Package](https://www.npmjs.com/package/pingpong-cli)
- [GitHub Repository](https://github.com/play-pingpong/pingpong-js)
- [Issues](https://github.com/play-pingpong/pingpong-js/issues)
