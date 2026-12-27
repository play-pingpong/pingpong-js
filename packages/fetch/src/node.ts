import { FormData as UndiciFormData, ProxyAgent, fetch } from 'undici';
import type { Fetch } from './http-types.js';

// Everything from the main entry, and what only Node can do. Nothing of the main entry may need this file: bundlers
// for browsers would follow it to undici, and fail.
export * from './index.js';
export { default } from './index.js';

/** Sends requests through a proxy: `new HttpClient({ fetch: proxyFetch('http://user:password@proxy:8080') })` */
export function proxyFetch(proxy: string): Fetch {
  // Tunnels also for http, as before: not every proxy accepts anything else
  const dispatcher = new ProxyAgent({ uri: proxy, proxyTunnel: true });
  return (url, init) => {
    let body: unknown = init?.body;
    // undici only knows its own forms, and would send the one of Node as the text "[object FormData]"
    if (body instanceof FormData) {
      const form = new UndiciFormData();
      body.forEach((value, name) => form.append(name, value as any));
      body = form;
    }
    return fetch(url, { ...init, body, dispatcher } as any) as unknown as Promise<Response>;
  };
}
