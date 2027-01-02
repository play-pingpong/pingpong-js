# Changelog

## [Unreleased]

### Fixed
- Each new answer took longer the more there was in localStorage or IndexedDB, because all kept answers were read again. Now only their age is. The cache in IndexedDB starts over once

## [2.1.0] - 2026-12-27

### Security
- People could get each other's answers: when they were told apart by headers such as `X-Session-Id`, when `Authorization` was written in two spellings, or when middleware behind the cache or `withDedupe` added it. Please update if one client serves more than one person, as on a server
- Answers with `Cache-Control: no-store` or `private` are not kept, and `Set-Cookie` never

### Changed
- Works with `@pingpong-js/fetch` 2 and 3
- All headers tell requests apart. Answers kept by 2.0 in localStorage or IndexedDB are not used any more
- `staleWhileRevalidate` gives an old answer for at most `maxStale`, by default 1 hour

### Added
- The option `maxStale`

### Fixed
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
