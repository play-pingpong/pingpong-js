
import DocLayout from '../../../components/DocLayout'
import { Globe } from 'lucide-react'

const navItems = [
  { id: 'getting-started', title: 'Getting Started' },
  { id: 'installation', title: 'Installation' },
  { id: 'quick-start', title: 'Quick Start' },
  { 
    id: 'api-reference', 
    title: 'API Reference',
    children: [
      { id: 'http-client', title: 'HttpClient Constructor' },
      { id: 'http-methods', title: 'HTTP Methods' },
      { id: 'response-type', title: 'Response Type' },
    ]
  },
  { 
    id: 'response-methods', 
    title: 'Response Methods',
    children: [
      { id: 'method-json', title: '.json() - Parse as JSON' },
      { id: 'method-text', title: '.text() - Get as Text' },
      { id: 'method-ok', title: '.ok() - Check 2xx' },
      { id: 'method-iserror', title: '.isError() - Check 4xx/5xx' },
      { id: 'method-redirected', title: '.redirected() - Check 3xx' },
      { id: 'method-header', title: '.header()' },
      { id: 'method-raw', title: '.raw()' },
    ]
  },
  { 
    id: 'json-parsing', 
    title: 'JSON Parsing',
    children: [
      { id: 'chainable-json', title: 'Chainable JSON Parsing' },
      { id: 'post-json', title: 'POST with JSON' },
    ]
  },
  { 
    id: 'retry-logic', 
    title: 'Retry Logic',
    children: [
      { id: 'client-retry', title: 'Client-Level Retry' },
      { id: 'request-retry', title: 'Request-Level Retry' },
      { id: 'exponential-backoff', title: 'Exponential Backoff' },
    ]
  },
  { 
    id: 'streaming', 
    title: 'Streaming',
    children: [
      { id: 'nodejs-streaming', title: 'Node.js Streaming' },
      { id: 'browser-streaming', title: 'Browser Streaming' },
    ]
  },
  { 
    id: 'cancellation', 
    title: 'Request Cancellation',
    children: [
      { id: 'basic-cancellation', title: 'Basic Cancellation' },
      { id: 'react-cancellation', title: 'React Example' },
    ]
  },
  { id: 'base-url', title: 'Base URL & Headers' },
  { id: 'proxy', title: 'Proxy Support' },
  { id: 'redirects', title: 'Redirect Handling' },
  { id: 'typescript', title: 'TypeScript' },
  { 
    id: 'environment-detection', 
    title: 'Environment Detection',
    children: [
      { id: 'explicit-entry', title: 'Explicit Entry Points' },
    ]
  },
  { id: 'comparison', title: 'Comparison' },
  { 
    id: 'migration', 
    title: 'Migration Guide',
    children: [
      { id: 'from-axios', title: 'From axios' },
      { id: 'from-fetch', title: 'From fetch' },
      { id: 'from-node-fetch', title: 'From node-fetch' },
    ]
  },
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
          pingpong-fetch is a lightweight, universal HTTP client that automatically detects your environment 
          and uses the optimal implementation. Works seamlessly in both Node.js and browsers with a simple, chainable API.
        </p>
        
        <div className="pl-6 border-l-4 border-accent-cyan mb-6">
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
              <span className="text-primary-400 mt-1">⛓️</span>
              <span><strong className="text-white">Chainable API</strong> - Fluent response methods: .json(), .text(), .ok()</span>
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
            <code>{`npm install @pingpong-js/fetch`}</code>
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
        
        <div className="space-y-8">
          <div id="basic-usage" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Basic Usage</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300 overflow-x-auto">
                <code>{`import { HttpClient } from '@pingpong-js/fetch';

const client = new HttpClient({ timeout: 5000 });

// Simple GET request
const response = await client.get('https://api.lemock.dev/users');
console.log(response.status);
console.log(response.text()); // Get body as string

// Parse JSON
const user = await client.get('https://api.lemock.dev/users/1').then(r => r.json());
console.log(user.name);

// POST with JSON
const newUser = await client.post('https://api.lemock.dev/users', {
  name: 'John Doe',
  email: 'john@lemock.dev'
}).then(r => r.json());
console.log(newUser.id);`}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* API Reference */}
      <section id="api-reference" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">API Reference</h2>
        
        <div className="space-y-8">
          <div id="http-client" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">HttpClient Constructor</h3>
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

          <div id="http-methods" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">HTTP Methods</h3>
            <div className="pl-6 border-l-4 border-accent-cyan">
              <ul className="space-y-3 text-gray-300 text-sm">
                <li><code className="bg-gray-900 px-2 py-1 rounded">client.get(url, options?)</code> - GET request</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">client.getStream(url, options?)</code> - GET returning stream</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">client.post(url, data?, options?)</code> - POST request</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">client.put(url, data?, options?)</code> - PUT request</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">client.patch(url, data?, options?)</code> - PATCH request</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">client.delete(url, options?)</code> - DELETE request</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">client.head(url, options?)</code> - HEAD request</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">client.options(url, options?)</code> - OPTIONS request</li>
              </ul>
            </div>
          </div>

          <div id="response-type" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Response Type</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`interface HttpResponse {
  status: number;        // HTTP status code
  statusText: string;    // HTTP status text
  headers: HttpHeaders;  // Response headers
  body: string;          // Response body (as string)
  time: number;          // Request duration (ms)
  size: number;          // Response size (bytes)

  // Chainable methods
  raw(): HttpResponseBase;       // Get raw response
  json<T>(): T;                  // Parse as JSON
  text(): string;                // Get body as text
  header(name: string): string | string[] | undefined;  // Get one header
  ok(): boolean;                 // Check if 2xx
  redirected(): boolean;         // Check if 3xx
  isError(): boolean;            // Check if 4xx/5xx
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

      {/* Response Methods */}
      <section id="response-methods" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Response Methods</h2>
        <p className="text-gray-300 mb-6">
          All HTTP methods return an <code className="bg-gray-900 px-2 py-1 rounded">HttpResponse</code> with chainable helper methods.
        </p>
        
        <div className="space-y-8">
          <div id="method-json" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3"><code>.json&lt;T&gt;()</code> - Parse as JSON</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`const user = await client.get('https://api.lemock.dev/users/1')
  .then(r => r.json<User>());
console.log(user.name);`}</code>
              </pre>
            </div>
          </div>

          <div id="method-text" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3"><code>.text()</code> - Get body as text</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`const html = await client.get('https://example.com')
  .then(r => r.text());
console.log(html);`}</code>
              </pre>
            </div>
          </div>

          <div id="method-ok" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3"><code>.ok()</code> - Check if 2xx status</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`const response = await client.get('/data');
if (response.ok()) {
  console.log('Success!');
  const data = response.json();
}`}</code>
              </pre>
            </div>
          </div>

          <div id="method-iserror" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3"><code>.isError()</code> - Check if 4xx or 5xx</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`const response = await client.get('/data');
if (response.isError()) {
  console.error('Error:', response.json());
}`}</code>
              </pre>
            </div>
          </div>

          <div id="method-redirected" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3"><code>.redirected()</code> - Check if 3xx</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`const response = await client.get('/redirect');
console.log(response.redirected()); // true`}</code>
              </pre>
            </div>
          </div>

          <div id="method-header" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3"><code>.header()</code> - Get a response header</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`const response = await client.get('/data');
console.log(response.header('Content-Type')); // Upper or lower case doesn't matter
console.log(response.headers); // All headers`}</code>
              </pre>
            </div>
          </div>

          <div id="method-raw" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3"><code>.raw()</code> - Get raw response</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`const response = await client.get('/data');
const raw = response.raw(); // HttpResponseBase without methods`}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* JSON Parsing */}
      <section id="json-parsing" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">JSON Parsing</h2>
        
        <div className="space-y-8">
          <div id="chainable-json" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Chainable JSON Parsing</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`interface User {
  id: number;
  name: string;
  email: string;
}

// Use .then() for chaining
const user = await client.get('https://api.lemock.dev/users/1')
  .then(r => r.json<User>());
console.log(user.name);

// Or use async/await
const response = await client.get('https://api.lemock.dev/users/1');
const userData = response.json<User>();
console.log(userData.name);`}</code>
              </pre>
            </div>
          </div>

          <div id="post-json" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">POST with JSON</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`const newUser = await client.post('https://api.lemock.dev/users', {
  name: 'John Doe',
  email: 'john@lemock.dev'
}).then(r => r.json<User>());
console.log(newUser.id);`}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Retry Logic */}
      <section id="retry-logic" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Retry Logic</h2>
        
        <div className="space-y-8">
          <div id="client-retry" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Client-Level Retry</h3>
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
const response = await client.get('https://api.lemock.dev/users?flakyRate=0.5');`}</code>
              </pre>
            </div>
          </div>

          <div id="request-retry" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Request-Level Retry</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`// Override retry for specific request
const response = await client.get('https://api.lemock.dev/products', {
  retries: 5,
  retryDelay: 2000,
  retryCondition: (res) => res.status === 503
});`}</code>
              </pre>
            </div>
          </div>

          <div id="exponential-backoff" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Exponential Backoff</h3>
            <p className="text-gray-300">
              Retry delays use exponential backoff: delay × 2^attempt (1s, 2s, 4s, 8s...)
            </p>
          </div>
        </div>
      </section>

      {/* Streaming */}
      <section id="streaming" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Streaming</h2>
        
        <div className="space-y-8">
          <div id="nodejs-streaming" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Node.js Streaming</h3>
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

          <div id="browser-streaming" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Browser Streaming</h3>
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
        
        <div className="space-y-8">
          <div id="basic-cancellation" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Basic Cancellation</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`const controller = new AbortController();
const requestPromise = client.get('https://api.lemock.dev/users?delay=5000', {
  signal: controller.signal
});

// Cancel the request
controller.abort();`}</code>
              </pre>
            </div>
          </div>

          <div id="react-cancellation" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">React Example</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`useEffect(() => {
  const controller = new AbortController();
  
  async function fetchData() {
    const response = await client.get('https://api.lemock.dev/products', {
      signal: controller.signal
    });
    setData(response.json());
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
  baseURL: 'https://api.lemock.dev',
  headers: {
    'Authorization': 'Bearer token',
    'Content-Type': 'application/json'
  }
});

// Relative URL (uses baseURL)
const users = await client.get('/users').then(r => r.json());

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
const response = await client.get('https://api.lemock.dev/products');`}</code>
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
const response = await client.get('https://api.lemock.dev/redirect');

// Disable redirects for specific request
const response2 = await client.get('https://api.lemock.dev/redirect', {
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
            <code>{`import { HttpClient, HttpResponse } from '@pingpong-js/fetch';

interface User {
  id: number;
  name: string;
  email: string;
}

interface ApiResponse<T> {
  data: T;
  status: 'success' | 'error';
}

const client = new HttpClient();

// Type-safe JSON parsing with chainable methods
const user = await client.get('https://api.lemock.dev/users/1')
  .then(r => r.json<User>());
console.log(user.name); // TypeScript knows this is a string

// Type-safe response handling
const response: HttpResponse = await client.get('https://api.lemock.dev/users');
if (response.ok()) {
  const users = response.json<ApiResponse<User[]>>();
  users.data.forEach(u => console.log(u.email));
}`}</code>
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

        <div id="explicit-entry" className="scroll-mt-20">
          <h3 className="text-2xl font-semibold text-white mb-3">Explicit Entry Points</h3>
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
            <pre className="text-sm text-gray-300">
              <code>{`// Browser-only (smaller bundle)
import { HttpClient } from '@pingpong-js/fetch/browser';

// Node.js-only (includes undici)
import { HttpClient } from '@pingpong-js/fetch/node';`}</code>
            </pre>
          </div>
        </div>
      </section>

      {/* Comparison */}
      <section id="comparison" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Comparison</h2>
        
        <div className="pl-6 border-l-4 border-accent-cyan">
          <p className="text-gray-300 mb-4">
            pingpong-fetch is designed to be:
          </p>
          <ul className="list-disc list-inside space-y-2 text-gray-300">
            <li><strong className="text-white">Universal</strong> - Works in both Node.js and browsers (unlike axios, got, node-fetch)</li>
            <li><strong className="text-white">Fast</strong> - Uses undici in Node.js (faster than axios)</li>
            <li><strong className="text-white">Simple</strong> - Chainable API, no interceptors or complex configuration</li>
            <li><strong className="text-white">Small</strong> - Minimal dependencies (~15KB)</li>
            <li><strong className="text-white">Type-Safe</strong> - Full TypeScript support</li>
          </ul>
        </div>
      </section>

      {/* Migration */}
      <section id="migration" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Migration Guide</h2>
        
        <div className="space-y-8">
          <div id="from-axios" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">From axios</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`// axios
const response = await axios.get('https://api.lemock.dev/products');
const data = response.data;

// pingpong-fetch
const client = new HttpClient();
const data = await client.get('https://api.lemock.dev/products')
  .then(r => r.json());`}</code>
              </pre>
            </div>
          </div>

          <div id="from-fetch" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">From fetch</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`// fetch (browser only)
const response = await fetch('https://api.lemock.dev/products');
const data = await response.json();

// pingpong-fetch (works everywhere)
const client = new HttpClient();
const data = await client.get('https://api.lemock.dev/products')
  .then(r => r.json());`}</code>
              </pre>
            </div>
          </div>

          <div id="from-node-fetch" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">From node-fetch</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`// node-fetch (Node.js only)
import fetch from 'node-fetch';
const response = await fetch('https://api.lemock.dev/products');
const data = await response.json();

// pingpong-fetch (works everywhere)
const client = new HttpClient();
const data = await client.get('https://api.lemock.dev/products')
  .then(r => r.json());`}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>
    </DocLayout>
  )
}
