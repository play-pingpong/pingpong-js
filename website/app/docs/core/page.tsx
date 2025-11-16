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
            TypeScript/JavaScript library for programmatic API testing in Node.js applications.
          </p>

        <div className="grid md:grid-cols-2 gap-6 mb-12">
          <DocCard 
            title="Installation"
            description="Add pingpong-core to your project"
            href="/docs/core/installation"
          />
          <DocCard 
            title="Making Requests"
            description="Send HTTP requests programmatically"
            href="/docs/core/requests"
          />
          <DocCard 
            title="Load Testing"
            description="Integrate load testing in your code"
            href="/docs/core/load-testing"
          />
          <DocCard 
            title="Collections"
            description="Manage collections programmatically"
            href="/docs/core/collections"
          />
          <DocCard 
            title="Environment Manager"
            description="Handle environment variables in code"
            href="/docs/core/environments"
          />
          <DocCard 
            title="Cookie Manager"
            description="Programmatic cookie management"
            href="/docs/core/cookies"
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
<code>{`// Install the package
npm install pingpong-core

// Import and use
import { HttpClient, LoadTester } from 'pingpong-core';

// Make a request
const client = new HttpClient();
const response = await client.send({
  method: 'GET',
  url: 'https://api.example.com/users'
});

console.log(response.data);

// Run a load test
const loadTester = new LoadTester();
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
