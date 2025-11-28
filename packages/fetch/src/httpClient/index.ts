/**
 * Universal HTTP Client with environment detection
 * Works in both Node.js (undici) and Browser (fetch)
 */

import type { HttpRequest, HttpResponse, HttpClientOptions, RequestOptions, StreamResponse } from '../types.js';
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
    // Request-level options take precedence over client-level options
    const mergedRequest: HttpRequest = {
      ...request,
      headers: {
        ...this.config.headers,
        ...request.headers,
      },
      timeout: request.timeout ?? this.config.timeout,
      proxy: request.proxy ?? this.config.proxy,
      followRedirects: request.followRedirects ?? this.config.followRedirects,
      maxRedirects: request.maxRedirects ?? this.config.maxRedirects,
    };

    // Add baseURL if provided
    if (this.config.baseURL && !request.url.startsWith('http')) {
      mergedRequest.url = this.config.baseURL + request.url;
    }

    // Merge RequestOptions: options parameter takes precedence over client config
    // Request-level signal takes precedence over options-level signal
    const mergedOptions: RequestOptions = {
      timeout: options?.timeout ?? this.config.timeout,
      proxy: options?.proxy ?? this.config.proxy,
      followRedirects: options?.followRedirects ?? this.config.followRedirects,
      maxRedirects: options?.maxRedirects ?? this.config.maxRedirects,
      retries: request.retries ?? options?.retries ?? this.config.retries,
      retryDelay: request.retryDelay ?? options?.retryDelay ?? this.config.retryDelay,
      retryCondition: options?.retryCondition ?? (request.validateStatus ? (response: any) => !request.validateStatus!(response.status) : this.config.retryCondition),
      headers: {
        ...this.config.headers,
        ...options?.headers,
      },
      signal: request.signal ?? options?.signal,
    };

    return this.client.send(mergedRequest, mergedOptions);
  }

  /**
   * Send HTTP request and return stream
   */
  async sendStream(request: HttpRequest, options?: RequestOptions): Promise<StreamResponse> {
    // Merge client options with request options
    const mergedRequest: HttpRequest = {
      ...request,
      headers: {
        ...this.config.headers,
        ...request.headers,
      },
      timeout: request.timeout ?? this.config.timeout,
      proxy: request.proxy ?? this.config.proxy,
      followRedirects: request.followRedirects ?? this.config.followRedirects,
      maxRedirects: request.maxRedirects ?? this.config.maxRedirects,
    };

    // Add baseURL if provided
    if (this.config.baseURL && !request.url.startsWith('http')) {
      mergedRequest.url = this.config.baseURL + request.url;
    }

    const mergedOptions: RequestOptions = {
      timeout: options?.timeout ?? this.config.timeout,
      proxy: options?.proxy ?? this.config.proxy,
      followRedirects: options?.followRedirects ?? this.config.followRedirects,
      maxRedirects: options?.maxRedirects ?? this.config.maxRedirects,
      headers: {
        ...this.config.headers,
        ...options?.headers,
      },
      signal: request.signal ?? options?.signal,
    };

    return this.client.sendStream(mergedRequest, mergedOptions);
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
   * Convenience method: GET request returning parsed JSON
   */
  async getJson<T = any>(url: string, options?: RequestOptions): Promise<T> {
    const response = await this.get(url, options);
    if (response.status === 0) {
      throw new Error(`Request failed: ${response.body}`);
    }
    try {
      return JSON.parse(response.body) as T;
    } catch (error) {
      throw new Error(`Failed to parse JSON response: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Convenience method: GET request returning stream
   */
  async getStream(url: string, options?: RequestOptions): Promise<StreamResponse> {
    return this.sendStream(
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
   * Convenience method: POST request returning parsed JSON
   */
  async postJson<T = any>(
    url: string,
    data?: any,
    options?: RequestOptions
  ): Promise<T> {
    const response = await this.post(url, data, options);
    if (response.status === 0) {
      throw new Error(`Request failed: ${response.body}`);
    }
    try {
      return JSON.parse(response.body) as T;
    } catch (error) {
      throw new Error(`Failed to parse JSON response: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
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
   * Convenience method: PUT request returning parsed JSON
   */
  async putJson<T = any>(
    url: string,
    data?: any,
    options?: RequestOptions
  ): Promise<T> {
    const response = await this.put(url, data, options);
    if (response.status === 0) {
      throw new Error(`Request failed: ${response.body}`);
    }
    try {
      return JSON.parse(response.body) as T;
    } catch (error) {
      throw new Error(`Failed to parse JSON response: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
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
   * Convenience method: PATCH request returning parsed JSON
   */
  async patchJson<T = any>(
    url: string,
    data?: any,
    options?: RequestOptions
  ): Promise<T> {
    const response = await this.patch(url, data, options);
    if (response.status === 0) {
      throw new Error(`Request failed: ${response.body}`);
    }
    try {
      return JSON.parse(response.body) as T;
    } catch (error) {
      throw new Error(`Failed to parse JSON response: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Parse JSON from HttpResponse
   */
  json<T = any>(response: HttpResponse): T {
    if (response.status === 0) {
      throw new Error(`Request failed: ${response.body}`);
    }
    try {
      return JSON.parse(response.body) as T;
    } catch (error) {
      throw new Error(`Failed to parse JSON response: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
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
