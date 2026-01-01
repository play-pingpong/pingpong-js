/**
 * Base HTTP client interface
 */

import type { HttpRequest, HttpResponse, HttpResponseBase, RequestOptions, StreamResponse, HttpHeaders } from '../types.js';
import { getHeader } from '../utils/headers.js';

export interface IHttpClient {
  send(request: HttpRequest, options?: RequestOptions): Promise<HttpResponse>;
  sendStream(request: HttpRequest, options?: RequestOptions): Promise<StreamResponse>;
}

/**
 * Options for response enhancement
 */
export interface EnhanceOptions {
  /** Whether to auto-parse JSON and populate data property (default: true) */
  json?: boolean;
}

/**
 * Add chainable methods to HttpResponse with optional auto-JSON parsing
 * @param response - The raw HTTP response
 * @param options - Enhancement options
 */
export function enhanceHttpResponse<T = any>(
  response: HttpResponseBase,
  options: EnhanceOptions = {}
): HttpResponse<T> {
  const shouldParseJson = options.json !== false; // Default to true
  
  // Auto-parse JSON data
  let parsedData: T | null = null;
  if (shouldParseJson && response.status !== 0) {
    try {
      parsedData = JSON.parse(response.body) as T;
    } catch {
      // If parsing fails, data will be null
      parsedData = null;
    }
  }
  
  return {
    ...response,
    data: parsedData as T,
    raw(): HttpResponseBase {
      return response;
    },
    json<R = T>(): R {
      if (response.status === 0) {
        throw new Error(`Request failed: ${response.body}`);
      }
      try {
        return JSON.parse(response.body) as R;
      } catch (error) {
        throw new Error(`Failed to parse JSON response: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    },
    text(): string {
      return response.body;
    },
    header(name: string): string | string[] | undefined {
      return getHeader(response.headers, name);
    },
    ok(): boolean {
      return response.status >= 200 && response.status < 300;
    },
    redirected(): boolean {
      return response.status >= 300 && response.status < 400;
    },
    isError(): boolean {
      return response.status >= 400;
    }
  };
}

/**
 * Universal utility to calculate byte size
 */
export function calculateSize(data: string | Uint8Array | Blob): number {
  if (typeof data === 'string') {
    // Try Buffer first (Node.js), fallback to Blob (Browser)
    if (typeof Buffer !== 'undefined') {
      return Buffer.byteLength(data);
    }
    return new Blob([data]).size;
  }
  
  if (data instanceof Uint8Array) {
    return data.byteLength;
  }
  
  if (data instanceof Blob) {
    return data.size;
  }
  
  return 0;
}
