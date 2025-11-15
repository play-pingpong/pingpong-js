# Changelog

All notable changes to @0xdps/pingpong-core will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Initial stable release

## [1.0.0] - 2024-11-15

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

---

## Future Plans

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

---

## Links

- [npm Package](https://www.npmjs.com/package/@0xdps/pingpong-core)
- [GitHub Repository](https://github.com/0xdps/pingpong-extension)
- [Issues](https://github.com/0xdps/pingpong-extension/issues)
- [Discussions](https://github.com/0xdps/pingpong-extension/discussions)
