import { createResponse } from '@pingpong-js/fetch';
import type { HttpRequest, HttpResponse, Middleware } from '@pingpong-js/fetch';

/** Waits, but not longer than until the signal ends it */
const pause = (ms: number, signal?: AbortSignal) => new Promise<void>((resolve) => {
  if (signal?.aborted) return resolve();
  const end = () => { clearTimeout(timer); signal?.removeEventListener('abort', end); resolve(); };
  const timer = setTimeout(end, ms);
  signal?.addEventListener('abort', end, { once: true });
});

/** The server is down, doesn't answer in time, or can't be reached. Someone who cancels a request isn't a failure. */
const hasNoAnswer = ({ status, statusText }: HttpResponse) => status === 0 && statusText !== 'Cancelled' && statusText !== 'Redirect';

// `test` would go on from the last match when the pattern has the flag g
const matches = (patterns: RegExp[], url: string) => patterns.some((pattern) => url.search(pattern) >= 0);

export type BackoffStrategy = 'exponential' | 'linear' | 'constant' | 'fibonacci' | 'decorrelated';

export interface AdvancedRetryOptions {
  /** Default: 3 */
  maxRetries?: number;
  /** Milliseconds before the first retry. Default: 1000 */
  baseDelay?: number;
  /** Milliseconds between two tries at most. Default: 30000. A server that wants a longer pause gets no retry. */
  maxDelay?: number;
  /** How the pause grows. Default: 'exponential' */
  backoff?: BackoffStrategy;
  /** Makes pauses random, so that many clients don't come back at the same moment: 'full' from 0, 'equal' from half. Default: 'full' */
  jitter?: 'full' | 'equal' | 'none';
  /** Default: 408, 429, 500, 502, 503 and 504. No answer at all counts too. */
  retryStatusCodes?: number[];
  /** Decides instead of `retryStatusCodes` */
  retryCondition?: (response: HttpResponse) => boolean;
  /** Default: GET, HEAD, OPTIONS, PUT and DELETE, because sending the others twice can do something twice */
  retryMethods?: string[];
  /** Called before each pause. The first retry is 1. */
  onRetry?: (attempt: number, delay: number, response: HttpResponse) => void;
  /** Wait as long as the Retry-After header says. Default: true */
  respectRetryAfter?: boolean;
}

function growingDelay(retry: number, base: number, strategy: BackoffStrategy, previous: number): number {
  switch (strategy) {
    case 'linear': return base * retry;
    case 'constant': return base;
    case 'fibonacci': {
      let [a, b] = [1, 1];
      for (let i = 1; i < retry; i++) [a, b] = [b, a + b];
      return base * a;
    }
    case 'decorrelated': return base + Math.random() * (previous * 3 - base);
    default: return base * 2 ** (retry - 1);
  }
}

/** Milliseconds, from a number of seconds or a date */
function readRetryAfter(response: HttpResponse): number | undefined {
  const text = String(response.header('retry-after') ?? '').trim();
  if (/^\d+$/.test(text)) return Number(text) * 1000;
  // `Date.parse` takes a text such as "-1" for a date too
  const date = /[a-z]/i.test(text) ? Date.parse(text) : NaN;
  return Number.isNaN(date) ? undefined : Math.max(0, date - Date.now());
}

/**
 * Sends a request again when it failed. Use it instead of the option `retries` of the client.
 *
 * @example
 * pingpong.use(withAdvancedRetry({ maxRetries: 5, backoff: 'fibonacci' }));
 */
export function withAdvancedRetry({
  maxRetries = 3, baseDelay = 1000, maxDelay = 30_000, backoff = 'exponential', jitter = 'full', retryStatusCodes = [408, 429, 500, 502, 503, 504],
  retryCondition = (response) => hasNoAnswer(response) || retryStatusCodes.includes(response.status),
  retryMethods = ['GET', 'HEAD', 'OPTIONS', 'PUT', 'DELETE'], onRetry, respectRetryAfter = true,
}: AdvancedRetryOptions = {}): Middleware {
  return async (request, next) => {
    let previous = baseDelay;
    for (let retry = 1; ; retry++) {
      // Otherwise the client would retry each of the tries
      const response = await next({ ...request, retries: 0 });
      // A stream can only be read once
      const isUsedUp = typeof ReadableStream !== 'undefined' && request.body instanceof ReadableStream;
      if (retry > maxRetries || isUsedUp || request.signal?.aborted || !retryMethods.includes(request.method) || !retryCondition(response)) return response;
      previous = Math.min(growingDelay(retry, baseDelay, backoff, previous), maxDelay);
      let delay = jitter === 'full' ? Math.random() * previous : jitter === 'equal' ? previous / 2 + (Math.random() * previous) / 2 : previous;
      const asked = respectRetryAfter ? readRetryAfter(response) : undefined;
      if (asked !== undefined && asked > maxDelay) return response;
      delay = asked ?? delay;
      onRetry?.(retry, delay, response);
      await pause(delay, request.signal);
    }
  };
}

export type CircuitState = 'closed' | 'open' | 'half-open';

export interface CircuitBreakerOptions {
  /** Failures in a row that open it. Default: 5 */
  failureThreshold?: number;
  /** Successes that close it again. Default: 2 */
  successThreshold?: number;
  /** Milliseconds until it tries again. Default: 30000 */
  timeout?: number;
  /** Default: 500, 502, 503 and 504 */
  failureStatusCodes?: number[];
  /** Whether no answer at all is a failure. Default: true */
  trackNetworkErrors?: boolean;
  onStateChange?: (state: CircuitState, previousState: CircuitState) => void;
  /** Only these addresses */
  include?: RegExp[];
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

/** The circuit is open, so the request wasn't sent */
export class CircuitOpenError extends Error {
  name = 'CircuitOpenError';
  constructor(message = 'Circuit breaker is open') {
    super(message);
  }
}

/** Stops sending to a server that keeps failing, and tries again later with one request at a time */
export class CircuitBreaker {
  private state: CircuitState = 'closed';
  private changedAt = 0;
  private isTrying = false;
  private stats = { failures: 0, successes: 0, lastFailure: null as number | null, lastSuccess: null as number | null, totalRequests: 0, totalFailures: 0, totalSuccesses: 0 };

  constructor(private options: CircuitBreakerOptions = {}) {}

  /** For `client.use(breaker.middleware)` */
  middleware: Middleware = async (request, next) => {
    const { include = [], exclude = [], failureStatusCodes = [500, 502, 503, 504], trackNetworkErrors = true, timeout = 30_000 } = this.options;
    if (matches(exclude, request.url) || (include.length && !matches(include, request.url))) return next(request);
    this.stats.totalRequests++;
    const state = this.getState();
    if (state === 'open') throw new CircuitOpenError(`Circuit breaker is open. Retry after ${Math.ceil((this.changedAt + timeout - Date.now()) / 1000)}s`);
    if (state === 'half-open') {
      if (this.isTrying) throw new CircuitOpenError('Circuit breaker is open, and another request tries whether the server is back');
      this.isTrying = true;
    }
    try {
      const response = await next(request);
      if (hasNoAnswer(response) ? trackNetworkErrors : failureStatusCodes.includes(response.status)) this.fail(state);
      // Any other answer, such as 404, shows that the server works
      else if (response.status !== 0) this.succeed(state);
      return response;
    } finally {
      if (state === 'half-open') this.isTrying = false;
    }
  };

  /** A request that left before the state changed says nothing about the new one */
  private succeed(sentIn: CircuitState): void {
    this.stats.lastSuccess = Date.now();
    this.stats.totalSuccesses++;
    if (this.state !== sentIn) return;
    this.stats.failures = 0;
    if (this.state === 'half-open' && ++this.stats.successes >= (this.options.successThreshold ?? 2)) this.change('closed');
  }

  private fail(sentIn: CircuitState): void {
    this.stats.lastFailure = Date.now();
    this.stats.totalFailures++;
    if (this.state !== sentIn) return;
    this.stats.failures++;
    if (this.state === 'half-open' || this.stats.failures >= (this.options.failureThreshold ?? 5)) this.change('open');
  }

  private change(state: CircuitState): void {
    const previous = this.state;
    this.changedAt = Date.now();
    this.stats.successes = 0;
    if (state === 'closed') this.stats.failures = 0;
    this.state = state;
    if (state !== previous) this.options.onStateChange?.(state, previous);
  }

  getState(): CircuitState {
    if (this.state === 'open' && Date.now() - this.changedAt >= (this.options.timeout ?? 30_000)) this.change('half-open');
    return this.state;
  }

  getStats(): CircuitBreakerStats {
    return { state: this.getState(), ...this.stats };
  }

  /** Closes it by hand */
  reset(): void {
    this.change('closed');
  }

  /** Opens it by hand */
  trip(): void {
    this.change('open');
  }

  isHealthy(): boolean {
    return this.getState() === 'closed';
  }
}

/**
 * @example
 * const breaker = createCircuitBreaker({ failureThreshold: 5 });
 * pingpong.use(breaker.middleware);
 */
export const createCircuitBreaker = (options?: CircuitBreakerOptions): CircuitBreaker => new CircuitBreaker(options);

export interface TimeoutOptions {
  /** Milliseconds. Default: 10000. A shorter one of the request stays. */
  timeout?: number;
  /** For example `{ POST: 30_000 }` */
  methodTimeouts?: Partial<Record<string, number>>;
  onTimeout?: (request: HttpRequest, timeout: number) => void;
}

/**
 * Sets the timeout by method, and tells when one was over
 *
 * @example
 * pingpong.use(withTimeoutPlugin({ timeout: 5000, methodTimeouts: { POST: 30_000 } }));
 */
export function withTimeoutPlugin({ timeout = 10_000, methodTimeouts = {}, onTimeout }: TimeoutOptions = {}): Middleware {
  return async (request, next) => {
    const most = Math.min(request.timeout || Infinity, methodTimeouts[request.method] ?? timeout);
    const response = await next({ ...request, timeout: most });
    if (response.statusText === 'Timeout') onTimeout?.(request, most);
    return response;
  };
}

export interface FallbackOptions<T = any> {
  /** The data to give when a request fails */
  fallbackData?: T;
  /** Makes the data. Used before `fallbackData`. */
  fallbackFn?: (error: Error, request: HttpRequest) => T | Promise<T>;
  /** Default: no answer, and every status from 400 on */
  triggerStatusCodes?: number[];
  onFallback?: (error: Error, request: HttpRequest, fallbackData: T) => void;
}

/**
 * Fills `data` when a request fails. The response keeps its status, so `ok()` is still false.
 *
 * @example
 * pingpong.use(withFallback({ fallbackData: { users: [] } }));
 */
export function withFallback<T = any>({ fallbackData, fallbackFn, triggerStatusCodes, onFallback }: FallbackOptions<T>): Middleware {
  return async (request, next) => {
    // Middleware behind this one can throw, such as an open circuit breaker
    const response = await next(request).catch((error: Error) => createResponse({ status: 0, statusText: 'Error', error }, request));
    const hasFailed = hasNoAnswer(response) || (triggerStatusCodes ? triggerStatusCodes.includes(response.status) : response.status >= 400);
    if (!hasFailed || (!fallbackFn && fallbackData === undefined)) return response;
    const error = response.error ?? new Error(`Request failed with status ${response.status}`);
    const data = fallbackFn ? await fallbackFn(error, request) : fallbackData!;
    onFallback?.(error, request, data);
    return { ...response, data };
  };
}

export interface RateLimiterOptions {
  /** Default: 10 */
  maxRequests?: number;
  /** Milliseconds. Default: 1000 */
  window?: number;
  /** 'delay' and 'queue' wait for the next free place, 'reject' throws a RateLimitError. Default: 'delay' */
  strategy?: 'queue' | 'reject' | 'delay';
  onLimited?: (request: HttpRequest, waitTime: number) => void;
}

export class RateLimitError extends Error {
  name = 'RateLimitError';
  constructor(public readonly retryAfter: number) {
    super(`Rate limit exceeded. Retry after ${retryAfter}ms`);
  }
}

/**
 * Sends at most so many requests within a time
 *
 * @example
 * pingpong.use(withRateLimit({ maxRequests: 10, window: 1000 }));
 */
export function withRateLimit({ maxRequests = 10, window = 1000, strategy = 'delay', onLimited }: RateLimiterOptions = {}): Middleware {
  /** When the last requests left, or will leave. A new one can go one window after the oldest of them. */
  const places: number[] = [];
  return async (request, next) => {
    const now = Date.now();
    const at = places.length < maxRequests ? now : Math.max(now, places[0] + window);
    if (at > now) {
      onLimited?.(request, at - now);
      if (strategy === 'reject') throw new RateLimitError(at - now);
    }
    places.push(at);
    if (places.length > maxRequests) places.shift();
    if (at > now) await pause(at - now, request.signal);
    return next(request);
  };
}

export interface HedgeOptions {
  /** Milliseconds without an answer before the next request. Default: 100 */
  hedgeDelay?: number;
  /** How many more requests at most. Default: 2 */
  maxHedges?: number;
  /** Default: ['GET'] */
  methods?: string[];
}

/**
 * Sends a slow request again, takes the first good answer and cancels the others
 *
 * @example
 * pingpong.use(withHedge({ hedgeDelay: 100 }));
 */
export function withHedge({ hedgeDelay = 100, maxHedges = 2, methods = ['GET'] }: HedgeOptions = {}): Middleware {
  return (request, next) => {
    if (!methods.includes(request.method)) return next(request);
    const controllers: AbortController[] = [];
    const cancelAll = () => controllers.forEach((controller) => controller.abort());
    request.signal?.addEventListener('abort', cancelAll, { once: true });
    let timer: ReturnType<typeof setTimeout>;
    return new Promise<HttpResponse>((resolve, reject) => {
      let open = 0;
      let bad: HttpResponse | undefined;
      const answer = (response: HttpResponse) => resolve({ ...response, request: { ...response.request, signal: request.signal } });
      const send = () => {
        const controller = new AbortController();
        if (request.signal?.aborted) controller.abort();
        controllers.push(controller);
        open++;
        if (controllers.length <= maxHedges) timer = setTimeout(send, hedgeDelay);
        next({ ...request, signal: controller.signal }).then((response) => {
          open--;
          // A bad answer only counts when no other request can still bring a good one
          const isBad = hasNoAnswer(response) || response.status >= 500;
          if (isBad && (open > 0 || controllers.length <= maxHedges) && !request.signal?.aborted) return void (bad = response);
          answer(response);
        }, (error) => {
          // Such as a rate limit or an open circuit for one more request. The ones on their way can still answer.
          if (--open > 0) return;
          if (bad) answer(bad);
          else reject(error);
        });
      };
      send();
    }).finally(() => {
      clearTimeout(timer);
      request.signal?.removeEventListener('abort', cancelAll);
      cancelAll();
    });
  };
}
