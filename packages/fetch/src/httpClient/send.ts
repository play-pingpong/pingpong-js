import type { Fetch, HttpBody, HttpHeaders, HttpRequest, HttpResponse, StreamResponse } from '../http-types.js';
import { createResponse } from './response.js';
import { getStatusText } from './statusCodes.js';

/** There was no answer. `kind` becomes the `statusText`. */
class NoAnswer extends Error {
  constructor(public kind: 'Timeout' | 'Cancelled' | 'Redirect', message: string) {
    super(message);
  }
}

function toHeaders(headers: HttpHeaders = {}, body?: HttpBody): Headers {
  const result = new Headers();
  for (const [name, value] of Object.entries(headers)) {
    if (value === undefined || value === null) continue;
    // The last one wins, however it is written
    result.delete(name);
    for (const item of [value].flat()) result.append(name, String(item));
  }
  // It has to name the boundary between the fields, which only the platform knows
  if (body instanceof FormData && !/boundary=/i.test(result.get('content-type') ?? '')) result.delete('content-type');
  return result;
}

function fromHeaders(headers: Headers): HttpHeaders {
  const result: HttpHeaders = Object.fromEntries([...headers]);
  const cookies = headers.getSetCookie?.() ?? [];
  if (cookies.length) result['set-cookie'] = cookies;
  return result;
}

/** Follows at most so many redirects, by the rules of browsers. Those don't show a redirect, so there it isn't possible. */
async function followSome(url: string, init: RequestInit & { headers: Headers }, most: number, send: Fetch): Promise<Response> {
  for (let left = most; ; left--) {
    const response = await send(url, { ...init, redirect: 'manual' });
    const location = [301, 302, 303, 307, 308].includes(response.status) && response.headers.get('location');
    if (!location) return response;
    await response.body?.cancel();
    if (left <= 0) throw new Error(`More than ${most} redirects`);
    const next = new URL(location, url);
    if ((response.status === 303 && init.method !== 'HEAD') || (response.status < 303 && init.method === 'POST')) {
      init = { ...init, method: 'GET', body: undefined };
      for (const name of ['content-type', 'content-length', 'content-encoding', 'content-language']) init.headers.delete(name);
    }
    // They are for the server that was asked, and nobody else
    if (next.origin !== new URL(url).origin) for (const name of ['authorization', 'cookie', 'proxy-authorization']) init.headers.delete(name);
    url = next.href;
  }
}

/** Runs `work` until the signal or the timeout ends it. `AbortSignal.any` does the same, but isn't in Node 18. */
async function withLimits<T>({ signal, timeout }: HttpRequest, work: (signal: AbortSignal) => Promise<T>, staysOpen = false): Promise<T> {
  const cancelled = () => new NoAnswer('Cancelled', 'Request cancelled');
  if (signal?.aborted) throw cancelled();
  const controller = new AbortController();
  const cancel = () => controller.abort(signal!.reason);
  let isLate = false;
  const timer = timeout ? setTimeout(() => { isLate = true; controller.abort(); }, timeout) : undefined;
  signal?.addEventListener('abort', cancel, { once: true });
  let isDone = false;
  try {
    const result = await work(controller.signal);
    isDone = true;
    return result;
  } catch (error) {
    if (isLate) throw new NoAnswer('Timeout', `No answer within ${timeout} ms`);
    if (signal?.aborted) throw cancelled();
    throw error;
  } finally {
    clearTimeout(timer);
    // A stream can still be cancelled while someone reads it
    if (!(staysOpen && isDone)) signal?.removeEventListener('abort', cancel);
  }
}

async function ask(request: HttpRequest, signal: AbortSignal, send: Fetch): Promise<Response> {
  const { method, url, body, credentials, followRedirects = true, maxRedirects } = request;
  const init = {
    method,
    headers: toHeaders(request.headers, body),
    signal,
    ...(body !== undefined && { body: body as BodyInit }),
    ...(credentials && { credentials }),
    // Node wants to hear that the answer only comes after the whole stream was sent
    ...(typeof ReadableStream !== 'undefined' && body instanceof ReadableStream && { duplex: 'half' }),
  };
  const canSeeRedirects = !!(globalThis as any).process?.versions?.node;
  const response = followRedirects && maxRedirects !== undefined && canSeeRedirects
    ? await followSome(url, init, maxRedirects, send)
    : await send(url, { ...init, redirect: followRedirects ? 'follow' : 'manual' });
  if (response.type === 'opaqueredirect') throw new NoAnswer('Redirect', 'The server sent a redirect, and browsers don\'t show where to');
  return response;
}

/** `fetch` only says "fetch failed", and keeps the reason apart */
function reasonOf(error: any): Error {
  const reason = error?.cause?.message || error?.cause?.code;
  return reason ? new Error(`${error.message}: ${reason}`, { cause: error.cause }) : error instanceof Error ? error : new Error(String(error));
}

/** Sends a request once. No answer is a response with status 0. */
export async function sendOnce(request: HttpRequest, send: Fetch): Promise<HttpResponse> {
  const start = Date.now();
  try {
    return await withLimits(request, async (signal) => {
      const response = await ask(request, signal, send);
      const bytes = new Uint8Array(await response.arrayBuffer());
      return createResponse({ status: response.status, statusText: getStatusText(response.status), headers: fromHeaders(response.headers), bytes, time: Date.now() - start }, request);
    });
  } catch (error) {
    return createResponse({ status: 0, statusText: error instanceof NoAnswer ? error.kind : 'Error', time: Date.now() - start, error: reasonOf(error) }, request);
  }
}

/** Gives the answer as soon as its headers are there. Throws when there is none. */
export async function openStream(request: HttpRequest, send: Fetch): Promise<StreamResponse> {
  const start = Date.now();
  const response = await withLimits(request, (signal) => ask(request, signal, send), true).catch((error) => { throw reasonOf(error); });
  return {
    status: response.status,
    statusText: getStatusText(response.status),
    headers: fromHeaders(response.headers),
    stream: response.body ?? new ReadableStream({ start: (controller) => controller.close() }),
    time: Date.now() - start,
  };
}

/** Waits, but not longer than until the signal ends it */
export const pause = (ms: number, signal?: AbortSignal) => new Promise<void>((resolve) => {
  if (signal?.aborted) return resolve();
  const end = () => { clearTimeout(timer); signal?.removeEventListener('abort', end); resolve(); };
  const timer = setTimeout(end, ms);
  signal?.addEventListener('abort', end, { once: true });
});
