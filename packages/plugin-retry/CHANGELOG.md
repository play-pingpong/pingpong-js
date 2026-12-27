# Changelog

## [2.1.0] - not released

### Changed
- Needs Node 22.19. Works with `@pingpong-js/fetch` 2 and 3

### Fixed
- A further request of `withHedge` that was turned down by a rate limit or circuit breaker failed the whole request, and could leave the circuit half-open for good
- `withAdvancedRetry` sent a used up `ReadableStream` again, and took `Retry-After: -1` for no pause

## [2.0.0] - 2026-12-26

### Changed
- Needs `@pingpong-js/fetch` 2, and everything is added with `use`

### Fixed
- `withAdvancedRetry`, `withFallback`, `withHedge` and `onTimeout` did nothing
- The circuit breaker ignored a server that is down, and let everything through at once when it tried again
- `withRateLimit` let too many requests through when they came at once
