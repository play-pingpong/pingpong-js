'use client'

import Link from 'next/link'
import { Terminal, Check, ArrowRight, Download, Zap } from 'lucide-react'

export default function CLIProduct() {
  return (
    <div className="bg-dark-bg min-h-screen">
      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-6">
            <Terminal size={40} className="text-primary-400" />
            <h1 className="text-5xl font-bold text-white">CLI Tool</h1>
          </div>
          <p className="text-2xl text-gray-300 mb-8">
            Powerful command-line interface for API testing, load testing, and CI/CD automation.
          </p>
          
          <div className="flex flex-wrap gap-4">
            <Link 
              href="/products/cli#quick-start"
              className="bg-primary-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-primary-700 transition flex items-center gap-2"
            >
              Get Started <ArrowRight size={20} />
            </Link>
            <Link 
              href="/docs/cli/installation"
              className="bg-dark-surface text-white px-8 py-3 rounded-lg font-semibold border-2 border-primary-600 hover:bg-dark-surface/80 transition flex items-center gap-2"
            >
              <Download size={20} /> Install Now
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16 bg-dark-surface/30">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-white mb-12">Key Features</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-3 mb-4">
                <Check className="text-primary-400 flex-shrink-0 mt-1" size={24} />
                <div>
                  <h3 className="text-xl font-semibold text-white">Send HTTP Requests</h3>
                  <p className="text-gray-300 mt-2">Full-featured HTTP client with support for all methods and headers</p>
                </div>
              </div>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-3 mb-4">
                <Check className="text-primary-400 flex-shrink-0 mt-1" size={24} />
                <div>
                  <h3 className="text-xl font-semibold text-white">Load Testing</h3>
                  <p className="text-gray-300 mt-2">Performance test endpoints with concurrent requests and metrics</p>
                </div>
              </div>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-3 mb-4">
                <Check className="text-primary-400 flex-shrink-0 mt-1" size={24} />
                <div>
                  <h3 className="text-xl font-semibold text-white">Collections</h3>
                  <p className="text-gray-300 mt-2">Organize and manage request collections for efficient workflows</p>
                </div>
              </div>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-3 mb-4">
                <Check className="text-primary-400 flex-shrink-0 mt-1" size={24} />
                <div>
                  <h3 className="text-xl font-semibold text-white">CI/CD Ready</h3>
                  <p className="text-gray-300 mt-2">Perfect for integration into GitHub Actions, Jenkins, and more</p>
                </div>
              </div>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-3 mb-4">
                <Check className="text-primary-400 flex-shrink-0 mt-1" size={24} />
                <div>
                  <h3 className="text-xl font-semibold text-white">Assertions</h3>
                  <p className="text-gray-300 mt-2">Write and run tests with comprehensive assertion support</p>
                </div>
              </div>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-3 mb-4">
                <Check className="text-primary-400 flex-shrink-0 mt-1" size={24} />
                <div>
                  <h3 className="text-xl font-semibold text-white">Environment Management</h3>
                  <p className="text-gray-300 mt-2">Manage variables across different deployment environments</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Start */}
      <section id="quick-start" className="container mx-auto px-4 py-16 scroll-mt-20">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-white mb-8">Quick Start</h2>
          
          <div className="space-y-8">
            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-4">
                <div className="bg-primary-600 text-white rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0 font-bold">1</div>
                <div>
                  <h3 className="text-xl font-semibold text-white mb-2">Install via npm</h3>
                  <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
                    <code className="text-gray-300 text-sm">npm install -g @pingpong/cli</code>
                  </div>
                  <Link 
                    href="/docs/cli/installation"
                    className="text-primary-400 hover:text-primary-300 font-semibold flex items-center gap-2 w-fit"
                  >
                    View Installation Guide <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-4">
                <div className="bg-primary-600 text-white rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0 font-bold">2</div>
                <div>
                  <h3 className="text-xl font-semibold text-white mb-2">Verify Installation</h3>
                  <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
                    <code className="text-gray-300 text-sm">pingpong --version</code>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-4">
                <div className="bg-primary-600 text-white rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0 font-bold">3</div>
                <div>
                  <h3 className="text-xl font-semibold text-white mb-2">Send Your First Request</h3>
                  <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
                    <code className="text-gray-300 text-sm">pingpong send https://api.mockly.codes/users</code>
                  </div>
                  <Link 
                    href="/docs/cli#send-command"
                    className="text-primary-400 hover:text-primary-300 font-semibold flex items-center gap-2 w-fit"
                  >
                    Learn More <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-4">
                <div className="bg-primary-600 text-white rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0 font-bold">4</div>
                <div>
                  <h3 className="text-xl font-semibold text-white mb-2">Run Load Tests</h3>
                  <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
                    <code className="text-gray-300 text-sm">pingpong load --url https://api.mockly.codes --concurrent 10</code>
                  </div>
                  <Link 
                    href="/docs/cli#load-testing"
                    className="text-primary-400 hover:text-primary-300 font-semibold flex items-center gap-2 w-fit"
                  >
                    View Guide <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section className="container mx-auto px-4 py-16 bg-dark-surface/30">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-white mb-8">Perfect For</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-3">API Testing Automation</h3>
              <p className="text-gray-300">Automate API testing workflows in your development pipeline</p>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-3">CI/CD Integration</h3>
              <p className="text-gray-300">Integrate with GitHub Actions, Jenkins, GitLab, and more</p>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-3">Performance Testing</h3>
              <p className="text-gray-300">Load test your APIs and monitor performance metrics</p>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-3">Scripting & Automation</h3>
              <p className="text-gray-300">Use in shell scripts and automation tools</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-6">Ready to Automate Your API Testing?</h2>
          <p className="text-xl text-gray-300 mb-8">Install PingPong CLI and start testing from the command line</p>
          
          <div className="flex flex-wrap gap-4 justify-center">
            <Link 
              href="/docs/cli/installation"
              className="bg-primary-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-primary-700 transition flex items-center gap-2"
            >
              <Download size={20} /> Install CLI
            </Link>
            <Link 
              href="/docs/cli"
              className="bg-dark-surface text-white px-8 py-3 rounded-lg font-semibold border-2 border-primary-600 hover:bg-dark-surface/80 transition flex items-center gap-2"
            >
              <Zap size={20} /> View Full Documentation
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

