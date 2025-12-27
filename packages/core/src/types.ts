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
  body?: string | Uint8Array | Blob | FormData;
  timeout?: number;
  signal?: AbortSignal;
  proxy?: string;
  followRedirects?: boolean;
  maxRedirects?: number;
  retries?: number;
  retryDelay?: number;
  validateStatus?: (status: number) => boolean;
  credentials?: 'omit' | 'same-origin' | 'include'; // Browser only: controls cookie sending
}

export interface HttpClientOptions {
  baseURL?: string;
  timeout?: number;
  headers?: HttpHeaders;
  proxy?: string; // Node.js only
  retry?: RetryConfig;
  validateStatus?: (status: number) => boolean;
  followRedirects?: boolean;
  maxRedirects?: number;
  credentials?: 'omit' | 'same-origin' | 'include'; // Browser only: controls cookie sending
}

export interface RequestOptions {
  timeout?: number;
  headers?: HttpHeaders;
  signal?: AbortSignal;
  proxy?: string; // Node.js only
  followRedirects?: boolean;
  maxRedirects?: number;
  credentials?: 'omit' | 'same-origin' | 'include'; // Browser only: controls cookie sending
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
  id: string;
  name: string;
  description?: string;
  requests: SavedRequest[];
  folders?: CollectionFolder[];
  environment?: string;
  baseURL?: string;
  headers?: HttpHeaders;
  assertions?: Assertion[]; // Collection-level assertions applied to all requests
  createdAt?: number;
  updatedAt?: number;
  isDefault?: boolean; // Mark as default/system collection
  isHidden?: boolean; // Hide from UI (for default collections that user wants to hide)
}

export interface CollectionFolder {
  id: string;
  name: string;
  description?: string;
  requests: SavedRequest[];
  folders?: CollectionFolder[];
}

export interface SavedRequest {
  id: string;
  name: string;
  method: HttpMethod;
  url: string;
  headers?: HttpHeaders;
  body?: string;
  description?: string;
  folder?: string;
  extracts?: Extract[]; // Array of Extract objects
  assertions?: Assertion[]; // Array of Assertion objects
  createdAt?: number;
  updatedAt?: number;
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
  id?: string;
  type: 'status' | 'header' | 'body' | 'time' | 'size' | 'custom';
  condition: string; // e.g., "equals", "contains", "matches", "greaterThan", "lessThan", "exists", "notExists"
  field?: string; // For header assertions: header name to check
  jsonPath?: string; // For body assertions: JSONPath expression
  expected?: any;
  actual?: any;
  passed?: boolean;
  message?: string;
}

export interface AssertionResult {
  assertionId?: string;
  type: string;
  condition: string;
  expected?: any;
  actual?: any;
  passed: boolean;
  message: string;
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

export interface LoadTestPhase {
  duration: number; // seconds
  arrivalRate?: number; // requests per second
  rampTo?: number; // ramp up to this rate
  pause?: number; // pause before phase (seconds)
}

export interface LoadTestConfig {
  target?: string; // base URL
  phases: LoadTestPhase[];
  timeout?: number;
  maxVusers?: number; // max virtual users
}

export interface LoadTestScenario {
  name: string;
  weight?: number; // for weighted distribution
  flow: SavedRequest[];
}

export interface LoadTestMetrics {
  startTime: number;
  endTime?: number;
  duration: number;
  
  requests: {
    total: number;
    completed: number;
    failed: number;
    errors: Record<string, number>;
  };
  
  latency: {
    min: number;
    max: number;
    mean: number;
    median: number;
    p95: number;
    p99: number;
    values: number[];
  };
  
  throughput: {
    requestsPerSecond: number;
    bytesPerSecond: number;
  };
  
  statusCodes: Record<number, number>;
  
  virtualUsers: {
    min: number;
    max: number;
    current: number;
  };
}

export interface LoadTestResult {
  config: LoadTestConfig;
  metrics: LoadTestMetrics;
  scenarios?: Record<string, LoadTestMetrics>;
  errors: Array<{
    timestamp: number;
    message: string;
    request?: string;
  }>;
}

export interface LoadTestOptions {
  quiet?: boolean;
  json?: boolean;
  output?: string;
  stopOnError?: boolean;
}

export interface CollectionRunnerRequest {
  requestId: string;
  name: string;
  method: HttpMethod;
  url: string;
  headers?: HttpHeaders;
  body?: string;
  extracts?: Extract[];
  assertions?: Assertion[];
  delay?: number; // Delay before executing request (ms)
}

export interface CollectionRunnerResult {
  id: string;
  collectionId: string;
  collectionName: string;
  startTime: number;
  endTime?: number;
  duration?: number;
  totalRequests: number;
  passedRequests: number;
  failedRequests: number;
  results: RequestRunResult[];
  extractedVariables: Record<string, any>;
  status: 'running' | 'completed' | 'failed';
}

export interface RequestRunResult {
  requestId: string;
  requestName: string;
  method: HttpMethod;
  url: string;
  status: number;
  statusText: string;
  headers: HttpHeaders;
  body: string;
  time: number;
  size: number;
  passed: boolean;
  assertions: AssertionResult[];
  extractedVariables?: Record<string, any>;
  error?: string;
}

export interface PostmanCollection {
  info: {
    name: string;
    description?: string;
    version?: string;
  };
  item: PostmanItem[];
  auth?: any;
  variable?: Array<{ key: string; value: string }>;
}

export interface PostmanItem {
  name: string;
  description?: string;
  item?: PostmanItem[];
  request?: {
    method: HttpMethod;
    header?: Array<{ key: string; value: string }>;
    body?: {
      mode?: string;
      raw?: string;
    };
    url?: {
      raw?: string;
      protocol?: string;
      host?: string[];
      path?: string[];
      query?: Array<{ key: string; value: string }>;
    };
  };
}
