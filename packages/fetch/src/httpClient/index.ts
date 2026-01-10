/**
 * Universal HTTP Client with environment detection
 * Works in both Node.js (undici) and Browser (fetch)
 */

import type { HttpRequest, HttpResponse, HttpClientOptions, RequestOptions, StreamResponse } from '../types.js';
import type { IHttpClient } from './base.js';
import { NodeHttpClient } from './node.js';
import { BrowserHttpClient } from './browser.js';
import { buildURL, mergeParams, joinURL } from '../utils/url.js';

/**
 * Event listener types for HTTP lifecycle events
 */
export type RequestListener = (request: HttpRequest) => HttpRequest | void | Promise<HttpRequest | void>;
export type ResponseListener<T = any> = (response: HttpResponse<T>) => HttpResponse<T> | void | Promise<HttpResponse<T> | void>;
export type ErrorListener = (error: Error, request: HttpRequest) => void | Promise<void>;
export type RetryListener = (attempt: number, request: HttpRequest, response: HttpResponse) => void | Promise<void>;
export type AbortListener = (request: HttpRequest) => void | Promise<void>;

/**
 * Event context passed to listeners
 */
export interface EventContext {
  request: HttpRequest;
  options?: RequestOptions;
  attempt?: number;
  response?: HttpResponse;
  error?: Error;
}

export class HttpClient {
  private client: IHttpClient;
  private config: HttpClientOptions;
  
  // Event listeners storage - supports multiple listeners per event
  private requestListeners: RequestListener[] = [];
  private responseListeners: ResponseListener[] = [];
  private errorListeners: ErrorListener[] = [];
  private retryListeners: RetryListener[] = [];
  private abortListeners: AbortListener[] = [];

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
   * Register a request listener - called before each request is sent
   * Can modify the request by returning a new request object
   * @param listener - Function called with the request object
   * @returns Unsubscribe function to remove the listener
   */
  onRequest(listener: RequestListener): () => void {
    this.requestListeners.push(listener);
    return () => {
      const index = this.requestListeners.indexOf(listener);
      if (index > -1) this.requestListeners.splice(index, 1);
    };
  }

  /**
   * Register a response listener - called after each response is received
   * Can modify the response by returning a new response object
   * @param listener - Function called with the response object
   * @returns Unsubscribe function to remove the listener
   */
  onResponse<T = any>(listener: ResponseListener<T>): () => void {
    this.responseListeners.push(listener as ResponseListener);
    return () => {
      const index = this.responseListeners.indexOf(listener as ResponseListener);
      if (index > -1) this.responseListeners.splice(index, 1);
    };
  }

  /**
   * Register an error listener - called when a request fails
   * @param listener - Function called with error and request
   * @returns Unsubscribe function to remove the listener
   */
  onError(listener: ErrorListener): () => void {
    this.errorListeners.push(listener);
    return () => {
      const index = this.errorListeners.indexOf(listener);
      if (index > -1) this.errorListeners.splice(index, 1);
    };
  }

  /**
   * Register a retry listener - called before each retry attempt
   * @param listener - Function called with attempt number, request, and last response
   * @returns Unsubscribe function to remove the listener
   */
  onRetry(listener: RetryListener): () => void {
    this.retryListeners.push(listener);
    return () => {
      const index = this.retryListeners.indexOf(listener);
      if (index > -1) this.retryListeners.splice(index, 1);
    };
  }

  /**
   * Register an abort listener - called when a request is aborted
   * @param listener - Function called with the aborted request
   * @returns Unsubscribe function to remove the listener
   */
  onAbort(listener: AbortListener): () => void {
    this.abortListeners.push(listener);
    return () => {
      const index = this.abortListeners.indexOf(listener);
      if (index > -1) this.abortListeners.splice(index, 1);
    };
  }

  /**
   * Remove all listeners of a specific type or all listeners
   * @param event - Optional event type to clear, or undefined to clear all
   */
  off(event?: 'request' | 'response' | 'error' | 'retry' | 'abort'): void {
    if (!event) {
      this.requestListeners = [];
      this.responseListeners = [];
      this.errorListeners = [];
      this.retryListeners = [];
      this.abortListeners = [];
    } else {
      switch (event) {
        case 'request': this.requestListeners = []; break;
        case 'response': this.responseListeners = []; break;
        case 'error': this.errorListeners = []; break;
        case 'retry': this.retryListeners = []; break;
        case 'abort': this.abortListeners = []; break;
      }
    }
  }

  /**
   * Execute request listeners and allow them to modify the request
   */
  private async executeRequestListeners(request: HttpRequest): Promise<HttpRequest> {
    let modifiedRequest = request;
    for (const listener of this.requestListeners) {
      const result = await listener(modifiedRequest);
      if (result) modifiedRequest = result;
    }
    return modifiedRequest;
  }

  /**
   * Execute response listeners and allow them to modify the response
   */
  private async executeResponseListeners<T>(response: HttpResponse<T>): Promise<HttpResponse<T>> {
    let modifiedResponse = response;
    for (const listener of this.responseListeners) {
      const result = await listener(modifiedResponse);
      if (result) modifiedResponse = result as HttpResponse<T>;
    }
    return modifiedResponse;
  }

  /**
   * Execute error listeners
   */
  private async executeErrorListeners(error: Error, request: HttpRequest): Promise<void> {
    for (const listener of this.errorListeners) {
      await listener(error, request);
    }
  }

  /**
   * Execute retry listeners
   */
  private async executeRetryListeners(attempt: number, request: HttpRequest, response: HttpResponse): Promise<void> {
    for (const listener of this.retryListeners) {
      await listener(attempt, request, response);
    }
  }

  /**
   * Execute abort listeners
   */
  private async executeAbortListeners(request: HttpRequest): Promise<void> {
    for (const listener of this.abortListeners) {
      await listener(request);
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
    let mergedRequest: HttpRequest = {
      ...request,
      url: finalURL,
      headers: {
        ...this.config.headers,
        ...request.headers,
        ...options?.headers,
      },
      timeout: request.timeout ?? this.config.timeout,
      proxy: request.proxy ?? this.config.proxy,
      followRedirects: request.followRedirects ?? this.config.followRedirects,
      maxRedirects: request.maxRedirects ?? this.config.maxRedirects,
      credentials: request.credentials ?? this.config.credentials,
    };

    // Execute request listeners (can modify request)
    mergedRequest = await this.executeRequestListeners(mergedRequest);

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

    try {
      // Check if already aborted
      if (mergedOptions.signal?.aborted) {
        await this.executeAbortListeners(mergedRequest);
        // Return cancelled response
        return this.client.send(mergedRequest, mergedOptions) as Promise<HttpResponse<T>>;
      }

      // Set up abort listener if signal provided
      if (mergedOptions.signal) {
        mergedOptions.signal.addEventListener('abort', () => {
          this.executeAbortListeners(mergedRequest);
        }, { once: true });
      }

      let response = await this.client.send(mergedRequest, mergedOptions) as HttpResponse<T>;

      // Check if response indicates abort
      if (response.status === 0 && response.statusText === 'Cancelled') {
        await this.executeAbortListeners(mergedRequest);
      }

      // Execute response listeners (can modify response)
      response = await this.executeResponseListeners(response);

      return response;
    } catch (error: any) {
      await this.executeErrorListeners(error, mergedRequest);
      throw error;
    }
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
        ...options?.headers,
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
        headers: options?.headers,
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
        headers: options?.headers,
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
        headers: options?.headers,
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
        headers: options?.headers,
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
        headers: options?.headers,
      },
      options
    );
  }

  /**
   * Create a new client with different options
   * Note: Listeners are NOT copied to the new client
   */
  create(clientOptions: HttpClientOptions): HttpClient {
    return new HttpClient({
      ...this.config,
      ...clientOptions,
    });
  }

  /**
   * Get the number of listeners for a specific event
   */
  listenerCount(event: 'request' | 'response' | 'error' | 'retry' | 'abort'): number {
    switch (event) {
      case 'request': return this.requestListeners.length;
      case 'response': return this.responseListeners.length;
      case 'error': return this.errorListeners.length;
      case 'retry': return this.retryListeners.length;
      case 'abort': return this.abortListeners.length;
      default: return 0;
    }
  }
}

// Export everything
export { NodeHttpClient } from './node.js';
export { BrowserHttpClient } from './browser.js';
export { calculateSize, enhanceHttpResponse } from './base.js';
export type { IHttpClient, EnhanceOptions } from './base.js';
