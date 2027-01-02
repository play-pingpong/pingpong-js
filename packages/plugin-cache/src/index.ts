import { createResponse } from '@pingpong-js/fetch';
import type { HttpHeaders, HttpRequest, HttpResponse, Middleware, Next } from '@pingpong-js/fetch';

export interface CacheEntry {
  method: string;
  url: string;
  status: number;
  statusText: string;
  headers: Record<string, string | string[]>;
  bytes: Uint8Array;
  /** Milliseconds since 1970 */
  cachedAt: number;
  expiresAt: number;
  /** Put there by `set`, not by a request */
  isSet?: boolean;
}

export interface CacheOptions {
  /** Default: 'memory' */
  storage?: 'memory' | 'localStorage' | 'indexeddb';
  /** Milliseconds an answer counts as fresh. Default: 5 minutes */
  ttl?: number;
  /** Default: 100. The oldest goes first. */
  maxEntries?: number;
  /** Requests with the same key get the same answer. By default these are the method, the address, the body and all headers. */
  keyGenerator?: (request: HttpRequest) => string;
  /** Default: ['GET'] */
  methods?: string[];
  /** Only these addresses */
  include?: RegExp[];
  exclude?: RegExp[];
  /** Name in localStorage or IndexedDB. Default: 'pingpong-cache' */
  name?: string;
  /** Answer with an old entry right away, and get a new one in the background */
  staleWhileRevalidate?: boolean;
  /** Milliseconds an old answer is still good for that, after `ttl`. Default: 1 hour */
  maxStale?: number;
  /** Do what the Cache-Control header of the answer says */
  respectCacheControl?: boolean;
}

export interface CacheStats {
  hits: number;
  misses: number;
  entries: number;
  /** Bytes of all answers */
  size: number;
}

interface Store {
  get(key: string): Promise<CacheEntry | undefined>;
  set(key: string, entry: CacheEntry): Promise<void>;
  delete(key: string): Promise<void>;
  clear(): Promise<void>;
  entries(): Promise<[string, CacheEntry][]>;
  /** The oldest first. It doesn't read the answers, because every write needs it. */
  keysByAge(): Promise<string[]>;
}

const sortedKeys = (ages: [string, number][]) => ages.sort(([, a], [, b]) => a - b).map(([key]) => key);

class MemoryStore implements Store {
  private map = new Map<string, CacheEntry>();
  async get(key: string) { return this.map.get(key); }
  async set(key: string, entry: CacheEntry) { this.map.set(key, entry); }
  async delete(key: string) { this.map.delete(key); }
  async clear() { this.map.clear(); }
  async entries() { return [...this.map]; }
  async keysByAge() { return sortedKeys([...this.map].map(([key, { cachedAt }]) => [key, cachedAt])); }
}

class LocalStore implements Store {
  constructor(private name: string) {}

  private keys(): string[] {
    return Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)!).filter((key) => key.startsWith(`${this.name}:`)).map((key) => key.slice(this.name.length + 1));
  }

  async get(key: string) {
    const text = localStorage.getItem(`${this.name}:${key}`);
    if (!text) return undefined;
    const { base64, ...entry } = JSON.parse(text);
    // Older versions kept something else
    return typeof base64 === 'string' ? { ...entry, bytes: Uint8Array.from(atob(base64), (character) => character.charCodeAt(0)) } as CacheEntry : undefined;
  }

  async set(key: string, { bytes, ...entry }: CacheEntry) {
    let text = '';
    for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    const item = JSON.stringify({ ...entry, base64: btoa(text) });
    try {
      localStorage.setItem(`${this.name}:${key}`, item);
    } catch {
      // It is full. An empty cache has room again.
      await this.clear();
      localStorage.setItem(`${this.name}:${key}`, item);
    }
  }

  async delete(key: string) { localStorage.removeItem(`${this.name}:${key}`); }
  async clear() { for (const key of this.keys()) await this.delete(key); }
  async entries() {
    const all = await Promise.all(this.keys().map(async (key) => [key, await this.get(key)] as const));
    return all.filter((pair): pair is [string, CacheEntry] => !!pair[1]);
  }
  async keysByAge() {
    // A quote in a header is escaped, so this only finds the field. What older versions kept has none, and goes first.
    return sortedKeys(this.keys().map((key) => [key, Number(/"cachedAt":(\d+)/.exec(localStorage.getItem(`${this.name}:${key}`) ?? '')?.[1] ?? 0)]));
  }
}

class IndexedDBStore implements Store {
  private database?: Promise<IDBDatabase>;

  constructor(private name: string) {}

  private open(): Promise<IDBDatabase> {
    return (this.database ??= new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(this.name, 3);
      request.onupgradeneeded = () => {
        // Older versions kept something else, and a cache can start over
        for (const name of [...request.result.objectStoreNames]) request.result.deleteObjectStore(name);
        request.result.createObjectStore('answers').createIndex('cachedAt', 'cachedAt');
      };
      request.onsuccess = () => {
        // A later version wants to change the database, and can't while this page has it open
        request.result.onversionchange = () => { request.result.close(); this.database = undefined; };
        resolve(request.result);
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error('Another page has an older cache open'));
    }).catch((error) => {
      this.database = undefined;
      throw error;
    }));
  }

  private async run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const request = work((await this.open()).transaction('answers', mode).objectStore('answers'));
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  get(key: string) { return this.run<CacheEntry | undefined>('readonly', (store) => store.get(key)); }
  async set(key: string, entry: CacheEntry) { await this.run('readwrite', (store) => store.put(entry, key)); }
  async delete(key: string) { await this.run('readwrite', (store) => store.delete(key)); }
  async clear() { await this.run('readwrite', (store) => store.clear()); }
  async entries() {
    const [keys, entries] = await Promise.all([this.run('readonly', (store) => store.getAllKeys()), this.run<CacheEntry[]>('readonly', (store) => store.getAll())]);
    return keys.map((key, i) => [String(key), entries[i]] as [string, CacheEntry]);
  }
  async keysByAge() { return (await this.run('readonly', (store) => store.index('cachedAt').getAllKeys())).map(String); }
}

/** A `Vary` header may name these. Those a browser adds by itself are not in the key, `clear` is for them. */
const WHO_AND_WHAT = ['authorization', 'cookie', 'x-api-key', 'accept', 'accept-language'];

/** Short, and doesn't show a token in the storage of a browser. From https://github.com/bryc/code (cyrb53, public domain). */
function hash(text: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 2654435761);
    b = Math.imul(b ^ text.charCodeAt(i), 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

/** The headers as `fetch` gets them: names in lower case, and of two spellings the last one */
function sentHeaders(headers: HttpHeaders = {}): [string, string][] {
  const sent = new Map<string, string>();
  for (const [name, value] of Object.entries(headers)) if (value !== undefined && value !== null) sent.set(name.toLowerCase(), [value].flat().join(', '));
  return [...sent].sort(([a], [b]) => (a < b ? -1 : 1));
}

/**
 * Nothing when it can't be compared with other requests. Every header counts, because any of them can say who asks.
 * There is always a hash, so that answers kept by 2.0, which looked at fewer headers, are never found again.
 */
function keyOf({ method, url, headers, body, credentials, followRedirects, maxRedirects }: HttpRequest): string | undefined {
  if (body !== undefined && typeof body !== 'string') return undefined;
  return `${method} ${url} ${hash(JSON.stringify([sentHeaders(headers), body, credentials, followRedirects, maxRedirects]))}`;
}

/** Its own copy, so that nobody changes what others get. A cookie is for one visitor, so it isn't kept or given again. */
const copyHeaders = (headers: HttpHeaders): HttpHeaders =>
  Object.fromEntries(Object.entries(headers).filter(([name]) => name.toLowerCase() !== 'set-cookie').map(([name, value]) => [name, Array.isArray(value) ? [...value] : value]));

const answerFrom = <T = any>(entry: CacheEntry, request: HttpRequest) => createResponse<T>({ ...entry, headers: copyHeaders(entry.headers), bytes: new Uint8Array(entry.bytes) }, request);

// `test` would go on from the last match when the pattern has the flag g
const matches = (pattern: RegExp, text: string) => text.search(pattern) >= 0;

const pathOf = (url: string) => url.replace(/^[a-z][a-z\d+.-]*:\/\/[^/?#]*/i, '');

/** `asked` can be a whole address, or only its path when the client has a baseURL */
const isAddress = (url: string, asked: string) => url === asked || (asked.startsWith('/') && !asked.startsWith('//') && pathOf(url) === asked);

function readCacheControl(response: HttpResponse, isRespected = false): { isForbidden: boolean; maxAge?: number } {
  const rules = String(response.header('cache-control') ?? '').toLowerCase().split(',').map((rule) => rule.trim());
  const names = rules.map((rule) => rule.split('=')[0]);
  const maxAge = Number(rules.find((rule) => rule.startsWith('max-age='))?.slice(8));
  return {
    // Also without `respectCacheControl`: the server says that this is for one person, and a cache can serve more than one
    isForbidden: names.includes('no-store') || names.includes('private') || (isRespected && names.includes('no-cache')),
    ...(isRespected && Number.isFinite(maxAge) && { maxAge: maxAge * 1000 }),
  };
}

export class Cache {
  private store: Store;
  private hits = 0;
  private misses = 0;
  private refreshing = new Set<string>();
  private writing: Promise<unknown> = Promise.resolve();

  constructor(private options: CacheOptions = {}) {
    const { storage = 'memory', name = 'pingpong-cache' } = options;
    this.store = storage === 'localStorage' ? new LocalStore(name) : storage === 'indexeddb' ? new IndexedDBStore(name) : new MemoryStore();
  }

  /** For `client.use(cache.middleware)`. Add it after middleware that changes who asks, such as one that signs in. */
  middleware: Middleware = async (request, next) => {
    const keyFor = this.options.keyGenerator ?? keyOf;
    const key = this.isFor(request) ? keyFor(request) : undefined;
    if (key === undefined) return next(request);
    let foundKey = key;
    let entry = await this.try(() => this.store.get(key));
    const path = pathOf(request.url);
    if (!entry && path !== request.url) {
      // `set` only knows the path when the client has a baseURL
      const { method, headers, body } = request;
      const setKey = keyFor({ method, url: path, headers, body });
      const set = setKey === undefined ? undefined : await this.try(() => this.store.get(setKey));
      if (set?.isSet) [entry, foundKey] = [set, setKey!];
    }
    const { staleWhileRevalidate, maxStale = 60 * 60_000 } = this.options;
    const isFresh = !!entry && Date.now() < entry.expiresAt;
    if (entry && (isFresh || (staleWhileRevalidate && Date.now() < entry.expiresAt + maxStale))) {
      this.hits++;
      if (!isFresh && !this.refreshing.has(key)) {
        this.refreshing.add(key);
        // Whoever cancels the request that got the old answer doesn't mean this one
        void this.ask(key, { ...request, signal: undefined }, next, foundKey).catch(() => {}).finally(() => this.refreshing.delete(key));
      }
      return answerFrom(entry, request);
    }
    this.misses++;
    return this.ask(key, request, next);
  };

  private isFor({ method, url }: HttpRequest): boolean {
    const { methods = ['GET'], include = [], exclude = [] } = this.options;
    return methods.includes(method) && !exclude.some((pattern) => matches(pattern, url)) && (!include.length || include.some((pattern) => matches(pattern, url)));
  }

  private async ask(key: string, request: HttpRequest, next: Next, foundKey = key): Promise<HttpResponse> {
    const response = await next(request);
    const { ttl = 5 * 60_000, respectCacheControl, keyGenerator = keyOf } = this.options;
    const { isForbidden, maxAge = ttl } = readCacheControl(response, respectCacheControl);
    // The answer depends on something that isn't in the key, so another request could get the wrong one
    const known = ['accept-encoding', 'origin', ...WHO_AND_WHAT, ...sentHeaders(request.headers).map(([name]) => name)];
    const varies = !this.options.keyGenerator && String(response.header('vary') ?? '').toLowerCase().split(',').some((name) => name.trim() && !known.includes(name.trim()));
    // Middleware behind this one changed what was sent, maybe who asks, so the key says too little
    const isOther = keyGenerator(response.request) !== key;
    if (response.ok() && response.status !== 206 && !isForbidden && !varies && !isOther && maxAge > 0) {
      await this.put(key, { method: request.method, url: request.url, status: response.status, statusText: response.statusText, headers: copyHeaders(response.headers), bytes: new Uint8Array(response.bytes()) }, maxAge);
    } else if (response.status !== 0 && response.status < 500) {
      // The server said something new that can't be kept, such as 403, so the old answer is wrong. A server that fails says nothing.
      await this.try(() => this.inTurn(async () => { for (const old of new Set([key, foundKey])) await this.store.delete(old); }));
    }
    return response;
  }

  /** One change of the storage at a time, or `maxEntries` counts what is just being written */
  private inTurn<T>(work: () => Promise<T>): Promise<T> {
    const done = this.writing.then(work);
    this.writing = done.catch(() => {});
    return done;
  }

  private async put(key: string, answer: Omit<CacheEntry, 'cachedAt' | 'expiresAt'>, ttl: number): Promise<void> {
    if (ttl <= 0) return;
    await this.try(() => this.inTurn(async () => {
      const others = (await this.store.keysByAge()).filter((other) => other !== key);
      for (const oldest of others.slice(0, Math.max(0, others.length + 1 - (this.options.maxEntries ?? 100)))) await this.store.delete(oldest);
      await this.store.set(key, { ...answer, cachedAt: Date.now(), expiresAt: Date.now() + ttl });
    }));
  }

  /** A storage that is full or switched off must not stop the requests */
  private async try<T>(work: () => Promise<T>): Promise<T | undefined> {
    try {
      return await work();
    } catch (error) {
      console.warn('[@pingpong-js/plugin-cache] The storage does not work:', error);
      return undefined;
    }
  }

  private deleteWhere(isGone: (entry: CacheEntry) => boolean): Promise<void> {
    return this.inTurn(async () => {
      for (const [key, entry] of await this.store.entries()) if (isGone(entry)) await this.store.delete(key);
    });
  }

  /** Puts data into the cache that didn't come from a request. A request without headers gets it. With a baseURL its path is enough. */
  async set(url: string, data: unknown, ttl = this.options.ttl ?? 5 * 60_000): Promise<void> {
    const request: HttpRequest = { method: 'GET', url };
    const bytes = new TextEncoder().encode(JSON.stringify(data));
    // What requests got before would win over this
    await this.try(() => this.invalidate(url));
    await this.put((this.options.keyGenerator ?? keyOf)(request)!, { method: 'GET', url, status: 200, statusText: 'OK', headers: { 'content-type': 'application/json' }, bytes, isSet: true }, ttl);
  }

  /** The fresh answer for an address, or null. With a baseURL its path is enough. */
  async get<T = any>(url: string): Promise<HttpResponse<T> | null> {
    const entry = (await this.store.entries()).map(([, item]) => item).find((item) => item.method === 'GET' && isAddress(item.url, url) && Date.now() < item.expiresAt);
    return entry ? answerFrom<T>(entry, { method: 'GET', url: entry.url }) : null;
  }

  /** Forgets the answers for an address. With a baseURL its path is enough. */
  invalidate(url: string, method = 'GET'): Promise<void> {
    return this.deleteWhere((entry) => entry.method === method && isAddress(entry.url, url));
  }

  /** Forgets the answers for all addresses that match */
  invalidatePattern(pattern: RegExp): Promise<void> {
    return this.deleteWhere(({ url }) => matches(pattern, url));
  }

  /** Forgets everything, for example when someone signs out */
  clear(): Promise<void> {
    return this.inTurn(() => this.store.clear());
  }

  async getStats(): Promise<CacheStats> {
    const entries = await this.store.entries();
    return { hits: this.hits, misses: this.misses, entries: entries.length, size: entries.reduce((sum, [, { bytes }]) => sum + bytes.length, 0) };
  }

  /** From 0 to 1 */
  getHitRate(): number {
    return this.hits / (this.hits + this.misses || 1);
  }
}

/**
 * @example
 * const cache = createCache({ ttl: 60_000 });
 * pingpong.use(cache.middleware);
 */
export const createCache = (options?: CacheOptions): Cache => new Cache(options);

/**
 * Sends equal requests only once while they are on their way. All of them get the answer.
 * Requests with a signal go their own way, because cancelling one would cancel the others.
 * Add it after middleware that changes who asks, such as one that signs in.
 *
 * @example
 * pingpong.use(withDedupe());
 */
export function withDedupe({ keyGenerator = keyOf, methods = ['GET'] }: { keyGenerator?: (request: HttpRequest) => string | undefined; methods?: string[] } = {}): Middleware {
  const onTheirWay = new Map<string, Promise<HttpResponse>>();
  return async (request, next) => {
    const key = methods.includes(request.method) && !request.signal ? keyGenerator(request) : undefined;
    if (key === undefined) return next(request);
    const other = onTheirWay.get(key);
    if (other) {
      // Its own copy, so that a listener that changes the data doesn't change it for the others
      const response = await other;
      // Middleware behind this one changed what was sent, maybe who asks, so this answer isn't for everyone who waits
      if (keyGenerator(response.request) !== key) return next(request);
      return createResponse({ ...response.raw(), headers: copyHeaders(response.headers), bytes: new Uint8Array(response.bytes()) }, request);
    }
    const mine = next(request);
    onTheirWay.set(key, mine);
    try {
      return await mine;
    } finally {
      onTheirWay.delete(key);
    }
  };
}
