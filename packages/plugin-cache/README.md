<a href="https://www.playpingpong.app/"><img src="https://www.playpingpong.app/logo.png" alt="PingPong" width="96" height="96"></a>

# @pingpong-js/plugin-cache

Cache for [@pingpong-js/fetch](https://www.npmjs.com/package/@pingpong-js/fetch), in memory, localStorage or IndexedDB.

```bash
npm install @pingpong-js/fetch @pingpong-js/plugin-cache
```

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

| Option | Default | |
|---|---|---|
| `storage` | `'memory'` | Or `'localStorage'`, for a little that stays, or `'indexeddb'`, for much |
| `ttl` | 5 minutes | Milliseconds an answer counts as fresh. `0` keeps nothing |
| `maxEntries` | `100` | The oldest goes first |
| `methods` | `['GET']` | |
| `include`, `exclude` | | Patterns for addresses |
| `staleWhileRevalidate` | `false` | Answer with an old entry right away, and get a new one in the background |
| `respectCacheControl` | `false` | Do what `Cache-Control` of the answer says |
| `keyGenerator` | see below | Requests with the same key get the same answer |
| `name` | `'pingpong-cache'` | Name in localStorage or IndexedDB |

Only answers with a status 2xx are kept. The key is the method, the address, the body and the headers `Authorization`, `Cookie`, `X-API-Key`, `Accept` and `Accept-Language`, so two people never get each other's answers. An answer that depends on another header, by its `Vary`, isn't kept.

Answers in localStorage and IndexedDB can be read by everyone who can use that browser. Call `cache.clear()` when someone signs out.

## The cache

| | |
|---|---|
| `get(url)`, `set(url, data, ttl?)` | Read it, or put something in |
| `invalidate(url, method?)`, `invalidatePattern(pattern)`, `clear()` | Forget one address, some, or all |
| `getStats()`, `getHitRate()` | `{ hits, misses, entries, size }`, and a number from 0 to 1 |

All but `getHitRate` give a promise. With a `baseURL`, the path of an address is enough, with the one of the `baseURL`: `/v1/users` for `https://api.example.com/v1/users`.

## Equal requests only once

```typescript
import pingpong from '@pingpong-js/fetch';
import { withDedupe } from '@pingpong-js/plugin-cache';

const api = pingpong.create({ baseURL: 'https://api.example.com' });
api.use(withDedupe());

// One request, three answers
await Promise.all([api.get('/users/1'), api.get('/users/1'), api.get('/users/1')]);
```

Requests with a `signal` go their own way, because cancelling one would cancel the others.

## Coming from version 1

Version 1 counted hits, but sent every request anyway. It needs `@pingpong-js/fetch` 2 now, and is added with `use`: `api.use(cache.middleware)` instead of `onRequest(cache.request)` and `onResponse(cache.response)`. `withCachePlugin` is gone, and `getStats()` gives a promise.

---

PingPong is a product of [0xlabs.space](https://www.0xlabs.space), developed by [0xdps](https://www.dps.codes/).
