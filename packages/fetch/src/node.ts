import { ProxyAgent, fetch } from 'undici';
import type { Fetch } from './http-types.js';

// Everything from the main entry, and what only Node can do. Nothing of the main entry may need this file: bundlers
// for browsers would follow it to undici, and fail.
export * from './index.js';
export { default } from './index.js';

/** Sends requests through a proxy: `new HttpClient({ fetch: proxyFetch('http://user:password@proxy:8080') })` */
export function proxyFetch(proxy: string): Fetch {
  const dispatcher = new ProxyAgent(proxy);
  return (url, init) => fetch(url, { ...init, dispatcher } as any) as unknown as Promise<Response>;
}
