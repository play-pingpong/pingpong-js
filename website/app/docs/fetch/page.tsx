'use client'

import DocLayout from '../../../components/DocLayout'
import { Globe } from 'lucide-react'

const navItems = [
  { id: 'getting-started', title: 'Getting Started' },
  { id: 'installation', title: 'Installation' },
  { id: 'quick-start', title: 'Quick Start' },
  { id: 'api-reference', title: 'API Reference' },
  { id: 'json-parsing', title: 'JSON Parsing' },
  { id: 'retry-logic', title: 'Retry Logic' },
  { id: 'streaming', title: 'Streaming' },
  { id: 'cancellation', title: 'Request Cancellation' },
  { id: 'base-url', title: 'Base URL & Headers' },
  { id: 'proxy', title: 'Proxy Support' },
  { id: 'redirects', title: 'Redirect Handling' },
  { id: 'typescript', title: 'TypeScript' },
  { id: 'environment-detection', title: 'Environment Detection' },
  { id: 'comparison', title: 'Comparison' },
  { id: 'migration', title: 'Migration Guide' },
]

export default function FetchDocs() {
  return (
    <DocLayout
      title="Fetch Library"
      description="Universal HTTP client for Node.js and browsers"
      icon={<Globe size={32} className="text-primary-400" />}
      navItems={navItems}
    >
      {/* Getting Started */}
      <section id="getting-started" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Getting Started</h2>
        <p className="text-gray-300 mb-6">
          @pingpong/fetch is a lightweight, universal HTTP client that automatically detects your environment 
          and uses the optimal implementation. Works seamlessly in both Node.js and browsers.
        </p>
        
        <div className="bg-dark-surface border border-dark-border rounded-lg p-6 mb-6">
          <h3 className="text-xl font-semibold text-white mb-4">Key Features</h3>
          <ul className="space-y-2 text-gray-300">
            <li className="flex items-start gap-2">
              <span className="text-primary-400 mt-1">🌐</span>
              <span><strong className="text-white">Universal</strong> - Works in Node.js and browsers</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary-400 mt-1">⚡</span>
              <span><strong className="text-white">Fast</strong> - Uses undici in Node.js, native fetch in browsers</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary-400 mt-1">🔄</span>
              <span><strong className="text-white">Zero Config</strong> - Automatic environment detection</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary-400 mt-1">🔁</span>
              <span><strong className="text-white">Retry Logic</strong> - Built-in retry with exponential backoff</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary-400 mt-1">📡</span>
              <span><strong className="text-white">Streaming</strong> - Support for streaming large files</span>
            </li>
          </ul>
        </div>
      </section>

      {/* Installation */}
      <section id="installation" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Installation</h2>
        
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
          <pre className="text-sm text-gray-300">
            <code>{`npm install @pingpong/fetch`}</code>
          </pre>
        </div>

        <p className="text-gray-300 mb-6">
          That&apos;s it! The library automatically detects whether it&apos;s running in Node.js or a browser 
          and uses the appropriate implementation.
        </p>
      </section>

      {/* Quick Start */}
      <section id="quick-start" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Quick Start</h2>
        
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Basic Usage</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300 overflow-x-auto">
                <code>{`import { HttpClient } from '@pingpong/fetch';

const client = new HttpClient({ timeout: 5000 });

// Simple GET request
const response = await client.get('https://api.github.com/users/octocat');
console.log(response.status, response.body);

// POST with JSON (automatically stringified)
const createResponse = await client.post('https://api.mockly.codes/users', {
  name: 'John Doe',
  email: 'john@example.com'
});

// Automatic JSON parsing
const user = await client.getJson('https://api.mockly.codes/users/1');
console.log(user.name); // Already parsed!`}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* API Reference */}
      <section id="api-reference" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">API Reference</h2>
        
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold text-white mb-3">HttpClient Constructor</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`const client = new HttpClient(options?: HttpClientOptions);

// Options:
{
  baseURL?: string;              // Base URL for all requests
  timeout?: number;               // Default timeout (ms)
  headers?: HttpHeaders;          // Default headers
  proxy?: string;                // Proxy URL (Node.js only)
  followRedirects?: boolean;     // Follow redirects (default: true)
  maxRedirects?: number;         // Max redirects (default: 10)
  retries?: number;              // Default retry attempts (default: 0)
  retryDelay?: number;           // Retry delay (ms, default: 1000)
  retryCondition?: (response) => boolean;  // Custom retry condition
}`}</code>
              </pre>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Convenience Methods</h3>
            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <ul className="space-y-3 text-gray-300 text-sm">
                <li><code className="bg-gray-900 px-2 py-1 rounded">client.get(url, options?)</code> - GET request</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">client.getJson&lt;T&gt;(url, options?)</code> - GET with JSON parsing</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">client.getStream(url, options?)</code> - GET returning stream</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">client.post(url, data?, options?)</code> - POST request</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">client.postJson&lt;T&gt;(url, data?, options?)</code> - POST with JSON parsing</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">client.put(url, data?, options?)</code> - PUT request</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">client.patch(url, data?, options?)</code> - PATCH request</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">client.delete(url, options?)</code> - DELETE request</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">client.head(url, options?)</code> - HEAD request</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">client.options(url, options?)</code> - OPTIONS request</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">client.json&lt;T&gt;(response)</code> - Parse JSON from HttpResponse</li>
              </ul>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Response Types</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`interface HttpResponse {
  status: number;        // HTTP status code
  statusText: string;    // HTTP status text
  headers: HttpHeaders;  // Response headers
  body: string;          // Response body (as string)
  time: number;          // Request duration (ms)
  size: number;          // Response size (bytes)
}

interface StreamResponse {
  status: number;
  statusText: string;
  headers: HttpHeaders;
  stream: ReadableStream<Uint8Array> | NodeJS.ReadableStream;
  time: number;
}`}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* JSON Parsing */}
      <section id="json-parsing" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">JSON Parsing</h2>
        
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Using getJson()</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`interface User {
  id: number;
  name: string;
  email: string;
}

const user = await client.getJson<User>('https://api.mockly.codes/users/1');
console.log(user.name); // Already parsed!`}</code>
              </pre>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Using json() Helper</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`const response = await client.get('https://api.mockly.codes/users/1');
const user = client.json<User>(response);
console.log(user.name);`}</code>
              </pre>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">POST with JSON</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`const newUser = await client.postJson<User>('https://api.mockly.codes/users', {
  name: 'John Doe',
  email: 'john@example.com'
});
console.log(newUser.id); // Already parsed!`}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Retry Logic */}
      <section id="retry-logic" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Retry Logic</h2>
        
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Client-Level Retry</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`const client = new HttpClient({
  retries: 3,              // Retry up to 3 times
  retryDelay: 1000,        // Initial delay: 1 second
  retryCondition: (response) => {
    // Retry on server errors or rate limits
    return response.status >= 500 || response.status === 429;
  }
});

// All requests will automatically retry
const response = await client.get('https://api.mockly.codes/flaky-endpoint');`}</code>
              </pre>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Request-Level Retry</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`// Override retry for specific request
const response = await client.get('https://api.mockly.codes/data', {
  retries: 5,
  retryDelay: 2000,
  retryCondition: (res) => res.status === 503
});`}</code>
              </pre>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Exponential Backoff</h3>
            <p className="text-gray-300 mb-4">
              Retry delays use exponential backoff: delay × 2^attempt (1s, 2s, 4s, 8s...)
            </p>
          </div>
        </div>
      </section>

      {/* Streaming */}
      <section id="streaming" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Streaming</h2>
        
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Node.js Streaming</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`const streamResponse = await client.getStream('https://example.com/large-file.zip');
const stream = streamResponse.stream as NodeJS.ReadableStream;
const fs = require('fs');
const writeStream = fs.createWriteStream('downloaded-file.zip');
stream.pipe(writeStream);`}</code>
              </pre>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Browser Streaming</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`const streamResponse = await client.getStream('https://example.com/large-file.zip');
const reader = streamResponse.stream.getReader();

while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  console.log('Received chunk:', value.length, 'bytes');
}`}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Cancellation */}
      <section id="cancellation" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Request Cancellation</h2>
        
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Basic Cancellation</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`const controller = new AbortController();
const requestPromise = client.get('https://api.mockly.codes/slow-endpoint', {
  signal: controller.signal
});

// Cancel the request
controller.abort();`}</code>
              </pre>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">React Example</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`useEffect(() => {
  const controller = new AbortController();
  
  async function fetchData() {
    const response = await client.get('https://api.mockly.codes/data', {
      signal: controller.signal
    });
    setData(client.json(response));
  }
  
  fetchData();
  
  // Cancel on unmount
  return () => controller.abort();
}, []);`}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Base URL */}
      <section id="base-url" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Base URL & Headers</h2>
        
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
          <pre className="text-sm text-gray-300">
            <code>{`const client = new HttpClient({
  baseURL: 'https://api.mockly.codes',
  headers: {
    'Authorization': 'Bearer token',
    'Content-Type': 'application/json'
  }
});

// Relative URL (uses baseURL)
const users = await client.getJson('/users');

// Absolute URL (ignores baseURL)
const external = await client.get('https://other-api.com/data');

// Override headers
const response = await client.get('/users', {
  headers: { 'Authorization': 'Bearer different-token' }
});`}</code>
          </pre>
        </div>
      </section>

      {/* Proxy */}
      <section id="proxy" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Proxy Support</h2>
        
        <p className="text-gray-300 mb-4">
          Proxy support is available in Node.js only. Browser environments will log a warning.
        </p>

        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
          <pre className="text-sm text-gray-300">
            <code>{`const client = new HttpClient({
  proxy: 'http://proxy.example.com:8080'
});

// All requests go through proxy
const response = await client.get('https://api.mockly.codes/data');`}</code>
          </pre>
        </div>
      </section>

      {/* Redirects */}
      <section id="redirects" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Redirect Handling</h2>
        
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
          <pre className="text-sm text-gray-300">
            <code>{`const client = new HttpClient({
  followRedirects: true,   // Default: true
  maxRedirects: 10         // Default: 10
});

// Automatically follows redirects
const response = await client.get('https://api.mockly.codes/redirect');

// Disable redirects for specific request
const response2 = await client.get('https://api.mockly.codes/redirect', {
  followRedirects: false
});`}</code>
          </pre>
        </div>
      </section>

      {/* TypeScript */}
      <section id="typescript" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">TypeScript Support</h2>
        
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
          <pre className="text-sm text-gray-300">
            <code>{`interface User {
  id: number;
  name: string;
  email: string;
}

// Type-safe JSON parsing
const user = await client.getJson<User>('https://api.mockly.codes/users/1');
console.log(user.name); // TypeScript knows this is a string

// Type-safe response handling
const response: HttpResponse = await client.get('https://api.mockly.codes/users');
const users: ApiResponse<User[]> = client.json(response);`}</code>
          </pre>
        </div>
      </section>

      {/* Environment Detection */}
      <section id="environment-detection" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Environment Detection</h2>
        
        <p className="text-gray-300 mb-6">
          The library automatically detects the runtime environment:
        </p>

        <ul className="list-disc list-inside space-y-2 text-gray-300 mb-6">
          <li><strong className="text-white">Node.js:</strong> Uses <code className="bg-gray-900 px-2 py-1 rounded">undici</code> for high performance</li>
          <li><strong className="text-white">Browser:</strong> Uses native <code className="bg-gray-900 px-2 py-1 rounded">fetch()</code> API</li>
        </ul>

        <div>
          <h3 className="text-xl font-semibold text-white mb-3">Explicit Entry Points</h3>
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
            <pre className="text-sm text-gray-300">
              <code>{`// Browser-only (smaller bundle)
import { HttpClient } from '@pingpong/fetch/browser';

// Node.js-only (includes undici)
import { HttpClient } from '@pingpong/fetch/node';`}</code>
            </pre>
          </div>
        </div>
      </section>

      {/* Comparison */}
      <section id="comparison" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Comparison</h2>
        
        <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
          <p className="text-gray-300 mb-4">
            @pingpong/fetch is designed to be:
          </p>
          <ul className="list-disc list-inside space-y-2 text-gray-300">
            <li><strong className="text-white">Universal</strong> - Works in both Node.js and browsers (unlike axios, got, node-fetch)</li>
            <li><strong className="text-white">Fast</strong> - Uses undici in Node.js (faster than axios)</li>
            <li><strong className="text-white">Small</strong> - Minimal dependencies (~15KB)</li>
            <li><strong className="text-white">Type-Safe</strong> - Full TypeScript support</li>
            <li><strong className="text-white">Simple</strong> - No interceptors, no complex configuration</li>
          </ul>
        </div>
      </section>

      {/* Migration */}
      <section id="migration" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Migration Guide</h2>
        
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold text-white mb-3">From axios</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`// axios
const response = await axios.get('https://api.mockly.codes/data');
const data = response.data;

// @pingpong/fetch
const response = await client.get('https://api.mockly.codes/data');
const data = client.json(response);
// or
const data = await client.getJson('https://api.mockly.codes/data');`}</code>
              </pre>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">From fetch</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`// fetch (browser only)
const response = await fetch('https://api.mockly.codes/data');
const data = await response.json();

// @pingpong/fetch (works everywhere)
const data = await client.getJson('https://api.mockly.codes/data');`}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Installation */}
      <section id="installation" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Installation</h2>
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
          <pre className="text-sm text-gray-300">
            <code>{`npm install @pingpong/fetch`}</code>
          </pre>
        </div>
      </section>

      {/* Quick Start */}
      <section id="quick-start" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Quick Start</h2>
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
          <pre className="text-sm text-gray-300">
            <code>{`import { HttpClient } from '@pingpong/fetch';

const client = new HttpClient();

// Simple GET request
const response = await client.send({
  method: 'GET',
  url: 'https://api.mockly.codes/users'
});

console.log(response.status); // 200
console.log(response.body);   // Response body as string`}</code>
          </pre>
        </div>
      </section>

      {/* API Reference */}
      <section id="api-reference" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">API Reference</h2>
        <h3 className="text-xl font-semibold text-white mb-3">HttpClient Methods</h3>
        <div className="bg-dark-surface border border-dark-border rounded-lg p-6 mb-6">
          <ul className="space-y-3 text-gray-300">
            <li><code className="bg-gray-900 px-2 py-1 rounded">send(request: HttpRequest)</code> - Send HTTP request</li>
            <li><code className="bg-gray-900 px-2 py-1 rounded">getJson(url: string)</code> - GET and parse JSON</li>
            <li><code className="bg-gray-900 px-2 py-1 rounded">postJson(url: string, data: any)</code> - POST JSON</li>
            <li><code className="bg-gray-900 px-2 py-1 rounded">sendStream(request: HttpRequest)</code> - Stream response</li>
          </ul>
        </div>
      </section>

      {/* JSON Parsing */}
      <section id="json-parsing" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">JSON Parsing</h2>
        <p className="text-gray-300 mb-4">Automatically parse JSON responses:</p>
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
          <pre className="text-sm text-gray-300">
            <code>{`const client = new HttpClient();

// Parse JSON automatically
const data = await client.getJson('https://api.mockly.codes/users');
console.log(data); // Parsed JSON object`}</code>
          </pre>
        </div>
      </section>

      {/* Retry Logic */}
      <section id="retry-logic" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Retry Logic</h2>
        <p className="text-gray-300 mb-4">Configure automatic retry on failure:</p>
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
          <pre className="text-sm text-gray-300">
            <code>{`const response = await client.send({
  method: 'GET',
  url: 'https://api.mockly.codes/data',
  retries: 3,
  retryDelay: 1000,
  retryCondition: (response) => response.status >= 500
});`}</code>
          </pre>
        </div>
      </section>

      {/* Streaming */}
      <section id="streaming" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Streaming</h2>
        <p className="text-gray-300 mb-4">Handle streaming responses:</p>
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
          <pre className="text-sm text-gray-300">
            <code>{`const response = await client.sendStream({
  method: 'GET',
  url: 'https://api.mockly.codes/stream'
});

for await (const chunk of response.body) {
  console.log(chunk);
}`}</code>
          </pre>
        </div>
      </section>

      {/* Request Cancellation */}
      <section id="cancellation" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Request Cancellation</h2>
        <p className="text-gray-300 mb-4">Cancel requests with AbortController:</p>
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
          <pre className="text-sm text-gray-300">
            <code>{`const controller = new AbortController();

const response = await client.send({
  method: 'GET',
  url: 'https://api.mockly.codes/data',
  signal: controller.signal
});

// Cancel the request
setTimeout(() => controller.abort(), 5000);`}</code>
          </pre>
        </div>
      </section>

      {/* Base URL & Headers */}
      <section id="base-url" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Base URL & Headers</h2>
        <p className="text-gray-300 mb-4">Set default base URL and headers:</p>
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
          <pre className="text-sm text-gray-300">
            <code>{`const client = new HttpClient({
  baseURL: 'https://api.mockly.codes',
  headers: {
    'Authorization': 'Bearer token123',
    'Content-Type': 'application/json'
  }
});

// This will request https://api.mockly.codes/users
const response = await client.send({
  method: 'GET',
  url: '/users'
});`}</code>
          </pre>
        </div>
      </section>

      {/* Proxy Support */}
      <section id="proxy" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Proxy Support</h2>
        <p className="text-gray-300 mb-4">Route requests through a proxy (Node.js only):</p>
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
          <pre className="text-sm text-gray-300">
            <code>{`const response = await client.send({
  method: 'GET',
  url: 'https://api.mockly.codes/data',
  proxy: 'http://proxy.example.com:8080'
});`}</code>
          </pre>
        </div>
      </section>

      {/* Redirect Handling */}
      <section id="redirects" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Redirect Handling</h2>
        <p className="text-gray-300 mb-4">Control redirect behavior:</p>
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
          <pre className="text-sm text-gray-300">
            <code>{`const response = await client.send({
  method: 'GET',
  url: 'https://api.mockly.codes/data',
  followRedirects: true,
  maxRedirects: 5
});`}</code>
          </pre>
        </div>
      </section>

      {/* TypeScript */}
      <section id="typescript" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">TypeScript</h2>
        <p className="text-gray-300 mb-4">Full TypeScript support with type-safe API:</p>
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
          <pre className="text-sm text-gray-300">
            <code>{`import { HttpClient, HttpRequest, HttpResponse } from '@pingpong/fetch';

interface User {
  id: number;
  name: string;
}

const request: HttpRequest = {
  method: 'GET',
  url: 'https://api.mockly.codes/users/1'
};

const response: HttpResponse = await client.send(request);`}</code>
          </pre>
        </div>
      </section>

      {/* Environment Detection */}
      <section id="environment-detection" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Environment Detection</h2>
        <p className="text-gray-300 mb-4">Automatic environment detection:</p>
        <div className="bg-dark-surface border border-dark-border rounded-lg p-6 mb-6">
          <ul className="space-y-3 text-gray-300">
            <li><strong className="text-white">Node.js:</strong> Uses undici for performance</li>
            <li><strong className="text-white">Browser:</strong> Uses native fetch API</li>
            <li><strong className="text-white">Transparent:</strong> Same API in both environments</li>
          </ul>
        </div>
      </section>

      {/* Comparison */}
      <section id="comparison" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Comparison with Other Libraries</h2>
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
          <pre className="text-sm text-gray-300">
            <code>{`// @pingpong/fetch - Universal, automatic
import { HttpClient } from '@pingpong/fetch';
const client = new HttpClient();
const response = await client.send({ method: 'GET', url: '...' });

// Fetch API - Browser only
const response = await fetch('...');

// Axios - Needs different setup for Node/browser
import axios from 'axios';
const response = await axios.get('...');`}</code>
          </pre>
        </div>
      </section>

      {/* Migration Guide */}
      <section id="migration" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Migration Guide</h2>
        <h3 className="text-xl font-semibold text-white mb-3">From Fetch API</h3>
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
          <pre className="text-sm text-gray-300">
            <code>{`// Before: Fetch API
const response = await fetch('https://api.mockly.codes/users');
const data = await response.json();

// After: @pingpong/fetch
const client = new HttpClient();
const data = await client.getJson('https://api.mockly.codes/users');`}</code>
          </pre>
        </div>
        <h3 className="text-xl font-semibold text-white mb-3">From Axios</h3>
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
          <pre className="text-sm text-gray-300">
            <code>{`// Before: Axios
const { data } = await axios.get('https://api.mockly.codes/users');

// After: @pingpong/fetch
const client = new HttpClient();
const data = await client.getJson('https://api.mockly.codes/users');`}</code>
          </pre>
        </div>
      </section>
    </DocLayout>
  )
}
