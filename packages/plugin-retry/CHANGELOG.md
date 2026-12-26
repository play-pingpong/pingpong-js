# Changelog

## [2.0.0] - Unreleased

### Changed
- Needs `@pingpong-js/fetch` 2, and everything is added with `use`

### Fixed
- `withAdvancedRetry`, `withFallback`, `withHedge` and `onTimeout` did nothing
- The circuit breaker ignored a server that is down, and let everything through at once when it tried again
- `withRateLimit` let too many requests through when they came at once
