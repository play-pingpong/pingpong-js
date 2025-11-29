import { Link } from 'react-router-dom'
import { Chrome, Terminal, Code2, ArrowRight } from 'lucide-react'

export default function DocsHome() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-20">
        <div className="max-w-4xl mx-auto text-center mb-16">
          <h1 className="text-4xl font-bold text-white mb-4">Documentation</h1>
          <p className="text-gray-300">
            Complete guides and references for all PingPong products
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto mb-16">
          {/* Extension Docs */}
          <div className="pl-6 border-l-4 border-accent-cyan hover:border-accent-cyan/60 transition">
            <div className="flex items-center gap-3 mb-3">
              <Chrome className="text-accent-cyan" size={24} />
              <h2 className="text-lg font-bold text-white">Extension</h2>
            </div>
            <p className="text-gray-400 text-sm mb-4">
              Learn how to test APIs using the browser extension
            </p>
            <Link 
              href="/docs/extension"
              className="text-accent-cyan font-semibold hover:text-accent-cyan/80 text-sm transition"
            >
              Get Started →
            </Link>
          </div>

          {/* CLI Docs */}
          <div className="pl-6 border-l-4 border-accent-purple hover:border-accent-purple/60 transition">
            <div className="flex items-center gap-3 mb-3">
              <Terminal className="text-accent-purple" size={24} />
              <h2 className="text-lg font-bold text-white">CLI</h2>
            </div>
            <p className="text-gray-400 text-sm mb-4">
              Master the command-line tool for automation and testing
            </p>
            <Link 
              href="/docs/cli"
              className="text-accent-purple font-semibold hover:text-accent-purple/80 text-sm transition"
            >
              Get Started →
            </Link>
          </div>

          {/* Fetch Docs */}
          <div className="pl-6 border-l-4 border-primary-400 hover:border-primary-400/60 transition">
            <div className="flex items-center gap-3 mb-3">
              <Code2 className="text-primary-400" size={24} />
              <h2 className="text-lg font-bold text-white">Fetch</h2>
            </div>
            <p className="text-gray-400 text-sm mb-4">
              Universal HTTP client for Node.js and browsers
            </p>
            <Link 
              href="/docs/fetch"
              className="text-primary-400 font-semibold hover:text-primary-300 text-sm transition"
            >
              Get Started →
            </Link>
          </div>
        </div>

        {/* Common Topics */}
        <div className="max-w-6xl mx-auto">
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
    <div className="pl-6 border-l-2 border-dark-border hover:border-accent-cyan transition">
      <h3 className="text-lg font-semibold mb-2 text-white">{title}</h3>
      <p className="text-gray-400 text-sm">{description}</p>
    </div>
  )
}
