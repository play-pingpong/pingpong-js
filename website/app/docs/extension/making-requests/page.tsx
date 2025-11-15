import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default function MakingRequests() {
  return (
    <div className="container mx-auto px-4 py-12">
      <div className="max-w-4xl mx-auto">
        <Link href="/docs/extension" className="inline-flex items-center text-primary-600 hover:text-primary-700 mb-8">
          <ArrowLeft size={20} className="mr-2" />
          Back to Extension Docs
        </Link>

        <h1 className="text-4xl font-bold mb-6">Making Requests</h1>
        
        <div className="prose prose-lg max-w-none">
          <p className="text-xl text-gray-600 mb-8">
            Learn how to send HTTP requests and view responses using the PingPong browser extension.
          </p>

          <h2 className="text-2xl font-semibold mb-4">Request Panel Overview</h2>
          <p className="mb-6">
            The Request Panel is where you configure and send your API requests. It includes:
          </p>
          <ul className="mb-8 space-y-2">
            <li><strong>Method Selector:</strong> Choose GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS</li>
            <li><strong>URL Input:</strong> Enter the full URL of your API endpoint</li>
            <li><strong>Headers Tab:</strong> Add custom headers like Authorization, Content-Type, etc.</li>
            <li><strong>Body Tab:</strong> Send request body (JSON, form data, plain text, etc.)</li>
            <li><strong>Params Tab:</strong> Add query parameters to your URL</li>
          </ul>

          <h2 className="text-2xl font-semibold mb-4">Making Your First Request</h2>
          <div className="bg-gray-50 rounded-lg p-6 mb-8">
            <h3 className="text-lg font-semibold mb-3">Example: Fetch User Data</h3>
            <ol className="space-y-3">
              <li>
                <strong>Step 1:</strong> Select <code>GET</code> from the method dropdown
              </li>
              <li>
                <strong>Step 2:</strong> Enter URL: <code>https://api.github.com/users/octocat</code>
              </li>
              <li>
                <strong>Step 3:</strong> Click <strong>Send</strong> button
              </li>
              <li>
                <strong>Step 4:</strong> View the response in the Response Panel below
              </li>
            </ol>
          </div>

          <h2 className="text-2xl font-semibold mb-4">Adding Headers</h2>
          <p className="mb-4">
            Headers are key-value pairs that provide additional information about your request.
          </p>
          <div className="bg-gray-50 rounded-lg p-6 mb-8">
            <h3 className="text-lg font-semibold mb-3">Common Headers:</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Header</th>
                  <th className="text-left py-2">Purpose</th>
                  <th className="text-left py-2">Example Value</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b">
                  <td className="py-2"><code>Authorization</code></td>
                  <td>Authentication token</td>
                  <td><code>Bearer your-token-here</code></td>
                </tr>
                <tr className="border-b">
                  <td className="py-2"><code>Content-Type</code></td>
                  <td>Body format</td>
                  <td><code>application/json</code></td>
                </tr>
                <tr className="border-b">
                  <td className="py-2"><code>Accept</code></td>
                  <td>Expected response format</td>
                  <td><code>application/json</code></td>
                </tr>
                <tr>
                  <td className="py-2"><code>User-Agent</code></td>
                  <td>Client identifier</td>
                  <td><code>PingPong/1.0</code></td>
                </tr>
              </tbody>
            </table>
          </div>

          <h2 className="text-2xl font-semibold mb-4">Sending Request Body</h2>
          <p className="mb-4">
            For POST, PUT, and PATCH requests, you can send data in the request body.
          </p>
          
          <h3 className="text-xl font-semibold mb-3 mt-6">JSON Body</h3>
          <div className="bg-gray-900 text-gray-100 rounded-lg p-6 mb-6">
            <pre className="text-sm overflow-x-auto">
<code>{`{
  "name": "John Doe",
  "email": "john@example.com",
  "role": "developer"
}`}</code>
            </pre>
          </div>

          <h3 className="text-xl font-semibold mb-3">Form Data</h3>
          <p className="mb-4">
            Use form data for file uploads or traditional form submissions:
          </p>
          <div className="bg-gray-50 rounded-lg p-6 mb-8">
            <p className="mb-2">Key-value pairs:</p>
            <ul className="space-y-1 text-sm">
              <li><code>name</code> = <code>John Doe</code></li>
              <li><code>email</code> = <code>john@example.com</code></li>
              <li><code>file</code> = <code>[Select File]</code></li>
            </ul>
          </div>

          <h2 className="text-2xl font-semibold mb-4">Query Parameters</h2>
          <p className="mb-4">
            Add query parameters to your URL without manually typing them:
          </p>
          <div className="bg-gray-50 rounded-lg p-6 mb-8">
            <p className="mb-3">Example parameters:</p>
            <ul className="space-y-2 text-sm mb-4">
              <li><code>page</code> = <code>1</code></li>
              <li><code>limit</code> = <code>10</code></li>
              <li><code>sort</code> = <code>desc</code></li>
            </ul>
            <p className="text-sm text-gray-600">
              Results in: <code>?page=1&limit=10&sort=desc</code>
            </p>
          </div>

          <h2 className="text-2xl font-semibold mb-4">Response Panel</h2>
          <p className="mb-4">
            After sending a request, the Response Panel displays:
          </p>
          <ul className="space-y-2 mb-8">
            <li><strong>Status Code:</strong> HTTP status (200 OK, 404 Not Found, etc.)</li>
            <li><strong>Response Time:</strong> How long the request took</li>
            <li><strong>Size:</strong> Response body size</li>
            <li><strong>Headers:</strong> Response headers from the server</li>
            <li><strong>Body:</strong> Formatted response data (JSON, HTML, etc.)</li>
          </ul>

          <div className="bg-primary-50 border-l-4 border-primary-600 p-6 my-8">
            <h3 className="text-lg font-semibold mb-2">💡 Pro Tips</h3>
            <ul className="space-y-2">
              <li>Use <strong>Ctrl/Cmd + Enter</strong> to quickly send requests</li>
              <li>Click <strong>Save</strong> to add requests to collections</li>
              <li>Use <strong>Environment Variables</strong> for dynamic values</li>
              <li>Check <strong>History</strong> panel to revisit past requests</li>
            </ul>
          </div>

          <div className="flex gap-4 mt-12">
            <Link 
              href="/docs/extension/collections"
              className="bg-primary-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-primary-700 transition"
            >
              Next: Collections →
            </Link>
            <Link 
              href="/docs/extension"
              className="bg-gray-200 text-gray-700 px-6 py-3 rounded-lg font-semibold hover:bg-gray-300 transition"
            >
              Back to Overview
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
