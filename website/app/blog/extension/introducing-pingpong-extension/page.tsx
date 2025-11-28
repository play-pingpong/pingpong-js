'use client'

import Link from 'next/link'
import { Calendar, User, ArrowLeft, Chrome } from 'lucide-react'

export default function BlogPost() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-3xl mx-auto">
          <Link href="/blog/extension" className="inline-flex items-center text-primary-400 hover:text-primary-300 mb-8">
            <ArrowLeft size={20} className="mr-2" />
            Back to Blog
          </Link>

          <article className="prose prose-invert max-w-none">
            <div className="mb-8 border-b border-dark-border pb-8">
              <h1 className="text-4xl font-bold text-white mb-4">Introducing PingPong Browser Extension</h1>
              <div className="flex items-center gap-6 text-gray-400">
                <span className="flex items-center gap-2">
                  <Calendar size={16} />
                  November 15, 2025
                </span>
                <span className="flex items-center gap-2">
                  <User size={16} />
                  PingPong Team
                </span>
              </div>
            </div>

            <div className="space-y-6 text-gray-300">
              <p className="text-xl leading-relaxed">
                We're thrilled to announce the release of PingPong Browser Extension – a powerful, beautiful API testing tool that works directly in your browser. Whether you're testing REST APIs, debugging webhooks, or exploring GraphQL endpoints, PingPong has you covered.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Why Another API Testing Tool?</h2>
              <p>
                Existing API testing tools are often bloated, require constant switching between applications, and don't integrate well with your browser workflow. We built PingPong to be different:
              </p>
              <ul className="space-y-2 ml-6 list-disc">
                <li><strong>Always Available</strong> – Never switch apps again. Test APIs right where you are</li>
                <li><strong>Privacy First</strong> – All data stays local. No cloud sync, no accounts required</li>
                <li><strong>Beautiful UI</strong> – Dark theme optimized for developers who spend hours testing APIs</li>
                <li><strong>Zero Setup</strong> – Install and start testing immediately</li>
              </ul>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Key Features</h2>
              <div className="bg-dark-surface border border-dark-border rounded-lg p-6 space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-white mb-2">📝 Request Builder</h3>
                  <p>Build requests with full control. Support for all HTTP methods, custom headers, JSON/form data, file uploads, and more.</p>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white mb-2">📁 Collections</h3>
                  <p>Organize your API requests into collections. Create folders, manage groups of related endpoints, and reuse requests.</p>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white mb-2">🔄 Environment Variables</h3>
                  <p>Manage multiple environments (dev, staging, prod) with variable substitution. Switch environments with a click.</p>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white mb-2">✅ Assertions</h3>
                  <p>Validate responses with powerful assertions. Check status codes, headers, body content, and response times.</p>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white mb-2">🍪 Cookie Management</h3>
                  <p>Automatic cookie handling across requests. Sessions, authentication tokens, and persistent cookies all handled.</p>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white mb-2">🔗 Request Chaining</h3>
                  <p>Extract values from responses and use them in subsequent requests. Perfect for workflows with dependencies.</p>
                </div>
              </div>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Getting Started</h2>
              <p>Installation is super simple:</p>
              <ol className="space-y-2 ml-6 list-decimal">
                <li>Go to <a href="https://chrome.google.com/webstore" target="_blank" className="text-primary-400 hover:text-primary-300">Chrome Web Store</a> or <a href="https://addons.mozilla.org" target="_blank" className="text-primary-400 hover:text-primary-300">Firefox Add-ons</a></li>
                <li>Search for "PingPong"</li>
                <li>Click "Add to Browser"</li>
                <li>Start testing!</li>
              </ol>

              <p className="pt-4">We've even included a pre-loaded demo collection with 100+ mock API endpoints from <a href="https://api.mockly.codes" target="_blank" className="text-primary-400 hover:text-primary-300">api.mockly.codes</a> so you can start testing immediately.</p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Browser Support</h2>
              <ul className="space-y-2 ml-6 list-disc">
                <li><strong>Chrome:</strong> Chrome 88+, Edge, Brave, and all Chromium-based browsers</li>
                <li><strong>Firefox:</strong> Firefox 91+</li>
              </ul>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">What's Next?</h2>
              <p>
                We have an exciting roadmap ahead:
              </p>
              <ul className="space-y-2 ml-6 list-disc">
                <li>GraphQL support with intelligent query builder</li>
                <li>WebSocket testing</li>
                <li>Performance profiling and metrics</li>
                <li>Team collaboration features</li>
                <li>Integration with CI/CD pipelines</li>
              </ul>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">We Want Your Feedback</h2>
              <p>
                PingPong is open-source and community-driven. Found a bug? Have a feature request? Want to contribute? Visit us on <a href="https://github.com/0xdps/pingpong-extension" target="_blank" className="text-primary-400 hover:text-primary-300">GitHub</a> or reach out at dps.manit@gmail.com.
              </p>

              <div className="bg-primary-900/20 border-l-4 border-primary-500 p-6 rounded mt-8">
                <p className="font-semibold text-white mb-2">Ready to test your first API?</p>
                <Link href="/products/extension" className="text-primary-400 hover:text-primary-300 font-semibold inline-flex items-center gap-2">
                  Install PingPong Extension →
                </Link>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  )
}

