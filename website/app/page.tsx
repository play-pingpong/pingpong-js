import Link from 'next/link'
import { ArrowRight, Zap, Terminal, Code2, Chrome } from 'lucide-react'

export default function Home() {
  return (
    <div className="bg-gradient-to-b from-white to-gray-50">
      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20 text-center">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
            API Testing Made <span className="text-primary-600">Effortless</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8 leading-relaxed">
            PingPong is a modern API testing ecosystem with a browser extension, 
            powerful CLI, and flexible core library. Test, debug, and document your APIs 
            with ease.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link 
              href="/docs/extension" 
              className="bg-primary-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-primary-700 transition flex items-center gap-2"
            >
              Get Started <ArrowRight size={20} />
            </Link>
            <Link 
              href="/docs" 
              className="bg-white text-primary-600 px-8 py-3 rounded-lg font-semibold border-2 border-primary-600 hover:bg-primary-50 transition"
            >
              View Docs
            </Link>
          </div>
        </div>
      </section>

      {/* Why PingPong Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-4">Why PingPong?</h2>
          <p className="text-gray-600 text-center mb-12 text-lg">
            Born from the need for a lightweight, flexible, and developer-friendly API testing tool
          </p>
          
          <div className="prose prose-lg max-w-none">
            <div className="bg-white rounded-lg p-8 shadow-sm mb-6">
              <h3 className="text-2xl font-semibold mb-4 text-gray-900">The Problem</h3>
              <p className="text-gray-700">
                Existing API testing tools are often bloated, cloud-dependent, or require complex setups. 
                Developers needed something that &ldquo;just works&rdquo; - whether in the browser, terminal, or 
                integrated into their code.
              </p>
            </div>

            <div className="bg-white rounded-lg p-8 shadow-sm mb-6">
              <h3 className="text-2xl font-semibold mb-4 text-gray-900">The Solution</h3>
              <p className="text-gray-700 mb-4">
                PingPong provides three ways to test your APIs, all sharing the same powerful core:
              </p>
              <ul className="space-y-2 text-gray-700">
                <li className="flex items-start">
                  <Chrome className="mr-2 mt-1 text-primary-600 flex-shrink-0" size={20} />
                  <span><strong>Browser Extension:</strong> Test APIs directly in Chrome/Firefox with a clean, intuitive UI</span>
                </li>
                <li className="flex items-start">
                  <Terminal className="mr-2 mt-1 text-primary-600 flex-shrink-0" size={20} />
                  <span><strong>CLI Tool:</strong> Automate API tests, integrate with CI/CD, or use in scripts</span>
                </li>
                <li className="flex items-start">
                  <Code2 className="mr-2 mt-1 text-primary-600 flex-shrink-0" size={20} />
                  <span><strong>Core Library:</strong> Embed API testing directly in your Node.js applications</span>
                </li>
              </ul>
            </div>

            <div className="bg-primary-50 rounded-lg p-8 shadow-sm">
              <h3 className="text-2xl font-semibold mb-4 text-gray-900">Core Philosophy</h3>
              <ul className="space-y-3 text-gray-700">
                <li><strong>🚀 Fast & Lightweight:</strong> No unnecessary dependencies or bloat</li>
                <li><strong>🔒 Privacy-First:</strong> All data stays local, no cloud sync required</li>
                <li><strong>🛠️ Developer-Friendly:</strong> Built by developers, for developers</li>
                <li><strong>🔄 Flexible:</strong> Use it your way - UI, CLI, or programmatically</li>
                <li><strong>📦 Independent Packaging:</strong> Use only what you need</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Products Section */}
      <section className="container mx-auto px-4 py-16 bg-gray-50">
        <h2 className="text-3xl font-bold text-center mb-12">Choose Your Tool</h2>
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {/* Extension Card */}
          <div className="bg-white rounded-lg p-8 shadow-md hover:shadow-lg transition">
            <Chrome className="text-primary-600 mb-4" size={48} />
            <h3 className="text-2xl font-semibold mb-4">Browser Extension</h3>
            <p className="text-gray-600 mb-6">
              Beautiful UI for testing APIs directly in your browser. Save requests, 
              manage collections, and view responses instantly.
            </p>
            <Link 
              href="/docs/extension" 
              className="text-primary-600 font-semibold hover:text-primary-700 flex items-center gap-2"
            >
              Learn More <ArrowRight size={16} />
            </Link>
          </div>

          {/* CLI Card */}
          <div className="bg-white rounded-lg p-8 shadow-md hover:shadow-lg transition">
            <Terminal className="text-primary-600 mb-4" size={48} />
            <h3 className="text-2xl font-semibold mb-4">CLI Tool</h3>
            <p className="text-gray-600 mb-6">
              Powerful command-line interface for API testing, load testing, and 
              automation. Perfect for CI/CD pipelines.
            </p>
            <Link 
              href="/docs/cli" 
              className="text-primary-600 font-semibold hover:text-primary-700 flex items-center gap-2"
            >
              Learn More <ArrowRight size={16} />
            </Link>
          </div>

          {/* Core Card */}
          <div className="bg-white rounded-lg p-8 shadow-md hover:shadow-lg transition">
            <Code2 className="text-primary-600 mb-4" size={48} />
            <h3 className="text-2xl font-semibold mb-4">Core Library</h3>
            <p className="text-gray-600 mb-6">
              TypeScript library for programmatic API testing. Integrate directly 
              into your Node.js applications.
            </p>
            <Link 
              href="/docs/core" 
              className="text-primary-600 font-semibold hover:text-primary-700 flex items-center gap-2"
            >
              Learn More <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16">
        <h2 className="text-3xl font-bold text-center mb-12">Features Across All Products</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          <FeatureCard 
            icon={<Zap />}
            title="Request Management"
            description="Save, organize, and reuse API requests with collections"
          />
          <FeatureCard 
            icon={<Zap />}
            title="Environment Variables"
            description="Manage different environments (dev, staging, prod) easily"
          />
          <FeatureCard 
            icon={<Zap />}
            title="Load Testing"
            description="Test API performance with concurrent requests and detailed metrics"
          />
          <FeatureCard 
            icon={<Zap />}
            title="Cookie Management"
            description="Handle authentication cookies and sessions automatically"
          />
          <FeatureCard 
            icon={<Zap />}
            title="Import/Export"
            description="Share requests and collections with your team via JSON files"
          />
          <FeatureCard 
            icon={<Zap />}
            title="cURL Support"
            description="Import cURL commands directly into PingPong"
          />
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-primary-600 text-white py-16">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Get Started?</h2>
          <p className="text-xl mb-8 opacity-90">
            Choose your preferred way to work with PingPong
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link 
              href="/docs/extension/installation" 
              className="bg-white text-primary-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition"
            >
              Install Extension
            </Link>
            <Link 
              href="/docs/cli/installation" 
              className="bg-primary-700 text-white px-8 py-3 rounded-lg font-semibold hover:bg-primary-800 transition border-2 border-white"
            >
              Install CLI
            </Link>
            <Link 
              href="/docs/core/installation" 
              className="bg-primary-700 text-white px-8 py-3 rounded-lg font-semibold hover:bg-primary-800 transition border-2 border-white"
            >
              Use Core Library
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <div className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition">
      <div className="text-primary-600 mb-3">{icon}</div>
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-gray-600 text-sm">{description}</p>
    </div>
  )
}
