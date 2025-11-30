import { Link } from 'react-router-dom'
import { ArrowRight, Terminal, Code2, Chrome, Zap, Shield, Sparkles } from 'lucide-react'

export default function Home() {
  return (
    <div className="bg-dark-bg min-h-screen overflow-hidden">
      {/* Hero Section */}
      <section className="relative container mx-auto px-4 py-32 overflow-hidden">
        {/* Enhanced background with organic curved shapes */}
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
          {/* Organic blob shapes with morph animation */}
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-accent-emerald/20 blur-3xl animate-morph"></div>
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent-cyan/20 blur-3xl animate-morph" style={{ animationDelay: '5s' }}></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-br from-primary-400/10 to-transparent blur-3xl animate-morph" style={{ animationDelay: '10s' }}></div>
          
          {/* Curved accent shapes */}
          <div className="absolute top-10 right-10 w-64 h-64 bg-primary-600/10 blur-2xl animate-morph" style={{ animationDelay: '3s' }}></div>
          <div className="absolute bottom-20 left-10 w-48 h-48 bg-accent-purple/10 blur-2xl animate-morph" style={{ animationDelay: '7s' }}></div>
        </div>
        
        <div className="grid lg:grid-cols-2 gap-12 items-center max-w-7xl mx-auto relative z-10">
          {/* Left side - Text content */}
          <div className="relative z-10">
            {/* Decorative badge with more curves */}
            <div className="inline-flex items-center gap-3 bg-gradient-to-r from-accent-emerald/10 via-accent-cyan/10 to-primary-400/10 border border-accent-cyan/30 rounded-full px-6 py-3 mb-8 backdrop-blur-md shadow-lg hover:shadow-accent-cyan/20 transition-all hover:scale-105">
              <div className="w-2.5 h-2.5 rounded-full bg-accent-emerald animate-pulse shadow-lg shadow-accent-emerald/50"></div>
              <span className="text-sm font-semibold text-gray-200 tracking-wide">Modern API Testing Tools</span>
            </div>
            
            <h1 className="text-6xl lg:text-7xl font-bold text-white mb-10 leading-tight tracking-tight">
              {/* FLOW with subtle curved background */}
              <span className="inline-block relative mb-3">
                <span className="absolute inset-0 bg-gradient-to-r from-primary-600/15 to-primary-500/15 rounded-3xl transform -skew-x-6 blur-xl"></span>
                <span className="relative px-3 hover:scale-105 transition-transform duration-300">FLOW</span>
              </span>
              <br />
              {/* THROUGH with subtle curved background */}
              <span className="inline-block relative mb-3">
                <span className="absolute inset-0 bg-gradient-to-r from-accent-cyan/15 to-primary-400/15 rounded-3xl transform skew-x-6 blur-xl"></span>
                <span className="relative px-3 hover:scale-105 transition-transform duration-300">THROUGH</span>
              </span>
              <br />
              {/* APIs with subtle curved background */}
              <span className="inline-block relative">
                <span className="absolute inset-0 bg-gradient-to-r from-accent-emerald/40 via-accent-cyan/40 to-primary-400/40 rounded-[1.5rem] transform -skew-x-3 shadow-lg animate-gradient" style={{ 
                  boxShadow: '0 10px 40px rgba(6, 182, 212, 0.3)',
                  backgroundSize: '200% auto'
                }}></span>
                <span className="relative px-5 py-1 text-white font-bold hover:scale-105 transition-transform duration-300">
                  APIs
                </span>
              </span>
            </h1>
            
            <p className="text-2xl lg:text-3xl text-gray-300 mb-12 max-w-2xl leading-relaxed font-medium" style={{ letterSpacing: '-0.02em' }}>
              PingPong is making APIs{' '}
              <span className="text-accent-emerald font-bold">simple</span> and{' '}
              <span className="text-accent-cyan font-bold">intuitive</span> for those building the tools of our time.
            </p>
            
            <div className="flex flex-wrap gap-6">
              <Link 
                to="/docs/extension/installation" 
                className="group relative bg-gradient-to-r from-accent-emerald to-accent-cyan text-white px-10 py-5 rounded-[2rem] font-bold text-xl hover:shadow-2xl hover:shadow-accent-cyan/50 transition-all hover:scale-105 flex items-center gap-3 overflow-hidden"
                style={{ borderRadius: '2rem' }}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-accent-cyan to-accent-emerald opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-[2rem]"></div>
                <span className="relative z-10">Get Started</span>
                <ArrowRight size={24} className="relative z-10 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link 
                to="/docs" 
                className="group relative bg-dark-surface/50 backdrop-blur-md text-white px-10 py-5 rounded-[2rem] font-bold text-xl border-2 border-gray-700 hover:border-accent-cyan hover:bg-dark-surface/80 transition-all hover:scale-105 overflow-hidden"
                style={{ borderRadius: '2rem' }}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-accent-cyan/10 to-accent-emerald/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-[2rem]"></div>
                <span className="relative z-10 group-hover:text-accent-cyan transition-colors">View Docs</span>
              </Link>
            </div>
            
            {/* Stats/Features badges with curves */}
            <div className="flex flex-wrap gap-6 mt-12 pt-12">
              <div className="flex items-center gap-4 bg-dark-surface/30 backdrop-blur-sm px-6 py-4 rounded-[1.5rem] border border-gray-700/50 hover:border-accent-emerald/50 transition-all hover:scale-105">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-accent-emerald/20 to-accent-emerald/5 flex items-center justify-center border border-accent-emerald/30 shadow-lg shadow-accent-emerald/20">
                  <Sparkles className="text-accent-emerald" size={26} />
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">10K+</div>
                  <div className="text-sm text-gray-400">Active Users</div>
                </div>
              </div>
              <div className="flex items-center gap-4 bg-dark-surface/30 backdrop-blur-sm px-6 py-4 rounded-[1.5rem] border border-gray-700/50 hover:border-accent-cyan/50 transition-all hover:scale-105">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-accent-cyan/20 to-accent-cyan/5 flex items-center justify-center border border-accent-cyan/30 shadow-lg shadow-accent-cyan/20">
                  <Zap className="text-accent-cyan" size={26} />
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">100K+</div>
                  <div className="text-sm text-gray-400">API Requests</div>
                </div>
              </div>
              <div className="flex items-center gap-4 bg-dark-surface/30 backdrop-blur-sm px-6 py-4 rounded-[1.5rem] border border-gray-700/50 hover:border-primary-400/50 transition-all hover:scale-105">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-400/20 to-primary-400/5 flex items-center justify-center border border-primary-400/30 shadow-lg shadow-primary-400/20">
                  <Chrome className="text-primary-400" size={26} />
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">Open Source</div>
                  <div className="text-sm text-gray-400">MIT Licensed</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right side - Visual mockups */}
          <div className="relative h-[600px] hidden lg:block">
            {/* Enhanced background decorative elements */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-gradient-to-br from-accent-emerald/20 via-accent-cyan/20 to-primary-400/20 rounded-full blur-3xl animate-pulse"></div>
            
            {/* Animated rings */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] border border-accent-cyan/20 rounded-full animate-ping" style={{ animationDuration: '3s' }}></div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[450px] h-[450px] border border-accent-emerald/20 rounded-full animate-ping" style={{ animationDuration: '4s', animationDelay: '0.5s' }}></div>
            
            {/* Terminal Window 1 - Background with more curves */}
            <div className="absolute top-0 left-0 w-[400px] bg-dark-surface/95 backdrop-blur-md rounded-[2rem] shadow-2xl border border-accent-purple/40 overflow-hidden transform -rotate-3 animate-float hover:scale-105 transition-transform duration-500" style={{ boxShadow: '0 20px 60px rgba(168, 85, 247, 0.3)', borderRadius: '2rem' }}>
              <div className="bg-gradient-to-r from-dark-border/80 to-accent-purple/10 px-4 py-3 flex items-center gap-2 border-b border-gray-700/50">
                <div className="flex gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500/90 hover:bg-red-500 transition-colors cursor-pointer"></div>
                  <div className="w-3 h-3 rounded-full bg-yellow-500/90 hover:bg-yellow-500 transition-colors cursor-pointer"></div>
                  <div className="w-3 h-3 rounded-full bg-green-500/90 hover:bg-green-500 transition-colors cursor-pointer"></div>
                </div>
                <div className="flex-1 text-center">
                  <span className="text-xs text-gray-400 font-mono">terminal</span>
                </div>
              </div>
              <div className="p-4 font-mono text-sm space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-accent-purple">$</span>
                  <span className="text-gray-300">pingpong</span>
                  <span className="text-accent-cyan">PUT</span>
                  <span className="text-primary-300">api.mockly.codes/users</span>
                </div>
                <div className="text-gray-500 pl-4">
                  <div>─ Headers:</div>
                  <div className="pl-4 text-gray-400">
                    <div>Authorization: Bearer ***</div>
                    <div>Content-Type: application/json</div>
                  </div>
                </div>
                <div className="text-gray-500 pl-4">─ Body:</div>
                <div className="pl-8 text-accent-emerald">
                  <div>{'{'}</div>
                  <div className="pl-4">"name": "value",</div>
                  <div className="pl-4">"status": "active"</div>
                  <div>{'}'}</div>
                </div>
              </div>
            </div>

            {/* Terminal Window 2 - Foreground with more curves */}
            <div className="absolute top-32 right-0 w-[420px] bg-dark-surface/95 backdrop-blur-md rounded-[2rem] shadow-2xl border border-accent-cyan/50 overflow-hidden transform rotate-2 animate-float-delayed hover:scale-105 transition-transform duration-500" style={{ boxShadow: '0 25px 70px rgba(6, 182, 212, 0.4)', borderRadius: '2rem' }}>
              <div className="bg-gradient-to-r from-accent-cyan/10 to-dark-border/80 px-4 py-3 flex items-center gap-2 border-b border-accent-cyan/30">
                <div className="flex gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500/90 hover:bg-red-500 transition-colors cursor-pointer"></div>
                  <div className="w-3 h-3 rounded-full bg-yellow-500/90 hover:bg-yellow-500 transition-colors cursor-pointer"></div>
                  <div className="w-3 h-3 rounded-full bg-green-500/90 hover:bg-green-500 transition-colors cursor-pointer"></div>
                </div>
                <div className="flex-1 text-center">
                  <span className="text-xs text-gray-400 font-mono">pingpong</span>
                </div>
              </div>
              <div className="p-4 font-mono text-sm space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-accent-purple">$</span>
                  <span className="text-gray-300">pingpong</span>
                  <span className="text-accent-emerald">GET</span>
                  <span className="text-primary-300">api.mockly.codes/users/12</span>
                </div>
                <div className="mt-3 pt-3 border-t border-gray-700">
                  <div className="text-accent-emerald flex items-center gap-2">
                    <span>HTTP/2 200</span>
                    <span className="text-xs bg-accent-emerald/20 text-accent-emerald px-2 py-0.5 rounded">OK</span>
                  </div>
                </div>
                <div className="text-gray-400 space-y-1">
                  <div>Content-Type: application/json</div>
                  <div>X-Response-Time: 45ms</div>
                </div>
                <div className="text-primary-300 mt-3">
                  <div>{'{'}</div>
                  <div className="pl-4 text-accent-cyan">"id": 123,</div>
                  <div className="pl-4 text-accent-cyan">"name": "John Doe",</div>
                  <div className="pl-4 text-accent-cyan">"email": "john@dev.io"</div>
                  <div>{'}'}</div>
                </div>
              </div>
            </div>

            {/* Icon badge */}
            <div className="absolute bottom-12 left-12 w-24 h-24 bg-gradient-to-br from-dark-surface to-dark-surface/80 border-2 border-accent-emerald rounded-3xl flex items-center justify-center shadow-2xl transform rotate-12 animate-bounce-slow hover:rotate-0 hover:scale-110 transition-all duration-500 cursor-pointer backdrop-blur-sm" style={{ boxShadow: '0 20px 50px rgba(16, 185, 129, 0.4)' }}>
              <div className="absolute inset-0 bg-gradient-to-br from-accent-emerald/20 to-transparent rounded-3xl"></div>
              <Terminal className="text-accent-emerald relative z-10" size={44} />
            </div>
          </div>
        </div>
      </section>

      {/* Product Showcase Section */}
      <section className="container mx-auto px-4 py-24">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl lg:text-5xl font-bold text-white mb-6">
              Powerful API Testing Interface
            </h2>
            <p className="text-xl text-gray-400">
              Everything you need to test, debug, and document your APIs
            </p>
          </div>
          <div className="relative group">
            {/* Glow effect behind the image */}
            <div className="absolute -inset-4 bg-gradient-to-r from-accent-emerald/20 via-accent-cyan/20 to-accent-purple/20 rounded-3xl blur-2xl opacity-75 group-hover:opacity-100 transition-opacity"></div>
            
            {/* Main image container */}
            <div className="relative bg-dark-surface/50 backdrop-blur-sm rounded-2xl p-2 border border-gray-700 group-hover:border-accent-cyan/50 transition-all">
              <img 
                src="/images/banner.webp" 
                alt="PingPong Extension Interface" 
                className="w-full h-auto rounded-xl shadow-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-24 bg-gradient-to-b from-transparent to-dark-surface/30">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl lg:text-5xl font-bold text-center mb-20 text-white">
            Choose Your Workflow
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Extension Card */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-cyan transition-all hover:shadow-2xl hover:shadow-accent-cyan/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-cyan/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-16 h-16 bg-accent-cyan/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Chrome className="text-accent-cyan" size={32} />
                </div>
                <h3 className="text-2xl font-bold mb-4 text-white">Browser Extension</h3>
                <p className="text-gray-400 mb-6 leading-relaxed">
                  Test and debug APIs directly in your browser with our powerful Chrome & Firefox extension
                </p>
                <Link 
                  to="/docs/extension" 
                  className="inline-flex items-center gap-2 text-accent-cyan font-semibold group-hover:gap-3 transition-all"
                >
                  Learn more <ArrowRight size={18} />
                </Link>
              </div>
            </div>

            {/* CLI Card */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-purple transition-all hover:shadow-2xl hover:shadow-accent-purple/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-purple/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-16 h-16 bg-accent-purple/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Terminal className="text-accent-purple" size={32} />
                </div>
                <h3 className="text-2xl font-bold mb-4 text-white">CLI Tool</h3>
                <p className="text-gray-400 mb-6 leading-relaxed">
                  Powerful command-line interface for developers who live in the terminal
                </p>
                <Link 
                  to="/docs/cli" 
                  className="inline-flex items-center gap-2 text-accent-purple font-semibold group-hover:gap-3 transition-all"
                >
                  Learn more <ArrowRight size={18} />
                </Link>
              </div>
            </div>

            {/* Fetch Library Card */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-emerald transition-all hover:shadow-2xl hover:shadow-accent-emerald/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-emerald/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-16 h-16 bg-accent-emerald/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Code2 className="text-accent-emerald" size={32} />
                </div>
                <h3 className="text-2xl font-bold mb-4 text-white">Fetch Library</h3>
                <p className="text-gray-400 mb-6 leading-relaxed">
                  Universal HTTP client library for Node.js and browser applications
                </p>
                <Link 
                  to="/docs/fetch" 
                  className="inline-flex items-center gap-2 text-accent-emerald font-semibold group-hover:gap-3 transition-all"
                >
                  Learn more <ArrowRight size={18} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why PingPong Section */}
      <section className="container mx-auto px-4 py-24">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-4xl lg:text-5xl font-bold mb-8 text-white">
                Why PingPong?
              </h2>
              <p className="text-xl text-gray-300 mb-8 leading-relaxed">
                Built for modern developers who need powerful, flexible tools for API development and testing.
              </p>
              <div className="space-y-6">
                <div className="flex gap-4">
                  <div className="w-12 h-12 bg-accent-emerald/10 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Zap className="text-accent-emerald" size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white mb-2">Lightning Fast</h3>
                    <p className="text-gray-400">Optimized for speed with minimal overhead and maximum performance</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="w-12 h-12 bg-accent-cyan/10 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Shield className="text-accent-cyan" size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white mb-2">Secure by Default</h3>
                    <p className="text-gray-400">Built-in encryption for sensitive data and secure credential management</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="w-12 h-12 bg-accent-purple/10 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Sparkles className="text-accent-purple" size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white mb-2">Developer First</h3>
                    <p className="text-gray-400">Designed with developers in mind, offering intuitive APIs and great DX</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8">
              <div className="bg-dark-bg rounded-xl p-6 font-mono text-sm">
                <div className="text-gray-500 mb-4">// Install via npm</div>
                <div className="flex items-center gap-2 mb-6">
                  <span className="text-accent-purple">$</span>
                  <span className="text-gray-300">npm install -g @pingpong/cli</span>
                </div>
                <div className="text-gray-500 mb-4">// Make your first request</div>
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-accent-purple">$</span>
                  <span className="text-gray-300">pingpong</span>
                  <span className="text-accent-emerald">GET</span>
                  <span className="text-primary-300">api.example.com</span>
                </div>
                <div className="mt-6 pt-6 border-t border-gray-700">
                  <div className="text-accent-emerald mb-2">HTTP/2 200 OK</div>
                  <div className="text-gray-500">Response time: 42ms</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-24">
        <div className="max-w-4xl mx-auto text-center bg-gradient-to-br from-accent-emerald/10 via-accent-cyan/10 to-accent-purple/10 rounded-3xl p-12 border border-gray-700">
          <h2 className="text-4xl lg:text-5xl font-bold mb-6 text-white">
            Ready to get started?
          </h2>
          <p className="text-xl text-gray-300 mb-10">
            Join thousands of developers using PingPong to build better APIs
          </p>
          <Link 
            to="/docs/extension/installation" 
            className="inline-flex items-center gap-2 bg-gradient-to-r from-accent-emerald to-accent-cyan text-white px-10 py-5 rounded-full font-bold text-xl hover:shadow-2xl hover:shadow-accent-cyan/40 transition-all hover:scale-105"
          >
            Get Started Now <ArrowRight size={24} />
          </Link>
        </div>
      </section>
    </div>
  )
}

