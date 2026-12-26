# Contributing to PingPong for JavaScript

Thank you for your interest. This guide covers what is special about this repository. The [general guide](https://github.com/play-pingpong/.github/blob/trunk/CONTRIBUTING.md) explains how to report bugs, suggest features and work together, and the [security policy](https://github.com/play-pingpong/.github/blob/trunk/SECURITY.md) how to report a vulnerability.

## Is this the right repository?

| Topic | Repository |
|---|---|
| `@pingpong-js/fetch`, its plugins and `@pingpong-js/cli` | This one |
| Web app and `@pingpong-js/core` | [pingpong-pwa](https://github.com/play-pingpong/pingpong-pwa) |
| Command line program in Rust | [pingpong-cli](https://github.com/play-pingpong/pingpong-cli) |

The Node command line tool gets fixes, but no larger features any more, because the one in Rust will replace it.

## Setting up

Follow [Development](README.md#development) in the readme. After a change in `packages/fetch`, run `pnpm build:fetch`, so that the plugins and the command line tool use the new version.

## Making a change

1. Create a branch from `trunk`.
2. Make the change, and add a test that fails without it. The tests use Node's built-in test runner and real local servers instead of mocks, and are in the folder `test` of each package.
3. Run `pnpm build:packages`, `pnpm type-check` and `pnpm test`.
4. Describe the change in the `CHANGELOG.md` of the package, and update its readme if users will notice it.
5. Open a pull request against `trunk`.

## Rules for the packages

- **`@pingpong-js/fetch` must never import Node.js code from its main entry.** Frontends would need extra bundler settings again. Code for Node.js belongs in `src/node.ts`, which is published as `@pingpong-js/fetch/node`. The bundler test fails if this goes wrong.
- **No new dependencies in the browser.** The client has none, and should stay small.
- **Breaking changes need a new major version** and a section in the readme about moving to it.
- **TypeScript is strict.** Avoid `any` in public types.

## Code style

Two spaces, single quotes and semicolons, as in the existing code. Comments explain why something is done, not what the code does.

## Pull requests

Keep them small and about one thing. Say what changes for users and how you tested it. GitHub runs the tests on several versions of Node.js, and all of them have to pass before a pull request is merged.

## License

By contributing, you agree that your contribution is licensed under the [MIT license](LICENSE).
