/**
 * Browser HTTP client implementation using fetch
 */

import type { HttpRequest, HttpResponse, RequestOptions } from '../types.js';
import type { IHttpClient } from './base.js';
import { calculateSize } from './base.js';

export class BrowserHttpClient implements IHttpClient {
  async send(req: HttpRequest, options?: RequestOptions): Promise<HttpResponse> {
    const startTime = Date.now();
    
    const mergedOptions = {
      ...options,
      timeout: req.timeout || options?.timeout,
      signal: req.signal || options?.signal,
      proxy: req.proxy || options?.proxy,
    };
    
    // Warn about unsupported options
    if (mergedOptions.proxy) {
      console.warn('[pingpong-agent] Proxy not supported in browser. Using system proxy settings.');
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
      
      return {
        status: response.status,
        statusText: response.statusText,
        headers,
        body,
        time: endTime - startTime,
        size: calculateSize(body)
      };
    } catch (error: any) {
      const endTime = Date.now();
      
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      
      return {
        status: 0,
        statusText: 'Error',
        headers: {},
        body: JSON.stringify({ 
          error: error.name === 'AbortError' ? 'Request timeout' : error.message 
        }, null, 2),
        time: endTime - startTime,
        size: 0
      };
    }
  }
}
