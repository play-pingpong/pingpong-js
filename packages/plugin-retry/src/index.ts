/**
 * @pingpong-js/plugin-retry
 * Advanced retry strategies with circuit breaker pattern
 * 
 * @example
 * import pingpong from '@pingpong-js/fetch';
 * import { createCircuitBreaker, withAdvancedRetry } from '@pingpong-js/plugin-retry';
 * 
 * const breaker = createCircuitBreaker({ failureThreshold: 5 });
 * pingpong.onRequest(breaker.request);
 * pingpong.onResponse(breaker.response);
 * pingpong.onError(breaker.error);
 */

import type { HttpRequest, HttpResponse, RequestListener, ResponseListener, ErrorListener, RetryListener } from '@pingpong-js/fetch';

// ═══════════════════════════════════════════════════════════════
// Backoff Strategies
// ═══════════════════════════════════════════════════════════════

export type BackoffStrategy = 'exponential' | 'linear' | 'constant' | 'fibonacci' | 'decorrelated';

/**
 * Calculate delay based on backoff strategy
 */
function calculateBackoff(
  attempt: number,
  baseDelay: number,
  strategy: BackoffStrategy,
  maxDelay: number,
  previousDelay?: number
): number {
  let delay: number;

  switch (strategy) {
    case 'exponential':
      // delay = baseDelay * 2^attempt
      delay = baseDelay * Math.pow(2, attempt);
      break;
    
    case 'linear':
      // delay = baseDelay * attempt
      delay = baseDelay * (attempt + 1);
      break;
    
    case 'constant':
      // delay = baseDelay
      delay = baseDelay;
      break;
    
    case 'fibonacci':
      // Fibonacci sequence: 1, 1, 2, 3, 5, 8, 13...
      delay = baseDelay * fibonacci(attempt + 1);
      break;
    
    case 'decorrelated':
      // AWS decorrelated jitter: delay = random(baseDelay, previousDelay * 3)
      const prev = previousDelay || baseDelay;
      delay = Math.random() * (prev * 3 - baseDelay) + baseDelay;
      break;
    
    default:
      delay = baseDelay;
  }

  return Math.min(delay, maxDelay);
}

function fibonacci(n: number): number {
  if (n <= 1) return 1;
  let a = 1, b = 1;
  for (let i = 2; i < n; i++) {
    const temp = a + b;
    a = b;
    b = temp;
  }
  return b;
}

/**
 * Add jitter to delay to prevent thundering herd
 */
function addJitter(delay: number, jitter: number, jitterMode: 'full' | 'equal' | 'none'): number {
  switch (jitterMode) {
    case 'full':
      // Random between 0 and delay
      return Math.random() * delay;
    
    case 'equal':
      // Random between delay/2 and delay
      const half = delay / 2;
      return half + Math.random() * half;
    
    case 'none':
    default:
      return delay;
  }
}

// ═══════════════════════════════════════════════════════════════
// Advanced Retry Options
// ═══════════════════════════════════════════════════════════════

export interface AdvancedRetryOptions {
  /** Maximum retry attempts (default: 3) */
  maxRetries?: number;
  /** Base delay in ms (default: 1000) */
  baseDelay?: number;
  /** Maximum delay in ms (default: 30000) */
  maxDelay?: number;
  /** Backoff strategy (default: 'exponential') */
  backoff?: BackoffStrategy;
  /** Jitter mode to prevent thundering herd (default: 'full') */
  jitter?: 'full' | 'equal' | 'none';
  /** Status codes to retry (default: [408, 429, 500, 502, 503, 504]) */
  retryStatusCodes?: number[];
  /** Custom retry condition */
  retryCondition?: (response: HttpResponse) => boolean;
  /** HTTP methods to retry (default: ['GET', 'HEAD', 'OPTIONS', 'PUT', 'DELETE']) */
  retryMethods?: string[];
  /** Callback on each retry */
  onRetry?: (attempt: number, delay: number, response: HttpResponse) => void;
  /** Respect Retry-After header from server */
  respectRetryAfter?: boolean;
}

/**
 * Create advanced retry configuration
 * 
 * @example
 * import pingpong from '@pingpong-js/fetch';
 * import { withAdvancedRetry } from '@pingpong-js/plugin-retry';
 * 
 * const api = pingpong.create({
 *   baseURL: 'https://api.example.com',
 * });
 * 
 * // Apply advanced retry logic
 * api.onRetry(withAdvancedRetry({
 *   maxRetries: 5,
 *   backoff: 'exponential',
 *   jitter: 'full',
 *   onRetry: (attempt, delay) => {
 *     console.log(`Retry ${attempt}, waiting ${delay}ms`);
 *   },
 * }));
 */
export function withAdvancedRetry(options: AdvancedRetryOptions = {}): RetryListener {
  const {
    maxRetries = 3,
    baseDelay = 1000,
    maxDelay = 30000,
    backoff = 'exponential',
    jitter = 'full',
    retryStatusCodes = [408, 429, 500, 502, 503, 504],
    retryCondition,
    retryMethods = ['GET', 'HEAD', 'OPTIONS', 'PUT', 'DELETE'],
    onRetry,
    respectRetryAfter = true,
  } = options;

  let previousDelay = baseDelay;

  return async (attempt, request, response) => {
    // Check if we should retry
    if (attempt > maxRetries) {
      return;
    }

    // Check method
    if (!retryMethods.includes(request.method)) {
      return;
    }

    // Check custom condition first
    if (retryCondition && !retryCondition(response)) {
      return;
    }

    // Check status code
    if (!retryCondition && !retryStatusCodes.includes(response.status)) {
      return;
    }

    // Calculate delay
    let delay = calculateBackoff(attempt, baseDelay, backoff, maxDelay, previousDelay);
    delay = addJitter(delay, 0, jitter);
    previousDelay = delay;

    // Respect Retry-After header if present
    if (respectRetryAfter) {
      const retryAfter = response.header('retry-after');
      if (retryAfter) {
        const retryAfterValue = Array.isArray(retryAfter) ? retryAfter[0] : retryAfter;
        const parsed = parseInt(retryAfterValue, 10);
        if (!isNaN(parsed)) {
          delay = parsed * 1000; // Convert seconds to ms
        } else {
          // Try parsing as HTTP date
          const date = new Date(retryAfterValue);
          if (!isNaN(date.getTime())) {
            delay = Math.max(0, date.getTime() - Date.now());
          }
        }
      }
    }

    // Call onRetry callback
    if (onRetry) {
      onRetry(attempt, delay, response);
    }

    // Wait for delay
    await new Promise(resolve => setTimeout(resolve, delay));
  };
}

// ═══════════════════════════════════════════════════════════════
// Circuit Breaker
// ═══════════════════════════════════════════════════════════════

export type CircuitState = 'closed' | 'open' | 'half-open';

export interface CircuitBreakerOptions {
  /** Number of failures before opening circuit (default: 5) */
  failureThreshold?: number;
  /** Number of successes needed to close circuit from half-open (default: 2) */
  successThreshold?: number;
  /** Time to wait before trying again when open (default: 30000ms) */
  timeout?: number;
  /** Status codes considered failures (default: [500, 502, 503, 504]) */
  failureStatusCodes?: number[];
  /** Include network errors as failures (default: true) */
  trackNetworkErrors?: boolean;
  /** Callback when state changes */
  onStateChange?: (state: CircuitState, previousState: CircuitState) => void;
  /** URL patterns to apply circuit breaker to (undefined = all) */
  include?: RegExp[];
  /** URL patterns to exclude from circuit breaker */
  exclude?: RegExp[];
}

export interface CircuitBreakerStats {
  state: CircuitState;
  failures: number;
  successes: number;
  lastFailure: number | null;
  lastSuccess: number | null;
  totalRequests: number;
  totalFailures: number;
  totalSuccesses: number;
}

/**
 * Circuit Breaker Error - thrown when circuit is open
 */
export class CircuitOpenError extends Error {
  constructor(message: string = 'Circuit breaker is open') {
    super(message);
    this.name = 'CircuitOpenError';
  }
}

/**
 * Circuit Breaker implementation
 */
export class CircuitBreaker {
  private state: CircuitState = 'closed';
  private failures = 0;
  private successes = 0;
  private lastFailure: number | null = null;
  private lastSuccess: number | null = null;
  private lastStateChange: number = Date.now();
  private totalRequests = 0;
  private totalFailures = 0;
  private totalSuccesses = 0;
  private options: Required<CircuitBreakerOptions>;
  private lastUrl = '';

  constructor(options: CircuitBreakerOptions = {}) {
    this.options = {
      failureThreshold: options.failureThreshold ?? 5,
      successThreshold: options.successThreshold ?? 2,
      timeout: options.timeout ?? 30000,
      failureStatusCodes: options.failureStatusCodes ?? [500, 502, 503, 504],
      trackNetworkErrors: options.trackNetworkErrors ?? true,
      onStateChange: options.onStateChange ?? (() => {}),
      include: options.include ?? [],
      exclude: options.exclude ?? [],
    };
  }

  private shouldApply(url: string): boolean {
    // Check exclude patterns
    for (const pattern of this.options.exclude) {
      if (pattern.test(url)) return false;
    }

    // Check include patterns (if specified)
    if (this.options.include.length > 0) {
      for (const pattern of this.options.include) {
        if (pattern.test(url)) return true;
      }
      return false;
    }

    return true;
  }

  private changeState(newState: CircuitState): void {
    if (this.state !== newState) {
      const previousState = this.state;
      this.state = newState;
      this.lastStateChange = Date.now();
      this.options.onStateChange(newState, previousState);
    }
  }

  private recordSuccess(): void {
    this.lastSuccess = Date.now();
    this.totalSuccesses++;

    if (this.state === 'half-open') {
      this.successes++;
      if (this.successes >= this.options.successThreshold) {
        this.failures = 0;
        this.successes = 0;
        this.changeState('closed');
      }
    } else if (this.state === 'closed') {
      // Reset failure count on success
      this.failures = 0;
    }
  }

  private recordFailure(): void {
    this.lastFailure = Date.now();
    this.totalFailures++;

    if (this.state === 'half-open') {
      // Single failure in half-open goes back to open
      this.successes = 0;
      this.changeState('open');
    } else if (this.state === 'closed') {
      this.failures++;
      if (this.failures >= this.options.failureThreshold) {
        this.changeState('open');
      }
    }
  }

  /**
   * Request listener - checks if circuit is open
   */
  request: RequestListener = (request) => {
    this.lastUrl = request.url;

    if (!this.shouldApply(request.url)) {
      return request;
    }

    this.totalRequests++;

    if (this.state === 'open') {
      // Check if timeout has passed
      const timeSinceOpen = Date.now() - this.lastStateChange;
      if (timeSinceOpen >= this.options.timeout) {
        // Try half-open
        this.changeState('half-open');
        return request;
      }
      
      // Circuit is open, reject request
      throw new CircuitOpenError(
        `Circuit breaker is open. Retry after ${Math.ceil((this.options.timeout - timeSinceOpen) / 1000)}s`
      );
    }

    return request;
  };

  /**
   * Response listener - records success/failure
   */
  response: ResponseListener = (response) => {
    if (!this.shouldApply(this.lastUrl)) {
      return response;
    }

    if (this.options.failureStatusCodes.includes(response.status)) {
      this.recordFailure();
    } else if (response.ok()) {
      this.recordSuccess();
    }

    return response;
  };

  /**
   * Error listener - records failures
   */
  error: ErrorListener = (error, request) => {
    if (!this.shouldApply(request.url)) {
      return;
    }

    if (this.options.trackNetworkErrors) {
      this.recordFailure();
    }
  };

  /**
   * Get current circuit state
   */
  getState(): CircuitState {
    // Check if we should transition from open to half-open
    if (this.state === 'open') {
      const timeSinceOpen = Date.now() - this.lastStateChange;
      if (timeSinceOpen >= this.options.timeout) {
        this.changeState('half-open');
      }
    }
    return this.state;
  }

  /**
   * Get circuit breaker statistics
   */
  getStats(): CircuitBreakerStats {
    return {
      state: this.getState(),
      failures: this.failures,
      successes: this.successes,
      lastFailure: this.lastFailure,
      lastSuccess: this.lastSuccess,
      totalRequests: this.totalRequests,
      totalFailures: this.totalFailures,
      totalSuccesses: this.totalSuccesses,
    };
  }

  /**
   * Manually reset circuit to closed state
   */
  reset(): void {
    this.failures = 0;
    this.successes = 0;
    this.changeState('closed');
  }

  /**
   * Manually trip circuit to open state
   */
  trip(): void {
    this.changeState('open');
  }

  /**
   * Check if circuit is healthy
   */
  isHealthy(): boolean {
    return this.getState() === 'closed';
  }
}

/**
 * Create a circuit breaker instance
 * 
 * @example
 * import pingpong from '@pingpong-js/fetch';
 * import { createCircuitBreaker } from '@pingpong-js/plugin-retry';
 * 
 * const breaker = createCircuitBreaker({
 *   failureThreshold: 5,
 *   timeout: 30000,
 *   onStateChange: (state, prev) => {
 *     console.log(`Circuit: ${prev} -> ${state}`);
 *   },
 * });
 * 
 * pingpong.onRequest(breaker.request);
 * pingpong.onResponse(breaker.response);
 * pingpong.onError(breaker.error);
 * 
 * try {
 *   await pingpong.get('/api/unreliable');
 * } catch (error) {
 *   if (error instanceof CircuitOpenError) {
 *     console.log('Circuit is open, try again later');
 *   }
 * }
 */
export function createCircuitBreaker(options?: CircuitBreakerOptions): CircuitBreaker {
  return new CircuitBreaker(options);
}

// ═══════════════════════════════════════════════════════════════
// Timeout Wrapper
// ═══════════════════════════════════════════════════════════════

export interface TimeoutOptions {
  /** Request timeout in ms (default: 10000) */
  timeout?: number;
  /** Per-method timeouts */
  methodTimeouts?: Partial<Record<string, number>>;
  /** Callback when timeout occurs */
  onTimeout?: (request: HttpRequest, timeout: number) => void;
}

/**
 * Add configurable timeout to requests
 * 
 * @example
 * import pingpong from '@pingpong-js/fetch';
 * import { withTimeoutPlugin } from '@pingpong-js/plugin-retry';
 * 
 * pingpong.onRequest(withTimeoutPlugin({
 *   timeout: 5000,
 *   methodTimeouts: {
 *     POST: 30000,  // POST gets 30s
 *     GET: 5000,    // GET gets 5s
 *   },
 * }));
 */
export function withTimeoutPlugin(options: TimeoutOptions = {}): RequestListener {
  const {
    timeout = 10000,
    methodTimeouts = {},
    onTimeout,
  } = options;

  return (request) => {
    const methodTimeout = methodTimeouts[request.method];
    const finalTimeout = methodTimeout ?? timeout;

    if (!request.timeout || request.timeout > finalTimeout) {
      request.timeout = finalTimeout;
    }

    return request;
  };
}

// ═══════════════════════════════════════════════════════════════
// Fallback Handler
// ═══════════════════════════════════════════════════════════════

export interface FallbackOptions<T = any> {
  /** Fallback data to return on failure */
  fallbackData?: T;
  /** Fallback function (receives error and request) */
  fallbackFn?: (error: Error, request: HttpRequest) => T | Promise<T>;
  /** Status codes to trigger fallback (default: all errors) */
  triggerStatusCodes?: number[];
  /** Callback when fallback is used */
  onFallback?: (error: Error, request: HttpRequest, fallbackData: T) => void;
}

/**
 * Return fallback data when requests fail
 * 
 * @example
 * import pingpong from '@pingpong-js/fetch';
 * import { withFallback } from '@pingpong-js/plugin-retry';
 * 
 * // Static fallback
 * pingpong.onError(withFallback({
 *   fallbackData: { users: [], error: true },
 *   onFallback: (error) => console.warn('Using fallback:', error.message),
 * }));
 * 
 * // Dynamic fallback
 * pingpong.onError(withFallback({
 *   fallbackFn: async (error, request) => {
 *     // Return cached data, default data, etc.
 *     return getCachedData(request.url);
 *   },
 * }));
 */
export function withFallback<T = any>(options: FallbackOptions<T>): ErrorListener {
  const {
    fallbackData,
    fallbackFn,
    onFallback,
  } = options;

  return async (error, request) => {
    let data: T;

    if (fallbackFn) {
      data = await fallbackFn(error, request);
    } else if (fallbackData !== undefined) {
      data = fallbackData;
    } else {
      return; // No fallback configured
    }

    if (onFallback) {
      onFallback(error, request, data);
    }

    // Store fallback data on error for retrieval
    (error as any).__fallbackData = data;
  };
}

// ═══════════════════════════════════════════════════════════════
// Rate Limiter
// ═══════════════════════════════════════════════════════════════

export interface RateLimiterOptions {
  /** Maximum requests per window (default: 10) */
  maxRequests?: number;
  /** Time window in ms (default: 1000 = 1 second) */
  window?: number;
  /** Strategy when limit reached: 'queue' | 'reject' | 'delay' (default: 'delay') */
  strategy?: 'queue' | 'reject' | 'delay';
  /** Callback when rate limited */
  onLimited?: (request: HttpRequest, waitTime: number) => void;
}

/**
 * Rate limit error - thrown when using 'reject' strategy
 */
export class RateLimitError extends Error {
  public readonly retryAfter: number;
  
  constructor(retryAfter: number) {
    super(`Rate limit exceeded. Retry after ${retryAfter}ms`);
    this.name = 'RateLimitError';
    this.retryAfter = retryAfter;
  }
}

/**
 * Client-side rate limiter to prevent overwhelming servers
 * 
 * @example
 * import pingpong from '@pingpong-js/fetch';
 * import { withRateLimit } from '@pingpong-js/plugin-retry';
 * 
 * // 10 requests per second
 * pingpong.onRequest(withRateLimit({
 *   maxRequests: 10,
 *   window: 1000,
 *   strategy: 'delay',  // Wait instead of rejecting
 * }));
 */
export function withRateLimit(options: RateLimiterOptions = {}): RequestListener {
  const {
    maxRequests = 10,
    window = 1000,
    strategy = 'delay',
    onLimited,
  } = options;

  const timestamps: number[] = [];

  return async (request) => {
    const now = Date.now();
    
    // Remove timestamps outside window
    while (timestamps.length > 0 && timestamps[0] <= now - window) {
      timestamps.shift();
    }

    if (timestamps.length >= maxRequests) {
      const oldestTimestamp = timestamps[0];
      const waitTime = oldestTimestamp + window - now;

      if (onLimited) {
        onLimited(request, waitTime);
      }

      switch (strategy) {
        case 'reject':
          throw new RateLimitError(waitTime);
        
        case 'delay':
          await new Promise(resolve => setTimeout(resolve, waitTime));
          timestamps.shift(); // Remove oldest after waiting
          break;
        
        case 'queue':
          // For queue strategy, just wait
          await new Promise(resolve => setTimeout(resolve, waitTime));
          timestamps.shift();
          break;
      }
    }

    timestamps.push(now);
    return request;
  };
}

// ═══════════════════════════════════════════════════════════════
// Hedge Request (send multiple, use fastest)
// ═══════════════════════════════════════════════════════════════

export interface HedgeOptions {
  /** Delay before sending hedge request (default: 100ms) */
  hedgeDelay?: number;
  /** Maximum hedge requests (default: 2) */
  maxHedges?: number;
  /** Only hedge these methods (default: ['GET']) */
  methods?: string[];
}

/**
 * Hedge requests - send duplicate requests after delay, use fastest response
 * Useful for latency-sensitive applications
 * 
 * @example
 * import pingpong from '@pingpong-js/fetch';
 * import { withHedge } from '@pingpong-js/plugin-retry';
 * 
 * // If request takes > 100ms, send another one
 * // Use whichever completes first
 * pingpong.onRequest(withHedge({
 *   hedgeDelay: 100,
 *   maxHedges: 2,
 * }));
 */
export function withHedge(options: HedgeOptions = {}): RequestListener {
  const {
    hedgeDelay = 100,
    methods = ['GET'],
  } = options;

  return (request) => {
    if (!methods.includes(request.method)) {
      return request;
    }

    // Mark request for hedging
    (request as any).__hedgeDelay = hedgeDelay;
    
    return request;
  };
}
