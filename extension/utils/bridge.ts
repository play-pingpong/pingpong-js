import { fromBase64, toBase64 } from './bytes';

// The web app's connection to the PingPong extension. The other side is in bridge/, at the top of the repository.

export interface Extension { version: string; /** It may send requests to all servers. Safari gives access to one server at a time. */ isAllowed: boolean }

/** A page of a website, and not of an extension */
export const isWebApp = /^http/.test(globalThis.location?.protocol ?? '');
const browser = globalThis.navigator?.userAgent ?? '';
/** It never lets a web app call http addresses, and asks for each server that an extension wants to reach */
export const isSafari = /^((?!chrom|android).)*safari/i.test(browser);
/** The extension's pages in the stores. Empty until it is out there, and then the hints link to it. */
const STORES = { chrome: '', firefox: '', safari: '' };
export const STORE_URL = STORES[isSafari ? 'safari' : /firefox/i.test(browser) ? 'firefox' : 'chrome'];

let extension: Extension | null = null;
const listeners = new Set<() => void>();
const change = (next: Extension | null) => {
  extension = next;
  listeners.forEach((listener) => listener());
};
export const getExtension = () => extension;
export const onExtensionChange = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

type Answer<T> = T & { error?: string; isGone?: boolean };
function ask<T>(message: object, { patience, signal }: { patience?: number; signal?: AbortSignal | null } = {}): Promise<T> {
  const id = crypto.randomUUID();
  return new Promise((resolve, reject) => {
    const end = () => {
      clearTimeout(timer);
      window.removeEventListener('message', onMessage);
      signal?.removeEventListener('abort', onAbort);
    };
    const onMessage = ({ source, origin, data }: MessageEvent) => {
      if (source !== window || origin !== location.origin || data?.to !== 'pingpong-app' || data.id !== id) return;
      end();
      const answer: Answer<T> = data.answer ?? { error: 'The PingPong extension gave no answer' };
      if (answer.isGone) change(null);
      if (answer.error) reject(new TypeError(answer.error));
      else resolve(answer);
    };
    const onAbort = () => { end(); reject(signal!.reason); };
    const timer = patience ? setTimeout(() => { end(); reject(new Error('The PingPong extension is not here')); }, patience) : undefined;
    window.addEventListener('message', onMessage);
    signal?.addEventListener('abort', onAbort);
    window.postMessage({ to: 'pingpong-extension', id, message }, location.origin);
  });
}

const connect = () => ask<Extension>({ type: 'hello' }, { patience: 3000 }).then(change, () => change(null));
if (isWebApp) {
  void connect();
  // People change what an extension may do in the browser's settings, and come back
  window.addEventListener('focus', () => void connect());
}

const serverOf = (url: string): string => {
  try {
    return new URL(url).origin;
  } catch {
    return '';
  }
};
/** Servers that it could reach before, without access to all of them */
const reached = new Set<string>();
/** Whether the extension may send requests to the server of this address */
export const isAllowedFor = (url = ''): boolean => !!extension && (extension.isAllowed || reached.has(serverOf(url)));

/** Has the browser ask whether the extension may send requests: to all servers, or in Safari to the one of this address. It only does right after a click. */
export async function allowExtension(url?: string): Promise<boolean> {
  const { isAllowed, isAllowedHere } = await ask<{ isAllowed: boolean; isAllowedHere: boolean }>({ type: 'allow', url });
  if (url && isAllowedHere) reached.add(serverOf(url));
  if (extension) change({ ...extension, isAllowed });
  return isAllowedHere;
}

/** Like `fetch`, but through the extension when it may send requests. A page can't read the answers of every server. */
export async function fetchAnywhere(url: string, init: { method?: string; headers?: Record<string, string>; body?: string | FormData; redirect?: RequestRedirect; signal?: AbortSignal } = {}): Promise<Response> {
  // In Safari only the extension knows which servers it may reach
  if (!extension || (!extension.isAllowed && !isSafari)) return fetch(url, init);
  const { signal, body, headers = {}, method, redirect } = init;
  // The browser turns forms into bytes, and says which type that made
  const packed = body === undefined ? undefined : new Response(body);
  const type = packed?.headers.get('content-type');
  const hasType = Object.keys(headers).some((name) => name.toLowerCase() === 'content-type');
  const message = { type: 'send', request: crypto.randomUUID(), url, method, redirect, headers: type && !hasType ? { ...headers, 'content-type': type } : headers, body: packed && toBase64(new Uint8Array(await packed.arrayBuffer())) };

  signal?.throwIfAborted();

  const stop = () => void ask({ type: 'stop', request: message.request }).catch(() => {});
  signal?.addEventListener('abort', stop);
  try {
    const answer = await ask<{ isAllowed: boolean; kind: ResponseType; status: number; headers: [string, string][]; body: string }>(message, { signal });
    if (!answer.isAllowed) {
      // It isn't yet, or it was taken back in the browser's settings. Nothing was sent.
      reached.delete(serverOf(url));
      if (extension?.isAllowed) change({ ...extension, isAllowed: false });
      return fetch(url, init);
    }
    reached.add(serverOf(url));
    const isEmpty = !answer.status || [204, 205, 304].includes(answer.status);
    const response = new Response(isEmpty ? null : fromBase64(answer.body), { status: answer.status || 200, headers: answer.headers });
    return Object.defineProperty(response, 'type', { value: answer.kind });
  } finally {
    signal?.removeEventListener('abort', stop);
  }
}
