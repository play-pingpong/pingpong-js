import React, { useState } from 'react';
import { HelpCircle, Keyboard, BookOpen, Zap, Shield, X } from 'lucide-react';

const HelpPanel: React.FC = () => {
  const [activeSection, setActiveSection] = useState<'getting-started' | 'shortcuts' | 'features' | 'security'>('getting-started');

  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  const modKey = isMac ? '⌘' : 'Ctrl';

  return (
    <div className="h-full overflow-auto transition-colors" style={{ backgroundColor: 'var(--bg-primary)' }}>
      <div className="max-w-4xl mx-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <HelpCircle className="w-6 h-6 text-primary-500" />
            <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
              Help & Documentation
            </h2>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 mb-6 border-b" style={{ borderColor: 'var(--border-color)' }}>
          <button
            onClick={() => setActiveSection('getting-started')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeSection === 'getting-started'
                ? 'text-primary-500 border-b-2 border-primary-500'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            <BookOpen className="w-4 h-4 inline mr-2" />
            Getting Started
          </button>
          <button
            onClick={() => setActiveSection('shortcuts')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeSection === 'shortcuts'
                ? 'text-primary-500 border-b-2 border-primary-500'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            <Keyboard className="w-4 h-4 inline mr-2" />
            Keyboard Shortcuts
          </button>
          <button
            onClick={() => setActiveSection('features')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeSection === 'features'
                ? 'text-primary-500 border-b-2 border-primary-500'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            <Zap className="w-4 h-4 inline mr-2" />
            Features
          </button>
          <button
            onClick={() => setActiveSection('security')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeSection === 'security'
                ? 'text-primary-500 border-b-2 border-primary-500'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            <Shield className="w-4 h-4 inline mr-2" />
            Security
          </button>
        </div>

        {/* Content Sections */}
        <div className="space-y-6">
          {activeSection === 'getting-started' && (
            <div className="space-y-6">
              <section>
                <h3 className="text-xl font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
                  Welcome to PingPong! 🏓
                </h3>
                <p className="mb-4" style={{ color: 'var(--text-secondary)' }}>
                  A modern, privacy-focused API testing tool built for developers. Here's how to get started:
                </p>
              </section>

              <section className="p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                <h4 className="font-semibold mb-2 text-primary-500">1. Make Your First Request</h4>
                <ul className="space-y-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  <li>• Enter a URL (e.g., https://api.github.com/users/octocat)</li>
                  <li>• Select HTTP method (GET, POST, PUT, etc.)</li>
                  <li>• Click "Send" or press {modKey}+Enter</li>
                  <li>• View the response in the right panel</li>
                </ul>
              </section>

              <section className="p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                <h4 className="font-semibold mb-2 text-primary-500">2. Using Environments & Variables</h4>
                <ul className="space-y-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  <li>• Click the Globe icon to manage environments</li>
                  <li>• Add variables like API_KEY, BASE_URL, etc.</li>
                  <li>• Use {`{{VARIABLE_NAME}}`} in URLs, headers, or body</li>
                  <li>• Switch between dev, staging, and prod environments</li>
                </ul>
              </section>

              <section className="p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                <h4 className="font-semibold mb-2 text-primary-500">3. Import from cURL</h4>
                <ul className="space-y-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  <li>• Click "cURL" tab in the request panel</li>
                  <li>• Paste your cURL command</li>
                  <li>• Click "Import" to auto-fill the request</li>
                  <li>• Great for copying from browser DevTools!</li>
                </ul>
              </section>

              <section className="p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                <h4 className="font-semibold mb-2 text-primary-500">4. Working with Headers & Auth</h4>
                <ul className="space-y-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  <li>• Add custom headers in the Request tab</li>
                  <li>• Use checkboxes to enable/disable headers</li>
                  <li>• Set up Basic Auth or Bearer tokens in Auth section</li>
                  <li>• Headers support environment variables</li>
                </ul>
              </section>

              <section className="p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                <h4 className="font-semibold mb-2 text-primary-500">5. Managing Request History</h4>
                <ul className="space-y-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  <li>• All requests are automatically saved</li>
                  <li>• Click any history item to load it</li>
                  <li>• Enable encryption in Settings for sensitive data</li>
                  <li>• Export/import your history for backup</li>
                </ul>
              </section>
            </div>
          )}

          {activeSection === 'shortcuts' && (
            <div className="space-y-4">
              <section>
                <h3 className="text-xl font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
                  Keyboard Shortcuts
                </h3>
                <p className="mb-4" style={{ color: 'var(--text-secondary)' }}>
                  Speed up your workflow with these keyboard shortcuts:
                </p>
              </section>

              <div className="space-y-3">
                <div className="p-3 rounded flex justify-between items-center" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <span style={{ color: 'var(--text-primary)' }}>Send Request</span>
                  <kbd className="px-3 py-1 rounded text-sm font-mono" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}>
                    {modKey} + Enter
                  </kbd>
                </div>

                <div className="p-3 rounded flex justify-between items-center" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <span style={{ color: 'var(--text-primary)' }}>Focus URL Input</span>
                  <kbd className="px-3 py-1 rounded text-sm font-mono" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}>
                    {modKey} + K
                  </kbd>
                </div>

                <div className="p-3 rounded flex justify-between items-center" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <span style={{ color: 'var(--text-primary)' }}>Toggle Help</span>
                  <kbd className="px-3 py-1 rounded text-sm font-mono" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}>
                    {modKey} + Shift + H
                  </kbd>
                </div>

                <div className="p-3 rounded flex justify-between items-center" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <span style={{ color: 'var(--text-primary)' }}>Toggle Settings</span>
                  <kbd className="px-3 py-1 rounded text-sm font-mono" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}>
                    {modKey} + Shift + S
                  </kbd>
                </div>

                <div className="p-3 rounded flex justify-between items-center" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <span style={{ color: 'var(--text-primary)' }}>Toggle Environments</span>
                  <kbd className="px-3 py-1 rounded text-sm font-mono" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}>
                    {modKey} + Shift + E
                  </kbd>
                </div>

                <div className="p-3 rounded flex justify-between items-center" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <span style={{ color: 'var(--text-primary)' }}>Close Panels</span>
                  <kbd className="px-3 py-1 rounded text-sm font-mono" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}>
                    Esc
                  </kbd>
                </div>

                <div className="p-3 rounded flex justify-between items-center" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <span style={{ color: 'var(--text-primary)' }}>Add New Item (in forms)</span>
                  <kbd className="px-3 py-1 rounded text-sm font-mono" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}>
                    Enter
                  </kbd>
                </div>
              </div>

              <div className="mt-6 p-4 rounded-lg border" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  💡 <strong>Tip:</strong> You can press Enter when filling out headers, params, or form fields to quickly add them and move to the next one.
                </p>
              </div>
            </div>
          )}

          {activeSection === 'features' && (
            <div className="space-y-6">
              <section>
                <h3 className="text-xl font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
                  Key Features
                </h3>
              </section>

              <section className="space-y-4">
                <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <h4 className="font-semibold mb-2 text-primary-500">🌐 Environment Variables</h4>
                  <p className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>
                    Create multiple environments (dev, staging, prod) with different variable values. Switch between them instantly.
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Example: Use {`{{BASE_URL}}`} in your requests and change it by switching environments.
                  </p>
                </div>

                <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <h4 className="font-semibold mb-2 text-primary-500">📝 Request History</h4>
                  <p className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>
                    All requests are automatically saved with timestamps. Replay any previous request with one click.
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Pro tip: Enable passphrase encryption for sensitive API testing.
                  </p>
                </div>

                <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <h4 className="font-semibold mb-2 text-primary-500">🔄 cURL Import</h4>
                  <p className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>
                    Copy cURL commands from browser DevTools, documentation, or anywhere and paste them into PingPong.
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Automatically parses method, URL, headers, and body.
                  </p>
                </div>

                <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <h4 className="font-semibold mb-2 text-primary-500">🎨 Multiple Body Types</h4>
                  <p className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>
                    Support for form-data, x-www-form-urlencoded, raw (JSON/XML/HTML), and binary file uploads.
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Syntax highlighting for JSON, XML, and HTML in the code editor.
                  </p>
                </div>

                <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <h4 className="font-semibold mb-2 text-primary-500">🔍 JSONPath Filtering</h4>
                  <p className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>
                    Filter large JSON responses using JSONPath queries to focus on the data you need.
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Example: $.users[*].email extracts all user emails.
                  </p>
                </div>

                <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <h4 className="font-semibold mb-2 text-primary-500">⚙️ Per-Request Settings</h4>
                  <p className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>
                    Customize timeout, user-agent, HTTP version, and redirect behavior for each request.
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Set global defaults in Settings, override per request in the Settings tab.
                  </p>
                </div>

                <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <h4 className="font-semibold mb-2 text-primary-500">🍪 Cookie Management</h4>
                  <p className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>
                    Automatic cookie handling with persistent storage. Cookies are saved and sent automatically.
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Perfect for testing authenticated APIs that use session cookies.
                  </p>
                </div>

                <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <h4 className="font-semibold mb-2 text-primary-500">📱 Multi-Tab Support</h4>
                  <p className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>
                    Work on multiple requests simultaneously with tab support. Each tab maintains its own state.
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Great for comparing different endpoints or testing related APIs.
                  </p>
                </div>
              </section>
            </div>
          )}

          {activeSection === 'security' && (
            <div className="space-y-6">
              <section>
                <h3 className="text-xl font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
                  Security & Privacy
                </h3>
                <p className="mb-4" style={{ color: 'var(--text-secondary)' }}>
                  PingPong is built with security and privacy as top priorities.
                </p>
              </section>

              <section className="space-y-4">
                <div className="p-4 rounded-lg border border-green-500/30" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-1 text-green-500">Local-Only Storage</h4>
                      <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                        All your data stays in your browser's local storage. Nothing is sent to external servers or cloud services.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-lg border border-green-500/30" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-1 text-green-500">AES-256-GCM Encryption</h4>
                      <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                        Enable passphrase protection to encrypt your request history with military-grade encryption. Your data is as secure as your browser itself.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-lg border border-green-500/30" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-1 text-green-500">Export Protection</h4>
                      <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                        When exporting data, all sensitive information (API keys, tokens, passwords) is automatically masked to prevent accidental exposure.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-lg border border-green-500/30" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-1 text-green-500">Open Source</h4>
                      <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                        PingPong is fully open source. You can inspect the code, verify security claims, and contribute improvements.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-lg border border-blue-500/30" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      <Shield className="w-5 h-5 text-blue-500" />
                    </div>
                    <div>
                      <h4 className="font-semibold mb-2 text-blue-500">Best Practices</h4>
                      <ul className="space-y-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                        <li>• Enable passphrase encryption if testing with production API keys</li>
                        <li>• Use environment variables for sensitive data instead of hardcoding</li>
                        <li>• Regularly export and backup your data</li>
                        <li>• Clear history when sharing your computer</li>
                        <li>• Mark sensitive environment variables as "secret" to mask their values</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HelpPanel;
