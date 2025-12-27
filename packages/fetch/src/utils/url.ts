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

  // Handle existing query params in baseURL
  const separator = baseURL.includes('?') ? '&' : '?';
  return `${baseURL}${separator}${queryString}`;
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

  const queryString = url.substring(questionMarkIndex + 1);
  const searchParams = new URLSearchParams(queryString);
  const result: Record<string, string | string[]> = {};

  searchParams.forEach((value, key) => {
    const existing = result[key];
    if (existing === undefined) {
      result[key] = value;
    } else if (Array.isArray(existing)) {
      existing.push(value);
    } else {
      result[key] = [existing, value];
    }
  });

  return result;
}

/**
 * Join base URL with relative path, handling trailing/leading slashes
 * 
 * @param baseURL - Base URL
 * @param path - Relative path
 * @returns Combined URL
 * 
 * @example
 * ```typescript
 * joinURL('https://api.example.com', '/users')
 * // => 'https://api.example.com/users'
 * 
 * joinURL('https://api.example.com/', '/users')
 * // => 'https://api.example.com/users'
 * ```
 */
export function joinURL(baseURL: string, path: string): string {
  // If path is absolute URL, return it as-is
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }

  // Use URL constructor for proper URL joining
  try {
    return new URL(path, baseURL).href;
  } catch {
    // Fallback to simple string joining if URL construction fails
    const base = baseURL.endsWith('/') ? baseURL.slice(0, -1) : baseURL;
    const relative = path.startsWith('/') ? path : `/${path}`;
    return base + relative;
  }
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
