# 🏓 PingPong

**Modern API Testing Toolkit** - Browser Extension + PWA + CLI + Fetch + Core

![License](https://img.shields.io/badge/license-MIT-green)
![Platform](https://img.shields.io/badge/platform-Chrome%20%7C%20Firefox%20%7C%20PWA%20%7C%20CLI-orange)
[![npm version](https://img.shields.io/npm/v/@0xpingpong/cli.svg)](https://www.npmjs.com/package/@0xpingpong/cli)
[![npm version](https://img.shields.io/npm/v/@0xpingpong/fetch.svg)](https://www.npmjs.com/package/@0xpingpong/fetch)

A powerful, fast, and beautiful API testing solution available as a browser extension, Progressive Web App (PWA), command-line tool, universal HTTP client, and testing utilities library.

**🌐 [Visit the Official Website](https://pingpong.codes/)** - Comprehensive documentation, guides, and blog

---

## 📦 Quick Links

Looking for specific package documentation?

### Documentation & Website
- **[Official Website](https://pingpong.codes/)** - Homepage and guides
- **[Extension Docs](https://pingpong.codes//docs/extension)** - Browser extension documentation
- **[CLI Docs](https://pingpong.codes//docs/cli)** - Command-line tool documentation
- **[Fetch Docs](https://pingpong.codes//docs/fetch)** - Universal HTTP client documentation
- **[Core Docs](https://pingpong.codes//docs/core)** - Testing utilities API reference

### Package READMEs
- **[CLI README](packages/cli/README.md)** - CLI package details
- **[Fetch README](packages/fetch/README.md)** - Fetch package details
- **[Core README](packages/core/README.md)** - Core library details
- **[Website README](website/README.md)** - Website development

### Changelogs
- **[Extension Changelog](CHANGELOG.md)** - Browser extension history
- **[CLI Changelog](packages/cli/CHANGELOG.md)** - CLI version history
- **[Core Changelog](packages/core/CHANGELOG.md)** - Core version history

---

## 🎯 What is PingPong?

PingPong is a comprehensive API testing toolkit with five products:

| Product | Description | Best For |
|---------|-------------|----------|
| **🌐 Browser Extension** | Full-featured API client in Chrome/Firefox | Interactive testing, debugging, quick experiments |
| **📱 Progressive Web App** | Installable standalone web app | Cross-platform testing without extension stores |
| **⚡ CLI Tool** | Fast command-line API testing | CI/CD, automation, scripting, load testing |
| **🚀 Fetch Library** | Universal HTTP client for Node.js & browsers | Building apps, integrating HTTP in any environment |
| **📦 Core Library** | Testing utilities (variables, assertions, cookies) | Advanced testing features, CLI internals |

---

## 🚀 Quick Start

### Browser Extension (Chrome/Firefox)

```bash
# Install dependencies
npm install

# Build for Chrome
npm run build:chrome

# Build for Firefox
npm run build:firefox

# Load extension from builds/chrome or builds/firefox
```

Then install the unpacked extension in your browser.

### Progressive Web App (PWA)

```bash
# Install dependencies
npm install

# Build PWA
npm run build:pwa

# Preview locally
npm run preview:pwa
```

Then visit http://localhost:3000 and install the PWA by clicking the install icon in your browser's address bar. For deployment, see [PWA_DEPLOYMENT.md](PWA_DEPLOYMENT.md).

### CLI Tool

```bash
# Install globally
npm install -g @0xpingpong/cli

# Simple GET request
pingpong send GET https://api.mockly.codes/users

# POST with JSON
pingpong send POST https://api.mockly.codes/users \
  -H "Content-Type: application/json" \
  -d '{"name":"John","email":"john@example.com"}'

# Interactive mode
pingpong request

# Load testing
pingpong load https://api.mockly.codes/health -n 100 -c 10
```

### Fetch Library (Universal HTTP Client)

```bash
npm install @0xpingpong/fetch
```

```typescript
import { HttpClient } from '@0xpingpong/fetch';

// Works in both Node.js and browser!
const client = new HttpClient({ timeout: 5000 });
const response = await client.get('https://api.mockly.codes/users');
console.log(response.status, response.body);
```

### Core Library (Testing Utilities)

```bash
npm install @0xpingpong/core
```

```typescript
import { VariableResolver, JSONPath, AssertionEngine } from '@0xpingpong/core';

const resolver = new VariableResolver({ API_KEY: 'secret' });
const url = resolver.resolve('https://api.mockly.codes?key={{API_KEY}}');
```

---

## 📱 Progressive Web App (PWA)

The PWA version provides the **same full-featured experience** as the browser extension, but installable directly from your browser without needing an extension store!

### 🎯 Two Ways to Install PWA

#### Option 1: From the Extension (Recommended)
1. Install the PingPong browser extension
2. Open the extension - you'll see a banner at the top
3. Click "Install" in the banner
4. Browser opens the PWA URL with install prompt
5. Click the install icon (⊕) and confirm
6. Done! PingPong opens as a standalone app

**Benefits:**
- Discover via extension stores (better SEO)
- Try extension first, upgrade to PWA later
- Both versions can coexist

See detailed guide: **[PWA_FROM_EXTENSION.md](PWA_FROM_EXTENSION.md)**

#### Option 2: Direct Installation
1. Visit the hosted PWA URL (e.g., `https://app.pingpong.codes`)
2. Click the install icon (⊕) in the browser address bar
3. Click "Install" in the popup
4. PingPong opens as a standalone app!

### Why Use PWA?

- ✅ **No Extension Store** - Install directly from any URL
- ✅ **Cross-Browser** - Works on Chrome, Edge, Firefox, Safari
- ✅ **Offline Support** - Service worker caching for offline use
- ✅ **Standalone App** - Runs in its own window like a native app
- ✅ **Easy Sharing** - Just share a URL
- ✅ **Auto Updates** - Updates automatically when you refresh

### Deployment

The PWA can be deployed to:
- **GitHub Pages** (free)
- **Netlify** (free)
- **Vercel** (free)
- **Self-hosted** (requires HTTPS)

**Documentation:**
- **[PWA_FROM_EXTENSION.md](PWA_FROM_EXTENSION.md)** - Install from extension (user flow)
- **[PWA_DEPLOYMENT.md](PWA_DEPLOYMENT.md)** - Complete deployment guide
- **[PWA_SUMMARY.md](PWA_SUMMARY.md)** - Technical details

### Platform Differences

The PWA uses the same codebase but with a few platform-specific adaptations:
- **Storage**: Uses `localStorage` instead of `chrome.storage` (seamless to users)
- **Tabs**: Opens links in browser tabs/windows
- **Offline**: Full offline support with service worker
- **Updates**: Automatic via service worker (no manual updates needed)

---

## 🌐 Browser Extension

### Features

**Request Building:**
- HTTP Methods: GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS
- URL editing with automatic query parameter parsing
- Headers management with enable/disable toggles
- Multiple content types: form-data, x-www-form-urlencoded, binary, raw
- Full-featured code editor with syntax highlighting (JSON, XML, HTML)
- File upload for binary content
- Authentication: Basic Auth and Bearer Token support

**Request Management:**
- **cURL Import** - Paste cURL commands to auto-fill requests
- Request history with automatic sync across tabs
- **Collections** - Organize requests into collections with folders
- **Collection Runner** - Run collections sequentially with variable chaining
- Field checkboxes to enable/disable without deletion
- Collapsible sections for better organization
- Multi-tab support for working on multiple requests simultaneously

**Environments & Variables:**
- Multiple environments (dev, staging, prod, etc.)
- Environment variable substitution with `{{VAR}}` syntax
- Variable chaining across requests in collections
- Environment switching with keyboard shortcuts

**Response Viewing:**
- Formatted responses with status indicators
- Response headers inspection
- Syntax highlighting for JSON/XML/HTML
- **JSONPath filtering** - Extract specific data from responses
- Response size and timing information

**Assertions:**
- Response validation with assertion engine
- Status code, header, body, and timing assertions
- Visual assertion results panel

**UI/UX:**
- Dark theme optimized for developers
- Responsive design for different window sizes
- Modern, clean interface with Tailwind CSS
- Settings panel for customization
- Help panel with built-in documentation

### Browser Support

- **Chrome**: Manifest V3 (Chrome 88+)
- **Firefox**: Manifest V2 (Firefox 91+)
- Cross-browser compatibility via webextension-polyfill

### Build Commands

```bash
# Development with file watching
npm run dev:chrome
npm run dev:firefox

# Production builds
npm run build:chrome
npm run build:firefox
npm run build:all

# Type checking
npm run type-check
```

### Technologies

- React 18, TypeScript, Tailwind CSS
- CodeMirror 6 (code editor)
- Lucide React (icons)
- Webextension Polyfill (cross-browser)
- Vite 5 (bundling)

---

## ⚡ CLI Tool

### Features

- 🚀 **Blazing fast** - Built with Undici (2-3x faster than native fetch)
- 🎨 **Beautiful output** - Colorful responses with syntax highlighting
- 📝 **Interactive mode** - Build requests with guided prompts
- 📁 **Collections** - Organize and reuse requests
- 🌍 **Environments** - Switch between dev/staging/prod with variables
- 🔗 **Request chaining** - Extract values from responses, use in next requests
- 🍪 **Cookie management** - Automatic cookie handling with persistent storage
- ✅ **Assertions** - Validate responses for CI/CD pipelines
- ⚡ **Load testing** - Performance testing with concurrent requests and detailed metrics
- 📤 **File uploads** - Multipart form data support
- 🔒 **Proxy support** - Route requests through HTTP proxies
- 📜 **Request history** - Auto-saves with full management
- 💾 **Export/Import** - Backup and share collections & history

### Installation

```bash
# Global installation
npm install -g @0xpingpong/cli

# Or use with npx (no install needed)
npx @0xpingpong/cli send GET https://api.mockly.codes/users
```

### Core Commands

#### `send` - Send HTTP Request

```bash
pingpong send <METHOD> <URL> [options]

Options:
  -H, --header <key:value>   Headers (repeatable)
  -d, --data <body>          Request body (JSON or @file)
  -f, --file <name=@path>    Upload files
  -t, --timeout <ms>         Request timeout
  -x, --proxy <url>          HTTP proxy URL
  -a, --assert <assertion>   Response assertions
  -e, --extract <var=path>   Extract variables from response
  --no-redirect              Don't follow redirects
  --no-cookies               Disable cookie handling
  --no-save                  Don't save to history

Examples:
  pingpong send GET https://httpbin.org/get
  pingpong send POST https://api.mockly.codes/users -d @body.json
  pingpong send POST https://api.mockly.codes/upload -f "avatar=@photo.jpg"
  
  # With assertions for CI/CD
  pingpong send GET https://api.mockly.codes/health \
    --assert "status == 200" \
    --assert "time < 1000" \
    --assert "body.status == 'ok'"
```

#### `request` - Interactive Mode

Build requests with guided prompts:

```bash
pingpong request
# or shorthand
pingpong i
```

#### `collection` - Manage Collections

Organize and reuse requests:

```bash
# List collections
pingpong collection

# Create collection
pingpong collection:create <name> [--base-url <url>]

# Add request to collection
pingpong collection:add <collection> <request-name> \
  --method <METHOD> --url <url> \
  [-H <headers...>] [-d <body>] \
  [-e <extracts...>] [-a <assertions...>]

# Run collection
pingpong collection:run <collection> [request-name] [-e <environment>]

# Run from JSON file
pingpong collection:run <file.json> --file [-e <environment>]

# Export/Import
pingpong collection:export <name> <file>
pingpong collection:import <file>

Examples:
  # Create API collection with chaining
  pingpong collection:create my-api --base-url https://api.mockly.codes
  
  # Add login request that extracts token
  pingpong collection:add my-api login --method POST --url /auth/login \
    -d '{"email":"user@example.com","password":"pass"}' \
    -e "token=$.token" \
    -a "status == 200"
  
  # Add profile request using token
  pingpong collection:add my-api get-profile --method GET --url /users/me \
    -H "Authorization: Bearer {{token}}" \
    -e "userId=$.id"
  
  # Run entire flow (variables chain automatically)
  pingpong collection:run my-api -e dev
  
  # Run from exported file
  pingpong collection:run collection.json --file
```

#### `env` - Manage Environments

Create environments with variables:

```bash
# List environments
pingpong env

# Create and set variables
pingpong env:create dev
pingpong env:set dev BASE_URL https://pingpong.codes/
pingpong env:set dev API_KEY dev_key_123

pingpong env:create prod
pingpong env:set prod BASE_URL https://api.mockly.codes
pingpong env:set prod API_KEY prod_key_456

# Activate environment
pingpong env:use dev

# Use variables in requests
pingpong send GET "{{BASE_URL}}/users" -H "X-API-Key: {{API_KEY}}"
```

#### `load` - Load Testing

Performance testing with detailed metrics:

```bash
# Simple load test
pingpong load https://api.mockly.codes/users -n 100 -c 10

# Duration-based test
pingpong load https://api.mockly.codes/health \
  --duration 60 \
  --rate 20 \
  -c 20

# Collection load test
pingpong collection:run my-api --load -n 50 -c 5 -e prod

# Load test from JSON file
pingpong collection:run collection.json --file --load -n 100 -c 20

Options:
  -n, --requests <number>       Total requests (default: 100)
  -c, --concurrency <number>    Concurrent requests (default: 10)
  -t, --duration <seconds>      Test duration in seconds
  -r, --ramp-up <seconds>       Ramp-up time
  --rate <rps>                  Requests per second
  --timeout <ms>                Request timeout
  -o, --output <file>           Export results to JSON
  -q, --quiet                   Minimal output
```

**Metrics Provided:**
- Requests: total, completed, failed, errors
- Latency: min, mean, median, p95, p99, max
- Throughput: requests/sec, bytes/sec
- Status code distribution
- Virtual user statistics

**Example Output:**
```
🏓 Starting Load Test

[10.2s] 100/100 reqs • 9.8 req/s • 245ms avg • 100.0% success

┌────────────────┬─────────────────┐
│ Metric         │ Value           │
├────────────────┼─────────────────┤
│ Total Requests │ 100             │
│ Completed      │ 100 (100.00%)   │
│ Failed         │ 0               │
│ Requests/sec   │ 9.80            │
│ Throughput     │ 98.5 KB         │
└────────────────┴─────────────────┘

┌─────────┬───────┐
│ Latency │ Time  │
├─────────┼───────┤
│ Min     │ 89ms  │
│ Mean    │ 245ms │
│ Median  │ 234ms │
│ P95     │ 389ms │
│ P99     │ 456ms │
│ Max     │ 567ms │
└─────────┴───────┘

✓ Excellent success rate  ✓ Fast response times
```

#### `history` - Request History

```bash
# View recent requests
pingpong history

# Export/Import
pingpong history --export backup.json
pingpong history --import backup.json

# Clear history
pingpong history --clear
```

#### `cookies` - Cookie Management

```bash
# List cookies
pingpong cookies

# Clear cookies
pingpong cookies:clear [domain]

# Export/Import
pingpong cookies:export cookies.json
pingpong cookies:import cookies.json
```

### Request Chaining

Extract values from responses and use them in subsequent requests:

```bash
# Extract token from login
pingpong send POST https://api.mockly.codes/auth/login \
  -d '{"email":"user@example.com","password":"pass"}' \
  --extract "token=$.token"

# Use token in next request
pingpong send GET https://api.mockly.codes/users/me \
  -H "Authorization: Bearer {{token}}" \
  --extract "userId=$.id"
```

**JSONPath Syntax:**
- `$.property` - Root property
- `$.nested.value` - Nested property
- `$.array[0]` - Array element
- `$.items[*]` - All array items

### Assertions

Validate responses for CI/CD:

```bash
# Status and timing
pingpong send GET https://api.mockly.codes/health \
  -a "status == 200" \
  -a "time < 1000"

# Headers
pingpong send GET https://api.mockly.codes \
  -a "header.content-type == 'application/json'" \
  -a "header.server contains 'nginx'"

# JSON body
pingpong send GET https://api.mockly.codes/users/1 \
  -a "body.id == 1" \
  -a "body.email exists" \
  -a "body.name startsWith 'John'"
```

### CI/CD Integration

```yaml
# .github/workflows/api-tests.yml
name: API Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Install PingPong CLI
        run: npm install -g @0xpingpong/cli
      
      - name: Run API tests
        run: |
          pingpong send GET ${{ secrets.API_URL }}/health \
            --assert "status == 200" \
            --assert "time < 2000" \
            --no-save
```

### CLI vs Alternatives

| Feature | PingPong | curl | httpie | Postman CLI |
|---------|-----------|------|--------|-------------|
| Speed | ⚡⚡⚡ | ⚡⚡ | ⚡⚡ | ⚡⚡ |
| Beautiful output | ✅ | ❌ | ✅ | ✅ |
| Interactive mode | ✅ | ❌ | ❌ | ❌ |
| Collections | ✅ | ❌ | ❌ | ✅ |
| Load testing | ✅ | ❌ | ❌ | ⚠️ |
| Request chaining | ✅ | ❌ | ❌ | ✅ |
| Assertions | ✅ | ❌ | ❌ | ✅ |
| Lightweight | ✅ | ✅ | ✅ | ❌ |
| Free & Open Source | ✅ | ✅ | ✅ | ⚠️ Limited |

---

## 🚀 Fetch Library

Universal HTTP client that works in both Node.js and browsers with automatic environment detection.

### Installation

```bash
npm install @0xpingpong/fetch
```

### Features

- 🌐 **Universal**: Works in both Node.js and browser environments
- ⚡ **Fast**: Uses `undici` in Node.js, native `fetch` in browsers
- 🔄 **Automatic**: Environment detection with zero configuration
- 📦 **Small**: Minimal dependencies, tree-shakeable
- 🎯 **Type-safe**: Full TypeScript support

### Quick Start

```typescript
import { HttpClient } from '@0xpingpong/fetch';

const client = new HttpClient({ 
  timeout: 5000,
  followRedirects: true 
});

// Simple GET
const response = await client.get('https://api.mockly.codes/users');
console.log(response.status, response.body);

// POST with JSON
const createResponse = await client.post('https://api.mockly.codes/users', {
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: 'John Doe', email: 'john@example.com' })
});
```

### Browser Usage

For browser applications, the library automatically uses the browser entry point:

```typescript
// Works in React, Vue, Angular, browser extensions, etc.
import { HttpClient } from '@0xpingpong/fetch';

const client = new HttpClient();
const response = await client.get('https://api.mockly.codes/data');
```

### Bundler Configuration

```javascript
// Vite/webpack.config.js - automatic via browser field
resolve: {
  alias: {
    '@0xpingpong/fetch': '@0xpingpong/fetch/browser'  // Optional: explicit browser entry
  }
}
```

---

## 📦 Core Library

Testing utilities for API testing: variables, assertions, cookies, JSONPath, and load testing.

### Installation

```bash
npm install @0xpingpong/core
```

### Utilities

**VariableResolver** - Environment variable substitution
```typescript
import { VariableResolver } from '@0xpingpong/core';

const resolver = new VariableResolver({ API_KEY: 'secret123' });
const url = resolver.resolve('https://api.mockly.codes?key={{API_KEY}}');
```

**CookieJar** - Cookie management
```typescript
import { CookieJar } from '@0xpingpong/core';

const jar = new CookieJar();
jar.setCookie('session=abc123; Domain=example.com; Path=/');
const cookies = jar.getCookiesForRequest('https://example.com/api');
```

**JSONPath** - Extract values from JSON
```typescript
import { JSONPath } from '@0xpingpong/core';

const data = { auth: { token: 'abc123' } };
const token = JSONPath.extract(data, '$.auth.token');
```

**AssertionEngine** - Response validation
```typescript
import { AssertionEngine } from '@0xpingpong/core';

const assertions = AssertionEngine.runAssertions(response, [
  'status == 200',
  'body.user.email exists',
  'time < 1000'
]);
```

**LoadTester** - Performance testing
```typescript
import { LoadTester } from '@0xpingpong/core';

const tester = new LoadTester({
  target: 'https://api.mockly.codes/users',
  phases: [{ duration: 60, arrivalRate: 10 }]
});
const results = await tester.run(async () => {
  // Your request logic here
});
```

---

## 🛠️ Development

### Project Structure

```
pingpong-extension/
├── extension/              # Browser extension source
│   ├── background/         # Background scripts
│   ├── components/         # React components
│   ├── pages/              # Main pages
│   └── utils/              # Utilities
├── packages/
│   ├── fetch/              # Fetch library (@0xpingpong/fetch - universal HTTP client)
│   │   ├── src/
│   │   │   ├── httpClient/ # Node.js & Browser implementations
│   │   │   ├── types.ts    # HTTP types
│   │   │   ├── index.ts    # Auto-detection entry
│   │   │   ├── browser.ts  # Browser-only entry
│   │   │   └── node.ts     # Node.js-only entry
│   │   └── package.json
│   ├── cli/                # CLI tool (@0xpingpong/cli)
│   │   ├── src/
│   │   │   ├── index.ts    # Main CLI entry
│   │   │   ├── storage.ts
│   │   │   ├── formatter.ts
│   │   │   ├── collectionStorage.ts
│   │   │   ├── cookieStorage.ts
│   │   │   ├── multipart.ts
│   │   │   └── loadTestReporter.ts
│   │   └── package.json
│   └── core/               # Core library (@0xpingpong/core - testing utilities)
│       ├── src/
│       │   ├── types.ts    # TypeScript types
│       │   └── utils/      # VariableResolver, JSONPath, AssertionEngine, LoadTester, CookieJar
│       └── package.json
├── builds/                 # Built extensions
├── assets/                 # Static assets
├── manifests/              # Browser manifests
└── website/                # Documentation website
```

### Setup

```bash
# Install dependencies
npm install

# Build all packages
npm run build:all

# Build individual packages
npm run build:fetch
npm run build:core
npm run build:cli

# Build browser extension
npm run build:chrome
npm run build:firefox
npm run build:extension

# Type checking
npm run type-check
```

### Technologies

**Browser Extension:**
- React 18, TypeScript, Tailwind CSS
- CodeMirror 6, Lucide React
- Webextension Polyfill, Vite 5

**CLI (@0xpingpong/cli):**
- TypeScript, Commander
- Uses `@0xpingpong/fetch` for HTTP requests
- Uses `@0xpingpong/core` for utilities (variables, assertions, cookies, load testing)
- Chalk, Ora, Inquirer (UI)
- Conf (storage), CLI Table3

**Fetch (@0xpingpong/fetch):**
- TypeScript (strict mode)
- Undici (Node.js), Fetch API (browser)
- Conditional exports for universal support
- Minimal dependencies
- Automatic environment detection

**Core (@0xpingpong/core):**
- TypeScript (strict mode)
- Testing utilities: variables, assertions, cookies, JSONPath, load testing
- Zero external dependencies
- Works in both Node.js and browser environments

---

## 💡 Complete Example: Authentication Flow

```bash
# 1. Create collection
pingpong collection:create my-api --base-url https://api.mockly.codes

# 2. Add login (extracts token)
pingpong collection:add my-api login \
  -m POST -u /auth/login \
  -d '{"email":"user@example.com","password":"pass"}' \
  -e "token=$.token" \
  -a "status == 200"

# 3. Add profile request (uses token, extracts userId)
pingpong collection:add my-api get-profile \
  -m GET -u /users/me \
  -H "Authorization: Bearer {{token}}" \
  -e "userId=$.id" \
  -a "status == 200"

# 4. Add update (uses token and userId)
pingpong collection:add my-api update-profile \
  -m PATCH -u "/users/{{userId}}" \
  -H "Authorization: Bearer {{token}}" \
  -d '{"bio":"Updated"}' \
  -a "status == 200"

# 5. Run entire flow
pingpong collection:run my-api -e dev

# 6. Load test the flow
pingpong collection:run my-api --load -n 50 -c 5 -e prod

# 7. Export and share
pingpong collection:export my-api my-api.json

# 8. Run from JSON
pingpong collection:run my-api.json --file
```

---

## 🔧 Configuration

### CLI Config

```bash
# View config
pingpong config

# Set values
pingpong config --set defaultTimeout=5000
pingpong config --set maxHistoryItems=200
```

**Config Keys:**
- `defaultTimeout` - Request timeout (default: 30000ms)
- `maxHistoryItems` - Max history entries (default: 100)
- `autoSaveHistory` - Auto-save (default: true)
- `theme` - Color theme (default: 'dark')

### Storage Locations

CLI data stored in `~/.config/pingpong/`:
- `collections.json` - Request collections
- `environments.json` - Environment variables
- `history.json` - Request history
- `cookies.json` - Cookie storage
- `config.json` - CLI configuration

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch from `trunk`
3. Make your changes
4. Test thoroughly (browser + CLI + core)
5. Run `npm run type-check`
6. Submit a pull request

---

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

---

## 🌟 Why PingPong?

**Browser Extension:**
- ✅ Local-first (no data sent to servers)
- ✅ Dark theme for developers
- ✅ Full-featured request builder
- ✅ cURL import for easy migration
- ✅ Cross-browser (Chrome & Firefox)

**CLI Tool:**
- ✅ Faster than Postman CLI (Undici-powered)
- ✅ Beautiful output (better than curl)
- ✅ Advanced features (collections, chaining, load testing)
- ✅ CI/CD ready (assertions, exit codes)
- ✅ Local storage (no cloud dependencies)

**Fetch Library:**
- ✅ Universal (Node.js + Browser)
- ✅ Fast (undici + fetch)
- ✅ Automatic environment detection
- ✅ Type-safe with full TypeScript support
- ✅ Tree-shakeable and minimal

**Core Library:**
- ✅ Reusable testing utilities
- ✅ Variable resolution and JSONPath
- ✅ Assertions and load testing
- ✅ Type-safe
- ✅ Easy to integrate

---

**Made with ❤️ by [0xdps](https://0xdps.xyz)**

🏓 **PingPong - The complete API testing toolkit** 🚀
