# Developing the JavaScript packages

This guide is for people who work on the code. What the packages do is described in the [readme](README.md) and in the readme of each package.

## Requirements

- Node.js 20 or newer. The published libraries also run on Node.js 18.17.
- [pnpm](https://pnpm.io/installation) 9. The packages depend on each other through a pnpm workspace, so `npm install` doesn't work.
- Google Chrome or Chromium, for the test that runs the bundled client in a real browser

## Setup

```bash
git clone https://github.com/play-pingpong/pingpong-js.git
cd pingpong-js
pnpm install
pnpm build:packages
pnpm test
```

## Project structure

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

## Commands

| Command | What it does |
|---|---|
| `pnpm build:packages` | Builds all packages |
| `pnpm build:fetch`, `build:cli`, `build:plugins` | Builds only these |
| `pnpm test` | Runs the tests of all packages |
| `pnpm --filter @pingpong-js/fetch test` | Runs the tests of one package |
| `pnpm type-check` | Checks the types |

## Tests

The tests use Node's built-in test runner and real local servers instead of mocks. They are in the folder `test` of each package.

- **`fetch`** is also built with Vite, webpack, Rollup and esbuild, without any settings, and the result runs in a real Chrome, in a page and in a web worker. If Chrome isn't found, set the variable `CHROME` to its path.
- **The command line tool** is tested by running the finished program with a home folder of its own, so your saved data isn't touched.

After a change in `packages/fetch`, run `pnpm build:fetch`, so that the plugins and the command line tool use the new version. GitHub runs all tests on several versions of Node.js for each pull request.

## Rules for the packages

- **`@pingpong-js/fetch` must never import Node.js code from its main entry.** Frontends would need extra bundler settings again. Code for Node.js belongs in `src/node.ts`, which is published as `@pingpong-js/fetch/node`. The bundler test fails if this goes wrong.
- **No new dependencies in the browser.** The client has none, and should stay small.
- **Breaking changes need a new major version** and a section in the readme about moving to it.
- **TypeScript is strict.** Avoid `any` in public types.

## Code style

Two spaces, single quotes and semicolons, as in the existing code. Comments explain why something is done, not what the code does.

The Node command line tool gets fixes, but no larger features any more, because the one in [Rust](https://github.com/play-pingpong/pingpong-cli) will replace it.

## Releasing a package

1. Set the new version in its `package.json` and describe the changes in its `CHANGELOG.md`.
2. Merge that into `trunk`.
3. Start the publish workflow of the package on GitHub, for example **Publish Fetch**. It runs the tests and publishes the package on npm. When several packages change, start with `fetch`, because the others depend on it.

## Contributing

The [contributing guide](https://github.com/play-pingpong/.github/blob/trunk/CONTRIBUTING.md) explains how we work together: branches, pull requests and reviews. Report security problems [privately](https://github.com/play-pingpong/.github/blob/trunk/SECURITY.md).
