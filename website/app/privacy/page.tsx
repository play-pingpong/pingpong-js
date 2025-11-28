'use client'

export default function PrivacyPolicy() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-950 to-slate-900">
      <div className="max-w-4xl mx-auto px-6 py-12">
        <article className="prose prose-invert max-w-none">
          <h1 className="text-4xl font-bold text-white mb-2">Privacy Policy</h1>
          <p className="text-slate-400 mb-8"><strong>Last Updated: November 15, 2024</strong></p>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">Overview</h2>
          <p className="text-slate-300">
            PingPong is committed to protecting your privacy. This privacy policy explains how we handle data in our three public products: Browser Extension, CLI Tool, and Fetch Library.
          </p>
          <p className="text-slate-300 bg-slate-800/50 border-l-4 border-blue-500 p-4 my-6">
            <strong>TL;DR:</strong> We don&apos;t collect, store, or transmit any of your data to external servers. Everything stays local on your device.
          </p>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">🌐 Browser Extension</h2>
          
          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Data Collection</h3>
          <p className="text-slate-300"><strong>We collect NO data.</strong> The browser extension:</p>
          <ul className="text-slate-300 list-disc list-inside space-y-2 my-4">
            <li>✅ <strong>Local-first:</strong> All data stored locally in your browser</li>
            <li>✅ <strong>No tracking:</strong> No analytics, telemetry, or usage tracking</li>
            <li>✅ <strong>No external requests:</strong> Extension doesn&apos;t communicate with our servers</li>
            <li>✅ <strong>No user accounts:</strong> No registration or authentication required</li>
          </ul>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Data Storage</h3>
          <p className="text-slate-300 mb-4">The extension stores the following <strong>locally</strong> in your browser:</p>
          <ol className="text-slate-300 list-decimal list-inside space-y-3 my-4">
            <li><strong>Request History:</strong> URL, method, headers, body of requests you send. Stored in: chrome.storage.local or browser.storage.local. Retention: Until you clear history or uninstall extension. Access: Only you, only in your browser</li>
            <li><strong>Settings/Preferences:</strong> UI preferences (theme, layout). Stored in: Browser&apos;s local storage. Access: Only you</li>
          </ol>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Permissions</h3>
          <p className="text-slate-300 mb-4">The extension requests minimal permissions:</p>
          <ul className="text-slate-300 list-disc list-inside space-y-2 my-4">
            <li><strong>storage:</strong> To save request history, settings, and cookies locally in your browser</li>
            <li><strong>activeTab:</strong> To access the current tab for context (not to spy on your browsing)</li>
            <li><strong>tabs:</strong> To manage extension tabs internally</li>
          </ul>
          <p className="text-slate-300 mb-4 mt-6"><strong>HTTP Requests:</strong> The extension sends HTTP requests using the browser's native fetch API. It does <strong>NOT</strong> require special permissions to make HTTP calls - this is a standard browser capability.</p>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Data Sharing & Third-Party Access</h3>
          <p className="text-slate-300"><strong>We share NOTHING. None.</strong> Your data never leaves your device. No third-party services are integrated into the extension.</p>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">⚡ CLI Tool</h2>
          
          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Data Collection</h3>
          <p className="text-slate-300"><strong>We collect NO data.</strong> The CLI tool:</p>
          <ul className="text-slate-300 list-disc list-inside space-y-2 my-4">
            <li>✅ <strong>Fully local:</strong> All data stored on your computer</li>
            <li>✅ <strong>No telemetry:</strong> No usage analytics or crash reports</li>
            <li>✅ <strong>No network calls:</strong> CLI doesn&apos;t contact our servers (except for npm updates)</li>
            <li>✅ <strong>No user accounts:</strong> No registration required</li>
          </ul>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">API Requests</h3>
          <p className="text-slate-300 mb-4">When you use the CLI to send HTTP requests:</p>
          <ul className="text-slate-300 list-disc list-inside space-y-2 my-4">
            <li>Requests go <strong>directly</strong> from your computer to the target API</li>
            <li>We are <strong>not</strong> a proxy or intermediary</li>
            <li>We don&apos;t see, log, or store your API traffic</li>
            <li>All communication is between you and the API you&apos;re testing</li>
          </ul>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">📚 Fetch Library</h2>
          
          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Data Collection</h3>
          <p className="text-slate-300"><strong>We collect NO data.</strong> The Fetch library:</p>
          <ul className="text-slate-300 list-disc list-inside space-y-2 my-4">
            <li>✅ <strong>Library-only:</strong> Runs entirely in your application</li>
            <li>✅ <strong>No tracking:</strong> No analytics, telemetry, or usage tracking</li>
            <li>✅ <strong>No external requests:</strong> Library doesn&apos;t communicate with our servers</li>
            <li>✅ <strong>No data collection:</strong> No metrics or diagnostics sent anywhere</li>
          </ul>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">What It Does</h3>
          <p className="text-slate-300 mb-4">Fetch is a universal HTTP client library that:</p>
          <ul className="text-slate-300 list-disc list-inside space-y-2 my-4">
            <li>Sends HTTP requests on your behalf when you call it in your application</li>
            <li>Processes data <strong>only</strong> in your application&apos;s memory</li>
            <li>Never stores, logs, or transmits any data to external servers</li>
            <li>Works in Node.js and browser environments with zero setup</li>
          </ul>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Your Responsibility</h3>
          <p className="text-slate-300 mb-4">When using Fetch in your application:</p>
          <ul className="text-slate-300 list-disc list-inside space-y-2 my-4">
            <li>You control all HTTP requests made by the library</li>
            <li>You are responsible for securing API credentials and secrets in your code</li>
            <li>You decide where requests are sent and what data is transmitted</li>
            <li>We don&apos;t see, log, or store any requests made by your application</li>
          </ul>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">🔒 Security</h2>
          
          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Local Data Security</h3>
          <p className="text-slate-300 mb-4"><strong>Your responsibility:</strong></p>
          <ul className="text-slate-300 list-disc list-inside space-y-2 my-4">
            <li>Data stored locally is only as secure as your device</li>
            <li>Use disk encryption (FileVault, BitLocker, LUKS)</li>
            <li>Protect your device with a strong password</li>
            <li>Be cautious when storing API keys and tokens in environments</li>
          </ul>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Sensitive Data Recommendations</h3>
          <p className="text-slate-300 mb-4"><strong>DO:</strong></p>
          <ul className="text-slate-300 list-disc list-inside space-y-2 my-4">
            <li>✅ Use environment variables for secrets: <code className="bg-slate-800 px-2 py-1 rounded">export API_KEY=xxx</code></li>
            <li>✅ Use the <code className="bg-slate-800 px-2 py-1 rounded">--no-save</code> flag for sensitive requests</li>
            <li>✅ Clear history regularly: <code className="bg-slate-800 px-2 py-1 rounded">pingpong history --clear</code></li>
            <li>✅ Use OS credential managers (macOS Keychain, Windows Credential Manager)</li>
          </ul>

          <p className="text-slate-300 mb-4 mt-6"><strong>DON&apos;T:</strong></p>
          <ul className="text-slate-300 list-disc list-inside space-y-2 my-4">
            <li>❌ Store plaintext passwords in collections</li>
            <li>❌ Commit collections with secrets to git</li>
            <li>❌ Share history/environment exports containing secrets</li>
          </ul>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">📊 Analytics & Tracking</h2>
          <p className="text-slate-300"><strong>We use ZERO analytics or tracking:</strong></p>
          <ul className="text-slate-300 list-disc list-inside space-y-2 my-4">
            <li>❌ No Google Analytics</li>
            <li>❌ No crash reporting (Sentry, Bugsnag, etc.)</li>
            <li>❌ No usage telemetry</li>
            <li>❌ No A/B testing</li>
            <li>❌ No advertising tracking</li>
            <li>❌ No fingerprinting</li>
          </ul>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">📞 Contact Us</h2>
          <p className="text-slate-300 mb-4">Privacy questions or concerns?</p>
          <ul className="text-slate-300 list-disc list-inside space-y-2 my-4">
            <li>📧 Email: <strong>dps.manit@gmail.com</strong></li>
            <li>🐛 GitHub Issues: <a href="https://github.com/0xdps/pingpong-extension/issues" className="text-blue-400 hover:text-blue-300">github.com/0xdps/pingpong-extension/issues</a></li>
          </ul>

          <p className="text-slate-400 text-center mt-12 pt-8 border-t border-slate-700">
            <strong>Privacy-first. Local-first. User-first. Always.</strong><br />
            🏓 PingPong - Your data stays yours.
          </p>
        </article>
      </div>
    </main>
  )
}

