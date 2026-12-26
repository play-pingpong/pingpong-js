<a href="https://www.playpingpong.app/"><img src="https://www.playpingpong.app/logo.png" alt="PingPong" width="96" height="96"></a>

# @pingpong-js/fetch

HTTP client for browsers, workers and Node, built on `fetch`.

[![npm version](https://img.shields.io/npm/v/@pingpong-js/fetch)](https://www.npmjs.com/package/@pingpong-js/fetch)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

- **Works everywhere without setup:** React, Vue, Next.js, web workers and Node 18.17 or newer. There is nothing to configure in Vite, webpack, Rollup or esbuild
- **Small:** about 5 KB, and no dependency in the browser
- **Less to write:** JSON is parsed, and base address, headers and parameters are set once
- **Reliable:** retries, timeouts for the whole answer, and cancelling
- **Open:** listeners and middleware, with plugins for [caching](https://www.npmjs.com/package/@pingpong-js/plugin-cache), [retries and circuit breakers](https://www.npmjs.com/package/@pingpong-js/plugin-retry) and [Zod](https://www.npmjs.com/package/@pingpong-js/plugin-zod)

```bash
npm install @pingpong-js/fetch
```

## Quick start

```typescript
import pingpong from '@pingpong-js/fetch';

interface User { id: number; name: string }

const response = await pingpong.get<User>('https://api.lemock.dev/users/1');
if (response.ok()) console.log(response.data.name);
else console.error(response.status, response.error?.message);
```

With settings of your own:

```typescript
import pingpong from '@pingpong-js/fetch';

const api = pingpong.create({
  baseURL: 'https://api.example.com/v1',
  headers: { Authorization: 'Bearer token' },
  params: { lang: 'en' },
  timeout: 5000,
  retries: 2,
});

// GET https://api.example.com/v1/users?lang=en&page=2
const users = await api.get('/users', { params: { page: 2 } });
```

`new HttpClient(options)` makes a client that doesn't start from another one.

## Settings

For a client, and most of them for a single request too. A request wins over its client.

| Option | Default | |
|---|---|---|
| `baseURL` | | Goes before addresses that aren't complete, and keeps its own path. Only for a client |
| `params` | | Query parameters. Lists repeat the name, and `null` and `undefined` are left out |
| `headers` | | Upper and lower case don't matter |
| `timeout` | none | Milliseconds for the whole answer. Each retry has its own |
| `retries` | `0` | How often to try again |
| `retryDelay` | `1000` | Milliseconds before the first retry, twice as long before each next one |
| `retryCondition` | no answer, 429, 5xx | `(response) => boolean` |
| `validateStatus` | | `(status) => boolean`. A status it says no to is sent again |
| `followRedirects` | `true` | In a browser, the answer of a redirect that isn't followed can't be read |
| `maxRedirects` | 20 | Only in Node. Browsers don't let anyone change it |
| `credentials` | `same-origin` | Whether browsers send cookies: `omit`, `same-origin` or `include` |
| `json` | `true` | Fill `data` from a JSON answer |
| `signal` | | Cancels a request. Only for a request |
| `fetch` | the built-in one | Sends the requests, for example [through a proxy](#proxy-in-node). Only for a client |

## Sending

`get`, `head`, `options` and `delete` take an address and options. `post`, `put` and `patch` take the data before the options:

```typescript
import pingpong from '@pingpong-js/fetch';

await pingpong.post('https://api.example.com/users', { name: 'Ann' }); // JSON
await pingpong.post('https://api.example.com/login', new URLSearchParams({ user: 'ann' }));

const form = new FormData();
form.set('photo', new Blob(['…'], { type: 'image/png' }), 'photo.png');
await pingpong.post('https://api.example.com/photos', form);
```

Forms, files and bytes are sent as they are, with the right `Content-Type`. Text is sent as JSON, unless you give another `Content-Type`. `send({ method, url, body })` sends anything else, and adds nothing.

## Responses

| | |
|---|---|
| `status`, `statusText`, `headers` | `set-cookie` is always a list |
| `data` | The parsed JSON, or `null` when it isn't JSON |
| `body`, `text()`, `bytes()` | As text, and as it was received, for images and other files |
| `json()` | The parsed JSON. Throws when it isn't JSON |
| `header(name)` | In any case |
| `ok()`, `redirected()`, `isError()` | 2xx, 3xx, and 4xx, 5xx or no answer |
| `time`, `size` | Milliseconds and bytes |
| `request` | What was sent |
| `error` | Why there was no answer |

### No answer

A request doesn't throw when the server is down, too slow, or when you cancel it. The response has the status 0 then, and `statusText` says what happened:

| `statusText` | |
|---|---|
| `Error` | The server can't be reached, or the browser doesn't allow it. See `response.error` |
| `Timeout` | `timeout` was over |
| `Cancelled` | Your `signal` cancelled it |
| `Redirect` | `followRedirects` is off, and a browser doesn't show where to |

If you would rather catch errors, throw them for the whole client:

```typescript
import pingpong from '@pingpong-js/fetch';

const api = pingpong.create({ baseURL: 'https://api.example.com' });
api.onResponse((response) => {
  if (response.isError()) throw response.error ?? new Error(`Status ${response.status}`);
});
```

### Cancelling

```typescript
import pingpong from '@pingpong-js/fetch';

const controller = new AbortController();
setTimeout(() => controller.abort(), 1000);
const response = await pingpong.get('https://api.lemock.dev/users?delay=5000', { signal: controller.signal });
response.statusText; // 'Cancelled'
```

### Streams

`getStream` and `sendStream` give the body while it arrives, as a `ReadableStream` in browsers and Node. They throw when there is no answer. Retries, middleware and response listeners don't apply to them.

```typescript
import { createWriteStream } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream } from 'node:stream/web';
import pingpong from '@pingpong-js/fetch';

const { stream } = await pingpong.getStream('https://example.com/large.zip');
await pipeline(Readable.fromWeb(stream as ReadableStream), createWriteStream('large.zip'));
```

## Listeners

```typescript
import pingpong from '@pingpong-js/fetch';

const api = pingpong.create();
const remove = api.onRequest((request) => { request.headers = { ...request.headers, 'X-App': '1' }; });
api.onResponse((response) => { console.log(response.request.url, response.status, response.time); });
api.onRetry((attempt, request, response) => { console.log('Retry', attempt, request.url, response.status); });
api.onError((error, request) => { console.error(request.url, error.message); });
api.onAbort((request) => { console.log('Cancelled', request.url); });

remove();             // this one
api.off('response');  // all of one kind
api.off();            // all of them
```

- `onRequest` and `onResponse` can change what they get, or return something else
- `onError` hears about requests without an answer, once after all retries, and about errors in listeners
- Listeners belong to one client. `create()` takes over the settings, but not the listeners

## Middleware

Middleware stands between the client and the server. It can answer itself, change a request, or send it more than once. The first one added is the outermost.

```typescript
import pingpong, { createResponse } from '@pingpong-js/fetch';

const api = pingpong.create();
api.use(async (request, next) => {
  if (request.url.endsWith('/ping')) return createResponse({ status: 200, statusText: 'OK' }, request);
  const response = await next(request);
  return response.status === 401 ? next({ ...request, headers: { ...request.headers, Authorization: 'Bearer new' } }) : response;
});
```

## Built-in plugins

They are listeners, ready to use:

```typescript
import pingpong, { withAuth, withLogging, withMetrics, withThrowOnStatus } from '@pingpong-js/fetch';

const api = pingpong.create();
api.onRequest(withAuth(async () => 'token'));
api.onResponse(withThrowOnStatus([401, 403]));
api.onResponse(withMetrics(({ method, url, status, time }) => { console.log(method, url, status, time); }));

const [logRequest, logResponse] = withLogging();
api.onRequest(logRequest);
api.onResponse(logResponse);
```

| For `onRequest` | |
|---|---|
| `withAuth(getToken)` | Bearer token |
| `withApiKey(key, header?)` | API key, in `X-API-Key` by default |
| `withBasicAuth(user, password)` | |
| `withHeaders(headers)`, `withRequestId(header?, make?)` | |
| `withTimeout(ms)` | When the request has none |
| `withRequestLogging(options?)` | |

| For `onResponse` | |
|---|---|
| `withValidation(check, options?)`, `withTransform(change)` | |
| `withStatusHandlers({ 401: ... })`, `withThrowOnStatus([500])` | |
| `withMetrics(report)`, `withSlowRequestWarning(ms, onSlow?)` | |
| `withResponseLogging(options?)` | |

`withErrorReporting(report)` is for `onError`, and `withRetryLogging(options?)` for `onRetry`.

## Proxy, in Node

```typescript
import { HttpClient, proxyFetch } from '@pingpong-js/fetch/node';

const api = new HttpClient({ fetch: proxyFetch('http://user:password@proxy.example.com:8080') });
```

`@pingpong-js/fetch/node` has everything from the main entry, and `proxyFetch`. It uses [undici](https://github.com/nodejs/undici), so don't import it in a frontend.

The option `fetch` takes any function that works like the built-in one, for example a pretend server in your tests:

```typescript
import { HttpClient } from '@pingpong-js/fetch';

const api = new HttpClient({ fetch: async () => new Response('{"id":1}') });
```

## Helpers

`buildURL`, `joinURL`, `mergeParams` and `parseQueryString` for addresses, `getHeader`, `setHeader`, `deleteHeader`, `hasHeader`, `mergeHeaders` and `normalizeHeaders` for headers, and `getStatusText` for the text of a status.

## Good to know

- `fetch` doesn't send a body with GET or HEAD.
- In browsers, servers have to allow requests from other sites (CORS).
- The package has ES modules only. `require()` works from Node 20.19 on.

## Coming from version 1

- **Proxy:** `proxy: 'http://…'` is now `fetch: proxyFetch('http://…')`, from `@pingpong-js/fetch/node`.
- **Streams:** `stream` is a web `ReadableStream` in Node too. `Readable.fromWeb(stream)` makes a Node stream of it.
- **Redirects** are followed in Node now, and **timeouts** count for the whole answer.
- **`baseURL`** keeps its path: `https://a.test/v1` and `/users` is `https://a.test/v1/users`.
- **`isError()`** is also true when there was no answer.
- **`set-cookie`** is always a list.
- `NodeHttpClient`, `BrowserHttpClient`, `calculateSize` and `withCache` are gone. Use `HttpClient`, and [plugin-cache](https://www.npmjs.com/package/@pingpong-js/plugin-cache) for a cache.
- You can remove what you set up to keep `undici` out of your frontend, such as aliases.

The [examples](https://github.com/play-pingpong/pingpong-js/tree/trunk/packages/fetch/examples) show more. For questions, see the [support page](https://www.playpingpong.app/support).

---

PingPong is a product of [0xlabs.space](https://www.0xlabs.space), developed by [0xdps](https://www.dps.codes/).
