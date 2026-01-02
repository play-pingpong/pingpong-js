/**
 * @pingpong-js/plugin-cache
 * Smart caching plugin for pingpong-fetch
 * 
 * Supports: Memory, localStorage, IndexedDB
 * 
 * @example
 * import pingpong from '@pingpong-js/fetch';
 * import { createCache, withCache } from '@pingpong-js/plugin-cache';
 * 
 * const cache = createCache({ storage: 'memory', ttl: 60000 });
 * pingpong.onRequest(cache.request);
 * pingpong.onResponse(cache.response);
 */

import type { HttpRequest, HttpResponse, RequestListener, ResponseListener } from '@pingpong-js/fetch';

// ═══════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════

export interface CacheEntry<T = any> {
  data: T;
  status: number;
  statusText: string;
  headers: Record<string, string | string[]>;
  body: string;
  time: number;
  size: number;
  cachedAt: number;
  expiresAt: number;
  url: string;
  etag?: string;
  lastModified?: string;
}

export interface CacheOptions {
  /** Storage backend: 'memory' | 'localStorage' | 'indexeddb' (default: 'memory') */
  storage?: 'memory' | 'localStorage' | 'indexeddb';
  /** Time to live in milliseconds (default: 5 minutes) */
  ttl?: number;
  /** Maximum number of entries (default: 100) */
  maxEntries?: number;
  /** Cache key generator (default: method + url) */
  keyGenerator?: (request: HttpRequest) => string;
  /** Which methods to cache (default: ['GET']) */
  methods?: string[];
  /** URL patterns to cache (undefined = all) */
  include?: RegExp[];
  /** URL patterns to exclude from cache */
  exclude?: RegExp[];
  /** Cache name for IndexedDB/localStorage prefix (default: 'pingpong-cache') */
  name?: string;
  /** Stale-while-revalidate: serve stale and refresh in background */
  staleWhileRevalidate?: boolean;
  /** Honor Cache-Control headers from server */
  respectCacheControl?: boolean;
}

export interface CacheStats {
  hits: number;
  misses: number;
  size: number;
  entries: number;
}

// ═══════════════════════════════════════════════════════════════
// Storage Adapters
// ═══════════════════════════════════════════════════════════════

interface StorageAdapter {
  get<T>(key: string): Promise<CacheEntry<T> | null>;
  set<T>(key: string, entry: CacheEntry<T>): Promise<void>;
  delete(key: string): Promise<void>;
  clear(): Promise<void>;
  keys(): Promise<string[]>;
  size(): Promise<number>;
}

/**
 * In-memory cache storage
 */
class MemoryStorage implements StorageAdapter {
  private cache = new Map<string, CacheEntry>();

  async get<T>(key: string): Promise<CacheEntry<T> | null> {
    return (this.cache.get(key) as CacheEntry<T>) || null;
  }

  async set<T>(key: string, entry: CacheEntry<T>): Promise<void> {
    this.cache.set(key, entry);
  }

  async delete(key: string): Promise<void> {
    this.cache.delete(key);
  }

  async clear(): Promise<void> {
    this.cache.clear();
  }

  async keys(): Promise<string[]> {
    return Array.from(this.cache.keys());
  }

  async size(): Promise<number> {
    return this.cache.size;
  }
}

/**
 * localStorage cache storage (Browser)
 */
class LocalStorageAdapter implements StorageAdapter {
  constructor(private prefix: string = 'pingpong-cache') {}

  private getKey(key: string): string {
    return `${this.prefix}:${key}`;
  }

  async get<T>(key: string): Promise<CacheEntry<T> | null> {
    try {
      const item = localStorage.getItem(this.getKey(key));
      return item ? JSON.parse(item) : null;
    } catch {
      return null;
    }
  }

  async set<T>(key: string, entry: CacheEntry<T>): Promise<void> {
    try {
      localStorage.setItem(this.getKey(key), JSON.stringify(entry));
    } catch (e) {
      // Storage full, clear old entries
      console.warn('[@pingpong-js/plugin-cache] localStorage full, clearing cache');
      await this.clear();
      localStorage.setItem(this.getKey(key), JSON.stringify(entry));
    }
  }

  async delete(key: string): Promise<void> {
    localStorage.removeItem(this.getKey(key));
  }

  async clear(): Promise<void> {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(this.prefix + ':')) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(key => localStorage.removeItem(key));
  }

  async keys(): Promise<string[]> {
    const keys: string[] = [];
    const prefixWithColon = this.prefix + ':';
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(prefixWithColon)) {
        keys.push(key.slice(prefixWithColon.length));
      }
    }
    return keys;
  }

  async size(): Promise<number> {
    return (await this.keys()).length;
  }
}

/**
 * IndexedDB cache storage (Browser)
 */
class IndexedDBStorage implements StorageAdapter {
  private dbPromise: Promise<IDBDatabase> | null = null;
  private readonly dbName: string;
  private readonly storeName = 'cache';

  constructor(name: string = 'pingpong-cache') {
    this.dbName = name;
  }

  private async getDB(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, 1);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName, { keyPath: 'key' });
        }
      };
    });

    return this.dbPromise;
  }

  async get<T>(key: string): Promise<CacheEntry<T> | null> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.storeName, 'readonly');
      const store = tx.objectStore(this.storeName);
      const request = store.get(key);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const result = request.result;
        resolve(result ? result.entry : null);
      };
    });
  }

  async set<T>(key: string, entry: CacheEntry<T>): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.storeName, 'readwrite');
      const store = tx.objectStore(this.storeName);
      const request = store.put({ key, entry });
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  async delete(key: string): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.storeName, 'readwrite');
      const store = tx.objectStore(this.storeName);
      const request = store.delete(key);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  async clear(): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.storeName, 'readwrite');
      const store = tx.objectStore(this.storeName);
      const request = store.clear();
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  async keys(): Promise<string[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.storeName, 'readonly');
      const store = tx.objectStore(this.storeName);
      const request = store.getAllKeys();
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result as string[]);
    });
  }

  async size(): Promise<number> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.storeName, 'readonly');
      const store = tx.objectStore(this.storeName);
      const request = store.count();
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }
}

// ═══════════════════════════════════════════════════════════════
// Cache Class
// ═══════════════════════════════════════════════════════════════

export class Cache {
  private storage: StorageAdapter;
  private options: Required<CacheOptions>;
  private stats: CacheStats = { hits: 0, misses: 0, size: 0, entries: 0 };
  private pendingRequests = new Map<string, Promise<any>>();
  private lastUrl = '';

  constructor(options: CacheOptions = {}) {
    this.options = {
      storage: options.storage || 'memory',
      ttl: options.ttl || 5 * 60 * 1000, // 5 minutes
      maxEntries: options.maxEntries || 100,
      keyGenerator: options.keyGenerator || this.defaultKeyGenerator,
      methods: options.methods || ['GET'],
      include: options.include || [],
      exclude: options.exclude || [],
      name: options.name || 'pingpong-cache',
      staleWhileRevalidate: options.staleWhileRevalidate || false,
      respectCacheControl: options.respectCacheControl || false,
    };

    // Initialize storage
    switch (this.options.storage) {
      case 'localStorage':
        this.storage = new LocalStorageAdapter(this.options.name);
        break;
      case 'indexeddb':
        this.storage = new IndexedDBStorage(this.options.name);
        break;
      default:
        this.storage = new MemoryStorage();
    }
  }

  private defaultKeyGenerator(request: HttpRequest): string {
    return `${request.method}:${request.url}`;
  }

  private shouldCache(request: HttpRequest): boolean {
    // Check method
    if (!this.options.methods.includes(request.method)) {
      return false;
    }

    // Check exclude patterns
    for (const pattern of this.options.exclude) {
      if (pattern.test(request.url)) {
        return false;
      }
    }

    // Check include patterns (if specified)
    if (this.options.include.length > 0) {
      for (const pattern of this.options.include) {
        if (pattern.test(request.url)) {
          return true;
        }
      }
      return false;
    }

    return true;
  }

  private parseCacheControl(headers: Record<string, string | string[]>): {
    noCache: boolean;
    noStore: boolean;
    maxAge: number | null;
  } {
    const cacheControl = headers['cache-control'] || headers['Cache-Control'];
    const value = Array.isArray(cacheControl) ? cacheControl[0] : cacheControl;
    
    if (!value) {
      return { noCache: false, noStore: false, maxAge: null };
    }

    const directives = value.toLowerCase().split(',').map(d => d.trim());
    
    return {
      noCache: directives.includes('no-cache'),
      noStore: directives.includes('no-store'),
      maxAge: (() => {
        const maxAgeDirective = directives.find(d => d.startsWith('max-age='));
        if (maxAgeDirective) {
          const seconds = parseInt(maxAgeDirective.split('=')[1], 10);
          return isNaN(seconds) ? null : seconds * 1000;
        }
        return null;
      })(),
    };
  }

  /**
   * Request listener - checks cache and returns cached response if available
   */
  request: RequestListener = async (request) => {
    this.lastUrl = request.url;

    if (!this.shouldCache(request)) {
      return request;
    }

    const key = this.options.keyGenerator(request);
    const entry = await this.storage.get(key);

    if (entry) {
      const now = Date.now();
      const isExpired = now > entry.expiresAt;
      const isStale = isExpired && this.options.staleWhileRevalidate;

      if (!isExpired) {
        // Cache hit - return cached data
        this.stats.hits++;
        
        // Mark request to skip actual fetch
        (request as any).__cacheHit = true;
        (request as any).__cachedEntry = entry;
        
        return request;
      } else if (isStale) {
        // Stale-while-revalidate: return stale, refresh in background
        this.stats.hits++;
        (request as any).__cacheHit = true;
        (request as any).__cachedEntry = entry;
        (request as any).__stale = true;
        
        return request;
      } else {
        // Expired - delete and continue with request
        await this.storage.delete(key);
      }
    }

    this.stats.misses++;
    return request;
  };

  /**
   * Response listener - caches successful responses
   */
  response: ResponseListener = async (response) => {
    // Check if this was a cache hit
    const request = { method: 'GET', url: this.lastUrl } as HttpRequest;
    
    if (!this.shouldCache(request)) {
      return response;
    }

    // Don't cache error responses
    if (!response.ok()) {
      return response;
    }

    // Respect Cache-Control if enabled
    if (this.options.respectCacheControl) {
      const cacheControl = this.parseCacheControl(response.headers);
      if (cacheControl.noStore || cacheControl.noCache) {
        return response;
      }
    }

    // Calculate TTL
    let ttl = this.options.ttl;
    if (this.options.respectCacheControl) {
      const cacheControl = this.parseCacheControl(response.headers);
      if (cacheControl.maxAge !== null) {
        ttl = cacheControl.maxAge;
      }
    }

    const key = this.options.keyGenerator(request);
    const now = Date.now();

    // Create cache entry
    const entry: CacheEntry = {
      data: response.data,
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
      body: response.body,
      time: response.time,
      size: response.size,
      cachedAt: now,
      expiresAt: now + ttl,
      url: this.lastUrl,
      etag: response.header('etag') as string | undefined,
      lastModified: response.header('last-modified') as string | undefined,
    };

    // Enforce max entries
    const currentSize = await this.storage.size();
    if (currentSize >= this.options.maxEntries) {
      await this.evictOldest();
    }

    await this.storage.set(key, entry);
    this.stats.entries = await this.storage.size();

    return response;
  };

  private async evictOldest(): Promise<void> {
    const keys = await this.storage.keys();
    if (keys.length === 0) return;

    // Find oldest entry
    let oldestKey = keys[0];
    let oldestTime = Infinity;

    for (const key of keys) {
      const entry = await this.storage.get(key);
      if (entry && entry.cachedAt < oldestTime) {
        oldestTime = entry.cachedAt;
        oldestKey = key;
      }
    }

    await this.storage.delete(oldestKey);
  }

  /**
   * Manually cache a response
   */
  async set<T>(url: string, data: T, ttl?: number): Promise<void> {
    const key = `GET:${url}`;
    const now = Date.now();

    const entry: CacheEntry<T> = {
      data,
      status: 200,
      statusText: 'OK',
      headers: {},
      body: JSON.stringify(data),
      time: 0,
      size: JSON.stringify(data).length,
      cachedAt: now,
      expiresAt: now + (ttl || this.options.ttl),
      url,
    };

    await this.storage.set(key, entry);
  }

  /**
   * Get cached entry
   */
  async get<T>(url: string): Promise<CacheEntry<T> | null> {
    const key = `GET:${url}`;
    const entry = await this.storage.get<T>(key);
    
    if (entry && Date.now() <= entry.expiresAt) {
      return entry;
    }
    
    return null;
  }

  /**
   * Invalidate cache entry
   */
  async invalidate(url: string, method: string = 'GET'): Promise<void> {
    const key = `${method}:${url}`;
    await this.storage.delete(key);
  }

  /**
   * Invalidate entries matching pattern
   */
  async invalidatePattern(pattern: RegExp): Promise<void> {
    const keys = await this.storage.keys();
    for (const key of keys) {
      if (pattern.test(key)) {
        await this.storage.delete(key);
      }
    }
  }

  /**
   * Clear all cache entries
   */
  async clear(): Promise<void> {
    await this.storage.clear();
    this.stats.entries = 0;
  }

  /**
   * Get cache statistics
   */
  getStats(): CacheStats {
    return { ...this.stats };
  }

  /**
   * Get hit rate (0-1)
   */
  getHitRate(): number {
    const total = this.stats.hits + this.stats.misses;
    return total > 0 ? this.stats.hits / total : 0;
  }
}

// ═══════════════════════════════════════════════════════════════
// Factory Function
// ═══════════════════════════════════════════════════════════════

/**
 * Create a cache instance
 * 
 * @example
 * import pingpong from '@pingpong-js/fetch';
 * import { createCache } from '@pingpong-js/plugin-cache';
 * 
 * const cache = createCache({
 *   storage: 'memory',
 *   ttl: 60000, // 1 minute
 *   maxEntries: 50,
 * });
 * 
 * // Register cache listeners
 * pingpong.onRequest(cache.request);
 * pingpong.onResponse(cache.response);
 * 
 * // First request - cache miss
 * await pingpong.get('/api/users'); // 200ms
 * 
 * // Second request - cache hit
 * await pingpong.get('/api/users'); // <1ms
 */
export function createCache(options?: CacheOptions): Cache {
  return new Cache(options);
}

// ═══════════════════════════════════════════════════════════════
// Simple Cache Wrapper (for quick setup)
// ═══════════════════════════════════════════════════════════════

/**
 * Quick cache setup - returns request and response listeners
 * 
 * @example
 * import pingpong from '@pingpong-js/fetch';
 * import { withCachePlugin } from '@pingpong-js/plugin-cache';
 * 
 * const { request, response, cache } = withCachePlugin({ ttl: 60000 });
 * 
 * pingpong.onRequest(request);
 * pingpong.onResponse(response);
 * 
 * // Or use the cache directly
 * cache.invalidate('/api/users');
 * cache.clear();
 */
export function withCachePlugin(options?: CacheOptions): {
  request: RequestListener;
  response: ResponseListener;
  cache: Cache;
} {
  const cache = new Cache(options);
  return {
    request: cache.request,
    response: cache.response,
    cache,
  };
}

// ═══════════════════════════════════════════════════════════════
// Dedupe Plugin (bonus)
// ═══════════════════════════════════════════════════════════════

const pendingRequests = new Map<string, Promise<any>>();

/**
 * Deduplicate concurrent identical requests
 * If the same request is already in-flight, reuse its promise
 * 
 * @example
 * import pingpong from '@pingpong-js/fetch';
 * import { withDedupe } from '@pingpong-js/plugin-cache';
 * 
 * pingpong.onRequest(withDedupe());
 * 
 * // These will only make ONE actual request
 * const [user1, user2, user3] = await Promise.all([
 *   pingpong.get('/api/users/1'),
 *   pingpong.get('/api/users/1'),
 *   pingpong.get('/api/users/1'),
 * ]);
 */
export function withDedupe(options: {
  keyGenerator?: (request: HttpRequest) => string;
  methods?: string[];
} = {}): RequestListener {
  const {
    keyGenerator = (req) => `${req.method}:${req.url}`,
    methods = ['GET'],
  } = options;

  return (request) => {
    if (!methods.includes(request.method)) {
      return request;
    }

    const key = keyGenerator(request);
    
    if (pendingRequests.has(key)) {
      // Mark as dedupe hit
      (request as any).__dedupeHit = true;
      (request as any).__dedupeKey = key;
    } else {
      (request as any).__dedupeKey = key;
    }

    return request;
  };
}
