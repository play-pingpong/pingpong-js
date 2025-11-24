import Link from 'next/link'
import { ArrowLeft, Code2, Book } from 'lucide-react'

export default function CoreDocs() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          <Link href="/" className="inline-flex items-center text-primary-400 hover:text-primary-300 mb-8">
            <ArrowLeft size={20} className="mr-2" />
            Back to Home
          </Link>

          <div className="flex items-center gap-4 mb-6">
            <Code2 size={48} className="text-primary-400" />
            <h1 className="text-4xl font-bold text-white">Core Library Documentation</h1>
          </div>

          <p className="text-xl text-gray-300 mb-12">
            Testing utilities for API testing: variable resolution, assertions, cookies, JSONPath, and load testing.
          </p>

          <div className="bg-yellow-900/20 border border-yellow-600/50 rounded-lg p-6 mb-8">
            <p className="text-yellow-200">
              <strong>Note:</strong> For HTTP requests, use <Link href="/docs/fetch" className="text-primary-400 hover:text-primary-300 underline">@pingpong/fetch</Link> instead. 
              Core now focuses on testing utilities and is used internally by the CLI.
            </p>
          </div>

        <div className="grid md:grid-cols-2 gap-6 mb-12">
          <DocCard 
            title="Installation"
            description="Add pingpong-core to your project"
            href="/docs/core/installation"
          />
          <DocCard 
            title="Variable Resolver"
            description="Resolve environment variables and dynamic values"
            href="/docs/core/variables"
          />
          <DocCard 
            title="JSONPath"
            description="Extract values from JSON responses"
            href="/docs/core/jsonpath"
          />
          <DocCard 
            title="Cookie Jar"
            description="Manage cookies across requests"
            href="/docs/core/cookies"
          />
          <DocCard 
            title="Assertion Engine"
            description="Write test assertions for responses"
            href="/docs/core/assertions"
          />
          <DocCard 
            title="Load Tester"
            description="Performance test your APIs"
            href="/docs/core/load-testing"
          />
          <DocCard 
            title="TypeScript Support"
            description="Full type definitions and IntelliSense"
            href="/docs/core/typescript"
          />
          <DocCard 
            title="API Reference"
            description="Complete API documentation"
            href="/docs/core/api-reference"
          />
        </div>

          <div className="bg-dark-surface border border-dark-border rounded-lg p-8">
            <h2 className="text-2xl font-semibold mb-4 text-white">Quick Start</h2>
            <div className="bg-gray-900 border border-gray-800 text-gray-100 rounded-lg p-6 mb-4">
              <pre className="text-sm overflow-x-auto">
<code>{`// Install the packages
npm install @pingpong/fetch @pingpong/core

// Import utilities from core and HTTP client from fetch
import { HttpClient } from '@pingpong/fetch';
import { 
  VariableResolver, 
  JSONPath, 
  CookieJar, 
  AssertionEngine,
  LoadTester 
} from '@pingpong/core';

// Make a request with fetch
const client = new HttpClient();
const response = await client.get('https://api.example.com/users');

// Use JSONPath to extract data
const jsonPath = new JSONPath();
const firstUser = jsonPath.query(JSON.parse(response.body), '$.users[0]');

// Use assertions
const assertions = new AssertionEngine();
assertions.assertEqual(response.status, 200, 'Status should be 200');

// Run a load test
const loadTester = new LoadTester(client);
const results = await loadTester.run({
  url: 'https://api.example.com/health',
  method: 'GET',
  concurrentUsers: 10,
  totalRequests: 100
});

console.log(\`Average response time: \${results.averageResponseTime}ms\`);`}</code>
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function DocCard({ title, description, href }: { title: string, description: string, href: string }) {
  return (
    <Link 
      href={href}
      className="block bg-dark-surface border border-dark-border rounded-lg p-6 hover:border-primary-600/50 hover:shadow-xl transition-all group"
    >
      <div className="flex items-start justify-between mb-2">
        <h3 className="text-xl font-semibold text-white group-hover:text-primary-400">{title}</h3>
        <Book size={20} className="text-gray-400 group-hover:text-primary-400" />
      </div>
      <p className="text-gray-300">{description}</p>
    </Link>
  )
}
