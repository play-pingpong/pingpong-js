<a href="https://www.playpingpong.app/"><img src="https://www.playpingpong.app/logo.png" alt="PingPong" width="96" height="96"></a>

# @pingpong-js/plugin-zod

**Makes sure an API really returns what your code expects.** Validates requests and responses of [`@pingpong-js/fetch`](https://www.npmjs.com/package/@pingpong-js/fetch) with [Zod](https://zod.dev) schemas, and gives you their TypeScript types.

[![npm version](https://img.shields.io/npm/v/@pingpong-js/plugin-zod)](https://www.npmjs.com/package/@pingpong-js/plugin-zod)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## Why PingPong

PingPong is part of building an API, from day one. It isn't one more testing tool that comes in when the work is done.

Usually, the same knowledge about an API is written down again and again: as a request someone tries out, as a shared collection, as a test, as a script for CI and as documentation. The copies drift apart, and nobody knows which one is right. With PingPong, the first request you try while writing an endpoint **becomes** the test that protects it, the collection your team shares and the check that runs before every release. It is all kept as plain text in your project, so it grows with your API.

[Read the whole story](https://github.com/play-pingpong) and see how a project develops from the first request to CI.

## What this plugin adds

TypeScript types disappear when your code runs. If an API changes a field, the compiler can't notice, and the error shows up somewhere else, as `undefined`. With this plugin, a response that doesn't match its schema fails right where it arrives, with a message that names the field. The types come from the same schema, so you don't write them twice.

## Installation

```bash
npm install @pingpong-js/fetch @pingpong-js/plugin-zod zod
```

It needs `@pingpong-js/fetch` 2 or 3, Zod 3 or 4, and Node.js 18.17 or newer, or a current browser. Fetch 3 itself needs Node.js 22.19. Use Zod 4.6.6 or newer if you can: older versions, including all of 3, can run out of memory on very large data ([advisory](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)).

A successful response whose body isn't JSON, such as the HTML of a sign-in page, fails validation. Status 204, 205 and HEAD requests have no body and are not checked.

## Usage

### Validating responses

```typescript
import pingpong from '@pingpong-js/fetch';
import { withZod } from '@pingpong-js/plugin-zod';
import { z } from 'zod';

const UserSchema = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string().email(),
});

pingpong.onResponse(withZod(UserSchema));

const user = await pingpong.get('/api/users/1');
// Throws ZodValidationError if response doesn't match schema!
```

### Transforming data

`withZodParse` replaces `response.data` with the result of the schema, including its transformations.

```typescript
import pingpong from '@pingpong-js/fetch';
import { withZodParse } from '@pingpong-js/plugin-zod';
import { z } from 'zod';

const UserSchema = z.object({
  id: z.number(),
  created_at: z.string().transform(s => new Date(s)), // Transform to Date
  name: z.string().transform(s => s.toUpperCase()),   // Transform to uppercase
});

pingpong.onResponse(withZodParse(UserSchema));

const user = await pingpong.get('/api/users/1');
console.log(user.data.created_at instanceof Date); // true!
console.log(user.data.name); // "JOHN DOE"
```

### One schema for each endpoint

`withZodRegistry` chooses the schema by the address, without its query and fragment:

```typescript
import pingpong from '@pingpong-js/fetch';
import { withZodRegistry } from '@pingpong-js/plugin-zod';
import { z } from 'zod';

const UserSchema = z.object({ id: z.number(), name: z.string() });
const PostSchema = z.object({ id: z.number(), title: z.string() });

pingpong.onResponse(withZodRegistry([
  [/\/users\/\d+$/, UserSchema],
  [/\/posts\/\d+$/, PostSchema],
]));
```

### A typed client

`createTypedClient` returns the validated data directly, with the type of the schema:

```typescript
import pingpong from '@pingpong-js/fetch';
import { createTypedClient } from '@pingpong-js/plugin-zod';
import { z } from 'zod';

const UserSchema = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string().email(),
});

const userApi = createTypedClient(pingpong, UserSchema);

// Returns validated, typed data directly. Throws a RequestFailedError when the request fails.
const user = await userApi.get('/api/users/1');
console.log(user.name); // TypeScript knows this is string!
```

### Validating what you send

`withZodRequest` checks request bodies before they leave your application.

```typescript
import pingpong from '@pingpong-js/fetch';
import { withZodRequest } from '@pingpong-js/plugin-zod';
import { z } from 'zod';

const CreateUserSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
});

pingpong.onRequest(withZodRequest(CreateUserSchema, {
  methods: ['POST', 'PUT'],
  urlPattern: /\/users/,
}));

// Throws ZodValidationError if body is invalid!
await pingpong.post('/api/users', {
  name: '',  // Error: name must be at least 1 character
  email: 'invalid', // Error: invalid email
});
```

### Validating error responses

`withZodError` checks responses with a status other than 2xx.

```typescript
import pingpong from '@pingpong-js/fetch';
import { withZodError } from '@pingpong-js/plugin-zod';
import { z } from 'zod';

const ErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});

pingpong.onResponse(withZodError(ErrorSchema));
```

## Reference

### `withZod(schema, options?)`

Validates the data of a response.

| Option | Default | Description |
|---|---|---|
| `strict` | `true` | Throws if the data doesn't match. With `false`, only a warning is logged |
| `onError` | | Called when the data doesn't match |
| `formatError` | | Creates your own error message |
| `statusCodes` | 2xx | Status codes whose responses are validated |

### `withZodParse(schema, options?)`

Validates and transforms the data, and replaces `response.data` with the result. It accepts the same options.

### `withZodError(schema, options?)`

Validates error responses, that is, all with a status other than 2xx.

### `withZodRegistry(schemas, options?)`

Validates each response with the schema whose pattern matches the address. With `requireMatch: true`, an address without a schema is an error.

### `createTypedClient(client, schema, options?)`

Creates a client that returns validated data directly. If the server responds with an error, or not at all, it throws a `RequestFailedError` that contains the `response`.

### `withZodRequest(schema, options?)`

Validates request bodies before they are sent. `methods` and `urlPattern` limit it to certain requests.

### `ZodValidationError`

The error that is thrown when data doesn't match. `zodError` contains the details from Zod.

```typescript
import pingpong from '@pingpong-js/fetch';
import { ZodValidationError } from '@pingpong-js/plugin-zod';

try {
  await pingpong.get('/api/users/1');
} catch (error) {
  if (error instanceof ZodValidationError) {
    console.log(error.zodError.issues);
  }
}
```

## Migrating from version 1

- Update `@pingpong-js/fetch` to version 2.
- Remove the second argument of `withZodRegistry`. The plugin now knows the address of each response by itself.
- `createTypedClient` throws a `RequestFailedError` when a request fails, instead of a validation error.

## The PingPong family

Every product can be used on its own. The web app, the command line and Core all work with the same projects.

| Product | Use it to | Status |
|---|---|---|
| [**Web app**](https://www.playpingpong.app/table/) | Build requests, collections and test suites, run them, and see why something failed | Available |
| [**Browser extension**](https://github.com/play-pingpong/pingpong-extension) | Let the web app reach servers that don't allow requests from web pages | Available for [Chrome](https://chromewebstore.google.com/detail/pingpong-api-testing-tool/gbabdmkdmcdoiniobiijnlkamaplleaa) and [Firefox](https://addons.mozilla.org/firefox/addon/pingpong-api-testing-tool/), in review for Safari |
| [**Command line**](https://github.com/play-pingpong/pingpong-cli) | Run projects in a terminal and in CI/CD | Available |
| [**Core**](https://www.npmjs.com/package/@pingpong-js/core) | Run projects from your own JavaScript code | Available |
| [**Fetch**](https://www.npmjs.com/package/@pingpong-js/fetch) | Call APIs from your application | Available |
| [**Project format**](https://github.com/play-pingpong/pingpong-format) | Understand the files of a project, or build a tool of your own | Available |

## Help and development

- **Questions and problems:** the [support page](https://www.playpingpong.app/support) helps with common ones and says how to reach us.
- **Bugs and ideas:** open an [issue](https://github.com/play-pingpong/pingpong-js/issues).
- **What has changed:** see the [changelog](https://github.com/play-pingpong/pingpong-js/blob/trunk/packages/plugin-zod/CHANGELOG.md).
- **Working on the code:** the [development guide](https://github.com/play-pingpong/pingpong-js/blob/trunk/DEVELOPMENT.md) explains the setup, the structure and the tests. The [contributing guide](https://github.com/play-pingpong/.github/blob/trunk/CONTRIBUTING.md) applies to all PingPong projects.
- **Security problems:** please report them [privately](https://github.com/play-pingpong/.github/blob/trunk/SECURITY.md).

## License

MIT. PingPong is a product of [0xlabs.space](https://www.0xlabs.space), developed by [0xdps](https://www.dps.codes/).
