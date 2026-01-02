/**
 * pingpong-fetch Plugins
 * Ready-to-use event listeners for common use cases
 * 
 * @example
 * import pingpong, { withAuth, withLogging } from '@pingpong-js/fetch';
 * 
 * pingpong.onRequest(withAuth(() => localStorage.getItem('token')));
 * pingpong.onResponse(withLogging());
 */

import type { HttpRequest, HttpResponse } from '../types.js';
import type { RequestListener, ResponseListener, ErrorListener, RetryListener } from '../httpClient/index.js';

// ═══════════════════════════════════════════════════════════════
// Authentication Plugins
// ═══════════════════════════════════════════════════════════════

/**
 * Add Bearer token authentication to all requests
 * @param getToken - Function that returns the token (can be async)
 * @example
 * pingpong.onRequest(withAuth(() => localStorage.getItem('token')));
 * pingpong.onRequest(withAuth(async () => await getTokenFromStore()));
 */
export function withAuth(
  getToken: () => string | null | undefined | Promise<string | null | undefined>
): RequestListener {
  return async (req) => {
    const token = await getToken();
    if (token) {
      req.headers = { ...req.headers, 'Authorization': `Bearer ${token}` };
    }
    return req;
  };
}

/**
 * Add API key authentication to all requests
 * @param apiKey - The API key or function that returns it
 * @param headerName - Header name (default: 'X-API-Key')
 * @example
 * pingpong.onRequest(withApiKey('my-api-key'));
 * pingpong.onRequest(withApiKey(() => process.env.API_KEY, 'Authorization'));
 */
export function withApiKey(
  apiKey: string | (() => string | null | undefined),
  headerName: string = 'X-API-Key'
): RequestListener {
  return (req) => {
    const key = typeof apiKey === 'function' ? apiKey() : apiKey;
    if (key) {
      req.headers = { ...req.headers, [headerName]: key };
    }
    return req;
  };
}

/**
 * Add Basic authentication to all requests
 * @param username - Username or function that returns it
 * @param password - Password or function that returns it
 * @example
 * pingpong.onRequest(withBasicAuth('user', 'pass'));
 */
export function withBasicAuth(
  username: string | (() => string),
  password: string | (() => string)
): RequestListener {
  return (req) => {
    const user = typeof username === 'function' ? username() : username;
    const pass = typeof password === 'function' ? password() : password;
    const encoded = typeof btoa !== 'undefined' 
      ? btoa(`${user}:${pass}`)
      : Buffer.from(`${user}:${pass}`).toString('base64');
    req.headers = { ...req.headers, 'Authorization': `Basic ${encoded}` };
    return req;
  };
}

// ═══════════════════════════════════════════════════════════════
// Logging Plugins
// ═══════════════════════════════════════════════════════════════

export interface LoggingOptions {
  /** Log request details (default: true) */
  request?: boolean;
  /** Log response details (default: true) */
  response?: boolean;
  /** Log response body (default: false) */
  body?: boolean;
  /** Log headers (default: false) */
  headers?: boolean;
  /** Custom logger function (default: console.log) */
  logger?: (message: string, data?: any) => void;
  /** Prefix for log messages (default: '[pingpong]') */
  prefix?: string;
}

/**
 * Log all requests
 * @param options - Logging options
 * @example
 * pingpong.onRequest(withRequestLogging());
 * pingpong.onRequest(withRequestLogging({ headers: true }));
 */
export function withRequestLogging(options: LoggingOptions = {}): RequestListener {
  const { logger = console.log, prefix = '[pingpong]', headers = false } = options;
  
  return (req) => {
    logger(`${prefix} → ${req.method} ${req.url}`);
    if (headers && req.headers) {
      logger(`${prefix}   Headers:`, req.headers);
    }
    return req;
  };
}

/**
 * Log all responses
 * @param options - Logging options
 * @example
 * pingpong.onResponse(withResponseLogging());
 * pingpong.onResponse(withResponseLogging({ body: true }));
 */
export function withResponseLogging<T = any>(options: LoggingOptions = {}): ResponseListener<T> {
  const { logger = console.log, prefix = '[pingpong]', body = false, headers = false } = options;
  
  return (res) => {
    const status = res.ok() ? '✓' : '✗';
    logger(`${prefix} ← ${status} ${res.status} ${res.statusText} (${res.time}ms, ${res.size} bytes)`);
    if (headers) {
      logger(`${prefix}   Headers:`, res.headers);
    }
    if (body && res.data) {
      logger(`${prefix}   Body:`, res.data);
    }
    return res;
  };
}

/**
 * Combined request and response logging
 * Returns array of listeners: [requestListener, responseListener]
 * @example
 * const [reqLog, resLog] = withLogging();
 * pingpong.onRequest(reqLog);
 * pingpong.onResponse(resLog);
 */
export function withLogging(options: LoggingOptions = {}): [RequestListener, ResponseListener] {
  return [
    withRequestLogging(options),
    withResponseLogging(options),
  ];
}

// ═══════════════════════════════════════════════════════════════
// Request Enhancement Plugins
// ═══════════════════════════════════════════════════════════════

/**
 * Add unique request ID to all requests
 * @param headerName - Header name (default: 'X-Request-ID')
 * @param generator - Custom ID generator (default: timestamp + random)
 * @example
 * pingpong.onRequest(withRequestId());
 * pingpong.onRequest(withRequestId('X-Correlation-ID', () => crypto.randomUUID()));
 */
export function withRequestId(
  headerName: string = 'X-Request-ID',
  generator?: () => string
): RequestListener {
  const generateId = generator || (() => `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`);
  
  return (req) => {
    req.headers = { ...req.headers, [headerName]: generateId() };
    return req;
  };
}

/**
 * Add custom headers to all requests
 * @param headers - Headers object or function that returns headers
 * @example
 * pingpong.onRequest(withHeaders({ 'X-App-Version': '1.0.0' }));
 * pingpong.onRequest(withHeaders(() => ({ 'X-Timestamp': Date.now().toString() })));
 */
export function withHeaders(
  headers: Record<string, string> | (() => Record<string, string>)
): RequestListener {
  return (req) => {
    const h = typeof headers === 'function' ? headers() : headers;
    req.headers = { ...req.headers, ...h };
    return req;
  };
}

/**
 * Add default timeout to all requests (only if not already set)
 * @param timeout - Timeout in milliseconds
 * @example
 * pingpong.onRequest(withTimeout(5000));
 */
export function withTimeout(timeout: number): RequestListener {
  return (req) => {
    if (!req.timeout) {
      req.timeout = timeout;
    }
    return req;
  };
}

// ═══════════════════════════════════════════════════════════════
// Response Processing Plugins
// ═══════════════════════════════════════════════════════════════

/**
 * Validate response with custom validator function
 * @param validator - Function that validates response data
 * @param options - Options
 * @example
 * pingpong.onResponse(withValidation(data => {
 *   if (!data.id) throw new Error('Missing id');
 *   return true;
 * }));
 */
export function withValidation<T = any>(
  validator: (data: T) => boolean | void,
  options: { strict?: boolean } = {}
): ResponseListener<T> {
  const { strict = true } = options;
  
  return (res) => {
    if (!res.ok() || res.data === null) return res;
    
    try {
      validator(res.data);
    } catch (error: any) {
      if (strict) throw error;
      console.warn('[pingpong] Validation warning:', error.message);
    }
    
    return res;
  };
}

/**
 * Transform response data
 * @param transformer - Function that transforms response data
 * @example
 * pingpong.onResponse(withTransform(data => ({
 *   ...data,
 *   fetchedAt: new Date().toISOString()
 * })));
 */
export function withTransform<T = any, R = T>(
  transformer: (data: T, response: HttpResponse<T>) => R
): ResponseListener<T> {
  return (res) => {
    if (!res.ok() || res.data === null) return res;
    
    const transformed = transformer(res.data, res);
    return { ...res, data: transformed } as unknown as HttpResponse<T>;
  };
}

/**
 * Cache successful GET responses
 * @param options - Cache options
 * @example
 * pingpong.onResponse(withCache({ ttl: 60000 }));
 */
export function withCache<T = any>(options: {
  /** Time to live in milliseconds (default: 5 minutes) */
  ttl?: number;
  /** Custom cache key generator */
  keyGenerator?: (res: HttpResponse<T>) => string;
  /** Max cache size (default: 100) */
  maxSize?: number;
} = {}): ResponseListener<T> {
  const { ttl = 5 * 60 * 1000, maxSize = 100 } = options;
  const cache = new Map<string, { data: T; expires: number }>();
  
  return (res) => {
    // Only cache successful GET responses
    if (!res.ok() || res.data === null) return res;
    
    const key = options.keyGenerator?.(res) || res.raw().body?.slice(0, 100) || '';
    
    // Check if already cached
    const cached = cache.get(key);
    if (cached && cached.expires > Date.now()) {
      return { ...res, data: cached.data } as HttpResponse<T>;
    }
    
    // Cache the response
    if (cache.size >= maxSize) {
      // Remove oldest entry
      const firstKey = cache.keys().next().value;
      if (firstKey) cache.delete(firstKey);
    }
    
    cache.set(key, { data: res.data, expires: Date.now() + ttl });
    
    return res;
  };
}

// ═══════════════════════════════════════════════════════════════
// Error Handling Plugins
// ═══════════════════════════════════════════════════════════════

/**
 * Report errors to external service
 * @param reporter - Function to report errors
 * @example
 * pingpong.onError(withErrorReporting((error, req) => {
 *   Sentry.captureException(error, { extra: { url: req.url } });
 * }));
 */
export function withErrorReporting(
  reporter: (error: Error, request: HttpRequest) => void | Promise<void>
): ErrorListener {
  return async (error, request) => {
    try {
      await reporter(error, request);
    } catch (reportError) {
      console.error('[pingpong] Error reporting failed:', reportError);
    }
  };
}

/**
 * Log retry attempts
 * @param options - Options
 * @example
 * pingpong.onRetry(withRetryLogging());
 */
export function withRetryLogging(options: {
  logger?: (message: string) => void;
  prefix?: string;
} = {}): RetryListener {
  const { logger = console.log, prefix = '[pingpong]' } = options;
  
  return (attempt, request, response) => {
    logger(`${prefix} ↻ Retry ${attempt} for ${request.method} ${request.url} (status: ${response.status})`);
  };
}

// ═══════════════════════════════════════════════════════════════
// Response Status Plugins
// ═══════════════════════════════════════════════════════════════

/**
 * Handle specific status codes
 * @param handlers - Map of status codes to handlers
 * @example
 * pingpong.onResponse(withStatusHandlers({
 *   401: () => { redirect('/login'); },
 *   403: () => { showForbiddenMessage(); },
 *   429: (res) => { console.log('Rate limited, retry after:', res.header('Retry-After')); },
 * }));
 */
export function withStatusHandlers<T = any>(
  handlers: Record<number, (response: HttpResponse<T>) => void | Promise<void>>
): ResponseListener<T> {
  return async (res) => {
    const handler = handlers[res.status];
    if (handler) {
      await handler(res);
    }
    return res;
  };
}

/**
 * Throw error on specific status codes
 * @param statusCodes - Array of status codes that should throw (default: [])
 * @param options - Options
 * @example
 * pingpong.onResponse(withThrowOnStatus([401, 403, 500]));
 */
export function withThrowOnStatus<T = any>(
  statusCodes: number[] = [],
  options: { message?: (res: HttpResponse<T>) => string } = {}
): ResponseListener<T> {
  return (res) => {
    if (statusCodes.includes(res.status)) {
      const message = options.message?.(res) || `Request failed with status ${res.status}`;
      throw new Error(message);
    }
    return res;
  };
}

// ═══════════════════════════════════════════════════════════════
// Timing & Performance Plugins
// ═══════════════════════════════════════════════════════════════

/**
 * Track request timing and emit metrics
 * @param onMetric - Callback for each metric
 * @example
 * pingpong.onResponse(withMetrics((metric) => {
 *   analytics.track('api_request', metric);
 * }));
 */
export function withMetrics<T = any>(
  onMetric: (metric: {
    url: string;
    method: string;
    status: number;
    time: number;
    size: number;
    success: boolean;
  }) => void
): ResponseListener<T> {
  return (res) => {
    onMetric({
      url: res.raw().body?.slice(0, 100) || 'unknown', // Approximate, actual URL not on response
      method: 'UNKNOWN', // Not available on response
      status: res.status,
      time: res.time,
      size: res.size,
      success: res.ok(),
    });
    return res;
  };
}

/**
 * Warn if request takes too long
 * @param threshold - Time threshold in milliseconds
 * @param onSlow - Callback for slow requests
 * @example
 * pingpong.onResponse(withSlowRequestWarning(3000, (res) => {
 *   console.warn('Slow request detected:', res.time, 'ms');
 * }));
 */
export function withSlowRequestWarning<T = any>(
  threshold: number,
  onSlow?: (response: HttpResponse<T>) => void
): ResponseListener<T> {
  return (res) => {
    if (res.time > threshold) {
      if (onSlow) {
        onSlow(res);
      } else {
        console.warn(`[pingpong] Slow request: ${res.time}ms (threshold: ${threshold}ms)`);
      }
    }
    return res;
  };
}
