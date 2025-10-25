import browser from 'webextension-polyfill';

// Browser API utility functions
export const browserAPI = {
  // Storage API
  storage: {
    local: {
      get: (keys?: string | string[] | Record<string, any>) => {
        return browser.storage.local.get(keys);
      },
      set: (items: Record<string, any>) => {
        return browser.storage.local.set(items);
      },
      remove: (keys: string | string[]) => {
        return browser.storage.local.remove(keys);
      },
      clear: () => {
        return browser.storage.local.clear();
      }
    }
  },
  
  // Runtime API
  runtime: {
    getURL: (path: string) => {
      return browser.runtime.getURL(path);
    }
  },
  
  // Tabs API
  tabs: {
    create: (createProperties: browser.Tabs.CreateCreatePropertiesType) => {
      return browser.tabs.create(createProperties);
    }
  }
};

// Legacy chrome API compatibility
export const chromeAPI = {
  storage: {
    local: {
      get: (keys: string | string[] | Record<string, any>, callback: (result: any) => void) => {
        if (typeof chrome !== 'undefined' && chrome.storage) {
          chrome.storage.local.get(keys, callback);
        } else {
          // Fallback to browser API
          browserAPI.storage.local.get(keys).then(callback);
        }
      },
      set: (items: Record<string, any>, callback?: () => void) => {
        if (typeof chrome !== 'undefined' && chrome.storage) {
          if (callback) {
            chrome.storage.local.set(items, callback);
          } else {
            chrome.storage.local.set(items);
          }
        } else {
          // Fallback to browser API
          browserAPI.storage.local.set(items).then(() => callback?.());
        }
      },
      remove: (keys: string | string[], callback?: () => void) => {
        if (typeof chrome !== 'undefined' && chrome.storage) {
          if (callback) {
            chrome.storage.local.remove(keys, callback);
          } else {
            chrome.storage.local.remove(keys);
          }
        } else {
          // Fallback to browser API
          browserAPI.storage.local.remove(keys).then(() => callback?.());
        }
      },
      clear: (callback?: () => void) => {
        if (typeof chrome !== 'undefined' && chrome.storage) {
          if (callback) {
            chrome.storage.local.clear(callback);
          } else {
            chrome.storage.local.clear();
          }
        } else {
          // Fallback to browser API
          browserAPI.storage.local.clear().then(() => callback?.());
        }
      }
    }
  }
};

export default browserAPI;