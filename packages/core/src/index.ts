/**
 * pingpong-core
 * Core utilities and types for PingPong HTTP client ecosystem
 */

// Export HTTP types (shared across all packages)
export type {
  HttpMethod,
  HttpHeaders,
  HttpRequest,
  HttpResponse,
  HttpResponseBase,
  HttpClientOptions,
  RequestOptions,
  RetryOptions,
  StreamResponse,
} from './http-types.js';

// Export all core types
export * from './types.js';

// Export URL utilities
export { buildURL, parseQueryString, joinURL, mergeParams } from './utils/url.js';

// Export header utilities
export {
  getHeader,
  setHeader,
  deleteHeader,
  hasHeader,
  normalizeHeaders,
} from './utils/headers.js';

// Export testing utilities
export { VariableResolver } from './utils/variableResolver.js';
export { CookieJar } from './utils/cookieJar.js';
export { JSONPath } from './utils/jsonPath.js';
export { AssertionEngine } from './utils/assertions.js';
export { LoadTester } from './utils/loadTester.js';
