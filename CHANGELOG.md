# Changelog

All notable changes to 0xPingPong are documented in this file.

## [1.0.0] - Current Release

### ✨ Features Added

#### Core Request Building
- **HTTP Methods**: Full support for GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS, and custom methods
- **URL Management**: Direct URL editing with bidirectional synchronization with parameters form
- **Query Parameters**: Add parameters via URL or dedicated form, with automatic parsing and visual management
- **Headers Management**: Full control over custom headers with enable/disable checkboxes
- **Authentication**: Built-in Basic Auth support with easy configuration
- **Dark Theme**: Optimized dark-only theme for developer comfort

#### Request Body Enhancements
- **Multiple Content Types**: Support for `none`, `form-data`, `x-www-form-urlencoded`, `binary`, and `raw`
- **Professional Code Editor**: CodeMirror 6 integration with:
  - Syntax highlighting for JSON, XML, HTML, and plain text
  - IDE-like behavior with smart indentation
  - Tab character insertion (no focus jumping)
  - Code folding and line numbers
- **Automatic Header Updates**: Content-Type header auto-updates based on selected content type
- **File Upload**: Binary content type supports file selection and upload
- **Form Fields**: Row-based input for form-data and x-www-form-urlencoded similar to parameters/headers

#### cURL Import
- **Easy Import**: Paste cURL commands and auto-fill the entire request form
- **Multi-line Support**: Handle multi-line cURL commands with backslash continuations
- **Complex Parsing**: Support for various cURL formats including:
  - Different HTTP methods
  - Custom headers
  - Query parameters
  - Request bodies (JSON, form data, etc.)
  - Basic authentication
  - File uploads

#### Request Management
- **Field Checkboxes**: Enable/disable any parameter, header, or form field without deletion
- **Default Unchecked**: New fields default to unchecked to prevent layout shifts
- **Visual Organization**: Collapsible sections for Parameters, Headers, and Authentication
- **Section Headers**: Click headers to toggle sections; displays count and selected auth type

#### History & Persistence
- **Automatic Saving**: Requests automatically saved to local browser storage
- **History Browser**: Browse and reload previous requests
- **Multi-Tab Sync**: History automatically syncs across browser tabs and sessions
- **Persistent Storage**: History persists across browser restarts

#### Response Viewing
- **Full Response Data**: View status codes, headers, and body content
- **Response Formatting**: Automatic JSON/XML formatting when available
- **Response Headers**: Inspect all response headers in detail
- **Loading States**: Clear loading indicators during request processing
- **Error Display**: Comprehensive error messages for failed requests

#### Settings Management
- **Persistent Settings**: All settings automatically saved to browser storage
- **Theme Toggle UI**: Theme toggle kept in UI for future extensions
- **Clear Data**: Reset all settings to default values with confirmation

#### Cross-Browser Support
- **Chrome**: Manifest V3 with service worker background script
- **Firefox**: Manifest V2 with background script
- **Full Tab Mode**: Opens as full-page tab (not popup) for better UX in both browsers
- **Automatic Detection**: Uses appropriate browser APIs (chrome.* or browser.*)

### 🎨 UI/UX Improvements

- **Layout Management**: Proper grid layout with equal height distribution for request and response panels
- **Responsive Design**: Works seamlessly on different window sizes
- **Keyboard Shortcuts**: Tab key works naturally in code editor
- **Collapsible Sections**: Better organization with expandable/collapsible request sections
- **Visual Indicators**: Clear status indicators and section counts
- **Toast Notifications**: Modern toast notifications for user feedback (replaces alert dialogs)
- **Custom Confirmation Popups**: Beautiful custom modals (replaces confirm dialogs)

### 🔧 Technical Improvements

- **TypeScript**: Full type safety across the entire codebase
- **React Hooks**: Modern React patterns with custom hooks
- **State Management**: Proper state management for complex interactions
- **Error Handling**: Comprehensive error handling and user feedback
- **Performance**: Optimized build with code splitting and lazy loading
- **Build System**: Parallel builds for Chrome and Firefox
- **Browser Compatibility**: Uses webextension-polyfill for consistent APIs

### 📦 Dependencies

Key technologies used:
- **React 18** - UI framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **CodeMirror 6** - Code editor
- **Lucide React** - Icons
- **React Hot Toast** - Notifications
- **Webextension Polyfill** - Cross-browser APIs

### 🐛 Bug Fixes

#### Recent Session Fixes
1. **Layout Height Issues**: Fixed request and response panels getting cut off
2. **Theme Consistency**: Corrected theme application across all components
3. **URL Parameter Sync**: Fixed bidirectional synchronization between URL and params form
4. **cURL Parsing**: Enhanced parser for multi-line commands and complex bodies
5. **URL Parsing**: Improved URL extraction and validation
6. **Firefox Compatibility**: Fixed extension opening in full tab for Firefox
7. **History Sync**: Implemented multiple mechanisms for cross-tab history synchronization
8. **Large Content Scrolling**: Fixed layout shifts when handling large request bodies
9. **Tab Character Handling**: Fixed tab key to insert characters instead of jumping focus

### 📋 Browser Support

- ✅ Chrome 88+
- ✅ Firefox 91+
- ✅ Edge (Chromium-based)

### 🚀 Installation

```bash
# Install dependencies
npm install

# Build for Chrome
npm run build:chrome

# Build for Firefox
npm run build:firefox

# Build for both (parallel)
npm run build:all
```

### 🔗 Project Structure

```
src/
├── background/          # Background script
├── components/          # React components
│   ├── RequestPanel.tsx
│   ├── ResponsePanel.tsx
│   ├── HistoryPanel.tsx
│   ├── SettingsPanel.tsx
│   ├── ConfirmationPopup.tsx
│   └── CurlImportModal.tsx
├── pages/              # Main pages
├── utils/              # Utilities
│   ├── curlParser.ts
│   └── browserAPI.ts
├── hooks/              # Custom hooks
├── contexts/           # React contexts
└── types/              # TypeScript types
```

### 📄 Documentation

- **README.md** - Project overview and usage guide
- **CONTRIBUTING.md** - Contribution guidelines and development setup
- **SUPPORT.md** - Troubleshooting and support resources
- **PRIVACY.md** - Privacy policy and data handling

### 🎯 Future Enhancements

Potential features for future releases:
- Keyboard shortcuts for common actions
- Request/Response formatting options
- Collection management
- Environment variables
- Request pre/post-processing scripts
- API documentation integration
- GraphQL support
- WebSocket support

---

**Version**: 1.0.0  
**Release Date**: Current  
**License**: MIT  
**Author**: 0xdps
