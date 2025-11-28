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
              <h1 className="text-4xl font-bold text-white mb-4">Fetch vs Axios: Choosing the Right HTTP Client</h1>
              <div className="flex items-center gap-6 text-gray-400">
                <span className="flex items-center gap-2">
                  <Calendar size={16} />
                  November 6, 2025
                </span>
                <span className="flex items-center gap-2">
                  <User size={16} />
                  Dev Team
                </span>
              </div>
            </div>

            <div className="space-y-6 text-gray-300">
              <p className="text-xl leading-relaxed">
                Choosing an HTTP client is an important decision. Let's compare @pingpong/fetch with axios and help you pick the right tool for your project.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Quick Comparison</h2>
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 text-sm overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-700">
                      <th className="text-left py-2 px-2 text-gray-300">Feature</th>
                      <th className="text-left py-2 px-2 text-gray-300">@pingpong/fetch</th>
                      <th className="text-left py-2 px-2 text-gray-300">axios</th>
                    </tr>
                  </thead>
                  <tbody className="text-gray-400">
                    <tr className="border-b border-gray-800">
                      <td className="py-2 px-2">Universal (Node + Browser)</td>
                      <td className="py-2 px-2">✅</td>
                      <td className="py-2 px-2">✅</td>
                    </tr>
                    <tr className="border-b border-gray-800">
                      <td className="py-2 px-2">Bundle Size</td>
                      <td className="py-2 px-2">15KB</td>
                      <td className="py-2 px-2">50KB</td>
                    </tr>
                    <tr className="border-b border-gray-800">
                      <td className="py-2 px-2">Retry Logic</td>
                      <td className="py-2 px-2">✅ Built-in</td>
                      <td className="py-2 px-2">❌ Manual</td>
                    </tr>
                    <tr className="border-b border-gray-800">
                      <td className="py-2 px-2">Interceptors</td>
                      <td className="py-2 px-2">❌</td>
                      <td className="py-2 px-2">✅</td>
                    </tr>
                    <tr className="border-b border-gray-800">
                      <td className="py-2 px-2">TypeScript</td>
                      <td className="py-2 px-2">✅ Full</td>
                      <td className="py-2 px-2">✅ Full</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-2">Performance (Node.js)</td>
                      <td className="py-2 px-2">⚡⚡⚡ (undici)</td>
                      <td className="py-2 px-2">⚡⚡</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Use @pingpong/fetch if you...</h2>
              <ul className="space-y-2 ml-6 list-disc">
                <li>Need a universal client for isomorphic applications</li>
                <li>Want to minimize bundle size</li>
                <li>Need built-in retry logic</li>
                <li>Prefer zero configuration</li>
                <li>Want automatic environment detection</li>
              </ul>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Use axios if you...</h2>
              <ul className="space-y-2 ml-6 list-disc">
                <li>Need request/response interceptors</li>
                <li>Want request transform pipelines</li>
                <li>Need advanced middleware system</li>
                <li>Are already using it (migration cost)</li>
              </ul>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Migration from axios</h2>
              <p>Switching from axios to @pingpong/fetch is straightforward:</p>
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 font-mono text-sm text-gray-300 overflow-x-auto space-y-3">
                <div>// Before: axios</div>
                <div>const {"{{"} data {"}"} = await axios.get('/users')</div>
                <div></div>
                <div>// After: @pingpong/fetch</div>
                <div>const response = await client.getJson('/users')</div>
              </div>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Real-World Scenario</h2>
              <p>
                You're building a Next.js app that needs API calls on both server and client. With @pingpong/fetch, you write the code once and it works everywhere. With axios, you might need conditional imports or separate implementations.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Bottom Line</h2>
              <p>
                If you need a lightweight, universal HTTP client with automatic environment detection and built-in retry logic, @pingpong/fetch is an excellent choice. If you need advanced middleware and interceptors, axios might be better suited.
              </p>

              <div className="bg-primary-900/20 border-l-4 border-primary-500 p-6 rounded mt-8">
                <p className="font-semibold text-white mb-2">🎯 Recommendation</p>
                <p className="text-sm">
                  For new projects, especially universal applications, start with @pingpong/fetch. It's simpler, faster, and lighter.
                </p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  )
}

