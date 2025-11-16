/**
 * HTTP types for pingpong-agent
 */

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';

export interface HttpHeaders {
  [key: string]: string | string[];
}

export interface HttpRequest {
  method: HttpMethod;
  url: string;
  headers?: HttpHeaders;
  body?: string | Uint8Array | Blob | FormData;
  timeout?: number;
  signal?: AbortSignal;
  proxy?: string;
  followRedirects?: boolean;
  maxRedirects?: number;
  retries?: number;
  retryDelay?: number;
  validateStatus?: (status: number) => boolean;
}

export interface HttpClientOptions {
  baseURL?: string;
  timeout?: number;
  headers?: HttpHeaders;
  proxy?: string; // Node.js only
  validateStatus?: (status: number) => boolean;
  followRedirects?: boolean;
  maxRedirects?: number;
}

export interface RequestOptions {
  timeout?: number;
  headers?: HttpHeaders;
  signal?: AbortSignal;
  proxy?: string; // Node.js only
  followRedirects?: boolean;
  maxRedirects?: number;
}

export interface HttpResponse {
  status: number;
  statusText: string;
  headers: HttpHeaders;
  body: string;
  time: number;
  size: number;
}
