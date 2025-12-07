/**
 * pingpong-core
 * Internal testing utilities for PingPong CLI and Extension
 */

// Re-export HTTP types from @0xpingpong/fetch for convenience
export type {
  HttpMethod,
  HttpHeaders,
  HttpRequest,
  HttpResponse,
  HttpClientOptions,
  RequestOptions,
} from '@0xpingpong/fetch';

// Export all core types
export * from './types.js';

// Export testing utilities
export { VariableResolver } from './utils/variableResolver.js';
export { CookieJar } from './utils/cookieJar.js';
export { JSONPath } from './utils/jsonPath.js';
export { AssertionEngine } from './utils/assertions.js';
export { LoadTester } from './utils/loadTester.js';
