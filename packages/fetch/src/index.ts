/**
 * pingpong-fetch
 * Universal HTTP client for Node.js and browsers
 */

// Export types
export type {
  HttpMethod,
  HttpHeaders,
  HttpRequest,
  HttpResponse,
  HttpResponseBase,
  HttpClientOptions,
  RequestOptions,
  StreamResponse,
  RetryOptions,
} from './types.js';

// Export HTTP Client
export { HttpClient } from './httpClient/index.js';
export type { IHttpClient } from './httpClient/index.js';
export { NodeHttpClient, BrowserHttpClient, calculateSize } from './httpClient/index.js';

// Export utilities
export { buildURL, parseQueryString, joinURL, mergeParams } from './utils/url.js';
export { getHeader, setHeader, deleteHeader, hasHeader, normalizeHeaders } from './utils/headers.js';
