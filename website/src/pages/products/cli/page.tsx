
import { Link } from 'react-router-dom'
import { Terminal, ArrowRight, Download, Zap } from 'lucide-react'

export default function CLIProduct() {
  return (
    <div className="bg-dark-bg min-h-screen">
      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-6">
            <Terminal size={40} className="text-accent-purple" />
            <h1 className="text-4xl font-bold text-white">CLI Tool</h1>
          </div>
          <p className="text-xl text-gray-300 mb-8">
            Powerful command-line interface for API testing, load testing, and CI/CD automation.
          </p>
          
          <div className="flex flex-wrap gap-4">
            <Link 
              href="/products/cli#quick-start"
              className="bg-accent-purple text-white px-8 py-3 rounded-full font-semibold hover:shadow-lg hover:shadow-accent-purple/40 transition flex items-center gap-2"
            >
              Get Started <ArrowRight size={20} />
            </Link>
            <Link 
              href="/docs/cli/installation"
              className="bg-dark-surface text-white px-8 py-3 rounded-full font-semibold border border-dark-border hover:border-accent-purple transition flex items-center gap-2"
            >
              <Download size={20} /> Install Now
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-white mb-12">Key Features</h2>
          <div className="grid md:grid-cols-2 gap-6 space-y-6">
            <div className="pl-6 border-l-4 border-accent-purple hover:border-accent-purple/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">Send HTTP Requests</h3>
              <p className="text-gray-300 text-sm">Full-featured HTTP client with support for all methods and headers</p>
            </div>

            <div className="pl-6 border-l-4 border-accent-cyan hover:border-accent-cyan/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">Load Testing</h3>
              <p className="text-gray-300 text-sm">Performance test endpoints with concurrent requests and metrics</p>
            </div>

            <div className="pl-6 border-l-4 border-primary-400 hover:border-primary-400/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">Collections</h3>
              <p className="text-gray-300 text-sm">Organize and manage request collections for efficient workflows</p>
            </div>

            <div className="pl-6 border-l-4 border-accent-purple hover:border-accent-purple/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">CI/CD Ready</h3>
              <p className="text-gray-300 text-sm">Perfect for integration into GitHub Actions, Jenkins, and more</p>
            </div>

            <div className="pl-6 border-l-4 border-accent-cyan hover:border-accent-cyan/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">Assertions</h3>
              <p className="text-gray-300 text-sm">Write and run tests with comprehensive assertion support</p>
            </div>

            <div className="pl-6 border-l-4 border-primary-400 hover:border-primary-400/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">Environment Management</h3>
              <p className="text-gray-300 text-sm">Manage variables across different deployment environments</p>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Start */}
      <section id="quick-start" className="container mx-auto px-4 py-16 scroll-mt-20">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-white mb-8">Quick Start</h2>
          
          <div className="space-y-6">
            <div className="pl-6 border-l-4 border-accent-purple">
              <div className="flex items-start gap-4">
                <div className="bg-accent-purple text-white rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0 font-bold text-sm">1</div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white mb-2">Install via npm</h3>
                  <div className="bg-dark-surface border border-dark-border rounded-lg p-3 mb-3">
                    <code className="text-gray-300 text-sm">npm install -g @pingpong/cli</code>
                  </div>
                  <Link 
                    href="/docs/cli/installation"
                    className="text-accent-purple hover:text-accent-purple/80 font-semibold text-sm transition"
                  >
                    View Installation Guide →
                  </Link>
                </div>
              </div>
            </div>

            <div className="pl-6 border-l-4 border-accent-cyan">
              <div className="flex items-start gap-4">
                <div className="bg-accent-cyan text-dark-bg rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0 font-bold text-sm">2</div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white mb-2">Verify Installation</h3>
                  <div className="bg-dark-surface border border-dark-border rounded-lg p-3">
                    <code className="text-gray-300 text-sm">pingpong --version</code>
                  </div>
                </div>
              </div>
            </div>

            <div className="pl-6 border-l-4 border-primary-400">
              <div className="flex items-start gap-4">
                <div className="bg-primary-400 text-dark-bg rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0 font-bold text-sm">3</div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white mb-2">Send Your First Request</h3>
                  <div className="bg-dark-surface border border-dark-border rounded-lg p-3 mb-3">
                    <code className="text-gray-300 text-sm">pingpong send https://api.mockly.codes/users</code>
                  </div>
                  <Link 
                    href="/docs/cli#send-command"
                    className="text-primary-400 hover:text-primary-300 font-semibold text-sm transition"
                  >
                    Learn More →
                  </Link>
                </div>
              </div>
            </div>

            <div className="pl-6 border-l-4 border-accent-purple">
              <div className="flex items-start gap-4">
                <div className="bg-accent-purple text-white rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0 font-bold text-sm">4</div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white mb-2">Run Load Tests</h3>
                  <div className="bg-dark-surface border border-dark-border rounded-lg p-3 mb-3">
                    <code className="text-gray-300 text-sm">pingpong load --url https://api.mockly.codes --concurrent 10</code>
                  </div>
                  <Link 
                    href="/docs/cli#load-testing"
                    className="text-accent-purple hover:text-accent-purple/80 font-semibold text-sm transition"
                  >
                    View Guide →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-white mb-8">Perfect For</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="pl-6 border-l-4 border-accent-purple hover:border-accent-purple/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">API Testing Automation</h3>
              <p className="text-gray-300 text-sm">Automate API testing workflows in your development pipeline</p>
            </div>

            <div className="pl-6 border-l-4 border-accent-cyan hover:border-accent-cyan/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">CI/CD Integration</h3>
              <p className="text-gray-300 text-sm">Integrate with GitHub Actions, Jenkins, GitLab, and more</p>
            </div>

            <div className="pl-6 border-l-4 border-primary-400 hover:border-primary-400/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">Performance Testing</h3>
              <p className="text-gray-300 text-sm">Load test your APIs and monitor performance metrics</p>
            </div>

            <div className="pl-6 border-l-4 border-accent-purple hover:border-accent-purple/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">Scripting & Automation</h3>
              <p className="text-gray-300 text-sm">Use in shell scripts and automation tools</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-16 border-t border-dark-border">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-6">Ready to Automate Your API Testing?</h2>
          <p className="text-gray-300 mb-8">Install PingPong CLI and start testing from the command line</p>
          
          <div className="flex flex-wrap gap-4 justify-center">
            <Link 
              href="/docs/cli/installation"
              className="bg-accent-purple text-white px-8 py-3 rounded-full font-semibold hover:shadow-lg hover:shadow-accent-purple/40 transition flex items-center gap-2"
            >
              <Download size={20} /> Install CLI
            </Link>
            <Link 
              href="/docs/cli"
              className="bg-dark-surface text-white px-8 py-3 rounded-full font-semibold border border-dark-border hover:border-accent-purple transition flex items-center gap-2"
            >
              <Zap size={20} /> View Documentation
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
