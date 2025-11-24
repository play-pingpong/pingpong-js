// Background service worker for PingPong
// Compatible with both Chrome (Manifest V3) and Firefox (Manifest V2)

// Import platform API abstraction
import platformAPI from '../utils/platformAPI';

// Handle extension icon click - open in full page
const handleIconClick = () => {
  const extensionUrl = platformAPI.runtime.getURL('index.html');
  platformAPI.tabs.create({ url: extensionUrl });
};

// Register click listener for extension icon
const removeActionListener = platformAPI.action.onClicked(handleIconClick);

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
  defaultUserAgent: 'Mozilla/5.0 (PingPong API Client)',
  defaultFollowRedirects: true,
  defaultHttpVersion: '1.1'
});

// Handle extension installation and updates
const handleInstall = async (details: { reason: string }) => {
  try {
    // Get current settings and version
    const result = await platformAPI.storage.get(['appSettings', 'settingsVersion', 'themeMode']);
    const currentVersion = result.settingsVersion || 0;
    const defaultSettings = getDefaultSettings();
    
    if (details.reason === 'install') {
      // Fresh install - set defaults
      await platformAPI.storage.set({
        appSettings: defaultSettings,
        settingsVersion: SETTINGS_VERSION,
        themeMode: result.themeMode || 'dark'
      });
    } else if (details.reason === 'update' || currentVersion < SETTINGS_VERSION) {
      // Extension updated or settings version changed - merge existing with defaults
      const existingSettings = result.appSettings || {};
      const mergedSettings = { ...defaultSettings, ...existingSettings };
      
      await platformAPI.storage.set({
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
const removeInstalledListener = platformAPI.runtime.onInstalled(handleInstall);
const removeStartupListener = platformAPI.runtime.onStartup(handleStartup);

// Export for TypeScript compatibility
export {};