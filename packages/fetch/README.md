<a href="https://www.playpingpong.app/"><img src="https://www.playpingpong.app/logo.png" alt="PingPong" width="96" height="96"></a>

# @pingpong-js/fetch

**One HTTP client for browsers, web workers and Node.js.** It is built on the standard `fetch` and adds what every project ends up writing by hand: timeouts, retries, parsed JSON, shared settings, listeners and middleware.

[![npm version](https://img.shields.io/npm/v/@pingpong-js/fetch)](https://www.npmjs.com/package/@pingpong-js/fetch)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## Why PingPong

PingPong is part of building an API, from day one. It isn't one more testing tool that comes in when the work is done.

Usually, the same knowledge about an API is written down again and again: as a request someone tries out, as a shared collection, as a test, as a script for CI and as documentation. The copies drift apart, and nobody knows which one is right. With PingPong, the first request you try while writing an endpoint **becomes** the test that protects it, the collection your team shares and the check that runs before every release. It is all kept as plain text in your project, so it grows with your API.

[Read the whole story](https://github.com/play-pingpong) and see how a project develops from the first request to CI.

## What Fetch adds

The other PingPong products help you build and test an API. This package is for the code that uses it:

- **It works everywhere without configuration.** The same import runs in React, Vue, Next.js, web workers and Node.js. Vite, webpack, Rollup and esbuild need no special settings.
- **It is small.** About 5 KB compressed, and no dependencies in the browser.
- **It saves code.** JSON is parsed for you, and the base address, headers and parameters are set once.
- **It handles failure.** Timeouts cover the whole response, retries wait longer each time, and a server that is down gives you a response you can check instead of an exception.
- **It can be extended.** Middleware can change, repeat or answer requests. Plugins add [caching](https://www.npmjs.com/package/@pingpong-js/plugin-cache), [advanced retries and a circuit breaker](https://www.npmjs.com/package/@pingpong-js/plugin-retry) and [validation with Zod](https://www.npmjs.com/package/@pingpong-js/plugin-zod).

## Installation

```bash
npm install @pingpong-js/fetch
```

It needs Node.js 22.19 or newer, or a current browser. The package contains ES modules only, which `require()` can load too.

## Contents

[Quick start](#quick-start) · [Settings](#settings) · [Retries](#retries) · [Other servers](#other-servers) · [Sending data](#sending-data) · [Responses](#responses) · [Listeners](#listeners) · [Middleware](#middleware) · [Built-in plugins](#built-in-plugins) · [Proxy](#using-a-proxy-in-nodejs) · [Testing](#testing-your-code) · [Migration](#migrating-from-version-1)

## Quick start

```typescript
import pingpong from '@pingpong-js/fetch';

interface User { id: number; name: string }

const response = await pingpong.get<User>('https://api.lemock.dev/users/1');
if (response.ok()) console.log(response.data.name);
else console.error(response.status, response.error?.message);
```

Create a client with your own settings:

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

`pingpong.create(options)` takes over the settings of the existing client. `new HttpClient(options)` starts from nothing.

## Settings

Most settings can be given to a client or to a single request. The request takes precedence.

| Option | Default | Description |
|---|---|---|
| `baseURL` | | Added in front of relative addresses. Its path is kept. Only for a client |
| `params` | | Query parameters. A list repeats the name. `null` and `undefined` are left out |
| `headers` | | Headers. Names are not case-sensitive |
| `timeout` | none | Milliseconds until the complete response must have arrived. It applies to each attempt |
| `retries` | `0` | Number of additional attempts, see [Retries](#retries) |
| `retryDelay` | `1000` | Milliseconds before the first retry. The delay doubles each time |
| `retryCondition` | no response, 429, 5xx | `(response) => boolean`, decides whether to retry |
| `validateStatus` | | `(status) => boolean`. A status that isn't valid is retried |
| `followRedirects` | `true` | Browsers don't reveal the target of a redirect that isn't followed |
| `maxRedirects` | `20` | Only in Node.js. Browsers have a fixed limit |
| `credentials` | `same-origin` | Whether browsers send cookies: `omit`, `same-origin` or `include` |
| `json` | `true` | Parses a JSON response into `data` |
| `signal` | | An `AbortSignal` that cancels the request. Only for a request |
| `fetch` | the built-in one | The function that sends requests, for example [through a proxy](#using-a-proxy-in-nodejs). Only for a client |

### Retries

- POST and PATCH are only sent again if you give a `retryCondition`, also after a timeout, 429 or 5xx. The server may have done the work already.
- A `ReadableStream` as the body is never sent again, because it can only be read once.
- The delay grows up to 30 seconds, or up to `retryDelay` if that is longer.
- A `Retry-After` header of the response replaces the delay. If the server asks for longer than this limit, there is no retry.

### Other servers

Headers, `params` and `credentials` of a client can hold its keys, so with a `baseURL` they are only sent to its origin. A request to an absolute address (or `//host`) with another origin gets none of them, only what you give with that request. Without a `baseURL` they go with every request.

Listeners and middleware run for every request. One that adds a token, such as `withAuth`, has to look at `request.url` itself if you also call other servers with that client.

When Node.js follows a redirect to another origin, only `Accept`, `Accept-Language`, `Content-Type` and `User-Agent` go along. The body goes along after a 307 or 308. Browsers follow redirects by their own rules, which remove `Authorization` but keep headers such as `X-API-Key`. To prevent that, set `followRedirects: false`.

## Sending data

`get`, `head`, `options` and `delete` take an address and options. `post`, `put` and `patch` take the data as their second argument:

```typescript
import pingpong from '@pingpong-js/fetch';

await pingpong.post('https://api.example.com/users', { name: 'Ann' }); // JSON
await pingpong.post('https://api.example.com/login', new URLSearchParams({ user: 'ann' }));

const form = new FormData();
form.set('photo', new Blob(['…'], { type: 'image/png' }), 'photo.png');
await pingpong.post('https://api.example.com/photos', form);
```

Forms, files and binary data are sent unchanged with the matching `Content-Type`. Objects and text are sent as JSON, unless you set another `Content-Type`. For full control, `send({ method, url, body })` sends exactly what you give it.

The `fetch` standard doesn't allow a body with GET or HEAD.

## Responses

| Property or method | Description |
|---|---|
| `status`, `statusText`, `headers` | As sent by the server. `set-cookie` is always a list |
| `data` | The parsed JSON, or `null` if the response isn't JSON |
| `body`, `text()` | The body as text |
| `bytes()` | The body as bytes, for images and other files |
| `json()` | The parsed JSON. Throws if the response isn't JSON |
| `header(name)` | One header. The name is not case-sensitive |
| `ok()` | Whether the status is 2xx |
| `redirected()` | Whether the status is 3xx |
| `isError()` | Whether the status is 4xx or 5xx, or there was no response |
| `time`, `size` | Duration in milliseconds, and size in bytes |
| `request` | The request that was sent |
| `error` | The reason if there was no response |

### When there is no response

A request doesn't throw when the server is down or too slow, or when you cancel it. Instead, you get a response with the status 0, and `statusText` tells you what happened:

| `statusText` | Meaning |
|---|---|
| `Error` | The server can't be reached, or the browser blocked the response (CORS). See `response.error` |
| `Timeout` | The `timeout` was exceeded |
| `Cancelled` | Your `signal` cancelled the request |
| `Redirect` | `followRedirects` is off, and the browser doesn't reveal the target |

If you prefer exceptions, turn failures into errors for the whole client:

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

`getStream` and `sendStream` return the body while it arrives, as a web `ReadableStream` in browsers and in Node.js. They throw if there is no response. Retries, middleware and response listeners don't apply to streams.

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

Listeners react to events of a client. Use them for logging, authentication or small changes to requests and responses.

```typescript
import pingpong from '@pingpong-js/fetch';

const api = pingpong.create();
const remove = api.onRequest((request) => { request.headers = { ...request.headers, 'X-App': '1' }; });
api.onResponse((response) => { console.log(response.request.url, response.status, response.time); });
api.onRetry((attempt, request, response) => { console.log('Retry', attempt, request.url, response.status); });
api.onError((error, request) => { console.error(request.url, error.message); });
api.onAbort((request) => { console.log('Cancelled', request.url); });

remove();             // removes this listener
api.off('response');  // removes all listeners of one kind
api.off();            // removes all listeners
```

- `onRequest` and `onResponse` can change the object they receive, or return a new one.
- `onError` is called once when there is no response after all retries, and when a listener throws.
- Listeners belong to one client. `create()` takes over the settings, but not the listeners.

## Middleware

Middleware wraps every request. It can change a request, send it more than once, or answer it without contacting the server. The middleware you add first is the outermost one. This example answers one address itself, and repeats a request with a new token after a 401:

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

The package includes ready-made listeners for common tasks:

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

| For `onRequest` | What it does |
|---|---|
| `withAuth(getToken)` | Adds a bearer token |
| `withApiKey(key, header?)` | Adds an API key, by default in `X-API-Key` |
| `withBasicAuth(user, password)` | Adds basic authentication |
| `withHeaders(headers)` | Adds headers |
| `withRequestId(header?, make?)` | Adds a unique ID to each request |
| `withTimeout(ms)` | Sets a timeout if the request has none |
| `withRequestLogging(options?)` | Logs requests |

| For `onResponse` | What it does |
|---|---|
| `withValidation(check, options?)` | Checks the data |
| `withTransform(change)` | Changes the data |
| `withStatusHandlers({ 401: ... })` | Calls a function for certain status codes |
| `withThrowOnStatus([500])` | Throws for certain status codes |
| `withMetrics(report)` | Reports address, status, time and size |
| `withSlowRequestWarning(ms, onSlow?)` | Warns about slow requests |
| `withResponseLogging(options?)` | Logs responses |

`withErrorReporting(report)` belongs to `onError`, and `withRetryLogging(options?)` to `onRetry`.

## Using a proxy in Node.js

```typescript
import { HttpClient, proxyFetch } from '@pingpong-js/fetch/node';

const api = new HttpClient({ fetch: proxyFetch('http://user:password@proxy.example.com:8080') });
```

`@pingpong-js/fetch/node` exports everything from the main entry and `proxyFetch`. It uses [undici](https://github.com/nodejs/undici) and only works in Node.js, so don't import it in a frontend. Browsers use the proxy settings of the system.

## Testing your code

The setting `fetch` accepts any function that works like the built-in one. In tests, it can replace the server:

```typescript
import { HttpClient } from '@pingpong-js/fetch';

const api = new HttpClient({ fetch: async () => new Response('{"id":1}') });
```

## Helper functions

| For | Functions |
|---|---|
| Addresses | `buildURL`, `joinURL`, `mergeParams`, `parseQueryString` |
| Headers | `getHeader`, `setHeader`, `deleteHeader`, `hasHeader`, `mergeHeaders`, `normalizeHeaders` |
| Status codes | `getStatusText` |

## Migrating from version 2

| Topic | What changed |
|---|---|
| Node.js | Needs 22.19 or newer. |
| Retries | POST and PATCH are only sent again with a `retryCondition`. |
| `baseURL` | Headers, `params` and `credentials` of the client aren't sent to another origin. |
| Redirects | To another origin, Node.js only takes `Accept`, `Accept-Language`, `Content-Type` and `User-Agent` along. |

## Migrating from version 1

| Topic | What changed |
|---|---|
| Bundlers | Remove any settings that kept `undici` out of your frontend, such as aliases. They are no longer needed. |
| Proxy | `proxy: 'http://…'` is now `fetch: proxyFetch('http://…')`, imported from `@pingpong-js/fetch/node`. |
| Streams | `stream` is a web `ReadableStream` in Node.js too. `Readable.fromWeb(stream)` turns it into a Node.js stream. |
| Redirects | They are now followed in Node.js as well. |
| Timeouts | They now cover the whole response. |
| `baseURL` | Its path is kept: `https://a.test/v1` and `/users` become `https://a.test/v1/users`. |
| `isError()` | Also returns `true` when there was no response. |
| `set-cookie` | Is always a list. |
| Removed | `NodeHttpClient`, `BrowserHttpClient` (use `HttpClient`), `calculateSize`, and `withCache` (use [plugin-cache](https://www.npmjs.com/package/@pingpong-js/plugin-cache)). |

## Examples

The folder [`examples`](https://github.com/play-pingpong/pingpong-js/tree/trunk/packages/fetch/examples) contains runnable programs for each feature.

## The PingPong family

Every product can be used on its own. The web app, the command line and Core all work with the same projects.

| Product | Use it to | Status |
|---|---|---|
| [**Web app**](https://www.playpingpong.app/table/) | Build requests, collections and test suites, run them, and see why something failed | Available |
| [**Browser extension**](https://github.com/play-pingpong/pingpong-extension) | Let the web app reach servers that don't allow requests from web pages | Available for [Chrome](https://chromewebstore.google.com/detail/pingpong-api-testing-tool/gbabdmkdmcdoiniobiijnlkamaplleaa) and [Firefox](https://addons.mozilla.org/firefox/addon/pingpong-api-testing-tool/), in review for Safari |
| [**Command line**](https://github.com/play-pingpong/pingpong-cli) | Run projects in a terminal and in CI/CD | Available |
| [**Core**](https://www.npmjs.com/package/@pingpong-js/core) | Run projects from your own JavaScript code | Available |
| [**Project format**](https://github.com/play-pingpong/pingpong-format) | Understand the files of a project, or build a tool of your own | Available |

## Help and development

- **Questions and problems:** the [support page](https://www.playpingpong.app/support) helps with common ones and says how to reach us.
- **Bugs and ideas:** open an [issue](https://github.com/play-pingpong/pingpong-js/issues).
- **What has changed:** see the [changelog](https://github.com/play-pingpong/pingpong-js/blob/trunk/packages/fetch/CHANGELOG.md).
- **Working on the code:** the [development guide](https://github.com/play-pingpong/pingpong-js/blob/trunk/DEVELOPMENT.md) explains the setup, the structure and the tests. The [contributing guide](https://github.com/play-pingpong/.github/blob/trunk/CONTRIBUTING.md) applies to all PingPong projects.
- **Security problems:** please report them [privately](https://github.com/play-pingpong/.github/blob/trunk/SECURITY.md).

## License

MIT. PingPong is a product of [0xlabs.space](https://www.0xlabs.space), developed by [0xdps](https://www.dps.codes/).
