import { Link } from 'react-router-dom'
import { ArrowLeft, Send } from 'lucide-react'

export default function MakingRequests() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <Link to="/docs/extension" className="inline-flex items-center text-accent-cyan hover:text-accent-cyan/80 mb-12 font-semibold transition-all hover:gap-3 gap-2">
            <ArrowLeft size={20} />
            Back to Extension Docs
          </Link>

          <div className="mb-12 pb-8 border-b border-gray-700/50">
            <div className="inline-flex items-center gap-2 bg-accent-cyan/10 border border-accent-cyan/20 rounded-full px-4 py-2 mb-6">
              <Send className="text-accent-cyan" size={18} />
              <span className="text-sm font-semibold text-gray-200">Making Requests</span>
            </div>
            <h1 className="text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">Making Requests</h1>
            <p className="text-xl lg:text-2xl text-gray-200 leading-relaxed">
              Learn how to send HTTP requests and view responses using the PingPong browser extension.
            </p>
          </div>
          
          <div className="space-y-8 text-gray-300 text-lg leading-relaxed">
            <section>
              <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6">Request Panel Overview</h2>
              <p className="mb-6">
                The Request Panel is where you configure and send your API requests. It includes:
              </p>
              <ul className="mb-8 space-y-3 marker:text-accent-cyan list-disc ml-6">
                <li><strong className="text-white">Method Selector:</strong> Choose GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS</li>
                <li><strong className="text-white">URL Input:</strong> Enter the full URL of your API endpoint</li>
                <li><strong className="text-white">Headers Tab:</strong> Add custom headers like Authorization, Content-Type, etc.</li>
                <li><strong className="text-white">Body Tab:</strong> Send request body (JSON, form data, plain text, etc.)</li>
                <li><strong className="text-white">Params Tab:</strong> Add query parameters to your URL</li>
              </ul>
            </section>

            <section>
              <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6">Making Your First Request</h2>
              <div className="bg-dark-surface/30 backdrop-blur-sm border border-gray-700/50 rounded-xl p-8 mb-6">
                <h3 className="text-xl font-bold text-white mb-4">Example: Fetch User Data</h3>
                <ol className="space-y-3 marker:text-accent-cyan marker:font-bold list-decimal ml-6">
                  <li>
                    <strong className="text-white">Step 1:</strong> Select <code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-cyan font-mono text-sm">GET</code> from the method dropdown
                  </li>
                  <li>
                    <strong className="text-white">Step 2:</strong> Enter URL: <code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-cyan font-mono text-sm">https://api.lemock.dev/users</code>
                  </li>
                  <li>
                    <strong className="text-white">Step 3:</strong> Click <strong className="text-white">Send</strong> button
                  </li>
                  <li>
                    <strong className="text-white">Step 4:</strong> View the response in the Response Panel below
                  </li>
                </ol>
              </div>
            </section>

            <section>
              <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6">Adding Headers</h2>
              <p className="mb-6">
                Headers are key-value pairs that provide additional information about your request.
              </p>
              <div className="bg-dark-surface/30 backdrop-blur-sm border border-gray-700/50 rounded-xl p-8 mb-6 overflow-x-auto">
                <h3 className="text-xl font-bold text-white mb-4">Common Headers:</h3>
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-700">
                      <th className="text-left py-3 px-3 text-gray-200 font-semibold">Header</th>
                      <th className="text-left py-3 px-3 text-gray-200 font-semibold">Purpose</th>
                      <th className="text-left py-3 px-3 text-gray-200 font-semibold">Example Value</th>
                    </tr>
                  </thead>
                  <tbody className="text-gray-300">
                    <tr className="border-b border-gray-800">
                      <td className="py-3 px-3"><code className="bg-gray-900/50 px-2 py-1 rounded text-accent-cyan font-mono text-sm">Authorization</code></td>
                      <td className="py-3 px-3">Authentication token</td>
                      <td className="py-3 px-3"><code className="bg-gray-900/50 px-2 py-1 rounded text-accent-cyan font-mono text-sm">Bearer token</code></td>
                    </tr>
                    <tr className="border-b border-gray-800">
                      <td className="py-3 px-3"><code className="bg-gray-900/50 px-2 py-1 rounded text-accent-cyan font-mono text-sm">Content-Type</code></td>
                      <td className="py-3 px-3">Body format</td>
                      <td className="py-3 px-3"><code className="bg-gray-900/50 px-2 py-1 rounded text-accent-cyan font-mono text-sm">application/json</code></td>
                    </tr>
                    <tr className="border-b border-gray-800">
                      <td className="py-3 px-3"><code className="bg-gray-900/50 px-2 py-1 rounded text-accent-cyan font-mono text-sm">Accept</code></td>
                      <td className="py-3 px-3">Expected response</td>
                      <td className="py-3 px-3"><code className="bg-gray-900/50 px-2 py-1 rounded text-accent-cyan font-mono text-sm">application/json</code></td>
                    </tr>
                    <tr>
                      <td className="py-3 px-3"><code className="bg-gray-900/50 px-2 py-1 rounded text-accent-cyan font-mono text-sm">User-Agent</code></td>
                      <td className="py-3 px-3">Client identifier</td>
                      <td className="py-3 px-3"><code className="bg-gray-900/50 px-2 py-1 rounded text-accent-cyan font-mono text-sm">PingPong/1.0</code></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6">Sending Request Body</h2>
              <p className="mb-6">
                For POST, PUT, and PATCH requests, you can send data in the request body.
              </p>
              
              <h3 className="text-2xl font-semibold text-white mb-4 mt-8">JSON Body</h3>
              <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5 mb-6 font-mono text-base text-gray-200 overflow-x-auto">
                <pre><code>{`{
  "name": "John Doe",
  "email": "john@lemock.dev",
  "role": "developer"
}`}</code></pre>
              </div>

              <h3 className="text-2xl font-semibold text-white mb-4">Form Data</h3>
              <p className="mb-4">
                Use form data for file uploads or traditional form submissions:
              </p>
              <div className="bg-dark-surface/30 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 mb-6">
                <p className="mb-3 text-white font-semibold">Key-value pairs:</p>
                <ul className="space-y-2 marker:text-accent-cyan list-disc ml-6">
                  <li><code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-cyan font-mono text-sm">name</code> = <code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-cyan font-mono text-sm">John Doe</code></li>
                  <li><code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-cyan font-mono text-sm">email</code> = <code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-cyan font-mono text-sm">john@lemock.dev</code></li>
                  <li><code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-cyan font-mono text-sm">file</code> = <code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-cyan font-mono text-sm">[Select File]</code></li>
                </ul>
              </div>
            </section>

            <section>
              <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6">Query Parameters</h2>
              <p className="mb-6">
                Add query parameters to your URL without manually typing them:
              </p>
              <div className="bg-dark-surface/30 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 mb-6">
                <p className="mb-3 text-white font-semibold">Example parameters:</p>
                <ul className="space-y-2 mb-4 marker:text-accent-cyan list-disc ml-6">
                  <li><code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-cyan font-mono text-sm">page</code> = <code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-cyan font-mono text-sm">1</code></li>
                  <li><code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-cyan font-mono text-sm">limit</code> = <code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-cyan font-mono text-sm">10</code></li>
                  <li><code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-cyan font-mono text-sm">sort</code> = <code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-cyan font-mono text-sm">desc</code></li>
                </ul>
                <p className="text-sm text-gray-400">
                  Results in: <code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-cyan font-mono text-sm">?page=1&limit=10&sort=desc</code>
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6">Response Panel</h2>
              <p className="mb-6">
                After sending a request, the Response Panel displays:
              </p>
              <ul className="space-y-3 mb-8 marker:text-accent-cyan list-disc ml-6">
                <li><strong className="text-white">Status Code:</strong> HTTP status (200 OK, 404 Not Found, etc.)</li>
                <li><strong className="text-white">Response Time:</strong> How long the request took</li>
                <li><strong className="text-white">Size:</strong> Response body size</li>
                <li><strong className="text-white">Headers:</strong> Response headers from the server</li>
                <li><strong className="text-white">Body:</strong> Formatted response data (JSON, HTML, etc.)</li>
              </ul>
            </section>

            <div className="bg-gradient-to-br from-accent-cyan/10 to-primary-400/10 border border-accent-cyan/30 rounded-xl p-8 mt-12 backdrop-blur-sm">
              <h3 className="text-xl font-bold text-white mb-3">💡 Pro Tips</h3>
              <ul className="space-y-3 marker:text-accent-cyan list-disc ml-6">
                <li>Use <strong className="text-white">Ctrl/Cmd + Enter</strong> to quickly send requests</li>
                <li>Click <strong className="text-white">Save</strong> to add requests to collections</li>
                <li>Use <strong className="text-white">Environment Variables</strong> for dynamic values</li>
                <li>Check <strong className="text-white">History</strong> to see past requests as they were sent, compare their responses, and replay them</li>
              </ul>
            </div>

            <div className="flex gap-4 mt-12 flex-wrap">
              <Link 
                to="/docs/extension#collections"
                className="inline-flex items-center gap-2 bg-gradient-to-r from-accent-cyan to-primary-400 text-white px-8 py-4 rounded-full font-semibold hover:shadow-lg hover:shadow-accent-cyan/20 transition-all hover:scale-105"
              >
                Next: Collections →
              </Link>
              <Link 
                to="/docs/extension"
                className="inline-flex items-center gap-2 bg-dark-surface/50 backdrop-blur-sm border border-gray-700/50 text-gray-300 px-8 py-4 rounded-full font-semibold hover:border-accent-cyan/50 transition-all"
              >
                Back to Overview
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
