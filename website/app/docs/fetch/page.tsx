import Link from 'next/link'
import { ArrowLeft, Code2, Book, Globe } from 'lucide-react'

export default function FetchDocs() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          <Link href="/docs" className="inline-flex items-center text-primary-400 hover:text-primary-300 mb-8">
            <ArrowLeft size={20} className="mr-2" />
            Back to Docs
          </Link>

          <div className="flex items-center gap-4 mb-6">
            <Globe size={48} className="text-primary-400" />
            <h1 className="text-4xl font-bold text-white">Fetch Library Documentation</h1>
          </div>

          <p className="text-xl text-gray-300 mb-12">
            Universal HTTP client for Node.js and browsers with automatic environment detection.
          </p>

        <div className="grid md:grid-cols-2 gap-6 mb-12">
          <DocCard 
            title="Installation"
            description="Add @pingpong/fetch to your project"
            href="/docs/fetch/installation"
          />
          <DocCard 
            title="Quick Start"
            description="Make your first HTTP request"
            href="/docs/fetch/quick-start"
          />
          <DocCard 
            title="Browser Usage"
            description="Use in browser applications and extensions"
            href="/docs/fetch/browser"
          />
          <DocCard 
            title="Node.js Usage"
            description="Use in Node.js applications with undici"
            href="/docs/fetch/node"
          />
          <DocCard 
            title="Configuration"
            description="Timeout, proxies, and custom headers"
            href="/docs/fetch/configuration"
          />
          <DocCard 
            title="Environment Detection"
            description="Automatic runtime environment detection"
            href="/docs/fetch/environment"
          />
          <DocCard 
            title="TypeScript Support"
            description="Full type definitions and IntelliSense"
            href="/docs/fetch/typescript"
          />
          <DocCard 
            title="API Reference"
            description="Complete API documentation"
            href="/docs/fetch/api-reference"
          />
        </div>

          <div className="bg-dark-surface border border-dark-border rounded-lg p-8 mb-8">
            <h2 className="text-2xl font-semibold mb-4 text-white flex items-center gap-2">
              <Code2 size={24} />
              Quick Start
            </h2>
            <div className="bg-gray-900 border border-gray-800 text-gray-100 rounded-lg p-6 mb-4">
              <pre className="text-sm overflow-x-auto">
<code>{`// Install the package
npm install @pingpong/fetch

// Import and use (works in both Node.js and Browser!)
import { HttpClient } from '@pingpong/fetch';

const client = new HttpClient({ 
  timeout: 5000 
});

// Simple GET request
const response = await client.get('https://api.example.com/users');
console.log(response.status, response.body);

// POST with JSON
const createResponse = await client.post('https://api.example.com/users', {
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: 'John Doe' })
});

console.log('Created:', createResponse.body);`}</code>
              </pre>
            </div>
          </div>

          <div className="bg-dark-surface border border-dark-border rounded-lg p-8 mb-8">
            <h2 className="text-2xl font-semibold mb-4 text-white">Features</h2>
            <ul className="space-y-3 text-gray-300">
              <li className="flex items-start gap-3">
                <span className="text-primary-400 mt-1">✓</span>
                <span><strong className="text-white">Universal:</strong> Works in both Node.js and browser environments</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-primary-400 mt-1">✓</span>
                <span><strong className="text-white">Fast:</strong> Uses undici in Node.js, native fetch in browsers</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-primary-400 mt-1">✓</span>
                <span><strong className="text-white">Automatic:</strong> Environment detection with zero configuration</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-primary-400 mt-1">✓</span>
                <span><strong className="text-white">Small:</strong> Minimal dependencies, tree-shakeable</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-primary-400 mt-1">✓</span>
                <span><strong className="text-white">Type-safe:</strong> Full TypeScript support with complete type definitions</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-primary-400 mt-1">✓</span>
                <span><strong className="text-white">Convenient:</strong> .get(), .post(), .put(), .delete(), .patch() methods</span>
              </li>
            </ul>
          </div>

          <div className="bg-dark-surface border border-dark-border rounded-lg p-8">
            <h2 className="text-2xl font-semibold mb-4 text-white">Bundler Configuration</h2>
            <p className="text-gray-300 mb-4">
              For browser builds, the library automatically uses the browser entry point via the <code className="text-primary-400">browser</code> field in package.json. Most modern bundlers (Vite, Webpack, Rollup) will automatically pick this up.
            </p>
            <div className="bg-gray-900 border border-gray-800 text-gray-100 rounded-lg p-6">
              <pre className="text-sm overflow-x-auto">
<code>{`// Vite (automatic, no config needed)
import { HttpClient } from '@pingpong/fetch';
// Automatically uses browser entry point

// Webpack (optional explicit alias)
resolve: {
  alias: {
    '@pingpong/fetch': '@pingpong/fetch/browser'
  }
}

// Explicit imports (if needed)
import { HttpClient } from '@pingpong/fetch/browser'; // Browser only
import { HttpClient } from '@pingpong/fetch/node';    // Node.js only`}</code>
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
