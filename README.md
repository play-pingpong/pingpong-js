# 0xPingPong - Cross-Browser API Testing Extension

A powerful API testing tool built as a browser extension for both Chrome and Firefox, featuring React, TypeScript, and Tailwind CSS.

## 🌐 Browser Support

- **Chrome**: Manifest V3 (Chrome 88+)
- **Firefox**: Manifest V2 (Firefox 91+)
- **Cross-browser compatibility** using webextension-polyfill

## ✨ Features

- **HTTP Request Builder**: Support for GET, POST, PUT, PATCH, DELETE, and custom methods
- **Headers Management**: Add, edit, and remove request headers with collapsible interface
- **Request Body Editor**: Send JSON, text, or form data with syntax highlighting
- **Response Viewer**: View formatted responses with status codes, headers, and body content
- **Request History**: Save and browse previous requests with search and filtering
- **Settings Panel**: Customize extension behavior and manage data
- **Cross-Browser Storage**: Persistent storage works in both Chrome and Firefox
- **Modern UI**: Dark theme with responsive design using Tailwind CSS

## 🚀 Quick Start

### Build for Chrome
```bash
npm install
npm run build:chrome
```

### Build for Firefox  
```bash
npm install
npm run build:firefox
```

### Build for Both Browsers
```bash
npm install
npm run build:all
```

## 📦 Installation

### Chrome Installation
1. Build the extension: `npm run build:chrome`
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked" and select the `builds/chrome` folder
5. The extension will appear in your toolbar

### Firefox Installation
1. Build the extension: `npm run build:firefox`
2. Open Firefox and go to `about:debugging`
3. Click "This Firefox" in the sidebar
4. Click "Load Temporary Add-on"
5. Select the `manifest.json` file from `builds/firefox` folder
6. The extension will appear in your toolbar

## 🛠️ Development

### Available Scripts

- `npm run dev:chrome` - Development mode for Chrome (with watch)
- `npm run dev:firefox` - Development mode for Firefox (with watch)
- `npm run build:chrome` - Production build for Chrome
- `npm run build:firefox` - Production build for Firefox
- `npm run build:all` - Build for both browsers
- `npm run type-check` - Run TypeScript type checking

### Development Workflow

1. **Start development mode**:
   ```bash
   npm run dev:chrome   # For Chrome development
   npm run dev:firefox  # For Firefox development
   ```

2. **Make your changes** to files in the `extension/src/` directory

3. **Reload the extension** in your browser:
   - **Chrome**: Go to `chrome://extensions/` and click the reload icon
   - **Firefox**: Go to `about:debugging` and click "Reload"

## 📁 Project Structure

```
0xPingPong/
├── src/                        # Source code
│   ├── background/             # Background script
│   │   └── background.ts
│   ├── components/             # React components
│   │   ├── RequestPanel.tsx
│   │   ├── ResponsePanel.tsx
│   │   ├── HistoryPanel.tsx
│   │   └── SettingsPanel.tsx
│   ├── pages/                  # Main pages
│   │   ├── App.tsx             # Main application
│   │   └── index.tsx           # React entry point
│   ├── utils/                  # Utilities
│   │   └── browserAPI.ts       # Cross-browser API wrapper
│   ├── types/                  # TypeScript types
│   │   └── global.d.ts
│   └── styles.css              # Tailwind CSS styles
├── assets/                     # Static assets
│   ├── icons/                  # Extension icons
│   └── index.html              # HTML template
├── manifests/                  # Browser manifests
│   ├── chrome-manifest.json    # Chrome Manifest V3
│   └── firefox-manifest.json   # Firefox Manifest V2
├── builds/                     # Built extensions (generated)
│   ├── chrome/                 # Chrome extension build
│   └── firefox/                # Firefox extension build
├── webpack.extension.config.js # Webpack configuration
├── tailwind.config.js          # Tailwind CSS configuration
├── postcss.config.js           # PostCSS configuration
├── tsconfig.json               # TypeScript configuration
├── package.json                # Project configuration
├── README.md                   # Project documentation
├── LICENSE                     # MIT License
├── CONTRIBUTING.md             # Contribution guidelines
├── PRIVACY.md                  # Privacy policy
└── SUPPORT.md                  # Support information
```

## 🔧 Technical Architecture

### Cross-Browser Compatibility

The extension uses a **multi-manifest approach** with separate configurations:

- **Chrome**: Manifest V3 with service worker background script
- **Firefox**: Manifest V2 with background script (better compatibility)

### Browser API Abstraction

Uses `webextension-polyfill` for consistent API access across browsers:

```typescript
import browser from 'webextension-polyfill';

// Works in both Chrome and Firefox
browser.storage.local.get(['data']);
browser.tabs.create({ url: 'page.html' });
```

### Build System

**Webpack 5** with environment-based builds:

- Different manifests copied based on `TARGET_BROWSER`
- Code splitting for optimal loading
- TypeScript compilation
- PostCSS/Tailwind processing

### Key Technologies

- **React 18** - Modern React with hooks
- **TypeScript** - Type safety and better DX
- **Tailwind CSS** - Utility-first styling
- **Webextension Polyfill** - Cross-browser API compatibility
- **Lucide React** - Consistent iconography
- **Webpack 5** - Modern bundling and optimization

## 🎯 Browser-Specific Features

### Chrome (Manifest V3)
- Service worker background script
- `chrome.action` API for toolbar button
- Enhanced security with CSP
- Modern extension architecture

### Firefox (Manifest V2)  
- Background script (non-persistent)
- `browser.browserAction` API
- WebExtensions compatibility
- Legacy API support for broader compatibility

## 🚦 Usage

1. Click the 0xPingPong icon in your browser toolbar
2. Extension opens as a full-page tab (not a popup)
3. Build HTTP requests using the interface:
   - Select HTTP method (GET, POST, etc.)
   - Enter the API URL
   - Add headers if needed
   - Include request body for POST/PUT/PATCH requests
4. Click "Send Request" to execute
5. View the response in the Response panel
6. Check Request History to see previous requests
7. Configure settings in the Settings panel

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes in the `extension/src/` directory
4. Test with both browsers:
   ```bash
   npm run dev:chrome
   npm run dev:firefox
   ```
5. Build for production:
   ```bash
   npm run build:all
   ```
6. Test the built extensions in both browsers
7. Submit a pull request

## 📋 Browser Testing Checklist

### Chrome Testing
- [ ] Extension loads without errors
- [ ] Toolbar icon appears and responds to clicks
- [ ] API requests work correctly
- [ ] Storage persistence works
- [ ] All UI components render properly

### Firefox Testing  
- [ ] Extension loads without errors
- [ ] Toolbar icon appears and responds to clicks
- [ ] API requests work correctly
- [ ] Storage persistence works
- [ ] All UI components render properly

## 🐛 Troubleshooting

### Build Issues
- Run `npm run type-check` to see TypeScript issues
- Check that Node.js version is 16+ 
- Ensure all dependencies are installed: `npm install`

### Chrome Issues
- Verify the extension is loaded from `builds/chrome` folder
- Check Developer mode is enabled in `chrome://extensions/`
- Look for errors in the extension's service worker console

### Firefox Issues
- Verify the extension is loaded from `builds/firefox` folder
- Check `about:debugging` for error messages
- Ensure Firefox version is 91 or higher

### Cross-Browser Issues
- Check that `webextension-polyfill` is working correctly
- Verify API calls use the browser polyfill, not direct Chrome APIs
- Test storage operations in both browsers


## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🔒 Privacy

See [PRIVACY.md](PRIVACY.md) for details on how your data is handled.

## 🤝 Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidelines.

## 🆘 Support

For help or questions, see [SUPPORT.md](SUPPORT.md).

---

**Built with ❤️ for developers who need powerful API testing tools in their browser.** 🚀

A local-first, lightweight browser extension for API testing. Send HTTP requests, view responses, and manage your testing history - all offline and synced across your devices.

![0xPingPong](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Platform](https://img.shields.io/badge/platform-Chrome%20|%20Firefox-orange)

## ✨ Features

- **🌐 HTTP Methods**: Support for GET, POST, PUT, DELETE, PATCH, HEAD, OPTIONS
- **📋 Custom Headers**: Add and manage custom headers for your requests
- **📝 Request Body**: Send JSON, XML, or plain text payloads
- **🎨 Response Viewer**: Pretty-printed JSON/XML with syntax highlighting
- **📚 Request History**: Save and search through your request history
- **🔄 Cross-Device Sync**: Sync your history across devices using Chrome sync
- **🌙 Dark Mode**: Beautiful dark theme optimized for developers
- **💾 Local-First**: Works completely offline, no external dependencies
- **⚡ Fast & Lightweight**: Minimal footprint, maximum performance

## 🚀 Installation

### Development
1. Clone this repository
2. Install dependencies: `npm install`
3. Start development server: `npm run dev`
4. Load the extension from `build/chrome-mv3-dev` in Chrome
5. Load the extension from `build/firefox-mv2-dev` in Firefox

### Production Build
1. Build for production: `npm run build`
2. Package the extension: `npm run package`
3. Install the generated package in your browser

## 🎯 Usage

### Making Requests
1. **Select HTTP Method**: Choose from GET, POST, PUT, DELETE, etc.
2. **Enter URL**: Type your API endpoint URL
3. **Add Headers** (optional): Click the headers section to add custom headers
4. **Add Body** (optional): For POST/PUT requests, add JSON or text payload
5. **Send Request**: Click the "Send Request" button

### Viewing Responses
- **Status**: See HTTP status code and message
- **Headers**: View all response headers
- **Body**: Pretty-printed response body with formatting
- **Timing**: Request duration and response size

### Managing History
- **Search**: Filter requests by URL or method
- **Filter by Status**: Filter by 2xx, 3xx, 4xx, 5xx responses
- **Load Previous**: Click any history item to load it back into the request form
- **Clear History**: Remove all saved requests

### Settings & Sync
- **Enable Sync**: Sync your history across devices
- **Export Data**: Download your history and settings as JSON
- **Import Data**: Restore from a previous export


## 🛠️ Tech Stack

- **UI**: React + TypeScript
- **Styling**: Tailwind CSS with custom 0xdps branding
- **Storage**: Chrome Storage API (local + sync)
- **Manifest**: V3 (Chrome) / V2 (Firefox)

## 🎨 Design Philosophy

0xPingPong follows a **local-first** approach:
- ✅ No external API calls required
- ✅ Works completely offline
- ✅ Your data stays private
- ✅ Fast and responsive
- ✅ Cross-device sync optional

## 📋 Keyboard Shortcuts

- `Ctrl/Cmd + Enter`: Send request
- `Ctrl/Cmd + K`: Focus URL input
- `Ctrl/Cmd + H`: Switch to history tab
- `Esc`: Clear current request

## 🔧 Configuration

### Default Headers
Add commonly used headers in Settings to automatically include them in new requests.

### Sync Settings
Enable cross-device sync to keep your request history synchronized across all your browsers.

## 🚦 Status Codes

0xPingPong provides visual indicators for different response types:
- 🟢 **2xx Success** - Green
- 🟡 **3xx Redirect** - Yellow  
- 🟠 **4xx Client Error** - Orange
- 🔴 **5xx Server Error** - Red

## 📱 Browser Support

- ✅ Chrome (Manifest V3)
- ✅ Firefox (Manifest V2)
- ✅ Edge (Chromium-based)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 👨‍💻 Author

Built with ❤️ by [0xdps](https://github.com/0xdps)

---

**Happy API Testing! 🎉**
