<a href="https://www.playpingpong.app/"><img src="https://www.playpingpong.app/logo.png" alt="PingPong" width="96" height="96"></a>

# @pingpong-js/plugin-cache

**A response cache for [`@pingpong-js/fetch`](https://www.npmjs.com/package/@pingpong-js/fetch).** It answers repeated requests from memory, localStorage or IndexedDB, and merges identical requests that are on their way at the same time.

[![npm version](https://img.shields.io/npm/v/@pingpong-js/plugin-cache)](https://www.npmjs.com/package/@pingpong-js/plugin-cache)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## Why PingPong

PingPong is part of building an API, from day one. It isn't one more testing tool that comes in when the work is done.

Usually, the same knowledge about an API is written down again and again: as a request someone tries out, as a shared collection, as a test, as a script for CI and as documentation. The copies drift apart, and nobody knows which one is right. With PingPong, the first request you try while writing an endpoint **becomes** the test that protects it, the collection your team shares and the check that runs before every release. It is all kept as plain text in your project, so it grows with your API.

[Read the whole story](https://github.com/play-pingpong) and see how a project develops from the first request to CI.

## What this plugin adds

Applications often ask for the same data several times: when components need the same user, or when someone goes back to a page. A cache makes these requests instant and takes load off the server. This plugin adds one to your HTTP client without changing the code that sends requests. It also makes sure that people with different logins never see each other's data.

## Installation

```bash
npm install @pingpong-js/fetch @pingpong-js/plugin-cache
```

It needs `@pingpong-js/fetch` 2 or 3, and Node.js 18.17 or newer, or a current browser. Fetch 3 itself needs Node.js 22.19.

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
| `maxStale` | 1 hour | With `staleWhileRevalidate`: how long after `ttl` an old response may still be returned |
| `respectCacheControl` | `false` | Also follows `max-age` and `no-cache` in the `Cache-Control` header of the response |
| `keyGenerator` | see below | Decides which requests count as the same |
| `name` | `'pingpong-cache'` | Name of the entry in localStorage or of the IndexedDB database |

## What is cached

Only successful responses (status 2xx) are stored. Two requests count as the same if the method, the address, the body and all headers match. A header that changes with every request, such as a request ID, therefore means nothing is ever found: use your own `keyGenerator` then, and include everything that says who asks.

Not stored: responses with `Cache-Control: no-store` or `private`, and responses whose `Vary` header names a header the request doesn't set. `Set-Cookie` is never stored or returned from the cache.

**Add the cache last,** after all middleware that changes who asks, for example one that signs in or renews a token. The cache only sees what reaches it. If middleware behind it changes a request, the response isn't stored, so nothing is mixed up, but nothing is cached either. The same applies to `withDedupe()`. What a custom `fetch` or a browser adds by itself, such as cookies, is not visible at all: don't share a cache between clients that differ only in that.

With `staleWhileRevalidate`, an old response is removed when the server answers the update with a 4xx or with something that may not be stored.

**Mind sensitive data:** everyone who can use the browser profile can read what is in localStorage and IndexedDB. Call `cache.clear()` when someone signs out.

## Managing the cache

| Method | Description |
|---|---|
| `get(url)` | Returns a cached response |
| `set(url, data, ttl?)` | Stores data for an address, for requests without headers. With a `baseURL` the whole path is enough |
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

## The PingPong family

Every product can be used on its own. The web app, the command line and Core all work with the same projects.

| Product | Use it to | Status |
|---|---|---|
| [**Web app**](https://www.playpingpong.app/table/) | Build requests, collections and test suites, run them, and see why something failed | Available |
| [**Browser extension**](https://github.com/play-pingpong/pingpong-extension) | Let the web app reach servers that don't allow requests from web pages | Available for [Chrome](https://chromewebstore.google.com/detail/pingpong-api-testing-tool/gbabdmkdmcdoiniobiijnlkamaplleaa) and [Firefox](https://addons.mozilla.org/firefox/addon/pingpong-api-testing-tool/), in review for Safari |
| [**Command line**](https://github.com/play-pingpong/pingpong-cli) | Run projects in a terminal and in CI/CD | Available |
| [**Core**](https://www.npmjs.com/package/@pingpong-js/core) | Run projects from your own JavaScript code | Available |
| [**Fetch**](https://www.npmjs.com/package/@pingpong-js/fetch) | Call APIs from your application | Available |
| [**Project format**](https://github.com/play-pingpong/pingpong-format) | Understand the files of a project, or build a tool of your own | Available |

## Help and development

- **Questions and problems:** the [support page](https://www.playpingpong.app/support) helps with common ones and says how to reach us.
- **Bugs and ideas:** open an [issue](https://github.com/play-pingpong/pingpong-js/issues).
- **What has changed:** see the [changelog](https://github.com/play-pingpong/pingpong-js/blob/trunk/packages/plugin-cache/CHANGELOG.md).
- **Working on the code:** the [development guide](https://github.com/play-pingpong/pingpong-js/blob/trunk/DEVELOPMENT.md) explains the setup, the structure and the tests. The [contributing guide](https://github.com/play-pingpong/.github/blob/trunk/CONTRIBUTING.md) applies to all PingPong projects.
- **Security problems:** please report them [privately](https://github.com/play-pingpong/.github/blob/trunk/SECURITY.md).

## License

MIT. PingPong is a product of [0xlabs.space](https://www.0xlabs.space), developed by [0xdps](https://www.dps.codes/).
