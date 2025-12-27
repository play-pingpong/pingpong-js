/**
 * Shared HTTP types for PingPong ecosystem
 * These types are used across fetch, cli, and other packages
 */

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';

export interface HttpHeaders {
  [key: string]: string | string[];
}

export interface HttpRequest {
  method: HttpMethod;
  url: string;
  headers?: HttpHeaders;
  body?: string | Uint8Array | Blob | FormData;
  timeout?: number;
  signal?: AbortSignal;
  proxy?: string;
  followRedirects?: boolean;
  maxRedirects?: number;
  retries?: number;
  retryDelay?: number;
  validateStatus?: (status: number) => boolean;
  credentials?: 'omit' | 'same-origin' | 'include'; // Browser only: controls cookie sending
}

export interface RetryOptions {
  retries?: number; // Number of retry attempts (default: 0)
  retryDelay?: number; // Delay between retries in ms (default: 1000)
  retryCondition?: (response: HttpResponse) => boolean; // Custom retry condition
}

export interface HttpClientOptions {
  baseURL?: string;
  timeout?: number;
  headers?: HttpHeaders;
  params?: Record<string, any>; // Default query parameters for all requests
  proxy?: string; // Node.js only
  validateStatus?: (status: number) => boolean;
  followRedirects?: boolean;
  maxRedirects?: number;
  retries?: number; // Default retry attempts for all requests
  retryDelay?: number; // Default retry delay in ms
  retryCondition?: (response: HttpResponse) => boolean; // Default retry condition
  credentials?: 'omit' | 'same-origin' | 'include'; // Browser only: controls cookie sending
}

export interface RequestOptions {
  timeout?: number;
  headers?: HttpHeaders;
  params?: Record<string, any>; // Query parameters for this specific request (merged with client-level params)
  signal?: AbortSignal;
  proxy?: string; // Node.js only
  followRedirects?: boolean;
  maxRedirects?: number;
  retries?: number; // Override retry attempts for this request
  retryDelay?: number; // Override retry delay for this request
  retryCondition?: (response: HttpResponse) => boolean; // Override retry condition for this request
  credentials?: 'omit' | 'same-origin' | 'include'; // Browser only: controls cookie sending
}

export interface HttpResponseBase {
  status: number;
  statusText: string;
  headers: HttpHeaders;
  body: string;
  time: number;
  size: number;
}

export interface HttpResponse extends HttpResponseBase {
  /**
   * Get the raw response object
   */
  raw(): HttpResponseBase;

  /**
   * Parse response body as JSON
   */
  json<T = any>(): T;

  /**
   * Get response body as text
   */
  text(): string;

  /**
   * Get response headers
   */
  getHeaders(): HttpHeaders;

  /**
   * Get a specific header value (case-insensitive)
   * @param name - Header name (case-insensitive)
   */
  getHeader(name: string): string | string[] | undefined;

  /**
   * Check if status is 2xx (200-299)
   */
  ok(): boolean;

  /**
   * Check if response was redirected (3xx)
   */
  redirected(): boolean;

  /**
   * Check if status is 4xx or 5xx
   */
  isError(): boolean;
}

export interface StreamResponse {
  status: number;
  statusText: string;
  headers: HttpHeaders;
  stream: ReadableStream<Uint8Array> | NodeJS.ReadableStream;
  time: number;
}
