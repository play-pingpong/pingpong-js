
import { Link } from 'react-router-dom'
import { Calendar, User, ArrowLeft, Terminal } from 'lucide-react'

export default function BlogPost() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <Link to="/blog/cli" className="inline-flex items-center text-accent-purple hover:text-accent-purple/80 mb-12 font-semibold transition-all hover:gap-3 gap-2">
            <ArrowLeft size={20} />
            Back to Blog
          </Link>

          <article className="prose prose-invert max-w-none">
            <div className="mb-12 pb-8 border-b border-gray-700/50">
              <div className="inline-flex items-center gap-2 bg-accent-purple/10 border border-accent-purple/20 rounded-full px-4 py-2 mb-6">
                <Terminal className="text-accent-purple" size={18} />
                <span className="text-sm font-semibold text-gray-200">CLI Tool</span>
              </div>
              <h1 className="text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">Getting Started with PingPong CLI</h1>
              <div className="flex items-center gap-6 text-gray-400 text-sm">
                <span className="flex items-center gap-2">
                  <Calendar size={18} />
                  November 14, 2025
                </span>
                <span className="flex items-center gap-2">
                  <User size={18} />
                  CLI Team
                </span>
              </div>
            </div>

            <div className="space-y-6 text-gray-300 text-lg leading-relaxed">
              <p className="text-xl lg:text-2xl leading-relaxed text-gray-200">
                Ready to test APIs from your terminal? PingPong CLI is a fast, beautiful alternative to curl and Postman CLI. Let's get you started.
              </p>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Installation</h2>
              <p>Install globally via npm:</p>
              <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5 font-mono text-base text-gray-200">
                <div>npm install -g @0xpingpong/cli</div>
              </div>
              <p>Verify installation:</p>
              <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5 font-mono text-base text-gray-200">
                <div>pingpong --version</div>
              </div>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Your First Request</h2>
              <p>Send a GET request to https://api.mockly.codes/users:</p>
              <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5 font-mono text-base text-gray-200">
                <div>pingpong send GET https://api.mockly.codes/users</div>
              </div>
              <p className="text-sm text-gray-400">You'll see a beautiful formatted response with status code, response time, and parsed JSON.</p>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Common Commands</h2>
              <ul className="space-y-3 ml-6 list-disc marker:text-accent-purple">
                <li><code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-purple font-mono text-sm">pingpong send GET &lt;url&gt;</code> – Send GET request</li>
                <li><code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-purple font-mono text-sm">pingpong send POST &lt;url&gt; -d &apos;{'{}'}&apos;</code> – Send POST with JSON</li>
                <li><code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-purple font-mono text-sm">pingpong request</code> – Interactive mode</li>
                <li><code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-purple font-mono text-sm">pingpong history</code> – View request history</li>
              </ul>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Adding Headers</h2>
              <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5 font-mono text-base text-gray-200">
                <div>pingpong send POST https://api.mockly.codes/users \</div>
                <div>  -H "Authorization: Bearer token123" \</div>
                <div>  -d '{{"name":"John"}}'</div>
              </div>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Request History</h2>
              <p>
                All requests are saved automatically. View them with <code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-purple font-mono text-sm">pingpong history</code>. Quickly repeat a request from your history.
              </p>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Next Steps</h2>
              <ul className="space-y-3 ml-6 list-disc marker:text-accent-purple">
                <li>Learn about <Link to="/docs/cli#collections" className="text-accent-purple hover:text-accent-purple/80 font-semibold transition-colors">Collections</Link> for organizing requests</li>
                <li>Set up <Link to="/docs/cli#environments" className="text-accent-purple hover:text-accent-purple/80 font-semibold transition-colors">Environments</Link> for different API servers</li>
                <li>Explore <Link to="/docs/cli#load-testing" className="text-accent-purple hover:text-accent-purple/80 font-semibold transition-colors">Load Testing</Link> for performance testing</li>
              </ul>

              <div className="bg-gradient-to-br from-accent-purple/10 to-primary-400/10 border border-accent-purple/30 rounded-xl p-8 mt-12 backdrop-blur-sm">
                <p className="font-bold text-white text-xl mb-3">💡 Tip: Interactive Mode</p>
                <p>
                  Try <code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-purple font-mono text-sm">pingpong request</code> for guided prompts to build requests. Great for learning!
                </p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  )
}

