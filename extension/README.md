# 🏓 PingPong Browser Extension

**Modern API Testing** - Test APIs directly in your browser with a beautiful, privacy-first interface.

![License](https://img.shields.io/badge/license-MIT-green)
![Platform](https://img.shields.io/badge/platform-Chrome%20%7C%20Firefox-orange)

A powerful, fast, and beautiful API testing tool available as a browser extension and Progressive Web App (PWA).

**🌐 [Visit the Official Website](https://pingpong.codes/)** - Documentation, guides, and more

---

## ✨ Features

### Request Building
- 🔧 **HTTP Methods**: GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS
- 🌐 **URL Management**: Automatic query parameter parsing
- 📋 **Headers**: Full management with enable/disable toggles
- 📦 **Body Types**: form-data, x-www-form-urlencoded, binary, raw
- 🎨 **Code Editor**: Syntax highlighting for JSON, XML, HTML (CodeMirror 6)
- 📁 **File Upload**: Binary content support
- 🔐 **Authentication**: Basic Auth and Bearer Token

### Request Management
- 📋 **cURL Import**: Paste cURL commands to auto-fill requests
- 📜 **History**: Automatic sync across tabs
- 📁 **Collections**: Organize requests into folders
- ▶️ **Collection Runner**: Sequential execution with variable chaining
- ✅ **Field Toggles**: Enable/disable without deletion
- 📱 **Multi-tab Support**: Work on multiple requests simultaneously

### Environments & Variables
- 🌍 **Multiple Environments**: dev, staging, prod, etc.
- 🔄 **Variable Substitution**: `{{VAR}}` syntax
- 🔗 **Variable Chaining**: Across requests in collections
- ⌨️ **Keyboard Shortcuts**: Quick environment switching

### Response Viewing
- 🎨 **Formatted Responses**: Status indicators and syntax highlighting
- 📊 **Headers Inspection**: Full response header viewing
- 🔍 **JSONPath Filtering**: Extract specific data from responses
- ⏱️ **Performance Metrics**: Response size and timing

### Assertions
- ✅ **Validation Engine**: Status code, header, body, timing assertions
- 📊 **Visual Results**: Dedicated assertion results panel

### UI/UX
- 🌙 **Dark Theme**: Optimized for developers
- 📱 **Responsive Design**: Works in different window sizes
- 🎨 **Modern Interface**: Built with Tailwind CSS
- ⚙️ **Customization**: Settings panel
- ❓ **Help**: Built-in documentation panel

---

## 🚀 Installation

### Chrome Web Store / Firefox Add-ons

1. Visit [Chrome Web Store](https://chrome.google.com/webstore) or [Firefox Add-ons](https://addons.mozilla.org)
2. Search for "PingPong"
3. Click "Add to Browser"
4. Start testing!

### Build from Source

```bash
# Clone the repository
git clone https://github.com/0xdps/pingpong-extension.git
cd pingpong-extension

# Install dependencies
npm install

# Build for Chrome
npm run build:chrome

# Build for Firefox
npm run build:firefox

# Load extension
# Chrome: chrome://extensions → Load unpacked → builds/chrome
# Firefox: about:debugging → Load Temporary Add-on → builds/firefox/manifest.json
```

---

## 📱 Progressive Web App (PWA)

Install PingPong as a standalone app without browser stores!

### Installation Options

**Option 1: From the Extension** (Recommended)
1. Install the browser extension
2. Click "Install PWA" banner in the extension
3. Browser opens PWA with install prompt
4. Click install icon (⊕) and confirm
5. Done! PingPong opens as standalone app

**Option 2: Direct Installation**
1. Visit the hosted PWA URL
2. Click install icon (⊕) in address bar
3. Click "Install"

### PWA Benefits
- ✅ No Extension Store needed
- ✅ Cross-browser support
- ✅ Offline functionality
- ✅ Standalone app window
- ✅ Auto updates
- ✅ Easy sharing via URL

See [PWA_FROM_EXTENSION.md](../PWA_FROM_EXTENSION.md) and [PWA_DEPLOYMENT.md](../PWA_DEPLOYMENT.md) for details.

---

## 🎯 Quick Start

### Simple GET Request

1. Open the extension
2. Enter URL: `https://api.mockly.codes/users`
3. Click **Send**
4. View formatted response

### POST with JSON

1. Select method: **POST**
2. Enter URL: `https://api.mockly.codes/users`
3. Select **Body** tab → **raw** → **JSON**
4. Enter JSON:
```json
{
  "name": "John Doe",
  "email": "john@example.com"
}
```
5. Click **Send**

### Import cURL Command

1. Copy a cURL command:
```bash
curl -X POST https://api.mockly.codes/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane"}'
```
2. Click **cURL Import** button
3. Paste and import
4. Request is auto-filled!

### Using Collections

1. Click **Collections** tab
2. Click **New Collection**
3. Name it "My API"
4. Add requests to the collection
5. Organize into folders
6. Run entire collection with **Collection Runner**

### Sharing a Project

A project is a folder of text files that every PingPong client can use. The [format](../format/README.md) describes it.

- **Import**: zip the folder and choose it with the import button above your collections. If the project has test suites, choose one under **Run** in the Collection Runner.
- **Export**: open a request of the collection and click **Project** in Collection Properties. Secret values are left out, so everyone enters their own under **Manage Variables**.

### Environment Variables

1. Click **Environments** tab
2. Create "dev" environment
3. Add variables:
   - `BASE_URL` = `https://pingpong.codes/`
   - `API_KEY` = `dev_key_123`
4. Use in requests: `{{BASE_URL}}/users`
5. Switch environments easily

---

## 🌐 Browser Support

- **Chrome**: Chrome 88+, Edge, Brave, and all Chromium-based browsers
- **Firefox**: Firefox 91+

---

## 🛠️ Development

### Tech Stack

- **React 18** - UI framework
- **TypeScript** - Type-safe code
- **Tailwind CSS** - Styling
- **CodeMirror 6** - Code editor
- **Lucide React** - Icons
- **Webextension Polyfill** - Cross-browser compatibility
- **Vite 5** - Build tool

### Build Commands

```bash
# Development with hot reload
npm run dev:chrome
npm run dev:firefox

# Production builds
npm run build:chrome
npm run build:firefox
npm run build:all

# Type checking
npm run type-check
```

### Project Structure

```
extension/
├── assets/          # Static assets (icons, HTML)
├── background/      # Background scripts
├── components/      # React components
├── config/          # Feature flags
├── contexts/        # React contexts
├── hooks/           # Custom hooks
├── manifests/       # Browser manifests
├── pages/           # Main app pages
├── utils/           # Utilities
└── package.json
```

---

## 🎨 Themes & Customization

- **Dark Theme**: Enabled by default
- **Syntax Highlighting**: JSON, XML, HTML
- **Font**: Manrope (sans-serif) + Fira Code (monospace)
- **Settings**: Customize via Settings panel

---

## 🔒 Privacy

- ✅ **Local-first**: All data stored locally in browser
- ✅ **No Tracking**: Zero analytics or tracking
- ✅ **No Cloud**: No data sent to external servers
- ✅ **No Accounts**: No login required
- ✅ **Offline**: Works completely offline

---

## 📚 More Resources

- **[Full Documentation](https://pingpong.codes/docs/extension)** - Complete guide
- **[CLI Tool](https://www.npmjs.com/package/pingpong-cli)** - Command-line version
- **[Fetch Library](https://www.npmjs.com/package/pingpong-fetch)** - Universal HTTP client
- **[Changelog](../CHANGELOG.md)** - Version history
- **[Contributing](../CONTRIBUTING.md)** - Development guide

---

## 🐛 Issues & Support

- **Bug Reports**: [GitHub Issues](https://github.com/0xdps/pingpong-extension/issues)
- **Questions**: [GitHub Discussions](https://github.com/0xdps/pingpong-extension/discussions)
- **Email**: dps.manit@gmail.com

---

## 📄 License

MIT License - see [LICENSE](../LICENSE) file for details.

---

## 🙏 Credits

Built with:
- [React](https://react.dev/) - UI framework
- [CodeMirror](https://codemirror.net/) - Code editor
- [Tailwind CSS](https://tailwindcss.com/) - Styling
- [Lucide](https://lucide.dev/) - Icons

---

**Made with ❤️ by [0xdps](https://0xdps.xyz)**

🏓 **PingPong Extension - Test APIs beautifully** 🚀

