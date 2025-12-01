/**
 * Platform API Abstraction Layer
 * 
 * Provides a unified platform API interface that works across:
 * - Chrome Extension (Manifest V3)
 * - Firefox Extension (Manifest V2)
 * - Tauri Desktop App (future)
 * - Other platforms
 * 
 * This abstraction handles:
 * - Storage (local and sync)
 * - Runtime APIs (getURL, events, errors)
 * - Tabs API (create tabs)
 * - Action/BrowserAction API (icon clicks)
 */

// Declare browser global for Firefox
declare const browser: any;

// ============================================================================
// Types
// ============================================================================

export type StorageChangeListener = (changes: Record<string, { oldValue?: any; newValue?: any }>) => void;
export type StorageArea = 'local' | 'sync';

export interface TabCreateProperties {
  url?: string;
  active?: boolean;
  pinned?: boolean;
  index?: number;
  windowId?: number;
}

// ============================================================================
// Platform API Interface
// ============================================================================

export interface PlatformAPI {
  /**
   * Storage API
   */
  storage: {
    /**
     * Get values from storage
     * @param keys - Single key, array of keys, or object with default values. If null/undefined, returns all items.
     * @param area - Storage area to use ('local' or 'sync'). Defaults to 'local'.
     */
    get(keys?: string | string[] | Record<string, any> | null, area?: StorageArea): Promise<Record<string, any>>;

    /**
     * Set values in storage
     * @param items - Object with key-value pairs to store
     * @param area - Storage area to use ('local' or 'sync'). Defaults to 'local'.
     */
    set(items: Record<string, any>, area?: StorageArea): Promise<void>;

    /**
     * Remove keys from storage
     * @param keys - Single key or array of keys to remove
     * @param area - Storage area to use ('local' or 'sync'). Defaults to 'local'.
     */
    remove(keys: string | string[], area?: StorageArea): Promise<void>;

    /**
     * Clear all storage
     * @param area - Storage area to use ('local' or 'sync'). Defaults to 'local'.
     */
    clear(area?: StorageArea): Promise<void>;

    /**
     * Listen to storage changes
     * @param listener - Callback function that receives changes
     * @param area - Storage area to listen to ('local' or 'sync'). If not specified, listens to all areas.
     * @returns Function to remove the listener
     */
    onChanged(listener: StorageChangeListener, area?: StorageArea): () => void;

    /**
     * Check if sync storage is available (Chrome only)
     */
    isSyncAvailable(): boolean;
  };

  /**
   * Runtime API
   */
  runtime: {
    /**
     * Get the URL for a path relative to the extension
     */
    getURL(path: string): string;
    
    /**
     * Listen to extension installation/update events
     */
    onInstalled(listener: (details: { reason: string; previousVersion?: string }) => void): () => void;
    
    /**
     * Listen to extension startup events
     */
    onStartup(listener: () => void): () => void;
    
    /**
     * Get the last error if any
     */
    getLastError(): string | undefined;
  };
  
  /**
   * Tabs API
   */
  tabs: {
    /**
     * Create a new tab
     */
    create(createProperties: TabCreateProperties): Promise<void>;
  };
  
  /**
   * Action/BrowserAction API
   */
  action: {
    /**
     * Listen to extension icon clicks
     */
    onClicked(listener: () => void): () => void;
  };

  /**
   * Permissions API (optional - may not be available on all platforms)
   */
  permissions?: {
    /**
     * Check if extension has specific permissions
     */
    contains(permissions: { origins?: string[] }): Promise<boolean>;

    /**
     * Request new permissions from the user
     */
    request(permissions: { origins?: string[] }): Promise<boolean>;

    /**
     * Get all currently granted permissions
     */
    getAll(): Promise<{ origins?: string[] }>;

    /**
     * Remove specific permissions
     */
    remove(permissions: { origins?: string[] }): Promise<boolean>;
  };
}

// ============================================================================
// Platform Detection
// ============================================================================

function detectPlatform(): 'chrome' | 'firefox' | 'tauri' | 'pwa' | 'memory' {
  // Check for Tauri (highest priority for future migration)
  if (typeof window !== 'undefined' && (window as any).__TAURI__) {
    return 'tauri';
  }

  // Check for Firefox FIRST (before Chrome) because Firefox has both chrome and browser APIs
  // Firefox has native browser API, and we can distinguish it by checking for browserAction
  // which is Firefox-specific (Chrome uses 'action' in Manifest V3, but Firefox uses 'browserAction' in Manifest V2)
  try {
    if (typeof browser !== 'undefined' && browser.runtime) {
      // Firefox has browserAction in Manifest V2, Chrome doesn't have browserAction
      // This is a reliable way to distinguish Firefox from Chrome
      if (browser.browserAction || (typeof chrome === 'undefined' || !chrome.action)) {
        return 'firefox';
      }
    }
  } catch (e) {
    // Browser API not available
  }

  // Check for Chrome (has chrome.runtime API but no browser API)
  if (typeof chrome !== 'undefined' && chrome.runtime) {
    return 'chrome';
  }

  // Fallback: try webextension-polyfill (shouldn't be needed in browser contexts)
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const browserPolyfill = require('webextension-polyfill');
    if (browserPolyfill && browserPolyfill.runtime) {
      return 'firefox';
    }
  } catch (e) {
    // Not available, continue to fallback
  }

  // Check for PWA mode (web app with localStorage but no extension APIs)
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    // Check if we're running as a PWA (has localStorage but no extension APIs)
    const isPWA = !chrome?.runtime && !browser?.runtime;
    if (isPWA) {
      return 'pwa';
    }
  }

  // Fallback to in-memory (for testing)
  return 'memory';
}

// ============================================================================
// Chrome Platform Adapter
// ============================================================================

class ChromePlatformAdapter implements PlatformAPI {
  // Storage implementation
  private getStorageArea(area: StorageArea = 'local'): chrome.storage.StorageArea | null {
    if (typeof chrome === 'undefined' || !chrome.storage) {
      return null;
    }
    
    if (area === 'sync' && chrome.storage.sync) {
      return chrome.storage.sync;
    }
    
    return chrome.storage.local;
  }

  storage = {
    get: async (keys?: string | string[] | Record<string, any> | null, area: StorageArea = 'local'): Promise<Record<string, any>> => {
      return new Promise((resolve, reject) => {
        const storageArea = this.getStorageArea(area);
        if (!storageArea) {
          reject(new Error('Chrome storage API not available'));
          return;
        }

        storageArea.get(keys || null, (result) => {
          const lastError = this.runtime.getLastError();
          if (lastError) {
            reject(new Error(lastError));
          } else {
            resolve(result);
          }
        });
      });
    },

    set: async (items: Record<string, any>, area: StorageArea = 'local'): Promise<void> => {
      return new Promise((resolve, reject) => {
        const storageArea = this.getStorageArea(area);
        if (!storageArea) {
          reject(new Error('Chrome storage API not available'));
          return;
        }

        storageArea.set(items, () => {
          const lastError = this.runtime.getLastError();
          if (lastError) {
            reject(new Error(lastError));
          } else {
            resolve();
          }
        });
      });
    },

    remove: async (keys: string | string[], area: StorageArea = 'local'): Promise<void> => {
      return new Promise((resolve, reject) => {
        const storageArea = this.getStorageArea(area);
        if (!storageArea) {
          reject(new Error('Chrome storage API not available'));
          return;
        }

        storageArea.remove(keys, () => {
          const lastError = this.runtime.getLastError();
          if (lastError) {
            reject(new Error(lastError));
          } else {
            resolve();
          }
        });
      });
    },

    clear: async (area: StorageArea = 'local'): Promise<void> => {
      return new Promise((resolve, reject) => {
        const storageArea = this.getStorageArea(area);
        if (!storageArea) {
          reject(new Error('Chrome storage API not available'));
          return;
        }

        storageArea.clear(() => {
          const lastError = this.runtime.getLastError();
          if (lastError) {
            reject(new Error(lastError));
          } else {
            resolve();
          }
        });
      });
    },

    onChanged: (listener: StorageChangeListener, area?: StorageArea): (() => void) => {
      if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.onChanged) {
        return () => {}; // No-op if not available
      }

      const wrappedListener = (changes: Record<string, chrome.storage.StorageChange>, areaName: string) => {
        // If area is specified, only listen to that area
        if (area && areaName !== area) {
          return;
        }

        // Convert chrome.storage.StorageChange to our format
        const convertedChanges: Record<string, { oldValue?: any; newValue?: any }> = {};
        for (const key in changes) {
          convertedChanges[key] = {
            oldValue: changes[key].oldValue,
            newValue: changes[key].newValue,
          };
        }
        listener(convertedChanges);
      };

      chrome.storage.onChanged.addListener(wrappedListener);

      return () => {
        chrome.storage.onChanged.removeListener(wrappedListener);
      };
    },

    isSyncAvailable: (): boolean => {
      return typeof chrome !== 'undefined' && chrome.storage && !!chrome.storage.sync;
    }
  };

  // Runtime implementation
  runtime = {
    getURL: (path: string): string => {
      if (typeof chrome === 'undefined' || !chrome.runtime) {
        throw new Error('Chrome runtime API not available');
      }
      return chrome.runtime.getURL(path);
    },
    
    onInstalled: (listener: (details: { reason: string; previousVersion?: string }) => void): (() => void) => {
      if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.onInstalled) {
        return () => {}; // No-op if not available
      }
      
      chrome.runtime.onInstalled.addListener(listener);
      return () => {
        chrome.runtime.onInstalled.removeListener(listener);
      };
    },
    
    onStartup: (listener: () => void): (() => void) => {
      if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.onStartup) {
        return () => {}; // No-op if not available
      }
      
      chrome.runtime.onStartup.addListener(listener);
      return () => {
        chrome.runtime.onStartup.removeListener(listener);
      };
    },
    
    getLastError: (): string | undefined => {
      if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.lastError) {
        return undefined;
      }
      return chrome.runtime.lastError.message;
    }
  };
  
  // Tabs implementation
  tabs = {
    create: (createProperties: TabCreateProperties): Promise<void> => {
      return new Promise((resolve, reject) => {
        if (typeof chrome === 'undefined' || !chrome.tabs) {
          reject(new Error('Chrome tabs API not available'));
          return;
        }
        
        chrome.tabs.create(createProperties, () => {
          const lastError = this.runtime.getLastError();
          if (lastError) {
            reject(new Error(lastError));
          } else {
            resolve();
          }
        });
      });
    }
  };
  
  // Action implementation
  action = {
    onClicked: (listener: () => void): (() => void) => {
      if (typeof chrome === 'undefined' || !chrome.action || !chrome.action.onClicked) {
        return () => {}; // No-op if not available
      }
      
      chrome.action.onClicked.addListener(listener);
      return () => {
        chrome.action.onClicked.removeListener(listener);
      };
    }
  };

  // Permissions implementation
  permissions = {
    contains: async (permissions: { origins?: string[] }): Promise<boolean> => {
      if (typeof chrome === 'undefined' || !chrome.permissions) {
        return false;
      }
      
      return new Promise((resolve) => {
        chrome.permissions.contains(permissions, (result) => {
          resolve(result);
        });
      });
    },

    request: async (permissions: { origins?: string[] }): Promise<boolean> => {
      if (typeof chrome === 'undefined' || !chrome.permissions) {
        return false;
      }
      
      return new Promise((resolve) => {
        chrome.permissions.request(permissions, (granted) => {
          resolve(granted);
        });
      });
    },

    getAll: async (): Promise<{ origins?: string[] }> => {
      if (typeof chrome === 'undefined' || !chrome.permissions) {
        return {};
      }
      
      return new Promise((resolve) => {
        chrome.permissions.getAll((permissions) => {
          resolve(permissions);
        });
      });
    },

    remove: async (permissions: { origins?: string[] }): Promise<boolean> => {
      if (typeof chrome === 'undefined' || !chrome.permissions) {
        return false;
      }
      
      return new Promise((resolve) => {
        chrome.permissions.remove(permissions, (removed) => {
          resolve(removed);
        });
      });
    }
  };
}

// ============================================================================
// Firefox Platform Adapter
// ============================================================================

class FirefoxPlatformAdapter implements PlatformAPI {
  private browserAPI: any;
  
  constructor() {
    // Priority order:
    // 1. Native Firefox browser API (available globally in Firefox)
    // 2. webextension-polyfill (for Chrome with polyfill or Firefox fallback)
    
    // Check for native Firefox browser API first (available globally, not on window)
    if (typeof browser !== 'undefined' && browser.runtime) {
      this.browserAPI = browser;
      return;
    }
    
    // Check window.browser (some contexts)
    if (typeof window !== 'undefined' && (window as any).browser && (window as any).browser.runtime) {
      this.browserAPI = (window as any).browser;
      return;
    }
    
    // Fallback to webextension-polyfill
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const polyfill = require('webextension-polyfill');
      if (polyfill && polyfill.runtime) {
        this.browserAPI = polyfill;
        return;
      }
    } catch (e) {
      // Polyfill not available, will throw error when used
    }
    
    // If we get here, browser API is not available
    console.warn('Firefox platform adapter: browser API not available');
  }

  // Storage implementation
  private getStorageArea(area: StorageArea = 'local'): any {
    if (!this.browserAPI || !this.browserAPI.storage) {
      return null;
    }
    
    // Firefox only supports local storage
    if (area === 'sync') {
      console.warn('Firefox does not support sync storage, falling back to local');
    }
    
    return this.browserAPI.storage.local;
  }

  storage = {
    get: async (keys?: string | string[] | Record<string, any> | null, area: StorageArea = 'local'): Promise<Record<string, any>> => {
      const storageArea = this.getStorageArea(area);
      if (!storageArea) {
        throw new Error('Browser storage API not available');
      }
      return await storageArea.get(keys || null);
    },

    set: async (items: Record<string, any>, area: StorageArea = 'local'): Promise<void> => {
      const storageArea = this.getStorageArea(area);
      if (!storageArea) {
        throw new Error('Browser storage API not available');
      }
      await storageArea.set(items);
    },

    remove: async (keys: string | string[], area: StorageArea = 'local'): Promise<void> => {
      const storageArea = this.getStorageArea(area);
      if (!storageArea) {
        throw new Error('Browser storage API not available');
      }
      await storageArea.remove(keys);
    },

    clear: async (area: StorageArea = 'local'): Promise<void> => {
      const storageArea = this.getStorageArea(area);
      if (!storageArea) {
        throw new Error('Browser storage API not available');
      }
      await storageArea.clear();
    },

    onChanged: (listener: StorageChangeListener, area?: StorageArea): (() => void) => {
      if (!this.browserAPI || !this.browserAPI.storage || !this.browserAPI.storage.onChanged) {
        return () => {}; // No-op if not available
      }

      const wrappedListener = (changes: Record<string, any>, areaName: string) => {
        // If area is specified, only listen to that area
        if (area && areaName !== area) {
          return;
        }
        
        // Firefox only has local storage
        if (areaName === 'local' || !area) {
          listener(changes);
        }
      };

      this.browserAPI.storage.onChanged.addListener(wrappedListener);

      return () => {
        this.browserAPI.storage.onChanged.removeListener(wrappedListener);
      };
    },

    isSyncAvailable: (): boolean => {
      // Firefox does not support sync storage
      return false;
    }
  };

  // Runtime implementation
  runtime = {
    getURL: (path: string): string => {
      if (!this.browserAPI || !this.browserAPI.runtime) {
        throw new Error('Browser runtime API not available');
      }
      return this.browserAPI.runtime.getURL(path);
    },
    
    onInstalled: (listener: (details: { reason: string; previousVersion?: string }) => void): (() => void) => {
      if (!this.browserAPI || !this.browserAPI.runtime || !this.browserAPI.runtime.onInstalled) {
        return () => {}; // No-op if not available
      }
      
      this.browserAPI.runtime.onInstalled.addListener(listener);
      return () => {
        this.browserAPI.runtime.onInstalled.removeListener(listener);
      };
    },
    
    onStartup: (listener: () => void): (() => void) => {
      if (!this.browserAPI || !this.browserAPI.runtime || !this.browserAPI.runtime.onStartup) {
        return () => {}; // No-op if not available
      }
      
      this.browserAPI.runtime.onStartup.addListener(listener);
      return () => {
        this.browserAPI.runtime.onStartup.removeListener(listener);
      };
    },
    
    getLastError: (): string | undefined => {
      // Firefox doesn't have lastError like Chrome
      return undefined;
    }
  };
  
  // Tabs implementation
  tabs = {
    create: async (createProperties: TabCreateProperties): Promise<void> => {
      if (!this.browserAPI || !this.browserAPI.tabs) {
        throw new Error('Browser tabs API not available');
      }
      await this.browserAPI.tabs.create(createProperties);
    }
  };
  
  // Action implementation
  action = {
    onClicked: (listener: () => void): (() => void) => {
      // Firefox uses browserAction instead of action
      const actionAPI = this.browserAPI?.browserAction || this.browserAPI?.action;
      
      if (!actionAPI || !actionAPI.onClicked) {
        return () => {}; // No-op if not available
      }
      
      actionAPI.onClicked.addListener(listener);
      return () => {
        actionAPI.onClicked.removeListener(listener);
      };
    }
  };

  // Permissions implementation
  permissions = {
    contains: async (permissions: { origins?: string[] }): Promise<boolean> => {
      if (!this.browserAPI || !this.browserAPI.permissions) {
        return false;
      }
      
      return await this.browserAPI.permissions.contains(permissions);
    },

    request: async (permissions: { origins?: string[] }): Promise<boolean> => {
      if (!this.browserAPI || !this.browserAPI.permissions) {
        return false;
      }
      
      return await this.browserAPI.permissions.request(permissions);
    },

    getAll: async (): Promise<{ origins?: string[] }> => {
      if (!this.browserAPI || !this.browserAPI.permissions) {
        return {};
      }
      
      return await this.browserAPI.permissions.getAll();
    },

    remove: async (permissions: { origins?: string[] }): Promise<boolean> => {
      if (!this.browserAPI || !this.browserAPI.permissions) {
        return false;
      }
      
      return await this.browserAPI.permissions.remove(permissions);
    }
  };
}

// ============================================================================
// Tauri Platform Adapter (for future desktop app)
// ============================================================================

class TauriPlatformAdapter implements PlatformAPI {
  // Storage implementation (placeholder)
  storage = {
    get: async (): Promise<Record<string, any>> => {
      console.warn('Tauri storage adapter not yet implemented, using in-memory storage');
      return {};
    },

    set: async (): Promise<void> => {
      console.warn('Tauri storage adapter not yet implemented, using in-memory storage');
    },

    remove: async (): Promise<void> => {
      console.warn('Tauri storage adapter not yet implemented, using in-memory storage');
    },

    clear: async (): Promise<void> => {
      console.warn('Tauri storage adapter not yet implemented, using in-memory storage');
    },

    onChanged: (): (() => void) => {
      // TODO: Implement Tauri event system
      return () => {};
    },

    isSyncAvailable: (): boolean => {
      return false;
    }
  };

  // Runtime implementation (placeholder)
  runtime = {
    getURL: (path: string): string => {
      // TODO: Implement Tauri URL resolution
      console.warn('Tauri runtime.getURL not yet implemented');
      return path;
    },
    
    onInstalled: (): (() => void) => {
      // TODO: Implement Tauri event system
      return () => {};
    },
    
    onStartup: (): (() => void) => {
      // TODO: Implement Tauri event system
      return () => {};
    },
    
    getLastError: (): string | undefined => {
      return undefined;
    }
  };
  
  // Tabs implementation (placeholder)
  tabs = {
    create: async (createProperties: TabCreateProperties): Promise<void> => {
      // TODO: Implement Tauri window/tab management
      console.warn('Tauri tabs.create not yet implemented');
      if (createProperties.url) {
        // Could use Tauri's open URL command
        console.log('Would open:', createProperties.url);
      }
    }
  };
  
  // Action implementation (placeholder)
  action = {
    onClicked: (): (() => void) => {
      // TODO: Implement Tauri event system
      return () => {};
    }
  };
}

// ============================================================================
// PWA Platform Adapter (for Progressive Web App)
// ============================================================================

class PWAPlatformAdapter implements PlatformAPI {
  private storageListeners: Set<{ listener: StorageChangeListener; area?: StorageArea }> = new Set();

  // Helper to get localStorage key prefix
  private getStoragePrefix(area: StorageArea = 'local'): string {
    return area === 'sync' ? 'pingpong_sync_' : 'pingpong_local_';
  }

  // Helper to notify listeners about changes
  private notifyListeners(changes: Record<string, { oldValue?: any; newValue?: any }>, area: StorageArea): void {
    this.storageListeners.forEach(({ listener, area: listenerArea }) => {
      if (!listenerArea || listenerArea === area) {
        listener(changes);
      }
    });
  }

  // Storage implementation using localStorage
  storage = {
    get: async (keys?: string | string[] | Record<string, any> | null, area: StorageArea = 'local'): Promise<Record<string, any>> => {
      const prefix = this.getStoragePrefix(area);
      
      if (!keys) {
        // Get all items for this storage area
        const result: Record<string, any> = {};
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith(prefix)) {
            const cleanKey = key.replace(prefix, '');
            const value = localStorage.getItem(key);
            if (value !== null) {
              try {
                result[cleanKey] = JSON.parse(value);
              } catch {
                result[cleanKey] = value;
              }
            }
          }
        }
        return result;
      }

      if (typeof keys === 'string') {
        const value = localStorage.getItem(prefix + keys);
        if (value !== null) {
          try {
            return { [keys]: JSON.parse(value) };
          } catch {
            return { [keys]: value };
          }
        }
        return {};
      }

      if (Array.isArray(keys)) {
        const result: Record<string, any> = {};
        keys.forEach(key => {
          const value = localStorage.getItem(prefix + key);
          if (value !== null) {
            try {
              result[key] = JSON.parse(value);
            } catch {
              result[key] = value;
            }
          }
        });
        return result;
      }

      // Object with defaults
      const result: Record<string, any> = {};
      for (const key in keys) {
        const value = localStorage.getItem(prefix + key);
        if (value !== null) {
          try {
            result[key] = JSON.parse(value);
          } catch {
            result[key] = value;
          }
        } else {
          result[key] = keys[key]; // Use default value
        }
      }
      return result;
    },

    set: async (items: Record<string, any>, area: StorageArea = 'local'): Promise<void> => {
      const prefix = this.getStoragePrefix(area);
      const changes: Record<string, { oldValue?: any; newValue?: any }> = {};
      
      for (const key in items) {
        const fullKey = prefix + key;
        const oldValue = localStorage.getItem(fullKey);
        const newValue = items[key];
        
        changes[key] = {
          oldValue: oldValue !== null ? JSON.parse(oldValue) : undefined,
          newValue: newValue,
        };
        
        localStorage.setItem(fullKey, JSON.stringify(newValue));
      }

      // Notify listeners
      this.notifyListeners(changes, area);
    },

    remove: async (keys: string | string[], area: StorageArea = 'local'): Promise<void> => {
      const prefix = this.getStoragePrefix(area);
      const keysToRemove = Array.isArray(keys) ? keys : [keys];
      const changes: Record<string, { oldValue?: any; newValue?: any }> = {};

      keysToRemove.forEach(key => {
        const fullKey = prefix + key;
        const oldValue = localStorage.getItem(fullKey);
        
        if (oldValue !== null) {
          changes[key] = {
            oldValue: JSON.parse(oldValue),
            newValue: undefined,
          };
          localStorage.removeItem(fullKey);
        }
      });

      // Notify listeners
      this.notifyListeners(changes, area);
    },

    clear: async (area: StorageArea = 'local'): Promise<void> => {
      const prefix = this.getStoragePrefix(area);
      const changes: Record<string, { oldValue?: any; newValue?: any }> = {};
      
      // Find all keys for this area
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(prefix)) {
          keysToRemove.push(key);
        }
      }

      // Remove all keys and track changes
      keysToRemove.forEach(fullKey => {
        const cleanKey = fullKey.replace(prefix, '');
        const oldValue = localStorage.getItem(fullKey);
        
        if (oldValue !== null) {
          changes[cleanKey] = {
            oldValue: JSON.parse(oldValue),
            newValue: undefined,
          };
        }
        
        localStorage.removeItem(fullKey);
      });

      // Notify listeners
      this.notifyListeners(changes, area);
    },

    onChanged: (listener: StorageChangeListener, area?: StorageArea): (() => void) => {
      this.storageListeners.add({ listener, area });
      return () => {
        this.storageListeners.delete({ listener, area });
      };
    },

    isSyncAvailable: (): boolean => {
      // PWA can simulate sync storage using localStorage
      return true;
    }
  };

  // Runtime implementation
  runtime = {
    getURL: (path: string): string => {
      // In PWA mode, paths are relative to the web app root
      const baseUrl = window.location.origin;
      return `${baseUrl}/${path.replace(/^\//, '')}`;
    },
    
    onInstalled: (): (() => void) => {
      // PWA doesn't have install events in the same way
      // Could use service worker install event if needed
      return () => {};
    },
    
    onStartup: (): (() => void) => {
      // PWA doesn't have startup events
      return () => {};
    },
    
    getLastError: (): string | undefined => {
      return undefined;
    }
  };
  
  // Tabs implementation
  tabs = {
    create: async (createProperties: TabCreateProperties): Promise<void> => {
      // In PWA, open in new window/tab using window.open
      if (createProperties.url) {
        window.open(createProperties.url, '_blank');
      }
    }
  };
  
  // Action implementation
  action = {
    onClicked: (): (() => void) => {
      // PWA doesn't have browser action clicks
      // This would be handled by UI buttons instead
      return () => {};
    }
  };
}

// ============================================================================
// In-Memory Platform Adapter (for testing/fallback)
// ============================================================================

class InMemoryPlatformAdapter implements PlatformAPI {
  private localStorage: Record<string, any> = {};
  private syncStorage: Record<string, any> = {};
  private storageListeners: Set<{ listener: StorageChangeListener; area?: StorageArea }> = new Set();

  private getStorage(area: StorageArea = 'local'): Record<string, any> {
    return area === 'sync' ? this.syncStorage : this.localStorage;
  }

  // Storage implementation
  storage = {
    get: async (keys?: string | string[] | Record<string, any> | null, area: StorageArea = 'local'): Promise<Record<string, any>> => {
      const storage = this.getStorage(area);
      
      if (!keys) {
        return { ...storage };
      }

      if (typeof keys === 'string') {
        return { [keys]: storage[keys] };
      }

      if (Array.isArray(keys)) {
        const result: Record<string, any> = {};
        keys.forEach(key => {
          result[key] = storage[key];
        });
        return result;
      }

      // Object with defaults
      const result: Record<string, any> = {};
      for (const key in keys) {
        result[key] = storage[key] !== undefined ? storage[key] : keys[key];
      }
      return result;
    },

    set: async (items: Record<string, any>, area: StorageArea = 'local'): Promise<void> => {
      const storage = this.getStorage(area);
      const changes: Record<string, { oldValue?: any; newValue?: any }> = {};
      
      for (const key in items) {
        changes[key] = {
          oldValue: storage[key],
          newValue: items[key],
        };
        storage[key] = items[key];
      }

      // Notify listeners
      this.storageListeners.forEach(({ listener, area: listenerArea }) => {
        if (!listenerArea || listenerArea === area) {
          listener(changes);
        }
      });
    },

    remove: async (keys: string | string[], area: StorageArea = 'local'): Promise<void> => {
      const storage = this.getStorage(area);
      const keysToRemove = Array.isArray(keys) ? keys : [keys];
      const changes: Record<string, { oldValue?: any; newValue?: any }> = {};

      keysToRemove.forEach(key => {
        if (key in storage) {
          changes[key] = {
            oldValue: storage[key],
            newValue: undefined,
          };
          delete storage[key];
        }
      });

      // Notify listeners
      this.storageListeners.forEach(({ listener, area: listenerArea }) => {
        if (!listenerArea || listenerArea === area) {
          listener(changes);
        }
      });
    },

    clear: async (area: StorageArea = 'local'): Promise<void> => {
      const storage = this.getStorage(area);
      const changes: Record<string, { oldValue?: any; newValue?: any }> = {};
      
      for (const key in storage) {
        changes[key] = {
          oldValue: storage[key],
          newValue: undefined,
        };
      }

      Object.keys(storage).forEach(key => delete storage[key]);

      // Notify listeners
      this.storageListeners.forEach(({ listener, area: listenerArea }) => {
        if (!listenerArea || listenerArea === area) {
          listener(changes);
        }
      });
    },

    onChanged: (listener: StorageChangeListener, area?: StorageArea): (() => void) => {
      this.storageListeners.add({ listener, area });
      return () => {
        this.storageListeners.delete({ listener, area });
      };
    },

    isSyncAvailable: (): boolean => {
      return true; // In-memory supports both
    }
  };

  // Runtime implementation (minimal)
  runtime = {
    getURL: (path: string): string => {
      return path; // In-memory just returns the path
    },
    
    onInstalled: (): (() => void) => {
      return () => {};
    },
    
    onStartup: (): (() => void) => {
      return () => {};
    },
    
    getLastError: (): string | undefined => {
      return undefined;
    }
  };
  
  // Tabs implementation (minimal)
  tabs = {
    create: async (createProperties: TabCreateProperties): Promise<void> => {
      console.warn('In-memory adapter: tabs.create not implemented');
      if (createProperties.url) {
        console.log('Would open:', createProperties.url);
      }
    }
  };
  
  // Action implementation (minimal)
  action = {
    onClicked: (): (() => void) => {
      return () => {};
    }
  };
}

// ============================================================================
// Platform Adapter Factory
// ============================================================================

function getPlatformAdapter(): PlatformAPI {
  const platform = detectPlatform();

  switch (platform) {
    case 'chrome':
      return new ChromePlatformAdapter();
    case 'firefox':
      return new FirefoxPlatformAdapter();
    case 'tauri':
      return new TauriPlatformAdapter();
    case 'pwa':
      return new PWAPlatformAdapter();
    case 'memory':
    default:
      return new InMemoryPlatformAdapter();
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

let platformAPIInstance: PlatformAPI | null = null;

/**
 * Get the platform API instance (singleton)
 */
export function getPlatformAPI(): PlatformAPI {
  if (!platformAPIInstance) {
    platformAPIInstance = getPlatformAdapter();
  }
  return platformAPIInstance;
}

/**
 * Reset platform API instance (useful for testing)
 */
export function resetPlatformAPI(): void {
  platformAPIInstance = null;
}

// Export the platform API instance as default
const platformAPI = getPlatformAPI();
export default platformAPI;

