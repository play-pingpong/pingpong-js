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

// Current settings version - increment when adding new settings
const SETTINGS_VERSION = 1;

// Default settings (single source of truth)
const getDefaultSettings = () => ({
  autoSaveHistory: true,
  maxHistoryItems: 100,
  defaultTimeout: 30000,
  showResponseTime: true,
  showRequestSize: true,
  headersViewFormat: 'table',
  panelRatio: '40-60',
  defaultUserAgent: 'Mozilla/5.0 (0xPingPong API Client)',
  defaultFollowRedirects: true,
  defaultHttpVersion: '1.1'
});

// Handle extension installation and updates
const handleInstall = async (details: { reason: string }) => {
  if (!chrome || !chrome.storage) return;
  
  try {
    // Get current settings and version
    const result = await chrome.storage.local.get(['appSettings', 'settingsVersion', 'themeMode']);
    const currentVersion = result.settingsVersion || 0;
    const defaultSettings = getDefaultSettings();
    
    if (details.reason === 'install') {
      // Fresh install - set defaults
      await chrome.storage.local.set({
        appSettings: defaultSettings,
        settingsVersion: SETTINGS_VERSION,
        themeMode: result.themeMode || 'dark'
      });
    } else if (details.reason === 'update' || currentVersion < SETTINGS_VERSION) {
      // Extension updated or settings version changed - merge existing with defaults
      const existingSettings = result.appSettings || {};
      const mergedSettings = { ...defaultSettings, ...existingSettings };
      
      await chrome.storage.local.set({
        appSettings: mergedSettings,
        settingsVersion: SETTINGS_VERSION,
        themeMode: result.themeMode || 'dark'
      });
    }
    // On 'chrome_update' or 'shared_module_update', do nothing (keep existing settings)
  } catch (error) {
    console.error('Failed to initialize/migrate settings:', error);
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