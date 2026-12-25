<a href="https://www.playpingpong.app/"><img src="https://www.playpingpong.app/logo.png" alt="PingPong" width="96" height="96"></a>

# PingPong

![License](https://img.shields.io/badge/license-MIT-green)
[![CLI on npm](https://img.shields.io/npm/v/@pingpong-js/cli.svg?label=cli)](https://www.npmjs.com/package/@pingpong-js/cli)
[![Fetch on npm](https://img.shields.io/npm/v/@pingpong-js/fetch.svg?label=fetch)](https://www.npmjs.com/package/@pingpong-js/fetch)
[![Core on npm](https://img.shields.io/npm/v/@pingpong-js/core.svg?label=core)](https://www.npmjs.com/package/@pingpong-js/core)

PingPong sends requests to an API and checks what comes back. It works in the browser, on the command line and in your own code. This repository has everything of it that is written in JavaScript.

| | What it is | More |
|---|---|---|
| **App** | The API client, as a [web page](https://www.playpingpong.app/table/). | [extension](extension/README.md) |
| **Browser extension** | Small extension for Chrome, Firefox and Safari that sends requests for the web app | [bridge](bridge/README.md) |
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

**In the browser:** open [www.playpingpong.app/table](https://www.playpingpong.app/table/). [bridge](bridge/README.md) says how to load the extension from this repository.

## Develop

You need Node 20 or newer and [pnpm](https://pnpm.io/installation). `npm install` doesn't work here, because the packages use each other directly.

```bash
git clone https://github.com/play-pingpong/pingpong-js.git
cd pingpong-js
pnpm install
pnpm build:packages   # the web app and the CLI use the built packages
pnpm build:pwa        # writes builds/pwa
```

| Command | What it does |
|---|---|
| `pnpm dev:pwa` | Builds the web app again after each change |
| `pnpm preview:pwa` | Shows the built web app at `http://localhost:3000` |
| `pnpm build:all` | Builds the packages and the web app |
| `pnpm pack:bridge` | Packs the extension for the stores |
| `pnpm pack:safari` | Makes the Mac app for the App Store, as an Xcode project. Needs a Mac with Xcode |
| `pnpm type-check` | Checks the types of the web app |
| `pnpm --filter pingpong-extension test` | Tests the web app |
| `pnpm --filter @pingpong-js/core test` | Tests `core` against the shared cases in `format/cases` |

[CONTRIBUTING.md](CONTRIBUTING.md) has the rest, and [CHANGELOG.md](CHANGELOG.md) what is new in the app. Each package has its own changelog.

## Other repositories

Clients in other languages get a repository of their own. They share no code. They read and write the same project files and pass the same test cases, so a collection made with one works in all of them.

| Repository | What is in it | State |
|---|---|---|
| **pingpong-js** | This one | In use |
| [pingpong-website](https://github.com/play-pingpong/pingpong-website) | The website, [www.playpingpong.app](https://www.playpingpong.app), and the texts and pictures for the extension stores. The web app at `/table` comes from this repository. | In use |
| [pingpong-format](https://github.com/play-pingpong/pingpong-format) | The project format, once a second client uses it. Until then it is in [format](format/README.md). | Reserved |
| [pingpong-rust](https://github.com/play-pingpong/pingpong-rust) | Engine, CLI and desktop app in Rust | Reserved |
| [pingpong-python](https://github.com/play-pingpong/pingpong-python) | Library and runner for Python | Reserved |
| [pingpong-go](https://github.com/play-pingpong/pingpong-go) | Library and runner for Go | Reserved |

## Help

Something is wrong or missing? [Open an issue](https://github.com/play-pingpong/pingpong-js/issues). The [privacy page](https://www.playpingpong.app/privacy) says what is stored where.

MIT licensed, see [LICENSE](LICENSE). PingPong is a product of [0xlabs.space](https://www.0xlabs.space), developed by [0xdps](https://www.dps.codes/).
