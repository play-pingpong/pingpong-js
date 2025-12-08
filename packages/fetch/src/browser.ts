/**
 * @0xpingpong/fetch/browser
 * Browser-only entry point - does not include Node.js dependencies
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

// Export browser HTTP client only
export { BrowserHttpClient } from './httpClient/browser.js';

// Export BrowserHttpClient as HttpClient for convenience
export { BrowserHttpClient as HttpClient } from './httpClient/browser.js';
