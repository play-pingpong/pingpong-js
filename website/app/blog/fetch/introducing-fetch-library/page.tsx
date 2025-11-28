'use client'

import Link from 'next/link'
import { Calendar, User, ArrowLeft } from 'lucide-react'

export default function BlogPost() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-3xl mx-auto">
          <Link href="/blog/fetch" className="inline-flex items-center text-primary-400 hover:text-primary-300 mb-8">
            <ArrowLeft size={20} className="mr-2" />
            Back to Blog
          </Link>

          <article className="prose prose-invert max-w-none">
            <div className="mb-8 border-b border-dark-border pb-8">
              <h1 className="text-4xl font-bold text-white mb-4">Universal HTTP Client: Introducing @pingpong/fetch</h1>
              <div className="flex items-center gap-6 text-gray-400">
                <span className="flex items-center gap-2">
                  <Calendar size={16} />
                  November 12, 2025
                </span>
                <span className="flex items-center gap-2">
                  <User size={16} />
                  Fetch Team
                </span>
              </div>
            </div>

            <div className="space-y-6 text-gray-300">
              <p className="text-xl leading-relaxed">
                We're excited to announce @pingpong/fetch – a lightweight, universal HTTP client that works seamlessly in Node.js and browsers with automatic environment detection.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">The Problem</h2>
              <p>
                Building universal applications is hard. You need different HTTP clients for browser and Node.js. Conditional imports. Separate implementations. Configuration management for both environments.
              </p>
              <p>
                We built @pingpong/fetch to solve this. One client. One API. Works everywhere.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Key Features</h2>
              <ul className="space-y-3 ml-6 list-disc">
                <li><strong>Universal:</strong> Node.js and browser with same API</li>
                <li><strong>Automatic Detection:</strong> No configuration needed</li>
                <li><strong>Fast:</strong> Uses undici in Node.js, native fetch in browsers</li>
                <li><strong>TypeScript:</strong> Full type support with strict mode</li>
                <li><strong>Lightweight:</strong> 15KB, minimal dependencies</li>
                <li><strong>Retry Logic:</strong> Built-in exponential backoff</li>
                <li><strong>Streaming:</strong> Support for large file transfers</li>
                <li><strong>AbortSignal:</strong> Cancel requests with standard API</li>
              </ul>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Quick Example</h2>
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 font-mono text-sm text-gray-300 overflow-x-auto">
                <div>// Works in Node.js and browser!</div>
                <div>import {"{{"} HttpClient {"}"} from '@pingpong/fetch'</div>
                <div></div>
                <div>const client = new HttpClient()</div>
                <div>const response = await client.get('https://api.mockly.codes/users')</div>
                <div>const data = client.json(response)</div>
              </div>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Perfect For</h2>
              <ul className="space-y-2 ml-6 list-disc">
                <li>Isomorphic applications</li>
                <li>Server-side rendering (SSR)</li>
                <li>Full-stack JavaScript applications</li>
                <li>Universal npm packages</li>
                <li>Backend services</li>
                <li>Browser applications</li>
              </ul>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Automatic Environment Detection</h2>
              <p>
                No need to check if you're in Node.js or browser. @pingpong/fetch automatically detects your environment and uses the optimal implementation.
              </p>
              <ul className="space-y-2 ml-6 list-disc">
                <li><strong>Node.js:</strong> Uses undici for high performance</li>
                <li><strong>Browser:</strong> Uses native fetch API</li>
                <li><strong>Same API:</strong> You never know the difference</li>
              </ul>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Comparison</h2>
              <p>How does @pingpong/fetch compare to alternatives?</p>
              <ul className="space-y-2 ml-6 list-disc">
                <li><strong>vs axios:</strong> Lighter, universal, automatic env detection</li>
                <li><strong>vs fetch API:</strong> Works in Node.js, built-in retry logic, timeout support</li>
                <li><strong>vs node-fetch:</strong> Works in browser too, uses faster undici</li>
              </ul>

              <div className="bg-primary-900/20 border-l-4 border-primary-500 p-6 rounded mt-8">
                <p className="font-semibold text-white mb-2">🚀 Getting Started</p>
                <p className="text-sm mb-3">
                  Install with <code className="bg-gray-900 px-2 py-1 rounded text-primary-300 text-xs">npm install @pingpong/fetch</code>
                </p>
                <Link href="/products/fetch" className="text-primary-400 hover:text-primary-300 font-semibold">
                  Learn more about Fetch →
                </Link>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  )
}

