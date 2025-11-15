# 🏓 0xPingPong CLI

Fast, beautiful, and powerful command-line API testing tool.

[![npm version](https://img.shields.io/npm/v/@0xdps/pingpong-cli.svg)](https://www.npmjs.com/package/@0xdps/pingpong-cli)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## ✨ Features

- 🚀 **Blazing fast** - Built with Undici (2-3x faster than native fetch)
- 🎨 **Beautiful output** - Colorful, formatted responses with syntax highlighting
- 📝 **Interactive mode** - Build requests with guided prompts
- 📁 **Collections** - Organize requests and reuse them
- 🌍 **Environments** - Switch between dev/staging/prod with variables
- 🔗 **Request chaining** - Extract values from responses, use in next requests
- 🍪 **Cookie management** - Automatic cookie handling with persistent storage
- 📤 **File uploads** - Multipart form data support
- ✅ **Assertions** - Validate responses for CI/CD pipelines
- 🔒 **Proxy support** - Route requests through HTTP proxies
- ⚡ **Load testing** - Performance testing with concurrent requests and detailed metrics
- 📜 **Request history** - Auto-saves requests with full history management
- ⚙️ **Configurable** - Customize timeout, history size, and more
- 💾 **Export/Import** - Backup and share collections & history

## 📦 Installation

```bash
# Install globally
npm install -g @0xdps/pingpong-cli

# Or use with npx (no install needed)
npx @0xdps/pingpong-cli send GET https://api.github.com/users/octocat
```

## 🚀 Quick Start

### Simple GET request
```bash
pingpong send GET https://api.github.com/users/octocat
```

### POST with headers and body
```bash
pingpong send POST https://api.example.com/users \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer token123" \
  -d '{"name": "John Doe", "email": "john@example.com"}'
```

### Interactive mode (recommended for beginners)
```bash
pingpong request
# or shorthand
pingpong i
```

## 📚 Commands

### `send` - Send HTTP Request

```bash
pingpong send <METHOD> <URL> [options]

Options:
  -H, --header <key:value>   Add headers (repeatable)
  -d, --data <body>          Request body (JSON string or @file)
  -f, --file <files...>      Upload files (name=@path format)
  -t, --timeout <ms>         Request timeout in milliseconds
  -x, --proxy <url>          HTTP proxy URL
  -a, --assert <assertions...> Response assertions
  --no-redirect              Don't follow redirects
  --no-save                  Don't save to history

Examples:
  pingpong send GET https://httpbin.org/get
  pingpong send POST https://httpbin.org/post -d @request.json
  pingpong send DELETE https://api.example.com/users/123 -H "Auth: Bearer xxx"
  
  # File upload
  pingpong send POST https://api.example.com/upload -f "avatar=@profile.jpg"
  
  # With assertions (for CI/CD)
  pingpong send GET https://api.example.com/health \
    --assert "status == 200" \
    --assert "time < 1000" \
    --assert "body.status == 'ok'"
  
  # Via proxy
  pingpong send GET https://api.example.com -x http://localhost:8080
```

### `request` (alias: `i`) - Interactive Mode

Build requests with guided prompts:

```bash
pingpong request
```

Features:
- Select HTTP method from list
- Add headers with editor
- Add request body for POST/PUT/PATCH
- Automatically validates and sends

### `history` (alias: `h`) - Manage History

```bash
pingpong history [options]

Options:
  -c, --clear           Clear all history
  -e, --export <file>   Export history to JSON file
  -i, --import <file>   Import history from JSON file

Examples:
  pingpong history                    # View recent requests
  pingpong history -e backup.json     # Export
  pingpong history -i backup.json     # Import
  pingpong history --clear            # Clear (with confirmation)
```

### `collection` - Manage Collections

Organize and reuse requests in named collections:

```bash
# List all collections
pingpong collection

# Create a new collection
pingpong collection:create <name> [--base-url <url>]

# Add request to collection
pingpong collection:add <collection> <request-name> \
  --method <METHOD> \
  --url <url> \
  [-H <headers...>] \
  [-d <body>] \
  [-e <extracts...>] \
  [-a <assertions...>]

# Run requests from collection (with variable chaining)
pingpong collection:run <collection> [request-name] [-e <environment>]

# Run from JSON file
pingpong collection:run <file.json> --file [-e <environment>]

# Export/Import collections
pingpong collection:export <name> <file>
pingpong collection:import <file>

# Delete collection
pingpong collection:delete <name>

Examples:
  # Create a collection for your API
  pingpong collection:create my-api --base-url https://api.example.com
  
  # Add requests with chaining
  pingpong collection:add my-api login --method POST --url /auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"user@example.com","password":"pass"}' \
    -e "token=$.token" \
    -a "status == 200"
  
  pingpong collection:add my-api get-profile --method GET --url /users/me \
    -H "Authorization: Bearer {{token}}" \
    -e "userId=$.id" \
    -a "status == 200"
  
  pingpong collection:add my-api update-profile --method PATCH --url /users/{{userId}} \
    -H "Authorization: Bearer {{token}}" \
    -H "Content-Type: application/json" \
    -d '{"bio":"Updated via PingPong"}' \
    -a "status == 200"
  
  # Run collection - variables chain automatically between requests
  pingpong collection:run my-api -e dev
  
  # Run specific request
  pingpong collection:run my-api get-users
  
  # Run from exported JSON file
  pingpong collection:export my-api collection.json
  pingpong collection:run collection.json --file -e prod
  
  # Load test from JSON file
  pingpong collection:run collection.json --file --load -n 50 -c 10
```

### `env` - Manage Environments

Create environments with variables for different stages:

```bash
# List environments
pingpong env

# Create environment
pingpong env:create <name>

# Set variable
pingpong env:set <name> <key> <value>

# Get variables
pingpong env:get <name> [key]

# Activate environment
pingpong env:use <name>

# Delete environment
pingpong env:delete <name>

Examples:
  # Create environments
  pingpong env:create dev
  pingpong env:create prod
  
  # Set variables
  pingpong env:set dev BASE_URL http://localhost:3000
  pingpong env:set dev API_KEY dev_key_123
  pingpong env:set prod BASE_URL https://api.example.com
  pingpong env:set prod API_KEY prod_key_456
  
  # Use in requests (variables: {{BASE_URL}}, ${BASE_URL}, $BASE_URL)
  pingpong env:use dev
  pingpong send GET "{{BASE_URL}}/api/users" -H "X-API-Key: {{API_KEY}}"
```

### `config` - Configuration

```bash
pingpong config [options]

Options:
  -s, --set <key=value>   Set configuration value
  -g, --get <key>         Get configuration value

Config keys:
  defaultTimeout       Request timeout (default: 30000ms)
  maxHistoryItems      Max history entries (default: 100)
  autoSaveHistory      Auto-save requests (default: true)
  theme               Color theme (default: 'dark')

Examples:
  pingpong config                           # View all settings
  pingpong config --set defaultTimeout=5000 # Set timeout
  pingpong config --get maxHistoryItems     # Get specific value
```

## 🎨 Output Features

### Color-coded Status
- 🟢 2xx Success (green)
- 🟡 3xx/4xx Warnings (yellow)  
- 🔴 5xx Errors (red)

### Pretty JSON Formatting
- Syntax-highlighted JSON responses
- Automatic JSON parsing and formatting
- Falls back to raw text for non-JSON

### Response Metrics
- ⏱️ Response time in human-readable format
- 📦 Response size in KB/MB
- 📊 Formatted headers table

### History Table
- Clean tabular view of past requests
- Method, URL, status, and timing
- Shows last 20 requests

## 🔗 Request Chaining

Extract values from responses and use them in subsequent requests:

### Basic Extraction

```bash
# Extract a single value
pingpong send POST https://api.example.com/auth/login \
  -d '{"email":"user@example.com","password":"pass"}' \
  --extract "token=$.token"

# Extract multiple values
pingpong send GET https://api.example.com/users/me \
  -H "Authorization: Bearer {{token}}" \
  --extract "userId=$.id" \
  --extract "userName=$.name"
```

### JSONPath Syntax

- `$.property` - Extract property from root
- `$.nested.value` - Extract nested property
- `$.array[0]` - Extract array element
- `$.items[*]` - Extract all array items
- `$.data.users[0].id` - Complex nested path

### Chaining in Collections

Variables extracted in one request are automatically available in the next:

```bash
# 1. Login and extract token
pingpong collection:add auth-flow login \
  -m POST -u /auth/login \
  -d '{"email":"user@example.com","password":"pass"}' \
  -e "token=$.token" \
  -a "status == 200"

# 2. Get profile using token, extract user ID
pingpong collection:add auth-flow get-profile \
  -m GET -u /users/me \
  -H "Authorization: Bearer {{token}}" \
  -e "userId=$.id" \
  -a "status == 200"

# 3. Update profile using both token and user ID
pingpong collection:add auth-flow update-profile \
  -m PATCH -u "/users/{{userId}}" \
  -H "Authorization: Bearer {{token}}" \
  -d '{"bio":"Updated via PingPong"}' \
  -a "status == 200"

# Run all requests in sequence (token → userId flow automatically)
pingpong collection:run auth-flow -e dev
```

### Cookie Management

Cookies are automatically captured and sent:

```bash
# List all cookies
pingpong cookies

# Clear cookies for a domain
pingpong cookies:clear example.com

# Clear all cookies
pingpong cookies:clear

# Export/import cookies
pingpong cookies:export cookies.json
pingpong cookies:import cookies.json

# Disable cookie handling for a request
pingpong send GET https://api.example.com --no-cookies
```

## ⚡ Load Testing

Run performance tests with concurrent requests and detailed metrics:

### Basic Load Test

```bash
# Simple load test
pingpong load https://api.example.com/users \
  -n 100 \          # Total requests
  -c 10 \           # Concurrency
  -m GET

# With duration and rate limiting
pingpong load https://api.example.com/health \
  --duration 60 \   # Run for 60 seconds
  --rate 20 \       # 20 requests per second
  -c 20             # Max 20 concurrent users
```

### Load Test Options

```bash
pingpong load <url> [options]

Options:
  -m, --method <method>         HTTP method (default: GET)
  -H, --header <headers...>     Headers
  -d, --data <body>             Request body
  -n, --requests <number>       Total requests (default: 100)
  -c, --concurrency <number>    Concurrent requests (default: 10)
  -t, --duration <seconds>      Test duration in seconds
  -r, --ramp-up <seconds>       Ramp-up time (default: 0)
  --rate <rps>                  Requests per second
  --timeout <ms>                Request timeout (default: 30000)
  -o, --output <file>           Export results to JSON
  -q, --quiet                   Minimal output
```

### Collection Load Testing

Test entire workflows under load:

```bash
# Run collection as load test
pingpong collection:run my-api --load \
  -n 50 \           # 50 iterations
  -c 5              # 5 concurrent users

# With duration
pingpong collection:run auth-flow --load \
  --duration 120 \  # Run for 2 minutes
  -c 10 \           # 10 concurrent users
  -e prod           # Use prod environment

# Load test from JSON file
pingpong collection:run collection.json --file --load \
  -n 100 \          # 100 iterations
  -c 20             # 20 concurrent users
```

### Metrics Provided

**Real-time Display:**
- Current requests completed
- Requests per second (RPS)
- Average latency
- Success rate
- Active virtual users

**Summary Report:**
- Total/Completed/Failed requests
- Latency statistics (min/mean/median/p95/p99/max)
- Throughput (req/s and bytes/s)
- Status code distribution
- Error breakdown
- Virtual users (min/max/peak)

### Load Test Indicators

- ✓ **Green**: Excellent performance (>99% success, <500ms p95)
- ⚠ **Yellow**: Acceptable performance (>95% success, <1000ms p95)
- ✗ **Red**: Poor performance (<95% success or >1000ms p95)

### Example Output

```
🏓 Starting Load Test

Target: https://api.example.com/users
Method: GET
Phases: 1
Requests: 100
Concurrency: 10

[10.20s] 100/100 reqs • 9.80 req/s • 245ms avg • 100.0% success • 0 VUs

══════════════════════════════════════════════════════════════════════
  LOAD TEST RESULTS (10.20s)
══════════════════════════════════════════════════════════════════════

┌────────────────┬─────────────────┐
│ Metric         │ Value           │
├────────────────┼─────────────────┤
│ Total Requests │ 100             │
│ Completed      │ 100 (100.00%)   │
│ Failed         │ 0               │
│ Requests/sec   │ 9.80            │
│ Throughput     │ 98.5 KB         │
│ Virtual Users  │ 1 - 10 (peak:10)│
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

### Best Practices

1. **Start Small**: Begin with low concurrency and gradually increase
2. **Monitor Resources**: Watch server CPU, memory, and database connections
3. **Use Realistic Data**: Test with production-like payloads
4. **Test in Stages**: Ramp up load to find breaking points
5. **Check Logs**: Review server logs for errors during tests
6. **Baseline First**: Run tests on known-good builds for comparison

### Export Results

```bash
# Export to JSON for analysis
pingpong load https://api.example.com/users \
  -n 1000 -c 50 \
  -o results.json

# Results include:
# - Complete metrics (latency, throughput, status codes)
# - Error details with timestamps
# - Configuration used
# - Virtual user statistics
```

## ✅ Assertions

Validate API responses in CI/CD pipelines:

### Assertion Syntax

**Status codes:**
```bash
--assert "status == 200"
--assert "status >= 200"
--assert "status < 300"
```

**Response time:**
```bash
--assert "time < 1000"      # milliseconds
--assert "time <= 500"
```

**Headers:**
```bash
--assert "header.content-type == 'application/json'"
--assert "header.server contains 'nginx'"
--assert "header.content-type startsWith 'application'"
```

**JSON body:**
```bash
--assert "body.status == 'success'"
--assert "body.data.length > 0"
--assert "body.user.name == 'John'"
--assert "body.items[0].id exists"
```

### CI/CD Example

```bash
#!/bin/bash
# health-check.sh

# Exit with code 1 if any assertion fails
pingpong send GET https://api.example.com/health \
  --assert "status == 200" \
  --assert "time < 2000" \
  --assert "body.status == 'healthy'" \
  --no-save

if [ $? -eq 0 ]; then
  echo "✓ Health check passed"
else
  echo "✗ Health check failed"
  exit 1
fi
```

## 💡 Tips & Tricks

### Load body from file
```bash
pingpong send POST https://api.example.com/data -d @body.json
```

### Upload files
```bash
# Single file
pingpong send POST https://api.example.com/upload -f "document=@file.pdf"

# Multiple files
pingpong send POST https://api.example.com/upload \
  -f "avatar=@profile.jpg" \
  -f "document=@resume.pdf"
```

### Environment variables
```bash
# Use variables in URLs, headers, and body
pingpong send POST "{{BASE_URL}}/users" \
  -H "Authorization: Bearer {{TOKEN}}" \
  -d '{"name": "{{USER_NAME}}"}'
```

### Multiple headers
```bash
pingpong send GET https://api.example.com \
  -H "Accept: application/json" \
  -H "User-Agent: MyApp/1.0" \
  -H "X-Custom-Header: value"
```

### Custom timeout for slow APIs
```bash
pingpong send GET https://slow-api.example.com --timeout 60000
```

### Don't save sensitive requests
```bash
pingpong send POST https://api.example.com/auth --no-save -d '{"password":"..."}'
```

### Use proxy for debugging
```bash
# Route through Charles Proxy or similar
pingpong send GET https://api.example.com -x http://localhost:8888
```

## 🔄 Workflows

### Team Collaboration

```bash
# Developer creates collection
pingpong collection:create team-api --base-url https://api.example.com
pingpong collection:add team-api login --method POST --url /auth/login \
  -H "Content-Type: application/json" -d '{"email":"{{EMAIL}}","password":"{{PASSWORD}}"}'
pingpong collection:add team-api get-profile --method GET --url /user/profile

# Export and share with team
pingpong collection:export team-api team-api.json
# Commit to git or share via Slack

# Team member imports
pingpong collection:import team-api.json

# Each team member uses their own env
pingpong env:create my-env
pingpong env:set my-env EMAIL me@example.com
pingpong env:set my-env PASSWORD my-secret
pingpong env:use my-env

# Run collection with personal credentials
pingpong collection:run team-api -e my-env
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
        run: npm install -g @0xdps/pingpong-cli
      
      - name: Run API tests
        run: |
          # Health check
          pingpong send GET ${{ secrets.API_URL }}/health \
            --assert "status == 200" \
            --assert "time < 2000" \
            --no-save
          
          # Authentication test
          pingpong send POST ${{ secrets.API_URL }}/auth/login \
            -H "Content-Type: application/json" \
            -d '{"email":"test@example.com","password":"test"}' \
            --assert "status == 200" \
            --assert "body.token exists" \
            --no-save
```

### Multi-Environment Setup

```bash
# Production environment
pingpong env:create prod
pingpong env:set prod BASE_URL https://api.example.com
pingpong env:set prod API_KEY prod_abc123
pingpong env:set prod TIMEOUT 5000

# Staging environment  
pingpong env:create staging
pingpong env:set staging BASE_URL https://staging-api.example.com
pingpong env:set staging API_KEY staging_xyz789
pingpong env:set staging TIMEOUT 10000

# Development environment
pingpong env:create dev
pingpong env:set dev BASE_URL http://localhost:3000
pingpong env:set dev API_KEY dev_test123
pingpong env:set dev TIMEOUT 30000

# Switch between environments
pingpong env:use prod
pingpong send GET "{{BASE_URL}}/api/users"

pingpong env:use dev
pingpong send GET "{{BASE_URL}}/api/users"
```

## 📝 Examples

### REST API Testing
```bash
# GET users
pingpong send GET https://jsonplaceholder.typicode.com/users

# Create user
pingpong send POST https://jsonplaceholder.typicode.com/users \
  -H "Content-Type: application/json" \
  -d '{"name":"John","email":"john@example.com"}'

# Update user
pingpong send PUT https://jsonplaceholder.typicode.com/users/1 \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane"}'

# Delete user
pingpong send DELETE https://jsonplaceholder.typicode.com/users/1
```

### GraphQL
```bash
pingpong send POST https://api.spacex.land/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"{ launchesPast(limit: 10) { mission_name } }"}'
```

### With Authentication
```bash
# Bearer token
pingpong send GET https://api.example.com/protected \
  -H "Authorization: Bearer eyJhbGc..."

# API key
pingpong send GET https://api.example.com/data \
  -H "X-API-Key: your-api-key"
```

## 🆚 Why 0xPingPong CLI?

| Feature | 0xPingPong | curl | httpie | Postman CLI |
|---------|-----------|------|--------|-------------|
| Speed | ⚡⚡⚡ | ⚡⚡ | ⚡⚡ | ⚡⚡ |
| Beautiful output | ✅ | ❌ | ✅ | ✅ |
| Interactive mode | ✅ | ❌ | ❌ | ❌ |
| Collections | ✅ | ❌ | ❌ | ✅ |
| Environments | ✅ | ❌ | ❌ | ✅ |
| Assertions | ✅ | ❌ | ❌ | ✅ |
| File uploads | ✅ | ✅ | ✅ | ✅ |
| History | ✅ | ❌ | ❌ | ✅ |
| Lightweight | ✅ | ✅ | ✅ | ❌ |
| Free & Open Source | ✅ | ✅ | ✅ | ⚠️ Limited |
| Easy syntax | ✅ | ❌ | ✅ | ✅ |

## 🐛 Troubleshooting

### Command not found
```bash
npm install -g @0xdps/pingpong-cli
# Or use npx
npx @0xdps/pingpong-cli send GET https://api.example.com
```

### Timeout errors
Increase timeout for slow APIs:
```bash
pingpong send GET https://slow-api.com --timeout 60000
```

### SSL errors
For development/testing with self-signed certs, use the `--no-verify` option (not implemented yet).

## 🔧 Advanced Usage

### Configuration file location
```
~/.config/0xpingpong/config.json
~/.config/0xpingpong-history/config.json
```

### Programmatic usage
```javascript
const { HttpClient } = require('@0xdps/pingpong-cli/dist/httpClient');

const client = new HttpClient();
const response = await client.send({
  method: 'GET',
  url: 'https://api.example.com'
});
```

## 🔧 Development

```bash
# Clone the repo
git clone https://github.com/0xdps/pingpong-extension.git
cd pingpong-extension/packages/cli

# Install dependencies
npm install

# Build
npm run build

# Test
npm test
```

## 📄 License

MIT License - see [LICENSE](LICENSE) file

## 🙏 Credits

Built with:
- [undici](https://github.com/nodejs/undici) - Fast HTTP client
- [commander](https://github.com/tj/commander.js) - CLI framework
- [chalk](https://github.com/chalk/chalk) - Terminal colors
- [inquirer](https://github.com/SBoudrias/Inquirer.js) - Interactive prompts
- [ora](https://github.com/sindresorhus/ora) - Elegant spinners
- [cli-table3](https://github.com/cli-table/cli-table3) - Pretty tables

---

Made with ❤️ by [0xdps](https://0xdps.xyz)
