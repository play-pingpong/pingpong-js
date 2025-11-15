import Link from 'next/link'
import { ArrowLeft, Terminal, Book } from 'lucide-react'

export default function CLIDocs() {
  return (
    <div className="container mx-auto px-4 py-12">
      <div className="max-w-4xl mx-auto">
        <Link href="/" className="inline-flex items-center text-primary-600 hover:text-primary-700 mb-8">
          <ArrowLeft size={20} className="mr-2" />
          Back to Home
        </Link>

        <div className="flex items-center gap-4 mb-6">
          <Terminal size={48} className="text-primary-600" />
          <h1 className="text-4xl font-bold">CLI Documentation</h1>
        </div>

        <p className="text-xl text-gray-600 mb-12">
          Powerful command-line tool for API testing, automation, and CI/CD integration.
        </p>

        <div className="grid md:grid-cols-2 gap-6 mb-12">
          <DocCard 
            title="Installation"
            description="Install the PingPong CLI via npm"
            href="/docs/cli/installation"
          />
          <DocCard 
            title="Send Command"
            description="Make HTTP requests from the command line"
            href="/docs/cli/send"
          />
          <DocCard 
            title="Load Testing"
            description="Performance test your APIs with concurrent requests"
            href="/docs/cli/load-test"
          />
          <DocCard 
            title="Collections"
            description="Manage and run saved request collections"
            href="/docs/cli/collections"
          />
          <DocCard 
            title="Environments"
            description="Work with environment variables in CLI"
            href="/docs/cli/environments"
          />
          <DocCard 
            title="Cookies"
            description="Manage authentication cookies and sessions"
            href="/docs/cli/cookies"
          />
          <DocCard 
            title="Import/Export"
            description="Import cURL commands and export collections"
            href="/docs/cli/import-export"
          />
          <DocCard 
            title="CI/CD Integration"
            description="Use PingPong CLI in your pipelines"
            href="/docs/cli/cicd"
          />
        </div>

        <div className="bg-primary-50 rounded-lg p-8">
          <h2 className="text-2xl font-semibold mb-4">Quick Start</h2>
          <div className="bg-gray-900 text-gray-100 rounded-lg p-6 mb-4">
            <pre className="text-sm overflow-x-auto">
<code>{`# Install globally
npm install -g pingpong-cli

# Make a request
pingpong send GET https://api.example.com/users

# Or use the short alias
pp send GET https://api.example.com/users

# Load test an endpoint
pp load-test https://api.example.com/health \\
  --concurrent 10 \\
  --requests 100`}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  )
}

function DocCard({ title, description, href }: { title: string, description: string, href: string }) {
  return (
    <Link 
      href={href}
      className="block bg-white border border-gray-200 rounded-lg p-6 hover:border-primary-600 hover:shadow-md transition group"
    >
      <div className="flex items-start justify-between mb-2">
        <h3 className="text-xl font-semibold text-gray-900 group-hover:text-primary-600">{title}</h3>
        <Book size={20} className="text-gray-400 group-hover:text-primary-600" />
      </div>
      <p className="text-gray-600">{description}</p>
    </Link>
  )
}
