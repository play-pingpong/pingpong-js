# 0xReqRes Cross-Browser Extension - Setup Instructions

## 🚀 Quick Start

### For Chrome
```bash
npm install
npm run build:chrome
```

### For Firefox
```bash
npm install  
npm run build:firefox
```

### For Both Browsers
```bash
npm install
npm run build:all
```

## 📦 Installation

### Chrome Installation
1. **Build**: `npm run build:chrome`
2. **Load in Chrome**:
   - Navigate to `chrome://extensions/`
   - Enable "Developer mode" toggle (top right)
   - Click "Load unpacked" button
   - Select the `builds/chrome` folder
   - The 0xReqRes icon will appear in your toolbar

### Firefox Installation  
1. **Build**: `npm run build:firefox`
2. **Load in Firefox**:
   - Navigate to `about:debugging`
   - Click "This Firefox" in the sidebar
   - Click "Load Temporary Add-on"
   - Select the `manifest.json` file from `builds/firefox` folder
   - The 0xReqRes icon will appear in your toolbar

## 🛠️ Development Mode

### Chrome Development
```bash
npm run dev:chrome
```

### Firefox Development
```bash
npm run dev:firefox
```

**After making changes:**
1. Files auto-rebuild in watch mode
2. **Chrome**: Go to `chrome://extensions/` → click refresh icon for 0xReqRes
3. **Firefox**: Go to `about:debugging` → click "Reload" for 0xReqRes

## 📁 New Project Structure

The extension now has a proper browser extension structure:

```
extension/
├── src/
│   ├── background/          # Background scripts
│   ├── components/          # React components  
│   ├── pages/              # Main application pages
│   ├── utils/              # Utility functions
│   └── styles.css          # Styling
├── assets/                 # Static assets (icons, HTML)
├── manifests/              # Browser-specific manifests
builds/
├── chrome/                 # Chrome extension build
└── firefox/                # Firefox extension build
```

## 🔧 Key Improvements

### ✅ Cross-Browser Compatibility
- **Chrome**: Manifest V3 with service worker
- **Firefox**: Manifest V2 with background script
- **Unified API**: Uses `webextension-polyfill` for consistent API access

### ✅ Professional Structure
- Separate source and build directories
- Browser-specific manifests
- Proper asset organization
- TypeScript support with cross-browser types

### ✅ Enhanced Build System
- Environment-based builds (`TARGET_BROWSER=chrome/firefox`)
- Automatic manifest selection
- Code splitting and optimization
- Watch mode for development

## 🎯 Usage

1. **Click extension icon** in Chrome or Firefox toolbar
2. **Opens as full-page tab** (not cramped popup)
3. **Build HTTP requests** with the professional interface
4. **Cross-browser storage** - history and settings work everywhere

## 🐛 Troubleshooting

### Build Errors
- Run `npm run type-check` for TypeScript issues
- Ensure Node.js 16+ is installed
- Check all dependencies: `npm install`

### Chrome Issues
- Load from `builds/chrome` folder (not old `dist`)
- Enable Developer mode in extensions page
- Check service worker console for errors

### Firefox Issues  
- Load from `builds/firefox` folder
- Use `about:debugging` for temporary add-on
- Requires Firefox 91+ for best compatibility

### Cross-Browser Issues
- Verify `webextension-polyfill` is working
- Check that components use browser API utilities
- Test storage operations in both browsers

## ⚡ Development Tips

1. **Use the right build command** for your target browser
2. **Test in both browsers** regularly during development
3. **Check browser console** for any API compatibility issues
4. **Use the new folder structure** - old `src/` is deprecated

The extension now has a **professional browser extension architecture** that supports both Chrome and Firefox! 🎉