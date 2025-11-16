/**
 * Universal HTTP Client with environment detection
 * Works in both Node.js (undici) and Browser (fetch)
 */

import type { HttpRequest, HttpResponse, HttpClientOptions, RequestOptions } from '../types.js';
import type { IHttpClient } from './base.js';
import { NodeHttpClient } from './node.js';
import { BrowserHttpClient } from './browser.js';

export class HttpClient {
  private client: IHttpClient;
  private config: HttpClientOptions;

  constructor(options: HttpClientOptions = {}) {
    this.config = options;
    
    // Detect environment
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      // Browser environment
      this.client = new BrowserHttpClient();
    } else {
      // Node.js environment
      this.client = new NodeHttpClient();
    }
  }

  /**
   * Send HTTP request
   */
  async send(request: HttpRequest, options?: RequestOptions): Promise<HttpResponse> {
    // Merge client options with request options
    const mergedRequest: HttpRequest = {
      ...request,
      headers: {
        ...this.config.headers,
        ...request.headers,
      },
      timeout: request.timeout || this.config.timeout,
      proxy: request.proxy || this.config.proxy,
      followRedirects: request.followRedirects ?? this.config.followRedirects,
      maxRedirects: request.maxRedirects ?? this.config.maxRedirects,
    };

    // Add baseURL if provided
    if (this.config.baseURL && !request.url.startsWith('http')) {
      mergedRequest.url = this.config.baseURL + request.url;
    }

    const mergedOptions: RequestOptions = {
      ...options,
      headers: {
        ...this.config.headers,
        ...options?.headers,
      },
      timeout: options?.timeout || this.config.timeout,
      proxy: options?.proxy || this.config.proxy,
    };

    return this.client.send(mergedRequest, mergedOptions);
  }

  /**
   * Convenience method: GET request
   */
  async get(url: string, options?: RequestOptions): Promise<HttpResponse> {
    return this.send(
      {
        method: 'GET',
        url,
      },
      options
    );
  }

  /**
   * Convenience method: POST request
   */
  async post(
    url: string,
    data?: any,
    options?: RequestOptions
  ): Promise<HttpResponse> {
    return this.send(
      {
        method: 'POST',
        url,
        body: typeof data === 'string' ? data : JSON.stringify(data),
        headers: {
          'Content-Type': 'application/json',
          ...options?.headers,
        },
      },
      options
    );
  }

  /**
   * Convenience method: PUT request
   */
  async put(
    url: string,
    data?: any,
    options?: RequestOptions
  ): Promise<HttpResponse> {
    return this.send(
      {
        method: 'PUT',
        url,
        body: typeof data === 'string' ? data : JSON.stringify(data),
        headers: {
          'Content-Type': 'application/json',
          ...options?.headers,
        },
      },
      options
    );
  }

  /**
   * Convenience method: PATCH request
   */
  async patch(
    url: string,
    data?: any,
    options?: RequestOptions
  ): Promise<HttpResponse> {
    return this.send(
      {
        method: 'PATCH',
        url,
        body: typeof data === 'string' ? data : JSON.stringify(data),
        headers: {
          'Content-Type': 'application/json',
          ...options?.headers,
        },
      },
      options
    );
  }

  /**
   * Convenience method: DELETE request
   */
  async delete(url: string, options?: RequestOptions): Promise<HttpResponse> {
    return this.send(
      {
        method: 'DELETE',
        url,
      },
      options
    );
  }

  /**
   * Convenience method: HEAD request
   */
  async head(url: string, options?: RequestOptions): Promise<HttpResponse> {
    return this.send(
      {
        method: 'HEAD',
        url,
      },
      options
    );
  }

  /**
   * Convenience method: OPTIONS request
   */
  async options(url: string, options?: RequestOptions): Promise<HttpResponse> {
    return this.send(
      {
        method: 'OPTIONS',
        url,
      },
      options
    );
  }

  /**
   * Create a new client with different options
   */
  create(clientOptions: HttpClientOptions): HttpClient {
    return new HttpClient({
      ...this.config,
      ...clientOptions,
    });
  }
}

// Export everything
export { NodeHttpClient } from './node.js';
export { BrowserHttpClient } from './browser.js';
export { calculateSize } from './base.js';
export type { IHttpClient } from './base.js';
