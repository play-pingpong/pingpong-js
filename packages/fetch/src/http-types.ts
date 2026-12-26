export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';

export interface HttpHeaders {
  [key: string]: string | string[];
}

export type HttpBody = string | Uint8Array | ArrayBuffer | Blob | FormData | URLSearchParams | ReadableStream<Uint8Array>;

/** The built-in `fetch`, or something that works like it */
export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

/** What a client, a request and its options can set. The options win over the request, and the request over the client. */
export interface RequestSettings {
  headers?: HttpHeaders;
  /** Milliseconds for the whole answer. Each retry has its own. Without it there is no limit. */
  timeout?: number;
  /** Default: true. In a browser the answer of a redirect that isn't followed can't be read. */
  followRedirects?: boolean;
  /** Without it the platform decides, which is 20. Browsers don't let anyone change it. */
  maxRedirects?: number;
  /** Default: 0 */
  retries?: number;
  /** Milliseconds before the first retry, twice as long before each next one. Default: 1000 */
  retryDelay?: number;
  /** Default: no answer, 429 and from 500 on */
  retryCondition?: (response: HttpResponse) => boolean;
  /** A status it says no to is sent again. `retryCondition` wins over it. */
  validateStatus?: (status: number) => boolean;
  /** Whether browsers send cookies */
  credentials?: 'omit' | 'same-origin' | 'include';
  /** Fill `data` from a JSON answer. Default: true */
  json?: boolean;
}

export interface HttpClientOptions extends RequestSettings {
  baseURL?: string;
  /** Query parameters for every request */
  params?: Record<string, any>;
  /** Sends the requests instead of the built-in `fetch`, for example through a proxy: see `proxyFetch` in `@pingpong-js/fetch/node` */
  fetch?: Fetch;
}

export interface RequestOptions extends RequestSettings {
  /** Query parameters, together with those of the client */
  params?: Record<string, any>;
  signal?: AbortSignal;
}

export interface HttpRequest extends RequestSettings {
  method: HttpMethod;
  url: string;
  body?: HttpBody;
  signal?: AbortSignal;
}

export type RetryOptions = Pick<RequestSettings, 'retries' | 'retryDelay' | 'retryCondition'>;

export interface HttpResponseBase {
  /** 0 when there was no answer. Then `error` says why. */
  status: number;
  /** Without an answer: `Error`, `Timeout`, `Cancelled`, or `Redirect` for one that wasn't followed in a browser */
  statusText: string;
  /** `set-cookie` is always a list */
  headers: HttpHeaders;
  body: string;
  /** Milliseconds */
  time: number;
  /** Bytes of the body */
  size: number;
  error?: Error;
}

/** @template T - The type of the parsed JSON data */
export interface HttpResponse<T = any> extends HttpResponseBase {
  /** The parsed JSON, or null when the body isn't JSON */
  data: T;
  /** What was asked, after the listeners changed it */
  request: HttpRequest;
  /** The response without helpers */
  raw(): HttpResponseBase;
  /** The parsed JSON. Throws when the body isn't JSON. */
  json<R = T>(): R;
  text(): string;
  /** The body as it was received, for images and other files */
  bytes(): Uint8Array;
  /** A header by its name in any case */
  header(name: string): string | string[] | undefined;
  /** Status 2xx */
  ok(): boolean;
  /** Status 3xx */
  redirected(): boolean;
  /** Status 4xx or 5xx, or no answer */
  isError(): boolean;
}

export interface StreamResponse {
  status: number;
  statusText: string;
  headers: HttpHeaders;
  stream: ReadableStream<Uint8Array>;
  /** Milliseconds until the headers were there */
  time: number;
}
