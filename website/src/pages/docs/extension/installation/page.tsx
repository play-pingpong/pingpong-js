import { Link } from 'react-router-dom'
import { ArrowLeft, Download, Chrome } from 'lucide-react'

export default function InstallationPage() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <Link to="/docs/extension" className="inline-flex items-center text-accent-cyan hover:text-accent-cyan/80 mb-12 font-semibold transition-all hover:gap-3 gap-2">
            <ArrowLeft size={20} />
            Back to Extension Docs
          </Link>

          <div className="mb-12 pb-8 border-b border-gray-700/50">
            <div className="inline-flex items-center gap-2 bg-accent-cyan/10 border border-accent-cyan/20 rounded-full px-4 py-2 mb-6">
              <Download className="text-accent-cyan" size={18} />
              <span className="text-sm font-semibold text-gray-200">Installation Guide</span>
            </div>
            <h1 className="text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">Installation</h1>
            <p className="text-xl lg:text-2xl text-gray-200 leading-relaxed">
              Get started with the PingPong browser extension in minutes.
            </p>
          </div>
          
          <div className="space-y-8 text-gray-300 text-lg leading-relaxed">
            <section>
              <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6 mt-12">Chrome Web Store (Recommended)</h2>
              <div className="bg-dark-surface/30 backdrop-blur-sm border border-gray-700/50 rounded-xl p-8 mb-6">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-14 h-14 bg-accent-cyan/10 rounded-xl flex items-center justify-center border border-accent-cyan/20">
                    <Chrome className="text-accent-cyan" size={28} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">Quick Installation</h3>
                    <p className="text-gray-400 text-sm">For Chrome, Edge, Brave, and Chromium browsers</p>
                  </div>
                </div>
                <ol className="space-y-3 marker:text-accent-cyan marker:font-bold list-decimal ml-6">
                  <li>Visit the <a href="https://chrome.google.com/webstore" target="_blank" rel="noopener noreferrer" className="text-accent-cyan hover:text-accent-cyan/80 font-semibold transition-colors underline">Chrome Web Store</a></li>
                  <li>Search for "PingPong"</li>
                  <li>Click "Add to Chrome"</li>
                  <li>Click "Add extension" in the popup</li>
                  <li>Pin the extension to your toolbar for easy access</li>
                </ol>
              </div>
            </section>

            <section>
              <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6 mt-12">Firefox Add-ons</h2>
              <div className="bg-dark-surface/30 backdrop-blur-sm border border-gray-700/50 rounded-xl p-8 mb-6">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-14 h-14 bg-accent-purple/10 rounded-xl flex items-center justify-center border border-accent-purple/20">
                    <Chrome className="text-accent-purple" size={28} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">Firefox Installation</h3>
                    <p className="text-gray-400 text-sm">For Firefox 91 and later</p>
                  </div>
                </div>
                <ol className="space-y-3 marker:text-accent-purple marker:font-bold list-decimal ml-6">
                  <li>Visit <a href="https://addons.mozilla.org" target="_blank" rel="noopener noreferrer" className="text-accent-purple hover:text-accent-purple/80 font-semibold transition-colors underline">Firefox Add-ons</a></li>
                  <li>Search for "PingPong"</li>
                  <li>Click "Add to Firefox"</li>
                  <li>Click "Add" in the popup</li>
                  <li>The extension icon will appear in your toolbar</li>
                </ol>
              </div>
            </section>

            <section>
              <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6 mt-12">Manual Installation (For Development)</h2>
              
              <h3 className="text-2xl font-semibold text-white mb-4 mt-8">Chrome</h3>
              <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5 mb-4 font-mono text-base text-gray-200 overflow-x-auto">
                <pre><code>{`# Download the latest release
curl -LO https://github.com/play-pingpong/pingpong-js/releases/latest/download/pingpong-chrome-extension.zip

# Unzip the file
unzip pingpong-chrome-extension.zip -d pingpong-chrome`}</code></pre>
              </div>
              <ol className="space-y-3 mb-8 marker:text-accent-cyan marker:font-bold list-decimal ml-6">
                <li>Open Chrome and go to <code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-cyan font-mono text-sm">chrome://extensions/</code></li>
                <li>Enable "Developer mode" in the top right</li>
                <li>Click "Load unpacked"</li>
                <li>Select the <code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-cyan font-mono text-sm">pingpong-chrome</code> folder</li>
              </ol>

              <h3 className="text-2xl font-semibold text-white mb-4 mt-8">Firefox</h3>
              <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5 mb-4 font-mono text-base text-gray-200 overflow-x-auto">
                <pre><code>{`# Download the latest release
curl -LO https://github.com/play-pingpong/pingpong-js/releases/latest/download/pingpong-firefox-extension.zip`}</code></pre>
              </div>
              <ol className="space-y-3 mb-8 marker:text-accent-purple marker:font-bold list-decimal ml-6">
                <li>Open Firefox and go to <code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-purple font-mono text-sm">about:debugging#/runtime/this-firefox</code></li>
                <li>Click "Load Temporary Add-on"</li>
                <li>Select the downloaded ZIP file</li>
              </ol>
            </section>

            <div className="bg-gradient-to-br from-accent-cyan/10 to-primary-400/10 border border-accent-cyan/30 rounded-xl p-8 mt-12 backdrop-blur-sm">
              <h3 className="text-xl font-bold text-white mb-3 flex items-center gap-2">
                ✨ Next Steps
              </h3>
              <p className="mb-4">Now that you have PingPong installed:</p>
              <ul className="space-y-3 marker:text-accent-cyan list-disc ml-6">
                <li>📖 Learn how to <Link to="/docs/extension#making-requests" className="text-accent-cyan hover:text-accent-cyan/80 font-semibold transition-colors">make your first request</Link></li>
                <li>📁 Organize requests with <Link to="/docs/extension#collections" className="text-accent-cyan hover:text-accent-cyan/80 font-semibold transition-colors">collections</Link></li>
                <li>🔧 Set up <Link to="/docs/extension#environments" className="text-accent-cyan hover:text-accent-cyan/80 font-semibold transition-colors">environment variables</Link></li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
