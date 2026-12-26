# Examples for @pingpong-js/fetch

Each file in this folder is a small program that shows one feature of the [HTTP client](../README.md). Most of them use [LeMock](https://www.lemock.dev), a free API for practicing.

## Running an example

Clone the repository and build the packages once:

```bash
git clone https://github.com/play-pingpong/pingpong-js.git
cd pingpong-js
pnpm install
pnpm build:packages

node packages/fetch/examples/basic-get.js
```

## Overview

| Example | What it shows |
|---|---|
| [basic-get.js](basic-get.js), [base-url.js](base-url.js) | Loading data |
| [post-json.js](post-json.js), [formdata-upload.js](formdata-upload.js), [convenience-methods.js](convenience-methods.js) | Sending data and files |
| [response-json.js](response-json.js), [response-text.js](response-text.js), [response-methods.js](response-methods.js), [response-raw.js](response-raw.js) | Reading the response |
| [headers-auth.js](headers-auth.js), [credentials-example.js](credentials-example.js) | Headers, tokens and cookies |
| [error-handling.js](error-handling.js), [validation-status.js](validation-status.js), [retry-logic.js](retry-logic.js) | Handling failures and retries |
| [timeout.js](timeout.js), [abort-signal.js](abort-signal.js), [redirect-handling.js](redirect-handling.js) | Limits, cancelling and redirects |
| [event-listeners.js](event-listeners.js), [plugins.js](plugins.js) | Listeners and built-in plugins |
| [proxy.js](proxy.js) | Sending requests through a proxy, only in Node.js |
| [browser-fetch.html](browser-fetch.html) | Using the client in a web page. Start it with a bundler, for example `npx vite packages/fetch/examples` |
