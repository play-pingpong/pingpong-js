
import DocLayout from '../../../components/DocLayout'
import { Terminal } from 'lucide-react'

const navItems = [
  { id: 'getting-started', title: 'Getting Started' },
  { id: 'installation', title: 'Installation' },
  { 
    id: 'send-command', 
    title: 'Send Command',
    children: [
      { id: 'basic-usage', title: 'Basic Usage' },
      { id: 'send-options', title: 'Options' },
      { id: 'send-examples', title: 'Examples' },
    ]
  },
  { id: 'interactive-mode', title: 'Interactive Mode' },
  { 
    id: 'collections', 
    title: 'Collections',
    children: [
      { id: 'creating-collections', title: 'Creating Collections' },
      { id: 'adding-requests', title: 'Adding Requests' },
      { id: 'running-collections', title: 'Running Collections' },
      { id: 'collection-commands', title: 'Collection Commands' },
    ]
  },
  { 
    id: 'environments', 
    title: 'Environments',
    children: [
      { id: 'creating-environments', title: 'Creating Environments' },
      { id: 'using-variables', title: 'Using Variables' },
      { id: 'environment-commands', title: 'Environment Commands' },
    ]
  },
  { 
    id: 'request-chaining', 
    title: 'Request Chaining',
    children: [
      { id: 'extracting-values', title: 'Extracting Values' },
      { id: 'using-extracted-values', title: 'Using Extracted Values' },
      { id: 'jsonpath-syntax', title: 'JSONPath Syntax' },
    ]
  },
  { 
    id: 'assertions', 
    title: 'Assertions',
    children: [
      { id: 'status-assertions', title: 'Status Assertions' },
      { id: 'header-assertions', title: 'Header Assertions' },
      { id: 'body-assertions', title: 'Body Assertions' },
      { id: 'timing-assertions', title: 'Timing Assertions' },
      { id: 'supported-operators', title: 'Supported Operators' },
    ]
  },
  { 
    id: 'load-testing', 
    title: 'Load Testing',
    children: [
      { id: 'basic-load-test', title: 'Basic Load Test' },
      { id: 'duration-based-test', title: 'Duration-Based Test' },
      { id: 'collection-load-test', title: 'Collection Load Test' },
      { id: 'metrics-provided', title: 'Metrics Provided' },
      { id: 'export-results', title: 'Export Results' },
    ]
  },
  { id: 'cookies', title: 'Cookie Management' },
  { id: 'history', title: 'Request History' },
  { id: 'configuration', title: 'Configuration' },
  { id: 'cicd', title: 'CI/CD Integration' },
]

export default function CLIDocs() {
  return (
    <DocLayout
      title="CLI Tool"
      description="Fast, beautiful command-line API testing tool"
      icon={<Terminal size={32} className="text-primary-400" />}
      navItems={navItems}
    >
      {/* Getting Started */}
      <section id="getting-started" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Getting Started</h2>
        <p className="text-gray-300 mb-6">
          PingPong CLI is a fast, beautiful command-line tool for API testing, automation, and CI/CD integration. 
          Built with Undici for maximum performance, it&apos;s 2-3x faster than native fetch.
        </p>
        
        <div className="pl-6 border-l-4 border-accent-cyan mb-6">
          <h3 className="text-xl font-semibold text-white mb-4">Why PingPong CLI?</h3>
          <ul className="space-y-2 text-gray-300">
            <li className="flex items-start gap-2">
              <span className="text-primary-400 mt-1">⚡</span>
              <span><strong className="text-white">Blazing Fast</strong> - Built with Undici (2-3x faster than fetch)</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary-400 mt-1">🎨</span>
              <span><strong className="text-white">Beautiful Output</strong> - Colorful responses with syntax highlighting</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary-400 mt-1">📝</span>
              <span><strong className="text-white">Interactive Mode</strong> - Build requests with guided prompts</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary-400 mt-1">⚡</span>
              <span><strong className="text-white">Load Testing</strong> - Performance testing with detailed metrics</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary-400 mt-1">✅</span>
              <span><strong className="text-white">Assertions</strong> - Validate responses for CI/CD pipelines</span>
            </li>
          </ul>
        </div>
      </section>

      {/* Installation */}
      <section id="installation" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Installation</h2>
        
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Global Installation</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`npm install -g @pingpong/cli`}</code>
              </pre>
            </div>
            <p className="text-gray-300 text-sm mb-4">
              After installation, use <code className="bg-gray-900 px-2 py-1 rounded">pingpong</code> or the shorter alias <code className="bg-gray-900 px-2 py-1 rounded">pp</code>.
            </p>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Using npx (No Installation)</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`npx @pingpong/cli send GET https://api.github.com/users/octocat`}</code>
              </pre>
            </div>
            <p className="text-gray-300 text-sm">
              Run commands without installing globally using npx.
            </p>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Verify Installation</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong --version
# or
pp --version`}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Send Command */}
      <section id="send-command" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Send Command</h2>
        
        <p className="text-gray-300 mb-6">
          The <code className="bg-gray-900 px-2 py-1 rounded">send</code> command is the primary way to make HTTP requests.
        </p>

        <div className="space-y-8">
          <div id="basic-usage" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Basic Usage</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong send <METHOD> <URL> [options]

Examples:
  pingpong send GET https://api.github.com/users/octocat
  pingpong send POST https://api.mockly.codes/users -d '{"name":"John"}'
  pingpong send DELETE https://api.mockly.codes/users/123`}</code>
              </pre>
            </div>
          </div>

          <div id="send-options" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Options</h3>
            <div className="pl-6 border-l-4 border-accent-cyan">
              <table className="w-full text-sm text-gray-300">
                <thead>
                  <tr className="border-b border-dark-border">
                    <th className="text-left py-2 text-white">Option</th>
                    <th className="text-left py-2 text-white">Description</th>
                  </tr>
                </thead>
                <tbody className="space-y-2">
                  <tr className="border-b border-dark-border">
                    <td className="py-2"><code className="bg-gray-900 px-2 py-1 rounded">-H, --header</code></td>
                    <td className="py-2">Headers (Key:Value format, repeatable)</td>
                  </tr>
                  <tr className="border-b border-dark-border">
                    <td className="py-2"><code className="bg-gray-900 px-2 py-1 rounded">-d, --data</code></td>
                    <td className="py-2">Request body (JSON string or @file)</td>
                  </tr>
                  <tr className="border-b border-dark-border">
                    <td className="py-2"><code className="bg-gray-900 px-2 py-1 rounded">-f, --file</code></td>
                    <td className="py-2">Upload files (name=@path format)</td>
                  </tr>
                  <tr className="border-b border-dark-border">
                    <td className="py-2"><code className="bg-gray-900 px-2 py-1 rounded">-t, --timeout</code></td>
                    <td className="py-2">Request timeout in milliseconds</td>
                  </tr>
                  <tr className="border-b border-dark-border">
                    <td className="py-2"><code className="bg-gray-900 px-2 py-1 rounded">-x, --proxy</code></td>
                    <td className="py-2">HTTP proxy URL (http://host:port)</td>
                  </tr>
                  <tr className="border-b border-dark-border">
                    <td className="py-2"><code className="bg-gray-900 px-2 py-1 rounded">-a, --assert</code></td>
                    <td className="py-2">Response assertions (repeatable)</td>
                  </tr>
                  <tr className="border-b border-dark-border">
                    <td className="py-2"><code className="bg-gray-900 px-2 py-1 rounded">-e, --extract</code></td>
                    <td className="py-2">Extract variables (varName=$.path format)</td>
                  </tr>
                  <tr className="border-b border-dark-border">
                    <td className="py-2"><code className="bg-gray-900 px-2 py-1 rounded">--no-redirect</code></td>
                    <td className="py-2">Don&apos;t follow redirects</td>
                  </tr>
                  <tr className="border-b border-dark-border">
                    <td className="py-2"><code className="bg-gray-900 px-2 py-1 rounded">--no-cookies</code></td>
                    <td className="py-2">Disable automatic cookie handling</td>
                  </tr>
                  <tr className="border-b border-dark-border">
                    <td className="py-2"><code className="bg-gray-900 px-2 py-1 rounded">--no-save</code></td>
                    <td className="py-2">Don&apos;t save to history</td>
                  </tr>
                  <tr>
                    <td className="py-2"><code className="bg-gray-900 px-2 py-1 rounded">--show-headers</code></td>
                    <td className="py-2">Display response headers</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div id="send-examples" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Examples</h3>
            <div className="space-y-4">
              <div>
                <p className="text-gray-300 mb-2">Simple GET request:</p>
                <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
                  <pre className="text-sm text-gray-300">
                    <code>{`pingpong send GET https://api.github.com/users/octocat`}</code>
                  </pre>
                </div>
              </div>

              <div>
                <p className="text-gray-300 mb-2">POST with JSON body:</p>
                <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
                  <pre className="text-sm text-gray-300">
                    <code>{`pingpong send POST https://api.mockly.codes/users \\
  -H "Content-Type: application/json" \\
  -d '{"name":"John","email":"john@example.com"}'`}</code>
                  </pre>
                </div>
              </div>

              <div>
                <p className="text-gray-300 mb-2">POST with file body:</p>
                <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
                  <pre className="text-sm text-gray-300">
                    <code>{`pingpong send POST https://api.mockly.codes/users -d @body.json`}</code>
                  </pre>
                </div>
              </div>

              <div>
                <p className="text-gray-300 mb-2">File upload:</p>
                <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
                  <pre className="text-sm text-gray-300">
                    <code>{`pingpong send POST https://api.mockly.codes/upload \\
  -f "avatar=@photo.jpg" \\
  -f "document=@file.pdf"`}</code>
                  </pre>
                </div>
              </div>

              <div>
                <p className="text-gray-300 mb-2">With proxy:</p>
                <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
                  <pre className="text-sm text-gray-300">
                    <code>{`pingpong send GET https://api.mockly.codes/data \\
  -x http://proxy.example.com:8080`}</code>
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Mode */}
      <section id="interactive-mode" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Interactive Mode</h2>
        
        <p className="text-gray-300 mb-6">
          Use interactive mode to build requests with guided prompts. Perfect for exploring APIs or 
          when you&apos;re not sure of the exact command syntax.
        </p>

        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
          <pre className="text-sm text-gray-300">
            <code>{`pingpong request
# or
pp request`}</code>
          </pre>
        </div>

        <p className="text-gray-300 mb-4">
          Interactive mode will guide you through:
        </p>
        <ul className="list-disc list-inside space-y-2 text-gray-300 mb-6">
          <li>Selecting HTTP method</li>
          <li>Entering URL</li>
          <li>Adding headers</li>
          <li>Setting request body</li>
          <li>Configuring options (timeout, proxy, etc.)</li>
        </ul>
      </section>

      {/* Collections */}
      <section id="collections" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Collections</h2>
        
        <p className="text-gray-300 mb-6">
          Collections allow you to organize and run multiple requests together. Perfect for API workflows 
          and testing sequences.
        </p>

        <div className="space-y-8">
          <div id="creating-collections" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Creating Collections</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong collection:create my-api --base-url https://api.mockly.codes`}</code>
              </pre>
            </div>
          </div>

          <div id="adding-requests" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Adding Requests</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong collection:add my-api login \\
  -m POST \\
  -u /auth/login \\
  -d '{"email":"user@example.com","password":"pass"}' \\
  -e "token=$.token" \\
  -a "status == 200"

pingpong collection:add my-api get-profile \\
  -m GET \\
  -u /users/me \\
  -H "Authorization: Bearer {{token}}"`}</code>
              </pre>
            </div>
          </div>

          <div id="running-collections" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Running Collections</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`# Run collection
pingpong collection:run my-api -e dev

# Run from JSON file
pingpong collection:run collection.json --file

# Show headers
pingpong collection:run my-api --show-headers`}</code>
              </pre>
            </div>
          </div>

          <div id="collection-commands" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Collection Commands</h3>
            <div className="pl-6 border-l-4 border-accent-cyan">
              <ul className="space-y-2 text-gray-300 text-sm">
                <li><code className="bg-gray-900 px-2 py-1 rounded">collection:create</code> - Create new collection</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">collection:add</code> - Add request to collection</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">collection:run</code> - Run collection</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">collection:list</code> - List all collections</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">collection:export</code> - Export collection to JSON</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">collection:import</code> - Import collection from JSON</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Environments */}
      <section id="environments" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Environments</h2>
        
        <p className="text-gray-300 mb-6">
          Environments let you manage different configurations (dev, staging, prod) and use variables 
          in your requests.
        </p>

        <div className="space-y-8">
          <div id="creating-environments" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Creating Environments</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong env:create dev
pingpong env:set dev BASE_URL https://dev-api.example.com
pingpong env:set dev API_KEY dev_key_123`}</code>
              </pre>
            </div>
          </div>

          <div id="using-variables" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Using Variables</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong env:use dev
pingpong send GET "{{BASE_URL}}/users" -H "X-API-Key: {{API_KEY}}"`}</code>
              </pre>
            </div>
            <p className="text-gray-300 text-sm">
              Variables support multiple formats: <code className="bg-gray-900 px-2 py-1 rounded">{'{{VAR}}'}</code>, 
              <code className="bg-gray-900 px-2 py-1 rounded">{'${VAR}'}</code>, or <code className="bg-gray-900 px-2 py-1 rounded">$VAR</code>.
            </p>
          </div>

          <div id="environment-commands" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Environment Commands</h3>
            <div className="pl-6 border-l-4 border-accent-cyan">
              <ul className="space-y-2 text-gray-300 text-sm">
                <li><code className="bg-gray-900 px-2 py-1 rounded">env:create</code> - Create new environment</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">env:set</code> - Set variable in environment</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">env:get</code> - Get variable value</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">env:use</code> - Switch active environment</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">env:list</code> - List all environments</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Request Chaining */}
      <section id="request-chaining" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Request Chaining</h2>
        
        <p className="text-gray-300 mb-6">
          Extract values from responses and use them in subsequent requests. Perfect for authentication 
          flows and dependent API calls.
        </p>

        <div className="space-y-8">
          <div id="extracting-values" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Extracting Values</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong send POST https://api.mockly.codes/auth/login \\
  -d '{"email":"user@example.com","password":"pass"}' \\
  --extract "token=$.token" \\
  --extract "userId=$.user.id"`}</code>
              </pre>
            </div>
          </div>

          <div id="using-extracted-values" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Using Extracted Values</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong send GET https://api.mockly.codes/users/me \\
  -H "Authorization: Bearer {{token}}"`}</code>
              </pre>
            </div>
            <p className="text-gray-300 text-sm">
              Extracted variables are available in subsequent requests using the <code className="bg-gray-900 px-2 py-1 rounded">{'{{VAR}}'}</code> syntax.
            </p>
          </div>

          <div id="jsonpath-syntax" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">JSONPath Syntax</h3>
            <div className="pl-6 border-l-4 border-accent-cyan">
              <ul className="space-y-2 text-gray-300 text-sm">
                <li><code className="bg-gray-900 px-2 py-1 rounded">$.property</code> - Root property</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">$.nested.value</code> - Nested property</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">$.array[0]</code> - Array element by index</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">$.array[*]</code> - All array elements</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">$.array[-1]</code> - Last array element</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Assertions */}
      <section id="assertions" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Assertions</h2>
        
        <p className="text-gray-300 mb-6">
          Validate responses automatically. Perfect for CI/CD pipelines and automated testing.
        </p>

        <div className="space-y-8">
          <div id="status-assertions" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Status Assertions</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong send GET https://api.mockly.codes/health \\
  -a "status == 200" \\
  -a "status >= 200 && status < 300"`}</code>
              </pre>
            </div>
          </div>

          <div id="header-assertions" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Header Assertions</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong send GET https://api.mockly.codes \\
  -a "header.content-type == 'application/json'" \\
  -a "header.cache-control exists"`}</code>
              </pre>
            </div>
          </div>

          <div id="body-assertions" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Body Assertions</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong send GET https://api.mockly.codes/users/1 \\
  -a "body.id == 1" \\
  -a "body.email exists" \\
  -a "body.email contains '@example.com'" \\
  -a "body.items.length > 0"`}</code>
              </pre>
            </div>
          </div>

          <div id="timing-assertions" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Timing Assertions</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong send GET https://api.mockly.codes/data \\
  -a "time < 1000"  # Response time less than 1 second`}</code>
              </pre>
            </div>
          </div>

          <div id="supported-operators" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Supported Operators</h3>
            <div className="pl-6 border-l-4 border-accent-cyan">
              <ul className="space-y-2 text-gray-300 text-sm">
                <li><code className="bg-gray-900 px-2 py-1 rounded">==</code>, <code className="bg-gray-900 px-2 py-1 rounded">!=</code> - Equality</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">&gt;</code>, <code className="bg-gray-900 px-2 py-1 rounded">&gt;=</code>, <code className="bg-gray-900 px-2 py-1 rounded">&lt;</code>, <code className="bg-gray-900 px-2 py-1 rounded">&lt;=</code> - Comparison</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">exists</code> - Property exists</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">contains</code> - String/array contains</li>
                <li><code className="bg-gray-900 px-2 py-1 rounded">startsWith</code>, <code className="bg-gray-900 px-2 py-1 rounded">endsWith</code> - String operations</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Load Testing */}
      <section id="load-testing" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Load Testing</h2>
        
        <p className="text-gray-300 mb-6">
          Performance test your APIs with concurrent requests and detailed metrics.
        </p>

        <div className="space-y-8">
          <div id="basic-load-test" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Basic Load Test</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong load https://api.mockly.codes/users \\
  -n 100 \\
  -c 10`}</code>
              </pre>
            </div>
            <p className="text-gray-300 text-sm mb-4">
              <code className="bg-gray-900 px-2 py-1 rounded">-n</code> = total requests, 
              <code className="bg-gray-900 px-2 py-1 rounded">-c</code> = concurrent requests
            </p>
          </div>

          <div id="duration-based-test" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Duration-Based Test</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong load https://api.mockly.codes/health \\
  --duration 60 \\
  --rate 20 \\
  -c 20`}</code>
              </pre>
            </div>
            <p className="text-gray-300 text-sm">
              Run for 60 seconds at 20 requests/second with 20 concurrent connections.
            </p>
          </div>

          <div id="collection-load-test" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Collection Load Test</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong collection:run my-api --load -n 50 -c 5`}</code>
              </pre>
            </div>
          </div>

          <div id="metrics-provided" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Metrics Provided</h3>
            <div className="pl-6 border-l-4 border-accent-cyan">
              <ul className="space-y-2 text-gray-300 text-sm">
                <li><strong className="text-white">Latency:</strong> min, mean, median, p95, p99, max</li>
                <li><strong className="text-white">Throughput:</strong> requests/sec, bytes/sec</li>
                <li><strong className="text-white">Status Codes:</strong> Distribution of HTTP status codes</li>
                <li><strong className="text-white">Virtual Users:</strong> Concurrent user statistics</li>
                <li><strong className="text-white">Errors:</strong> Error breakdown and types</li>
              </ul>
            </div>
          </div>

          <div id="export-results" className="scroll-mt-20">
            <h3 className="text-2xl font-semibold text-white mb-3">Export Results</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong load https://api.mockly.codes/users -n 100 -c 10 -o results.json`}</code>
              </pre>
            </div>
            <p className="text-gray-300 text-sm">
              Export load test results to JSON for further analysis.
            </p>
          </div>
        </div>
      </section>

      {/* Cookies */}
      <section id="cookies" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Cookie Management</h2>
        
        <p className="text-gray-300 mb-6">
          PingPong automatically handles cookies, but you can also manage them manually.
        </p>

        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold text-white mb-3">List Cookies</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong cookies`}</code>
              </pre>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Clear Cookies</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong cookies:clear
pingpong cookies:clear example.com  # Clear for specific domain`}</code>
              </pre>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Export/Import</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong cookies:export cookies.json
pingpong cookies:import cookies.json`}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* History */}
      <section id="history" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Request History</h2>
        
        <p className="text-gray-300 mb-6">
          All requests are automatically saved to history (unless <code className="bg-gray-900 px-2 py-1 rounded">--no-save</code> is used).
        </p>

        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold text-white mb-3">View History</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong history`}</code>
              </pre>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Clear History</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong history --clear`}</code>
              </pre>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Export/Import</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong history --export history.json
pingpong history --import history.json`}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Configuration */}
      <section id="configuration" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">Configuration</h2>
        
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold text-white mb-3">View Config</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong config`}</code>
              </pre>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Set Configuration</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300">
                <code>{`pingpong config --set defaultTimeout=5000
pingpong config --set maxHistoryItems=200`}</code>
              </pre>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Storage Location</h3>
            <p className="text-gray-300 mb-4">
              All data is stored in <code className="bg-gray-900 px-2 py-1 rounded">~/.config/pingpong/</code>:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-300 mb-4">
              <li><code className="bg-gray-900 px-2 py-1 rounded">collections.json</code> - Request collections</li>
              <li><code className="bg-gray-900 px-2 py-1 rounded">environments.json</code> - Environment variables</li>
              <li><code className="bg-gray-900 px-2 py-1 rounded">history.json</code> - Request history</li>
              <li><code className="bg-gray-900 px-2 py-1 rounded">cookies.json</code> - Cookie storage</li>
              <li><code className="bg-gray-900 px-2 py-1 rounded">config.json</code> - CLI configuration</li>
            </ul>
          </div>
        </div>
      </section>

      {/* CI/CD */}
      <section id="cicd" className="mb-16 scroll-mt-20">
        <h2 className="text-3xl font-bold text-white mb-4">CI/CD Integration</h2>
        
        <p className="text-gray-300 mb-6">
          Use PingPong CLI in your CI/CD pipelines for automated API testing.
        </p>

        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold text-white mb-3">GitHub Actions Example</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
              <pre className="text-sm text-gray-300 overflow-x-auto">
                <code>{`name: API Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Install PingPong CLI
        run: npm install -g @pingpong/cli
      
      - name: Run API tests
        run: |
          pingpong send GET $\{\{ secrets.API_URL \}\}/health \\
            --assert "status == 200" \\
            --assert "time < 2000" \\
            --no-save`}</code>
              </pre>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Exit Codes</h3>
            <p className="text-gray-300 mb-4">
              PingPong CLI uses proper exit codes for CI/CD:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-300 mb-4">
              <li><code className="bg-gray-900 px-2 py-1 rounded">0</code> - Success (all assertions passed)</li>
              <li><code className="bg-gray-900 px-2 py-1 rounded">1</code> - Failure (assertions failed or request error)</li>
            </ul>
          </div>
        </div>
      </section>
    </DocLayout>
  )
}
