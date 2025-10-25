# 0xPingPong - Cross-Browser API Testing Extension

A powerful API testing tool built as a browser extension for both Chrome and Firefox, featuring React, TypeScript, Tailwind CSS, and CodeMirror for an IDE-like experience.

## 🌐 Browser Support

- **Chrome**: Manifest V3 (Chrome 88+)
- **Firefox**: Manifest V2 (Firefox 91+)
- **Cross-browser compatibility** using webextension-polyfill

## ✨ Features

### Request Building
- **HTTP Methods**: Support for GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS, and custom methods
- **URL Management**: Direct URL editing with automatic query parameter parsing and synchronization
- **Parameters**: Add query parameters via URL or dedicated form with visual management
- **Headers Management**: Add, edit, disable, and manage custom headers with collapsible interface
- **Authentication**: Built-in support for Basic Auth with easy configuration
- **Request Body**: 
  - Multiple content types: `none`, `form-data`, `x-www-form-urlencoded`, `binary`, `raw`
  - Full-featured code editor with syntax highlighting (JSON, XML, HTML, Text)
  - IDE-like behavior with smart indentation and tab support
  - File upload for binary content
  - Automatic `Content-Type` header updates based on selected type

### Request Management
- **cURL Import**: Paste cURL commands and auto-fill the entire request form
- **Field Checkboxes**: Enable/disable headers, parameters, and form fields without deletion
- **Request History**: Save and browse previous requests with detailed information
- **History Sync**: Automatic history synchronization across browser tabs and sessions

### Response Viewing
- **Formatted Responses**: View status codes, headers, and body content
- **Response Headers**: Inspect all response headers
- **Status Indicators**: Visual indicators for different HTTP status codes

### UI/UX
- **Dark Theme Only**: Optimized dark theme for developer comfort
- **Responsive Design**: Works seamlessly on different window sizes
- **Collapsible Sections**: Toggle Request (parameters, headers, auth) sections for better organization
- **Modern UI**: Clean, intuitive interface using Tailwind CSS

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

### Build for Both Browsers (Parallel)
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
6. Click the icon to open as a full-page tab

### Firefox Installation
1. Build the extension: `npm run build:firefox`
2. Open Firefox and go to `about:debugging`
3. Click "This Firefox" in the sidebar
4. Click "Load Temporary Add-on"
5. Select the `manifest.json` file from `builds/firefox` folder
6. The extension will appear in your toolbar
7. Click the icon to open as a full-page tab

## 🛠️ Development

### Available Scripts

- `npm run dev:chrome` - Development mode for Chrome (with file watching)
- `npm run dev:firefox` - Development mode for Firefox (with file watching)
- `npm run build:chrome` - Production build for Chrome
- `npm run build:firefox` - Production build for Firefox
- `npm run build:all` - Build for both browsers in parallel
- `npm run type-check` - Run TypeScript type checking

### Development Workflow

1. **Start development mode**:
   ```bash
   npm run dev:chrome   # For Chrome development
   npm run dev:firefox  # For Firefox development
   ```

2. **Make your changes** to files in the `src/` directory

3. **Reload the extension** in your browser:
   - **Chrome**: Go to `chrome://extensions/` and click the reload icon
   - **Firefox**: Go to `about:debugging` and click "Reload"

## 📁 Project Structure

```
0xPingPong/
├── src/                        # Source code
│   ├── background/
│   │   └── background.ts       # Background script for both Chrome & Firefox
│   ├── components/             # React components
│   │   ├── RequestPanel.tsx    # Request builder with tabs and content types
│   │   ├── ResponsePanel.tsx   # Response viewer
│   │   ├── HistoryPanel.tsx    # Request history browser
│   │   ├── SettingsPanel.tsx   # Settings management
│   │   ├── ConfirmationPopup.tsx # Custom confirmation modal
│   │   └── CurlImportModal.tsx # cURL import interface
│   ├── pages/                  # Main pages
│   │   ├── App.tsx             # Main application
│   │   ├── index.tsx           # React entry point
│   ├── utils/                  # Utilities
│   │   ├── browserAPI.ts       # Cross-browser API wrapper
│   │   └── curlParser.ts       # cURL command parser
│   ├── hooks/                  # Custom React hooks
│   │   └── useConfirmation.ts  # Confirmation dialog hook
│   ├── contexts/               # React contexts
│   │   └── ThemeContext.tsx    # Theme management (dark-only)
│   ├── types/                  # TypeScript types
│   │   └── global.d.ts
│   └── styles.css              # Tailwind CSS styles
├── assets/                     # Static assets
│   ├── icons/                  # Extension icons (16, 32, 48, 128px)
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
├── README.md                   # This file
├── LICENSE                     # MIT License
├── CONTRIBUTING.md             # Contribution guidelines
├── PRIVACY.md                  # Privacy policy
└── SUPPORT.md                  # Support information
```

## 🔧 Technical Architecture

### Cross-Browser Compatibility

The extension uses a **multi-manifest approach** with separate configurations:

- **Chrome**: Manifest V3 with service worker background script
- **Firefox**: Manifest V2 with background script (Manifest V2 compatibility)

Both manifests are automatically selected during build based on the `TARGET_BROWSER` environment variable.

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

- Different manifests copied based on `TARGET_BROWSER` environment variable
- Parallel builds for Chrome and Firefox using shell job control (`&` and `wait`)
- Code splitting for optimal loading
- TypeScript compilation
- PostCSS/Tailwind processing
- Source maps in development mode

### Permissions

The extension requests the following permissions:

- `storage` - For saving settings and request history
- `tabs` - For opening the extension in a full tab
- `activeTab` - For accessing the current tab
- `http://*/*` and `https://*/*` - For making HTTP/HTTPS requests to any URL (necessary for API testing)

### Key Technologies

- **React 18** - Modern React with hooks
- **TypeScript** - Type safety and better developer experience
- **Tailwind CSS** - Utility-first styling
- **CodeMirror 6** - Professional code editor with syntax highlighting
- **Webextension Polyfill** - Cross-browser API compatibility
- **Lucide React** - Consistent iconography
- **React Hot Toast** - Beautiful toast notifications
- **Webpack 5** - Modern bundling and optimization

## 🎯 Browser-Specific Implementation

### Chrome (Manifest V3)
- Service worker background script (always available)
- `chrome.action` API for toolbar button
- Enhanced security with Content Security Policy
- Modern extension architecture

### Firefox (Manifest V2)  
- Background script (non-persistent, event-driven)
- `browser.browserAction` API for toolbar button
- WebExtensions API compatibility
- Broader compatibility with legacy Firefox versions

### Open as Full Tab

Both browsers open the extension as a full-page tab (not a popup) for better usability and more screen real estate for testing.

## 📖 Usage Guide

### Building a Request

1. **Select HTTP Method**: Choose from dropdown (GET, POST, PUT, DELETE, etc.)
2. **Enter URL**: Type your API endpoint directly in the URL field
3. **Add Query Parameters** (optional):
   - Type them directly in the URL (e.g., `?key=value&key2=value2`)
   - Or use the Parameters section for easier management
   - Changes sync bidirectionally between URL and form
4. **Configure Headers** (optional):
   - Click the Headers section to expand
   - Add custom headers with key-value pairs
   - Disable specific headers without deleting them
5. **Add Authentication** (optional):
   - Select authentication type (None or Basic)
   - Enter credentials if using Basic Auth
6. **Set Request Body** (optional):
   - Select content type: `none`, `form-data`, `x-www-form-urlencoded`, `binary`, or `raw`
   - For `form-data`/`x-www-form-urlencoded`: Add fields like parameters
   - For `binary`: Upload a file
   - For `raw`: Write code with syntax highlighting (JSON, XML, HTML, Text)
   - The `Content-Type` header updates automatically
7. **Send Request**: Click "Send Request" button or use keyboard shortcut

### Importing cURL Commands

1. Click the **cURL** button in the Request tab (top right)
2. Paste your cURL command in the modal
3. Click "Import" to auto-fill all request fields
4. Supports multi-line cURL commands and various auth methods

### Managing Request History

1. Click the **History** tab to view previous requests
2. Click any history item to load it back into the form
3. History automatically syncs across tabs and sessions
4. Use the search feature to find specific requests

### Configuring Settings

1. Click the **Settings** tab
2. Manage your extension preferences
3. Settings persist across browser sessions

### Keyboard Tips

- **Tab in Body**: Inserts a tab character instead of jumping to next element
- **Auto-indentation**: When editing JSON/XML, pressing Enter maintains indentation

## 🐛 Troubleshooting

### Build Issues
- Run `npm run type-check` to identify TypeScript issues
- Ensure Node.js version is 16 or higher
- Delete `node_modules` and run `npm install` to reset dependencies

### Chrome Issues
- Verify the extension is loaded from `builds/chrome` folder
- Check that Developer mode is enabled in `chrome://extensions/`
- Look for errors in the extension's service worker console (Chrome DevTools)

### Firefox Issues
- Verify the extension is loaded from `builds/firefox` folder
- Check `about:debugging` for error messages
- Ensure Firefox version is 91 or higher
- Check browser console for any errors

### Request Sending Issues
- Ensure the URL is valid and complete (include `http://` or `https://`)
- Check that required headers are included
- Verify the request body format matches the selected content type
- Look at the Response section for specific error messages

### History Not Syncing
- History syncs automatically, but may have a slight delay
- Try switching tabs and returning to the extension
- Close and reopen the extension to force a refresh
- Check browser console for storage errors

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch from `trunk`
3. Make your changes in the `src/` directory
4. Test with both browsers:
   ```bash
   npm run dev:chrome
   npm run dev:firefox
   ```
5. Run type checking:
   ```bash
   npm run type-check
   ```
6. Build for production:
   ```bash
   npm run build:all
   ```
7. Test the built extensions in both browsers
8. Submit a pull request with a clear description of changes

See [CONTRIBUTING.md](CONTRIBUTING.md) for detailed guidelines.

## 📋 Browser Testing Checklist

### Chrome Testing
- [ ] Extension loads without errors
- [ ] Toolbar icon appears and responds to clicks
- [ ] Extension opens as full-page tab
- [ ] HTTP requests work correctly
- [ ] cURL import works properly
- [ ] Storage and history persistence work
- [ ] All UI components render and are interactive
- [ ] Request history syncs across tabs

### Firefox Testing  
- [ ] Extension loads without errors
- [ ] Toolbar icon appears and responds to clicks
- [ ] Extension opens as full-page tab
- [ ] HTTP requests work correctly
- [ ] cURL import works properly
- [ ] Storage and history persistence work
- [ ] All UI components render and are interactive
- [ ] Request history syncs across tabs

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

A local-first browser extension for HTTP API testing. Send requests, inspect responses, manage history, and import cURL commands - all with the comfort of a dark theme optimized for developers.

![0xPingPong](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Platform](https://img.shields.io/badge/platform-Chrome%20%7C%20Firefox-orange)
