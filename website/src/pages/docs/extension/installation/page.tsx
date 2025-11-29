import { Link } from 'react-router-dom'
import { ArrowLeft, Download, Chrome } from 'lucide-react'

export default function InstallationPage() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          <Link href="/docs/extension" className="inline-flex items-center text-primary-400 hover:text-primary-300 mb-8">
            <ArrowLeft size={20} className="mr-2" />
            Back to Extension Docs
          </Link>

          <h1 className="text-4xl font-bold text-white mb-6">Installation</h1>
          
          <div className="prose prose-lg max-w-none">
            <p className="text-xl text-gray-300 mb-8">
              Get started with the PingPong browser extension in minutes.
            </p>

            <h2 className="text-2xl font-semibold text-white mb-4">Chrome Web Store (Recommended)</h2>
            <div className="bg-dark-surface border border-dark-border rounded-lg p-6 mb-8">
              <ol className="space-y-3 text-gray-300">
                <li>Visit the <a href="https://chrome.google.com/webstore" target="_blank" rel="noopener noreferrer" className="text-primary-400 hover:text-primary-300 underline">Chrome Web Store</a></li>
                <li>Search for &ldquo;PingPong&rdquo;</li>
                <li>Click &ldquo;Add to Chrome&rdquo;</li>
                <li>Click &ldquo;Add extension&rdquo; in the popup</li>
                <li>Pin the extension to your toolbar for easy access</li>
              </ol>
            </div>

            <h2 className="text-2xl font-semibold text-white mb-4">Firefox Add-ons</h2>
            <div className="bg-dark-surface border border-dark-border rounded-lg p-6 mb-8">
              <ol className="space-y-3 text-gray-300">
                <li>Visit <a href="https://addons.mozilla.org" target="_blank" rel="noopener noreferrer" className="text-primary-400 hover:text-primary-300 underline">Firefox Add-ons</a></li>
                <li>Search for &ldquo;PingPong&rdquo;</li>
                <li>Click &ldquo;Add to Firefox&rdquo;</li>
                <li>Click &ldquo;Add&rdquo; in the popup</li>
                <li>The extension icon will appear in your toolbar</li>
              </ol>
            </div>

            <h2 className="text-2xl font-semibold text-white mb-4">Manual Installation (For Development)</h2>
            
            <h3 className="text-xl font-semibold text-white mb-3 mt-6">Chrome</h3>
            <div className="bg-gray-900 border border-gray-800 text-gray-100 rounded-lg p-6 mb-4">
              <pre className="text-sm overflow-x-auto">
<code>{`# Download the latest release
curl -LO https://github.com/0xdps/pingpong-extension/releases/latest/download/pingpong-chrome-extension.zip

# Unzip the file
unzip pingpong-chrome-extension.zip -d pingpong-chrome`}</code>
              </pre>
            </div>
            <ol className="space-y-2 mb-8 text-gray-300">
              <li>Open Chrome and go to <code className="bg-gray-900 px-2 py-1 rounded text-primary-300">chrome://extensions/</code></li>
              <li>Enable &ldquo;Developer mode&rdquo; in the top right</li>
              <li>Click &ldquo;Load unpacked&rdquo;</li>
              <li>Select the <code className="bg-gray-900 px-2 py-1 rounded text-primary-300">pingpong-chrome</code> folder</li>
            </ol>

            <h3 className="text-xl font-semibold text-white mb-3">Firefox</h3>
            <div className="bg-gray-900 border border-gray-800 text-gray-100 rounded-lg p-6 mb-4">
              <pre className="text-sm overflow-x-auto">
<code>{`# Download the latest release
curl -LO https://github.com/0xdps/pingpong-extension/releases/latest/download/pingpong-firefox-extension.zip`}</code>
              </pre>
            </div>
            <ol className="space-y-2 mb-8 text-gray-300">
              <li>Open Firefox and go to <code className="bg-gray-900 px-2 py-1 rounded text-primary-300">about:debugging#/runtime/this-firefox</code></li>
              <li>Click &ldquo;Load Temporary Add-on&rdquo;</li>
              <li>Select the downloaded ZIP file</li>
            </ol>

            <div className="bg-primary-900/20 border-l-4 border-primary-500 border border-dark-border rounded-lg p-6 my-8">
              <h3 className="text-lg font-semibold text-white mb-2">✨ Next Steps</h3>
              <p className="mb-3 text-gray-300">Now that you have PingPong installed:</p>
              <ul className="space-y-2 text-gray-300">
                <li>📖 Learn how to <Link href="/docs/extension#making-requests" className="text-primary-400 hover:text-primary-300 underline">make your first request</Link></li>
                <li>📁 Organize requests with <Link href="/docs/extension#collections" className="text-primary-400 hover:text-primary-300 underline">collections</Link></li>
                <li>🔧 Set up <Link href="/docs/extension#environments" className="text-primary-400 hover:text-primary-300 underline">environment variables</Link></li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
