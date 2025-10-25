// Background service worker for 0xPingPong
// Compatible with both Chrome (Manifest V3) and Firefox (Manifest V2)

// Handle extension icon click
const handleIconClick = (tab: any) => {
  // Use chrome APIs directly for Manifest V3
  if (chrome && chrome.tabs && chrome.runtime) {
    const url = chrome.runtime.getURL('index.html');
    
    chrome.tabs.create({
      url: url,
      active: true
    }).then((newTab) => {
      // Successfully created new tab
    }).catch((error) => {
      // Error creating tab
    });
  }
};

// Register click listener for Chrome Manifest V3
if (chrome && chrome.action) {
  chrome.action.onClicked.addListener(handleIconClick);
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