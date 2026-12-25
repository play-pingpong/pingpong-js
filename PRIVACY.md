# Privacy Policy

**Last Updated: November 15, 2024**

## Overview

PingPong is committed to protecting your privacy. This privacy policy explains how we handle data in our three products: Browser Extension, CLI Tool, and Core Library.

**TL;DR:** We don't collect, store, or transmit any of your data to external servers. Everything stays local on your device.

---

## 🌐 Browser Extension

### Data Collection

**We collect NO data.** The browser extension:

- ✅ **Local-first**: All data stored locally in your browser
- ✅ **No tracking**: No analytics, telemetry, or usage tracking
- ✅ **No external requests**: Extension doesn't communicate with our servers
- ✅ **No user accounts**: No registration or authentication required

### Data Storage

The extension stores the following **locally** in your browser:

1. **Request History**
   - URL, method, headers, body of requests you send, and the responses to them
   - A copy of what was sent, with variables filled in. Values of secret variables and credentials are hidden in it
   - Encrypted if you set a passphrase
   - Stored in: `chrome.storage.local` or `browser.storage.local`
   - Retention: Until you clear history or uninstall extension
   - Access: Only you, only in your browser

2. **Settings/Preferences**
   - UI preferences (theme, layout)
   - Stored in: Browser's local storage
   - Access: Only you

3. **Open Tabs**
   - Requests in open tabs, and the results of collection runs without their responses, so they are there again the next time
   - Encrypted together with the history if you set a passphrase
   - Stored in: `chrome.storage.local` or `browser.storage.local`
   - Retention: Until you close the tab in PingPong, delete all data or uninstall extension
   - Access: Only you, only in your browser

4. **Sign-in Tokens**
   - Tokens from servers you sign in to with OAuth 2.0
   - Never part of an export or a backup. A passphrase for the history doesn't encrypt them
   - Stored in: `chrome.storage.local` or `browser.storage.local`
   - Retention: Until you sign out under Auth, delete all data or uninstall extension
   - Access: Only you, only in your browser

5. **Earlier Runs**
   - How the last 20 runs of each collection went: names of requests, statuses, times and failed checks, but nothing from the headers or bodies of responses
   - A passphrase for the history doesn't encrypt them
   - Stored in: `chrome.storage.local` or `browser.storage.local`
   - Retention: Until you delete the collection, delete all data or uninstall extension
   - Access: Only you, only in your browser

### Permissions

The extension requests these permissions:

- **`storage`**: To save request history locally
- **`sidePanel`** (Chrome): To show PingPong in the browser's side panel
- **`identity`**: To open the sign-in page of a server you choose, when a request uses OAuth 2.0. PingPong doesn't read your browser's accounts
- **`<all_urls>` (Chrome) / `<all_urls>` (Firefox)**: To send HTTP requests to any URL you specify
  - This is required for API testing functionality
  - Requests are only sent when you explicitly click "Send"
  - We never access or read data from websites you browse

### Data Sharing

**We share NOTHING.** Your data never leaves your device.

### Third-Party Access

**None.** No third-party services are integrated into the extension.

---

## ⚡ CLI Tool

### Data Collection

**We collect NO data.** The CLI tool:

- ✅ **Fully local**: All data stored on your computer
- ✅ **No telemetry**: No usage analytics or crash reports
- ✅ **No network calls**: CLI doesn't contact our servers (except for npm updates)
- ✅ **No user accounts**: No registration required

### Data Storage

The CLI stores the following **locally** on your computer:

All data is stored in `~/.config/pingpong/`:

1. **Request History**
   - File: `~/.config/pingpong/history.json`
   - Contains: Requests you've sent (URL, method, headers, body, responses)
   - Retention: Until you run `pingpong history --clear`

2. **Collections**
   - File: `~/.config/pingpong/collections.json`
   - Contains: Named collections of requests you create
   - Retention: Until you delete collections

3. **Environments**
   - File: `~/.config/pingpong/environments.json`
   - Contains: Environment variables you define (API keys, tokens, URLs)
   - **⚠️ WARNING**: Store sensitive data securely. Consider using environment variables instead.

4. **Cookies**
   - File: `~/.config/pingpong/cookies.json`
   - Contains: Cookies from your API requests
   - Retention: Follows cookie expiration or until you run `pingpong cookies:clear`

5. **Configuration**
   - File: `~/.config/pingpong/config.json`
   - Contains: CLI settings (timeout, history size, theme)

### API Requests

When you use the CLI to send HTTP requests:

- Requests go **directly** from your computer to the target API
- We are **not** a proxy or intermediary
- We don't see, log, or store your API traffic
- All communication is between you and the API you're testing

### Data Sharing

**We share NOTHING.** Your data stays on your computer.

### Third-Party Services

- **npm**: CLI is distributed via npm (only for installation/updates)
- **Undici**: HTTP client library (runs locally, no data sent to Undici)

---

## 📦 Core Library

### Data Collection

**None.** The core library:

- Is a collection of utility functions
- Runs entirely in your application
- Makes no network requests
- Stores no data

### Data Processing

The library processes data **only** in your application's memory:

- `VariableResolver`: Substitutes variables in strings
- `CookieJar`: Manages cookies (stored by your application)
- `JSONPath`: Extracts values from JSON
- `AssertionEngine`: Validates responses
- `LoadTester`: Performs load testing

All processing happens locally. No data is sent anywhere.

---

## 🔒 Security

### Local Data Security

**Your responsibility:**
- Data stored locally is only as secure as your device
- Use disk encryption (FileVault, BitLocker, LUKS)
- Protect your device with a strong password
- Be cautious when storing API keys and tokens in environments

**Our measures:**
- We use standard browser/OS storage APIs
- We don't weaken security with custom encryption
- We recommend using OS-level credential managers for sensitive data

### Sensitive Data Recommendations

**DO:**
- ✅ Use environment variables for secrets: `export API_KEY=xxx`
- ✅ Use the `--no-save` flag for sensitive requests
- ✅ Clear history regularly: `pingpong history --clear`
- ✅ Use OS credential managers (macOS Keychain, Windows Credential Manager)

**DON'T:**
- ❌ Store plaintext passwords in collections
- ❌ Commit collections with secrets to git
- ❌ Share history/environment exports containing secrets

### Network Security

- Extension/CLI use **HTTPS** when you specify `https://` URLs
- We don't downgrade HTTPS to HTTP
- Certificate validation follows your system settings
- Proxy support available (use responsibly)

---

## 🌍 International Users

Since all data is stored locally:

- **No data transfers** across borders
- **No GDPR concerns** (we're not a data controller)
- **No data residency issues**
- Works everywhere, complies with local privacy laws

---

## 👶 Children's Privacy

We don't knowingly collect data from anyone, including children under 13. Since our products store all data locally, parental supervision is recommended for children's use.

---

## 📊 Analytics & Tracking

**We use ZERO analytics or tracking:**

- ❌ No Google Analytics
- ❌ No crash reporting (Sentry, Bugsnag, etc.)
- ❌ No usage telemetry
- ❌ No A/B testing
- ❌ No advertising tracking
- ❌ No fingerprinting

We genuinely have no idea how you use our products, and we like it that way.

---

## 🔄 Updates to This Policy

We may update this policy if:

- We add new products
- Laws change
- We add optional telemetry (with explicit opt-in)

**How we'll notify you:**
- Update "Last Updated" date at the top
- Announce in GitHub releases
- Note in CHANGELOG.md

**Your consent:**
- Continued use after updates means you accept the new policy
- No consent needed for local-only products

---

## 📞 Contact Us

Privacy questions or concerns?

- 📧 Email: **dps.manit@gmail.com**
- 🐛 GitHub Issues: [github.com/0xdps/pingpong-extension/issues](https://github.com/0xdps/pingpong-extension/issues)
- 💬 GitHub Discussions: [github.com/0xdps/pingpong-extension/discussions](https://github.com/0xdps/pingpong-extension/discussions)

---

## 📜 Legal Compliance

### GDPR (EU)

**We're not a data controller** because:
- We don't collect personal data
- All data stored locally by the user
- No processing on our servers

**Your GDPR rights:**
- ✅ **Right to erasure**: Delete local files or clear history
- ✅ **Right to access**: All your data is in `~/.config/pingpong/`
- ✅ **Right to portability**: Export with `--export` commands
- ✅ **Right to rectification**: Edit local JSON files directly

### CCPA (California)

**We don't sell your data** because:
- We don't collect your data
- All data stays local
- No third-party sharing

### Other Regulations

Since we're local-first, we inherently comply with most privacy regulations:
- PIPEDA (Canada)
- LGPD (Brazil)
- PDPA (Singapore)
- And others worldwide

---

## 🏆 Privacy Commitment

**Our Promise:**

1. **Transparency**: This policy clearly explains our approach
2. **Simplicity**: Local-first = privacy by design
3. **Control**: You own 100% of your data
4. **Trust**: We can't breach what we never collect

**Open Source:**

All our code is open source. You can verify:
- No hidden tracking code
- No data exfiltration
- No sketchy third-party libraries

Check the code: [github.com/0xdps/pingpong-extension](https://github.com/0xdps/pingpong-extension)

---

## ⚖️ Disclaimer

**This privacy policy applies to:**
- PingPong Browser Extension
- PingPong CLI Tool
- PingPong Core Library

**This privacy policy does NOT cover:**
- APIs you test (review their privacy policies)
- Your company's network/IT policies
- Third-party proxies you route requests through
- Cloud services where you deploy or use our tools

---

**Last Updated: November 15, 2024**

**Privacy-first. Local-first. User-first. Always.**

🏓 **PingPong - Your data stays yours.**
