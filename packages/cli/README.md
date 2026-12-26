<a href="https://www.playpingpong.app/"><img src="https://www.playpingpong.app/logo.png" alt="PingPong" width="96" height="96"></a>

# @pingpong-js/cli

**Test HTTP APIs from the terminal and in CI.** Send requests, check the responses, chain requests into collections and measure how a server behaves under load, with one command: `pingpong`.

[![npm version](https://img.shields.io/npm/v/@pingpong-js/cli.svg)](https://www.npmjs.com/package/@pingpong-js/cli)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> **A successor is in development.** The new [command line in Rust](https://github.com/play-pingpong/pingpong-cli) runs complete PingPong projects and will replace this package. It keeps the commands and uses the same saved data. This version is maintained until then.

## Why PingPong

PingPong is part of building an API, from day one. It isn't one more testing tool that comes in when the work is done.

Usually, the same knowledge about an API is written down again and again: as a request someone tries out, as a shared collection, as a test, as a script for CI and as documentation. The copies drift apart, and nobody knows which one is right. With PingPong, the first request you try while writing an endpoint **becomes** the test that protects it, the collection your team shares and the check that runs before every release. It is all kept as plain text in your project, so it grows with your API.

[Read the whole story](https://github.com/play-pingpong) and see how a project develops from the first request to CI.

## What the command line adds

The terminal is where you build your API, and where your pipeline checks it. Tools like `curl` are great for sending a request there, but they don't decide whether the response is right. PingPong does:

- **Checks:** `--assert "status == 200"` turns a request into a test. A failed check ends with exit code 1, so a CI job stops.
- **Chained requests:** take a value from one response, such as a token, and use it in the next request.
- **Collections and environments:** save requests once, and run them against your development, staging or production server.
- **Load tests:** see response times and error rates with many requests at once.
- **Readable output:** formatted and colored JSON, and an interactive mode that asks for everything it needs.

## Installation

It needs Node.js 20 or newer.

```bash
npm install -g @pingpong-js/cli
pingpong --version
```

You can also use it without installing it:

```bash
npx @pingpong-js/cli send GET https://api.lemock.dev/users
```

## Quick start

```bash
# Send a request. LeMock is a free API for practicing.
pingpong send GET https://api.lemock.dev/users/1

# Check the response
pingpong send GET https://api.lemock.dev/users/1 --assert "status == 200" "time < 2000" "body.id == 1"

# Send JSON
pingpong send POST https://api.example.com/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Ann"}'

# Build a request step by step
pingpong request
```

## Contents

[Sending requests](#sending-requests) · [Checks](#checks) · [Environments](#environments) · [Chaining requests](#chaining-requests) · [Collections](#collections) · [Load tests](#load-tests) · [Cookies, history and settings](#cookies-history-and-settings) · [Using it in CI](#using-it-in-ci) · [Stored data](#stored-data)

## Sending requests

```bash
pingpong send <method> <url> [options]
```

| Option | Description |
|---|---|
| `-H, --header "Name: value"` | One or more headers |
| `-d, --data <body>` | The request body, or `@` and the path of a file that contains it |
| `-f, --file <name=@path>` | Uploads one or more files as a form |
| `-a, --assert <check>` | One or more [checks](#checks) |
| `-e, --extract <name=$.path>` | Saves values of the response for [later requests](#chaining-requests) |
| `-p, --pick <path>` | Shows only one part of a JSON response, such as `$.token` |
| `-t, --timeout <ms>` | Timeout in milliseconds |
| `-x, --proxy <url>` | Sends the request through an HTTP proxy |
| `-c, --concurrent <number>` | Sends the request several times at once |
| `--show-headers` | Shows the response headers |
| `--no-body` | Hides the response body |
| `--no-redirect` | Doesn't follow redirects |
| `--no-cookies` | Neither sends nor stores cookies |
| `--no-save` | Doesn't add the request to the history, and doesn't keep extracted values |

```bash
pingpong send POST https://api.example.com/users -d @user.json
pingpong send POST https://api.example.com/photos -f "photo=@cat.jpg"
pingpong send GET https://api.lemock.dev/users/1 --pick '$.email'
```

## Checks

A check is a short condition in quotes:

```bash
pingpong send GET https://api.lemock.dev/users/1 \
  --assert "status == 200" "time < 1000" 'header.content-type contains "json"' "body.email exists"
```

Texts inside a check need double quotes, so put the whole check in single quotes then.

| What you can check | Operators |
|---|---|
| `status`, and `time` in milliseconds | `==`, `!=`, `>`, `>=`, `<`, `<=` |
| `header.<name>` | `==`, `!=`, `contains`, `startsWith`, `endsWith`, `exists` |
| `body`, `body.user.name`, `body.items[0].id` | All of the above |

Without a check, every response counts as a success, including a 404 or 500.

## Environments

An environment is a named set of variables. Write a variable as `{{name}}` in the address, headers or body.

```bash
pingpong env:create dev
pingpong env:set dev BASE_URL https://api.lemock.dev
pingpong env:use dev

pingpong send GET "{{BASE_URL}}/users"
```

| Command | Description |
|---|---|
| `env` | Lists the environments |
| `env:create <name>`, `env:delete <name>` | Creates or deletes an environment |
| `env:set <name> <key> <value>` | Sets a variable |
| `env:get <name> [key]` | Shows one variable, or all |
| `env:use <name>` | Selects the environment that other commands use |

## Chaining requests

`--extract` saves a value of the response as a variable in the active environment, where the next command finds it:

```bash
pingpong send GET https://api.lemock.dev/orders/3 --extract "customerId=$.customer_id"
pingpong send GET "https://api.lemock.dev/customers/{{customerId}}"
```

Paths use JSONPath: `$.name`, `$.user.name`, `$.items[0]` and `$.items[*].id`.

## Collections

A collection is a saved list of requests that run in order. Values that one request extracts are available to the ones after it.

```bash
pingpong collection:create shop --base-url https://api.lemock.dev

pingpong collection:add shop get-order -m GET -u /orders/3 \
  --extract "customerId=$.customer_id" --assert "status == 200"

pingpong collection:add shop get-customer -m GET -u "/customers/{{customerId}}" \
  --assert "status == 200"

pingpong collection:run shop
```

| Command | Description |
|---|---|
| `collection` | Lists the collections |
| `collection:create <name>` | Creates a collection. `--base-url` is added in front of relative addresses |
| `collection:add <collection> <name>` | Adds a request |
| `collection:run <collection> [request]` | Runs all requests, or only one. `--env <name>` selects another environment, `--file` runs a JSON file |
| `collection:export <name> <file>`, `collection:import <file>` | Saves a collection as a JSON file, or loads one |
| `collection:delete <name>` | Deletes a collection |

These collections belong to this tool. It can't run the [project folders](https://github.com/play-pingpong/pingpong-format) that the web app exports. The [program in Rust](https://github.com/play-pingpong/pingpong-cli) does that.

## Load tests

```bash
# 100 requests, 10 at a time
pingpong load https://api.lemock.dev/users -n 100 -c 10

# 20 requests per second for one minute, with the results in a file
pingpong load https://api.lemock.dev/users --duration 60 --rate 20 -c 20 --output results.json

# A whole collection, 50 times
pingpong collection:run shop --load -n 50 -c 5
```

The result shows the response times (mean, median, 95th and 99th percentile, maximum), the number of requests per second and the status codes. Only test servers that you are allowed to put under load.

## Cookies, history and settings

| Command | Description |
|---|---|
| `cookies` | Lists stored cookies |
| `cookies:clear [domain]` | Deletes the cookies of one domain, or all with `--all` |
| `cookies:export <file>`, `cookies:import <file>` | Saves cookies to a file, or loads them |
| `history` | Shows earlier requests. `--clear` deletes them, `--export` and `--import` save and load them |
| `config` | Shows the settings. `--set <key>=<value>` changes one, `--get <key>` shows one |

| Setting | Default | Description |
|---|---|---|
| `defaultTimeout` | `30000` | Timeout in milliseconds |
| `maxHistoryItems` | `100` | Number of requests in the history |
| `autoSaveHistory` | `true` | Whether requests are added to the history |

## Using it in CI

Every command ends with exit code 0 if it succeeded and 1 if it failed. These count as failures: a failed check, no response from the server, an unknown variable, collection or environment, and a value that isn't in the response.

```yaml
# .github/workflows/api-tests.yml
name: API tests
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm install -g @pingpong-js/cli
      - run: pingpong send GET "$API_URL/health" --assert "status == 200" "time < 2000" --no-save
        env:
          API_URL: ${{ secrets.API_URL }}
```

## Stored data

Everything is stored on your computer in `~/.config/pingpong/`, as `collections.json`, `environments.json`, `history.json`, `cookies.json` and `config.json`. Nothing is sent to us.

The files are **not encrypted**, and the history contains requests as they were sent, including tokens and passwords. Use `--no-save` for requests that shouldn't be written down. Cookies are still stored then, unless you also add `--no-cookies`.

## Examples

The folder [`examples`](https://github.com/play-pingpong/pingpong-js/tree/trunk/packages/cli/examples) contains a script for each feature.

## The PingPong family

Every product can be used on its own. The web app, the command line and Core all work with the same projects.

| Product | Use it to | Status |
|---|---|---|
| [**Web app**](https://www.playpingpong.app/table/) | Build requests, collections and test suites, run them, and see why something failed | Available |
| [**Browser extension**](https://github.com/play-pingpong/pingpong-extension) | Let the web app reach servers that don't allow requests from web pages | Available for [Chrome](https://chromewebstore.google.com/detail/pingpong-api-testing-tool/gbabdmkdmcdoiniobiijnlkamaplleaa), in review for Firefox and Safari |
| [**Command line**](https://github.com/play-pingpong/pingpong-cli) | Run projects in a terminal and in CI/CD | In development |
| [**Core**](https://www.npmjs.com/package/@pingpong-js/core) | Run projects from your own JavaScript code | Available |
| [**Fetch**](https://www.npmjs.com/package/@pingpong-js/fetch) | Call APIs from your application | Available |
| [**Project format**](https://github.com/play-pingpong/pingpong-format) | Understand the files of a project, or build a tool of your own | Available |

## Help and development

- **Questions and problems:** the [support page](https://www.playpingpong.app/support) helps with common ones and says how to reach us.
- **Bugs and ideas:** open an [issue](https://github.com/play-pingpong/pingpong-js/issues).
- **What has changed:** see the [changelog](https://github.com/play-pingpong/pingpong-js/blob/trunk/packages/cli/CHANGELOG.md).
- **Working on the code:** the [development guide](https://github.com/play-pingpong/pingpong-js/blob/trunk/DEVELOPMENT.md) explains the setup, the structure and the tests. The [contributing guide](https://github.com/play-pingpong/.github/blob/trunk/CONTRIBUTING.md) applies to all PingPong projects.
- **Security problems:** please report them [privately](https://github.com/play-pingpong/.github/blob/trunk/SECURITY.md).

## License

MIT. PingPong is a product of [0xlabs.space](https://www.0xlabs.space), developed by [0xdps](https://www.dps.codes/).
