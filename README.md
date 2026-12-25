<a href="https://www.playpingpong.app/"><img src="https://www.playpingpong.app/logo.png" alt="PingPong" width="96" height="96"></a>

# PingPong

![License](https://img.shields.io/badge/license-MIT-green)
[![CLI on npm](https://img.shields.io/npm/v/@pingpong-js/cli.svg?label=cli)](https://www.npmjs.com/package/@pingpong-js/cli)
[![Fetch on npm](https://img.shields.io/npm/v/@pingpong-js/fetch.svg?label=fetch)](https://www.npmjs.com/package/@pingpong-js/fetch)
[![Core on npm](https://img.shields.io/npm/v/@pingpong-js/core.svg?label=core)](https://www.npmjs.com/package/@pingpong-js/core)

PingPong sends requests to an API and checks what comes back. It works in the browser, on the command line and in your own code. This repository has everything of it that is written in JavaScript.

| | What it is | More |
|---|---|---|
| **App** | The API client, as a [web page](https://www.playpingpong.app/table/). It also still builds as a full extension for Chrome and Firefox, which the small one below replaces. | [extension](extension/README.md) |
| **Browser extension** | Small extension for Chrome and Firefox that sends requests for the web app and shows it in the side panel | [bridge](bridge/README.md) |
| **CLI** | Requests, collections, checks and load tests from a terminal or CI | [`@pingpong-js/cli`](packages/cli/README.md) |
| **Fetch** | HTTP client for Node and browsers, with plugins | [`@pingpong-js/fetch`](packages/fetch/README.md) |
| **Core** | Reads and runs PingPong projects, plus variables, checks and cookies | [`@pingpong-js/core`](packages/core/README.md) |
| **Fetch plugins** | [Cache](packages/plugin-cache/README.md), [retry](packages/plugin-retry/README.md) and [validation with Zod](packages/plugin-zod/README.md) | `packages/plugin-*` |
| **Project format** | How collections, environments and test suites are written to files | [format](format/README.md) |

## Try it

**Command line**

```bash
npm install -g @pingpong-js/cli
pingpong send GET https://api.lemock.dev/users
```

**In your code**

```bash
npm install @pingpong-js/fetch
```

```typescript
import { HttpClient } from '@pingpong-js/fetch';

const client = new HttpClient({ timeout: 5000 });
const response = await client.get('https://api.lemock.dev/users');
console.log(response.status, response.body);
```

**Extension:** build it as below, then load the folder `builds/chrome` or `builds/firefox` in your browser. The [extension's readme](extension/README.md) says how.

## Develop

You need Node 20 or newer and [pnpm](https://pnpm.io/installation). `npm install` doesn't work here, because the packages use each other directly.

```bash
git clone https://github.com/play-pingpong/pingpong-js.git
cd pingpong-js
pnpm install
pnpm build:packages   # the extension and the CLI use the built packages
pnpm build:chrome     # writes builds/chrome
```

| Command | What it does |
|---|---|
| `pnpm dev:chrome`, `pnpm dev:firefox`, `pnpm dev:pwa` | Builds the extension or web app again after each change |
| `pnpm build:extension` | Builds it for Chrome, Firefox and the web |
| `pnpm build:all` | Builds the packages and the extension |
| `pnpm type-check` | Checks the types of the extension |
| `pnpm --filter pingpong-extension test` | Tests the extension |
| `pnpm --filter @pingpong-js/core test` | Tests `core` against the shared cases in `format/cases` |

[CONTRIBUTING.md](CONTRIBUTING.md) has the rest, and [CHANGELOG.md](CHANGELOG.md) what is new in the extension. Each package has its own changelog.

## Other repositories

Clients in other languages get a repository of their own. They share no code. They read and write the same project files and pass the same test cases, so a collection made with one works in all of them.

| Repository | What is in it | State |
|---|---|---|
| **pingpong-js** | This one | In use |
| [pingpong-website](https://github.com/play-pingpong/pingpong-website) | The website, [www.playpingpong.app](https://www.playpingpong.app). The web app at `/table` comes from this repository. | In use |
| [pingpong-format](https://github.com/play-pingpong/pingpong-format) | The project format, once a second client uses it. Until then it is in [format](format/README.md). | Reserved |
| [pingpong-rust](https://github.com/play-pingpong/pingpong-rust) | Engine, CLI and desktop app in Rust | Reserved |
| [pingpong-python](https://github.com/play-pingpong/pingpong-python) | Library and runner for Python | Reserved |
| [pingpong-go](https://github.com/play-pingpong/pingpong-go) | Library and runner for Go | Reserved |

## Help

Something is wrong or missing? [Open an issue](https://github.com/play-pingpong/pingpong-js/issues). [SUPPORT.md](SUPPORT.md) has common questions, and [PRIVACY.md](PRIVACY.md) says what is stored where.

MIT licensed, see [LICENSE](LICENSE). PingPong is a product of [0xlabs.space](https://www.0xlabs.space), developed by [0xdps](https://www.dps.codes/).
