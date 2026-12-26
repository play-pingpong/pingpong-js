import type { HttpHeaders, HttpRequest, HttpResponse, HttpResponseBase } from '../http-types.js';
import { getHeader } from '../utils/headers.js';

export interface ResponseParts {
  status: number;
  statusText: string;
  headers?: HttpHeaders;
  bytes?: Uint8Array;
  time?: number;
  error?: Error;
}

/** Makes a response with its helpers, also for middleware that answers without sending anything */
export function createResponse<T = any>({ status, statusText, headers = {}, bytes = new Uint8Array(), time = 0, error }: ResponseParts, request: HttpRequest): HttpResponse<T> {
  const body = error ? JSON.stringify({ error: error.message }, null, 2) : new TextDecoder().decode(bytes);
  const base: HttpResponseBase = { status, statusText, headers, body, time, size: bytes.length, ...(error && { error }) };
  let data: T | null = null;
  if (request.json !== false && status !== 0) {
    try {
      data = JSON.parse(body);
    } catch {
      // Not JSON
    }
  }
  return {
    ...base,
    data: data as T,
    request,
    raw: () => base,
    json<R = T>(): R {
      if (status === 0) throw new Error(`Request failed: ${error?.message ?? statusText}`, { cause: error });
      try {
        return JSON.parse(body);
      } catch (problem) {
        throw new Error(`Failed to parse JSON response: ${(problem as Error).message}`);
      }
    },
    text: () => body,
    bytes: () => bytes,
    header: (name) => getHeader(headers, name),
    ok: () => status >= 200 && status < 300,
    redirected: () => status >= 300 && status < 400,
    isError: () => status === 0 || status >= 400,
  };
}
