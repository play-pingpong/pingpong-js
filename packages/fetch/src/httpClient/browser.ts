/**
 * Browser HTTP client implementation using fetch
 */

import type { HttpRequest, HttpResponse, RequestOptions, StreamResponse } from '../types.js';
import type { IHttpClient } from './base.js';
import { calculateSize, enhanceHttpResponse } from './base.js';

export class BrowserHttpClient implements IHttpClient {
  async send(req: HttpRequest, options?: RequestOptions): Promise<HttpResponse> {
    return this.sendWithRetry(req, options);
  }

  async sendStream(req: HttpRequest, options?: RequestOptions): Promise<StreamResponse> {
    const startTime = Date.now();
    
    const mergedOptions = {
      ...options,
      timeout: req.timeout ?? options?.timeout,
      signal: req.signal ?? options?.signal,
      proxy: req.proxy ?? options?.proxy,
    };
    
    // Warn about unsupported options
    if (mergedOptions.proxy) {
      console.warn('[@pingpong/fetch] Proxy not supported in browser. Using system proxy settings.');
    }
    
    const fetchOptions: RequestInit = {
      method: req.method,
      headers: req.headers as HeadersInit,
      body: req.body as BodyInit,
      redirect: (req.followRedirects !== false && options?.followRedirects !== false) ? 'follow' : 'manual',
      signal: mergedOptions.signal,
    };
    
    // Handle timeout with AbortController
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let abortController: AbortController | undefined;
    
    if (mergedOptions.timeout && !mergedOptions.signal) {
      abortController = new AbortController();
      fetchOptions.signal = abortController.signal;
      
      timeoutId = setTimeout(() => {
        abortController?.abort();
      }, mergedOptions.timeout);
    }
    
    try {
      const response = await fetch(req.url, fetchOptions);
      const endTime = Date.now();
      
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      
      const headers: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        headers[key] = value;
      });
      
      const stream = response.body;
      if (!stream) {
        throw new Error('Response body is null');
      }
      
      return {
        status: response.status,
        statusText: response.statusText,
        headers,
        stream: stream as ReadableStream<Uint8Array>,
        time: endTime - startTime,
      };
    } catch (error: any) {
      const endTime = Date.now();
      
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      
      const isAborted = error.name === 'AbortError' || error.name === 'AbortSignalError';
      throw new Error(isAborted ? 'Request cancelled' : error.message);
    }
  }

  private async sendWithRetry(req: HttpRequest, options?: RequestOptions): Promise<HttpResponse> {
    const retries = req.retries ?? options?.retries ?? 0;
    const retryDelay = req.retryDelay ?? options?.retryDelay ?? 1000;
    const retryCondition = options?.retryCondition ?? (req.validateStatus ? (response: HttpResponse) => !req.validateStatus!(response.status) : this.defaultRetryCondition);
    
    let lastError: HttpResponse | null = null;
    
    for (let attempt = 0; attempt <= retries; attempt++) {
      // Check if request was aborted
      if (req.signal?.aborted || options?.signal?.aborted) {
        return enhanceHttpResponse({
          status: 0,
          statusText: 'Cancelled',
          headers: {},
          body: JSON.stringify({ error: 'Request cancelled' }, null, 2),
          time: 0,
          size: 0
        });
      }
      
      try {
        const response = await this.sendOnce(req, options);
        
        // Check if we should retry
        if (attempt < retries && retryCondition(response)) {
          lastError = response;
          // Exponential backoff: delay * 2^attempt
          const delay = retryDelay * Math.pow(2, attempt);
          await this.sleep(delay);
          continue;
        }
        
        return response;
      } catch (error: any) {
        // If sendOnce throws an exception, create error response and retry
        const errorResponse = {
          status: 0,
          statusText: 'Error',
          headers: {},
          body: JSON.stringify({ error: error.message }, null, 2),
          time: 0,
          size: 0
        };
        
        if (attempt < retries) {
          lastError = enhanceHttpResponse(errorResponse);
          const delay = retryDelay * Math.pow(2, attempt);
          await this.sleep(delay);
          continue;
        }
        
        return enhanceHttpResponse(errorResponse);
      }
    }
    
    // All retries exhausted
    return enhanceHttpResponse(lastError || {
      status: 0,
      statusText: 'Error',
      headers: {},
      body: JSON.stringify({ error: 'Max retries exceeded' }, null, 2),
      time: 0,
      size: 0
    });
  }

  private defaultRetryCondition(response: HttpResponse): boolean {
    // Retry on network errors (status 0) or server errors (5xx) or rate limiting (429)
    return response.status === 0 || 
           response.status >= 500 || 
           response.status === 429;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private async sendOnce(req: HttpRequest, options?: RequestOptions): Promise<HttpResponse> {
    const startTime = Date.now();
    
    const mergedOptions = {
      ...options,
      timeout: req.timeout ?? options?.timeout,
      signal: req.signal ?? options?.signal,
      proxy: req.proxy ?? options?.proxy,
    };
    
    // Warn about unsupported options
    if (mergedOptions.proxy) {
      console.warn('[@pingpong/fetch] Proxy not supported in browser. Using system proxy settings.');
    }
    
    const fetchOptions: RequestInit = {
      method: req.method,
      headers: req.headers as HeadersInit,
      body: req.body as BodyInit,
      redirect: (req.followRedirects !== false && options?.followRedirects !== false) ? 'follow' : 'manual',
      signal: mergedOptions.signal,
    };
    
    // Handle timeout with AbortController
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let abortController: AbortController | undefined;
    
    if (mergedOptions.timeout && !mergedOptions.signal) {
      abortController = new AbortController();
      fetchOptions.signal = abortController.signal;
      
      timeoutId = setTimeout(() => {
        abortController?.abort();
      }, mergedOptions.timeout);
    }
    
    try {
      const response = await fetch(req.url, fetchOptions);
      const body = await response.text();
      const endTime = Date.now();
      
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      
      const headers: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        headers[key] = value;
      });
      
      return enhanceHttpResponse({
        status: response.status,
        statusText: response.statusText,
        headers,
        body,
        time: endTime - startTime,
        size: calculateSize(body)
      });
    } catch (error: any) {
      const endTime = Date.now();
      
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      
      const isAborted = error.name === 'AbortError' || error.name === 'AbortSignalError';
      
      return enhanceHttpResponse({
        status: 0,
        statusText: isAborted ? 'Cancelled' : 'Error',
        headers: {},
        body: JSON.stringify({ 
          error: isAborted ? 'Request cancelled' : error.message 
        }, null, 2),
        time: endTime - startTime,
        size: 0
      });
    }
  }
}
