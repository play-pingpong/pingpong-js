# 🏓 0xPingPong Core

Reusable TypeScript utilities for building HTTP testing tools.

[![npm version](https://img.shields.io/npm/v/@0xdps/pingpong-core.svg)](https://www.npmjs.com/package/@0xdps/pingpong-core)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## 🎯 Overview

0xPingPong Core is a collection of zero-dependency TypeScript utilities for HTTP testing, API automation, and request/response manipulation. Used by the 0xPingPong CLI and Browser Extension.

## ✨ Features

- 🔄 **VariableResolver** - Environment variable substitution with template support
- 🍪 **CookieJar** - Cookie management with domain/path/expiration handling
- 🔍 **JSONPath** - Extract values from JSON responses
- ✅ **AssertionEngine** - Validate responses with intuitive syntax
- ⚡ **LoadTester** - Performance testing with concurrent request handling
- 📊 **Metrics Collection** - Latency, throughput, and performance tracking
- 🎯 **Zero Dependencies** - No external packages required
- 🔒 **Type-Safe** - Full TypeScript support with strict mode

## 📦 Installation

```bash
npm install @0xdps/pingpong-core
```

## 🚀 Quick Start

```typescript
import { 
  VariableResolver, 
  JSONPath, 
  AssertionEngine,
  CookieJar,
  LoadTester 
} from '@0xdps/pingpong-core';

// Variable substitution
const resolver = new VariableResolver({ API_KEY: 'secret123' });
const url = resolver.resolve('https://api.example.com?key={{API_KEY}}');
// → https://api.example.com?key=secret123

// JSON extraction
const data = { user: { id: 123, name: 'John' } };
const userId = JSONPath.extract(data, '$.user.id');
// → 123

// Response validation
const assertions = AssertionEngine.runAssertions(response, [
  'status == 200',
  'body.user.email exists',
  'time < 1000'
]);

// Cookie management
const jar = new CookieJar();
jar.setCookie('session=abc; Domain=example.com; Path=/');
const cookies = jar.getCookiesForRequest('https://example.com/api');
```

## 📚 API Documentation

### VariableResolver

Substitute variables in strings with support for multiple formats.

```typescript
import { VariableResolver } from '@0xdps/pingpong-core';

const vars = {
  BASE_URL: 'https://api.example.com',
  API_KEY: 'secret123',
  VERSION: 'v1'
};

const resolver = new VariableResolver(vars);

// Supports multiple formats
resolver.resolve('{{BASE_URL}}/{{VERSION}}/users');
// → https://api.example.com/v1/users

resolver.resolve('${BASE_URL}/users');
// → https://api.example.com/users

resolver.resolve('$BASE_URL/users?key=$API_KEY');
// → https://api.example.com/users?key=secret123

// Nested objects
resolver.resolve('{{user.name}}'); // Supports nested paths
```

**Methods:**
- `resolve(input: string): string` - Replace variables in string
- `resolveObject(obj: any): any` - Deep resolve variables in objects

### JSONPath

Extract values from JSON using JSONPath expressions.

```typescript
import { JSONPath } from '@0xdps/pingpong-core';

const data = {
  user: {
    id: 123,
    name: 'John Doe',
    emails: ['john@example.com', 'john.doe@example.com']
  },
  posts: [
    { id: 1, title: 'First Post' },
    { id: 2, title: 'Second Post' }
  ]
};

// Extract values
JSONPath.extract(data, '$.user.id');
// → 123

JSONPath.extract(data, '$.user.emails[0]');
// → 'john@example.com'

JSONPath.extract(data, '$.posts[0].title');
// → 'First Post'

JSONPath.extract(data, '$.user.emails[*]');
// → ['john@example.com', 'john.doe@example.com']
```

**Supported Syntax:**
- `$.property` - Root property
- `$.nested.value` - Nested property
- `$.array[0]` - Array element by index
- `$.array[*]` - All array elements
- `$.array[-1]` - Last array element

### CookieJar

Manage cookies with domain/path/expiration support.

```typescript
import { CookieJar } from '@0xdps/pingpong-core';

const jar = new CookieJar();

// Set cookies from Set-Cookie header
jar.setCookie('session=abc123; Domain=example.com; Path=/; HttpOnly');
jar.setCookie('token=xyz789; Domain=.example.com; Secure');

// Get cookies for a request
const cookies = jar.getCookiesForRequest('https://example.com/api');
// → 'session=abc123; token=xyz789'

// Get all cookies
const allCookies = jar.getAllCookies();

// Clear cookies
jar.clearCookies('example.com');
jar.clearAllCookies();

// Export/Import
const exported = jar.export();
jar.import(exported);
```

**Methods:**
- `setCookie(cookieString: string, url?: string): void`
- `getCookiesForRequest(url: string): string`
- `getAllCookies(): Cookie[]`
- `clearCookies(domain?: string): void`
- `clearAllCookies(): void`
- `export(): Cookie[]`
- `import(cookies: Cookie[]): void`

### AssertionEngine

Validate HTTP responses with intuitive assertion syntax.

```typescript
import { AssertionEngine } from '@0xdps/pingpong-core';

const response = {
  status: 200,
  headers: { 'content-type': 'application/json' },
  body: { user: { id: 123, email: 'john@example.com' } },
  time: 245 // milliseconds
};

// Run assertions
const results = AssertionEngine.runAssertions(response, [
  'status == 200',
  'time < 1000',
  'header.content-type == "application/json"',
  'body.user.id == 123',
  'body.user.email exists',
  'body.user.email contains "@example.com"',
  'body.user.name startsWith "John"'
]);

// Check if all passed
const allPassed = results.every(r => r.passed);

// Results structure
/*
[
  { assertion: 'status == 200', passed: true, message: '✓ Passed' },
  { assertion: 'time < 1000', passed: true, message: '✓ Passed' },
  ...
]
*/
```

**Supported Operators:**
- `==`, `!=` - Equality
- `>`, `>=`, `<`, `<=` - Comparison
- `exists` - Property exists
- `contains` - String/array contains
- `startsWith`, `endsWith` - String operations

**Supported Paths:**
- `status` - HTTP status code
- `time` - Response time in milliseconds
- `header.name` - Response header
- `body.path.to.value` - JSON body value

### LoadTester

Performance testing with concurrent request handling.

```typescript
import { LoadTester } from '@0xdps/pingpong-core';

const tester = new LoadTester();

// Simple load test
const results = await tester.run({
  url: 'https://api.example.com/users',
  method: 'GET',
  totalRequests: 100,
  concurrency: 10
});

// Advanced configuration
const results = await tester.run({
  url: 'https://api.example.com/users',
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: 'Test User' }),
  phases: [
    { duration: 30, arrivalRate: 10 }, // 10 req/s for 30s
    { duration: 60, arrivalRate: 20, rampTo: 50 } // Ramp 20→50 req/s
  ],
  timeout: 5000
});

// Results structure
/*
{
  totalRequests: 100,
  completedRequests: 98,
  failedRequests: 2,
  requestsPerSecond: 9.8,
  latency: {
    min: 89,
    mean: 245,
    median: 234,
    p95: 389,
    p99: 456,
    max: 567
  },
  statusCodes: {
    200: 98,
    500: 2
  },
  errors: [
    { message: 'ETIMEDOUT', count: 2 }
  ],
  virtualUsers: {
    min: 1,
    max: 10,
    peak: 10
  },
  throughput: {
    bytesReceived: 102400,
    bytesSent: 20480
  }
}
*/
```

**Configuration:**
- `url: string` - Target URL
- `method: string` - HTTP method
- `headers?: object` - Request headers
- `body?: string` - Request body
- `totalRequests?: number` - Total requests (default: 100)
- `concurrency?: number` - Concurrent requests (default: 10)
- `phases?: LoadTestPhase[]` - Load test phases
- `timeout?: number` - Request timeout (default: 30000ms)

**Metrics:**
- Latency percentiles (min, mean, median, p95, p99, max)
- Throughput (requests/sec, bytes/sec)
- Status code distribution
- Error breakdown
- Virtual user statistics

## 🎯 Use Cases

### API Testing Framework

```typescript
import { AssertionEngine, CookieJar } from '@0xdps/pingpong-core';

async function testAPI() {
  const jar = new CookieJar();
  
  // Login
  const loginResponse = await fetch('https://api.example.com/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'user@example.com', password: 'pass' })
  });
  
  jar.setCookie(loginResponse.headers.get('set-cookie')!);
  
  // Validate
  const assertions = AssertionEngine.runAssertions(loginResponse, [
    'status == 200',
    'body.token exists'
  ]);
  
  return assertions.every(a => a.passed);
}
```

### Environment Configuration

```typescript
import { VariableResolver } from '@0xdps/pingpong-core';

const envs = {
  dev: { BASE_URL: 'http://localhost:3000', API_KEY: 'dev_key' },
  prod: { BASE_URL: 'https://api.example.com', API_KEY: 'prod_key' }
};

const resolver = new VariableResolver(envs.dev);

const config = {
  apiUrl: resolver.resolve('{{BASE_URL}}/api/v1'),
  headers: { 'X-API-Key': resolver.resolve('{{API_KEY}}') }
};
```

### Response Processing

```typescript
import { JSONPath } from '@0xdps/pingpong-core';

async function processResponse(response: Response) {
  const data = await response.json();
  
  // Extract specific values
  const userId = JSONPath.extract(data, '$.user.id');
  const emails = JSONPath.extract(data, '$.user.emails[*]');
  const firstPost = JSONPath.extract(data, '$.posts[0].title');
  
  return { userId, emails, firstPost };
}
```

### Performance Testing

```typescript
import { LoadTester } from '@0xdps/pingpong-core';

async function benchmarkAPI() {
  const tester = new LoadTester();
  
  const results = await tester.run({
    url: 'https://api.example.com/health',
    method: 'GET',
    phases: [
      { duration: 10, arrivalRate: 1 },
      { duration: 20, arrivalRate: 10 },
      { duration: 30, arrivalRate: 50 }
    ]
  });
  
  console.log('P95 Latency:', results.latency.p95 + 'ms');
  console.log('Success Rate:', 
    (results.completedRequests / results.totalRequests * 100) + '%');
  
  return results;
}
```

## 🔧 TypeScript Types

Full TypeScript definitions included:

```typescript
import type {
  Cookie,
  LoadTestConfig,
  LoadTestPhase,
  LoadTestResult,
  LoadTestMetrics,
  AssertionResult,
  HttpResponse
} from '@0xdps/pingpong-core';
```

## 🌐 Browser Support

Works in both Node.js and browser environments:

```typescript
// Node.js
import { JSONPath } from '@0xdps/pingpong-core';

// Browser (with bundler)
import { JSONPath } from '@0xdps/pingpong-core';

// Browser (ESM)
<script type="module">
  import { JSONPath } from './node_modules/@0xdps/pingpong-core/dist/index.js';
</script>
```

## 📖 Related Projects

- **[0xPingPong CLI](https://www.npmjs.com/package/@0xdps/pingpong-cli)** - Command-line API testing tool
- **[0xPingPong Extension](https://github.com/0xdps/pingpong-extension)** - Browser extension for API testing
- **[Full Documentation](https://github.com/0xdps/pingpong-extension)** - Complete project docs

## 🐛 Issues & Support

- **Bug reports**: [GitHub Issues](https://github.com/0xdps/pingpong-extension/issues)
- **Questions**: [GitHub Discussions](https://github.com/0xdps/pingpong-extension/discussions)
- **Email**: dev@0xdps.xyz

## 📄 License

MIT License - see [LICENSE](https://github.com/0xdps/pingpong-extension/blob/trunk/LICENSE)

## 🤝 Contributing

Contributions welcome! See [CONTRIBUTING.md](https://github.com/0xdps/pingpong-extension/blob/trunk/CONTRIBUTING.md)

---

**Made with ❤️ by [0xdps](https://0xdps.xyz)**

🏓 **0xPingPong Core - Reusable HTTP testing utilities** 🚀
