// Background service worker for 0xReqRes
// Compatible with both Chrome (Manifest V3) and Firefox (Manifest V2)

import browser from 'webextension-polyfill';

// Handle extension icon click
const handleIconClick = (tab: browser.Tabs.Tab) => {
  // Open the extension page in a new tab
  browser.tabs.create({
    url: browser.runtime.getURL('index.html')
  });
};

// Handle extension icon click for both Manifest V2 and V3
if (browser.action) {
  // Manifest V3 (Chrome)
  browser.action.onClicked.addListener(handleIconClick);
} else if (browser.browserAction) {
  // Manifest V2 (Firefox, older Chrome)
  browser.browserAction.onClicked.addListener(handleIconClick);
}

// Handle extension installation
const handleInstall = () => {
  console.log('0xReqRes extension installed');
  
  // Set default settings
  const defaultSettings = {
    theme: 'dark',
    autoSaveHistory: true,
    maxHistoryItems: 100,
    defaultTimeout: 30000,
    showResponseTime: true,
    showRequestSize: true
  };
  
  browser.storage.local.set({ appSettings: defaultSettings });
};

browser.runtime.onInstalled.addListener(handleInstall);

// Handle extension startup
browser.runtime.onStartup.addListener(() => {
  console.log('0xReqRes extension started');
});

// Export for TypeScript compatibility
export {};