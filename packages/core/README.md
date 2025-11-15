# @0xdps/pingpong-core

Core utilities and types for the PingPong HTTP client ecosystem.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## Overview

`@0xdps/pingpong-core` provides the foundational types and utilities used across the PingPong ecosystem:
- **Browser Extension** - Visual API testing tool
- **CLI** - Terminal API client  
- **Client** (coming soon) - Node.js HTTP library

## Installation

```bash
npm install @0xdps/pingpong-core
```

## Features

### 🔤 Variable Resolver

Resolve environment variables in strings with multiple syntax styles:

```typescript
import { VariableResolver } from '@0xdps/pingpong-core';

const resolver = new VariableResolver({
  BASE_URL: 'https://api.example.com',
  API_KEY: 'secret123'
});

// Supports multiple syntaxes
resolver.resolve('{{BASE_URL}}/users');     // https://api.example.com/users
resolver.resolve('${BASE_URL}/users');      // https://api.example.com/users
resolver.resolve('$BASE_URL/users');        // https://api.example.com/users

// Resolve objects recursively
const config = resolver.resolveObject({
  url: '{{BASE_URL}}/api',
  headers: { 'X-API-Key': '{{API_KEY}}' }
});

// Extract variable names from string
const vars = VariableResolver.extractVariables('{{BASE_URL}}/api?key={{API_KEY}}');
// ['BASE_URL', 'API_KEY']
```

### 🍪 Cookie Jar

Manage cookies across HTTP requests:

```typescript
import { CookieJar } from '@0xdps/pingpong-core';

const jar = new CookieJar();

// Set cookies from response header
jar.setCookieFromHeader('session=abc123; Path=/; HttpOnly', 'https://api.example.com');

// Get cookies for a request
const cookies = jar.getCookies('https://api.example.com/users');

// Get Cookie header string
const header = jar.getCookieHeader('https://api.example.com/users');
// "session=abc123"

// Export/import for persistence
const data = jar.toJSON();
jar.fromJSON(data);
```

### 📍 JSONPath

Extract values from JSON using path syntax:

```typescript
import { JSONPath } from '@0xdps/pingpong-core';

const data = {
  user: {
    name: 'John',
    emails: ['john@example.com', 'john@work.com']
  },
  posts: [
    { id: 1, title: 'First Post' },
    { id: 2, title: 'Second Post' }
  ]
};

// Extract values
JSONPath.extract(data, '$.user.name');           // 'John'
JSONPath.extract(data, '$.user.emails[0]');      // 'john@example.com'
JSONPath.extract(data, '$.posts[0].title');      // 'First Post'
JSONPath.extract(data, '$.posts[*]');            // Array of all posts

// Set values
const updated = JSONPath.set(data, '$.user.name', 'Jane');
```

### ✅ Assertion Engine

Validate HTTP responses with a simple assertion syntax:

```typescript
import { AssertionEngine } from '@0xdps/pingpong-core';
import type { HttpResponse } from '@0xdps/pingpong-core';

const response: HttpResponse = {
  status: 200,
  statusText: 'OK',
  headers: { 'content-type': 'application/json' },
  body: '{"users": [{"id": 1, "name": "John"}]}',
  time: 245,
  size: 1024
};

// Run assertions
const results = AssertionEngine.runAssertions(response, [
  'status == 200',
  'time < 1000',
  'header.content-type == "application/json"',
  'body.users.length > 0'
]);

results.forEach(assertion => {
  console.log(`${assertion.passed ? '✓' : '✗'} ${assertion.condition}`);
  if (!assertion.passed) {
    console.log(`  ${assertion.message}`);
  }
});
```

#### Assertion Syntax

**Status Code:**
```
status == 200
status != 404
status >= 200
status < 300
```

**Headers:**
```
header.content-type == "application/json"
header.server contains "nginx"
header.content-type startsWith "application"
header.content-type endsWith "json"
```

**Response Body:**
```
body.data.length > 0
body.user.name == "John"
body.status == true
body.items[0].id != null
body.users exists
```

**Response Time:**
```
time < 1000
time <= 500
```

## Types

All TypeScript types are exported for use in your projects:

```typescript
import type {
  HttpMethod,
  HttpHeaders,
  HttpRequest,
  HttpResponse,
  Collection,
  Environment,
  SavedRequest,
  Cookie,
  CookieJar,
  OAuthConfig,
  OAuthToken,
  Assertion,
  RequestChain,
  ProxyConfig,
  CertificateConfig,
  RetryConfig,
  CacheConfig
} from '@0xdps/pingpong-core';
```

## Use Cases

### Environment-Specific Configuration

```typescript
const envs = {
  dev: new VariableResolver({
    BASE_URL: 'http://localhost:3000',
    API_KEY: 'dev_key_123'
  }),
  prod: new VariableResolver({
    BASE_URL: 'https://api.example.com',
    API_KEY: 'prod_key_456'
  })
};

const env = process.env.NODE_ENV === 'production' ? envs.prod : envs.dev;
const url = env.resolve('{{BASE_URL}}/api/users');
```

### Request/Response Testing

```typescript
// Test API responses
const assertions = AssertionEngine.runAssertions(response, [
  'status == 200',
  'body.data.length > 0',
  'time < 2000',
  'header.content-type contains "json"'
]);

const allPassed = assertions.every(a => a.passed);
if (!allPassed) {
  throw new Error('API test failed');
}
```

### Session Management

```typescript
const jar = new CookieJar();

// Login request sets cookies
jar.setCookieFromHeader(loginResponse.headers['set-cookie'], loginUrl);

// Subsequent requests include cookies
const cookieHeader = jar.getCookieHeader(apiUrl);
const response = await fetch(apiUrl, {
  headers: { 'Cookie': cookieHeader }
});
```

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Watch mode
npm run dev
```

## Related Packages

- **[@0xdps/pingpong-cli](../cli)** - CLI tool using these utilities
- **@0xdps/pingpong-client** - Node.js HTTP client (coming soon)

## License

MIT License - see [LICENSE](../../LICENSE) file

---

Made with ❤️ by [0xdps](https://0xdps.xyz)
