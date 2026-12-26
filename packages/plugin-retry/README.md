<a href="https://www.playpingpong.app/"><img src="https://www.playpingpong.app/logo.png" alt="PingPong" width="96" height="96"></a>

# @pingpong-js/plugin-retry

Retries, circuit breaker, rate limit, timeouts, fallback and hedging for [@pingpong-js/fetch](https://www.npmjs.com/package/@pingpong-js/fetch).

```bash
npm install @pingpong-js/fetch @pingpong-js/plugin-retry
```

All of them are middleware, added with `use`. The first one added is the outermost, so this order makes sense:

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

`withAdvancedRetry(options?)` replaces the option `retries` of the client.

| Option | Default | |
|---|---|---|
| `maxRetries` | `3` | |
| `baseDelay`, `maxDelay` | `1000`, `30000` | Milliseconds of the first and the longest pause |
| `backoff` | `'exponential'` | Or `'linear'`, `'constant'`, `'fibonacci'` or `'decorrelated'` |
| `jitter` | `'full'` | Makes pauses random, from 0 or with `'equal'` from half. `'none'` doesn't |
| `retryStatusCodes` | 408, 429, 500, 502, 503, 504 | No answer at all counts too |
| `retryCondition` | | Decides instead |
| `retryMethods` | all but POST and PATCH | Those can do something twice |
| `respectRetryAfter` | `true` | Waits as long as the server says. If that is longer than `maxDelay`, there is no retry |
| `onRetry` | | `(attempt, delay, response)`, before each pause |

## Circuit breaker

After some failures in a row it stops sending, and requests throw a `CircuitOpenError`. Later it lets one request at a time through, and closes again when those work.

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

| Option | Default | |
|---|---|---|
| `failureThreshold`, `successThreshold` | `5`, `2` | Failures that open it, and successes that close it |
| `timeout` | `30000` | Milliseconds until it tries again |
| `failureStatusCodes` | 500, 502, 503, 504 | |
| `trackNetworkErrors` | `true` | Whether no answer is a failure |
| `include`, `exclude` | | Patterns for addresses |

`getState()`, `getStats()`, `isHealthy()`, `reset()` and `trip()` read and change it. It counts all addresses together, so use one for each server.

## Rate limit

`withRateLimit({ maxRequests: 10, window: 1000 })` sends at most 10 requests within a second. The others wait, or throw a `RateLimitError` with `strategy: 'reject'`. `onLimited(request, waitTime)` hears about them.

## Timeouts

`withTimeoutPlugin({ timeout: 10_000, methodTimeouts: { POST: 30_000 }, onTimeout })` sets them by method. A shorter one of the request stays.

## Fallback

`withFallback({ fallbackData })` or `withFallback({ fallbackFn: async (error, request) => … })` fills `data` when a request fails. The response keeps its status, so `ok()` is still false. `triggerStatusCodes` says which statuses count, by default all from 400 on.

## Hedging

`withHedge({ hedgeDelay: 100, maxHedges: 2 })` sends a slow GET again, takes the first good answer and cancels the others. It makes the slowest requests faster, and gives the server more to do.

## Coming from version 1

Only the circuit breaker did something in version 1. All of them need `@pingpong-js/fetch` 2 now, and are added with `use` instead of `onRequest`, `onResponse`, `onError` and `onRetry`. For the breaker it is `api.use(breaker.middleware)`.

---

PingPong is a product of [0xlabs.space](https://www.0xlabs.space), developed by [0xdps](https://www.dps.codes/).
