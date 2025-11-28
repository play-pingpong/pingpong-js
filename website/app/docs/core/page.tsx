'use client'

import DocLayout from '../../../components/DocLayout'
import { Code2 } from 'lucide-react'
import Link from 'next/link'

const navItems = [
  { id: 'getting-started', title: 'Getting Started' },
  { id: 'installation', title: 'Installation' },
  { id: 'variable-resolver', title: 'VariableResolver' },
  { id: 'jsonpath', title: 'JSONPath' },
  { id: 'assertion-engine', title: 'AssertionEngine' },
  { id: 'cookie-jar', title: 'CookieJar' },
  { id: 'load-tester', title: 'LoadTester' },
  { id: 'use-cases', title: 'Use Cases' },
  { id: 'typescript', title: 'TypeScript' },
]

export default function CoreDocs() {
  return (
    <DocLayout
      title="Core Library"
      description="Reusable TypeScript utilities for HTTP testing"
      icon={<Code2 size={32} className="text-primary-400" />}
      navItems={navItems}
    >
      {/* Getting Started */}
      <section id="getting-started" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Getting Started</h2>
        <p className="text-gray-300 mb-6">
          PingPong Core is a collection of zero-dependency TypeScript utilities for HTTP testing, 
          API automation, and request/response manipulation. Used by the PingPong CLI and Browser Extension.
        </p>
        
        <div className="bg-yellow-900/20 border border-yellow-600/50 rounded-lg p-4 mb-6">
          <p className="text-yellow-200 text-sm">
            <strong>Note:</strong> For HTTP requests, use <Link href="/docs/fetch" className="text-primary-400 hover:text-primary-300 underline">@pingpong/fetch</Link> instead. 
            Core focuses on testing utilities and is used internally by the CLI.
          </p>
        </div>

        <div className="bg-dark-surface border border-dark-border rounded-lg p-6 mb-6">
          <h3 className="text-xl font-semibold text-white mb-4">Features</h3>
          <ul className="space-y-2 text-gray-300">
            <li className="flex items-start gap-2">
              <span className="text-primary-400 mt-1">🔄</span>
              <span><strong className="text-white">VariableResolver</strong> - Environment variable substitution</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary-400 mt-1">🍪</span>
              <span><strong className="text-white">CookieJar</strong> - Cookie management with domain/path handling</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary-400 mt-1">🔍</span>
              <span><strong className="text-white">JSONPath</strong> - Extract values from JSON responses</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary-400 mt-1">✅</span>
              <span><strong className="text-white">AssertionEngine</strong> - Validate responses with intuitive syntax</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary-400 mt-1">⚡</span>
              <span><strong className="text-white">LoadTester</strong> - Performance testing with concurrent requests</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary-400 mt-1">🎯</span>
              <span><strong className="text-white">Zero Dependencies</strong> - No external packages required</span>
            </li>
          </ul>
        </div>
      </section>

      {/* Installation */}
      <section id="installation" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Installation</h2>
        
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
          <pre className="text-sm text-gray-300">
            <code>{`npm install @pingpong/core`}</code>
          </pre>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
          <pre className="text-sm text-gray-300">
            <code>{`import { 
  VariableResolver, 
  JSONPath, 
  AssertionEngine,
  CookieJar,
  LoadTester 
} from '@pingpong/core';`}</code>
          </pre>
        </div>
      </section>

      {/* VariableResolver */}
      <section id="variable-resolver" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">VariableResolver</h2>
        
        <p className="text-gray-300 mb-6">
          Substitute variables in strings with support for multiple formats.
        </p>

        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Basic Usage</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`const vars = {
  BASE_URL: 'https://api.mockly.codes',
  API_KEY: 'secret123',
  VERSION: 'v1'
};

const resolver = new VariableResolver(vars);

// Supports multiple formats
resolver.resolve('{{BASE_URL}}/{{VERSION}}/users');
// → https://api.mockly.codes/v1/users

resolver.resolve('\${BASE_URL}/users');
// → https://api.mockly.codes/users

resolver.resolve('\$BASE_URL/users?key=\$API_KEY');
// → https://api.mockly.codes/users?key=secret123`}</code>
              </pre>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Methods</h3>
            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <ul className="space-y-2 text-gray-300 text-sm">
                <li><code className="bg-gray-900 px-2 py-1 rounded">resolve(input: string): string</code> - Replace variables in string</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">resolveObject(obj: any): any</code> - Deep resolve variables in objects</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* JSONPath */}
      <section id="jsonpath" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">JSONPath</h2>
        
        <p className="text-gray-300 mb-6">
          Extract values from JSON using JSONPath expressions.
        </p>

        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Basic Usage</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`const data = {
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
// → ['john@example.com', 'john.doe@example.com']`}</code>
              </pre>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Supported Syntax</h3>
            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <ul className="space-y-2 text-gray-300 text-sm">
                <li><code className="bg-gray-900 px-2 py-1 rounded">$.property</code> - Root property</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">$.nested.value</code> - Nested property</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">$.array[0]</code> - Array element by index</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">$.array[*]</code> - All array elements</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">$.array[-1]</code> - Last array element</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* AssertionEngine */}
      <section id="assertion-engine" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">AssertionEngine</h2>
        
        <p className="text-gray-300 mb-6">
          Validate HTTP responses with intuitive assertion syntax.
        </p>

        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Basic Usage</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`const response = {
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
  'body.user.email contains "@example.com"'
]);

// Check if all passed
const allPassed = results.every(r => r.passed);`}</code>
              </pre>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Supported Operators</h3>
            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <ul className="space-y-2 text-gray-300 text-sm">
                <li><code className="bg-gray-900 px-2 py-1 rounded">==</code>, <code className="bg-gray-900 px-2 py-1 rounded">!=</code> - Equality</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">&gt;</code>, <code className="bg-gray-900 px-2 py-1 rounded">&gt;=</code>, <code className="bg-gray-900 px-2 py-1 rounded">&lt;</code>, <code className="bg-gray-900 px-2 py-1 rounded">&lt;=</code> - Comparison</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">exists</code> - Property exists</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">contains</code> - String/array contains</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">startsWith</code>, <code className="bg-gray-900 px-2 py-1 rounded">endsWith</code> - String operations</li>
              </ul>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Supported Paths</h3>
            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <ul className="space-y-2 text-gray-300 text-sm">
                <li><code className="bg-gray-900 px-2 py-1 rounded">status</code> - HTTP status code</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">time</code> - Response time in milliseconds</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">header.name</code> - Response header</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">body.path.to.value</code> - JSON body value</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* CookieJar */}
      <section id="cookie-jar" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">CookieJar</h2>
        
        <p className="text-gray-300 mb-6">
          Manage cookies with domain/path/expiration support.
        </p>

        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Basic Usage</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`const jar = new CookieJar();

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
jar.import(exported);`}</code>
              </pre>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Methods</h3>
            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <ul className="space-y-2 text-gray-300 text-sm">
                <li><code className="bg-gray-900 px-2 py-1 rounded">setCookie(cookieString, url?)</code> - Add cookie</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">getCookiesForRequest(url)</code> - Get cookies for URL</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">getAllCookies()</code> - Get all cookies</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">clearCookies(domain?)</code> - Clear cookies</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">export()</code> - Export cookies</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">import(cookies)</code> - Import cookies</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* LoadTester */}
      <section id="load-tester" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">LoadTester</h2>
        
        <p className="text-gray-300 mb-6">
          Performance testing with concurrent request handling.
        </p>

        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Basic Usage</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`const tester = new LoadTester();

// Simple load test
const results = await tester.run({
  url: 'https://api.mockly.codes/users',
  method: 'GET',
  totalRequests: 100,
  concurrency: 10
});

// Advanced configuration
const results = await tester.run({
  url: 'https://api.mockly.codes/users',
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: 'Test User' }),
  phases: [
    { duration: 30, arrivalRate: 10 }, // 10 req/s for 30s
    { duration: 60, arrivalRate: 20, rampTo: 50 } // Ramp 20→50 req/s
  ],
  timeout: 5000
});`}</code>
              </pre>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Metrics Provided</h3>
            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <ul className="space-y-2 text-gray-300 text-sm">
                <li><strong className="text-white">Latency:</strong> min, mean, median, p95, p99, max</li>
                <li><strong className="text-white">Throughput:</strong> requests/sec, bytes/sec</li>
                <li><strong className="text-white">Status Codes:</strong> Distribution of HTTP status codes</li>
                <li><strong className="text-white">Errors:</strong> Error breakdown and types</li>
                <li><strong className="text-white">Virtual Users:</strong> Concurrent user statistics</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section id="use-cases" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Use Cases</h2>
        
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold text-white mb-3">API Testing Framework</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`import { AssertionEngine, CookieJar } from '@pingpong/core';

async function testAPI() {
  const jar = new CookieJar();
  
  // Login
  const loginResponse = await fetch('https://api.mockly.codes/auth/login', {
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
}`}</code>
              </pre>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Environment Configuration</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`import { VariableResolver } from '@pingpong/core';

const envs = {
  dev: { BASE_URL: 'https://dev-api.example.com', API_KEY: 'dev_key' },
  prod: { BASE_URL: 'https://api.mockly.codes', API_KEY: 'prod_key' }
};

const resolver = new VariableResolver(envs.dev);

const config = {
  apiUrl: resolver.resolve('{{BASE_URL}}/api/v1'),
  headers: { 'X-API-Key': resolver.resolve('{{API_KEY}}') }
};`}</code>
              </pre>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Response Processing</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`import { JSONPath } from '@pingpong/core';

async function processResponse(response: Response) {
  const data = await response.json();
  
  // Extract specific values
  const userId = JSONPath.extract(data, '$.user.id');
  const emails = JSONPath.extract(data, '$.user.emails[*]');
  const firstPost = JSONPath.extract(data, '$.posts[0].title');
  
  return { userId, emails, firstPost };
}`}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* TypeScript */}
      <section id="typescript" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">TypeScript Support</h2>
        
        <p className="text-gray-300 mb-6">
          Full TypeScript definitions included:
        </p>

        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
          <pre className="text-sm text-gray-300">
            <code>{`import type {
  Cookie,
  LoadTestConfig,
  LoadTestPhase,
  LoadTestResult,
  LoadTestMetrics,
  AssertionResult,
  HttpResponse
} from '@pingpong/core';`}</code>
          </pre>
        </div>

        <p className="text-gray-300 mb-4">
          Works in both Node.js and browser environments.
        </p>
      </section>
    </DocLayout>
  )
}
