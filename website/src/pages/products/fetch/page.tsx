
import { Link } from 'react-router-dom'
import { Code2, ArrowRight, Download, Zap } from 'lucide-react'

export default function FetchProduct() {
  return (
    <div className="bg-dark-bg min-h-screen">
      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-6">
            <Code2 size={40} className="text-primary-400" />
            <h1 className="text-4xl font-bold text-white">Fetch Library</h1>
          </div>
          <p className="text-xl text-gray-300 mb-8">
            Universal HTTP client that works seamlessly in Node.js and browsers. Fast, type-safe, and with automatic environment detection.
          </p>
          
          <div className="flex flex-wrap gap-4">
            <Link 
              href="/products/fetch#quick-start"
              className="bg-primary-400 text-dark-bg px-8 py-3 rounded-full font-semibold hover:shadow-lg hover:shadow-primary-400/40 transition flex items-center gap-2"
            >
              Get Started <ArrowRight size={20} />
            </Link>
            <Link 
              href="/docs/fetch#installation"
              className="bg-dark-surface text-white px-8 py-3 rounded-full font-semibold border border-dark-border hover:border-primary-400 transition flex items-center gap-2"
            >
              <Download size={20} /> Install Now
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-white mb-12">Key Features</h2>
          <div className="grid md:grid-cols-2 gap-6 space-y-6">
            <div className="pl-6 border-l-4 border-primary-400 hover:border-primary-400/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">Universal</h3>
              <p className="text-gray-300 text-sm">Works in both Node.js and browsers with single API</p>
            </div>

            <div className="pl-6 border-l-4 border-accent-cyan hover:border-accent-cyan/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">Type-Safe</h3>
              <p className="text-gray-300 text-sm">Full TypeScript support with complete type definitions</p>
            </div>

            <div className="pl-6 border-l-4 border-accent-purple hover:border-accent-purple/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">Lightweight</h3>
              <p className="text-gray-300 text-sm">Minimal dependencies and fast performance</p>
            </div>

            <div className="pl-6 border-l-4 border-primary-400 hover:border-primary-400/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">Auto-Detection</h3>
              <p className="text-gray-300 text-sm">Automatically detect and use optimal implementation</p>
            </div>

            <div className="pl-6 border-l-4 border-accent-cyan hover:border-accent-cyan/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">Retry Logic</h3>
              <p className="text-gray-300 text-sm">Built-in exponential backoff and retry configuration</p>
            </div>

            <div className="pl-6 border-l-4 border-accent-purple hover:border-accent-purple/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">Streaming Support</h3>
              <p className="text-gray-300 text-sm">Handle large responses with streaming</p>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Start */}
      <section id="quick-start" className="container mx-auto px-4 py-16 scroll-mt-20">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-white mb-8">Quick Start</h2>
          
          <div className="space-y-6">
            <div className="pl-6 border-l-4 border-primary-400">
              <div className="flex items-start gap-4">
                <div className="bg-primary-400 text-dark-bg rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0 font-bold text-sm">1</div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white mb-2">Install the Package</h3>
                  <div className="bg-dark-surface border border-dark-border rounded-lg p-3 mb-3">
                    <code className="text-gray-300 text-sm">npm install @pingpong/fetch</code>
                  </div>
                  <Link 
                    href="/docs/fetch#installation"
                    className="text-primary-400 hover:text-primary-300 font-semibold text-sm transition"
                  >
                    View Installation Guide →
                  </Link>
                </div>
              </div>
            </div>

            <div className="pl-6 border-l-4 border-accent-cyan">
              <div className="flex items-start gap-4">
                <div className="bg-accent-cyan text-dark-bg rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0 font-bold text-sm">2</div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white mb-2">Create a Client</h3>
                  <div className="bg-dark-surface border border-dark-border rounded-lg p-3">
                    <code className="text-gray-300 text-sm">{`import { HttpClient } from '@pingpong/fetch';
const client = new HttpClient();`}</code>
                  </div>
                </div>
              </div>
            </div>

            <div className="pl-6 border-l-4 border-accent-purple">
              <div className="flex items-start gap-4">
                <div className="bg-accent-purple text-white rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0 font-bold text-sm">3</div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white mb-2">Make Your First Request</h3>
                  <div className="bg-dark-surface border border-dark-border rounded-lg p-3 mb-3">
                    <code className="text-gray-300 text-sm">{`const response = await client.get(
  'https://api.mockly.codes/users'
);`}</code>
                  </div>
                  <Link 
                    href="/docs/fetch#quick-start"
                    className="text-accent-purple hover:text-accent-purple/80 font-semibold text-sm transition"
                  >
                    Learn More →
                  </Link>
                </div>
              </div>
            </div>

            <div className="pl-6 border-l-4 border-primary-400">
              <div className="flex items-start gap-4">
                <div className="bg-primary-400 text-dark-bg rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0 font-bold text-sm">4</div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white mb-2">Configure & Customize</h3>
                  <p className="text-gray-300 text-sm mb-3">Add retry logic, headers, base URL, and more</p>
                  <Link 
                    href="/docs/fetch#api-reference"
                    className="text-primary-400 hover:text-primary-300 font-semibold text-sm transition"
                  >
                    View API Reference →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Environment Comparison */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-white mb-8">Works Everywhere</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="pl-6 border-l-4 border-accent-cyan hover:border-accent-cyan/60 transition">
              <h3 className="text-lg font-semibold text-white mb-3">Node.js</h3>
              <p className="text-gray-300 text-sm mb-4">Uses undici for fast, optimized performance</p>
              <code className="text-gray-300 text-sm bg-dark-surface p-2 rounded block border border-dark-border">
                {`npm install @pingpong/fetch`}
              </code>
            </div>

            <div className="pl-6 border-l-4 border-primary-400 hover:border-primary-400/60 transition">
              <h3 className="text-lg font-semibold text-white mb-3">Browser</h3>
              <p className="text-gray-300 text-sm mb-4">Uses native fetch API with polyfills</p>
              <code className="text-gray-300 text-sm bg-dark-surface p-2 rounded block border border-dark-border">
                {`import from '@pingpong/fetch'`}
              </code>
            </div>
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-white mb-8">Perfect For</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="pl-6 border-l-4 border-primary-400 hover:border-primary-400/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">Server-Side Applications</h3>
              <p className="text-gray-300 text-sm">Build backend services with reliable HTTP client</p>
            </div>

            <div className="pl-6 border-l-4 border-accent-cyan hover:border-accent-cyan/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">Web Applications</h3>
              <p className="text-gray-300 text-sm">Use the same library in React, Vue, or any frontend framework</p>
            </div>

            <div className="pl-6 border-l-4 border-accent-purple hover:border-accent-purple/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">Full-Stack Projects</h3>
              <p className="text-gray-300 text-sm">Unified HTTP client across your entire stack</p>
            </div>

            <div className="pl-6 border-l-4 border-primary-400 hover:border-primary-400/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">Isomorphic Applications</h3>
              <p className="text-gray-300 text-sm">Code that runs on both client and server seamlessly</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-16 border-t border-dark-border">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-6">Start Using Fetch Today</h2>
          <p className="text-gray-300 mb-8">A universal HTTP client that works everywhere</p>
          
          <div className="flex flex-wrap gap-4 justify-center">
            <Link 
              href="/docs/fetch#installation"
              className="bg-primary-400 text-dark-bg px-8 py-3 rounded-full font-semibold hover:shadow-lg hover:shadow-primary-400/40 transition flex items-center gap-2"
            >
              <Download size={20} /> Install Package
            </Link>
            <Link 
              href="/docs/fetch"
              className="bg-dark-surface text-white px-8 py-3 rounded-full font-semibold border border-dark-border hover:border-primary-400 transition flex items-center gap-2"
            >
              <Zap size={20} /> View Documentation
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
