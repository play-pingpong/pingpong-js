'use client'

export default function Contributing() {
  return (
    <main className="min-h-screen bg-dark-bg">
      <div className="max-w-4xl mx-auto px-6 py-12">
        <article className="prose prose-invert max-w-none">
          <h1 className="text-4xl font-bold text-white mb-2">Contributing to PingPong</h1>
          <p className="text-gray-300 mb-8">Thank you for your interest in contributing!</p>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">🌟 Ways to Contribute</h2>
          <ul className="text-gray-300 list-disc list-inside space-y-2 my-4">
            <li>🐛 <strong>Report bugs</strong> - Open an issue with detailed reproduction steps</li>
            <li>💡 <strong>Suggest features</strong> - Propose new functionality or improvements</li>
            <li>📖 <strong>Improve documentation</strong> - Fix typos, add examples, clarify instructions</li>
            <li>🔧 <strong>Submit code</strong> - Fix bugs, implement features, add tests</li>
            <li>🎨 <strong>Improve UI/UX</strong> - Enhance the browser extension or CLI output</li>
            <li>🧪 <strong>Write tests</strong> - Increase test coverage</li>
            <li>📚 <strong>Website & Docs</strong> - Improve website or API documentation</li>
          </ul>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">🚀 Getting Started</h2>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Prerequisites</h3>
          <ul className="text-gray-300 list-disc list-inside space-y-2 my-4">
            <li>Node.js 18+ and npm</li>
            <li>Git</li>
            <li>For browser extension: Chrome or Firefox</li>
            <li>For CLI: Basic terminal knowledge</li>
          </ul>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Setup</h3>
          <div className="bg-dark-surface rounded-lg p-4 my-4 overflow-x-auto">
            <pre className="text-sm text-gray-300"><code>{`# Fork and clone the repository
git clone https://github.com/YOUR_USERNAME/pingpong-extension.git
cd pingpong-extension

# Install dependencies
npm install

# Build all packages
npm run build:all

# For browser extension development
npm run dev:chrome    # Chrome with file watching
npm run dev:firefox   # Firefox with file watching

# For CLI development
cd packages/cli
npm run build
npm link              # Test CLI globally`}</code></pre>
          </div>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">📁 Project Structure</h2>
          <div className="bg-dark-surface rounded-lg p-4 my-4 overflow-x-auto">
            <pre className="text-sm text-gray-300"><code>{`pingpong-extension/
├── extension/              # Browser extension source
│   ├── background/         # Background scripts
│   ├── components/         # React components
│   ├── pages/              # Main pages
│   └── utils/              # Utilities
├── packages/
│   ├── fetch/              # Fetch library (@pingpong/fetch)
│   ├── cli/                # CLI tool (@pingpong/cli)
│   └── core/               # Core library (internal)
├── website/                # Website (Next.js)
├── builds/                 # Built extensions
├── assets/                 # Static assets
└── manifests/              # Browser manifests`}</code></pre>
          </div>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">🔀 Git Workflow</h2>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Branching Strategy</h3>
          <p className="text-gray-300 mb-4">We use <code className="bg-dark-surface px-2 py-1 rounded">trunk</code> as our main branch.</p>
          <ol className="text-gray-300 list-decimal list-inside space-y-3 my-4">
            <li><strong>Fork</strong> the repository</li>
            <li><strong>Create a branch</strong> from <code className="bg-dark-surface px-2 py-1 rounded">trunk</code></li>
            <li><strong>Make your changes</strong> with clear, atomic commits</li>
            <li><strong>Push</strong> to your fork</li>
            <li><strong>Open a Pull Request</strong> against <code className="bg-dark-surface px-2 py-1 rounded">trunk</code></li>
          </ol>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Commit Message Convention</h3>
          <p className="text-gray-300 mb-4">We follow <a href="https://www.conventionalcommits.org/" className="text-accent-cyan hover:text-accent-cyan/80">Conventional Commits</a>:</p>
          <div className="bg-dark-surface rounded-lg p-4 my-4">
            <pre className="text-sm text-gray-300"><code>{`<type>(<scope>): <description>

[optional body]

[optional footer]

Examples:
feat(cli): add load testing with concurrent requests
fix(extension): resolve cURL import parsing issue
docs(readme): add collection chaining examples
refactor(core): improve JSONPath extraction performance`}</code></pre>
          </div>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">📝 Pull Request Guidelines</h2>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Before Submitting</h3>
          <ul className="text-gray-300 list-disc list-inside space-y-2 my-4">
            <li>✅ Code builds without errors</li>
            <li>✅ TypeScript type checking passes</li>
            <li>✅ Manual testing completed</li>
            <li>✅ Documentation updated (if applicable)</li>
            <li>✅ Commit messages follow convention</li>
            <li>✅ Branch is up-to-date with <code className="bg-dark-surface px-2 py-1 rounded">trunk</code></li>
          </ul>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">PR Template</h3>
          <p className="text-gray-300 mb-4">When opening a PR, include:</p>
          <div className="bg-dark-surface rounded-lg p-4 my-4">
            <pre className="text-sm text-gray-300"><code>{`## Description
Brief description of what this PR does.

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Product(s) Affected
- [ ] Browser Extension
- [ ] CLI Tool
- [ ] Fetch Library
- [ ] Website/Docs
- [ ] Core Library (internal)

## Testing
Describe how you tested this change.

## Checklist
- [ ] Code builds successfully
- [ ] Type checking passes
- [ ] Manually tested
- [ ] Documentation updated
- [ ] Follows commit message convention`}</code></pre>
          </div>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">🎨 Code Style</h2>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">TypeScript</h3>
          <ul className="text-gray-300 list-disc list-inside space-y-2 my-4">
            <li>Use TypeScript strict mode</li>
            <li>Prefer <code className="bg-dark-surface px-2 py-1 rounded">interface</code> over <code className="bg-dark-surface px-2 py-1 rounded">type</code></li>
            <li>Use explicit return types for functions</li>
            <li>Avoid <code className="bg-dark-surface px-2 py-1 rounded">any</code> - use <code className="bg-dark-surface px-2 py-1 rounded">unknown</code></li>
          </ul>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Naming Conventions</h3>
          <ul className="text-gray-300 list-disc list-inside space-y-2 my-4">
            <li><strong>Files:</strong> camelCase (<code className="bg-dark-surface px-2 py-1 rounded">httpClient.ts</code>, <code className="bg-dark-surface px-2 py-1 rounded">loadTester.ts</code>)</li>
            <li><strong>Components:</strong> PascalCase (<code className="bg-dark-surface px-2 py-1 rounded">RequestPanel.tsx</code>)</li>
            <li><strong>Functions:</strong> camelCase (<code className="bg-dark-surface px-2 py-1 rounded">sendRequest()</code>)</li>
            <li><strong>Classes:</strong> PascalCase (<code className="bg-dark-surface px-2 py-1 rounded">HttpClient</code>)</li>
            <li><strong>Constants:</strong> UPPER_SNAKE_CASE (<code className="bg-dark-surface px-2 py-1 rounded">MAX_RETRIES</code>)</li>
            <li><strong>Interfaces/Types:</strong> PascalCase (<code className="bg-dark-surface px-2 py-1 rounded">RequestOptions</code>)</li>
          </ul>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Formatting</h3>
          <ul className="text-gray-300 list-disc list-inside space-y-2 my-4">
            <li>2 spaces indentation</li>
            <li>Single quotes for strings</li>
            <li>Semicolons required</li>
            <li>Max line length: 100 characters (flexible)</li>
          </ul>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">🐛 Bug Reports</h2>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Before Submitting</h3>
          <ol className="text-gray-300 list-decimal list-inside space-y-2 my-4">
            <li><strong>Search existing issues</strong> - Your bug may already be reported</li>
            <li><strong>Update to latest version</strong> - Bug might be fixed</li>
            <li><strong>Reproduce the bug</strong> - Ensure it&apos;s consistent</li>
          </ol>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">🔒 Security</h2>
          <p className="text-gray-300 mb-4">Found a security vulnerability? <strong>DO NOT</strong> open a public issue.</p>
          <p className="text-gray-300 mb-4">Please email: <strong>dps.manit@gmail.com</strong> (or create a private security advisory)</p>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">📜 Code of Conduct</h2>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Our Standards</h3>
          <ul className="text-gray-300 list-disc list-inside space-y-2 my-4">
            <li><strong>Be respectful</strong> - Treat everyone with respect</li>
            <li><strong>Be constructive</strong> - Provide helpful feedback</li>
            <li><strong>Be collaborative</strong> - Work together toward goals</li>
            <li><strong>Be patient</strong> - Remember everyone is learning</li>
          </ul>

          <h3 className="text-xl font-semibold text-white mt-8 mb-3">Unacceptable Behavior</h3>
          <ul className="text-gray-300 list-disc list-inside space-y-2 my-4">
            <li>Harassment, discrimination, or offensive comments</li>
            <li>Trolling, insulting, or derogatory comments</li>
            <li>Personal or political attacks</li>
            <li>Publishing others&apos; private information</li>
          </ul>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">🎁 Recognition</h2>
          <p className="text-gray-300 mb-4">Contributors will be:</p>
          <ul className="text-gray-300 list-disc list-inside space-y-2 my-4">
            <li>Listed in release notes</li>
            <li>Credited in README (for significant contributions)</li>
            <li>Given GitHub contributor badge</li>
          </ul>

          <h2 className="text-2xl font-bold text-white mt-12 mb-4">📞 Questions?</h2>
          <ul className="text-gray-300 list-disc list-inside space-y-2 my-4">
            <li>💬 <a href="https://github.com/0xdps/pingpong-extension/discussions" className="text-accent-cyan hover:text-accent-cyan/80">GitHub Discussions</a></li>
            <li>🐛 <a href="https://github.com/0xdps/pingpong-extension/issues" className="text-accent-cyan hover:text-accent-cyan/80">GitHub Issues</a></li>
            <li>📧 Email: dps.manit@gmail.com</li>
          </ul>

          <p className="text-gray-300 text-center mt-12 pt-8 border-t border-dark-border">
            <strong>Thank you for contributing to PingPong! 🏓</strong><br />
            Every contribution, big or small, makes this project better for everyone.
          </p>
        </article>
      </div>
    </main>
  )
}

