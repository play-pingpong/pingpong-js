<a href="https://www.playpingpong.app/"><img src="https://www.playpingpong.app/logo.png" alt="PingPong" width="96" height="96"></a>

# @pingpong-js/core

The parts of an API testing tool: reads and runs PingPong projects, and has cookies, variables, JSONPath, checks and load tests. The [CLI](https://www.npmjs.com/package/@pingpong-js/cli) and the [web app](https://www.playpingpong.app/table/) use it.

[![npm version](https://img.shields.io/npm/v/@pingpong-js/core.svg)](https://www.npmjs.com/package/@pingpong-js/core)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

```bash
npm install @pingpong-js/core
```

It works in Node 18 or newer and in browsers, and sends nothing itself. To send requests, use [@pingpong-js/fetch](https://www.npmjs.com/package/@pingpong-js/fetch) or your own code. Its only dependency is `yaml`.

### Project format

Reads a [PingPong project](https://github.com/play-pingpong/pingpong-js/tree/trunk/format) and runs its test suites. You load the files and make the network calls, so it works in Node and browsers.

```typescript
import { readProject, runSuite } from '@pingpong-js/core';

// Paths inside the project folder, and the text of each file
const project = readProject({
  'opencollection.yml': collectionText,
  'environments/dev.yml': environmentText,
  'users/login.yml': loginText,
  'suites/smoke.suite.yaml': suiteText,
});

const result = await runSuite(project, 'suites/smoke.suite.yaml', {
  secrets: { password: 'from-your-own-storage' },
  send: async ({ method, url, headers, body, timeout }) => {
    const signal = timeout ? AbortSignal.timeout(timeout) : undefined;
    const response = await fetch(url, { method, headers, body, signal });
    return { status: response.status, headers: Object.fromEntries(response.headers), body: await response.text() };
  },
});

result.passed; // true or false
result.steps;  // outcome and assertions for each request
```

This `send` is the shortest one that works. It doesn't keep cookies or use the redirect settings; the `SendRequest` type lists everything a full client handles. Files that can't be read are listed in `project.problems`.

`body` can be a `FormData`, which `fetch` takes as it is. Some requests need more from you:

- `readFile(path, request)` gives a file that a form sends, as a `Blob`
- `getToken(auth)` gets a token for OAuth 2.0
- `saved` has values that earlier requests saved, for sending a single request

Without the first two, a request that needs them is reported as an error.

To run requests one at a time, for example to show progress, use `startRun(project, options)`. It returns a function that takes a request's path. To save an edit, use `updateFile(text, [[['http', 'url'], newUrl]])`: it keeps comments and fields it doesn't know.

### Variables

```typescript
import { VariableResolver } from '@pingpong-js/core';

const variables = new VariableResolver({ BASE_URL: 'https://api.example.com', 'api-key': 'secret' });

variables.resolve('{{BASE_URL}}/users?key=${api-key}'); // https://api.example.com/users?key=secret
variables.resolve('$BASE_URL costs $100');              // https://api.example.com costs $100
variables.resolveObject({ headers: { 'X-Key': '{{api-key}}' } });
VariableResolver.extractVariables('{{a}} and ${b}');    // ['a', 'b']
```

An unknown name in `{{…}}` or `${…}` is an error. `$name` stays as it is then, because that is often just text. Values are never filled in themselves, so a password can have a `$`. `set`, `get`, `delete`, `clear` and `getAll` change and read the variables.

### JSONPath

```typescript
import { JSONPath } from '@pingpong-js/core';

const data = { users: [{ id: 1, name: 'Ann' }, { id: 2, name: 'Bob' }], 'first-name': 'Cy' };

JSONPath.extract(data, '$.users[0].name');   // 'Ann'
JSONPath.extract(data, '$.users[-1].name');  // 'Bob'
JSONPath.extract(data, '$.users[*].id');     // [1, 2]
JSONPath.extract(data, "$['first-name']");   // 'Cy'
JSONPath.extract(data, '$.users.length');    // 2
JSONPath.extract(data, '$.missing.name');    // undefined
JSONPath.set(data, '$.users[0].name', 'Eve'); // a copy with the change
```

Filters such as `[?(@.id > 1)]` and `..` aren't supported.

### Cookies

Decides like a browser which request gets which cookie, by domain, path, `Secure` and end.

```typescript
import { CookieJar } from '@pingpong-js/core';

const jar = new CookieJar();
jar.setCookieFromHeader('session=abc; Domain=example.com; Path=/; Max-Age=3600', 'https://api.example.com/login');
jar.getCookieHeader('https://www.example.com/'); // 'session=abc'
jar.getCookieHeader('https://other.test/');      // ''

const saved = JSON.stringify(jar.toJSON());
jar.fromJSON(JSON.parse(saved));
```

`setCookieFromHeader` takes one `Set-Cookie` header, and ignores it when that server may not set it. `setCookie(cookie, url)` takes an object, `getCookies(url)` gives objects, and `clear()` and `clearDomain(domain)` delete. The jar doesn't know which endings, such as `co.uk`, belong to nobody.

### Checks

```typescript
import { AssertionEngine } from '@pingpong-js/core';
import pingpong from '@pingpong-js/fetch';

const response = await pingpong.get('https://api.lemock.dev/users/1');
const results = AssertionEngine.runAssertions(response, [
  'status == 200',
  'time < 1000',
  'header.content-type contains "json"',
  'body.id >= 1',
  'body.name exists',
  'body.email endsWith ".com"',
]);
for (const { condition, passed, message } of results) console.log(passed, condition, message);
```

| | |
|---|---|
| `status`, `time` | `==`, `!=`, `>`, `>=`, `<`, `<=` and a number |
| `header.name` | `==`, `!=`, `contains`, `startsWith`, `endsWith` and a text in quotes, or `exists` |
| `body`, `body.items[0].id`, `body['first-name']` | All of them. Numbers, `true`, `false` and `null` need no quotes |

Projects have their own checks, see [the format](https://github.com/play-pingpong/pingpong-js/tree/trunk/format).

### Load tests

```typescript
import { LoadTester } from '@pingpong-js/core';
import { HttpClient } from '@pingpong-js/fetch';

const client = new HttpClient();
const tester = new LoadTester({
  phases: [
    { duration: 10, arrivalRate: 5 },              // 5 requests a second for 10 seconds
    { duration: 30, arrivalRate: 5, rampTo: 50 },  // then more and more
  ],
  timeout: 5000,
  maxVusers: 100, // at most so many on their way. More are left out
});

const { metrics } = await tester.run((request) => client.send(request), { method: 'GET', url: 'https://api.example.com/users' });
console.log(metrics.requests.completed, metrics.requests.failed, metrics.latency.p95, metrics.statusCodes);
```

`run` takes a function that sends one request, and the request. An error, or a response with status 0, counts as failed. `getCurrentMetrics()` shows how it goes meanwhile, and `stop()` ends it.

## Questions

See the [support page](https://www.playpingpong.app/support).

---

PingPong is a product of [0xlabs.space](https://www.0xlabs.space), developed by [0xdps](https://www.dps.codes/).
