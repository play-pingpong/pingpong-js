/**
 * Shared retry logic for HTTP clients
 * @internal
 */

import type { HttpResponse } from '../types.js';

export interface RetryState {
  attempt: number;
  maxRetries: number;
  retryDelay: number;
  retryCondition: (response: HttpResponse) => boolean;
}

/**
 * Default retry condition - retry on network errors, server errors, and rate limiting
 * @internal
 */
export function getDefaultRetryCondition(validateStatus?: (status: number) => boolean): (response: HttpResponse) => boolean {
  return validateStatus
    ? (response: HttpResponse) => !validateStatus(response.status)
    : (response: HttpResponse) => response.status === 0 || response.status >= 500 || response.status === 429;
}

/**
 * Calculate exponential backoff delay
 * @internal
 */
export function getBackoffDelay(baseDelay: number, attempt: number): number {
  return baseDelay * Math.pow(2, attempt);
}

/**
 * Sleep for specified milliseconds
 * @internal
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Check if should retry based on attempt count and retry condition
 * @internal
 */
export function shouldRetry(attempt: number, maxRetries: number, response: HttpResponse, retryCondition: (response: HttpResponse) => boolean): boolean {
  return attempt < maxRetries && retryCondition(response);
}

/**
 * Create an error response
 * @internal
 */
export function createErrorResponse(message: string): Omit<HttpResponse, 'raw' | 'json' | 'text' | 'getHeaders' | 'getHeader' | 'ok' | 'isError' | 'redirected'> {
  return {
    status: 0,
    statusText: 'Error',
    headers: {},
    body: JSON.stringify({ error: message }, null, 2),
    time: 0,
    size: 0
  };
}

/**
 * Create a cancelled response
 * @internal
 */
export function createCancelledResponse(): Omit<HttpResponse, 'raw' | 'json' | 'text' | 'getHeaders' | 'getHeader' | 'ok' | 'isError' | 'redirected'> {
  return {
    status: 0,
    statusText: 'Cancelled',
    headers: {},
    body: JSON.stringify({ error: 'Request cancelled' }, null, 2),
    time: 0,
    size: 0
  };
}

