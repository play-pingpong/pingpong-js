
export default function PrivacyPolicy() {
  return (
    <main className="min-h-screen bg-dark-bg">
      <div className="max-w-4xl mx-auto px-6 py-12">
        <article className="prose prose-invert max-w-none">
          <h1 className="text-4xl font-bold text-white mb-2">Privacy Policy</h1>
          <p className="text-gray-400 mb-8"><strong>Last Updated: November 15, 2024</strong></p>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">Overview</h2>
          <p className="text-gray-300">
            PingPong is committed to protecting your privacy. This privacy policy explains how we handle data in our three public products: Browser Extension, CLI Tool, and Fetch Library.
          </p>
          <p className="text-gray-300 bg-dark-surface border-l-4 border-accent-cyan p-4 my-6">
            <strong>TL;DR:</strong> We don't collect, store, or transmit any of your data to external servers. Everything stays local on your device.
          </p>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">🌐 Browser Extension</h2>
          
          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Data Collection</h3>
          <p className="text-gray-300"><strong>We collect NO data.</strong> The browser extension:</p>
          <ul className="text-gray-300 space-y-2 my-4">
            <li>✅ <strong>Local-first:</strong> All data stored locally in your browser</li>
            <li>✅ <strong>No tracking:</strong> No analytics, telemetry, or usage tracking</li>
            <li>✅ <strong>No external requests:</strong> Extension doesn't communicate with our servers</li>
            <li>✅ <strong>No user accounts:</strong> No registration or authentication required</li>
          </ul>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Data Storage</h3>
          <p className="text-gray-300 mb-4">The extension stores the following <strong>locally</strong> in your browser:</p>
          <ol className="text-gray-300 space-y-3 my-4">
            <li><strong>Request History:</strong> URL, method, headers, body of requests you send, and the responses to them. A copy of what was sent has variables filled in, and hides credentials and the values of secret variables. Stored in: chrome.storage.local or browser.storage.local. Retention: Until you clear history or uninstall extension. Access: Only you, only in your browser</li>
            <li><strong>Settings/Preferences:</strong> UI preferences (theme, layout). Stored in: Browser's local storage. Access: Only you</li>
          </ol>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Permissions</h3>
          <p className="text-gray-300 mb-4">The extension requests minimal permissions:</p>
          <ul className="text-gray-300 space-y-2 my-4">
            <li><strong>storage:</strong> To save request history, settings, and cookies locally in your browser</li>
            <li><strong>activeTab:</strong> To access the current tab for context (not to spy on your browsing)</li>
            <li><strong>tabs:</strong> To manage extension tabs internally</li>
          </ul>
          <p className="text-gray-300 mb-4 mt-6"><strong>HTTP Requests:</strong> The extension sends HTTP requests using the browser's native fetch API. It does <strong>NOT</strong> require special permissions to make HTTP calls - this is a standard browser capability.</p>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Data Sharing & Third-Party Access</h3>
          <p className="text-gray-300"><strong>We share NOTHING. None.</strong> Your data never leaves your device. No third-party services are integrated into the extension.</p>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">⚡ CLI Tool</h2>
          
          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Data Collection</h3>
          <p className="text-gray-300"><strong>We collect NO data.</strong> The CLI tool:</p>
          <ul className="text-gray-300 space-y-2 my-4">
            <li>✅ <strong>Fully local:</strong> All data stored on your computer</li>
            <li>✅ <strong>No telemetry:</strong> No usage analytics or crash reports</li>
            <li>✅ <strong>No network calls:</strong> CLI doesn't contact our servers (except for npm updates)</li>
            <li>✅ <strong>No user accounts:</strong> No registration required</li>
          </ul>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">API Requests</h3>
          <p className="text-gray-300">When you use the CLI to send HTTP requests to APIs, you control:</p>
          <ul className="text-gray-300 space-y-2 my-4">
            <li>Which URLs you test</li>
            <li>What data you send</li>
            <li>Where requests go (your destination, your servers)</li>
          </ul>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">📦 Fetch Library</h2>
          
          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Data Collection</h3>
          <p className="text-gray-300"><strong>We collect NO data.</strong> The Fetch library:</p>
          <ul className="text-gray-300 space-y-2 my-4">
            <li>✅ <strong>No tracking:</strong> Library doesn't track usage or collect data</li>
            <li>✅ <strong>Your control:</strong> You control all requests made with the library</li>
            <li>✅ <strong>No callbacks:</strong> No data is sent to our servers</li>
            <li>✅ <strong>Open source:</strong> You can audit the code</li>
          </ul>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">🔒 Your Rights</h2>
          <p className="text-gray-300">You have the right to:</p>
          <ul className="text-gray-300 space-y-2 my-4">
            <li>✅ Know that we don't collect your personal data</li>
            <li>✅ Use PingPong without creating an account</li>
            <li>✅ Store your data locally without uploading it anywhere</li>
            <li>✅ Inspect our code (we're open source)</li>
          </ul>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">📧 Contact Us</h2>
          <p className="text-gray-300">If you have questions about this privacy policy, please reach out on GitHub or via our support channels.</p>
        </article>
      </div>
    </main>
  )
}
