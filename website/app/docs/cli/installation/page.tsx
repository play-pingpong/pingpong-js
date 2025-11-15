import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default function CLIInstallation() {
  return (
    <div className="container mx-auto px-4 py-12">
      <div className="max-w-4xl mx-auto">
        <Link href="/docs/cli" className="inline-flex items-center text-primary-600 hover:text-primary-700 mb-8">
          <ArrowLeft size={20} className="mr-2" />
          Back to CLI Docs
        </Link>

        <h1 className="text-4xl font-bold mb-6">CLI Installation</h1>
        
        <div className="prose prose-lg max-w-none">
          <p className="text-xl text-gray-600 mb-8">
            Install the PingPong CLI globally via npm and start testing APIs from your terminal.
          </p>

          <h2 className="text-2xl font-semibold mb-4">Prerequisites</h2>
          <ul className="mb-8">
            <li>Node.js 18.x or 20.x</li>
            <li>npm or yarn package manager</li>
          </ul>

          <h2 className="text-2xl font-semibold mb-4">Install via npm (Recommended)</h2>
          <div className="bg-gray-900 text-gray-100 rounded-lg p-6 mb-8">
            <pre className="text-sm overflow-x-auto">
<code>{`# Install globally
npm install -g pingpong-cli

# Verify installation
pingpong --version

# The short alias also works
pp --version`}</code>
            </pre>
          </div>

          <h2 className="text-2xl font-semibold mb-4">Install from Source</h2>
          <div className="bg-gray-900 text-gray-100 rounded-lg p-6 mb-8">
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

          <h2 className="text-2xl font-semibold mb-4">Available Commands</h2>
          <div className="bg-gray-50 rounded-lg p-6 mb-8">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Command</th>
                  <th className="text-left py-2">Description</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                <tr className="border-b">
                  <td className="py-3"><code>pingpong</code> or <code>pp</code></td>
                  <td>Base command (shows help)</td>
                </tr>
                <tr className="border-b">
                  <td className="py-3"><code>send</code></td>
                  <td>Send HTTP requests</td>
                </tr>
                <tr className="border-b">
                  <td className="py-3"><code>load-test</code></td>
                  <td>Run load tests on endpoints</td>
                </tr>
                <tr className="border-b">
                  <td className="py-3"><code>collection</code></td>
                  <td>Manage request collections</td>
                </tr>
                <tr className="border-b">
                  <td className="py-3"><code>env</code></td>
                  <td>Manage environments</td>
                </tr>
                <tr>
                  <td className="py-3"><code>cookie</code></td>
                  <td>Manage cookies</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="bg-primary-50 border-l-4 border-primary-600 p-6 my-8">
            <h3 className="text-lg font-semibold mb-2">✨ Next Steps</h3>
            <p className="mb-3">Now that you have the CLI installed:</p>
            <ul className="space-y-2">
              <li>📤 Learn how to <Link href="/docs/cli/send" className="text-primary-600 hover:underline">send requests</Link></li>
              <li>⚡ Try <Link href="/docs/cli/load-test" className="text-primary-600 hover:underline">load testing</Link> your APIs</li>
              <li>📁 Create and manage <Link href="/docs/cli/collections" className="text-primary-600 hover:underline">collections</Link></li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
