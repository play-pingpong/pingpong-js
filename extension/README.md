<a href="https://www.playpingpong.app/"><img src="https://www.playpingpong.app/logo.png" alt="PingPong" width="96" height="96"></a>

# PingPong web app

The API client, at [www.playpingpong.app/table](https://www.playpingpong.app/table/). It needs no installation, works without a connection after the first visit, and keeps its data in the browser, in IndexedDB. The folder and the package are still called `extension`, because the settings at Cloudflare name them.

A web page can only read answers from servers that allow it (CORS). For all other servers it uses the browser extension in [bridge](../bridge/README.md), when that is installed. `utils/bridge.ts` connects the two.

## ✨ Features

### Wide and Narrow
- **Full page**: Collections, request and response next to each other
- **Side panel**: The extension shows the app next to the page you are on, and "Open in workspace" continues with the same request in a tab
- **Light and dark theme**: Follows your system, or choose one in Settings
- **Keyboard**: Send with `Cmd/Ctrl+Enter`, save with `Cmd/Ctrl+S`. Settings lists all shortcuts
- **Search**: Find requests, history, variables and commands with the button at the top or `Cmd/Ctrl+Shift+P`, in Firefox `Cmd/Ctrl+J`

### Requests
- **HTTP methods**: GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS
- **Params, headers and form fields**: Switch rows off without deleting them
- **Bodies**: JSON, GraphQL, XML, text, and forms with or without files
- **Authentication**: Basic, bearer token, API key and OAuth 2.0, for one request, or from its folder or collection
- **Saved values**: Click a value in a response to use it in the next request
- **cURL**: Paste a command into the address, or copy a request as cURL
- **Tabs**: Work on several requests at once

### Workspaces, Collections and Environments
- **Workspaces**: Separate collections, environments and history, for example one per product
- **Collections**: Folders, drag and drop, and auth, headers, variables and checks for a whole collection or folder
- **Test suites**: Some requests of a collection in an order of their own, to run here or with any other PingPong client
- **Collection runs**: One after another, several at once, repeated, or once for each row of a CSV or JSON file. Failures are explained, and earlier runs can be compared
- **Environments**: Use a variable as `{{name}}`, and compare the values of all environments side by side. Secret values are never exported
- **Project files**: Import and export the [format](../format/README.md) all PingPong clients share

### Responses and History
- **Formatted responses**: Highlighted JSON, XML and HTML, with a JSONPath filter
- **Checks**: Status, headers, body, time and size
- **Image preview**, and every file saved as it was sent
- **History**: See any earlier request as it was sent, with its response, and replay or edit it. Optionally encrypted with a passphrase
- **Compare**: See in words and line by line what changed between two responses

---

## ☁️ Deploy

`pnpm build:pwa` writes the web app to `builds/pwa`. It works at any path. On Cloudflare it is a Worker that only serves these files: `wrangler.jsonc` has its address and `manifests/pwa-headers` its headers.

To deploy on every push, connect this repository once in the Cloudflare dashboard, under Workers:

| Setting | Value |
|---|---|
| Worker name | `pingpong-table` |
| Production branch | `trunk` |
| Root directory | `extension` |
| Build command | `pnpm -w build:core && pnpm -w build:fetch && pnpm build:pwa` |
| Deploy command | `pnpm run deploy:pwa` |

Cloudflare looks for `wrangler.jsonc` in the root directory. Connect [pingpong-website](https://github.com/play-pingpong/pingpong-website) first, because it sets up the domain.

A new version is there the next time someone opens or reloads the app. Pages that are open keep running the version they started with.

---

## 🎯 Quick Start

### Simple GET Request

1. Open the app
2. Enter URL: `https://api.lemock.dev/users`
3. Click **Send**
4. View formatted response

### POST with JSON

1. Select method: **POST**
2. Enter URL: `https://api.lemock.dev/users`
3. Select **Body** tab → **raw** → **JSON**
4. Enter JSON:
```json
{
  "name": "John Doe",
  "email": "john@example.com"
}
```
5. Click **Send**

### Import cURL Command

1. Copy a cURL command:
```bash
curl -X POST https://api.lemock.dev/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane"}'
```
2. Click **cURL Import** button
3. Paste and import
4. Request is auto-filled!

### Using Collections

1. Open **Collections** and choose **New collection**
2. Send a request and save it to the collection with `Cmd/Ctrl+S`
3. Use the **...** menu of the collection to add folders or to **Run** it
4. Choose **Collection settings** or **Folder settings** there for auth, headers, variables, checks and the timeout that all its requests share, and for test suites

### Sharing a Project

A project is a folder of text files that every PingPong client can use. The [format](../format/README.md) describes it.

- **Import**: zip the folder and choose it with **+**, then **Import**. You see what is in it first, and can use it to update a collection you already have. If the project has test suites, choose one when you run the collection.
- **Export**: choose **Export** in the **...** menu of the collection. Secret values are left out, so everyone enters their own.
- **Whole workspace**: import and export it from the workspace menu at the top.

### Environment Variables

1. Open **Environments** below your collections
2. Choose **New environment** and name it "dev"
3. Add variables:
   - `BASE_URL` = `https://api.lemock.dev`
   - `API_KEY` = `dev_key_123`
4. Use in requests: `{{BASE_URL}}/users`
5. Switch environments at the top of the window

---

## 🌐 Browser Support

Current versions of Chrome, Edge, Firefox and Safari.

---

## 🛠️ Development

### Tech Stack

- **React 19** - UI framework
- **TypeScript** - Type-safe code
- **Tailwind CSS 4** - Styling, with the colours in `theme.css`
- **shadcn/ui on Base UI** - Components in `components/ui`
- **CodeMirror 6** - Code editor
- **Lucide React** - Icons
- **Vite 5** - Build tool

### Commands

```bash
pnpm dev:pwa       # builds it again after each change, into builds/pwa
pnpm preview:pwa   # shows that at http://localhost:3000
pnpm build:pwa     # for production
pnpm type-check
pnpm test
```

### Project Structure

```
extension/
├── assets/          # Icons, the page, and the page after signing in
├── components/      # React components
├── contexts/        # React contexts
├── hooks/           # Custom hooks
├── manifests/       # Web app manifest, and the headers for Cloudflare
├── pages/           # Where the app starts
├── test/            # Tests
├── utils/           # Utilities
└── package.json
```

---

PingPong is a product of [0xlabs.space](https://www.0xlabs.space), developed by [0xdps](https://www.dps.codes/).
