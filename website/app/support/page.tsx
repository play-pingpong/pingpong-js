'use client'

export default function Support() {
  return (
    <main className="min-h-screen bg-dark-bg">
      <div className="max-w-4xl mx-auto px-6 py-12">
        <article className="prose prose-invert max-w-none">
          <h1 className="text-4xl font-bold text-white mb-2">Support</h1>
          <p className="text-gray-300 mb-8">Need help with PingPong? We're here to assist!</p>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">📚 Documentation</h2>
          <p className="text-gray-300 mb-4">Before seeking support, check our comprehensive documentation:</p>
          <ul className="text-gray-300 list-disc list-inside space-y-2 my-4">
            <li><a href="/docs" className="text-accent-cyan hover:text-accent-cyan/80">Documentation</a> - Detailed guides for all products</li>
            <li><a href="https://github.com/0xdps/pingpong-extension/blob/trunk/CHANGELOG.md" className="text-accent-cyan hover:text-accent-cyan/80">CHANGELOG</a> - Recent changes and version history</li>
            <li><a href="/contributing" className="text-accent-cyan hover:text-accent-cyan/80">Contributing</a> - Development and contribution guidelines</li>
          </ul>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">🐛 Bug Reports</h2>
          <p className="text-gray-300 mb-4"><strong>Found a bug? We want to fix it!</strong></p>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Before Reporting</h3>
          <ol className="text-gray-300 list-decimal list-inside space-y-2 my-4">
            <li><strong>Search existing issues:</strong> Your bug might already be reported at <a href="https://github.com/0xdps/pingpong-extension/issues" className="text-accent-cyan hover:text-accent-cyan/80">GitHub Issues</a></li>
            <li><strong>Update to latest version:</strong> Bug might be fixed</li>
            <li><strong>Reproduce consistently:</strong> Ensure the bug happens reliably</li>
          </ol>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">How to Report</h3>
          <p className="text-gray-300 mb-4"><a href="https://github.com/0xdps/pingpong-extension/issues/new" className="text-accent-cyan hover:text-accent-cyan/80">Create a new issue</a> with:</p>
          <ul className="text-gray-300 list-disc list-inside space-y-2 my-4">
            <li><strong>Product:</strong> Browser Extension / CLI</li>
            <li><strong>Version:</strong> Extension version or CLI <code className="bg-dark-surface px-2 py-1 rounded">pingpong --version</code></li>
            <li><strong>Operating System:</strong> macOS 14.0, Windows 11, Ubuntu 22.04</li>
            <li><strong>Browser (if extension):</strong> Chrome 120, Firefox 121</li>
            <li><strong>Node.js version (if CLI):</strong> <code className="border border-dark-border px-2 py-1 rounded">node --version</code></li>
            <li><strong>Steps to reproduce:</strong> Clear, step-by-step instructions</li>
            <li><strong>Expected vs. actual behavior</strong></li>
            <li><strong>Error messages and screenshots</strong></li>
          </ul>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">💡 Feature Requests</h2>
          <p className="text-gray-300 mb-4"><strong>Have an idea? We&apos;d love to hear it!</strong></p>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Before Requesting</h3>
          <ol className="text-gray-300 list-decimal list-inside space-y-2 my-4">
            <li>Search existing issues - feature might be planned</li>
            <li>Check CHANGELOG - feature might already exist</li>
            <li>Consider scope - does it fit the product vision?</li>
          </ol>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">How to Request</h3>
          <p className="text-gray-300 mb-4"><a href="https://github.com/0xdps/pingpong-extension/issues/new" className="text-accent-cyan hover:text-accent-cyan/80">Create a feature request</a> with:</p>
          <ul className="text-gray-300 list-disc list-inside space-y-2 my-4">
            <li><strong>Problem:</strong> What problem are you trying to solve?</li>
            <li><strong>Solution:</strong> How would this feature help?</li>
            <li><strong>Alternatives:</strong> Have you considered other approaches?</li>
            <li><strong>Use case:</strong> Real-world example of usage</li>
            <li><strong>Impact:</strong> Who would benefit from this?</li>
          </ul>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">❓ Questions</h2>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Quick Questions</h3>
          <p className="text-gray-300 mb-4">For quick questions, use:</p>
          <ul className="text-gray-300 list-disc list-inside space-y-2 my-4">
            <li><a href="https://github.com/0xdps/pingpong-extension/discussions" className="text-accent-cyan hover:text-accent-cyan/80">GitHub Discussions</a> - Q&A, ideas, show & tell</li>
            <li><a href="https://stackoverflow.com/questions/tagged/pingpong" className="text-accent-cyan hover:text-accent-cyan/80">Stack Overflow</a> - Tag: <code className="bg-dark-surface px-2 py-1 rounded">pingpong</code></li>
          </ul>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Common Questions</h3>

          <div className="bg-dark-surface/50 border border-dark-border rounded-lg p-4 my-6">
            <p className="text-gray-300 mb-2"><strong className="text-white">Q: Extension not appearing after installation?</strong></p>
            <p className="text-gray-300">A: Check if you loaded the unpacked extension. Click the extensions icon (puzzle piece) to pin it.</p>
          </div>

          <div className="bg-dark-surface/50 border border-dark-border rounded-lg p-4 my-6">
            <p className="text-gray-300 mb-2"><strong className="text-white">Q: command not found: pingpong</strong></p>
            <p className="text-gray-300">A: Install globally with <code className="border border-dark-border px-2 py-1 rounded">npm install -g @pingpong/cli</code></p>
          </div>

          <div className="bg-dark-surface/50 border border-dark-border rounded-lg p-4 my-6">
            <p className="text-gray-300 mb-2"><strong className="text-white">Q: Where is my data stored?</strong></p>
            <p className="text-gray-300">A: All data is stored in <code className="border border-dark-border px-2 py-1 rounded">~/.config/pingpong/</code> directory as JSON files.</p>
          </div>

          <div className="bg-dark-surface/50 border border-dark-border rounded-lg p-4 my-6">
            <p className="text-gray-300 mb-2"><strong className="text-white">Q: How to reset everything?</strong></p>
            <p className="text-gray-300">A: Delete the config directory: <code className="border border-dark-border px-2 py-1 rounded">rm -rf ~/.config/pingpong</code></p>
          </div>

          <div className="bg-dark-surface/50 border border-dark-border rounded-lg p-4 my-6">
            <p className="text-gray-300 mb-2"><strong className="text-white">Q: Can I use in CI/CD?</strong></p>
            <p className="text-gray-300">A: Yes! Use <code className="border border-dark-border px-2 py-1 rounded">--assert</code> flags and check exit codes for automation.</p>
          </div>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">🚨 Critical Issues</h2>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Security Vulnerabilities</h3>
          <p className="text-gray-300 mb-4"><strong>DO NOT</strong> open public issues for security vulnerabilities.</p>
          <p className="text-gray-300 mb-4">Report privately to:</p>
          <ul className="text-gray-300 list-disc list-inside space-y-2 my-4">
            <li>📧 Email: <strong>dps.manit@gmail.com</strong></li>
            <li>GitHub: <a href="https://github.com/0xdps/pingpong-extension/security/advisories/new" className="text-accent-cyan hover:text-accent-cyan/80">Private security advisory</a></li>
          </ul>
          <p className="text-gray-300">We&apos;ll respond within 48 hours.</p>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">📧 Contact</h2>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Support Channels (in order of preference)</h3>
          <ol className="text-gray-300 list-decimal list-inside space-y-3 my-4">
            <li><strong>🐛 <a href="https://github.com/0xdps/pingpong-extension/issues" className="text-accent-cyan hover:text-accent-cyan/80">GitHub Issues</a></strong> - Bugs, feature requests</li>
            <li><strong>💬 <a href="https://github.com/0xdps/pingpong-extension/discussions" className="text-accent-cyan hover:text-accent-cyan/80">GitHub Discussions</a></strong> - Q&A, ideas, feedback</li>
            <li><strong>📧 Email: dps.manit@gmail.com</strong> - General inquiries, partnership</li>
            <li><strong>🔒 Email: dps.manit@gmail.com</strong> - Security vulnerabilities only</li>
          </ol>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Response Times</h3>
          <p className="text-gray-300 mb-4">We&apos;re an open-source project maintained by volunteers:</p>
          <ul className="text-gray-300 list-disc list-inside space-y-2 my-4">
            <li><strong>Critical bugs:</strong> 24-48 hours</li>
            <li><strong>Regular bugs:</strong> 2-5 days</li>
            <li><strong>Feature requests:</strong> 1-2 weeks</li>
            <li><strong>Questions:</strong> 1-3 days</li>
          </ul>

          <p className="text-gray-300 text-center mt-12 pt-8 border-t border-dark-border">
            <strong>Thank you for using PingPong!</strong><br />
            Need help? Don&apos;t hesitate to reach out. We&apos;re here to help! 🏓
          </p>
        </article>
      </div>
    </main>
  )
}

