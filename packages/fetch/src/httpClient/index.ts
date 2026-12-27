import type { Fetch, HttpBody, HttpClientOptions, HttpRequest, HttpResponse, RequestOptions, StreamResponse } from '../http-types.js';
import { mergeHeaders } from '../utils/headers.js';
import { buildURL, isAbsoluteURL, isSameOrigin, joinURL, mergeParams } from '../utils/url.js';
import { openStream, pause, sendOnce } from './send.js';

export type RequestListener = (request: HttpRequest) => HttpRequest | void | Promise<HttpRequest | void>;
export type ResponseListener<T = any> = (response: HttpResponse<T>) => HttpResponse<T> | void | Promise<HttpResponse<T> | void>;
export type ErrorListener = (error: Error, request: HttpRequest) => void | Promise<void>;
export type RetryListener = (attempt: number, request: HttpRequest, response: HttpResponse) => void | Promise<void>;
export type AbortListener = (request: HttpRequest) => void | Promise<void>;
export type Next = (request: HttpRequest) => Promise<HttpResponse>;
/** Stands between the client and the server. It can answer itself, send something else, or send more than once. */
export type Middleware = (request: HttpRequest, next: Next) => HttpResponse | Promise<HttpResponse>;

type Listeners = { request: RequestListener[]; response: ResponseListener[]; error: ErrorListener[]; retry: RetryListener[]; abort: AbortListener[] };
type Event = keyof Listeners;

const noListeners = (): Listeners => ({ request: [], response: [], error: [], retry: [], abort: [] });

const shouldRetry = ({ status, statusText }: HttpResponse): boolean =>
  (status === 0 && statusText !== 'Cancelled' && statusText !== 'Redirect') || status >= 500 || status === 429;

/** `setTimeout` runs at once when asked to wait longer than this */
const LONGEST_TIMER = 2 ** 31 - 1;

/** Milliseconds, from a number of seconds or a date */
function readRetryAfter(value: string | string[] | undefined): number | undefined {
  const text = String(value ?? '').trim();
  if (/^\d+$/.test(text)) return Number(text) * 1000;
  // `Date.parse` takes a text such as "-1" for a date too
  const date = /[a-z]/i.test(text) ? Date.parse(text) : NaN;
  return Number.isNaN(date) ? undefined : Math.max(0, date - Date.now());
}

/** Objects become JSON. Everything `fetch` knows by itself, such as forms and files, stays what it is. */
function toBody(data: any): Pick<HttpRequest, 'body' | 'headers'> {
  if (data === undefined) return {};
  const isKnown = [globalThis.FormData, URLSearchParams, globalThis.Blob, ArrayBuffer, globalThis.ReadableStream].some((type) => type && data instanceof type) || ArrayBuffer.isView(data);
  if (isKnown) return { body: data as HttpBody };
  return { body: typeof data === 'string' ? data : JSON.stringify(data), headers: { 'Content-Type': 'application/json' } };
}

function refuseProxy(settings: object = {}): void {
  if ((settings as { proxy?: unknown }).proxy) {
    throw new Error('The option "proxy" is now a function for Node: import { proxyFetch } from \'@pingpong-js/fetch/node\', and use new HttpClient({ fetch: proxyFetch(\'http://proxy:8080\') })');
  }
}

/** Works the same in browsers, workers and Node, because all of them have `fetch`. */
export class HttpClient {
  private listeners = noListeners();
  private middleware: Middleware[] = [];

  constructor(private config: HttpClientOptions = {}) {
    refuseProxy(config);
  }

  /** Called before each request, and can change it. Returns a function that removes the listener. */
  onRequest(listener: RequestListener): () => void { return this.listen('request', listener); }
  /** Called after each response, and can change it */
  onResponse<T = any>(listener: ResponseListener<T>): () => void { return this.listen('response', listener as ResponseListener); }
  /** Called when there was no answer in time, and when a listener or middleware throws */
  onError(listener: ErrorListener): () => void { return this.listen('error', listener); }
  /** Called before each retry */
  onRetry(listener: RetryListener): () => void { return this.listen('retry', listener); }
  /** Called when the signal of a request cancelled it */
  onAbort(listener: AbortListener): () => void { return this.listen('abort', listener); }

  /** Adds middleware, such as a cache. The first one added is the outermost. Returns a function that removes it. */
  use(middleware: Middleware): () => void {
    this.middleware.push(middleware);
    return () => { this.middleware = this.middleware.filter((other) => other !== middleware); };
  }

  /** Removes the listeners of one kind, or all of them */
  off(event?: Event): void {
    if (event) this.listeners[event] = [];
    else this.listeners = noListeners();
  }

  listenerCount(event: Event): number {
    return this.listeners[event]?.length ?? 0;
  }

  /** A request without an answer gives a response with status 0, and doesn't throw */
  async send<T = any>(request: HttpRequest, options: RequestOptions = {}): Promise<HttpResponse<T>> {
    let prepared = this.prepare(request, options);
    try {
      prepared = await this.runRequestListeners(prepared);
      const send = this.middleware.reduceRight<Next>((next, middleware) => async (current) => middleware(current, next), (current) => this.sendWithRetries(current));
      let response: HttpResponse<T> = await send(prepared);
      if (response.status === 0 && response.statusText === 'Cancelled') for (const listener of this.listeners.abort) await listener(prepared);
      else if (response.status === 0 && response.statusText !== 'Redirect') await this.reportError(response.error ?? new Error(response.statusText), prepared);
      for (const listener of this.listeners.response) response = ((await listener(response)) as HttpResponse<T> | undefined) || response;
      return response;
    } catch (error) {
      await this.reportError(error as Error, prepared);
      throw error;
    }
  }

  /** Gives the body while it arrives. Throws without an answer. Retries, middleware and response listeners don't apply. */
  async sendStream(request: HttpRequest, options: RequestOptions = {}): Promise<StreamResponse> {
    let prepared = this.prepare(request, options);
    try {
      prepared = await this.runRequestListeners(prepared);
      return await openStream(prepared, this.fetch);
    } catch (error) {
      if (prepared.signal?.aborted) for (const listener of this.listeners.abort) await listener(prepared);
      else await this.reportError(error as Error, prepared);
      throw error;
    }
  }

  get<T = any>(url: string, options?: RequestOptions): Promise<HttpResponse<T>> { return this.send<T>({ method: 'GET', url }, options); }
  delete<T = any>(url: string, options?: RequestOptions): Promise<HttpResponse<T>> { return this.send<T>({ method: 'DELETE', url }, options); }
  head(url: string, options?: RequestOptions): Promise<HttpResponse> { return this.send({ method: 'HEAD', url }, options); }
  options(url: string, options?: RequestOptions): Promise<HttpResponse> { return this.send({ method: 'OPTIONS', url }, options); }
  /** Sends objects as JSON, and forms, files and bytes as they are */
  post<T = any>(url: string, data?: any, options?: RequestOptions): Promise<HttpResponse<T>> { return this.send<T>({ method: 'POST', url, ...toBody(data) }, options); }
  put<T = any>(url: string, data?: any, options?: RequestOptions): Promise<HttpResponse<T>> { return this.send<T>({ method: 'PUT', url, ...toBody(data) }, options); }
  patch<T = any>(url: string, data?: any, options?: RequestOptions): Promise<HttpResponse<T>> { return this.send<T>({ method: 'PATCH', url, ...toBody(data) }, options); }
  getStream(url: string, options?: RequestOptions): Promise<StreamResponse> { return this.sendStream({ method: 'GET', url }, options); }

  /** A new client with these options on top of the ones here. Listeners and middleware stay with the client they were added to. */
  create(options: HttpClientOptions = {}): HttpClient {
    return new HttpClient({
      ...this.config,
      ...options,
      headers: mergeHeaders(this.config.headers, options.headers),
      params: mergeParams(this.config.params, options.params),
    });
  }

  private listen<E extends Event>(event: E, listener: Listeners[E][number]): () => void {
    const list = this.listeners[event] as Listeners[E][number][];
    list.push(listener);
    return () => {
      const index = list.indexOf(listener);
      if (index >= 0) list.splice(index, 1);
    };
  }

  // Looked up for each request, so that tests and other tools can replace it later
  private fetch: Fetch = (url, init) => (this.config.fetch ?? globalThis.fetch)(url, init);

  private prepare(request: HttpRequest, options: RequestOptions): HttpRequest {
    refuseProxy(request);
    refuseProxy(options);
    const { baseURL, params, headers, credentials, fetch: _, ...defaults } = this.config;
    const { params: ownParams, ...ownOptions } = options;
    const addressWith = (shared?: Record<string, any>) => {
      const url = buildURL(request.url, mergeParams(shared, ownParams));
      return baseURL && !isAbsoluteURL(url) ? joinURL(baseURL, url) : url;
    };
    // Headers, parameters and cookies of the client can hold its keys, which are only for the server of `baseURL`
    const isElsewhere = !!baseURL && !isSameOrigin(addressWith(), baseURL);
    const isSet = ([, value]: [string, unknown]) => value !== undefined;
    return {
      ...defaults,
      ...(!isElsewhere && credentials && { credentials }),
      ...Object.fromEntries(Object.entries(request).filter(isSet)),
      ...Object.fromEntries(Object.entries(ownOptions).filter(isSet)),
      method: request.method,
      url: addressWith(isElsewhere ? undefined : params),
      headers: mergeHeaders(isElsewhere ? undefined : headers, request.headers, options.headers),
      // The condition of a request counts more than the one of the client, whichever of the two ways it is written in
      retryCondition: options.retryCondition ?? request.retryCondition ?? (options.validateStatus || request.validateStatus ? undefined : defaults.retryCondition),
    };
  }

  private async runRequestListeners(request: HttpRequest): Promise<HttpRequest> {
    for (const listener of this.listeners.request) request = (await listener(request)) || request;
    return request;
  }

  private async sendWithRetries(request: HttpRequest): Promise<HttpResponse> {
    const { method, body, retries = 0, retryDelay = 1000, validateStatus, signal } = request;
    // A stream can only be read once. Sending a POST or PATCH twice can do something twice, so only an own condition does that.
    const canRepeat = !(typeof ReadableStream !== 'undefined' && body instanceof ReadableStream) && (!!request.retryCondition || !['POST', 'PATCH'].includes(method.toUpperCase()));
    const longest = Math.min(Math.max(retryDelay, 30_000), LONGEST_TIMER);
    const isWrong = request.retryCondition ?? (validateStatus ? ({ status }: HttpResponse) => !validateStatus(status) : shouldRetry);
    for (let attempt = 1; ; attempt++) {
      const response = await sendOnce(request, this.fetch);
      if (attempt > retries || !canRepeat || signal?.aborted || !isWrong(response)) return response;
      const asked = readRetryAfter(response.header('retry-after'));
      // Coming back earlier than the server asks for only gets the same answer
      if (asked !== undefined && asked > longest) return response;
      for (const listener of this.listeners.retry) await listener(attempt, request, response);
      // After a cancel the next round only gives the response for that, and sends nothing
      await pause(asked ?? Math.min(retryDelay * 2 ** (attempt - 1), longest), signal);
    }
  }

  private async reportError(error: Error, request: HttpRequest): Promise<void> {
    for (const listener of this.listeners.error) await listener(error, request);
  }
}
