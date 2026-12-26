# Examples

Run them from this repository, after `pnpm install` and `pnpm build:packages`:

```bash
node packages/fetch/examples/basic-get.js
```

| | |
|---|---|
| [basic-get.js](basic-get.js), [base-url.js](base-url.js) | Ask for something |
| [post-json.js](post-json.js), [formdata-upload.js](formdata-upload.js), [convenience-methods.js](convenience-methods.js) | Send data and files |
| [response-json.js](response-json.js), [response-text.js](response-text.js), [response-methods.js](response-methods.js), [response-raw.js](response-raw.js) | Read the answer |
| [headers-auth.js](headers-auth.js), [credentials-example.js](credentials-example.js) | Headers, tokens and cookies |
| [error-handling.js](error-handling.js), [validation-status.js](validation-status.js), [retry-logic.js](retry-logic.js) | When something goes wrong |
| [timeout.js](timeout.js), [abort-signal.js](abort-signal.js), [redirect-handling.js](redirect-handling.js) | Limits, cancelling and redirects |
| [event-listeners.js](event-listeners.js), [plugins.js](plugins.js) | Listeners and built-in plugins |
| [proxy.js](proxy.js) | A proxy, only in Node |
| [browser-fetch.html](browser-fetch.html) | In a page. It needs a bundler, such as `npx vite packages/fetch/examples` |

Most of them ask [LeMock](https://www.lemock.dev), a free practice API.
