'use client'

import Link from 'next/link'
import { Globe, Check, ArrowRight, Download, Zap } from 'lucide-react'

export default function FetchProduct() {
  return (
    <div className="bg-dark-bg min-h-screen">
      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-6">
            <Globe size={40} className="text-primary-400" />
            <h1 className="text-5xl font-bold text-white">Fetch Library</h1>
          </div>
          <p className="text-2xl text-gray-300 mb-8">
            Universal HTTP client that works seamlessly in Node.js and browsers. Fast, type-safe, and with automatic environment detection.
          </p>
          
          <div className="flex flex-wrap gap-4">
            <Link 
              href="/products/fetch#quick-start"
              className="bg-primary-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-primary-700 transition flex items-center gap-2"
            >
              Get Started <ArrowRight size={20} />
            </Link>
            <Link 
              href="/docs/fetch#installation"
              className="bg-dark-surface text-white px-8 py-3 rounded-lg font-semibold border-2 border-primary-600 hover:bg-dark-surface/80 transition flex items-center gap-2"
            >
              <Download size={20} /> Install Now
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16 bg-dark-surface/30">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-white mb-12">Key Features</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-3 mb-4">
                <Check className="text-primary-400 flex-shrink-0 mt-1" size={24} />
                <div>
                  <h3 className="text-xl font-semibold text-white">Universal</h3>
                  <p className="text-gray-300 mt-2">Works in both Node.js and browsers with single API</p>
                </div>
              </div>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-3 mb-4">
                <Check className="text-primary-400 flex-shrink-0 mt-1" size={24} />
                <div>
                  <h3 className="text-xl font-semibold text-white">Type-Safe</h3>
                  <p className="text-gray-300 mt-2">Full TypeScript support with complete type definitions</p>
                </div>
              </div>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-3 mb-4">
                <Check className="text-primary-400 flex-shrink-0 mt-1" size={24} />
                <div>
                  <h3 className="text-xl font-semibold text-white">Lightweight</h3>
                  <p className="text-gray-300 mt-2">Minimal dependencies and fast performance</p>
                </div>
              </div>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-3 mb-4">
                <Check className="text-primary-400 flex-shrink-0 mt-1" size={24} />
                <div>
                  <h3 className="text-xl font-semibold text-white">Auto-Detection</h3>
                  <p className="text-gray-300 mt-2">Automatically detect and use optimal implementation</p>
                </div>
              </div>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-3 mb-4">
                <Check className="text-primary-400 flex-shrink-0 mt-1" size={24} />
                <div>
                  <h3 className="text-xl font-semibold text-white">Retry Logic</h3>
                  <p className="text-gray-300 mt-2">Built-in exponential backoff and retry configuration</p>
                </div>
              </div>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-3 mb-4">
                <Check className="text-primary-400 flex-shrink-0 mt-1" size={24} />
                <div>
                  <h3 className="text-xl font-semibold text-white">Streaming Support</h3>
                  <p className="text-gray-300 mt-2">Handle large responses with streaming</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Start */}
      <section id="quick-start" className="container mx-auto px-4 py-16 scroll-mt-20">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-white mb-8">Quick Start</h2>
          
          <div className="space-y-8">
            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-4">
                <div className="bg-primary-600 text-white rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0 font-bold">1</div>
                <div>
                  <h3 className="text-xl font-semibold text-white mb-2">Install the Package</h3>
                  <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
                    <code className="text-gray-300 text-sm">npm install @pingpong/fetch</code>
                  </div>
                  <Link 
                    href="/docs/fetch#installation"
                    className="text-primary-400 hover:text-primary-300 font-semibold flex items-center gap-2 w-fit"
                  >
                    View Installation Guide <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-4">
                <div className="bg-primary-600 text-white rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0 font-bold">2</div>
                <div>
                  <h3 className="text-xl font-semibold text-white mb-2">Create a Client</h3>
                  <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
                    <code className="text-gray-300 text-sm">{`import { HttpClient } from '@pingpong/fetch';
const client = new HttpClient();`}</code>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-4">
                <div className="bg-primary-600 text-white rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0 font-bold">3</div>
                <div>
                  <h3 className="text-xl font-semibold text-white mb-2">Make Your First Request</h3>
                  <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
                    <code className="text-gray-300 text-sm">{`const response = await client.getJson(
  'https://api.mockly.codes/users'
);`}</code>
                  </div>
                  <Link 
                    href="/docs/fetch#quick-start"
                    className="text-primary-400 hover:text-primary-300 font-semibold flex items-center gap-2 w-fit"
                  >
                    Learn More <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-4">
                <div className="bg-primary-600 text-white rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0 font-bold">4</div>
                <div>
                  <h3 className="text-xl font-semibold text-white mb-2">Configure & Customize</h3>
                  <p className="text-gray-300 mb-4">Add retry logic, headers, base URL, and more</p>
                  <Link 
                    href="/docs/fetch#api-reference"
                    className="text-primary-400 hover:text-primary-300 font-semibold flex items-center gap-2 w-fit"
                  >
                    View API Reference <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Environment Comparison */}
      <section className="container mx-auto px-4 py-16 bg-dark-surface/30">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-white mb-8">Works Everywhere</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-3">Node.js</h3>
              <p className="text-gray-300 mb-4">Uses undici for fast, optimized performance</p>
              <code className="text-gray-300 text-sm bg-gray-900 p-2 rounded block">
                {`npm install @pingpong/fetch`}
              </code>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-3">Browser</h3>
              <p className="text-gray-300 mb-4">Uses native fetch API with polyfills</p>
              <code className="text-gray-300 text-sm bg-gray-900 p-2 rounded block">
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
            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-3">Server-Side Applications</h3>
              <p className="text-gray-300">Build backend services with reliable HTTP client</p>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-3">Web Applications</h3>
              <p className="text-gray-300">Use the same library in React, Vue, or any frontend framework</p>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-3">Full-Stack Projects</h3>
              <p className="text-gray-300">Unified HTTP client across your entire stack</p>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-3">Isomorphic Applications</h3>
              <p className="text-gray-300">Code that runs on both client and server seamlessly</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-16 bg-dark-surface/30">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-6">Start Using Fetch Today</h2>
          <p className="text-xl text-gray-300 mb-8">A universal HTTP client that works everywhere</p>
          
          <div className="flex flex-wrap gap-4 justify-center">
            <Link 
              href="/docs/fetch#installation"
              className="bg-primary-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-primary-700 transition flex items-center gap-2"
            >
              <Download size={20} /> Install Package
            </Link>
            <Link 
              href="/docs/fetch"
              className="bg-dark-surface text-white px-8 py-3 rounded-lg font-semibold border-2 border-primary-600 hover:bg-dark-surface/80 transition flex items-center gap-2"
            >
              <Zap size={20} /> View Full Documentation
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

