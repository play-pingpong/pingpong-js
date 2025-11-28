'use client'

import Link from 'next/link'
import { Chrome, Check, ArrowRight, Download, Zap } from 'lucide-react'

export default function ExtensionProduct() {
  return (
    <div className="bg-dark-bg min-h-screen">
      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-6">
            <Chrome size={40} className="text-primary-400" />
            <h1 className="text-5xl font-bold text-white">Browser Extension</h1>
          </div>
          <p className="text-2xl text-gray-300 mb-8">
            Test APIs directly in your browser with a beautiful, intuitive UI. Available for Chrome and Firefox.
          </p>
          
          <div className="flex flex-wrap gap-4">
            <Link 
              href="/products/extension#quick-start"
              className="bg-primary-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-primary-700 transition flex items-center gap-2"
            >
              Get Started <ArrowRight size={20} />
            </Link>
            <Link 
              href="/docs/extension/installation"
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
                  <h3 className="text-xl font-semibold text-white">Request Management</h3>
                  <p className="text-gray-300 mt-2">Save, organize, and reuse API requests with powerful collections</p>
                </div>
              </div>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-3 mb-4">
                <Check className="text-primary-400 flex-shrink-0 mt-1" size={24} />
                <div>
                  <h3 className="text-xl font-semibold text-white">Environment Variables</h3>
                  <p className="text-gray-300 mt-2">Manage different environments (dev, staging, prod) seamlessly</p>
                </div>
              </div>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-3 mb-4">
                <Check className="text-primary-400 flex-shrink-0 mt-1" size={24} />
                <div>
                  <h3 className="text-xl font-semibold text-white">Response Viewing</h3>
                  <p className="text-gray-300 mt-2">Beautiful response rendering with JSON syntax highlighting</p>
                </div>
              </div>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-3 mb-4">
                <Check className="text-primary-400 flex-shrink-0 mt-1" size={24} />
                <div>
                  <h3 className="text-xl font-semibold text-white">Assertions</h3>
                  <p className="text-gray-300 mt-2">Write tests and assertions for your API responses</p>
                </div>
              </div>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-3 mb-4">
                <Check className="text-primary-400 flex-shrink-0 mt-1" size={24} />
                <div>
                  <h3 className="text-xl font-semibold text-white">Cookie Management</h3>
                  <p className="text-gray-300 mt-2">Automatic cookie and session handling across requests</p>
                </div>
              </div>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-3 mb-4">
                <Check className="text-primary-400 flex-shrink-0 mt-1" size={24} />
                <div>
                  <h3 className="text-xl font-semibold text-white">Request Chaining</h3>
                  <p className="text-gray-300 mt-2">Use responses from one request in subsequent requests</p>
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
                  <h3 className="text-xl font-semibold text-white mb-2">Install the Extension</h3>
                  <p className="text-gray-300 mb-4">Get PingPong from Chrome Web Store or Firefox Add-ons</p>
                  <Link 
                    href="/docs/extension/installation"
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
                  <h3 className="text-xl font-semibold text-white mb-2">Open the Extension</h3>
                  <p className="text-gray-300">Click the PingPong icon in your browser toolbar to open the extension</p>
                </div>
              </div>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <div className="flex items-start gap-4">
                <div className="bg-primary-600 text-white rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0 font-bold">3</div>
                <div>
                  <h3 className="text-xl font-semibold text-white mb-2">Make Your First Request</h3>
                  <p className="text-gray-300 mb-4">Enter a URL, select HTTP method, and send your request</p>
                  <Link 
                    href="/docs/extension#making-requests"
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
                  <h3 className="text-xl font-semibold text-white mb-2">Organize with Collections</h3>
                  <p className="text-gray-300 mb-4">Create collections to save and organize your API requests</p>
                  <Link 
                    href="/docs/extension#collections"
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

      {/* Browser Support */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-white mb-8">Browser Support</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <h3 className="text-xl font-semibold text-white mb-4">Chrome & Chromium</h3>
              <p className="text-gray-300 mb-4">Works on Chrome, Edge, Brave, and other Chromium-based browsers</p>
              <Link 
                href="https://chrome.google.com/webstore"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-400 hover:text-primary-300 font-semibold"
              >
                Get on Chrome Web Store →
              </Link>
            </div>

            <div className="bg-dark-surface border border-dark-border rounded-lg p-6">
              <h3 className="text-xl font-semibold text-white mb-4">Firefox</h3>
              <p className="text-gray-300 mb-4">Fully compatible with Firefox on Windows, Mac, and Linux</p>
              <Link 
                href="https://addons.mozilla.org"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-400 hover:text-primary-300 font-semibold"
              >
                Get on Firefox Add-ons →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-16 bg-dark-surface/30">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-6">Ready to Test Your APIs?</h2>
          <p className="text-xl text-gray-300 mb-8">Install PingPong now and start testing in seconds</p>
          
          <div className="flex flex-wrap gap-4 justify-center">
            <Link 
              href="/docs/extension/installation"
              className="bg-primary-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-primary-700 transition flex items-center gap-2"
            >
              <Download size={20} /> Install Extension
            </Link>
            <Link 
              href="/docs/extension"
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

