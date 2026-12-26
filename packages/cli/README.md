<a href="https://www.playpingpong.app/"><img src="https://www.playpingpong.app/logo.png" alt="PingPong" width="96" height="96"></a>

# @pingpong-js/cli

Fast, beautiful, and powerful command-line API testing tool.

[![npm version](https://img.shields.io/npm/v/@pingpong-js/cli.svg)](https://www.npmjs.com/package/@pingpong-js/cli)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## ✨ Features

- 🚀 **Blazing fast** - Built with @pingpong-js/fetch and Undici (2-3x faster than native fetch), ~42KB gzipped
- 🔗 **Query parameters** - Built-in support for clean query param handling
- 📋 **Case-insensitive headers** - RFC 2616 compliant header access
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

## 📦 Installation

Needs Node 20 or newer.

```bash
# Install globally
npm install -g @pingpong-js/cli

# Or use with npx (no install needed)
npx @pingpong-js/cli send GET https://api.lemock.dev/users
```

## ⚡ Performance

- **Bundle Size**: ~42KB gzipped (optimized with minification)
- **Build Time**: Fast compilation with TypeScript
- **Runtime Speed**: Built on Undici for maximum performance
- **Memory Usage**: Efficient multipart/form-data handling

## 🚀 Quick Start

```bash
# Simple GET request
pingpong send GET https://api.lemock.dev/users

# POST with JSON
pingpong send POST https://api.lemock.dev/users \
  -H "Content-Type: application/json" \
  -d '{"name":"John","email":"john@example.com"}'

# Interactive mode
pingpong request

# Load testing
pingpong load https://api.lemock.dev/users -n 100 -c 10
```

## 📖 Examples

Check out the [examples](./examples) directory for complete working examples of all features:

- **[Basic Requests](./examples/simple-get.sh)** - GET, POST, Headers
- **[Request Chaining](./examples/request-chaining.sh)** - Extract and reuse values
- **[Collections](./examples/collection-create.sh)** - Organize and manage requests
- **[Assertions](./examples/assertions-basic.sh)** - Validate responses
- **[File Operations](./examples/file-upload.sh)** - Upload files and send from files
- **[Load Testing](./examples/load-test-basic.sh)** - Performance testing
- **[Advanced Features](./examples/proxy-support.sh)** - Proxies, cookies, interactive mode

See [examples/README.md](./examples/README.md) for complete example documentation.

## 📚 Commands

### `send` - Send HTTP Request

```bash
pingpong send <METHOD> <URL> [options]

Options:
  -H, --header <key:value>   Headers (repeatable)
  -d, --data <body>          Request body (JSON or @file)
  -f, --file <name=@path>    Upload files
  -t, --timeout <ms>         Request timeout
  -x, --proxy <url>          HTTP proxy
  -a, --assert <assertion>   Response assertions
  -e, --extract <var=path>   Save a value of the response as a variable
  -c, --concurrent <number>  Send N requests concurrently
  --no-redirect              Don't follow redirects
  --no-cookies               Disable cookies
  --no-save                  Don't save to history, and don't keep extracted values
  --show-headers             Display response headers (hidden by default)

Examples:
  pingpong send GET https://httpbin.org/get
  pingpong send POST https://api.lemock.dev/users -d @body.json
  pingpong send POST https://api.lemock.dev/upload -f "avatar=@photo.jpg"
  pingpong send GET https://api.lemock.dev/users --show-headers
```

### `collection` - Manage Collections

```bash
# Create collection
pingpong collection:create my-api --base-url https://api.lemock.dev

# Add requests with chaining: the first finds the customer of an order, the second asks for that customer
pingpong collection:add my-api get-order \
  -m GET -u /orders/3 \
  -e "customerId=$.customer_id" \
  -a "status == 200"

pingpong collection:add my-api get-customer \
  -m GET -u "/customers/{{customerId}}" \
  -a "status == 200"

# Run collection, with the active environment or another one
pingpong collection:run my-api
pingpong collection:run my-api -e dev

# Run one request of it
pingpong collection:run my-api get-order

# Run from JSON file
pingpong collection:run collection.json --file

# Show response headers
pingpong collection:run my-api --show-headers
```

### `env` - Manage Environments

```bash
# Create environment
pingpong env:create dev
pingpong env:set dev BASE_URL https://api.lemock.dev
pingpong env:set dev API_KEY dev_key_123

# Use in requests
pingpong env:use dev
pingpong send GET "{{BASE_URL}}/users" -H "X-API-Key: {{API_KEY}}"
```

`send` and `collection:run` use the active environment. `collection:run -e <name>` uses another one for that run.

### `load` - Load Testing

```bash
# Simple load test
pingpong load https://api.lemock.dev/users -n 100 -c 10

# Duration-based test
pingpong load https://api.lemock.dev/users \
  --duration 60 \
  --rate 20 \
  -c 20

# Collection load test
pingpong collection:run my-api --load -n 50 -c 5
```

**Metrics Provided:**
- Latency: min, mean, median, p95, p99, max
- Throughput: requests/sec, bytes/sec
- Status code distribution
- Virtual user statistics

## 🔗 Request Chaining

Extract values from responses and use them in subsequent requests. In a [collection](#collection---manage-collections) they last for the run. Between two `send` commands they are kept in the active environment, so choose one first:

```bash
pingpong env:create dev
pingpong env:use dev

# Save the customer of an order
pingpong send GET https://api.lemock.dev/orders/3 \
  --extract "customerId=$.customer_id"

# Use it in the next request
pingpong send GET "https://api.lemock.dev/customers/{{customerId}}"
```

Environments and history are files on your computer that only you can read. They are not encrypted. With `--no-save`, a request isn't written to the history and its extracted values aren't kept. Cookies still are, unless you add `--no-cookies`.

**JSONPath Syntax:**
- `$.property` - Root property
- `$.nested.value` - Nested property
- `$.array[0]` - Array element
- `$.items[*]` - All array items

## ✅ Assertions

Validate responses for CI/CD:

```bash
# Status and timing
pingpong send GET https://api.lemock.dev/users \
  -a "status == 200" \
  -a "time < 1000"

# Headers
pingpong send GET https://api.lemock.dev \
  -a "header.content-type == 'application/json'"

# JSON body
pingpong send GET https://api.lemock.dev/users/1 \
  -a "body.id == 1" \
  -a "body.email exists"
```

## 🍪 Cookie Management

```bash
# List cookies
pingpong cookies

# Clear cookies
pingpong cookies:clear [domain]

# Export/Import
pingpong cookies:export cookies.json
pingpong cookies:import cookies.json
```

## 🎯 Complete Example

```bash
# 1. Create collection
pingpong collection:create my-api --base-url https://api.lemock.dev

# 2. Add an order (extracts its customer)
pingpong collection:add my-api get-order \
  -m GET -u /orders/3 \
  -e "customerId=$.customer_id" \
  -a "status == 200"

# 3. Add the customer (uses that value)
pingpong collection:add my-api get-customer \
  -m GET -u "/customers/{{customerId}}" \
  -a "status == 200"

# 4. Run entire flow
pingpong collection:run my-api

# 5. Load test the flow
pingpong collection:run my-api --load -n 50 -c 5

# 6. Export and share
pingpong collection:export my-api my-api.json
```

## 🔄 CI/CD Integration

Every command exits with `0` when it worked and with `1` when it didn't, so a job stops at the first problem. That includes a failed assertion, no answer from the server, an unknown variable, collection or environment, and a value that wasn't in the response. An answer such as 404 or 500 only counts as a failure if you check for it, for example with `-a "status == 200"`.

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
        run: npm install -g @pingpong-js/cli
      
      - name: Run API tests
        run: |
          pingpong send GET ${{ secrets.API_URL }}/health \
            --assert "status == 200" \
            --assert "time < 2000" \
            --no-save
```

## 🆚 Why PingPong CLI?

| Feature | PingPong | curl | httpie | Postman CLI |
|---------|-----------|------|--------|-------------|
| Speed | ⚡⚡⚡ | ⚡⚡ | ⚡⚡ | ⚡⚡ |
| Beautiful output | ✅ | ❌ | ✅ | ✅ |
| Interactive mode | ✅ | ❌ | ❌ | ❌ |
| Collections | ✅ | ❌ | ❌ | ✅ |
| Load testing | ✅ | ❌ | ❌ | ⚠️ |
| Request chaining | ✅ | ❌ | ❌ | ✅ |
| Assertions | ✅ | ❌ | ❌ | ✅ |
| Free & Open Source | ✅ | ✅ | ✅ | ⚠️ Limited |

## 💡 Tips & Tricks

```bash
# Load body from file
pingpong send POST https://api.lemock.dev/users -d @body.json

# Multiple headers
pingpong send GET https://api.lemock.dev \
  -H "Accept: application/json" \
  -H "User-Agent: MyApp/1.0"

# Custom timeout
pingpong send GET https://slow-api.example.com --timeout 60000

# Don't save sensitive requests
pingpong send POST https://api.lemock.dev/auth --no-save

# Use proxy for debugging
pingpong send GET https://api.lemock.dev -x http://localhost:8888
```

## 🔧 Configuration

```bash
# View config
pingpong config

# Set timeout
pingpong config --set defaultTimeout=5000

# Set max history
pingpong config --set maxHistoryItems=200
```

**Storage Location:**
All data is stored in `~/.config/pingpong/`:
- `collections.json` - Request collections
- `environments.json` - Environment variables
- `history.json` - Request history
- `cookies.json` - Cookie storage
- `config.json` - CLI configuration

## 📖 More Resources

- **[Documentation](https://www.playpingpong.app/docs)**
- **[Browser Extension](https://github.com/play-pingpong/pingpong-js)** - API testing in your browser
- **[@pingpong-js/fetch](https://www.npmjs.com/package/@pingpong-js/fetch)** - Universal HTTP client (query params, case-insensitive headers)
- **[@pingpong-js/core](https://www.npmjs.com/package/@pingpong-js/core)** - Core utilities (HTTP types, URL/header utilities)
- **[Changelog](https://github.com/play-pingpong/pingpong-js/blob/trunk/CHANGELOG.md)** - Version history
- **[Contributing](https://github.com/play-pingpong/pingpong-js/blob/trunk/CONTRIBUTING.md)** - Development guide

## 🐛 Issues & Support

- **Bug reports**: [GitHub Issues](https://github.com/play-pingpong/pingpong-js/issues)
- **Email**: dps.manit@gmail.com

## 📄 License

MIT License - see [LICENSE](https://github.com/play-pingpong/pingpong-js/blob/trunk/LICENSE)

## 🙏 Credits

Built with:
- [undici](https://github.com/nodejs/undici) - Fast HTTP client
- [commander](https://github.com/tj/commander.js) - CLI framework
- [chalk](https://github.com/chalk/chalk) - Terminal colors
- [inquirer](https://github.com/SBoudrias/Inquirer.js) - Interactive prompts
- [ora](https://github.com/sindresorhus/ora) - Elegant spinners

---

PingPong is a product of [0xlabs.space](https://www.0xlabs.space), developed by [0xdps](https://www.dps.codes/).

🏓 **PingPong CLI - Fast, beautiful API testing** 🚀
