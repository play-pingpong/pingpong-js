/**
 * Core types shared across PingPong packages
 */

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';

export interface HttpHeaders {
  [key: string]: string | string[];
}

export interface HttpRequest {
  method: HttpMethod;
  url: string;
  headers?: HttpHeaders;
  body?: string | Buffer | FormData;
  timeout?: number;
  proxy?: string;
  followRedirects?: boolean;
  maxRedirects?: number;
  retries?: number;
  retryDelay?: number;
  validateStatus?: (status: number) => boolean;
}

export interface HttpResponse {
  status: number;
  statusText: string;
  headers: HttpHeaders;
  body: string;
  time: number;
  size: number;
}

export interface Environment {
  name: string;
  variables: Record<string, string>;
}

export interface Collection {
  name: string;
  requests: SavedRequest[];
  environment?: string;
  baseURL?: string;
  headers?: HttpHeaders;
}

export interface SavedRequest {
  name: string;
  method: HttpMethod;
  url: string;
  headers?: HttpHeaders;
  body?: string;
  description?: string;
  folder?: string;
}

export interface Cookie {
  name: string;
  value: string;
  domain?: string;
  path?: string;
  expires?: Date;
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: 'Strict' | 'Lax' | 'None';
}

export interface CookieJar {
  [domain: string]: Cookie[];
}

export interface OAuthConfig {
  type: 'client_credentials' | 'authorization_code' | 'password';
  tokenUrl: string;
  clientId: string;
  clientSecret: string;
  scope?: string;
  username?: string;
  password?: string;
}

export interface OAuthToken {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
  scope?: string;
  expiresAt: number;
}

export interface Assertion {
  type: 'status' | 'header' | 'body' | 'time' | 'custom';
  condition: string;
  expected?: any;
  actual?: any;
  passed?: boolean;
  message?: string;
}

export interface RequestChain {
  steps: ChainStep[];
  variables: Record<string, any>;
}

export interface ChainStep {
  name: string;
  request: HttpRequest;
  extract?: Extract[];
  assertions?: Assertion[];
}

export interface Extract {
  name: string;
  path: string; // JSONPath or regex
  type: 'json' | 'header' | 'regex';
}

export interface ProxyConfig {
  protocol: 'http' | 'https' | 'socks' | 'socks5';
  host: string;
  port: number;
  auth?: {
    username: string;
    password: string;
  };
}

export interface CertificateConfig {
  cert?: string | Buffer;
  key?: string | Buffer;
  ca?: string | Buffer;
  passphrase?: string;
  rejectUnauthorized?: boolean;
}

export interface RetryConfig {
  attempts: number;
  delay: number;
  backoff?: 'linear' | 'exponential';
  retryCondition?: (error: any, response?: HttpResponse) => boolean;
}

export interface CacheConfig {
  ttl: number; // seconds
  key?: string;
  strategy?: 'memory' | 'file';
}

export interface LoadTestConfig {
  requests: number;
  concurrency: number;
  duration?: number;
  rampUp?: number;
}

export interface LoadTestResult {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  averageTime: number;
  minTime: number;
  maxTime: number;
  requestsPerSecond: number;
  statusCodes: Record<number, number>;
}
