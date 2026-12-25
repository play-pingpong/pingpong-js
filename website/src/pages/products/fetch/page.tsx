
import { Link } from 'react-router-dom'
import { Code2, ArrowRight, Download, Zap, Sparkles, Shield, Layers, Globe } from 'lucide-react'

export default function FetchProduct() {
  return (
    <div className="bg-dark-bg min-h-screen overflow-hidden">
      {/* Hero Section */}
      <section className="relative container mx-auto px-4 py-24 lg:py-32">
        {/* Background decorative elements */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-br from-accent-emerald/10 to-primary-400/10 rounded-full blur-3xl"></div>
        
        <div className="max-w-6xl mx-auto relative z-10">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-3 mb-8">
              <div className="w-16 h-16 bg-accent-emerald/10 rounded-2xl flex items-center justify-center">
                <Code2 size={40} className="text-accent-emerald" />
              </div>
            </div>
            <h1 className="text-5xl lg:text-7xl font-black text-white mb-8 leading-tight">
              Universal<br />
              <span className="bg-gradient-to-r from-accent-emerald via-accent-cyan to-primary-400 bg-clip-text text-transparent">
                HTTP Client
              </span>
            </h1>
            <p className="text-xl lg:text-2xl text-gray-300 mb-10 max-w-3xl mx-auto leading-relaxed">
              Universal HTTP client that works seamlessly in Node.js and browsers. Fast, type-safe, and with automatic environment detection.
            </p>
            
            <div className="flex flex-wrap gap-4 justify-center">
              <a 
                href="#quick-start"
                className="bg-gradient-to-r from-accent-emerald to-accent-cyan text-white px-10 py-4 rounded-full font-bold text-lg hover:shadow-2xl hover:shadow-accent-emerald/40 transition-all hover:scale-105 flex items-center gap-2"
              >
                Get Started <ArrowRight size={20} />
              </a>
              <Link 
                to="/docs/fetch"
                className="bg-dark-surface/80 backdrop-blur-sm text-white px-10 py-4 rounded-full font-bold text-lg border-2 border-gray-700 hover:border-accent-emerald hover:bg-dark-surface transition-all hover:scale-105 flex items-center gap-2"
              >
                <Download size={20} /> Install Now
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-24 bg-gradient-to-b from-transparent to-dark-surface/30">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl lg:text-5xl font-bold text-center mb-20 text-white">
            Powerful Features
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Universal */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-emerald transition-all hover:shadow-2xl hover:shadow-accent-emerald/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-emerald/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-accent-emerald/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Globe className="text-accent-emerald" size={28} />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">Universal</h3>
                <p className="text-gray-400 leading-relaxed">Works in both Node.js and browsers with single API</p>
              </div>
            </div>

            {/* Type-Safe */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-cyan transition-all hover:shadow-2xl hover:shadow-accent-cyan/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-cyan/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-accent-cyan/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Shield className="text-accent-cyan" size={28} />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">Type-Safe</h3>
                <p className="text-gray-400 leading-relaxed">Full TypeScript support with complete type definitions</p>
              </div>
            </div>

            {/* Lightweight */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-primary-400 transition-all hover:shadow-2xl hover:shadow-primary-400/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-primary-400/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-primary-400/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Zap className="text-primary-400" size={28} />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">Lightweight</h3>
                <p className="text-gray-400 leading-relaxed">Minimal dependencies and fast performance</p>
              </div>
            </div>

            {/* Auto-Detection */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-purple transition-all hover:shadow-2xl hover:shadow-accent-purple/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-purple/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-accent-purple/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Sparkles className="text-accent-purple" size={28} />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">Auto-Detection</h3>
                <p className="text-gray-400 leading-relaxed">Automatically detect and use optimal implementation</p>
              </div>
            </div>

            {/* Retry Logic */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-emerald transition-all hover:shadow-2xl hover:shadow-accent-emerald/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-emerald/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-accent-emerald/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <ArrowRight className="text-accent-emerald" size={28} />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">Retry Logic</h3>
                <p className="text-gray-400 leading-relaxed">Built-in exponential backoff and retry configuration</p>
              </div>
            </div>

            {/* Streaming Support */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-cyan transition-all hover:shadow-2xl hover:shadow-accent-cyan/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-cyan/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-accent-cyan/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Layers className="text-accent-cyan" size={28} />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">Streaming Support</h3>
                <p className="text-gray-400 leading-relaxed">Handle large responses with streaming</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Start */}
      <section id="quick-start" className="container mx-auto px-4 py-24 scroll-mt-20">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-4xl lg:text-5xl font-bold text-white mb-16 text-center">Quick Start</h2>
          
          <div className="space-y-6">
            {/* Step 1 */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-emerald transition-all">
              <div className="flex items-start gap-6">
                <div className="bg-gradient-to-br from-accent-emerald to-accent-cyan text-white rounded-2xl w-14 h-14 flex items-center justify-center flex-shrink-0 font-bold text-xl shadow-lg">1</div>
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-white mb-3">Install the Package</h3>
                  <div className="bg-dark-bg/80 border border-gray-700 rounded-xl p-4 mb-4 font-mono">
                    <code className="text-accent-emerald text-lg">npm install @pingpong-js/fetch</code>
                  </div>
                  <Link 
                    to="/docs/fetch"
                    className="inline-flex items-center gap-2 text-accent-emerald hover:text-accent-emerald/80 font-semibold transition"
                  >
                    View Installation Guide <ArrowRight size={18} />
                  </Link>
                </div>
              </div>
            </div>

            {/* Step 2 */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-cyan transition-all">
              <div className="flex items-start gap-6">
                <div className="bg-gradient-to-br from-accent-cyan to-primary-400 text-white rounded-2xl w-14 h-14 flex items-center justify-center flex-shrink-0 font-bold text-xl shadow-lg">2</div>
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-white mb-3">Create a Client</h3>
                  <div className="bg-dark-bg/80 border border-gray-700 rounded-xl p-4 font-mono">
                    <code className="text-accent-cyan text-lg">
                      <div>import {'{ HttpClient }'} from '@pingpong-js/fetch';</div>
                      <div className="mt-2">const client = new HttpClient();</div>
                    </code>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 3 */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-primary-400 transition-all">
              <div className="flex items-start gap-6">
                <div className="bg-gradient-to-br from-primary-400 to-accent-purple text-white rounded-2xl w-14 h-14 flex items-center justify-center flex-shrink-0 font-bold text-xl shadow-lg">3</div>
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-white mb-3">Make Your First Request</h3>
                  <div className="bg-dark-bg/80 border border-gray-700 rounded-xl p-4 mb-4 font-mono">
                    <code className="text-primary-400 text-lg">
                      <div>const response = await client.get(</div>
                      <div className="pl-4">'https://api.lemock.dev/users'</div>
                      <div>);</div>
                    </code>
                  </div>
                  <Link 
                    to="/docs/fetch"
                    className="inline-flex items-center gap-2 text-primary-400 hover:text-primary-300 font-semibold transition"
                  >
                    Learn More <ArrowRight size={18} />
                  </Link>
                </div>
              </div>
            </div>

            {/* Step 4 */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-purple transition-all">
              <div className="flex items-start gap-6">
                <div className="bg-gradient-to-br from-accent-purple to-accent-cyan text-white rounded-2xl w-14 h-14 flex items-center justify-center flex-shrink-0 font-bold text-xl shadow-lg">4</div>
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-white mb-3">Configure & Customize</h3>
                  <p className="text-gray-300 text-lg mb-4">Add retry logic, headers, base URL, and more</p>
                  <Link 
                    to="/docs/fetch"
                    className="inline-flex items-center gap-2 text-accent-purple hover:text-accent-purple/80 font-semibold transition"
                  >
                    View API Reference <ArrowRight size={18} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Environment Comparison */}
      <section className="container mx-auto px-4 py-24">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-4xl lg:text-5xl font-bold text-white mb-16 text-center">Works Everywhere</h2>
          <div className="grid md:grid-cols-2 gap-8">
            {/* Node.js */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-10 hover:border-accent-emerald transition-all hover:shadow-2xl hover:shadow-accent-emerald/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-emerald/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-16 h-16 bg-accent-emerald/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Code2 className="text-accent-emerald" size={32} />
                </div>
                <h3 className="text-2xl font-bold text-white mb-4">Node.js</h3>
                <p className="text-gray-300 text-lg mb-6 leading-relaxed">Uses undici for fast, optimized performance</p>
                <code className="text-accent-emerald text-lg bg-dark-bg/80 p-4 rounded-xl block border border-gray-700 font-mono">
                  npm install @pingpong-js/fetch
                </code>
              </div>
            </div>

            {/* Browser */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-10 hover:border-accent-cyan transition-all hover:shadow-2xl hover:shadow-accent-cyan/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-cyan/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-16 h-16 bg-accent-cyan/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Globe className="text-accent-cyan" size={32} />
                </div>
                <h3 className="text-2xl font-bold text-white mb-4">Browser</h3>
                <p className="text-gray-300 text-lg mb-6 leading-relaxed">Uses native fetch API with polyfills</p>
                <code className="text-accent-cyan text-lg bg-dark-bg/80 p-4 rounded-xl block border border-gray-700 font-mono">
                  import from '@pingpong-js/fetch'
                </code>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section className="container mx-auto px-4 py-24 bg-gradient-to-b from-transparent to-dark-surface/30">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-4xl lg:text-5xl font-bold text-white mb-16 text-center">Perfect For</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-emerald transition-all hover:shadow-2xl hover:shadow-accent-emerald/20">
              <div className="w-14 h-14 bg-accent-emerald/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Code2 className="text-accent-emerald" size={28} />
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">Server-Side Applications</h3>
              <p className="text-gray-400 text-lg leading-relaxed">Build backend services with reliable HTTP client</p>
            </div>

            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-cyan transition-all hover:shadow-2xl hover:shadow-accent-cyan/20">
              <div className="w-14 h-14 bg-accent-cyan/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Globe className="text-accent-cyan" size={28} />
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">Web Applications</h3>
              <p className="text-gray-400 text-lg leading-relaxed">Use the same library in React, Vue, or any frontend framework</p>
            </div>

            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-primary-400 transition-all hover:shadow-2xl hover:shadow-primary-400/20">
              <div className="w-14 h-14 bg-primary-400/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Layers className="text-primary-400" size={28} />
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">Full-Stack Projects</h3>
              <p className="text-gray-400 text-lg leading-relaxed">Unified HTTP client across your entire stack</p>
            </div>

            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-purple transition-all hover:shadow-2xl hover:shadow-accent-purple/20">
              <div className="w-14 h-14 bg-accent-purple/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Sparkles className="text-accent-purple" size={28} />
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">Isomorphic Applications</h3>
              <p className="text-gray-400 text-lg leading-relaxed">Code that runs on both client and server seamlessly</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-24">
        <div className="max-w-4xl mx-auto text-center bg-gradient-to-br from-accent-emerald/10 via-accent-cyan/10 to-primary-400/10 rounded-3xl p-12 border border-gray-700">
          <h2 className="text-4xl lg:text-5xl font-bold text-white mb-6">Start Using Fetch Today</h2>
          <p className="text-xl text-gray-300 mb-10">A universal HTTP client that works everywhere</p>
          
          <div className="flex flex-wrap gap-4 justify-center">
            <Link 
              to="/docs/fetch"
              className="bg-gradient-to-r from-accent-emerald to-accent-cyan text-white px-10 py-5 rounded-full font-bold text-xl hover:shadow-2xl hover:shadow-accent-emerald/40 transition-all hover:scale-105 inline-flex items-center gap-2"
            >
              <Download size={24} /> Install Package
            </Link>
            <Link 
              to="/docs/fetch"
              className="bg-dark-surface/80 backdrop-blur-sm text-white px-10 py-5 rounded-full font-bold text-xl border-2 border-gray-700 hover:border-accent-emerald hover:bg-dark-surface transition-all hover:scale-105 inline-flex items-center gap-2"
            >
              <Zap size={24} /> View Documentation
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
