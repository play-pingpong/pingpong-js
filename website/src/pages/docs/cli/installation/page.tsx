import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

export default function CLIInstallation() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          <Link href="/docs/cli" className="inline-flex items-center text-primary-400 hover:text-primary-300 mb-8">
            <ArrowLeft size={20} className="mr-2" />
            Back to CLI Docs
          </Link>

          <h1 className="text-4xl font-bold text-white mb-6">CLI Installation</h1>
          
          <div className="prose prose-lg max-w-none">
            <p className="text-xl text-gray-300 mb-8">
              Install the PingPong CLI globally via npm and start testing APIs from your terminal.
            </p>

            <h2 className="text-2xl font-semibold text-white mb-4">Prerequisites</h2>
            <ul className="mb-8 text-gray-300 space-y-2">
              <li>Node.js 18.x or 20.x</li>
              <li>npm or yarn package manager</li>
            </ul>

            <h2 className="text-2xl font-semibold text-white mb-4">Install via npm (Recommended)</h2>
            <div className="bg-gray-900 border border-gray-800 text-gray-100 rounded-lg p-6 mb-8">
              <pre className="text-sm overflow-x-auto">
<code>{`# Install globally
npm install -g @pingpong/cli

# Verify installation
pingpong --version

# The short alias also works
pp --version`}</code>
              </pre>
            </div>

            <h2 className="text-2xl font-semibold text-white mb-4">Install from Source</h2>
            <div className="bg-gray-900 border border-gray-800 text-gray-100 rounded-lg p-6 mb-8">
              <pre className="text-sm overflow-x-auto">
<code>{`# Clone the repository
git clone https://github.com/0xdps/pingpong-extension.git
cd pingpong-extension

# Install dependencies
npm install

# Build the CLI
npm run build:cli

# Link globally
cd packages/cli
npm link

# Test it works
pingpong --version`}</code>
              </pre>
            </div>

            <h2 className="text-2xl font-semibold text-white mb-4">Available Commands</h2>
            <div className="bg-dark-surface border border-dark-border rounded-lg p-6 mb-8">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-dark-border">
                    <th className="text-left py-2 text-white font-semibold">Command</th>
                    <th className="text-left py-2 text-white font-semibold">Description</th>
                  </tr>
                </thead>
                <tbody className="text-sm text-gray-300">
                  <tr className="border-b border-dark-border">
                    <td className="py-3"><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">pingpong</code> or <code className="bg-gray-900 px-2 py-1 rounded text-primary-300">pp</code></td>
                    <td className="py-3">Base command (shows help)</td>
                  </tr>
                  <tr className="border-b border-dark-border">
                    <td className="py-3"><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">send</code></td>
                    <td className="py-3">Send HTTP requests</td>
                  </tr>
                  <tr className="border-b border-dark-border">
                    <td className="py-3"><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">load</code></td>
                    <td className="py-3">Run load tests on endpoints</td>
                  </tr>
                  <tr className="border-b border-dark-border">
                    <td className="py-3"><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">collection</code></td>
                    <td className="py-3">Manage request collections</td>
                  </tr>
                  <tr className="border-b border-dark-border">
                    <td className="py-3"><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">env</code></td>
                    <td className="py-3">Manage environments</td>
                  </tr>
                  <tr>
                    <td className="py-3"><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">cookies</code></td>
                    <td className="py-3">Manage cookies</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="bg-primary-900/20 border-l-4 border-primary-500 border border-dark-border rounded-lg p-6 my-8">
              <h3 className="text-lg font-semibold text-white mb-2">✨ Next Steps</h3>
              <p className="mb-3 text-gray-300">Now that you have the CLI installed:</p>
              <ul className="space-y-2 text-gray-300">
                <li>📤 Learn how to <Link href="/docs/cli#send-command" className="text-primary-400 hover:text-primary-300 underline">send requests</Link></li>
                <li>⚡ Try <Link href="/docs/cli#load-testing" className="text-primary-400 hover:text-primary-300 underline">load testing</Link> your APIs</li>
                <li>📁 Create and manage <Link href="/docs/cli#collections" className="text-primary-400 hover:text-primary-300 underline">collections</Link></li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
