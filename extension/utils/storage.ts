/**
 * Storage Abstraction Layer
 * 
 * Provides a unified storage interface that works across:
 * - Chrome Extension (chrome.storage.local and chrome.storage.sync)
 * - Firefox Extension (browser.storage.local)
 * - Tauri Desktop App (future)
 * - Other platforms
 */

// Declare browser global for Firefox
declare const browser: any;

export type StorageChangeListener = (changes: Record<string, { oldValue?: any; newValue?: any }>) => void;

export type StorageArea = 'local' | 'sync';

export interface StorageAdapter {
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
}

/**
 * Chrome Storage Adapter
 */
class ChromeStorageAdapter implements StorageAdapter {
  private getStorageArea(area: StorageArea = 'local'): chrome.storage.StorageArea | null {
    if (typeof chrome === 'undefined' || !chrome.storage) {
      return null;
    }
    
    if (area === 'sync' && chrome.storage.sync) {
      return chrome.storage.sync;
    }
    
    return chrome.storage.local;
  }

  async get(keys?: string | string[] | Record<string, any> | null, area: StorageArea = 'local'): Promise<Record<string, any>> {
    return new Promise((resolve, reject) => {
      const storageArea = this.getStorageArea(area);
      if (!storageArea) {
        reject(new Error('Chrome storage API not available'));
        return;
      }

      storageArea.get(keys || null, (result) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(result);
        }
      });
    });
  }

  async set(items: Record<string, any>, area: StorageArea = 'local'): Promise<void> {
    return new Promise((resolve, reject) => {
      const storageArea = this.getStorageArea(area);
      if (!storageArea) {
        reject(new Error('Chrome storage API not available'));
        return;
      }

      storageArea.set(items, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve();
        }
      });
    });
  }

  async remove(keys: string | string[], area: StorageArea = 'local'): Promise<void> {
    return new Promise((resolve, reject) => {
      const storageArea = this.getStorageArea(area);
      if (!storageArea) {
        reject(new Error('Chrome storage API not available'));
        return;
      }

      storageArea.remove(keys, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve();
        }
      });
    });
  }

  async clear(area: StorageArea = 'local'): Promise<void> {
    return new Promise((resolve, reject) => {
      const storageArea = this.getStorageArea(area);
      if (!storageArea) {
        reject(new Error('Chrome storage API not available'));
        return;
      }

      storageArea.clear(() => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve();
        }
      });
    });
  }

  onChanged(listener: StorageChangeListener, area?: StorageArea): () => void {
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
  }

  isSyncAvailable(): boolean {
    return typeof chrome !== 'undefined' && chrome.storage && !!chrome.storage.sync;
  }
}

/**
 * Firefox Storage Adapter (using native browser API or webextension-polyfill)
 */
class FirefoxStorageAdapter implements StorageAdapter {
  private browser: any;

  constructor() {
    // Priority order:
    // 1. Native Firefox browser API (available globally in Firefox)
    // 2. webextension-polyfill (for Chrome with polyfill or Firefox fallback)
    
    // Check for native Firefox browser API first (available globally, not on window)
    if (typeof browser !== 'undefined' && browser.storage) {
      this.browser = browser;
      return;
    }
    
    // Check window.browser (some contexts)
    if (typeof window !== 'undefined' && (window as any).browser && (window as any).browser.storage) {
      this.browser = (window as any).browser;
      return;
    }
    
    // Fallback to webextension-polyfill
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const polyfill = require('webextension-polyfill');
      if (polyfill && polyfill.storage) {
        this.browser = polyfill;
        return;
      }
    } catch (e) {
      // Polyfill not available, will throw error when used
    }
    
    // If we get here, browser API is not available
    console.warn('Firefox storage adapter: browser API not available');
  }

  private getStorageArea(area: StorageArea = 'local'): any {
    if (!this.browser || !this.browser.storage) {
      return null;
    }
    
    // Firefox only supports local storage
    if (area === 'sync') {
      console.warn('Firefox does not support sync storage, falling back to local');
    }
    
    return this.browser.storage.local;
  }

  async get(keys?: string | string[] | Record<string, any> | null, area: StorageArea = 'local'): Promise<Record<string, any>> {
    const storageArea = this.getStorageArea(area);
    if (!storageArea) {
      throw new Error('Browser storage API not available');
    }
    return await storageArea.get(keys || null);
  }

  async set(items: Record<string, any>, area: StorageArea = 'local'): Promise<void> {
    const storageArea = this.getStorageArea(area);
    if (!storageArea) {
      throw new Error('Browser storage API not available');
    }
    await storageArea.set(items);
  }

  async remove(keys: string | string[], area: StorageArea = 'local'): Promise<void> {
    const storageArea = this.getStorageArea(area);
    if (!storageArea) {
      throw new Error('Browser storage API not available');
    }
    await storageArea.remove(keys);
  }

  async clear(area: StorageArea = 'local'): Promise<void> {
    const storageArea = this.getStorageArea(area);
    if (!storageArea) {
      throw new Error('Browser storage API not available');
    }
    await storageArea.clear();
  }

  onChanged(listener: StorageChangeListener, area?: StorageArea): () => void {
    if (!this.browser || !this.browser.storage || !this.browser.storage.onChanged) {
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

    this.browser.storage.onChanged.addListener(wrappedListener);

    return () => {
      this.browser.storage.onChanged.removeListener(wrappedListener);
    };
  }

  isSyncAvailable(): boolean {
    // Firefox does not support sync storage
    return false;
  }
}

/**
 * Tauri Storage Adapter (for future desktop app)
 * This is a placeholder that will be implemented when migrating to Tauri
 */
class TauriStorageAdapter implements StorageAdapter {
  async get(keys?: string | string[] | Record<string, any> | null, area: StorageArea = 'local'): Promise<Record<string, any>> {
    // TODO: Implement Tauri storage using @tauri-apps/api/store or custom Rust commands
    // For now, use in-memory storage as fallback
    console.warn('Tauri storage adapter not yet implemented, using in-memory storage');
    return {};
  }

  async set(items: Record<string, any>, area: StorageArea = 'local'): Promise<void> {
    // TODO: Implement Tauri storage
    console.warn('Tauri storage adapter not yet implemented, using in-memory storage');
  }

  async remove(keys: string | string[], area: StorageArea = 'local'): Promise<void> {
    // TODO: Implement Tauri storage
    console.warn('Tauri storage adapter not yet implemented, using in-memory storage');
  }

  async clear(area: StorageArea = 'local'): Promise<void> {
    // TODO: Implement Tauri storage
    console.warn('Tauri storage adapter not yet implemented, using in-memory storage');
  }

  onChanged(listener: StorageChangeListener, area?: StorageArea): () => void {
    // TODO: Implement Tauri event system
    return () => {};
  }

  isSyncAvailable(): boolean {
    return false;
  }
}

/**
 * In-Memory Storage Adapter (for testing/fallback)
 */
class InMemoryStorageAdapter implements StorageAdapter {
  private localStorage: Record<string, any> = {};
  private syncStorage: Record<string, any> = {};
  private listeners: Set<{ listener: StorageChangeListener; area?: StorageArea }> = new Set();

  private getStorage(area: StorageArea = 'local'): Record<string, any> {
    return area === 'sync' ? this.syncStorage : this.localStorage;
  }

  async get(keys?: string | string[] | Record<string, any> | null, area: StorageArea = 'local'): Promise<Record<string, any>> {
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
  }

  async set(items: Record<string, any>, area: StorageArea = 'local'): Promise<void> {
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
    this.listeners.forEach(({ listener, area: listenerArea }) => {
      if (!listenerArea || listenerArea === area) {
        listener(changes);
      }
    });
  }

  async remove(keys: string | string[], area: StorageArea = 'local'): Promise<void> {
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
    this.listeners.forEach(({ listener, area: listenerArea }) => {
      if (!listenerArea || listenerArea === area) {
        listener(changes);
      }
    });
  }

  async clear(area: StorageArea = 'local'): Promise<void> {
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
    this.listeners.forEach(({ listener, area: listenerArea }) => {
      if (!listenerArea || listenerArea === area) {
        listener(changes);
      }
    });
  }

  onChanged(listener: StorageChangeListener, area?: StorageArea): () => void {
    this.listeners.add({ listener, area });
    return () => {
      this.listeners.delete({ listener, area });
    };
  }

  isSyncAvailable(): boolean {
    return true; // In-memory supports both
  }
}

/**
 * Platform Detection
 */
function detectPlatform(): 'chrome' | 'firefox' | 'tauri' | 'memory' {
  // Check for Tauri (highest priority for future migration)
  if (typeof window !== 'undefined' && (window as any).__TAURI__) {
    return 'tauri';
  }

  // Check for Chrome (has chrome.storage API)
  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
    return 'chrome';
  }

  // Check for Firefox (using webextension-polyfill or native browser API)
  try {
    // Check if browser API is available globally
    if (typeof browser !== 'undefined' && browser.storage) {
      return 'firefox';
    }
    
    // Try to import webextension-polyfill
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const browserPolyfill = require('webextension-polyfill');
    if (browserPolyfill && browserPolyfill.storage) {
      return 'firefox';
    }
  } catch (e) {
    // Not available, continue to fallback
  }

  // Fallback to in-memory (for testing)
  return 'memory';
}

/**
 * Get the appropriate storage adapter for the current platform
 */
function getStorageAdapter(): StorageAdapter {
  const platform = detectPlatform();

  switch (platform) {
    case 'chrome':
      return new ChromeStorageAdapter();
    case 'firefox':
      return new FirefoxStorageAdapter();
    case 'tauri':
      return new TauriStorageAdapter();
    case 'memory':
    default:
      return new InMemoryStorageAdapter();
  }
}

// Singleton storage instance
let storageInstance: StorageAdapter | null = null;

/**
 * Get the storage instance (singleton)
 */
export function getStorage(): StorageAdapter {
  if (!storageInstance) {
    storageInstance = getStorageAdapter();
  }
  return storageInstance;
}

/**
 * Reset storage instance (useful for testing)
 */
export function resetStorage(): void {
  storageInstance = null;
}

// Export the storage instance as default
const storage = getStorage();
export default storage;

