
import { Link } from 'react-router-dom'
import { Terminal, ArrowRight, Download, Zap, Code2, Shield, Layers, GitBranch, Sparkles } from 'lucide-react'

export default function CLIProduct() {
  return (
    <div className="bg-dark-bg min-h-screen overflow-hidden">
      {/* Hero Section */}
      <section className="relative container mx-auto px-4 py-24 lg:py-32">
        {/* Background decorative elements */}
        <div className="absolute top-1/2 right-1/4 translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-br from-accent-purple/10 to-transparent rounded-full blur-3xl"></div>
        
        <div className="max-w-6xl mx-auto relative z-10">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-3 mb-8">
              <div className="w-16 h-16 bg-accent-purple/10 rounded-2xl flex items-center justify-center">
                <Terminal size={40} className="text-accent-purple" />
              </div>
            </div>
            <h1 className="text-5xl lg:text-7xl font-black text-white mb-8 leading-tight">
              Command Line<br />
              <span className="bg-gradient-to-r from-accent-purple via-primary-400 to-accent-cyan bg-clip-text text-transparent">
                Interface
              </span>
            </h1>
            <p className="text-xl lg:text-2xl text-gray-300 mb-10 max-w-3xl mx-auto leading-relaxed">
              Powerful CLI for API testing, load testing, and CI/CD automation. Built for developers who live in the terminal.
            </p>
            
            <div className="flex flex-wrap gap-4 justify-center">
              <a 
                href="#quick-start"
                className="bg-gradient-to-r from-accent-purple to-primary-400 text-white px-10 py-4 rounded-full font-bold text-lg hover:shadow-2xl hover:shadow-accent-purple/40 transition-all hover:scale-105 flex items-center gap-2"
              >
                Get Started <ArrowRight size={20} />
              </a>
              <Link 
                to="/docs/cli/installation"
                className="bg-dark-surface/80 backdrop-blur-sm text-white px-10 py-4 rounded-full font-bold text-lg border-2 border-gray-700 hover:border-accent-purple hover:bg-dark-surface transition-all hover:scale-105 flex items-center gap-2"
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
            {/* HTTP Requests */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-purple transition-all hover:shadow-2xl hover:shadow-accent-purple/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-purple/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-accent-purple/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Code2 className="text-accent-purple" size={28} />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">Send HTTP Requests</h3>
                <p className="text-gray-400 leading-relaxed">Full-featured HTTP client with support for all methods and headers</p>
              </div>
            </div>

            {/* Load Testing */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-cyan transition-all hover:shadow-2xl hover:shadow-accent-cyan/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-cyan/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-accent-cyan/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Zap className="text-accent-cyan" size={28} />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">Load Testing</h3>
                <p className="text-gray-400 leading-relaxed">Performance test endpoints with concurrent requests and metrics</p>
              </div>
            </div>

            {/* Collections */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-emerald transition-all hover:shadow-2xl hover:shadow-accent-emerald/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-emerald/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-accent-emerald/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Layers className="text-accent-emerald" size={28} />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">Collections</h3>
                <p className="text-gray-400 leading-relaxed">Organize and manage request collections for efficient workflows</p>
              </div>
            </div>

            {/* CI/CD Ready */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-primary-400 transition-all hover:shadow-2xl hover:shadow-primary-400/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-primary-400/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-primary-400/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <GitBranch className="text-primary-400" size={28} />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">CI/CD Ready</h3>
                <p className="text-gray-400 leading-relaxed">Perfect for integration into GitHub Actions, Jenkins, and more</p>
              </div>
            </div>

            {/* Assertions */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-purple transition-all hover:shadow-2xl hover:shadow-accent-purple/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-purple/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-accent-purple/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Shield className="text-accent-purple" size={28} />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">Assertions</h3>
                <p className="text-gray-400 leading-relaxed">Write and run tests with comprehensive assertion support</p>
              </div>
            </div>

            {/* Environment Management */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-cyan transition-all hover:shadow-2xl hover:shadow-accent-cyan/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-cyan/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-accent-cyan/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Sparkles className="text-accent-cyan" size={28} />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">Environment Management</h3>
                <p className="text-gray-400 leading-relaxed">Manage variables across different deployment environments</p>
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
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-purple transition-all">
              <div className="flex items-start gap-6">
                <div className="bg-gradient-to-br from-accent-purple to-primary-400 text-white rounded-2xl w-14 h-14 flex items-center justify-center flex-shrink-0 font-bold text-xl shadow-lg">1</div>
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-white mb-3">Install via npm</h3>
                  <div className="bg-dark-bg/80 border border-gray-700 rounded-xl p-4 mb-4 font-mono">
                    <code className="text-accent-purple text-lg">npm install -g @0xpingpong/cli</code>
                  </div>
                  <Link 
                    to="/docs/cli/installation"
                    className="inline-flex items-center gap-2 text-accent-purple hover:text-accent-purple/80 font-semibold transition"
                  >
                    View Installation Guide <ArrowRight size={18} />
                  </Link>
                </div>
              </div>
            </div>

            {/* Step 2 */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-cyan transition-all">
              <div className="flex items-start gap-6">
                <div className="bg-gradient-to-br from-accent-cyan to-accent-emerald text-white rounded-2xl w-14 h-14 flex items-center justify-center flex-shrink-0 font-bold text-xl shadow-lg">2</div>
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-white mb-3">Verify Installation</h3>
                  <div className="bg-dark-bg/80 border border-gray-700 rounded-xl p-4 font-mono">
                    <code className="text-accent-cyan text-lg">pingpong --version</code>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 3 */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-emerald transition-all">
              <div className="flex items-start gap-6">
                <div className="bg-gradient-to-br from-accent-emerald to-primary-400 text-white rounded-2xl w-14 h-14 flex items-center justify-center flex-shrink-0 font-bold text-xl shadow-lg">3</div>
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-white mb-3">Send Your First Request</h3>
                  <div className="bg-dark-bg/80 border border-gray-700 rounded-xl p-4 mb-4 font-mono">
                    <code className="text-accent-emerald text-lg">pingpong send https://api.mockly.codes/users</code>
                  </div>
                  <Link 
                    to="/docs/cli"
                    className="inline-flex items-center gap-2 text-accent-emerald hover:text-accent-emerald/80 font-semibold transition"
                  >
                    Learn More <ArrowRight size={18} />
                  </Link>
                </div>
              </div>
            </div>

            {/* Step 4 */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-primary-400 transition-all">
              <div className="flex items-start gap-6">
                <div className="bg-gradient-to-br from-primary-400 to-accent-purple text-white rounded-2xl w-14 h-14 flex items-center justify-center flex-shrink-0 font-bold text-xl shadow-lg">4</div>
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-white mb-3">Run Load Tests</h3>
                  <div className="bg-dark-bg/80 border border-gray-700 rounded-xl p-4 mb-4 font-mono">
                    <code className="text-primary-400 text-lg">pingpong load --url https://api.mockly.codes --concurrent 10</code>
                  </div>
                  <Link 
                    to="/docs/cli"
                    className="inline-flex items-center gap-2 text-primary-400 hover:text-primary-300 font-semibold transition"
                  >
                    View Guide <ArrowRight size={18} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section className="container mx-auto px-4 py-24">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-4xl lg:text-5xl font-bold text-white mb-16 text-center">Perfect For</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-purple transition-all hover:shadow-2xl hover:shadow-accent-purple/20">
              <div className="w-14 h-14 bg-accent-purple/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Terminal className="text-accent-purple" size={28} />
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">API Testing Automation</h3>
              <p className="text-gray-400 text-lg leading-relaxed">Automate API testing workflows in your development pipeline</p>
            </div>

            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-cyan transition-all hover:shadow-2xl hover:shadow-accent-cyan/20">
              <div className="w-14 h-14 bg-accent-cyan/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <GitBranch className="text-accent-cyan" size={28} />
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">CI/CD Integration</h3>
              <p className="text-gray-400 text-lg leading-relaxed">Integrate with GitHub Actions, Jenkins, GitLab, and more</p>
            </div>

            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-emerald transition-all hover:shadow-2xl hover:shadow-accent-emerald/20">
              <div className="w-14 h-14 bg-accent-emerald/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Zap className="text-accent-emerald" size={28} />
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">Performance Testing</h3>
              <p className="text-gray-400 text-lg leading-relaxed">Load test your APIs and monitor performance metrics</p>
            </div>

            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-primary-400 transition-all hover:shadow-2xl hover:shadow-primary-400/20">
              <div className="w-14 h-14 bg-primary-400/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Code2 className="text-primary-400" size={28} />
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">Scripting & Automation</h3>
              <p className="text-gray-400 text-lg leading-relaxed">Use in shell scripts and automation tools</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-24">
        <div className="max-w-4xl mx-auto text-center bg-gradient-to-br from-accent-purple/10 via-primary-400/10 to-accent-cyan/10 rounded-3xl p-12 border border-gray-700">
          <h2 className="text-4xl lg:text-5xl font-bold text-white mb-6">Ready to Automate Your API Testing?</h2>
          <p className="text-xl text-gray-300 mb-10">Install PingPong CLI and start testing from the command line</p>
          
          <div className="flex flex-wrap gap-4 justify-center">
            <Link 
              to="/docs/cli/installation"
              className="bg-gradient-to-r from-accent-purple to-primary-400 text-white px-10 py-5 rounded-full font-bold text-xl hover:shadow-2xl hover:shadow-accent-purple/40 transition-all hover:scale-105 inline-flex items-center gap-2"
            >
              <Download size={24} /> Install CLI
            </Link>
            <Link 
              to="/docs/cli"
              className="bg-dark-surface/80 backdrop-blur-sm text-white px-10 py-5 rounded-full font-bold text-xl border-2 border-gray-700 hover:border-accent-purple hover:bg-dark-surface transition-all hover:scale-105 inline-flex items-center gap-2"
            >
              <Zap size={24} /> View Documentation
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
