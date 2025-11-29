import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, Zap, Terminal, Code2, Chrome, Github } from 'lucide-react'

export default function Home() {
  return (
    <div className="bg-dark-bg">
      {/* Full Screen Hero Banner */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-20">
        {/* Animated Gradient Shapes */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          {/* Large animated cyan blob - top left */}
          <div className="absolute -top-40 -left-40 w-96 h-96 bg-accent-cyan/20 rounded-full blur-3xl animate-pulse"></div>
          
          {/* Large animated purple blob - bottom right */}
          <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-accent-purple/20 rounded-full blur-3xl animate-pulse" style={{animationDelay: '1s'}}></div>
          
          {/* Medium cyan blob - right side */}
          <div className="absolute top-1/3 -right-32 w-64 h-64 bg-accent-cyan/30 rounded-full blur-3xl animate-bounce"></div>
          
          {/* Dark overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-dark-bg/40 via-dark-bg/60 to-dark-bg"></div>
        </div>

        {/* Hero Content */}
        <div className="relative z-10 container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center max-w-7xl mx-auto">
            {/* Left side - Text content */}
            <div>
              <h1 className="text-7xl lg:text-8xl font-black text-white mb-8 leading-tight tracking-tight">
                FLOW<br />THROUGH<br />APIS
              </h1>
              <p className="text-xl text-gray-300 mb-10 leading-relaxed max-w-md">
                PingPong is making APIs simple and intuitive for those building the tools of our time.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link 
                  href="/docs/extension/installation" 
                  className="bg-gradient-to-r from-accent-cyan to-accent-cyan/80 text-dark-bg px-8 py-4 rounded-full font-bold text-lg hover:shadow-xl hover:shadow-accent-cyan/40 transition flex items-center gap-2 shadow-lg"
                >
                  Get Started <ArrowRight size={20} />
                </Link>
                <Link 
                  href="/docs" 
                  className="bg-dark-surface text-white px-8 py-4 rounded-full font-bold text-lg border-2 border-accent-cyan hover:bg-dark-surface/80 hover:shadow-lg hover:shadow-accent-cyan/50 transition shadow-lg"
                >
                  View Docs
                </Link>
              </div>
            </div>

            {/* Right side - Visual elements */}
            <div className="relative h-96 hidden lg:flex items-center justify-center">
              {/* Floating card representation */}
              <div className="absolute inset-0 flex items-center justify-center">
                {/* Terminal-like card */}
                <div className="bg-dark-surface/80 border border-accent-cyan/30 rounded-2xl p-6 backdrop-blur-sm shadow-2xl w-80 h-72 flex flex-col animate-bounce" style={{animationDelay: '0s'}}>
                  <div className="flex gap-2 mb-4">
                    <div className="w-3 h-3 rounded-full bg-accent-cyan/40"></div>
                    <div className="w-3 h-3 rounded-full bg-accent-cyan/30"></div>
                    <div className="w-3 h-3 rounded-full bg-accent-cyan/20"></div>
                  </div>
                  <div className="flex-1 space-y-2 font-mono text-sm">
                    <div className="text-accent-cyan">GET /api/data</div>
                    <div className="text-gray-400">Content-Type: application/json</div>
                    <div className="text-gray-500">Authorization: Bearer token</div>
                  </div>
                </div>

                {/* Floating icon circles */}
                <div className="absolute top-20 right-0 w-20 h-20 bg-accent-cyan rounded-full flex items-center justify-center shadow-lg animate-pulse">
                  <Chrome className="text-dark-bg" size={32} />
                </div>
                
                <div className="absolute bottom-20 left-0 w-16 h-16 bg-accent-purple/80 rounded-full flex items-center justify-center shadow-lg" style={{animation: 'bounce 3s infinite', animationDelay: '0.5s'}}>
                  <Terminal className="text-white" size={24} />
                </div>

                {/* Cyan accent shapes */}
                <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-accent-cyan/10 rounded-full blur-2xl"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 animate-bounce">
          <svg className="w-6 h-6 text-accent-cyan" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
        </div>
      </section>

      {/* Features / Why Section - Minimalist */}
      <section className="container mx-auto px-4 py-20">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-16 text-white">How it works</h2>
          
          <div className="space-y-12">
            {/* Feature 1 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div>
                <h3 className="text-2xl font-bold mb-3 text-white">Browser Extension</h3>
                <p className="text-gray-300 mb-4">Test APIs directly in your browser with a clean, intuitive UI. Save requests, manage collections, and view responses instantly.</p>
                <Link href="/docs/extension" className="text-accent-cyan font-semibold hover:text-accent-cyan/80 transition">
                  Learn more →
                </Link>
              </div>
              <div className="flex justify-center">
                <Chrome className="text-accent-cyan" size={96} />
              </div>
            </div>

            {/* Feature 2 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="flex justify-center md:order-2">
                <Terminal className="text-accent-purple" size={96} />
              </div>
              <div className="md:order-1">
                <h3 className="text-2xl font-bold mb-3 text-white">CLI Tool</h3>
                <p className="text-gray-300 mb-4">Powerful command-line interface for API testing, load testing, and automation. Perfect for CI/CD pipelines and scripts.</p>
                <Link href="/docs/cli" className="text-accent-purple font-semibold hover:text-accent-purple/80 transition">
                  Learn more →
                </Link>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div>
                <h3 className="text-2xl font-bold mb-3 text-white">Fetch Library</h3>
                <p className="text-gray-300 mb-4">Universal HTTP client for Node.js and browsers. Fast, type-safe, and automatic environment detection.</p>
                <Link href="/docs/fetch" className="text-primary-400 font-semibold hover:text-primary-300 transition">
                  Learn more →
                </Link>
              </div>
              <div className="flex justify-center">
                <Code2 className="text-primary-400" size={96} />
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* Core Features Section - Minimalist Grid */}
      <section className="container mx-auto px-4 py-20">
        <h2 className="text-3xl font-bold text-center mb-16 text-white">Powerful features</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
          <div className="p-6 border-l-2 border-accent-cyan hover:border-accent-cyan/60 transition">
            <h3 className="text-lg font-bold mb-2 text-white">Request Management</h3>
            <p className="text-gray-300 text-sm">Save, organize, and reuse API requests with collections</p>
          </div>
          <div className="p-6 border-l-2 border-accent-purple hover:border-accent-purple/60 transition">
            <h3 className="text-lg font-bold mb-2 text-white">Environment Variables</h3>
            <p className="text-gray-300 text-sm">Manage different environments (dev, staging, prod) easily</p>
          </div>
          <div className="p-6 border-l-2 border-primary-400 hover:border-primary-400/60 transition">
            <h3 className="text-lg font-bold mb-2 text-white">Load Testing</h3>
            <p className="text-gray-300 text-sm">Test API performance with concurrent requests and metrics</p>
          </div>
          <div className="p-6 border-l-2 border-accent-cyan hover:border-accent-cyan/60 transition">
            <h3 className="text-lg font-bold mb-2 text-white">Cookie Management</h3>
            <p className="text-gray-300 text-sm">Handle authentication cookies and sessions automatically</p>
          </div>
          <div className="p-6 border-l-2 border-accent-purple hover:border-accent-purple/60 transition">
            <h3 className="text-lg font-bold mb-2 text-white">Import/Export</h3>
            <p className="text-gray-300 text-sm">Share requests and collections with your team via JSON</p>
          </div>
          <div className="p-6 border-l-2 border-primary-400 hover:border-primary-400/60 transition">
            <h3 className="text-lg font-bold mb-2 text-white">cURL Support</h3>
            <p className="text-gray-300 text-sm">Import cURL commands directly into PingPong</p>
          </div>
        </div>
      </section>

      {/* CTA Section - Minimalist */}
      <section className="bg-dark-bg text-white py-20 border-t border-dark-border">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to test?</h2>
          <p className="text-gray-300 mb-8">
            Choose your preferred way to get started with PingPong
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link 
              href="/docs/extension/installation" 
              className="bg-accent-cyan text-dark-bg px-6 py-2.5 rounded-full font-semibold hover:shadow-lg hover:shadow-accent-cyan/40 transition"
            >
              Browser Extension
            </Link>
            <Link 
              href="/docs/cli/installation" 
              className="bg-dark-surface text-white px-6 py-2.5 rounded-full font-semibold border border-gray-600 hover:border-accent-purple transition"
            >
              CLI Tool
            </Link>
            <Link 
              href="/docs/fetch" 
              className="bg-dark-surface text-white px-6 py-2.5 rounded-full font-semibold border border-gray-600 hover:border-primary-400 transition"
            >
              Fetch Library
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
