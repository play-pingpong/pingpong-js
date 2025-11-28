/**
 * Node.js HTTP client implementation using undici
 */

import type { HttpRequest, HttpResponse, RequestOptions, StreamResponse } from '../types.js';
import type { IHttpClient } from './base.js';
import { calculateSize, enhanceHttpResponse } from './base.js';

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
      
      const statusText = this.getStatusText(response.statusCode);
      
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
      
      const statusText = this.getStatusText(response.statusCode);
      
      return enhanceHttpResponse({
        status: response.statusCode,
        statusText,
        headers,
        body,
        time: endTime - startTime,
        size: calculateSize(body)
      });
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
      });
    }
  }

  private getStatusText(code: number): string {
    const statusTexts: Record<number, string> = {
      200: 'OK',
      201: 'Created',
      202: 'Accepted',
      204: 'No Content',
      301: 'Moved Permanently',
      302: 'Found',
      304: 'Not Modified',
      400: 'Bad Request',
      401: 'Unauthorized',
      403: 'Forbidden',
      404: 'Not Found',
      405: 'Method Not Allowed',
      408: 'Request Timeout',
      429: 'Too Many Requests',
      500: 'Internal Server Error',
      502: 'Bad Gateway',
      503: 'Service Unavailable',
      504: 'Gateway Timeout'
    };
    return statusTexts[code] || 'Unknown';
  }
}
