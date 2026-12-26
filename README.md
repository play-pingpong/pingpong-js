<a href="https://www.playpingpong.app/"><img src="https://www.playpingpong.app/logo.png" alt="PingPong" width="96" height="96"></a>

# PingPong for JavaScript

**An HTTP client for browsers, web workers and Node.js, with plugins for caching, retries and validation, and a command line tool for testing APIs.**

[![Build and Test](https://github.com/play-pingpong/pingpong-js/actions/workflows/test-pipeline.yml/badge.svg)](https://github.com/play-pingpong/pingpong-js/actions/workflows/test-pipeline.yml)
[![fetch on npm](https://img.shields.io/npm/v/@pingpong-js/fetch.svg?label=fetch)](https://www.npmjs.com/package/@pingpong-js/fetch)
[![cli on npm](https://img.shields.io/npm/v/@pingpong-js/cli.svg?label=cli)](https://www.npmjs.com/package/@pingpong-js/cli)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

## About PingPong

[PingPong](https://github.com/play-pingpong) is an open-source toolkit for working with HTTP APIs: a [web app](https://www.playpingpong.app/table/) to try out and test APIs, command line tools, and libraries for your own code. This repository contains the npm packages around sending requests in JavaScript and TypeScript.

## Packages

| Package | What it does | Documentation |
|---|---|---|
| [`@pingpong-js/fetch`](https://www.npmjs.com/package/@pingpong-js/fetch) | HTTP client built on the standard `fetch`, with timeouts, retries, listeners and middleware | [Readme](packages/fetch/README.md) |
| [`@pingpong-js/plugin-cache`](https://www.npmjs.com/package/@pingpong-js/plugin-cache) | Caches responses in memory, localStorage or IndexedDB, and merges identical requests | [Readme](packages/plugin-cache/README.md) |
| [`@pingpong-js/plugin-retry`](https://www.npmjs.com/package/@pingpong-js/plugin-retry) | Retries with backoff, circuit breaker, rate limit, fallback and hedging | [Readme](packages/plugin-retry/README.md) |
| [`@pingpong-js/plugin-zod`](https://www.npmjs.com/package/@pingpong-js/plugin-zod) | Validates requests and responses with Zod schemas and derives their types | [Readme](packages/plugin-zod/README.md) |
| [`@pingpong-js/cli`](https://www.npmjs.com/package/@pingpong-js/cli) | Sends and checks requests from a terminal or CI | [Readme](packages/cli/README.md) |

## Why another HTTP client?

The built-in `fetch` is available everywhere, but it leaves a lot to you: there is no simple timeout or retry, failed status codes are easy to miss, and JSON has to be parsed by hand. Many clients that add these features behave differently in Node.js and in browsers, or need extra bundler settings to keep Node code out of a frontend.

`@pingpong-js/fetch` is one implementation for all environments. It uses the `fetch` that is already there, has no dependencies in the browser and needs no configuration in Vite, webpack, Rollup or esbuild. A test builds and runs it with all four of them.

## Quick start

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

Or test an API from the terminal, with nothing to write:

```bash
npx @pingpong-js/cli send GET https://api.lemock.dev/users/1 --assert "status == 200"
```

## Development

### Requirements

- Node.js 20 or newer. The published libraries also run on Node.js 18.17.
- [pnpm](https://pnpm.io/installation) 9. The packages depend on each other through a pnpm workspace, so `npm install` doesn't work.
- Google Chrome or Chromium, for the test that runs the bundled client in a real browser

### Setup

```bash
git clone https://github.com/play-pingpong/pingpong-js.git
cd pingpong-js
pnpm install
pnpm build:packages
pnpm test
```

### Project structure

```
pingpong-js/
├── packages/
│   ├── fetch/          @pingpong-js/fetch, with examples
│   ├── plugin-cache/   Plugins for fetch
│   ├── plugin-retry/
│   ├── plugin-zod/
│   └── cli/            @pingpong-js/cli, with examples
├── scripts/            Helpers for releases
└── .github/workflows/  Tests, and one workflow to publish each package
```

| Command | What it does |
|---|---|
| `pnpm build:packages` | Builds all packages |
| `pnpm build:fetch`, `build:cli`, `build:plugins` | Builds only these |
| `pnpm test` | Runs the tests of all packages |
| `pnpm --filter @pingpong-js/fetch test` | Runs the tests of one package |
| `pnpm type-check` | Checks the types |

### Releasing a package

1. Set the new version in its `package.json` and describe the changes in its `CHANGELOG.md`.
2. Merge that into `trunk`.
3. Start the publish workflow of the package on GitHub, for example **Publish Fetch**. It runs the tests and publishes the package on npm. When several packages change, start with `fetch`, because the others depend on it.

## The future of the command line tool

A new [command line program in Rust](https://github.com/play-pingpong/pingpong-cli) will replace `@pingpong-js/cli`. It needs no Node.js and runs the same [project folders](https://github.com/play-pingpong/pingpong-format) as the web app. Until it is complete, the Node version is maintained here.

## Contributing

Bug reports and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) explains how to work on this repository. Please report security problems [privately](https://github.com/play-pingpong/.github/blob/trunk/SECURITY.md), and see the [support page](https://www.playpingpong.app/support) for questions.

## Related projects

- [pingpong-pwa](https://github.com/play-pingpong/pingpong-pwa): the web app, and `@pingpong-js/core`, which reads and runs PingPong projects
- [pingpong-cli](https://github.com/play-pingpong/pingpong-cli): the command line program in Rust
- [pingpong-format](https://github.com/play-pingpong/pingpong-format): how PingPong projects are written

## License

[MIT](LICENSE). PingPong is a product of [0xlabs.space](https://www.0xlabs.space), developed by [0xdps](https://www.dps.codes/).
