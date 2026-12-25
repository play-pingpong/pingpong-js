import { Link } from 'react-router-dom'
import { ArrowLeft, Terminal, Download } from 'lucide-react'

export default function CLIInstallation() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <Link to="/docs/cli" className="inline-flex items-center text-accent-purple hover:text-accent-purple/80 mb-12 font-semibold transition-all hover:gap-3 gap-2">
            <ArrowLeft size={20} />
            Back to CLI Docs
          </Link>

          <div className="mb-12 pb-8 border-b border-gray-700/50">
            <div className="inline-flex items-center gap-2 bg-accent-purple/10 border border-accent-purple/20 rounded-full px-4 py-2 mb-6">
              <Download className="text-accent-purple" size={18} />
              <span className="text-sm font-semibold text-gray-200">CLI Installation</span>
            </div>
            <h1 className="text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">CLI Installation</h1>
            <p className="text-xl lg:text-2xl text-gray-200 leading-relaxed">
              Install the PingPong CLI globally via npm and start testing APIs from your terminal.
            </p>
          </div>
          
          <div className="space-y-8 text-gray-300 text-lg leading-relaxed">
            <section>
              <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6">Prerequisites</h2>
              <ul className="mb-8 space-y-3 marker:text-accent-purple list-disc ml-6">
                <li>Node.js 18.x or 20.x</li>
                <li>npm or yarn package manager</li>
              </ul>
            </section>

            <section>
              <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6">Install via npm (Recommended)</h2>
              <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5 mb-6 font-mono text-base text-gray-200 overflow-x-auto">
                <pre><code>{`# Install globally
npm install -g @pingpong-js/cli

# Verify installation
pingpong --version

# The short alias also works
pp --version`}</code></pre>
              </div>
            </section>

            <section>
              <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6">Install from Source</h2>
              <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5 mb-6 font-mono text-base text-gray-200 overflow-x-auto">
                <pre><code>{`# Clone the repository
git clone https://github.com/play-pingpong/pingpong-js.git
cd pingpong-js

# Install dependencies
pnpm install

# Build the CLI and what it uses
pnpm build:packages

# Link globally
cd packages/cli
npm link

# Test it works
pingpong --version`}</code></pre>
              </div>
            </section>

            <section>
              <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6">Available Commands</h2>
              <div className="bg-dark-surface/30 backdrop-blur-sm border border-gray-700/50 rounded-xl p-8 mb-6 overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-700">
                      <th className="text-left py-3 px-3 text-gray-200 font-semibold">Command</th>
                      <th className="text-left py-3 px-3 text-gray-200 font-semibold">Description</th>
                    </tr>
                  </thead>
                  <tbody className="text-gray-300">
                    <tr className="border-b border-gray-800">
                      <td className="py-3 px-3"><code className="bg-gray-900/50 px-2 py-1 rounded text-accent-purple font-mono text-sm">pingpong</code> or <code className="bg-gray-900/50 px-2 py-1 rounded text-accent-purple font-mono text-sm">pp</code></td>
                      <td className="py-3 px-3">Base command (shows help)</td>
                    </tr>
                    <tr className="border-b border-gray-800">
                      <td className="py-3 px-3"><code className="bg-gray-900/50 px-2 py-1 rounded text-accent-purple font-mono text-sm">send</code></td>
                      <td className="py-3 px-3">Send HTTP requests</td>
                    </tr>
                    <tr className="border-b border-gray-800">
                      <td className="py-3 px-3"><code className="bg-gray-900/50 px-2 py-1 rounded text-accent-purple font-mono text-sm">load</code></td>
                      <td className="py-3 px-3">Run load tests on endpoints</td>
                    </tr>
                    <tr className="border-b border-gray-800">
                      <td className="py-3 px-3"><code className="bg-gray-900/50 px-2 py-1 rounded text-accent-purple font-mono text-sm">collection</code></td>
                      <td className="py-3 px-3">Manage request collections</td>
                    </tr>
                    <tr className="border-b border-gray-800">
                      <td className="py-3 px-3"><code className="bg-gray-900/50 px-2 py-1 rounded text-accent-purple font-mono text-sm">env</code></td>
                      <td className="py-3 px-3">Manage environments</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-3"><code className="bg-gray-900/50 px-2 py-1 rounded text-accent-purple font-mono text-sm">cookies</code></td>
                      <td className="py-3 px-3">Manage cookies</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <div className="bg-gradient-to-br from-accent-purple/10 to-primary-400/10 border border-accent-purple/30 rounded-xl p-8 mt-12 backdrop-blur-sm">
              <h3 className="text-xl font-bold text-white mb-3 flex items-center gap-2">
                ✨ Next Steps
              </h3>
              <p className="mb-4">Now that you have the CLI installed:</p>
              <ul className="space-y-3 marker:text-accent-purple list-disc ml-6">
                <li>📤 Learn how to <Link to="/docs/cli#send-command" className="text-accent-purple hover:text-accent-purple/80 font-semibold transition-colors">send requests</Link></li>
                <li>⚡ Try <Link to="/docs/cli#load-testing" className="text-accent-purple hover:text-accent-purple/80 font-semibold transition-colors">load testing</Link> your APIs</li>
                <li>📁 Create and manage <Link to="/docs/cli#collections" className="text-accent-purple hover:text-accent-purple/80 font-semibold transition-colors">collections</Link></li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
