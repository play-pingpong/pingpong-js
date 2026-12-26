# Changelog

## [2.0.0] - 2026-12-26

### Changed
- Needs `@pingpong-js/fetch` 2, and is added with `use(cache.middleware)`
- `getStats()` gives a promise, and `withCachePlugin` is gone

### Fixed
- Nothing was ever answered from the cache
- Parallel answers were kept under the wrong address, and the one of a POST as if it came from a GET
- `withDedupe` did nothing
- People with different tokens would have got each other's answers
- `ttl: 0` kept answers for 5 minutes, and a full or blocked storage stopped requests
