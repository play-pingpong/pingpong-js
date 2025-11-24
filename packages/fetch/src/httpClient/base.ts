/**
 * Base HTTP client interface
 */

import type { HttpRequest, HttpResponse, RequestOptions, StreamResponse } from '../types.js';

export interface IHttpClient {
  send(request: HttpRequest, options?: RequestOptions): Promise<HttpResponse>;
  sendStream(request: HttpRequest, options?: RequestOptions): Promise<StreamResponse>;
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
