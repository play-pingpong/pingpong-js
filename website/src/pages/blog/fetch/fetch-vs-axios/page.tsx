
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
              <h1 className="text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">Fetch vs Axios: Choosing the Right HTTP Client</h1>
              <div className="flex items-center gap-6 text-gray-400 text-sm">
                <span className="flex items-center gap-2">
                  <Calendar size={18} />
                  November 6, 2025
                </span>
                <span className="flex items-center gap-2">
                  <User size={18} />
                  Dev Team
                </span>
              </div>
            </div>

            <div className="space-y-6 text-gray-300 text-lg leading-relaxed">
              <p className="text-xl lg:text-2xl leading-relaxed text-gray-200">
                Choosing an HTTP client is an important decision. Let's compare @0xpingpong/fetch with axios and help you pick the right tool for your project.
              </p>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Quick Comparison</h2>
              <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-700">
                      <th className="text-left py-3 px-3 text-gray-200">Feature</th>
                      <th className="text-left py-3 px-3 text-gray-200">@0xpingpong/fetch</th>
                      <th className="text-left py-3 px-3 text-gray-200">axios</th>
                    </tr>
                  </thead>
                  <tbody className="text-gray-300">
                    <tr className="border-b border-gray-800">
                      <td className="py-3 px-3">Universal (Node + Browser)</td>
                      <td className="py-3 px-3">✅</td>
                      <td className="py-3 px-3">✅</td>
                    </tr>
                    <tr className="border-b border-gray-800">
                      <td className="py-3 px-3">Bundle Size</td>
                      <td className="py-3 px-3">15KB</td>
                      <td className="py-3 px-3">50KB</td>
                    </tr>
                    <tr className="border-b border-gray-800">
                      <td className="py-3 px-3">Retry Logic</td>
                      <td className="py-3 px-3">✅ Built-in</td>
                      <td className="py-3 px-3">❌ Manual</td>
                    </tr>
                    <tr className="border-b border-gray-800">
                      <td className="py-3 px-3">Interceptors</td>
                      <td className="py-3 px-3">❌</td>
                      <td className="py-3 px-3">✅</td>
                    </tr>
                    <tr className="border-b border-gray-800">
                      <td className="py-3 px-3">TypeScript</td>
                      <td className="py-3 px-3">✅ Full</td>
                      <td className="py-3 px-3">✅ Full</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-3">Performance (Node.js)</td>
                      <td className="py-3 px-3">⚡⚡⚡ (undici)</td>
                      <td className="py-3 px-3">⚡⚡</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Use @0xpingpong/fetch if you...</h2>
              <ul className="space-y-3 ml-6 list-disc marker:text-accent-emerald">
                <li>Need a universal client for isomorphic applications</li>
                <li>Want to minimize bundle size</li>
                <li>Need built-in retry logic</li>
                <li>Prefer zero configuration</li>
                <li>Want automatic environment detection</li>
              </ul>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Use axios if you...</h2>
              <ul className="space-y-3 ml-6 list-disc marker:text-accent-emerald">
                <li>Need request/response interceptors</li>
                <li>Want request transform pipelines</li>
                <li>Need advanced middleware system</li>
                <li>Are already using it (migration cost)</li>
              </ul>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Migration from axios</h2>
              <p>Switching from axios to @0xpingpong/fetch is straightforward:</p>
              <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5 font-mono text-base text-gray-200 overflow-x-auto space-y-3">
                <div>// Before: axios</div>
                <div>const {"{{"} data {"}"} = await axios.get('/users')</div>
                <div></div>
                <div>// After: @0xpingpong/fetch</div>
                <div>const response = await client.getJson('/users')</div>
              </div>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Real-World Scenario</h2>
              <p>
                You're building a Next.js app that needs API calls on both server and client. With @0xpingpong/fetch, you write the code once and it works everywhere. With axios, you might need conditional imports or separate implementations.
              </p>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Bottom Line</h2>
              <p>
                If you need a lightweight, universal HTTP client with automatic environment detection and built-in retry logic, @0xpingpong/fetch is an excellent choice. If you need advanced middleware and interceptors, axios might be better suited.
              </p>

              <div className="bg-gradient-to-br from-accent-emerald/10 to-accent-cyan/10 border border-accent-emerald/30 rounded-xl p-8 mt-12 backdrop-blur-sm">
                <p className="font-bold text-white text-xl mb-3">🎯 Recommendation</p>
                <p>
                  For new projects, especially universal applications, start with @0xpingpong/fetch. It's simpler, faster, and lighter.
                </p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  )
}
