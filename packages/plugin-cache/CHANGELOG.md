# Changelog

## [2.1.0] - not released

### Changed
- Needs Node 22.19. Works with `@pingpong-js/fetch` 2 and 3
- All headers tell requests apart. Answers kept by 2.0 in localStorage or IndexedDB are not used any more
- Answers with `Cache-Control: no-store` or `private` are not kept, and `Set-Cookie` never
- `staleWhileRevalidate` gives an old answer for at most `maxStale`, by default 1 hour

### Added
- The option `maxStale`

### Fixed
- People could get each other's answers: by headers such as `X-Session-Id`, by `Authorization` in two spellings, or when middleware behind the cache or `withDedupe` added it
- An old answer stayed after the server refused the update
- Parallel answers went over `maxEntries`
- Changing the headers of an answer changed the kept one
- `set` with a path wasn't found when the client has a `baseURL`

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
