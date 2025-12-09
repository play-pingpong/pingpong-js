import React, { useState } from 'react';
import { HelpCircle, Keyboard, BookOpen, Zap, Shield, X } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from './ui/tabs';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';

const HelpPanel: React.FC = () => {
  const [activeSection, setActiveSection] = useState<'getting-started' | 'shortcuts' | 'features' | 'security'>('getting-started');

  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  const modKey = isMac ? '⌘' : 'Ctrl';

  return (
    <div className="h-full overflow-auto bg-background">
      <div className="max-w-4xl mx-auto p-6">
        {/* Navigation Tabs */}
        <Tabs value={activeSection} onValueChange={(value) => setActiveSection(value as any)} className="mb-6">
          <TabsList className="w-full grid grid-cols-4">
            <TabsTrigger value="getting-started">
              <BookOpen className="w-4 h-4 mr-2" />
              Getting Started
            </TabsTrigger>
            <TabsTrigger value="shortcuts">
              <Keyboard className="w-4 h-4 mr-2" />
              Shortcuts
            </TabsTrigger>
            <TabsTrigger value="features">
              <Zap className="w-4 h-4 mr-2" />
              Features
            </TabsTrigger>
            <TabsTrigger value="security">
              <Shield className="w-4 h-4 mr-2" />
              Security
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Content Sections */}
        <div className="space-y-6">
          {activeSection === 'getting-started' && (
            <div className="space-y-6">
              <section>
                <h3 className="text-xl font-semibold mb-3 text-foreground">
                  Welcome to PingPong! 🏓
                </h3>
                <p className="mb-4 text-muted-foreground">
                  A modern, privacy-focused API testing tool built for developers. Here's how to get started:
                </p>
              </section>

              <Card className="p-4">
                <h4 className="font-semibold mb-2 text-primary">1. Make Your First Request</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>• Enter a URL (e.g., https://api.mockly.codes/users)</li>
                  <li>• Select HTTP method (GET, POST, PUT, etc.)</li>
                  <li>• Click "Send" or press {modKey}+Enter</li>
                  <li>• View the response in the right panel</li>
                </ul>
              </Card>

              <Card className="p-4">
                <h4 className="font-semibold mb-2 text-primary">2. Using Environments & Variables</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>• Click the Globe icon to manage environments</li>
                  <li>• Add variables like API_KEY, BASE_URL, etc.</li>
                  <li>• Use {`{{VARIABLE_NAME}}`} in URLs, headers, or body</li>
                  <li>• Switch between dev, staging, and prod environments</li>
                </ul>
              </Card>

              <Card className="p-4">
                <h4 className="font-semibold mb-2 text-primary">3. Import from cURL</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>• Click "cURL" tab in the request panel</li>
                  <li>• Paste your cURL command</li>
                  <li>• Click "Import" to auto-fill the request</li>
                  <li>• Great for copying from browser DevTools!</li>
                </ul>
              </Card>

              <Card className="p-4">
                <h4 className="font-semibold mb-2 text-primary">4. Working with Headers & Auth</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>• Add custom headers in the Request tab</li>
                  <li>• Use checkboxes to enable/disable headers</li>
                  <li>• Set up Basic Auth or Bearer tokens in Auth section</li>
                  <li>• Headers support environment variables</li>
                </ul>
              </Card>

              <Card className="p-4">
                <h4 className="font-semibold mb-2 text-primary">5. Managing Request History</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>• All requests are automatically saved</li>
                  <li>• Click any history item to load it</li>
                  <li>• Enable encryption in Settings for sensitive data</li>
                  <li>• Export/import your history for backup</li>
                </ul>
              </Card>
            </div>
          )}

          {activeSection === 'shortcuts' && (
            <div className="space-y-4">
              <section>
                <h3 className="text-xl font-semibold mb-3 text-foreground">
                  Keyboard Shortcuts
                </h3>
                <p className="mb-4 text-muted-foreground">
                  Speed up your workflow with these keyboard shortcuts:
                </p>
              </section>

              <div className="space-y-3">
                <Card className="p-3 flex justify-between items-center">
                  <span className="text-foreground">Send Request</span>
                  <kbd className="px-3 py-1 rounded text-sm font-mono bg-muted text-foreground">
                    {modKey} + Enter
                  </kbd>
                </Card>

                <Card className="p-3 flex justify-between items-center">
                  <span className="text-foreground">Focus URL Input</span>
                  <kbd className="px-3 py-1 rounded text-sm font-mono bg-muted text-foreground">
                    {modKey} + K
                  </kbd>
                </Card>

                <Card className="p-3 flex justify-between items-center">
                  <span className="text-foreground">Toggle Help</span>
                  <kbd className="px-3 py-1 rounded text-sm font-mono bg-muted text-foreground">
                    {modKey} + Shift + H
                  </kbd>
                </Card>

                <Card className="p-3 flex justify-between items-center">
                  <span className="text-foreground">Toggle Settings</span>
                  <kbd className="px-3 py-1 rounded text-sm font-mono bg-muted text-foreground">
                    {modKey} + Shift + S
                  </kbd>
                </Card>

                <Card className="p-3 flex justify-between items-center">
                  <span className="text-foreground">Toggle Environments</span>
                  <kbd className="px-3 py-1 rounded text-sm font-mono bg-muted text-foreground">
                    {modKey} + Shift + E
                  </kbd>
                </Card>

                <Card className="p-3 flex justify-between items-center">
                  <span className="text-foreground">Close Panels</span>
                  <kbd className="px-3 py-1 rounded text-sm font-mono bg-muted text-foreground">
                    Esc
                  </kbd>
                </Card>

                <Card className="p-3 flex justify-between items-center">
                  <span className="text-foreground">Add New Item (in forms)</span>
                  <kbd className="px-3 py-1 rounded text-sm font-mono bg-muted text-foreground">
                    Enter
                  </kbd>
                </Card>
              </div>

              <Card className="mt-6 p-4 border">
                <p className="text-sm text-muted-foreground">
                  💡 <strong>Tip:</strong> You can press Enter when filling out headers, params, or form fields to quickly add them and move to the next one.
                </p>
              </Card>
            </div>
          )}

          {activeSection === 'features' && (
            <div className="space-y-6">
              <section>
                <h3 className="text-xl font-semibold mb-3 text-foreground">
                  Key Features
                </h3>
              </section>

              <section className="space-y-4">
                <Card className="p-4">
                  <h4 className="font-semibold mb-2 text-primary">🌐 Environment Variables</h4>
                  <p className="text-sm mb-2 text-muted-foreground">
                    Create multiple environments (dev, staging, prod) with different variable values. Switch between them instantly.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Example: Use {`{{BASE_URL}}`} in your requests and change it by switching environments.
                  </p>
                </Card>

                <Card className="p-4">
                  <h4 className="font-semibold mb-2 text-primary">📝 Request History</h4>
                  <p className="text-sm mb-2 text-muted-foreground">
                    All requests are automatically saved with timestamps. Replay any previous request with one click.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Pro tip: Enable passphrase encryption for sensitive API testing.
                  </p>
                </Card>

                <Card className="p-4">
                  <h4 className="font-semibold mb-2 text-primary">🔄 cURL Import</h4>
                  <p className="text-sm mb-2 text-muted-foreground">
                    Copy cURL commands from browser DevTools, documentation, or anywhere and paste them into PingPong.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Automatically parses method, URL, headers, and body.
                  </p>
                </Card>

                <Card className="p-4">
                  <h4 className="font-semibold mb-2 text-primary">🎨 Multiple Body Types</h4>
                  <p className="text-sm mb-2 text-muted-foreground">
                    Support for form-data, x-www-form-urlencoded, raw (JSON/XML/HTML), and binary file uploads.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Syntax highlighting for JSON, XML, and HTML in the code editor.
                  </p>
                </Card>

                <Card className="p-4">
                  <h4 className="font-semibold mb-2 text-primary">🔍 JSONPath Filtering</h4>
                  <p className="text-sm mb-2 text-muted-foreground">
                    Filter large JSON responses using JSONPath queries to focus on the data you need.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Example: $.users[*].email extracts all user emails.
                  </p>
                </Card>

                <Card className="p-4">
                  <h4 className="font-semibold mb-2 text-primary">⚙️ Per-Request Settings</h4>
                  <p className="text-sm mb-2 text-muted-foreground">
                    Customize timeout, user-agent, HTTP version, and redirect behavior for each request.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Set global defaults in Settings, override per request in the Settings tab.
                  </p>
                </Card>

                <Card className="p-4">
                  <h4 className="font-semibold mb-2 text-primary">🍪 Cookie Management</h4>
                  <p className="text-sm mb-2 text-muted-foreground">
                    Automatic cookie handling with persistent storage. Cookies are saved and sent automatically.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Perfect for testing authenticated APIs that use session cookies.
                  </p>
                </Card>

                <Card className="p-4">
                  <h4 className="font-semibold mb-2 text-primary">📱 Multi-Tab Support</h4>
                  <p className="text-sm mb-2 text-muted-foreground">
                    Work on multiple requests simultaneously with tab support. Each tab maintains its own state.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Great for comparing different endpoints or testing related APIs.
                  </p>
                </Card>
              </section>
            </div>
          )}

          {activeSection === 'security' && (
            <div className="space-y-6">
              <section>
                <h3 className="text-xl font-semibold mb-3 text-foreground">
                  Security & Privacy
                </h3>
                <p className="mb-4 text-muted-foreground">
                  PingPong is built with security and privacy as top priorities.
                </p>
              </section>

              <section className="space-y-4">
                <Card className="p-4 border-green-500/30">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-1 text-green-500 dark:text-green-400">Local-Only Storage</h4>
                      <p className="text-sm text-muted-foreground">
                        All your data stays in your browser's local storage. Nothing is sent to external servers or cloud services.
                      </p>
                    </div>
                  </div>
                </Card>

                <Card className="p-4 border-green-500/30 dark:border-green-400/30">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      <svg className="w-5 h-5 text-green-500 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-1 text-green-500 dark:text-green-400">AES-256-GCM Encryption</h4>
                      <p className="text-sm text-muted-foreground">
                        Enable passphrase protection to encrypt your request history with military-grade encryption. Your data is as secure as your browser itself.
                      </p>
                    </div>
                  </div>
                </Card>

                <Card className="p-4 border-green-500/30 dark:border-green-400/30">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      <svg className="w-5 h-5 text-green-500 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-1 text-green-500 dark:text-green-400">Export Protection</h4>
                      <p className="text-sm text-muted-foreground">
                        When exporting data, all sensitive information (API keys, tokens, passwords) is automatically masked to prevent accidental exposure.
                      </p>
                    </div>
                  </div>
                </Card>

                <Card className="p-4 border-green-500/30 dark:border-green-400/30">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      <svg className="w-5 h-5 text-green-500 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-1 text-green-500 dark:text-green-400">Open Source</h4>
                      <p className="text-sm text-muted-foreground">
                        PingPong is fully open source. You can inspect the code, verify security claims, and contribute improvements.
                      </p>
                    </div>
                  </div>
                </Card>

                <Card className="p-4 border-blue-500/30">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      <Shield className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-semibold mb-2 text-primary">Best Practices</h4>
                      <ul className="space-y-1 text-sm text-muted-foreground">
                        <li>• Enable passphrase encryption if testing with production API keys</li>
                        <li>• Use environment variables for sensitive data instead of hardcoding</li>
                        <li>• Regularly export and backup your data</li>
                        <li>• Clear history when sharing your computer</li>
                        <li>• Mark sensitive environment variables as "secret" to mask their values</li>
                      </ul>
                    </div>
                  </div>
                </Card>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HelpPanel;
