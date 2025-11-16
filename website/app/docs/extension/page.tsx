import Link from 'next/link'
import { ArrowLeft, Book, Chrome } from 'lucide-react'

export default function ExtensionDocs() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          <Link href="/" className="inline-flex items-center text-primary-400 hover:text-primary-300 mb-8">
            <ArrowLeft size={20} className="mr-2" />
            Back to Home
          </Link>

          <div className="flex items-center gap-4 mb-6">
            <Chrome size={48} className="text-primary-400" />
            <h1 className="text-4xl font-bold text-white">Browser Extension Documentation</h1>
          </div>

          <p className="text-xl text-gray-300 mb-12">
            Test APIs directly in your browser with a beautiful, intuitive interface.
          </p>

        <div className="grid md:grid-cols-2 gap-6 mb-12">
          <DocCard 
            title="Installation"
            description="Get started with the PingPong browser extension"
            href="/docs/extension/installation"
          />
          <DocCard 
            title="Making Requests"
            description="Send HTTP requests with headers, body, and parameters"
            href="/docs/extension/making-requests"
          />
          <DocCard 
            title="Collections"
            description="Organize and save your API requests"
            href="/docs/extension/collections"
          />
          <DocCard 
            title="Environment Variables"
            description="Manage variables across different environments"
            href="/docs/extension/environments"
          />
          <DocCard 
            title="Authentication"
            description="Handle cookies, tokens, and authentication"
            href="/docs/extension/authentication"
          />
          <DocCard 
            title="Import & Export"
            description="Share collections and import cURL commands"
            href="/docs/extension/import-export"
          />
        </div>

          <div className="bg-dark-surface border border-dark-border rounded-lg p-8">
            <h2 className="text-2xl font-semibold mb-4 text-white">Quick Start</h2>
            <ol className="space-y-4">
              <li className="flex gap-4">
                <span className="flex-shrink-0 w-8 h-8 bg-primary-600 text-white rounded-full flex items-center justify-center font-semibold">1</span>
                <div>
                  <strong className="text-white">Install the extension</strong>
                  <p className="text-gray-300">Download from Chrome Web Store or install manually</p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="flex-shrink-0 w-8 h-8 bg-primary-600 text-white rounded-full flex items-center justify-center font-semibold">2</span>
                <div>
                  <strong className="text-white">Click the extension icon</strong>
                  <p className="text-gray-300">Open PingPong from your browser toolbar</p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="flex-shrink-0 w-8 h-8 bg-primary-600 text-white rounded-full flex items-center justify-center font-semibold">3</span>
                <div>
                  <strong className="text-white">Start testing</strong>
                  <p className="text-gray-300">Enter a URL, select method, and hit send!</p>
                </div>
              </li>
            </ol>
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
      className="block bg-dark-surface border border-dark-border rounded-lg p-6 hover:border-primary-600/50 hover:shadow-xl transition-all group"
    >
      <div className="flex items-start justify-between mb-2">
        <h3 className="text-xl font-semibold text-white group-hover:text-primary-400">{title}</h3>
        <Book size={20} className="text-gray-400 group-hover:text-primary-400" />
      </div>
      <p className="text-gray-300">{description}</p>
    </Link>
  )
}
