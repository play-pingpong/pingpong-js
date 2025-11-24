# 🏓 PingPong Agent

Universal HTTP client for Node.js and browsers with automatic environment detection.

## Features

- 🌐 **Universal**: Works in both Node.js and browser environments
- ⚡ **Fast**: Uses `undici` in Node.js, native `fetch` in browsers
- 🔄 **Automatic**: Environment detection with zero configuration
- 📦 **Small**: Minimal dependencies, tree-shakeable
- 🎯 **Type-safe**: Full TypeScript support
- 🛠️ **Convenience**: `.get()`, `.post()`, `.put()`, `.delete()`, `.patch()`, `.head()`, `.options()`

## Installation

```bash
npm install @pingpong/fetch
```

## Quick Start

```typescript
import { HttpClient } from '@pingpong/fetch';

const client = new HttpClient({ timeout: 5000 });

// Simple GET request
const response = await client.get('https://api.example.com/users');
console.log(response.status, response.body);

// POST with JSON
const createResponse = await client.post('https://api.example.com/users', {
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: 'John Doe' })
});
```

## API

### HttpClient

```typescript
const client = new HttpClient(options?: HttpClientOptions);
```

**Options:**
- `timeout?: number` - Request timeout in milliseconds
- `headers?: HttpHeaders` - Default headers for all requests
- `proxy?: string` - HTTP proxy URL (Node.js only)
- `followRedirects?: boolean` - Follow redirects (default: true)
- `maxRedirects?: number` - Maximum redirects (default: 10)

### Methods

```typescript
// Send custom request
client.send(request: HttpRequest, options?: RequestOptions): Promise<HttpResponse>

// Convenience methods
client.get(url: string, options?: RequestOptions): Promise<HttpResponse>
client.post(url: string, options?: RequestOptions): Promise<HttpResponse>
client.put(url: string, options?: RequestOptions): Promise<HttpResponse>
client.delete(url: string, options?: RequestOptions): Promise<HttpResponse>
client.patch(url: string, options?: RequestOptions): Promise<HttpResponse>
client.head(url: string, options?: RequestOptions): Promise<HttpResponse>
client.options(url: string, options?: RequestOptions): Promise<HttpResponse>
```

## Examples

### Node.js with Proxy

```typescript
import { HttpClient } from '@pingpong/fetch';

const client = new HttpClient({
  timeout: 10000,
  proxy: 'http://proxy.example.com:8080'
});

const response = await client.get('https://api.example.com/data');
```

### Browser Usage

```typescript
import { HttpClient } from '@pingpong/fetch';

// Automatically uses fetch() in browser
const client = new HttpClient({ timeout: 5000 });

const response = await client.post('https://api.example.com/submit', {
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ key: 'value' })
});

console.log('Status:', response.status);
console.log('Body:', response.body);
console.log('Time:', response.time, 'ms');
console.log('Size:', response.size, 'bytes');
```

### With TypeScript

```typescript
import { HttpClient, HttpResponse } from 'pingpong-agent';

interface User {
  id: number;
  name: string;
  email: string;
}

const client = new HttpClient();
const response: HttpResponse = await client.get('https://api.example.com/users/1');
const user: User = JSON.parse(response.body);
```

## Environment Detection

The library automatically detects the runtime environment:

- **Node.js**: Uses `undici` for high performance
- **Browser**: Uses native `fetch()` API

### Automatic Detection (Default)

```typescript
import { HttpClient } from '@pingpong/fetch';
// Automatically uses the right implementation
```

### Explicit Entry Points

For bundlers like webpack, you can use specific entry points:

**Browser-only** (recommended for browser bundles):
```typescript
import { HttpClient } from '@pingpong/fetch/browser';
// Only includes browser code, no Node.js dependencies
```

**Node.js-only**:
```typescript
import { HttpClient } from '@pingpong/fetch/node';
// Only includes Node.js code with undici
```

### Bundler Configuration

For browser builds, the library automatically uses the browser entry point via the `browser` field in package.json. Most modern bundlers (Vite, Webpack, Rollup) will automatically pick this up.

**Vite** (automatic, no config needed):
```typescript
import { HttpClient } from '@pingpong/fetch';
// Automatically uses browser entry point
```

**Webpack** (optional explicit alias):
```javascript
resolve: {
  alias: {
    '@pingpong/fetch': '@pingpong/fetch/browser'
  }
}
```

**Explicit imports** (if needed):
```typescript
import { HttpClient } from '@pingpong/fetch/browser'; // Browser only
import { HttpClient } from '@pingpong/fetch/node';    // Node.js only
```

## Features by Environment

| Feature | Node.js | Browser |
|---------|---------|---------|
| HTTP Methods | ✅ | ✅ |
| Custom Headers | ✅ | ✅ |
| Request Body | ✅ | ✅ |
| Timeout | ✅ | ✅ |
| Redirects | ✅ | ✅ |
| Proxy Support | ✅ | ⚠️ (logs warning) |
| Binary Data | ✅ | ✅ |
| AbortSignal | ✅ | ✅ |

## License

MIT © [0xdps](https://github.com/0xdps)
