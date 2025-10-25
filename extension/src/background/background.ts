// Background service worker for 0xReqRes
// Compatible with both Chrome (Manifest V3) and Firefox (Manifest V2)

console.log('0xReqRes background script loaded');

// Handle extension icon click
const handleIconClick = (tab: any) => {
  console.log('Extension icon clicked - opening new tab');
  
  // Use chrome APIs directly for Manifest V3
  if (chrome && chrome.tabs && chrome.runtime) {
    const url = chrome.runtime.getURL('index.html');
    console.log('Opening URL:', url);
    
    chrome.tabs.create({
      url: url,
      active: true
    }).then((newTab) => {
      console.log('Successfully created new tab:', newTab?.id);
    }).catch((error) => {
      console.error('Error creating tab:', error);
    });
  } else {
    console.error('Chrome APIs not available');
  }
};

// Register click listener for Chrome Manifest V3
if (chrome && chrome.action) {
  console.log('Registering action click listener');
  chrome.action.onClicked.addListener(handleIconClick);
} else {
  console.error('chrome.action not available');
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
  
  if (chrome && chrome.storage) {
    chrome.storage.local.set({ appSettings: defaultSettings });
  }
};

// Handle extension startup
const handleStartup = () => {
  console.log('0xReqRes extension started');
};

// Set up installation and startup listeners
if (chrome && chrome.runtime) {
  chrome.runtime.onInstalled.addListener(handleInstall);
  chrome.runtime.onStartup.addListener(handleStartup);
}

// Export for TypeScript compatibility
export {};