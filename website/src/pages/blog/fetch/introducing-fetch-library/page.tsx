
import { Link } from 'react-router-dom'
import { Calendar, User, ArrowLeft, Code2 } from 'lucide-react'

export default function BlogPost() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <Link to="/blog/fetch" className="inline-flex items-center text-accent-emerald hover:text-accent-emerald/80 mb-12 font-semibold transition-all hover:gap-3 gap-2">
            <ArrowLeft size={20} />
            Back to Blog
          </Link>

          <article className="prose prose-invert max-w-none">
            <div className="mb-12 pb-8 border-b border-gray-700/50">
              <div className="inline-flex items-center gap-2 bg-accent-emerald/10 border border-accent-emerald/20 rounded-full px-4 py-2 mb-6">
                <Code2 className="text-accent-emerald" size={18} />
                <span className="text-sm font-semibold text-gray-200">Fetch Library</span>
              </div>
              <h1 className="text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">Universal HTTP Client: Introducing @0xpingpong/fetch</h1>
              <div className="flex items-center gap-6 text-gray-400 text-sm">
                <span className="flex items-center gap-2">
                  <Calendar size={18} />
                  November 12, 2025
                </span>
                <span className="flex items-center gap-2">
                  <User size={18} />
                  Fetch Team
                </span>
              </div>
            </div>

            <div className="space-y-6 text-gray-300 text-lg leading-relaxed">
              <p className="text-xl lg:text-2xl leading-relaxed text-gray-200">
                We're excited to announce @0xpingpong/fetch – a lightweight, universal HTTP client that works seamlessly in Node.js and browsers with automatic environment detection.
              </p>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">The Problem</h2>
              <p>
                Building universal applications is hard. You need different HTTP clients for browser and Node.js. Conditional imports. Separate implementations. Configuration management for both environments.
              </p>
              <p>
                We built @0xpingpong/fetch to solve this. One client. One API. Works everywhere.
              </p>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Key Features</h2>
              <ul className="space-y-3 ml-6 list-disc marker:text-accent-emerald">
                <li><strong className="text-white">Universal:</strong> Node.js and browser with same API</li>
                <li><strong className="text-white">Automatic Detection:</strong> No configuration needed</li>
                <li><strong className="text-white">Fast:</strong> Uses undici in Node.js, native fetch in browsers</li>
                <li><strong className="text-white">TypeScript:</strong> Full type support with strict mode</li>
                <li><strong className="text-white">Lightweight:</strong> 15KB, minimal dependencies</li>
                <li><strong className="text-white">Retry Logic:</strong> Built-in exponential backoff</li>
                <li><strong className="text-white">Streaming:</strong> Support for large file transfers</li>
                <li><strong className="text-white">AbortSignal:</strong> Cancel requests with standard API</li>
              </ul>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Quick Example</h2>
              <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5 font-mono text-base text-gray-200 overflow-x-auto">
                <div>// Works in Node.js and browser!</div>
                <div>import {"{{"} HttpClient {"}"} from '@0xpingpong/fetch'</div>
                <div></div>
                <div>const client = new HttpClient()</div>
                <div>const response = await client.get('https://api.mockly.codes/users')</div>
                <div>const data = client.json(response)</div>
              </div>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Perfect For</h2>
              <ul className="space-y-3 ml-6 list-disc marker:text-accent-emerald">
                <li>Isomorphic applications</li>
                <li>Server-side rendering (SSR)</li>
                <li>Full-stack JavaScript applications</li>
                <li>Universal npm packages</li>
                <li>Backend services</li>
                <li>Browser applications</li>
              </ul>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Automatic Environment Detection</h2>
              <p>
                No need to check if you're in Node.js or browser. @0xpingpong/fetch automatically detects your environment and uses the optimal implementation.
              </p>
              <ul className="space-y-3 ml-6 list-disc marker:text-accent-emerald">
                <li><strong className="text-white">Node.js:</strong> Uses undici for high performance</li>
                <li><strong className="text-white">Browser:</strong> Uses native fetch API</li>
                <li><strong className="text-white">Same API:</strong> You never know the difference</li>
              </ul>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Comparison</h2>
              <p>How does @0xpingpong/fetch compare to alternatives?</p>
              <ul className="space-y-3 ml-6 list-disc marker:text-accent-emerald">
                <li><strong className="text-white">vs axios:</strong> Lighter, universal, automatic env detection</li>
                <li><strong className="text-white">vs fetch API:</strong> Works in Node.js, built-in retry logic, timeout support</li>
                <li><strong className="text-white">vs node-fetch:</strong> Works in browser too, uses faster undici</li>
              </ul>

              <div className="bg-gradient-to-br from-accent-emerald/10 to-accent-cyan/10 border border-accent-emerald/30 rounded-xl p-8 mt-12 backdrop-blur-sm">
                <p className="font-bold text-white text-xl mb-3">🚀 Getting Started</p>
                <p className="mb-4">
                  Install with <code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-emerald font-mono text-sm">npm install @0xpingpong/fetch</code>
                </p>
                <Link to="/products/fetch" className="text-accent-emerald hover:text-accent-emerald/80 font-semibold inline-flex items-center gap-2 transition-all hover:gap-3 text-lg">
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

