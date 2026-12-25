<a href="https://www.playpingpong.app/"><img src="https://www.playpingpong.app/logo.png" alt="PingPong" width="96" height="96"></a>

# PingPong project format 1.0

One folder of text files that every PingPong client reads and writes: CLI, extension, desktop app, or a program in any language.

Requests, folders and environments are plain [OpenCollection 1.0.0](https://www.opencollection.com/) files, so Bruno opens them too. Test suites are our own small addition. This document covers what OpenCollection leaves open: what the operators mean, how variables are filled in, and how a suite runs.

**A client is compatible when it passes every case in [`cases/`](cases).** If this text and a case disagree, the case wins.

## The folder

```
my-api/
  opencollection.yml            collection name, shared headers, auth and variables
  environments/dev.yml          one file per environment
  users/folder.yml              optional folder settings
  users/login.yml               one file per request
  suites/smoke.suite.yaml       test suite (PingPong only)
```

- Files are UTF-8 YAML 1.2. Everything ending in `.yml` must be valid against the OpenCollection schema (npm `@opencollection/schema`).
- An environment is chosen by its file name without `.yml`.
- Suites end in `.suite.yaml`, not `.yml`, because Bruno treats every `.yml` file as a request. Don't move suites into OpenCollection's `extensions`: Bruno deletes entries it doesn't know when it saves.
- To move a project as one file, zip the folder.
- **Keep what you don't understand.** A client that edits a file must write back every field it doesn't use.
- **Never guess.** If a client meets something it doesn't support, that request is an error. It is never skipped quietly or counted as a pass.

## Workspaces

A workspace holds several collections and the environments they share. Each collection in it is a project folder, exactly as above.

```
orbit-store/
  workspace.yml
  environments/
    staging.yml              shared by every collection
  collections/
    store-api/               a project folder
      opencollection.yml
      environments/          only for this collection
    health-checks/
      opencollection.yml
```

```yaml
opencollection: 1.0.0
info:
  name: Orbit Store
  type: workspace
collections:
  - name: Store API
    path: collections/store-api
  - name: Health checks
    path: collections/health-checks
```

`collections` gives the order. A collection's own name comes first, and `name` here is used when it has none. A path has to stay inside the workspace folder. Folders that aren't listed are ignored. This is the layout Bruno 3 uses.

## What stays on each machine

Secret values, cookies, history and window state are never written to the folder. A secret appears by name only (`secret: true`), and each client asks for or stores its value. Results list the names of extracted variables, not their values.

## Requests

Every client supports: method, URL, path and query parameters, headers, bodies (`json`, `text`, `xml`, `form-urlencoded`, `multipart-form`), GraphQL requests, auth (`basic`, `bearer`, `apikey`, `inherit`), and the settings `timeout`, `followRedirects` and `maxRedirects`. Defaults are 30000 ms, `true` and `5`. A timeout of 0 means no limit. A client that runs in a browser can't limit redirects, keep cookies between steps, or read the response to a redirect it doesn't follow. It reports the last one as an error.

A client may support more, such as OAuth 2.0.

- **URL:** starts with `http://` or `https://`. Characters that aren't allowed are percent-encoded, as browsers do. Existing encoding is kept.
- **Query:** the query in `url` is what gets sent. Write each query parameter in both `url` and `params`. An enabled query parameter that is missing from `url` is an error.
- **Path:** a `/:id` segment is replaced by the `path` parameter named `id`. The value fills exactly one segment, so `/` becomes `%2F`. A missing parameter, or a value that is empty, `.` or `..`, is an error.
- **Headers:** collection, then folder, then request. The last one wins, ignoring case. Entries with `disabled: true` don't count, here or anywhere else.
- **Auth:** `inherit` uses the closest folder that sets its own auth, then the collection. No `auth` means none is sent. Auth is added last and replaces a header with the same name.
- **Content type:** `application/json`, `text/plain`, `application/xml` or `application/x-www-form-urlencoded` by body type, unless a header sets it.
- **Forms with files:** the value of a `file` part is its path in the project folder, or a list of paths that are sent as parts with the same name. A path that leaves the folder is an error, and so is a file that can't be read. The file name that is sent is the last part of the path. In a browser, the person chooses the files. The client sets the content type, because it holds the form's boundary, so a header can't change it.
- **GraphQL:** a request with `info.type: graphql` has a `graphql` section in place of `http`. Its body is sent as JSON with `query` and `variables`, and `variables` is `{}` when there are none. The method is `POST` when none is given, and `GET` is an error. Write one operation in each request, because the format has no place for the name of the one to run.
- **OAuth 2.0** (optional): the token is sent as `Authorization: Bearer <token>`. With `tokenConfig.placement.query` it is a query parameter of that name instead. `tokenConfig.placement.header` is the word before the token, so write `Bearer`: that is how Bruno uses it, although the schema calls it the name of a header. `Authorization` there also means `Bearer`. Tokens stay on the device, like secrets. `callbackUrl` differs between clients, so each uses its own.
- **Settings:** the closest one wins, and `inherit` looks further out. `encodeUrl: true` is the only supported value.
- **Redirects** never send `Authorization` to another host, whatever `forwardAuthorizationHeader` says.
- **JSON bodies** are sent exactly as written after variables are filled in. If the result isn't valid JSON, that is an error.

## Variables

`{{name}}` is the only syntax, with no spaces inside. Names use letters, digits, `_`, `-` and `.`. `$name` and `${name}` are ordinary text.

The most specific value wins: extracted, then request, folder, environment, collection, and last the workspace's environment. A collection's environment and a workspace's environment can both be in use.

Text is inserted as it is. Numbers, `true`, `false` and `null` are written as in JSON, and objects and lists as compact JSON. A value may contain other variables. An unknown name, or a variable that refers back to itself, is an error, and nothing is sent.

Extracted values and secrets are always inserted exactly as they are, even if they contain `{{name}}`. Otherwise a server could answer `{{password}}` and be sent the password in the next request.

## Expressions

Assertions and extraction read the response with the same small path language:

| Expression | Value |
|---|---|
| `res.status` | Status code |
| `res.statusText` | Status text |
| `res.responseTime` | Milliseconds |
| `res.headers['content-type']` | Header value, also written `res.headers.etag`. Names are lower case. |
| `res.body` | Parsed JSON if the body is valid JSON, whatever the headers say. Otherwise text. |
| `res.text` | The body as text, exactly as received |
| `res.body.user.id`, `res.body.items[0]`, `res.body['first-name']` | A value inside the body |
| `res.body.items.length` | Number of items, or of UTF-16 units in text |

Bruno runs expressions as JavaScript. PingPong doesn't: anything outside this table is an error. A collection from a stranger can't run code, and clients don't need a JavaScript engine. `scripts` are kept in the file, but a suite step that has them is an error.

A field that isn't there is *missing*. Text and numbers have no fields, except `length` on text. Reading further into something missing or null fails the assertion, whatever the operator.

## Assertions

The expected `value` is always written as text, and is read like this after variables are filled in:

- `true`, `false`, `null` and decimal numbers become those types. Unquoted `2.0` is the number 2.
- Text in quotes stays text: `value: '"200"'`.
- Anything else is text. `${` is an error, and so is `undefined`: use `isUndefined`.

A `value` that isn't written as text, such as `value: 200` without quotes, is an error.

Types are never converted: the number `1` and the text `"1"` are different. If the value has the wrong type for the operator, the assertion fails, including for the `not…` operators.

| Operator | Passes when |
|---|---|
| `eq`, `neq` | Same type and value, or not |
| `gt`, `gte`, `lt`, `lte` | Both are numbers and compare that way |
| `between` | Number within `low, high`, both included |
| `in`, `notIn` | Equal to one of `a, b, c`, or none. Square brackets are optional. |
| `contains`, `notContains` | Text contains the value's text, or a list contains the value |
| `startsWith`, `endsWith` | Both are text |
| `matches`, `notMatches` | Regular expression found. Surrounding `/` is optional. A missing value never matches, so `notMatches` passes. |
| `length` | Text or list has this length |
| `isEmpty`, `isNotEmpty` | Text, list or object with nothing in it, or something |
| `isNull`, `isUndefined`, `isDefined` | Is null, is missing, is not missing. Null counts as defined. |
| `isTruthy`, `isFalsy` | Exactly `true`, exactly `false` |
| `isNumber`, `isString`, `isBoolean`, `isArray`, `isJson` | Has that type. `isJson` means a list or object. |

Any other operator is an error. Regular expressions can't use lookaround or backreferences, because Go and Rust don't support them.

## Extracting variables

A `set-variable` action with `phase: after-response`, `method: jsonq` and `scope: runtime` saves a value for later steps. See [`login.yml`](cases/project/users/login.yml). With `scope: environment` it does the same, and a client that keeps environments also stores the value in the one in use, as a secret unless the variable is there already. Other phases and scopes are errors.

Extraction happens before assertions, and an assertion can use the new values. A missing value is an error. Null is a value.

## Suites

```yaml
pingpong: "1.0"
info:
  name: Smoke
environment: dev        # optional default
onFailure: stop         # or continue
steps:
  - request: users/login.yml
  - request: users/profile.yml
```

Schema: [`suite.schema.json`](suite.schema.json). Steps run in order, one at a time, and share extracted variables and cookies. Each run starts with neither.

| Outcome | Meaning |
|---|---|
| `passed` | Every assertion passed. With no assertions, any response passes, including a 404. |
| `failed` | An assertion failed |
| `error` | Unknown variable, unsupported feature, missing extraction, or no response |
| `skipped` | Not run, because an earlier step failed and `onFailure` is `stop` |

A suite passes when every step passes. Anything that can be found wrong before sending, such as an unknown operator, is reported without sending the request.

## Results

Clients report a run as JSON in the shape shown in [`cases/runs.json`](cases/runs.json). An `error` or `skipped` step has no `extracted`. An `error` step that did get a response, because a value to save wasn't in it, may have `status` and `assertions` to explain it. Steps may also have `responseTime` in milliseconds and an `error` message. A command-line client exits with 0 if the suite passed and 1 if not.

## Using the cases

| File | Tests |
|---|---|
| [`assertions.json`](cases/assertions.json) | Response, assertion, and whether it should `pass`, `fail` or be an `error` |
| [`variables.json`](cases/variables.json) | Filling in variables, and extracting values. `literal` lists extracted values. |
| [`requests.json`](cases/requests.json) | What one request sends. `request` is the request file, `collection` and `folder` are the `request` part of the files around it, `environment` and `workspace` are the environments in use, and `null` means the header must not be sent. `form` lists the parts of a form. The content of each file in it is its path. |
| [`workspaces.json`](cases/workspaces.json) | Which collections and environments a workspace has, and which paths are `problems` |
| [`runs.json`](cases/runs.json) | Whole suites: what must be sent, in order, and the exact result |

`"error": true` means the client must refuse. In `requests.json` it must also send nothing. In `runs.json`, replace the network with the listed responses, compare only the listed headers, and ignore `responseTime`, `error` text, and what an `error` step says about its response.

## Differences from Bruno

These are deliberate. Everything else in the cases gives the same result in Bruno CLI 4.4.0.

- Unknown variables are errors. Bruno sends the text `{{name}}`.
- JavaScript expressions, scripts in suites and unknown operators are errors.
- Extracting a missing value is an error.
- A path value fills one segment. Bruno inserts it as it is, so `a/b` becomes two segments and `..` removes one.
- A URL without a scheme, or an enabled query parameter that isn't in the URL, is an error.
- An invalid JSON body is an error. Bruno sends it wrapped as text.
- An assertion that reads into a missing value always fails. In Bruno, `neq` can pass.
- `res.text` is our addition, for searching the whole body. In Bruno it is missing, so those assertions fail.
