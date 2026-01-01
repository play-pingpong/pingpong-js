/**
 * Node.js HTTP client implementation using undici
 */

import type { HttpRequest, HttpResponse, RequestOptions, StreamResponse } from '../types.js';
import type { IHttpClient } from './base.js';
import { getStatusText } from './statusCodes.js';
import { calculateSize, enhanceHttpResponse, type EnhanceOptions } from './base.js';
import { getDefaultRetryCondition, getBackoffDelay, sleep, shouldRetry, createErrorResponse, createCancelledResponse } from './retry.js';

export class NodeHttpClient implements IHttpClient {
  async send(req: HttpRequest, options?: RequestOptions): Promise<HttpResponse> {
    return this.sendWithRetry(req, options);
  }

  async sendStream(req: HttpRequest, options?: RequestOptions): Promise<StreamResponse> {
    const startTime = Date.now();
    
    // Dynamic import undici (only available in Node.js)
    const { request, ProxyAgent } = await import('undici');
    
    const mergedOptions = {
      ...options,
      timeout: req.timeout ?? options?.timeout,
      signal: req.signal ?? options?.signal,
      proxy: req.proxy ?? options?.proxy,
    };
    
    const undiciOptions: any = {
      method: req.method,
      headers: req.headers || {},
      body: req.body,
      bodyTimeout: mergedOptions.timeout || 30000,
      headersTimeout: 10000,
      signal: mergedOptions.signal,
    };

    // Add proxy support (Node.js only)
    if (mergedOptions.proxy) {
      undiciOptions.dispatcher = new ProxyAgent(mergedOptions.proxy);
    }
    
    try {
      const response = await request(req.url, undiciOptions);
      const endTime = Date.now();
      
      const headers: Record<string, string> = {};
      for (const [key, value] of Object.entries(response.headers)) {
        headers[key] = Array.isArray(value) ? value.join(', ') : String(value);
      }
      
      const statusText = getStatusText(response.statusCode);
      
      return {
        status: response.statusCode,
        statusText,
        headers,
        stream: response.body as NodeJS.ReadableStream,
        time: endTime - startTime,
      };
    } catch (error: any) {
      const endTime = Date.now();
      const isAborted = error.name === 'AbortError' || 
                       error.code === 'ABORT_ERR' ||
                       (error.message && error.message.includes('aborted'));
      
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
    
    // Dynamic import undici (only available in Node.js)
    const { request, ProxyAgent } = await import('undici');
    
    const mergedOptions = {
      ...options,
      timeout: req.timeout ?? options?.timeout,
      signal: req.signal ?? options?.signal,
      proxy: req.proxy ?? options?.proxy,
    };
    
    const undiciOptions: any = {
      method: req.method,
      headers: req.headers || {},
      body: req.body,
      bodyTimeout: mergedOptions.timeout || 30000,
      headersTimeout: 10000,
      signal: mergedOptions.signal,
    };

    // Add proxy support (Node.js only)
    if (mergedOptions.proxy) {
      undiciOptions.dispatcher = new ProxyAgent(mergedOptions.proxy);
    }
    
    try {
      const response = await request(req.url, undiciOptions);
      const body = await response.body.text();
      const endTime = Date.now();
      
      const headers: Record<string, string> = {};
      for (const [key, value] of Object.entries(response.headers)) {
        headers[key] = Array.isArray(value) ? value.join(', ') : String(value);
      }
      
      const statusText = getStatusText(response.statusCode);
      
      return enhanceHttpResponse({
        status: response.statusCode,
        statusText,
        headers,
        body,
        time: endTime - startTime,
        size: calculateSize(body)
      }, enhanceOptions);
    } catch (error: any) {
      const endTime = Date.now();
      const isAborted = error.name === 'AbortError' || 
                       error.code === 'ABORT_ERR' ||
                       (error.message && error.message.includes('aborted'));
      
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
