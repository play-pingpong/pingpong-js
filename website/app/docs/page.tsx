import Link from 'next/link'
import { Chrome, Terminal, Code2, ArrowRight } from 'lucide-react'

export default function DocsHome() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-20">
        <div className="max-w-4xl mx-auto text-center mb-16">
          <h1 className="text-5xl font-bold text-white mb-6">Documentation</h1>
          <p className="text-xl text-gray-300">
            Complete guides and references for PingPong Extension, CLI, and Agent
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {/* Extension Docs */}
          <div className="bg-dark-surface border border-dark-border rounded-lg p-8 hover:border-primary-600/50 transition-all">
            <Chrome className="text-primary-400 mb-4" size={48} />
            <h2 className="text-2xl font-semibold mb-4 text-white">Extension</h2>
            <p className="text-gray-300 mb-6">
              Learn how to test APIs using the browser extension
            </p>
            <Link 
              href="/docs/extension/installation"
              className="text-primary-400 font-semibold hover:text-primary-300 flex items-center gap-2"
            >
              Get Started <ArrowRight size={16} />
            </Link>
          </div>

          {/* CLI Docs */}
          <div className="bg-dark-surface border border-dark-border rounded-lg p-8 hover:border-primary-600/50 transition-all">
            <Terminal className="text-primary-400 mb-4" size={48} />
            <h2 className="text-2xl font-semibold mb-4 text-white">CLI</h2>
            <p className="text-gray-300 mb-6">
              Master the command-line tool for automation and testing
            </p>
            <Link 
              href="/docs/cli/installation"
              className="text-primary-400 font-semibold hover:text-primary-300 flex items-center gap-2"
            >
              Get Started <ArrowRight size={16} />
            </Link>
          </div>

          {/* Agent Docs */}
          <div className="bg-dark-surface border border-dark-border rounded-lg p-8 hover:border-primary-600/50 transition-all">
            <Code2 className="text-primary-400 mb-4" size={48} />
            <h2 className="text-2xl font-semibold mb-4 text-white">Agent</h2>
            <p className="text-gray-300 mb-6">
              Universal HTTP client for Node.js and browsers
            </p>
            <Link 
              href="/docs/agent/installation"
              className="text-primary-400 font-semibold hover:text-primary-300 flex items-center gap-2"
            >
              Get Started <ArrowRight size={16} />
            </Link>
          </div>
        </div>

        {/* Common Topics */}
        <div className="max-w-6xl mx-auto mt-16">
          <h2 className="text-3xl font-bold text-white mb-8">Common Topics</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <TopicCard 
              title="Collections & Organization"
              description="Learn how to organize your API requests into collections"
            />
            <TopicCard 
              title="Environment Variables"
              description="Manage variables across different environments"
            />
            <TopicCard 
              title="Authentication"
              description="Handle cookies, tokens, and various auth methods"
            />
            <TopicCard 
              title="Load Testing"
              description="Performance test your APIs with detailed metrics"
            />
            <TopicCard 
              title="Import & Export"
              description="Share collections and import cURL commands"
            />
            <TopicCard 
              title="CI/CD Integration"
              description="Integrate PingPong into your deployment pipelines"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

function TopicCard({ title, description }: { title: string, description: string }) {
  return (
    <div className="bg-dark-surface border border-dark-border p-6 rounded-lg hover:border-primary-600/50 transition-all">
      <h3 className="text-lg font-semibold mb-2 text-white">{title}</h3>
      <p className="text-gray-400 text-sm">{description}</p>
    </div>
  )
}
