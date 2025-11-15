# PingPong CLI - Implemented Features

## Overview

This document summarizes all the features implemented in the PingPong CLI tool, including the core utilities, CLI commands, and advanced functionality.

## Core Package (@0xdps/pingpong-core)

The core package provides shared utilities used across the CLI and potentially other clients.

### 1. VariableResolver

**Purpose:** Environment variable substitution in strings and objects

**Features:**
- Supports multiple variable syntaxes: `{{VAR}}`, `${VAR}`, `$VAR`
- Recursive object resolution
- Variable management (set, get, delete, clear)
- Static method to extract variable names from text

**Location:** `packages/core/src/utils/variableResolver.ts`

### 2. CookieJar

**Purpose:** Cookie management with domain/path/expiration rules

**Features:**
- Store and retrieve cookies
- Domain matching logic
- Path matching logic
- Expiration handling
- Parse `Set-Cookie` headers
- Generate `Cookie` headers
- JSON serialization/deserialization for persistence

**Location:** `packages/core/src/utils/cookieJar.ts`

### 3. JSONPath

**Purpose:** Extract and set values in JSON using path syntax

**Features:**
- Extract values using `$.path` syntax
- Set values at specific paths
- Support for nested properties: `$.data.user.name`
- Support for array indexing: `$.items[0]`
- Support for wildcards: `$.items[*]`

**Location:** `packages/core/src/utils/jsonPath.ts`

### 4. AssertionEngine

**Purpose:** Validate HTTP responses with assertion syntax

**Features:**
- Status code assertions: `status == 200`, `status >= 200`
- Response time assertions: `time < 1000`, `time <= 500`
- Header assertions: `header.content-type == 'application/json'`
- JSON body assertions: `body.status == 'success'`, `body.items[0].id exists`
- Multiple operators: `==`, `!=`, `>`, `<`, `>=`, `<=`, `contains`, `exists`, `startsWith`, `endsWith`

**Location:** `packages/core/src/utils/assertions.ts`

## CLI Package (@0xdps/pingpong-cli)

### Core Commands

#### 1. send - Send HTTP Requests

**Features:**
- All HTTP methods (GET, POST, PUT, PATCH, DELETE, etc.)
- Custom headers with `-H` flag
- Request body with `-d` flag (inline or from file with `@`)
- File uploads with `-f` flag (multipart/form-data)
- Timeout configuration with `-t` flag
- Proxy support with `-x` flag
- Assertions with `-a` flag
- Variable extraction with `-e` flag
- Cookie management (automatic, disable with `--no-cookies`)
- Variable resolution in URLs, headers, and body
- Redirect control with `--no-redirect`
- History saving (disable with `--no-save`)

**Examples:**
```bash
# Simple GET
pingpong send GET https://api.example.com/users

# POST with extraction
pingpong send POST https://api.example.com/auth/login \
  -d '{"email":"user@example.com","password":"pass"}' \
  -e "token=$.token" \
  -a "status == 200"

# File upload
pingpong send POST https://api.example.com/upload \
  -f "avatar=@profile.jpg"

# With proxy
pingpong send GET https://api.example.com -x http://localhost:8080
```

#### 2. request (alias: i) - Interactive Mode

**Features:**
- Guided prompts for building requests
- Method selection from list
- Header editor
- Body input for POST/PUT/PATCH
- Automatic validation and sending

#### 3. history (alias: h) - Request History

**Features:**
- View recent requests (last 20)
- Clear all history with confirmation
- Export to JSON file
- Import from JSON file
- Auto-saves requests by default

**Examples:**
```bash
pingpong history
pingpong history --clear
pingpong history -e backup.json
pingpong history -i backup.json
```

### Collections

**Purpose:** Organize and reuse requests in named collections

**Commands:**
- `collection` - List all collections
- `collection:create <name> [--base-url <url>]` - Create collection
- `collection:add <collection> <name> -m <method> -u <url> [-H] [-d] [-e] [-a]` - Add request
- `collection:run <collection> [request] [-e <env>]` - Run requests (with chaining)
- `collection:export <name> <file>` - Export to JSON
- `collection:import <file>` - Import from JSON
- `collection:delete <name>` - Delete collection

**Features:**
- Base URL support for all requests in collection
- Variable extraction and chaining between requests
- Assertions for each request
- Environment variable support
- Sequential execution with automatic variable passing

**Example Workflow:**
```bash
# Create collection
pingpong collection:create auth-flow --base-url https://api.example.com

# Add login request that extracts token
pingpong collection:add auth-flow login \
  -m POST -u /auth/login \
  -d '{"email":"user@example.com","password":"pass"}' \
  -e "token=$.token" \
  -a "status == 200"

# Add profile request that uses token and extracts user ID
pingpong collection:add auth-flow get-profile \
  -m GET -u /users/me \
  -H "Authorization: Bearer {{token}}" \
  -e "userId=$.id" \
  -a "status == 200"

# Add update request using both token and userId
pingpong collection:add auth-flow update-profile \
  -m PATCH -u "/users/{{userId}}" \
  -H "Authorization: Bearer {{token}}" \
  -d '{"bio":"Updated"}' \
  -a "status == 200"

# Run entire flow - variables chain automatically
pingpong collection:run auth-flow -e dev
```

### Environments

**Purpose:** Manage variables for different stages (dev/staging/prod)

**Commands:**
- `env` - List all environments
- `env:create <name>` - Create environment
- `env:set <name> <key> <value>` - Set variable
- `env:get <name> [key]` - Get variables
- `env:use <name>` - Activate environment
- `env:delete <name>` - Delete environment

**Features:**
- Multiple variable syntaxes supported: `{{VAR}}`, `${VAR}`, `$VAR`
- Active environment persists across sessions
- Variables used in URLs, headers, and body
- Export/import support (via collection export/import)

**Example:**
```bash
# Create environments
pingpong env:create dev
pingpong env:create prod

# Set variables
pingpong env:set dev BASE_URL http://localhost:3000
pingpong env:set dev API_KEY dev_key_123
pingpong env:set prod BASE_URL https://api.example.com
pingpong env:set prod API_KEY prod_key_456

# Use in requests
pingpong env:use dev
pingpong send GET "{{BASE_URL}}/api/users" -H "X-API-Key: {{API_KEY}}"
```

### Cookie Management

**Purpose:** Automatic cookie handling with persistent storage

**Commands:**
- `cookies` - List all cookies
- `cookies:clear [domain]` - Clear cookies (all or for specific domain)
- `cookies:export <file>` - Export cookies to JSON
- `cookies:import <file>` - Import cookies from JSON

**Features:**
- Automatic cookie capture from `Set-Cookie` headers
- Automatic cookie sending with matching domain/path
- Persistent storage between CLI sessions
- Domain-specific clearing
- Disable for specific requests with `--no-cookies` flag

**Storage Location:** `~/.config/0xpingpong-cookies/`

### Request Chaining

**Purpose:** Extract values from responses and use in subsequent requests

**Features:**
- Extract variables using JSONPath: `-e "varName=$.path"`
- Multiple extractions per request
- Variables automatically available in next requests
- Works in both standalone requests and collections
- Collection run chains variables automatically

**JSONPath Syntax:**
- `$.property` - Extract property from root
- `$.nested.value` - Extract nested property
- `$.array[0]` - Extract array element
- `$.items[*]` - Extract all array items
- `$.data.users[0].id` - Complex nested path

**Example:**
```bash
# Extract in one request
pingpong send POST https://api.example.com/auth/login \
  -d '{"email":"user@example.com","password":"pass"}' \
  -e "token=$.token" \
  -e "userId=$.user.id"

# In collections, variables chain automatically between requests
pingpong collection:run auth-flow
```

### Assertions

**Purpose:** Validate API responses for CI/CD pipelines

**Features:**
- Status code assertions
- Response time assertions
- Header assertions
- JSON body assertions
- Multiple operators support
- Exits with code 1 on failure

**Operators:**
- Equality: `==`, `!=`
- Comparison: `>`, `<`, `>=`, `<=`
- String: `contains`, `startsWith`, `endsWith`
- Existence: `exists`

**Examples:**
```bash
# Status and timing
pingpong send GET https://api.example.com \
  -a "status == 200" \
  -a "time < 1000"

# Headers
pingpong send GET https://api.example.com \
  -a "header.content-type == 'application/json'" \
  -a "header.server contains 'nginx'"

# JSON body
pingpong send GET https://api.example.com/users/1 \
  -a "body.id == 1" \
  -a "body.email exists" \
  -a "body.name contains 'John'"
```

### Configuration

**Command:** `config`

**Options:**
- `-s, --set <key=value>` - Set configuration
- `-g, --get <key>` - Get configuration

**Config Keys:**
- `defaultTimeout` - Request timeout (default: 30000ms)
- `maxHistoryItems` - Max history entries (default: 100)
- `autoSaveHistory` - Auto-save requests (default: true)
- `theme` - Color theme (default: 'dark')

## Storage Locations

All persistent data is stored in the user's config directory:

- Collections: `~/.config/0xpingpong-collections/`
- Environments: `~/.config/0xpingpong-environments/`
- History: `~/.config/0xpingpong-history/`
- Config: `~/.config/0xpingpong-config/`
- Cookies: `~/.config/0xpingpong-cookies/`

## Technical Stack

- **Language:** TypeScript 5.9.3
- **Runtime:** Node.js v20.19.5
- **HTTP Client:** undici v6.0.0 (with ProxyAgent)
- **CLI Framework:** commander v11.1.0
- **Storage:** Conf v10.2.0
- **UI Libraries:**
  - chalk v4.1.2 (colors)
  - ora v5.4.1 (spinners)
  - inquirer v8.2.6 (prompts)
  - cli-table3 (tables)
  - boxen v5.1.2 (boxes)

## Testing

All features have been tested and verified:

✅ Variable resolution in URLs, headers, and body
✅ Cookie capture and automatic sending
✅ Variable extraction from JSON responses
✅ Request chaining in collections
✅ Assertions with variable resolution
✅ Collection run with sequential variable passing
✅ Cookie storage persistence
✅ All storage locations working correctly

## Example: Complete Authentication Flow

```bash
# 1. Create collection
pingpong collection:create my-api --base-url https://api.example.com

# 2. Add login that extracts token
pingpong collection:add my-api login \
  -m POST -u /auth/login \
  -d '{"email":"user@example.com","password":"pass"}' \
  -e "token=$.token" \
  -a "status == 200"

# 3. Add profile fetch using token, extract user ID
pingpong collection:add my-api get-profile \
  -m GET -u /users/me \
  -H "Authorization: Bearer {{token}}" \
  -e "userId=$.id" \
  -e "userName=$.name" \
  -a "status == 200"

# 4. Add update using both token and userId
pingpong collection:add my-api update-profile \
  -m PATCH -u "/users/{{userId}}" \
  -H "Authorization: Bearer {{token}}" \
  -d '{"bio":"Updated via PingPong CLI"}' \
  -a "status == 200" \
  -a "body.bio == 'Updated via PingPong CLI'"

# 5. Run entire flow
pingpong collection:run my-api -e dev

# Output shows:
# - login request executes, extracts token
# - get-profile uses token, extracts userId and userName
# - update-profile uses both token and userId
# - All assertions pass
# - Variables displayed after each extraction
```

## Load Testing

**Purpose:** Performance testing with concurrent requests and detailed metrics

**Commands:**
- `load <url>` - Run load test on endpoint
- `collection:run <collection> --load` - Run collection as load test

**Features:**
- Request count or duration-based testing
- Concurrency control with max virtual users
- Rate limiting (requests per second)
- Ramp-up support for gradual load increase
- Real-time metrics display
- Comprehensive summary report
- JSON export for analysis

**Metrics:**
- Requests: total, completed, failed, errors
- Latency: min, mean, median, p95, p99, max
- Throughput: requests/sec, bytes/sec
- Status code distribution
- Virtual user statistics

**Load Test Options:**
```bash
# Simple endpoint test
pingpong load https://api.example.com/users \
  -n 100 -c 10 -m GET

# Duration-based test
pingpong load https://api.example.com/health \
  --duration 60 --rate 20 -c 20

# Collection load test
pingpong collection:run auth-flow --load \
  -n 50 -c 5 -e prod
```

**Performance Indicators:**
- ✓ Green: >99% success, <500ms p95
- ⚠ Yellow: >95% success, <1000ms p95
- ✗ Red: <95% success or >1000ms p95

**Example:**
```bash
# Test authentication endpoint under load
pingpong load https://api.example.com/auth/login \
  -m POST \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"pass"}' \
  -n 500 \
  -c 25 \
  --timeout 5000 \
  -o load-test-results.json

# Output includes:
# - Real-time: [10.2s] 500/500 reqs • 49.0 req/s • 123ms avg • 100.0% success
# - Summary: Complete latency breakdown, status codes, throughput
# - Indicators: Visual success/performance indicators
```

## Future Enhancements (Not Implemented)

- WebSocket support
- Mock server
- GraphQL support
- Response caching
- OAuth 2.0 flows
- OpenAPI/Swagger import
- Distributed load testing (multi-region)
- CI/CD reporter formats (JUnit, TAP, etc.)
- Custom plugins for protocols
