
import { Link } from 'react-router-dom'
import { Chrome, ArrowRight, Download, Zap } from 'lucide-react'

export default function ExtensionProduct() {
  return (
    <div className="bg-dark-bg min-h-screen">
      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-6">
            <Chrome size={40} className="text-accent-cyan" />
            <h1 className="text-4xl font-bold text-white">Browser Extension</h1>
          </div>
          <p className="text-xl text-gray-300 mb-8">
            Test APIs directly in your browser with a beautiful, intuitive UI. Available for Chrome and Firefox.
          </p>
          
          <div className="flex flex-wrap gap-4">
            <Link 
              href="/products/extension#quick-start"
              className="bg-accent-cyan text-dark-bg px-8 py-3 rounded-full font-semibold hover:shadow-lg hover:shadow-accent-cyan/40 transition flex items-center gap-2"
            >
              Get Started <ArrowRight size={20} />
            </Link>
            <Link 
              href="/docs/extension/installation"
              className="bg-dark-surface text-white px-8 py-3 rounded-full font-semibold border border-dark-border hover:border-accent-cyan transition flex items-center gap-2"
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
            <div className="pl-6 border-l-4 border-accent-cyan hover:border-accent-cyan/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">Request Management</h3>
              <p className="text-gray-300 text-sm">Save, organize, and reuse API requests with powerful collections</p>
            </div>

            <div className="pl-6 border-l-4 border-accent-purple hover:border-accent-purple/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">Environment Variables</h3>
              <p className="text-gray-300 text-sm">Manage different environments (dev, staging, prod) seamlessly</p>
            </div>

            <div className="pl-6 border-l-4 border-primary-400 hover:border-primary-400/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">Response Viewing</h3>
              <p className="text-gray-300 text-sm">Beautiful response rendering with JSON syntax highlighting</p>
            </div>

            <div className="pl-6 border-l-4 border-accent-cyan hover:border-accent-cyan/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">Assertions</h3>
              <p className="text-gray-300 text-sm">Write tests and assertions for your API responses</p>
            </div>

            <div className="pl-6 border-l-4 border-accent-purple hover:border-accent-purple/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">Cookie Management</h3>
              <p className="text-gray-300 text-sm">Automatic cookie and session handling across requests</p>
            </div>

            <div className="pl-6 border-l-4 border-primary-400 hover:border-primary-400/60 transition">
              <h3 className="text-lg font-semibold text-white mb-2">Request Chaining</h3>
              <p className="text-gray-300 text-sm">Use responses from one request in subsequent requests</p>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Start */}
      <section id="quick-start" className="container mx-auto px-4 py-16 scroll-mt-20">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-white mb-8">Quick Start</h2>
          
          <div className="space-y-6">
            <div className="pl-6 border-l-4 border-accent-cyan">
              <div className="flex items-start gap-4">
                <div className="bg-accent-cyan text-dark-bg rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0 font-bold text-sm">1</div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white mb-2">Install the Extension</h3>
                  <p className="text-gray-300 text-sm mb-3">Get PingPong from Chrome Web Store or Firefox Add-ons</p>
                  <Link 
                    href="/docs/extension/installation"
                    className="text-accent-cyan hover:text-accent-cyan/80 font-semibold text-sm transition"
                  >
                    View Installation Guide →
                  </Link>
                </div>
              </div>
            </div>

            <div className="pl-6 border-l-4 border-accent-purple">
              <div className="flex items-start gap-4">
                <div className="bg-accent-purple text-white rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0 font-bold text-sm">2</div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white mb-2">Open the Extension</h3>
                  <p className="text-gray-300 text-sm">Click the PingPong icon in your browser toolbar to open the extension</p>
                </div>
              </div>
            </div>

            <div className="pl-6 border-l-4 border-primary-400">
              <div className="flex items-start gap-4">
                <div className="bg-primary-400 text-dark-bg rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0 font-bold text-sm">3</div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white mb-2">Make Your First Request</h3>
                  <p className="text-gray-300 text-sm mb-3">Enter a URL, select HTTP method, and send your request</p>
                  <Link 
                    href="/docs/extension#making-requests"
                    className="text-primary-400 hover:text-primary-300 font-semibold text-sm transition"
                  >
                    Learn More →
                  </Link>
                </div>
              </div>
            </div>

            <div className="pl-6 border-l-4 border-accent-cyan">
              <div className="flex items-start gap-4">
                <div className="bg-accent-cyan text-dark-bg rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0 font-bold text-sm">4</div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white mb-2">Organize with Collections</h3>
                  <p className="text-gray-300 text-sm mb-3">Create collections to save and organize your API requests</p>
                  <Link 
                    href="/docs/extension#collections"
                    className="text-accent-cyan hover:text-accent-cyan/80 font-semibold text-sm transition"
                  >
                    View Guide →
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
          <div className="grid md:grid-cols-2 gap-6">
            <div className="pl-6 border-l-4 border-accent-cyan hover:border-accent-cyan/60 transition">
              <h3 className="text-lg font-semibold text-white mb-3">Chrome & Chromium</h3>
              <p className="text-gray-300 text-sm mb-4">Works on Chrome, Edge, Brave, and other Chromium-based browsers</p>
              <Link 
                href="https://chrome.google.com/webstore"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent-cyan hover:text-accent-cyan/80 font-semibold text-sm transition"
              >
                Get on Chrome Web Store →
              </Link>
            </div>

            <div className="pl-6 border-l-4 border-accent-purple hover:border-accent-purple/60 transition">
              <h3 className="text-lg font-semibold text-white mb-3">Firefox</h3>
              <p className="text-gray-300 text-sm mb-4">Fully compatible with Firefox on Windows, Mac, and Linux</p>
              <Link 
                href="https://addons.mozilla.org"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent-purple hover:text-accent-purple/80 font-semibold text-sm transition"
              >
                Get on Firefox Add-ons →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-16 border-t border-dark-border">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-6">Ready to Test Your APIs?</h2>
          <p className="text-gray-300 mb-8">Install PingPong now and start testing in seconds</p>
          
          <div className="flex flex-wrap gap-4 justify-center">
            <Link 
              href="/docs/extension/installation"
              className="bg-accent-cyan text-dark-bg px-8 py-3 rounded-full font-semibold hover:shadow-lg hover:shadow-accent-cyan/40 transition flex items-center gap-2"
            >
              <Download size={20} /> Install Extension
            </Link>
            <Link 
              href="/docs/extension"
              className="bg-dark-surface text-white px-8 py-3 rounded-full font-semibold border border-dark-border hover:border-accent-cyan transition flex items-center gap-2"
            >
              <Zap size={20} /> View Documentation
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
