<a href="https://www.playpingpong.app/"><img src="https://www.playpingpong.app/logo.png" alt="PingPong" width="96" height="96"></a>

# PingPong

![License](https://img.shields.io/badge/license-MIT-green)
[![CLI on npm](https://img.shields.io/npm/v/@pingpong-js/cli.svg?label=cli)](https://www.npmjs.com/package/@pingpong-js/cli)
[![Fetch on npm](https://img.shields.io/npm/v/@pingpong-js/fetch.svg?label=fetch)](https://www.npmjs.com/package/@pingpong-js/fetch)

PingPong sends requests to an API and checks what comes back. This repository has the HTTP client for JavaScript, in browsers, workers and Node.

| | What it is | More |
|---|---|---|
| **Fetch** | HTTP client with retries, timeouts, listeners and middleware, built on `fetch` | [`@pingpong-js/fetch`](packages/fetch/README.md) |
| **Plugins** | [Cache](packages/plugin-cache/README.md), [retry](packages/plugin-retry/README.md) and [validation with Zod](packages/plugin-zod/README.md) | `packages/plugin-*` |
| **CLI** | Requests, collections, checks and load tests from a terminal or CI. A version in Rust will replace it | [`@pingpong-js/cli`](packages/cli/README.md) |

## Try it

```bash
npm install @pingpong-js/fetch
```

```typescript
import pingpong from '@pingpong-js/fetch';

const response = await pingpong.get('https://api.lemock.dev/users');
console.log(response.status, response.data);
```

## Develop

You need Node 20 or newer and [pnpm](https://pnpm.io/installation). `npm install` doesn't work here, because the packages use each other directly.

```bash
git clone https://github.com/play-pingpong/pingpong-js.git
cd pingpong-js
pnpm install
pnpm build:packages
pnpm test   # fetch also with bundlers and in Chrome
```

[CONTRIBUTING.md](CONTRIBUTING.md) has the rest. Each package has its own changelog.

## Other repositories

| Repository | What is in it |
|---|---|
| [pingpong-pwa](https://github.com/play-pingpong/pingpong-pwa) | The [web app](https://www.playpingpong.app/table/), and `@pingpong-js/core`, which reads and runs PingPong projects |
| [pingpong-extension](https://github.com/play-pingpong/pingpong-extension) | The browser extension that sends requests for the web app |
| [pingpong-format](https://github.com/play-pingpong/pingpong-format) | How collections, environments and test suites are written to files, with test cases for every client |

## Help

Something is wrong or missing? [Open an issue](https://github.com/play-pingpong/pingpong-js/issues). The [privacy page](https://www.playpingpong.app/privacy) says what is stored where.

MIT licensed, see [LICENSE](LICENSE). PingPong is a product of [0xlabs.space](https://www.0xlabs.space), developed by [0xdps](https://www.dps.codes/).
