/**
 * URL utilities for building and manipulating URLs
 */

/**
 * Build URL with query parameters
 * 
 * @param baseURL - Base URL (with or without existing query params)
 * @param params - Query parameters object
 * @returns Full URL with encoded query parameters
 * 
 * @example
 * ```typescript
 * buildURL('/api/users', { page: 1, limit: 20 })
 * // => '/api/users?page=1&limit=20'
 * 
 * buildURL('/api/products', { 
 *   category: 'Electronics',
 *   tags: ['new', 'featured'],
 *   search: 'laptop 15"'
 * })
 * // => '/api/products?category=Electronics&tags=new&tags=featured&search=laptop%2015%22'
 * ```
 */
export function buildURL(baseURL: string, params?: Record<string, any>): string {
  if (!params || Object.keys(params).length === 0) {
    return baseURL;
  }

  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    // Skip null and undefined values
    if (value === null || value === undefined) {
      return;
    }

    // Handle arrays - add each value with the same key
    if (Array.isArray(value)) {
      value.forEach((v) => {
        if (v !== null && v !== undefined) {
          searchParams.append(key, String(v));
        }
      });
    } else {
      searchParams.append(key, String(value));
    }
  });

  const queryString = searchParams.toString();
  if (!queryString) {
    return baseURL;
  }

  const [address, fragment] = baseURL.split(/(?=#)/, 2);
  const separator = !address.includes('?') ? '?' : /[?&]$/.test(address) ? '' : '&';
  return `${address}${separator}${queryString}${fragment ?? ''}`;
}

/**
 * Parse URL query string into an object
 * 
 * @param url - URL with query string
 * @returns Object with parsed query parameters
 * 
 * @example
 * ```typescript
 * parseQueryString('/api/users?page=1&limit=20')
 * // => { page: '1', limit: '20' }
 * ```
 */
export function parseQueryString(url: string): Record<string, string | string[]> {
  const questionMarkIndex = url.indexOf('?');
  if (questionMarkIndex === -1) {
    return {};
  }

  const all = new URLSearchParams(url.substring(questionMarkIndex + 1));
  // Not collected in an object by hand: there `constructor` is taken already, and `__proto__` sets something else
  return Object.fromEntries([...new Set(all.keys())].map((key) => {
    const values = all.getAll(key);
    return [key, values.length > 1 ? values : values[0]];
  }));
}

export const isAbsoluteURL = (url: string): boolean => /^([a-z][a-z\d+.-]*:)?\/\//i.test(url);

/** Whether both go to the same server. Relative addresses are those of the page. */
export function isSameOrigin(url: string, baseURL: string): boolean {
  const page: string | undefined = (globalThis as any).location?.href;
  try {
    const base = new URL(baseURL, page ?? 'http://relative.invalid');
    return new URL(url, page ?? base).origin === base.origin;
  } catch {
    return false;
  }
}

/**
 * Adds a path to a base URL, which keeps its own path
 *
 * @example
 * ```typescript
 * joinURL('https://api.example.com/v1', '/users')
 * // => 'https://api.example.com/v1/users'
 * ```
 */
export function joinURL(baseURL: string, path: string): string {
  if (isAbsoluteURL(path)) return path;
  if (!path || /^[?#]/.test(path)) return baseURL + path;
  return `${baseURL.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;
}

/**
 * Merge multiple params objects, with later objects overriding earlier ones
 * 
 * @param paramsList - Array of params objects to merge
 * @returns Merged params object
 * 
 * @example
 * ```typescript
 * mergeParams(
 *   { api_key: 'xxx', version: 'v1' },  // Client-level
 *   { page: 1, version: 'v2' }           // Request-level
 * )
 * // => { api_key: 'xxx', version: 'v2', page: 1 }
 * //                       ↑ request-level overrides client-level
 * ```
 */
export function mergeParams(
  ...paramsList: (Record<string, any> | undefined)[]
): Record<string, any> {
  const merged: Record<string, any> = {};

  for (const params of paramsList) {
    if (!params) continue;

    for (const [key, value] of Object.entries(params)) {
      // Skip null and undefined
      if (value === null || value === undefined) {
        continue;
      }

      // Later params override earlier ones
      merged[key] = value;
    }
  }

  return merged;
}
