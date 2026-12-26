import type { Cookie, CookieJar as CookieJarType } from '../types.js';

const isAddress = (host: string) => /^\d+(\.\d+){3}$/.test(host) || host.includes(':');

/** The host of a cookie, or one of its subdomains. Addresses have none. */
const matchesDomain = (host: string, domain: string) => host === domain || (host.endsWith(`.${domain}`) && !isAddress(host));

const matchesPath = (path: string, cookiePath: string) =>
  path === cookiePath || (path.startsWith(cookiePath) && (cookiePath.endsWith('/') || path[cookiePath.length] === '/'));

/** How cookies write a domain: `.Example.com` is the same as `example.com` */
const cleanDomain = (domain: string) => domain.trim().replace(/^\./, '').toLowerCase();

const isExpired = ({ expires }: Cookie) => !!expires && expires.getTime() <= Date.now();

function readURL(url: string): { host: string; path: string; isSecure: boolean } | undefined {
  try {
    const { hostname, pathname, protocol } = new URL(url);
    return { host: hostname.toLowerCase(), path: pathname, isSecure: protocol === 'https:' };
  } catch {
    return undefined;
  }
}

/** Keeps cookies between requests, and decides like a browser which request gets which */
export class CookieJar {
  private cookies = new Map<string, Cookie[]>();

  /** Adds a cookie. Without `domain` only the host of the url gets it, and with it the subdomains too. */
  setCookie(cookie: Cookie, url: string): void {
    const domain = cleanDomain(cookie.domain || readURL(url)?.host || '');
    if (!domain) return;
    const others = (this.cookies.get(domain) ?? []).filter(({ name, path }) => name !== cookie.name || (path ?? '/') !== (cookie.path ?? '/'));
    // An expired cookie is how servers delete one
    const all = isExpired(cookie) ? others : [...others, { ...cookie, ...(cookie.domain && { domain }) }];
    if (all.length) this.cookies.set(domain, all);
    else this.cookies.delete(domain);
  }

  /** Adds the cookie of a `Set-Cookie` header, which is only one. Ignores it when the server of the url may not set it. */
  setCookieFromHeader(setCookieHeader: string, url: string): void {
    const from = readURL(url);
    const cookie = this.parseCookie(setCookieHeader);
    if (!from || !cookie) return;
    // shortcut: a server under co.uk can set a cookie for all of co.uk, use the public suffix list before keeping cookies of servers that don't trust each other
    if (cookie.domain && (!matchesDomain(from.host, cookie.domain) || !(cookie.domain.includes('.') || cookie.domain === from.host))) return;
    // Without a path it counts for the folder of the request
    cookie.path ??= from.path.slice(0, from.path.lastIndexOf('/')) || '/';
    this.setCookie(cookie, url);
  }

  /** The cookies a request to this url gets */
  getCookies(url: string): Cookie[] {
    const to = readURL(url);
    if (!to) return [];
    return [...this.cookies]
      .filter(([domain]) => matchesDomain(to.host, domain))
      .flatMap(([domain, cookies]) => cookies.filter((cookie) =>
        (cookie.domain || domain === to.host) && !isExpired(cookie) && (!cookie.secure || to.isSecure) && matchesPath(to.path, cookie.path ?? '/')))
      .sort((a, b) => (b.path ?? '/').length - (a.path ?? '/').length);
  }

  /** The value of the `Cookie` header for a request to this url */
  getCookieHeader(url: string): string {
    return this.getCookies(url).map(({ name, value }) => `${name}=${value}`).join('; ');
  }

  clear(): void {
    this.cookies.clear();
  }

  clearDomain(domain: string): void {
    this.cookies.delete(cleanDomain(domain));
  }

  /** All cookies by domain, for saving them */
  toJSON(): CookieJarType {
    return Object.fromEntries(this.cookies);
  }

  /** Replaces all cookies with saved ones */
  fromJSON(data: CookieJarType): void {
    this.cookies.clear();
    for (const [domain, cookies] of Object.entries(data)) {
      for (const { expires, ...cookie } of cookies) this.setCookie({ ...cookie, ...(expires && { expires: new Date(expires) }) }, `https://${cleanDomain(domain)}/`);
    }
  }

  private parseCookie(header: string): Cookie | undefined {
    const [pair, ...attributes] = header.split(';').map((part) => part.trim());
    // A value can have more of them, as in base64
    const split = (text: string) => { const at = text.indexOf('='); return at < 0 ? [text, ''] : [text.slice(0, at).trim(), text.slice(at + 1).trim()]; };
    const [name, value] = split(pair);
    if (!name || !pair.includes('=')) return undefined;
    const cookie: Cookie = { name, value };
    let maxAge: number | undefined;
    for (const [key, text] of attributes.map(split)) {
      switch (key.toLowerCase()) {
        case 'domain': if (cleanDomain(text)) cookie.domain = cleanDomain(text); break;
        case 'path': if (text.startsWith('/')) cookie.path = text; break;
        case 'expires': if (!Number.isNaN(Date.parse(text))) cookie.expires = new Date(text); break;
        case 'max-age': if (/^-?\d+$/.test(text)) maxAge = Number(text); break;
        case 'httponly': cookie.httpOnly = true; break;
        case 'secure': cookie.secure = true; break;
        case 'samesite': cookie.sameSite = text as Cookie['sameSite']; break;
      }
    }
    // It wins over Expires. Dates end in the year 275760.
    if (maxAge !== undefined) cookie.expires = new Date(maxAge > 0 ? Math.min(Date.now() + maxAge * 1000, 8.64e15) : 0);
    return cookie;
  }
}
