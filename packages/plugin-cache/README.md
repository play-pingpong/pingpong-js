<a href="https://www.playpingpong.app/"><img src="https://www.playpingpong.app/logo.png" alt="PingPong" width="96" height="96"></a>

# @pingpong-js/plugin-cache

**A response cache for [`@pingpong-js/fetch`](https://www.npmjs.com/package/@pingpong-js/fetch).** It answers repeated requests from memory, localStorage or IndexedDB, and merges identical requests that are on their way at the same time.

[![npm version](https://img.shields.io/npm/v/@pingpong-js/plugin-cache)](https://www.npmjs.com/package/@pingpong-js/plugin-cache)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

It is part of [PingPong](https://github.com/play-pingpong), an open-source toolkit for working with HTTP APIs.

## Why use it

Applications often ask for the same data several times: when components need the same user, or when someone goes back to a page. A cache makes these requests instant and takes load off the server. This plugin adds one to your HTTP client without changing the code that sends requests. It also makes sure that people with different logins never see each other's data.

## Installation

```bash
npm install @pingpong-js/fetch @pingpong-js/plugin-cache
```

It needs `@pingpong-js/fetch` 2, and Node.js 18.17 or newer, or a current browser.

## Quick start

```typescript
import pingpong from '@pingpong-js/fetch';
import { createCache } from '@pingpong-js/plugin-cache';

const api = pingpong.create({ baseURL: 'https://api.example.com' });
const cache = createCache({ ttl: 60_000 });
api.use(cache.middleware);

await api.get('/users'); // asks the server
await api.get('/users'); // comes from the cache

await cache.invalidate('/users');
```

## Options

`createCache(options)` accepts:

| Option | Default | Description |
|---|---|---|
| `storage` | `'memory'` | `'memory'` is fast and gone after a reload. `'localStorage'` keeps small amounts of data, `'indexeddb'` larger ones |
| `ttl` | 5 minutes | Milliseconds that a response stays fresh. `0` stores nothing |
| `maxEntries` | `100` | Maximum number of responses. The oldest are removed first |
| `methods` | `['GET']` | Methods whose responses are cached |
| `include`, `exclude` | | Patterns for addresses to cache or to skip |
| `staleWhileRevalidate` | `false` | Returns an expired response at once and updates it in the background |
| `respectCacheControl` | `false` | Follows the `Cache-Control` header of the response |
| `keyGenerator` | see below | Decides which requests count as the same |
| `name` | `'pingpong-cache'` | Name of the entry in localStorage or of the IndexedDB database |

## What is cached

Only successful responses (status 2xx) are stored. Two requests count as the same if the method, the address, the body and these headers match: `Authorization`, `Cookie`, `X-API-Key`, `Accept` and `Accept-Language`. A response that depends on any other header, according to its `Vary` header, isn't stored.

**Mind sensitive data:** everyone who can use the browser profile can read what is in localStorage and IndexedDB. Call `cache.clear()` when someone signs out.

## Managing the cache

| Method | Description |
|---|---|
| `get(url)` | Returns a cached response |
| `set(url, data, ttl?)` | Stores data for an address |
| `invalidate(url, method?)` | Removes the responses for one address |
| `invalidatePattern(pattern)` | Removes all responses whose address matches |
| `clear()` | Removes everything |
| `getStats()` | Returns `{ hits, misses, entries, size }` |
| `getHitRate()` | Returns the share of requests answered from the cache, from 0 to 1 |

All methods except `getHitRate` return a promise. If the client has a `baseURL`, you can leave out the server, but not its path: use `/v1/users` for `https://api.example.com/v1/users`.

## Merging identical requests

`withDedupe()` works without a cache. While a request is on its way, identical ones wait for its response instead of being sent.

```typescript
import pingpong from '@pingpong-js/fetch';
import { withDedupe } from '@pingpong-js/plugin-cache';

const api = pingpong.create({ baseURL: 'https://api.example.com' });
api.use(withDedupe());

// One request, three answers
await Promise.all([api.get('/users/1'), api.get('/users/1'), api.get('/users/1')]);
```

Requests with a `signal` are always sent separately, because cancelling one would cancel the others.

## Migrating from version 1

Version 1 counted hits, but still sent every request. In version 2:

- Add the cache with `api.use(cache.middleware)` instead of `onRequest(cache.request)` and `onResponse(cache.response)`.
- `getStats()` returns a promise.
- `withCachePlugin` has been removed. Use `createCache`.

## Contributing and support

The source is in [pingpong-js](https://github.com/play-pingpong/pingpong-js/tree/trunk/packages/plugin-cache). Please open [issues](https://github.com/play-pingpong/pingpong-js/issues) there, and see the [support page](https://www.playpingpong.app/support) for questions. The [changelog](https://github.com/play-pingpong/pingpong-js/blob/trunk/packages/plugin-cache/CHANGELOG.md) lists all changes.

## License

MIT. PingPong is a product of [0xlabs.space](https://www.0xlabs.space), developed by [0xdps](https://www.dps.codes/).
