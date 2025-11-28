import { request } from 'undici';
import { HttpRequest, HttpResponse, RequestOptions } from './types';

export class HttpClient {
  async send(req: HttpRequest, options?: RequestOptions): Promise<HttpResponse> {
    const startTime = Date.now();
    
    const undiciOptions: any = {
      method: req.method,
      headers: req.headers || {},
      body: req.body,
      bodyTimeout: options?.timeout || 30000,
      headersTimeout: 10000,
    };

    // Add proxy support
    if (options?.proxy) {
      const proxyUrl = new URL(options.proxy);
      undiciOptions.dispatcher = new (require('undici').ProxyAgent)(options.proxy);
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
      
      return {
        status: response.statusCode,
        statusText,
        headers,
        body,
        time: endTime - startTime,
        size: Buffer.byteLength(body)
      } as HttpResponse;
    } catch (error: any) {
      const endTime = Date.now();
      return {
        status: 0,
        statusText: 'Error',
        headers: {},
        body: JSON.stringify({ error: error.message }, null, 2),
        time: endTime - startTime,
        size: 0
      } as HttpResponse;
    }
  }

  private getStatusText(code: number): string {
    const statusTexts: Record<number, string> = {
      200: 'OK',
      201: 'Created',
      204: 'No Content',
      400: 'Bad Request',
      401: 'Unauthorized',
      403: 'Forbidden',
      404: 'Not Found',
      500: 'Internal Server Error',
      502: 'Bad Gateway',
      503: 'Service Unavailable'
    };
    return statusTexts[code] || 'Unknown';
  }
}
