/**
 * @0xpingpong/fetch/node
 * Node.js-only entry point - includes undici for optimal Node.js performance
 */

// Export types
export type {
  HttpMethod,
  HttpHeaders,
  HttpRequest,
  HttpResponse,
  HttpClientOptions,
  RequestOptions,
} from './types.js';

// Export base interfaces
export type { IHttpClient } from './httpClient/base.js';
export { calculateSize } from './httpClient/base.js';

// Export Node HTTP client only
export { NodeHttpClient } from './httpClient/node.js';

// Export NodeHttpClient as HttpClient for convenience
export { NodeHttpClient as HttpClient } from './httpClient/node.js';
