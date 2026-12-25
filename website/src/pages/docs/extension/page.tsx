
import DocLayout from '../../../components/DocLayout'
import { Chrome } from 'lucide-react'

const navItems = [
  { id: 'getting-started', title: 'Getting Started' },
  { id: 'installation', title: 'Installation' },
  { 
    id: 'making-requests', 
    title: 'Making Requests',
    children: [
      { id: 'http-methods', title: 'HTTP Methods' },
      { id: 'url-and-params', title: 'URL & Query Parameters' },
      { id: 'headers', title: 'Headers' },
      { id: 'request-body', title: 'Request Body' },
      { id: 'authentication', title: 'Authentication' },
      { id: 'curl-import', title: 'cURL Import' },
    ]
  },
  { 
    id: 'collections', 
    title: 'Collections',
    children: [
      { id: 'creating-collections', title: 'Creating Collections' },
      { id: 'collection-runner', title: 'Collection Runner' },
      { id: 'variable-chaining', title: 'Variable Chaining' },
    ]
  },
  { 
    id: 'environments', 
    title: 'Environments & Variables',
    children: [
      { id: 'creating-environments', title: 'Creating Environments' },
      { id: 'using-variables', title: 'Using Variables' },
      { id: 'switching-environments', title: 'Switching Environments' },
    ]
  },
  { 
    id: 'assertions', 
    title: 'Assertions',
    children: [
      { id: 'status-assertions', title: 'Status Code Assertions' },
      { id: 'header-assertions', title: 'Header Assertions' },
      { id: 'body-assertions', title: 'Body Assertions' },
      { id: 'timing-assertions', title: 'Timing Assertions' },
    ]
  },
  { 
    id: 'response-viewing', 
    title: 'Response Viewing',
    children: [
      { id: 'response-body', title: 'Formatted Responses' },
      { id: 'response-headers', title: 'Response Headers' },
      { id: 'jsonpath-filtering', title: 'JSONPath Filtering' },
      { id: 'response-metadata', title: 'Response Metadata' },
    ]
  },
  { id: 'keyboard-shortcuts', title: 'Keyboard Shortcuts' },
  { id: 'settings', title: 'Settings' },
  { id: 'features', title: 'Features' },
]

export default function ExtensionDocs() {
  return (
    <DocLayout
      title="Browser Extension"
      description="Full-featured API client for Chrome and Firefox"
      icon={<Chrome size={32} className="text-primary-400" />}
      navItems={navItems}
    >
      {/* Getting Started */}
      <section id="getting-started" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Getting Started</h2>
        <p className="text-gray-300 mb-6">
          PingPong Browser Extension is a powerful API testing tool that runs directly in your browser. 
          It provides a complete interface for building, testing, and debugging HTTP requests without leaving your browser.
        </p>
        
        <div className="pl-6 border-l-4 border-accent-cyan mb-6">
          <h3 className="text-xl font-semibold text-white mb-4">Why Use PingPong Extension?</h3>
          <ul className="space-y-2 text-gray-300">
            <li className="flex items-start gap-2">
              <span className="text-primary-400 mt-1">✓</span>
              <span><strong className="text-white">No Installation Required</strong> - Works directly in Chrome/Firefox</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary-400 mt-1">✓</span>
              <span><strong className="text-white">Visual Interface</strong> - Build requests with an intuitive UI</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary-400 mt-1">✓</span>
              <span><strong className="text-white">Collections</strong> - Organize requests into collections with folders</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary-400 mt-1">✓</span>
              <span><strong className="text-white">Environment Variables</strong> - Switch between dev/staging/prod</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary-400 mt-1">✓</span>
              <span><strong className="text-white">Assertions</strong> - Validate responses with built-in assertions</span>
            </li>
          </ul>
        </div>
      </section>

      {/* Installation */}
      <section id="installation" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Installation</h2>
        
        <div className="pl-6 border-l-4 border-accent-cyan mb-6">
          <h3 className="text-xl font-semibold text-white mb-4">Chrome</h3>
          <ol className="list-decimal list-inside space-y-2 text-gray-300 mb-4">
            <li>Download or clone the PingPong repository</li>
            <li>Run <code className="bg-gray-900 px-2 py-1 rounded">npm install</code> to install dependencies</li>
            <li>Run <code className="bg-gray-900 px-2 py-1 rounded">npm run build:chrome</code> to build the extension</li>
            <li>Open Chrome and navigate to <code className="bg-gray-900 px-2 py-1 rounded">chrome://extensions/</code></li>
            <li>Enable &quot;Developer mode&quot; in the top right</li>
            <li>Click &quot;Load unpacked&quot; and select the <code className="bg-gray-900 px-2 py-1 rounded">builds/chrome</code> folder</li>
          </ol>
        </div>

        <div className="pl-6 border-l-4 border-accent-cyan mb-6">
          <h3 className="text-xl font-semibold text-white mb-4">Firefox</h3>
          <ol className="list-decimal list-inside space-y-2 text-gray-300 mb-4">
            <li>Download or clone the PingPong repository</li>
            <li>Run <code className="bg-gray-900 px-2 py-1 rounded">npm install</code> to install dependencies</li>
            <li>Run <code className="bg-gray-900 px-2 py-1 rounded">npm run build:firefox</code> to build the extension</li>
            <li>Open Firefox and navigate to <code className="bg-gray-900 px-2 py-1 rounded">about:debugging</code></li>
            <li>Click &quot;This Firefox&quot; in the sidebar</li>
            <li>Click &quot;Load Temporary Add-on&quot; and select the <code className="bg-gray-900 px-2 py-1 rounded">builds/firefox/manifest.json</code> file</li>
          </ol>
        </div>

        <div className="border-l-4 border-accent-cyan rounded-lg p-4">
          <p className="text-gray-300 text-sm">
            <strong>Note:</strong> The extension is currently in development. For production use, 
            you&apos;ll need to build it from source or wait for the official release.
          </p>
        </div>
      </section>

      {/* Making Requests */}
      <section id="making-requests" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Making Requests</h2>
        
        <div className="space-y-8">
          <div id="http-methods" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">HTTP Methods</h3>
            <p className="text-gray-300 mb-4">
              PingPong supports all standard HTTP methods: GET, POST, PUT, PATCH, DELETE, HEAD, and OPTIONS.
            </p>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <pre className="text-sm text-gray-300">
                <code>{`GET    - Retrieve data
POST   - Create new resources
PUT    - Update entire resource
PATCH  - Partial update
DELETE - Remove resource
HEAD   - Get headers only
OPTIONS - Get allowed methods`}</code>
              </pre>
            </div>
          </div>

          <div id="url-and-params" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">URL & Query Parameters</h3>
            <p className="text-gray-300 mb-4">
              Enter your API endpoint in the URL field. Query parameters can be added directly in the URL 
              or using the dedicated Query Parameters section. The extension automatically syncs between both views.
            </p>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`https://api.lemock.dev/users?page=1&limit=10`}</code>
              </pre>
            </div>
            <p className="text-gray-300 text-sm">
              You can also use environment variables: <code className="bg-gray-900 px-2 py-1 rounded">{'{BASE_URL}'}/users</code>
            </p>
          </div>

          <div id="headers" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Headers</h3>
            <p className="text-gray-300 mb-4">
              Add custom headers using the Headers section. Each header has a checkbox to enable/disable it 
              without deleting. Common headers like Content-Type are automatically managed based on your body type.
            </p>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <pre className="text-sm text-gray-300">
                <code>{`Authorization: Bearer your-token-here
Content-Type: application/json
X-API-Key: your-api-key`}</code>
              </pre>
            </div>
          </div>

          <div id="request-body" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Request Body</h3>
            <p className="text-gray-300 mb-4">
              PingPong supports multiple body types:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-300 mb-4">
              <li><strong className="text-white">JSON</strong> - With syntax highlighting and validation</li>
              <li><strong className="text-white">Form Data</strong> - Key-value pairs for form submissions</li>
              <li><strong className="text-white">x-www-form-urlencoded</strong> - URL-encoded form data</li>
              <li><strong className="text-white">Raw</strong> - Plain text, XML, HTML, or any text format</li>
              <li><strong className="text-white">Binary</strong> - File uploads</li>
            </ul>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <pre className="text-sm text-gray-300">
                <code>{`{
  "name": "John Doe",
  "email": "john@example.com",
  "age": 30
}`}</code>
              </pre>
            </div>
          </div>

          <div id="authentication" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Authentication</h3>
            <p className="text-gray-300 mb-4">
              PingPong supports these authentication methods:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-300 mb-4">
              <li><strong className="text-white">Basic Auth</strong> - Username and password</li>
              <li><strong className="text-white">Bearer Token</strong> - Token-based authentication</li>
              <li><strong className="text-white">API Key</strong> - In a header or in the address</li>
              <li><strong className="text-white">OAuth 2.0</strong> - Sign in with your browser, or with the client's own secret</li>
            </ul>
            <p className="text-gray-300 text-sm">
              Authentication headers are automatically added to your requests.
            </p>
          </div>

          <div id="curl-import" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">cURL Import</h3>
            <p className="text-gray-300 mb-4">
              Paste any cURL command into the URL field and PingPong will automatically parse and fill in 
              the method, URL, headers, and body for you.
            </p>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <pre className="text-sm text-gray-300 overflow-x-auto">
                <code>{`curl -X POST https://api.lemock.dev/users \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer token" \\
  -d '{"name":"John"}'`}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Collections */}
      <section id="collections" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Collections</h2>
        
        <p className="text-gray-300 mb-6">
          Collections allow you to organize related requests into groups. You can create folders, 
          organize requests hierarchically, and run entire collections sequentially.
        </p>

        <div className="space-y-8">
          <div id="creating-collections" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Creating Collections</h3>
            <p className="text-gray-300 mb-4">
              Click the &quot;Collections&quot; button in the sidebar to open the Collections panel. 
              Create a new collection and add requests to it.
            </p>
            <p className="text-gray-300 mb-4">
              The menu of a collection or folder has its settings. Auth, headers, variables, checks and the timeout that you set there
              apply to every request in it. A collection also has test suites: some of its requests, in an order of their own.
            </p>
          </div>

          <div id="collection-runner" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Collection Runner</h3>
            <p className="text-gray-300 mb-4">
              The Collection Runner executes requests in a collection sequentially. You can:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-300 mb-4">
              <li>Run all requests in order, or only the ones you choose</li>
              <li>Repeat a run, or run once for each row of a CSV or JSON file</li>
              <li>Chain variables between requests</li>
              <li>See why a request failed, with its checks, its response and what was sent</li>
              <li>Compare a run with earlier ones</li>
              <li>Stop execution at any point</li>
            </ul>
          </div>

          <div id="variable-chaining" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Variable Chaining</h3>
            <p className="text-gray-300 mb-4">
              Extract values from responses and use them in subsequent requests:
            </p>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`Request 1: POST /auth/login
  Extract: token = $.token

Request 2: GET /users/me
  Header: Authorization: Bearer {{token}}`}</code>
              </pre>
            </div>
            <p className="text-gray-300 text-sm">
              Use JSONPath syntax (<code className="bg-gray-900 px-2 py-1 rounded">$.property</code>) to extract values from JSON responses.
            </p>
          </div>
        </div>
      </section>

      {/* Environments */}
      <section id="environments" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Environments & Variables</h2>
        
        <p className="text-gray-300 mb-6">
          Environments let you switch between different configurations (dev, staging, prod) 
          and use variables throughout your requests.
        </p>

        <div className="space-y-8">
          <div id="creating-environments" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Creating Environments</h3>
            <p className="text-gray-300 mb-4">
              Open Environments (Cmd/Ctrl + E) and create environments like:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-300 mb-4">
              <li><strong className="text-white">dev</strong> - Development environment</li>
              <li><strong className="text-white">staging</strong> - Staging environment</li>
              <li><strong className="text-white">prod</strong> - Production environment</li>
            </ul>
          </div>

          <div id="using-variables" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Using Variables</h3>
            <p className="text-gray-300 mb-4">
              Use variables anywhere in your requests with the <code className="bg-gray-900 px-2 py-1 rounded">{'{VAR}'}</code> syntax:
            </p>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`URL: {{BASE_URL}}/api/users
Header: X-API-Key: {{API_KEY}}
Body: {
  "userId": "{{USER_ID}}"
}`}</code>
              </pre>
            </div>
          </div>

          <div id="switching-environments" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Switching Environments</h3>
            <p className="text-gray-300 mb-4">
              Use the environment dropdown in the top bar to switch between environments. 
              All variables are automatically updated in your requests. The Environments screen shows the values of all
              environments next to each other, and marks what isn&apos;t set.
            </p>
          </div>
        </div>
      </section>

      {/* Assertions */}
      <section id="assertions" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Assertions</h2>
        
        <p className="text-gray-300 mb-6">
          In the extension, assertions are called checks. You find them under After response. They
          let you validate responses automatically. Use them to ensure your APIs
          return the expected data and meet performance requirements.
        </p>

        <div className="space-y-8">
          <div id="status-assertions" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Status Assertions</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`status == 200
status >= 200 && status < 300`}</code>
              </pre>
            </div>
          </div>

          <div id="header-assertions" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Header Assertions</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`header.content-type == "application/json"
header.cache-control exists`}</code>
              </pre>
            </div>
          </div>

          <div id="body-assertions" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Body Assertions</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`body.user.id == 123
body.user.email exists
body.user.email contains "@example.com"
body.items.length > 0`}</code>
              </pre>
            </div>
          </div>

          <div id="timing-assertions" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Timing Assertions</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`time < 1000  // Response time less than 1 second`}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Response Viewing */}
      <section id="response-viewing" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Response Viewing</h2>
        
        <div className="space-y-8">
          <div id="response-body" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Formatted Responses</h3>
            <p className="text-gray-300 mb-4">
              Responses are automatically formatted with syntax highlighting for JSON, XML, and HTML. 
              Status codes are color-coded for quick visual feedback.
            </p>
          </div>

          <div id="response-headers" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Response Headers</h3>
            <p className="text-gray-300 mb-4">
              View all response headers in a searchable table format. Headers are automatically 
              parsed and displayed with their values.
            </p>
          </div>

          <div id="jsonpath-filtering" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">JSONPath Filtering</h3>
            <p className="text-gray-300 mb-4">
              Use JSONPath expressions to filter and extract specific data from JSON responses:
            </p>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`$.user.name           // Extract user name
$.items[0].title      // First item's title
$.items[*].id         // All item IDs
$.user.email          // User email`}</code>
              </pre>
            </div>
          </div>

          <div id="response-metadata" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Response Metadata</h3>
            <p className="text-gray-300 mb-4">
              View response size, timing information, and status details for each request.
            </p>
          </div>
        </div>
      </section>

      {/* Keyboard Shortcuts */}
      <section id="keyboard-shortcuts" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Keyboard Shortcuts</h2>
        
        <div className="pl-6 border-l-4 border-accent-cyan inline-block w-full">
          <div className="flex flex-col md:flex-row gap-12">
            <div>
              <h3 className="text-lg font-semibold text-white mb-3">Request</h3>
              <ul className="space-y-2 text-gray-300 text-sm">
                <li><kbd className="bg-gray-900 px-2 py-1 rounded">Cmd/Ctrl + K</kbd> - Focus URL</li>
                <li><kbd className="bg-gray-900 px-2 py-1 rounded">Cmd/Ctrl + Enter</kbd> - Send request</li>
                <li><kbd className="bg-gray-900 px-2 py-1 rounded">Cmd/Ctrl + S</kbd> - Save request</li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white mb-3">Everywhere</h3>
              <ul className="space-y-2 text-gray-300 text-sm">
                <li><kbd className="bg-gray-900 px-2 py-1 rounded">Cmd/Ctrl + Shift + P</kbd> - Search requests, history, variables and commands (Cmd/Ctrl + J in Firefox)</li>
                <li><kbd className="bg-gray-900 px-2 py-1 rounded">Cmd/Ctrl + E</kbd> - Open environments</li>
                <li><kbd className="bg-gray-900 px-2 py-1 rounded">Cmd/Ctrl + Shift + S</kbd> - Open settings</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Settings */}
      <section id="settings" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Settings</h2>
        
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Request Settings</h3>
            <ul className="list-disc list-inside space-y-2 text-gray-300 mb-4">
              <li><strong className="text-white">Stop waiting after</strong> - How long a new request waits for its response</li>
              <li><strong className="text-white">User-Agent</strong> - Custom User-Agent header. Chrome always sends its own</li>
              <li><strong className="text-white">Follow Redirects</strong> - Automatically follow redirects</li>
            </ul>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">History</h3>
            <ul className="list-disc list-inside space-y-2 text-gray-300 mb-4">
              <li><strong className="text-white">Save requests to the history</strong> - On, unless you turn it off</li>
              <li><strong className="text-white">Keep</strong> - How many requests stay in the history of each workspace</li>
              <li><strong className="text-white">Passphrase</strong> - Encrypts the history and open tabs on your device</li>
            </ul>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Appearance</h3>
            <p className="text-gray-300 mb-4">
              Switch between light and dark themes, or use system preference. Choose the text size of the editors.
            </p>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Your Data</h3>
            <ul className="list-disc list-inside space-y-2 text-gray-300 mb-4">
              <li><strong className="text-white">Storage</strong> - How full the browser&apos;s storage is, and what takes it</li>
              <li><strong className="text-white">Backup</strong> - Save everything to a file without credentials, and restore it</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Features</h2>
        
        <div className="grid md:grid-cols-2 gap-6">
          <div className="pl-6 border-l-4 border-accent-cyan">
            <h3 className="text-xl font-semibold text-white mb-3">Request Building</h3>
            <ul className="space-y-2 text-gray-300 text-sm">
              <li>✓ All HTTP methods</li>
              <li>✓ Query parameter management</li>
              <li>✓ Header management</li>
              <li>✓ Multiple body types</li>
              <li>✓ File uploads</li>
              <li>✓ Authentication support</li>
              <li>✓ cURL import</li>
            </ul>
          </div>

          <div className="pl-6 border-l-4 border-accent-cyan">
            <h3 className="text-xl font-semibold text-white mb-3">Organization</h3>
            <ul className="space-y-2 text-gray-300 text-sm">
              <li>✓ Collections with folders</li>
              <li>✓ Collection runner</li>
              <li>✓ Request history</li>
              <li>✓ Multi-tab support</li>
              <li>✓ Environment variables</li>
              <li>✓ Variable chaining</li>
            </ul>
          </div>

          <div className="pl-6 border-l-4 border-accent-cyan">
            <h3 className="text-xl font-semibold text-white mb-3">Response</h3>
            <ul className="space-y-2 text-gray-300 text-sm">
              <li>✓ Syntax highlighting</li>
              <li>✓ JSONPath filtering</li>
              <li>✓ Header inspection</li>
              <li>✓ Response metadata</li>
              <li>✓ Assertions</li>
            </ul>
          </div>

          <div className="pl-6 border-l-4 border-accent-cyan">
            <h3 className="text-xl font-semibold text-white mb-3">UI/UX</h3>
            <ul className="space-y-2 text-gray-300 text-sm">
              <li>✓ Dark theme</li>
              <li>✓ Responsive design</li>
              <li>✓ Keyboard shortcuts</li>
              <li>✓ Settings panel</li>
              <li>✓ Help panel</li>
            </ul>
          </div>
        </div>
      </section>
    </DocLayout>
  )
}
