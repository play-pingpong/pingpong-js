// Background service worker for 0xPingPong
// Compatible with both Chrome (Manifest V3) and Firefox (Manifest V2)

// Declare browser global for Firefox
declare const browser: any;

// Handle extension icon click
const handleIconClick = (tab: any) => {
  // Get the URL for the extension page
  let extensionUrl: string;
  
  // Try to get URL using chrome API first (works in both Chrome and Firefox)
  if (chrome && chrome.runtime && chrome.runtime.getURL) {
    extensionUrl = chrome.runtime.getURL('index.html');
  } else if (typeof browser !== 'undefined' && browser.runtime && browser.runtime.getURL) {
    extensionUrl = browser.runtime.getURL('index.html');
  } else {
    return;
  }

  // Open in a new tab
  if (chrome && chrome.tabs && chrome.tabs.create) {
    chrome.tabs.create({
      url: extensionUrl,
      active: true
    });
  } else if (typeof browser !== 'undefined' && browser.tabs && browser.tabs.create) {
    browser.tabs.create({
      url: extensionUrl,
      active: true
    });
  }
};

// Register click listener for Chrome Manifest V3
if (chrome && chrome.action) {
  chrome.action.onClicked.addListener(handleIconClick);
}

// Register click listener for Firefox Manifest V2
if (typeof browser !== 'undefined' && browser.browserAction) {
  browser.browserAction.onClicked.addListener(handleIconClick);
}

// Handle extension installation
const handleInstall = () => {
  // Set default settings
  const defaultSettings = {
    theme: 'dark',
    autoSaveHistory: true,
    maxHistoryItems: 100,
    defaultTimeout: 30000,
    showResponseTime: true,
    showRequestSize: true
  };
  
  if (chrome && chrome.storage) {
    chrome.storage.local.set({ appSettings: defaultSettings });
  }
};

// Handle extension startup
const handleStartup = () => {
  // Extension started
};

// Set up installation and startup listeners
if (chrome && chrome.runtime) {
  chrome.runtime.onInstalled.addListener(handleInstall);
  chrome.runtime.onStartup.addListener(handleStartup);
}

// Export for TypeScript compatibility
export {};