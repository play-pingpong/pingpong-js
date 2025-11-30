import { Link } from 'react-router-dom'
import { Chrome, Terminal, Code2, ArrowRight, BookOpen, Zap } from 'lucide-react'

export default function DocsHome() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-24">
        {/* Hero Section */}
        <div className="max-w-4xl mx-auto text-center mb-20">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-accent-cyan/5 via-accent-emerald/5 to-primary-400/5 border border-accent-cyan/20 rounded-full px-6 py-3 mb-8 backdrop-blur-md">
            <BookOpen className="text-accent-cyan" size={20} />
            <span className="text-sm font-semibold text-gray-200">Complete Documentation</span>
          </div>
          <h1 className="text-5xl lg:text-6xl font-bold text-white mb-6">Documentation</h1>
          <p className="text-xl text-gray-300 leading-relaxed">
            Complete guides and references for all PingPong products
          </p>
        </div>

        {/* Product Cards */}
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto mb-24">
          {/* Extension Docs */}
          <Link 
            to="/docs/extension"
            className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-xl p-8 hover:border-accent-cyan transition-all hover:shadow-2xl hover:shadow-accent-cyan/20 hover:-translate-y-2"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-accent-cyan/5 to-transparent rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="relative">
              <div className="w-14 h-14 bg-accent-cyan/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Chrome className="text-accent-cyan" size={28} />
              </div>
              <h2 className="text-2xl font-bold text-white mb-3">Extension</h2>
              <p className="text-gray-400 mb-6 leading-relaxed">
                Learn how to test APIs using the browser extension
              </p>
              <div className="inline-flex items-center gap-2 text-accent-cyan font-semibold group-hover:gap-3 transition-all">
                Get Started <ArrowRight size={18} />
              </div>
            </div>
          </Link>

          {/* CLI Docs */}
          <Link 
            to="/docs/cli"
            className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-xl p-8 hover:border-accent-purple transition-all hover:shadow-2xl hover:shadow-accent-purple/20 hover:-translate-y-2"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-accent-purple/5 to-transparent rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="relative">
              <div className="w-14 h-14 bg-accent-purple/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Terminal className="text-accent-purple" size={28} />
              </div>
              <h2 className="text-2xl font-bold text-white mb-3">CLI</h2>
              <p className="text-gray-400 mb-6 leading-relaxed">
                Master the command-line tool for automation and testing
              </p>
              <div className="inline-flex items-center gap-2 text-accent-purple font-semibold group-hover:gap-3 transition-all">
                Get Started <ArrowRight size={18} />
              </div>
            </div>
          </Link>

          {/* Fetch Docs */}
          <Link 
            to="/docs/fetch"
            className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-xl p-8 hover:border-accent-emerald transition-all hover:shadow-2xl hover:shadow-accent-emerald/20 hover:-translate-y-2"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-accent-emerald/5 to-transparent rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="relative">
              <div className="w-14 h-14 bg-accent-emerald/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Code2 className="text-accent-emerald" size={28} />
              </div>
              <h2 className="text-2xl font-bold text-white mb-3">Fetch</h2>
              <p className="text-gray-400 mb-6 leading-relaxed">
                Universal HTTP client for Node.js and browsers
              </p>
              <div className="inline-flex items-center gap-2 text-accent-emerald font-semibold group-hover:gap-3 transition-all">
                Get Started <ArrowRight size={18} />
              </div>
            </div>
          </Link>
        </div>

        {/* Common Topics */}
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold text-white mb-12 text-center">Common Topics</h2>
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
    <div className="group relative bg-dark-surface/30 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 hover:border-accent-cyan/50 transition-all hover:shadow-lg hover:shadow-accent-cyan/10 hover:-translate-y-1">
      <div className="absolute inset-0 bg-gradient-to-br from-accent-cyan/5 to-transparent rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
      <div className="relative">
        <div className="flex items-start gap-3 mb-3">
          <div className="w-2 h-2 rounded-full bg-accent-cyan mt-2 group-hover:scale-150 transition-transform"></div>
          <h3 className="text-xl font-bold text-white group-hover:text-accent-cyan transition-colors">{title}</h3>
        </div>
        <p className="text-gray-400 leading-relaxed pl-5">{description}</p>
      </div>
    </div>
  )
}
