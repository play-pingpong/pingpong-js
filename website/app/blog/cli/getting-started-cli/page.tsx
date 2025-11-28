'use client'

import Link from 'next/link'
import { Calendar, User, ArrowLeft } from 'lucide-react'

export default function BlogPost() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-3xl mx-auto">
          <Link href="/blog/cli" className="inline-flex items-center text-primary-400 hover:text-primary-300 mb-8">
            <ArrowLeft size={20} className="mr-2" />
            Back to Blog
          </Link>

          <article className="prose prose-invert max-w-none">
            <div className="mb-8 border-b border-dark-border pb-8">
              <h1 className="text-4xl font-bold text-white mb-4">Getting Started with PingPong CLI</h1>
              <div className="flex items-center gap-6 text-gray-400">
                <span className="flex items-center gap-2">
                  <Calendar size={16} />
                  November 14, 2025
                </span>
                <span className="flex items-center gap-2">
                  <User size={16} />
                  CLI Team
                </span>
              </div>
            </div>

            <div className="space-y-6 text-gray-300">
              <p className="text-xl leading-relaxed">
                Ready to test APIs from your terminal? PingPong CLI is a fast, beautiful alternative to curl and Postman CLI. Let's get you started.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Installation</h2>
              <p>Install globally via npm:</p>
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 font-mono text-sm text-gray-300">
                <div>npm install -g @pingpong/cli</div>
              </div>
              <p>Verify installation:</p>
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 font-mono text-sm text-gray-300">
                <div>pingpong --version</div>
              </div>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Your First Request</h2>
              <p>Send a GET request to https://api.mockly.codes/users:</p>
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 font-mono text-sm text-gray-300">
                <div>pingpong send GET https://api.mockly.codes/users</div>
              </div>
              <p className="text-sm text-gray-400">You'll see a beautiful formatted response with status code, response time, and parsed JSON.</p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Common Commands</h2>
              <ul className="space-y-3 ml-6 list-disc">
                <li><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">pingpong send GET &lt;url&gt;</code> – Send GET request</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">pingpong send POST &lt;url&gt; -d &apos;{""{}} &apos;</code> – Send POST with JSON</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">pingpong request</code> – Interactive mode</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">pingpong history</code> – View request history</li>
              </ul>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Adding Headers</h2>
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 font-mono text-sm text-gray-300">
                <div>pingpong send POST https://api.mockly.codes/users \</div>
                <div>  -H "Authorization: Bearer token123" \</div>
                <div>  -d '{{"name":"John"}}'</div>
              </div>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Request History</h2>
              <p>
                All requests are saved automatically. View them with <code className="bg-gray-900 px-2 py-1 rounded text-primary-300">pingpong history</code>. Quickly repeat a request from your history.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Next Steps</h2>
              <ul className="space-y-2 ml-6 list-disc">
                <li>Learn about <Link href="/docs/cli#collections" className="text-primary-400 hover:text-primary-300">Collections</Link> for organizing requests</li>
                <li>Set up <Link href="/docs/cli#environments" className="text-primary-400 hover:text-primary-300">Environments</Link> for different API servers</li>
                <li>Explore <Link href="/docs/cli#load-testing" className="text-primary-400 hover:text-primary-300">Load Testing</Link> for performance testing</li>
              </ul>

              <div className="bg-primary-900/20 border-l-4 border-primary-500 p-6 rounded mt-8">
                <p className="font-semibold text-white mb-2">💡 Tip: Interactive Mode</p>
                <p className="text-sm">
                  Try <code className="bg-gray-900 px-2 py-1 rounded text-primary-300 text-xs">pingpong request</code> for guided prompts to build requests. Great for learning!
                </p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  )
}

