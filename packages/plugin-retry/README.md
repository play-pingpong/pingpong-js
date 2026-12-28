<a href="https://www.playpingpong.app/"><img src="https://www.playpingpong.app/logo.png" alt="PingPong" width="96" height="96"></a>

# @pingpong-js/plugin-retry

**Keeps your application working when a server is slow, overloaded or down.** Retries, a circuit breaker, rate limiting, timeouts, fallback data and request hedging for [`@pingpong-js/fetch`](https://www.npmjs.com/package/@pingpong-js/fetch).

[![npm version](https://img.shields.io/npm/v/@pingpong-js/plugin-retry)](https://www.npmjs.com/package/@pingpong-js/plugin-retry)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## Why PingPong

PingPong is part of building an API, from day one. It isn't one more testing tool that comes in when the work is done.

Usually, the same knowledge about an API is written down again and again: as a request someone tries out, as a shared collection, as a test, as a script for CI and as documentation. The copies drift apart, and nobody knows which one is right. With PingPong, the first request you try while writing an endpoint **becomes** the test that protects it, the collection your team shares and the check that runs before every release. It is all kept as plain text in your project, so it grows with your API.

[Read the whole story](https://github.com/play-pingpong) and see how a project develops from the first request to CI.

## What this plugin adds

Requests fail for reasons that have nothing to do with your code: a deployment, a short overload, a lost connection. Many of these problems are gone a second later, but a careless retry makes an overload worse. This plugin contains the established patterns for this, ready to combine:

| Pattern | Helps when |
|---|---|
| [Retries](#retries) | a failure is temporary |
| [Circuit breaker](#circuit-breaker) | a server is down, and further requests only make you wait |
| [Rate limit](#rate-limit) | an API allows only a certain number of requests |
| [Timeouts](#timeouts) | some methods need more time than others |
| [Fallback](#fallback) | old or default data is better than none |
| [Hedging](#hedging) | a few requests are much slower than the rest |

## Installation

```bash
npm install @pingpong-js/fetch @pingpong-js/plugin-retry
```

It needs `@pingpong-js/fetch` 2 or 3, and Node.js 18.17 or newer, or a current browser. Fetch 3 itself needs Node.js 22.19.

## Quick start

All patterns are middleware, which you add with `use`. The first one is the outermost, so the order matters. This one works well:

```typescript
import pingpong from '@pingpong-js/fetch';
import { createCircuitBreaker, withAdvancedRetry, withFallback, withRateLimit } from '@pingpong-js/plugin-retry';

const api = pingpong.create({ baseURL: 'https://api.example.com', timeout: 5000 });
const breaker = createCircuitBreaker({ failureThreshold: 5 });

api.use(withFallback({ fallbackData: { users: [] } })); // when all else fails
api.use(withAdvancedRetry({ maxRetries: 3 }));
api.use(breaker.middleware);                            // counts each try
api.use(withRateLimit({ maxRequests: 10 }));
```

## Retries

`withAdvancedRetry(options?)` replaces the simple setting `retries` of the client.

| Option | Default | Description |
|---|---|---|
| `maxRetries` | `3` | Maximum number of additional attempts |
| `baseDelay`, `maxDelay` | `1000`, `30000` | Shortest and longest delay in milliseconds |
| `backoff` | `'exponential'` | How the delay grows: `'exponential'`, `'linear'`, `'constant'`, `'fibonacci'` or `'decorrelated'` |
| `jitter` | `'full'` | Makes delays random, so that many clients don't return at the same moment. `'full'` starts from 0, `'equal'` from half of the delay, `'none'` turns it off |
| `retryStatusCodes` | 408, 429, 500, 502, 503, 504 | Status codes to retry. A missing response is always retried |
| `retryCondition` | | A function that decides instead |
| `retryMethods` | all except POST and PATCH | Repeating POST or PATCH could do something twice |
| `respectRetryAfter` | `true` | Waits as long as the server asks for. If that is longer than `maxDelay`, there is no retry |
| `onRetry` | | Called as `(attempt, delay, response)` before each delay |

## Circuit breaker

After several failures in a row, the circuit breaker opens: requests are no longer sent and throw a `CircuitOpenError` immediately. After a while it lets single requests through, and closes again when they succeed.

```typescript
import pingpong from '@pingpong-js/fetch';
import { CircuitOpenError, createCircuitBreaker } from '@pingpong-js/plugin-retry';

const breaker = createCircuitBreaker({ onStateChange: (state, before) => { console.log(before, state); } });
const api = pingpong.create({ baseURL: 'https://api.example.com' });
api.use(breaker.middleware);

try {
  await api.get('/users');
} catch (error) {
  if (error instanceof CircuitOpenError) console.log(error.message);
}
```

| Option | Default | Description |
|---|---|---|
| `failureThreshold` | `5` | Failures in a row that open the breaker |
| `successThreshold` | `2` | Successes that close it again |
| `timeout` | `30000` | Milliseconds until it tries again |
| `failureStatusCodes` | 500, 502, 503, 504 | Status codes that count as failures |
| `trackNetworkErrors` | `true` | Whether a missing response counts as a failure |
| `include`, `exclude` | | Patterns for addresses to watch or to ignore |
| `onStateChange` | | Called as `(state, previousState)` |

You can read its state with `getState()`, `getStats()` and `isHealthy()`, and change it with `reset()` and `trip()`. One breaker counts all addresses together, so create a separate one for each server.

## Rate limit

`withRateLimit({ maxRequests: 10, window: 1000 })` sends at most 10 requests within 1000 milliseconds. Further requests wait. With `strategy: 'reject'` they throw a `RateLimitError` instead. `onLimited(request, waitTime)` tells you when the limit is reached.

## Timeouts

`withTimeoutPlugin({ timeout: 10_000, methodTimeouts: { POST: 30_000 }, onTimeout })` sets timeouts for each method. A shorter timeout of a single request is kept.

## Fallback

`withFallback({ fallbackData })` fills `data` with your own data when a request fails. `withFallback({ fallbackFn: async (error, request) => … })` asks a function for it. The response keeps its status, so `ok()` still returns `false`. `triggerStatusCodes` defines which status codes count as a failure. By default, these are all from 400 on.

## Hedging

`withHedge({ hedgeDelay: 100, maxHedges: 2 })` sends a GET request again if there is no response after 100 milliseconds, uses the first good response and cancels the others. If one of the extra requests is turned down, for example by a rate limit or an open circuit breaker, the ones on their way still count. This shortens the slowest requests, at the price of more load on the server.

## Migrating from version 1

In version 1, only the circuit breaker had an effect. In version 2, everything is added with `use` instead of `onRequest`, `onResponse`, `onError` and `onRetry`. For the circuit breaker, write `api.use(breaker.middleware)`.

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
- **What has changed:** see the [changelog](https://github.com/play-pingpong/pingpong-js/blob/trunk/packages/plugin-retry/CHANGELOG.md).
- **Working on the code:** the [development guide](https://github.com/play-pingpong/pingpong-js/blob/trunk/DEVELOPMENT.md) explains the setup, the structure and the tests. The [contributing guide](https://github.com/play-pingpong/.github/blob/trunk/CONTRIBUTING.md) applies to all PingPong projects.
- **Security problems:** please report them [privately](https://github.com/play-pingpong/.github/blob/trunk/SECURITY.md).

## License

MIT. PingPong is a product of [0xlabs.space](https://www.0xlabs.space), developed by [0xdps](https://www.dps.codes/).
