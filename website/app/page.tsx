import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, Zap, Terminal, Code2, Chrome, Github } from 'lucide-react'

export default function Home() {
  return (
    <div className="bg-dark-bg">
      {/* Full Screen Hero Banner */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden">
        {/* Banner Image */}
        <div className="absolute inset-0 z-0">
          <Image 
            src="/images/banner.webp" 
            alt="PingPong Extension"
            fill
            className="object-cover object-center opacity-40"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-b from-dark-bg/60 via-dark-bg/80 to-dark-bg"></div>
        </div>

        {/* Hero Content */}
        <div className="relative z-10 container mx-auto px-4 text-center">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 drop-shadow-lg">
              API Testing Made <span className="text-primary-400">Effortless</span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-200 mb-8 leading-relaxed drop-shadow">
              A modern API testing ecosystem with browser extension, powerful CLI, and flexible core library.
              Test, debug, and document your APIs with ease.
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <Link 
                href="/docs/extension/installation" 
                className="bg-primary-600 text-white px-8 py-4 rounded-lg font-semibold hover:bg-primary-700 transition flex items-center gap-2 shadow-lg"
              >
                Get Started <ArrowRight size={20} />
              </Link>
              <Link 
                href="/docs" 
                className="bg-dark-surface text-white px-8 py-4 rounded-lg font-semibold border-2 border-primary-600 hover:bg-dark-surface/80 transition shadow-lg"
              >
                View Docs
              </Link>
              <a 
                href="https://github.com/0xdps/pingpong-extension" 
                target="_blank"
                rel="noopener noreferrer"
                className="bg-gray-800 text-white px-8 py-4 rounded-lg font-semibold hover:bg-gray-700 transition flex items-center gap-2 shadow-lg"
              >
                <Github size={20} /> GitHub
              </a>
            </div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 animate-bounce">
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
        </div>
      </section>

      {/* Why PingPong Section */}
      <section className="container mx-auto px-4 py-20">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-4xl font-bold text-center mb-4 text-white">Why PingPong?</h2>
          <p className="text-gray-300 text-center mb-12 text-lg">
            Born from the need for a lightweight, flexible, and developer-friendly API testing tool
          </p>
          
          <div className="prose prose-lg max-w-none">
            <div className="bg-dark-surface border border-dark-border rounded-lg p-8 shadow-xl mb-6">
              <h3 className="text-2xl font-semibold mb-4 text-white">The Problem</h3>
              <p className="text-gray-300">
                Existing API testing tools are often bloated, cloud-dependent, or require complex setups. 
                Developers needed something that &ldquo;just works&rdquo; - whether in the browser, terminal, or 
                integrated into their code.
              </p>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-8 shadow-xl mb-6">
              <h3 className="text-2xl font-semibold mb-4 text-white">The Solution</h3>
              <p className="text-gray-300 mb-4">
                PingPong provides three ways to test your APIs, all sharing the same powerful core:
              </p>
              <ul className="space-y-2 text-gray-300">
                <li className="flex items-start">
                  <Chrome className="mr-2 mt-1 text-primary-400 flex-shrink-0" size={20} />
                  <span><strong className="text-white">Browser Extension:</strong> Test APIs directly in Chrome/Firefox with a clean, intuitive UI</span>
                </li>
                <li className="flex items-start">
                  <Terminal className="mr-2 mt-1 text-primary-400 flex-shrink-0" size={20} />
                  <span><strong className="text-white">CLI Tool:</strong> Automate API tests, integrate with CI/CD, or use in scripts</span>
                </li>
                <li className="flex items-start">
                  <Code2 className="mr-2 mt-1 text-primary-400 flex-shrink-0" size={20} />
                  <span><strong className="text-white">Core Library:</strong> Embed API testing directly in your Node.js applications</span>
                </li>
              </ul>
            </div>

            <div className="bg-gradient-to-br from-primary-900/30 to-primary-800/20 border border-primary-700/50 rounded-lg p-8 shadow-xl">
              <h3 className="text-2xl font-semibold mb-4 text-white">Core Philosophy</h3>
              <ul className="space-y-3 text-gray-300">
                <li><strong className="text-white">🚀 Fast & Lightweight:</strong> No unnecessary dependencies or bloat</li>
                <li><strong className="text-white">🔒 Privacy-First:</strong> All data stays local, no cloud sync required</li>
                <li><strong className="text-white">🛠️ Developer-Friendly:</strong> Built by developers, for developers</li>
                <li><strong className="text-white">🔄 Flexible:</strong> Use it your way - UI, CLI, or programmatically</li>
                <li><strong className="text-white">📦 Independent Packaging:</strong> Use only what you need</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Products Section */}
      <section className="container mx-auto px-4 py-20 bg-dark-surface/30">
        <h2 className="text-4xl font-bold text-center mb-12 text-white">Choose Your Tool</h2>
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {/* Extension Card */}
          <div className="bg-dark-surface border border-dark-border rounded-lg p-8 shadow-xl hover:shadow-2xl hover:border-primary-600/50 transition-all">
            <Chrome className="text-primary-400 mb-4" size={48} />
            <h3 className="text-2xl font-semibold mb-4 text-white">Browser Extension</h3>
            <p className="text-gray-300 mb-6">
              Beautiful UI for testing APIs directly in your browser. Save requests, 
              manage collections, and view responses instantly.
            </p>
            <Link 
              href="/docs/extension/installation" 
              className="text-primary-400 font-semibold hover:text-primary-300 flex items-center gap-2"
            >
              Learn More <ArrowRight size={16} />
            </Link>
          </div>

          {/* CLI Card */}
          <div className="bg-dark-surface border border-dark-border rounded-lg p-8 shadow-xl hover:shadow-2xl hover:border-primary-600/50 transition-all">
            <Terminal className="text-primary-400 mb-4" size={48} />
            <h3 className="text-2xl font-semibold mb-4 text-white">CLI Tool</h3>
            <p className="text-gray-300 mb-6">
              Powerful command-line interface for API testing, load testing, and 
              automation. Perfect for CI/CD pipelines.
            </p>
            <Link 
              href="/docs/cli/installation" 
              className="text-primary-400 font-semibold hover:text-primary-300 flex items-center gap-2"
            >
              Learn More <ArrowRight size={16} />
            </Link>
          </div>

          {/* Core Card */}
          <div className="bg-dark-surface border border-dark-border rounded-lg p-8 shadow-xl hover:shadow-2xl hover:border-primary-600/50 transition-all">
            <Code2 className="text-primary-400 mb-4" size={48} />
            <h3 className="text-2xl font-semibold mb-4 text-white">Core Library</h3>
            <p className="text-gray-300 mb-6">
              TypeScript library for programmatic API testing. Integrate directly 
              into your Node.js applications.
            </p>
            <Link 
              href="/docs/core/installation" 
              className="text-primary-400 font-semibold hover:text-primary-300 flex items-center gap-2"
            >
              Learn More <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-20">
        <h2 className="text-4xl font-bold text-center mb-12 text-white">Features Across All Products</h2>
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
      <section className="bg-gradient-to-r from-primary-900 to-primary-700 text-white py-20">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl font-bold mb-4">Ready to Get Started?</h2>
          <p className="text-xl mb-8 text-gray-100">
            Choose your preferred way to work with PingPong
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link 
              href="/docs/extension/installation" 
              className="bg-white text-primary-700 px-8 py-4 rounded-lg font-semibold hover:bg-gray-100 transition shadow-lg"
            >
              Install Extension
            </Link>
            <Link 
              href="/docs/cli/installation" 
              className="bg-primary-800 text-white px-8 py-4 rounded-lg font-semibold hover:bg-primary-900 transition border-2 border-white shadow-lg"
            >
              Install CLI
            </Link>
            <Link 
              href="/docs/core/installation" 
              className="bg-primary-800 text-white px-8 py-4 rounded-lg font-semibold hover:bg-primary-900 transition border-2 border-white shadow-lg"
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
    <div className="bg-dark-surface border border-dark-border p-6 rounded-lg shadow-lg hover:shadow-xl hover:border-primary-600/50 transition-all">
      <div className="text-primary-400 mb-3">{icon}</div>
      <h3 className="text-lg font-semibold mb-2 text-white">{title}</h3>
      <p className="text-gray-300 text-sm">{description}</p>
    </div>
  )
}
