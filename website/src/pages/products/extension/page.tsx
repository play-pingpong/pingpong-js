
import { Link } from 'react-router-dom'
import { Chrome, ArrowRight, Download, Zap, Sparkles, Shield, Layers } from 'lucide-react'

export default function ExtensionProduct() {
  return (
    <div className="bg-dark-bg min-h-screen overflow-hidden">
      {/* Hero Section */}
      <section className="relative container mx-auto px-4 py-24 lg:py-32">
        {/* Background decorative elements */}
        <div className="absolute top-1/2 left-1/4 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-br from-accent-cyan/10 to-transparent rounded-full blur-3xl"></div>
        
        <div className="max-w-6xl mx-auto relative z-10">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-3 mb-8">
              <div className="w-16 h-16 bg-accent-cyan/10 rounded-2xl flex items-center justify-center">
                <Chrome size={40} className="text-accent-cyan" />
              </div>
            </div>
            <h1 className="text-5xl lg:text-7xl font-black text-white mb-8 leading-tight">
              Browser<br />
              <span className="bg-gradient-to-r from-accent-cyan via-primary-400 to-accent-emerald bg-clip-text text-transparent">
                Extension
              </span>
            </h1>
            <p className="text-xl lg:text-2xl text-gray-300 mb-10 max-w-3xl mx-auto leading-relaxed">
              Test APIs directly in your browser with a beautiful, intuitive UI. Available for Chrome and Firefox.
            </p>
            
            <div className="flex flex-wrap gap-4 justify-center">
              <a 
                href="#quick-start"
                className="bg-gradient-to-r from-accent-cyan to-primary-400 text-white px-10 py-4 rounded-full font-bold text-lg hover:shadow-2xl hover:shadow-accent-cyan/40 transition-all hover:scale-105 flex items-center gap-2"
              >
                Get Started <ArrowRight size={20} />
              </a>
              <Link 
                to="/docs/extension/installation"
                className="bg-dark-surface/80 backdrop-blur-sm text-white px-10 py-4 rounded-full font-bold text-lg border-2 border-gray-700 hover:border-accent-cyan hover:bg-dark-surface transition-all hover:scale-105 flex items-center gap-2"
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
            {/* Request Management */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-cyan transition-all hover:shadow-2xl hover:shadow-accent-cyan/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-cyan/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-accent-cyan/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Layers className="text-accent-cyan" size={28} />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">Request Management</h3>
                <p className="text-gray-400 leading-relaxed">Save, organize, and reuse API requests with powerful collections</p>
              </div>
            </div>

            {/* Environment Variables */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-emerald transition-all hover:shadow-2xl hover:shadow-accent-emerald/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-emerald/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-accent-emerald/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Sparkles className="text-accent-emerald" size={28} />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">Environment Variables</h3>
                <p className="text-gray-400 leading-relaxed">Manage different environments (dev, staging, prod) seamlessly</p>
              </div>
            </div>

            {/* Response Viewing */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-primary-400 transition-all hover:shadow-2xl hover:shadow-primary-400/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-primary-400/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-primary-400/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Zap className="text-primary-400" size={28} />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">Response Viewing</h3>
                <p className="text-gray-400 leading-relaxed">Beautiful response rendering with JSON syntax highlighting</p>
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
                <p className="text-gray-400 leading-relaxed">Write tests and assertions for your API responses</p>
              </div>
            </div>

            {/* Cookie Management */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-cyan transition-all hover:shadow-2xl hover:shadow-accent-cyan/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-cyan/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-accent-cyan/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Chrome className="text-accent-cyan" size={28} />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">Cookie Management</h3>
                <p className="text-gray-400 leading-relaxed">Automatic cookie and session handling across requests</p>
              </div>
            </div>

            {/* Request Chaining */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-emerald transition-all hover:shadow-2xl hover:shadow-accent-emerald/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-emerald/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-accent-emerald/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <ArrowRight className="text-accent-emerald" size={28} />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">Request Chaining</h3>
                <p className="text-gray-400 leading-relaxed">Use responses from one request in subsequent requests</p>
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
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-cyan transition-all">
              <div className="flex items-start gap-6">
                <div className="bg-gradient-to-br from-accent-cyan to-primary-400 text-white rounded-2xl w-14 h-14 flex items-center justify-center flex-shrink-0 font-bold text-xl shadow-lg">1</div>
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-white mb-3">Install the Extension</h3>
                  <p className="text-gray-300 text-lg mb-4">Get PingPong from Chrome Web Store or Firefox Add-ons</p>
                  <Link 
                    to="/docs/extension/installation"
                    className="inline-flex items-center gap-2 text-accent-cyan hover:text-accent-cyan/80 font-semibold transition"
                  >
                    View Installation Guide <ArrowRight size={18} />
                  </Link>
                </div>
              </div>
            </div>

            {/* Step 2 */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-accent-emerald transition-all">
              <div className="flex items-start gap-6">
                <div className="bg-gradient-to-br from-accent-emerald to-accent-cyan text-white rounded-2xl w-14 h-14 flex items-center justify-center flex-shrink-0 font-bold text-xl shadow-lg">2</div>
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-white mb-3">Open the Extension</h3>
                  <p className="text-gray-300 text-lg">Click the PingPong icon in your browser toolbar to open the extension</p>
                </div>
              </div>
            </div>

            {/* Step 3 */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 hover:border-primary-400 transition-all">
              <div className="flex items-start gap-6">
                <div className="bg-gradient-to-br from-primary-400 to-accent-purple text-white rounded-2xl w-14 h-14 flex items-center justify-center flex-shrink-0 font-bold text-xl shadow-lg">3</div>
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-white mb-3">Make Your First Request</h3>
                  <p className="text-gray-300 text-lg mb-4">Enter a URL, select HTTP method, and send your request</p>
                  <Link 
                    to="/docs/extension/making-requests"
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
                  <h3 className="text-2xl font-bold text-white mb-3">Organize with Collections</h3>
                  <p className="text-gray-300 text-lg mb-4">Create collections to save and organize your API requests</p>
                  <Link 
                    to="/docs/extension"
                    className="inline-flex items-center gap-2 text-accent-purple hover:text-accent-purple/80 font-semibold transition"
                  >
                    View Guide <ArrowRight size={18} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Browser Support */}
      <section className="container mx-auto px-4 py-24">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-4xl lg:text-5xl font-bold text-white mb-16 text-center">Browser Support</h2>
          <div className="grid md:grid-cols-2 gap-8">
            {/* Chrome */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-10 hover:border-accent-cyan transition-all hover:shadow-2xl hover:shadow-accent-cyan/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-cyan/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-16 h-16 bg-accent-cyan/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Chrome className="text-accent-cyan" size={32} />
                </div>
                <h3 className="text-2xl font-bold text-white mb-4">Chrome & Chromium</h3>
                <p className="text-gray-300 text-lg mb-6 leading-relaxed">Works on Chrome, Edge, Brave, and other Chromium-based browsers</p>
                <a 
                  href="https://chrome.google.com/webstore"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-accent-cyan hover:text-accent-cyan/80 font-semibold transition group-hover:gap-3"
                >
                  Get on Chrome Web Store <ArrowRight size={18} />
                </a>
              </div>
            </div>

            {/* Firefox */}
            <div className="group relative bg-dark-surface/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-10 hover:border-accent-purple transition-all hover:shadow-2xl hover:shadow-accent-purple/20 hover:-translate-y-2">
              <div className="absolute inset-0 bg-gradient-to-br from-accent-purple/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="w-16 h-16 bg-accent-purple/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Chrome className="text-accent-purple" size={32} />
                </div>
                <h3 className="text-2xl font-bold text-white mb-4">Firefox</h3>
                <p className="text-gray-300 text-lg mb-6 leading-relaxed">Fully compatible with Firefox on Windows, Mac, and Linux</p>
                <a 
                  href="https://addons.mozilla.org"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-accent-purple hover:text-accent-purple/80 font-semibold transition group-hover:gap-3"
                >
                  Get on Firefox Add-ons <ArrowRight size={18} />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-24">
        <div className="max-w-4xl mx-auto text-center bg-gradient-to-br from-accent-cyan/10 via-primary-400/10 to-accent-emerald/10 rounded-3xl p-12 border border-gray-700">
          <h2 className="text-4xl lg:text-5xl font-bold text-white mb-6">Ready to Test Your APIs?</h2>
          <p className="text-xl text-gray-300 mb-10">Install PingPong now and start testing in seconds</p>
          
          <div className="flex flex-wrap gap-4 justify-center">
            <Link 
              to="/docs/extension/installation"
              className="bg-gradient-to-r from-accent-cyan to-primary-400 text-white px-10 py-5 rounded-full font-bold text-xl hover:shadow-2xl hover:shadow-accent-cyan/40 transition-all hover:scale-105 inline-flex items-center gap-2"
            >
              <Download size={24} /> Install Extension
            </Link>
            <Link 
              to="/docs/extension"
              className="bg-dark-surface/80 backdrop-blur-sm text-white px-10 py-5 rounded-full font-bold text-xl border-2 border-gray-700 hover:border-accent-cyan hover:bg-dark-surface transition-all hover:scale-105 inline-flex items-center gap-2"
            >
              <Zap size={24} /> View Documentation
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
