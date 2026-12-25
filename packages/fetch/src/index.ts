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
export { getStatusText } from './httpClient/statusCodes.js';

// Export event listener types
export type {
  RequestListener,
  ResponseListener,
  ErrorListener,
  RetryListener,
  AbortListener,
  EventContext,
} from './httpClient/index.js';

// Export utilities
export { buildURL, parseQueryString, joinURL, mergeParams } from './utils/url.js';
export { getHeader, setHeader, deleteHeader, hasHeader, normalizeHeaders } from './utils/headers.js';

// Export plugins (ready-to-use event listeners)
export {
  // Authentication
  withAuth,
  withApiKey,
  withBasicAuth,
  // Logging
  withRequestLogging,
  withResponseLogging,
  withLogging,
  // Request enhancement
  withRequestId,
  withHeaders,
  withTimeout,
  // Response processing
  withValidation,
  withTransform,
  withCache,
  // Error handling
  withErrorReporting,
  withRetryLogging,
  // Status handling
  withStatusHandlers,
  withThrowOnStatus,
  // Timing & metrics
  withMetrics,
  withSlowRequestWarning,
} from './plugins/index.js';

export type { LoggingOptions } from './plugins/index.js';

// Create pre-configured instance for branded usage
import { HttpClient } from './httpClient/index.js';

/**
 * Pre-configured HTTP client instance
 * @example
 * import pingpong from '@pingpong-js/fetch';
 * const response = await pingpong.get('https://api.example.com/users');
 */
export const pingpong = new HttpClient();

// Default export for branded usage
export default pingpong;
