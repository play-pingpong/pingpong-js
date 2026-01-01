/**
 * Universal HTTP Client with environment detection
 * Works in both Node.js (undici) and Browser (fetch)
 */

import type { HttpRequest, HttpResponse, HttpClientOptions, RequestOptions, StreamResponse } from '../types.js';
import type { IHttpClient } from './base.js';
import { NodeHttpClient } from './node.js';
import { BrowserHttpClient } from './browser.js';
import { buildURL, mergeParams, joinURL } from '../utils/url.js';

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
  async send<T = any>(request: HttpRequest, options?: RequestOptions): Promise<HttpResponse<T>> {
    // Merge query parameters (client-level + request-level + options-level)
    const mergedParams = mergeParams(
      this.config.params,
      options?.params
    );

    // Build URL with merged params
    let finalURL = request.url;
    if (Object.keys(mergedParams).length > 0) {
      finalURL = buildURL(request.url, mergedParams);
    }

    // Add baseURL if provided and URL is relative
    if (this.config.baseURL && !finalURL.startsWith('http')) {
      finalURL = joinURL(this.config.baseURL, finalURL);
    }

    // Merge client options with request options
    // Request-level options take precedence over client-level options
    const mergedRequest: HttpRequest = {
      ...request,
      url: finalURL,
      headers: {
        ...this.config.headers,
        ...request.headers,
      },
      timeout: request.timeout ?? this.config.timeout,
      proxy: request.proxy ?? this.config.proxy,
      followRedirects: request.followRedirects ?? this.config.followRedirects,
      maxRedirects: request.maxRedirects ?? this.config.maxRedirects,
      credentials: request.credentials ?? this.config.credentials,
    };

    // Merge RequestOptions: options parameter takes precedence over client config
    // Request-level signal takes precedence over options-level signal
    const mergedOptions: RequestOptions = {
      timeout: options?.timeout ?? this.config.timeout,
      proxy: options?.proxy ?? this.config.proxy,
      followRedirects: options?.followRedirects ?? this.config.followRedirects,
      maxRedirects: options?.maxRedirects ?? this.config.maxRedirects,
      credentials: options?.credentials ?? this.config.credentials,
      retries: request.retries ?? options?.retries ?? this.config.retries,
      retryDelay: request.retryDelay ?? options?.retryDelay ?? this.config.retryDelay,
      retryCondition: options?.retryCondition ?? (request.validateStatus ? (response: any) => !request.validateStatus!(response.status) : this.config.retryCondition),
      headers: {
        ...this.config.headers,
        ...options?.headers,
      },
      signal: request.signal ?? options?.signal,
      json: options?.json ?? this.config.json,
    };

    return this.client.send(mergedRequest, mergedOptions) as Promise<HttpResponse<T>>;
  }

  /**
   * Send HTTP request and return stream
   */
  async sendStream(request: HttpRequest, options?: RequestOptions): Promise<StreamResponse> {
    // Merge query parameters (client-level + request-level + options-level)
    const mergedParams = mergeParams(
      this.config.params,
      options?.params
    );

    // Build URL with merged params
    let finalURL = request.url;
    if (Object.keys(mergedParams).length > 0) {
      finalURL = buildURL(request.url, mergedParams);
    }

    // Add baseURL if provided and URL is relative
    if (this.config.baseURL && !finalURL.startsWith('http')) {
      finalURL = joinURL(this.config.baseURL, finalURL);
    }

    // Merge client options with request options
    const mergedRequest: HttpRequest = {
      ...request,
      url: finalURL,
      headers: {
        ...this.config.headers,
        ...request.headers,
      },
      timeout: request.timeout ?? this.config.timeout,
      proxy: request.proxy ?? this.config.proxy,
      followRedirects: request.followRedirects ?? this.config.followRedirects,
      maxRedirects: request.maxRedirects ?? this.config.maxRedirects,
      credentials: request.credentials ?? this.config.credentials,
    };

    const mergedOptions: RequestOptions = {
      timeout: options?.timeout ?? this.config.timeout,
      proxy: options?.proxy ?? this.config.proxy,
      followRedirects: options?.followRedirects ?? this.config.followRedirects,
      maxRedirects: options?.maxRedirects ?? this.config.maxRedirects,
      credentials: options?.credentials ?? this.config.credentials,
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
   * @template T - The expected response data type
   */
  async get<T = any>(url: string, options?: RequestOptions): Promise<HttpResponse<T>> {
    return this.send<T>(
      {
        method: 'GET',
        url,
      },
      options
    );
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
   * @template T - The expected response data type
   */
  async post<T = any>(
    url: string,
    data?: any,
    options?: RequestOptions
  ): Promise<HttpResponse<T>> {
    return this.send<T>(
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
   * @template T - The expected response data type
   */
  async put<T = any>(
    url: string,
    data?: any,
    options?: RequestOptions
  ): Promise<HttpResponse<T>> {
    return this.send<T>(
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
   * @template T - The expected response data type
   */
  async patch<T = any>(
    url: string,
    data?: any,
    options?: RequestOptions
  ): Promise<HttpResponse<T>> {
    return this.send<T>(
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
   * @template T - The expected response data type
   */
  async delete<T = any>(url: string, options?: RequestOptions): Promise<HttpResponse<T>> {
    return this.send<T>(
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
export { calculateSize, enhanceHttpResponse } from './base.js';
export type { IHttpClient, EnhanceOptions } from './base.js';
