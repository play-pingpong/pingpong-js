/**
 * Browser HTTP client implementation using fetch
 */

import type { HttpRequest, HttpResponse, RequestOptions, StreamResponse } from '../types.js';
import { getStatusText } from './statusCodes.js';
import type { IHttpClient } from './base.js';
import { calculateSize, enhanceHttpResponse, type EnhanceOptions } from './base.js';
import { getDefaultRetryCondition, getBackoffDelay, sleep, shouldRetry, createErrorResponse, createCancelledResponse } from './retry.js';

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
      credentials: req.credentials ?? options?.credentials,
    };
    
    // Warn about unsupported options
    if (mergedOptions.proxy) {
      console.warn('[pingpong-fetch] Proxy not supported in browser. Using system proxy settings.');
    }
    
    const fetchOptions: RequestInit = {
      method: req.method,
      headers: req.headers as HeadersInit,
      body: req.body as BodyInit,
      redirect: (req.followRedirects !== false && options?.followRedirects !== false) ? 'follow' : 'manual',
      signal: mergedOptions.signal,
      credentials: mergedOptions.credentials,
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
        statusText: getStatusText(response.status),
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
    const retryCondition = options?.retryCondition ?? getDefaultRetryCondition(req.validateStatus);
    const enhanceOptions: EnhanceOptions = { json: options?.json };
    
    let lastError: HttpResponse | null = null;
    
    for (let attempt = 0; attempt <= retries; attempt++) {
      if (req.signal?.aborted || options?.signal?.aborted) {
        return enhanceHttpResponse(createCancelledResponse() as any, enhanceOptions);
      }
      
      try {
        const response = await this.sendOnce(req, options);
        
        if (shouldRetry(attempt, retries, response, retryCondition)) {
          lastError = response;
          await sleep(getBackoffDelay(retryDelay, attempt));
          continue;
        }
        
        return response;
      } catch (error: any) {
        const errorResponse = createErrorResponse(error.message);
        
        if (attempt < retries) {
          lastError = enhanceHttpResponse(errorResponse as any, enhanceOptions);
          await sleep(getBackoffDelay(retryDelay, attempt));
          continue;
        }
        
        return enhanceHttpResponse(errorResponse as any, enhanceOptions);
      }
    }
    
    return enhanceHttpResponse((lastError || createErrorResponse('Max retries exceeded')) as any, enhanceOptions);
  }

  private async sendOnce(req: HttpRequest, options?: RequestOptions): Promise<HttpResponse> {
    const startTime = Date.now();
    const enhanceOptions: EnhanceOptions = { json: options?.json };
    
    const mergedOptions = {
      ...options,
      timeout: req.timeout ?? options?.timeout,
      signal: req.signal ?? options?.signal,
      proxy: req.proxy ?? options?.proxy,
      credentials: req.credentials ?? options?.credentials,
    };
    
    // Warn about unsupported options
    if (mergedOptions.proxy) {
      console.warn('[pingpong-fetch] Proxy not supported in browser. Using system proxy settings.');
    }
    
    const fetchOptions: RequestInit = {
      method: req.method,
      headers: req.headers as HeadersInit,
      body: req.body as BodyInit,
      redirect: (req.followRedirects !== false && options?.followRedirects !== false) ? 'follow' : 'manual',
      signal: mergedOptions.signal,
      credentials: mergedOptions.credentials,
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
        statusText: getStatusText(response.status),
        headers,
        body,
        time: endTime - startTime,
        size: calculateSize(body)
      }, enhanceOptions);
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
      }, enhanceOptions);
    }
  }
}
