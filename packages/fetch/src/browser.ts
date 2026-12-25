/**
 * pingpong-fetch/browser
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
export { getStatusText } from './httpClient/statusCodes.js';

// Export browser HTTP client only
export { BrowserHttpClient } from './httpClient/browser.js';

// Export the full HttpClient wrapper with all convenience methods
export { HttpClient } from './httpClient/index.js';

// Create pre-configured instance for branded usage
import { HttpClient } from './httpClient/index.js';

/**
 * Pre-configured HTTP client instance for browser
 * @example
 * import pingpong from '@pingpong-js/fetch/browser';
 * const response = await pingpong.get('https://api.example.com/users');
 */
export const pingpong = new HttpClient();

// Default export for branded usage
export default pingpong;
