import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

export default function MakingRequests() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          <Link href="/docs/extension" className="inline-flex items-center text-primary-400 hover:text-primary-300 mb-8">
            <ArrowLeft size={20} className="mr-2" />
            Back to Extension Docs
          </Link>

          <h1 className="text-4xl font-bold text-white mb-6">Making Requests</h1>
          
          <div className="prose prose-lg max-w-none">
            <p className="text-xl text-gray-300 mb-8">
              Learn how to send HTTP requests and view responses using the PingPong browser extension.
            </p>

            <h2 className="text-2xl font-semibold text-white mb-4">Request Panel Overview</h2>
            <p className="mb-6 text-gray-300">
              The Request Panel is where you configure and send your API requests. It includes:
            </p>
            <ul className="mb-8 space-y-2 text-gray-300">
              <li><strong className="text-white">Method Selector:</strong> Choose GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS</li>
              <li><strong className="text-white">URL Input:</strong> Enter the full URL of your API endpoint</li>
              <li><strong className="text-white">Headers Tab:</strong> Add custom headers like Authorization, Content-Type, etc.</li>
              <li><strong className="text-white">Body Tab:</strong> Send request body (JSON, form data, plain text, etc.)</li>
              <li><strong className="text-white">Params Tab:</strong> Add query parameters to your URL</li>
            </ul>

            <h2 className="text-2xl font-semibold text-white mb-4">Making Your First Request</h2>
            <div className="bg-dark-surface border border-dark-border rounded-lg p-6 mb-8">
              <h3 className="text-lg font-semibold text-white mb-3">Example: Fetch User Data</h3>
              <ol className="space-y-3 text-gray-300">
                <li>
                  <strong className="text-white">Step 1:</strong> Select <code className="bg-gray-900 px-2 py-1 rounded text-primary-300">GET</code> from the method dropdown
                </li>
                <li>
                  <strong className="text-white">Step 2:</strong> Enter URL: <code className="bg-gray-900 px-2 py-1 rounded text-primary-300">https://api.github.com/users/octocat</code>
                </li>
                <li>
                  <strong className="text-white">Step 3:</strong> Click <strong className="text-white">Send</strong> button
                </li>
                <li>
                  <strong className="text-white">Step 4:</strong> View the response in the Response Panel below
                </li>
              </ol>
            </div>

            <h2 className="text-2xl font-semibold text-white mb-4">Adding Headers</h2>
            <p className="mb-4 text-gray-300">
              Headers are key-value pairs that provide additional information about your request.
            </p>
            <div className="bg-dark-surface border border-dark-border rounded-lg p-6 mb-8">
              <h3 className="text-lg font-semibold text-white mb-3">Common Headers:</h3>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-dark-border">
                    <th className="text-left py-2 text-white font-semibold">Header</th>
                    <th className="text-left py-2 text-white font-semibold">Purpose</th>
                    <th className="text-left py-2 text-white font-semibold">Example Value</th>
                  </tr>
                </thead>
                <tbody className="text-gray-300">
                  <tr className="border-b border-dark-border">
                    <td className="py-2"><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">Authorization</code></td>
                    <td className="py-2">Authentication token</td>
                    <td className="py-2"><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">Bearer your-token-here</code></td>
                  </tr>
                  <tr className="border-b border-dark-border">
                    <td className="py-2"><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">Content-Type</code></td>
                    <td className="py-2">Body format</td>
                    <td className="py-2"><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">application/json</code></td>
                  </tr>
                  <tr className="border-b border-dark-border">
                    <td className="py-2"><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">Accept</code></td>
                    <td className="py-2">Expected response format</td>
                    <td className="py-2"><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">application/json</code></td>
                  </tr>
                  <tr>
                    <td className="py-2"><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">User-Agent</code></td>
                    <td className="py-2">Client identifier</td>
                    <td className="py-2"><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">PingPong/1.0</code></td>
                  </tr>
                </tbody>
              </table>
            </div>

            <h2 className="text-2xl font-semibold text-white mb-4">Sending Request Body</h2>
            <p className="mb-4 text-gray-300">
              For POST, PUT, and PATCH requests, you can send data in the request body.
            </p>
            
            <h3 className="text-xl font-semibold text-white mb-3 mt-6">JSON Body</h3>
            <div className="bg-gray-900 border border-gray-800 text-gray-100 rounded-lg p-6 mb-6">
              <pre className="text-sm overflow-x-auto">
<code>{`{
  "name": "John Doe",
  "email": "john@mockly.codes",
  "role": "developer"
}`}</code>
              </pre>
            </div>

            <h3 className="text-xl font-semibold text-white mb-3">Form Data</h3>
            <p className="mb-4 text-gray-300">
              Use form data for file uploads or traditional form submissions:
            </p>
            <div className="bg-dark-surface border border-dark-border rounded-lg p-6 mb-8">
              <p className="mb-2 text-gray-300">Key-value pairs:</p>
              <ul className="space-y-1 text-sm text-gray-300">
                <li><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">name</code> = <code className="bg-gray-900 px-2 py-1 rounded text-primary-300">John Doe</code></li>
                <li><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">email</code> = <code className="bg-gray-900 px-2 py-1 rounded text-primary-300">john@mockly.codes</code></li>
                <li><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">file</code> = <code className="bg-gray-900 px-2 py-1 rounded text-primary-300">[Select File]</code></li>
              </ul>
            </div>

            <h2 className="text-2xl font-semibold text-white mb-4">Query Parameters</h2>
            <p className="mb-4 text-gray-300">
              Add query parameters to your URL without manually typing them:
            </p>
            <div className="bg-dark-surface border border-dark-border rounded-lg p-6 mb-8">
              <p className="mb-3 text-gray-300">Example parameters:</p>
              <ul className="space-y-2 text-sm mb-4 text-gray-300">
                <li><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">page</code> = <code className="bg-gray-900 px-2 py-1 rounded text-primary-300">1</code></li>
                <li><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">limit</code> = <code className="bg-gray-900 px-2 py-1 rounded text-primary-300">10</code></li>
                <li><code className="bg-gray-900 px-2 py-1 rounded text-primary-300">sort</code> = <code className="bg-gray-900 px-2 py-1 rounded text-primary-300">desc</code></li>
              </ul>
              <p className="text-sm text-gray-400">
                Results in: <code className="bg-gray-900 px-2 py-1 rounded text-primary-300">?page=1&limit=10&sort=desc</code>
              </p>
            </div>

            <h2 className="text-2xl font-semibold text-white mb-4">Response Panel</h2>
            <p className="mb-4 text-gray-300">
              After sending a request, the Response Panel displays:
            </p>
            <ul className="space-y-2 mb-8 text-gray-300">
              <li><strong className="text-white">Status Code:</strong> HTTP status (200 OK, 404 Not Found, etc.)</li>
              <li><strong className="text-white">Response Time:</strong> How long the request took</li>
              <li><strong className="text-white">Size:</strong> Response body size</li>
              <li><strong className="text-white">Headers:</strong> Response headers from the server</li>
              <li><strong className="text-white">Body:</strong> Formatted response data (JSON, HTML, etc.)</li>
            </ul>

            <div className="bg-primary-900/20 border-l-4 border-primary-500 border border-dark-border rounded-lg p-6 my-8">
              <h3 className="text-lg font-semibold text-white mb-2">💡 Pro Tips</h3>
              <ul className="space-y-2 text-gray-300">
                <li>Use <strong className="text-white">Ctrl/Cmd + Enter</strong> to quickly send requests</li>
                <li>Click <strong className="text-white">Save</strong> to add requests to collections</li>
                <li>Use <strong className="text-white">Environment Variables</strong> for dynamic values</li>
                <li>Check <strong className="text-white">History</strong> panel to revisit past requests</li>
              </ul>
            </div>

            <div className="flex gap-4 mt-12">
              <Link 
                href="/docs/extension#collections"
                className="bg-primary-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-primary-700 transition"
              >
                Next: Collections →
              </Link>
              <Link 
                href="/docs/extension"
                className="bg-dark-surface border border-dark-border text-gray-300 px-6 py-3 rounded-lg font-semibold hover:bg-gray-800 transition"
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
