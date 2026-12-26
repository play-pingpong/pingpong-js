<a href="https://www.playpingpong.app/"><img src="https://www.playpingpong.app/logo.png" alt="PingPong" width="96" height="96"></a>

# PingPong for JavaScript

**Call APIs from your JavaScript and TypeScript code, and test them from the terminal.** An HTTP client that works the same in browsers, web workers and Node.js, plugins for caching, retries and validation, and a command line tool.

[![Build and Test](https://github.com/play-pingpong/pingpong-js/actions/workflows/test-pipeline.yml/badge.svg)](https://github.com/play-pingpong/pingpong-js/actions/workflows/test-pipeline.yml)
[![fetch on npm](https://img.shields.io/npm/v/@pingpong-js/fetch.svg?label=fetch)](https://www.npmjs.com/package/@pingpong-js/fetch)
[![cli on npm](https://img.shields.io/npm/v/@pingpong-js/cli.svg?label=cli)](https://www.npmjs.com/package/@pingpong-js/cli)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

## Why PingPong

PingPong is part of building an API, from day one. It isn't one more testing tool that comes in when the work is done.

Usually, the same knowledge about an API is written down again and again: as a request someone tries out, as a shared collection, as a test, as a script for CI and as documentation. The copies drift apart, and nobody knows which one is right. With PingPong, the first request you try while writing an endpoint **becomes** the test that protects it, the collection your team shares and the check that runs before every release. It is all kept as plain text in your project, so it grows with your API.

[Read the whole story](https://github.com/play-pingpong) and see how a project develops from the first request to CI.

## What this repository adds

The [web app](https://www.playpingpong.app/table/) and the [command line](https://github.com/play-pingpong/pingpong-cli) help you build and test an API. The packages here are for the other side: **the code that uses it.**

An application that calls an API has the same problems again and again. The server is slow or down, the response looks different than expected, the same data is loaded five times. The built-in `fetch` leaves all of this to you: there is no simple timeout or retry, a failed status is easy to miss, and JSON has to be parsed by hand. Many clients that help with it behave differently in Node.js and in browsers, or need extra settings to keep Node.js code out of a frontend.

`@pingpong-js/fetch` is one small client for all environments. It uses the `fetch` that is already there, has no dependencies in the browser, and needs no configuration in Vite, webpack, Rollup or esbuild. The plugins add what larger applications need, and you only install those you use.

## The packages

| Package | What it does | Documentation |
|---|---|---|
| [`@pingpong-js/fetch`](https://www.npmjs.com/package/@pingpong-js/fetch) | HTTP client built on the standard `fetch`, with timeouts, retries, listeners and middleware | [Readme](packages/fetch/README.md) |
| [`@pingpong-js/plugin-cache`](https://www.npmjs.com/package/@pingpong-js/plugin-cache) | Caches responses in memory, localStorage or IndexedDB, and merges identical requests | [Readme](packages/plugin-cache/README.md) |
| [`@pingpong-js/plugin-retry`](https://www.npmjs.com/package/@pingpong-js/plugin-retry) | Retries with backoff, circuit breaker, rate limit, fallback and hedging | [Readme](packages/plugin-retry/README.md) |
| [`@pingpong-js/plugin-zod`](https://www.npmjs.com/package/@pingpong-js/plugin-zod) | Validates requests and responses with Zod schemas and derives their types | [Readme](packages/plugin-zod/README.md) |
| [`@pingpong-js/cli`](https://www.npmjs.com/package/@pingpong-js/cli) | Sends and checks requests from a terminal or CI | [Readme](packages/cli/README.md) |

## Get started

### In your application

```bash
npm install @pingpong-js/fetch
```

```typescript
import pingpong from '@pingpong-js/fetch';

const api = pingpong.create({ baseURL: 'https://api.lemock.dev', timeout: 5000, retries: 2 });

const response = await api.get('/users/1');
if (response.ok()) console.log(response.data);
else console.error('The request failed:', response.status, response.error?.message);
```

Add a cache with one more package and one more line:

```typescript
import pingpong from '@pingpong-js/fetch';
import { createCache } from '@pingpong-js/plugin-cache';

const api = pingpong.create({ baseURL: 'https://api.lemock.dev' });
api.use(createCache({ ttl: 60_000 }).middleware);
```

The [readme of fetch](packages/fetch/README.md) describes everything it can do.

### In your terminal

```bash
npx @pingpong-js/cli send GET https://api.lemock.dev/users/1 --assert "status == 200"
```

This command line tool sends single requests, checks them and runs load tests. It can't run PingPong projects. The new [command line in Rust](https://github.com/play-pingpong/pingpong-cli) does that, and will replace this one. Until then, this one is maintained.

## What comes next

**A client that remembers.** While you develop, Fetch will save the calls your application makes as requests in your PingPong project, each with a first check. You need an HTTP client anyway, and this one will create your API tests along the way. This is planned as a trial and doesn't exist yet. The [roadmap](https://www.playpingpong.app/roadmap) shows where we are.

## The PingPong family

Every product can be used on its own. The web app, the command line and Core all work with the same projects.

| Product | Use it to | Status |
|---|---|---|
| [**Web app**](https://www.playpingpong.app/table/) | Build requests, collections and test suites, run them, and see why something failed | Available |
| [**Browser extension**](https://github.com/play-pingpong/pingpong-extension) | Let the web app reach servers that don't allow requests from web pages | Available for [Chrome](https://chromewebstore.google.com/detail/pingpong-api-testing-tool/gbabdmkdmcdoiniobiijnlkamaplleaa), in review for Firefox and Safari |
| [**Command line**](https://github.com/play-pingpong/pingpong-cli) | Run projects in a terminal and in CI/CD | In development |
| [**Core**](https://www.npmjs.com/package/@pingpong-js/core) | Run projects from your own JavaScript code | Available |
| [**Project format**](https://github.com/play-pingpong/pingpong-format) | Understand the files of a project, or build a tool of your own | Available |

## Help and development

- **Questions and problems:** the [support page](https://www.playpingpong.app/support) helps with common ones and says how to reach us.
- **Bugs and ideas:** open an [issue](https://github.com/play-pingpong/pingpong-js/issues).
- **Working on the code:** [DEVELOPMENT.md](DEVELOPMENT.md) explains the setup, the structure and the tests. The [contributing guide](https://github.com/play-pingpong/.github/blob/trunk/CONTRIBUTING.md) applies to all PingPong projects.
- **Security problems:** please report them [privately](https://github.com/play-pingpong/.github/blob/trunk/SECURITY.md).

## License

[MIT](LICENSE). PingPong is a product of [0xlabs.space](https://www.0xlabs.space), developed by [0xdps](https://www.dps.codes/).
