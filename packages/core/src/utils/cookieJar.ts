import type { Cookie, CookieJar as CookieJarType } from '../types.js';

/**
 * Cookie jar for managing cookies across requests
 */
export class CookieJar {
  private cookies: Map<string, Map<string, Cookie>>;

  constructor() {
    this.cookies = new Map();
  }

  /**
   * Add a cookie to the jar
   */
  setCookie(cookie: Cookie, url: string): void {
    const domain = cookie.domain || this.extractDomain(url);
    
    if (!this.cookies.has(domain)) {
      this.cookies.set(domain, new Map());
    }

    const domainCookies = this.cookies.get(domain)!;
    domainCookies.set(cookie.name, cookie);
  }

  /**
   * Parse Set-Cookie header and add to jar
   */
  setCookieFromHeader(setCookieHeader: string, url: string): void {
    const cookie = this.parseCookie(setCookieHeader);
    this.setCookie(cookie, url);
  }

  /**
   * Get cookies for a URL
   */
  getCookies(url: string): Cookie[] {
    const domain = this.extractDomain(url);
    const path = this.extractPath(url);
    const isSecure = url.startsWith('https:');
    const cookies: Cookie[] = [];

    // Check exact domain and parent domains
    for (const [cookieDomain, domainCookies] of this.cookies) {
      if (this.domainMatches(domain, cookieDomain)) {
        for (const cookie of domainCookies.values()) {
          if (this.shouldSendCookie(cookie, path, isSecure)) {
            cookies.push(cookie);
          }
        }
      }
    }

    return cookies;
  }

  /**
   * Get Cookie header value for a URL
   */
  getCookieHeader(url: string): string {
    const cookies = this.getCookies(url);
    return cookies.map(c => `${c.name}=${c.value}`).join('; ');
  }

  /**
   * Clear all cookies
   */
  clear(): void {
    this.cookies.clear();
  }

  /**
   * Clear cookies for a domain
   */
  clearDomain(domain: string): void {
    this.cookies.delete(domain);
  }

  /**
   * Export cookies as JSON
   */
  toJSON(): CookieJarType {
    const result: CookieJarType = {};
    for (const [domain, domainCookies] of this.cookies) {
      result[domain] = Array.from(domainCookies.values());
    }
    return result;
  }

  /**
   * Import cookies from JSON
   */
  fromJSON(data: CookieJarType): void {
    this.cookies.clear();
    for (const [domain, cookies] of Object.entries(data)) {
      const domainCookies = new Map<string, Cookie>();
      for (const cookie of cookies) {
        domainCookies.set(cookie.name, {
          ...cookie,
          expires: cookie.expires ? new Date(cookie.expires) : undefined
        });
      }
      this.cookies.set(domain, domainCookies);
    }
  }

  /**
   * Parse a Set-Cookie header
   */
  private parseCookie(setCookieHeader: string): Cookie {
    const parts = setCookieHeader.split(';').map(p => p.trim());
    const [nameValue, ...attributes] = parts;
    const [name, value] = nameValue.split('=');

    const cookie: Cookie = {
      name: name.trim(),
      value: value?.trim() || ''
    };

    for (const attr of attributes) {
      const [key, val] = attr.split('=').map(s => s.trim());
      const lowerKey = key.toLowerCase();

      if (lowerKey === 'domain') {
        cookie.domain = val;
      } else if (lowerKey === 'path') {
        cookie.path = val;
      } else if (lowerKey === 'expires') {
        cookie.expires = new Date(val);
      } else if (lowerKey === 'httponly') {
        cookie.httpOnly = true;
      } else if (lowerKey === 'secure') {
        cookie.secure = true;
      } else if (lowerKey === 'samesite') {
        cookie.sameSite = val as 'Strict' | 'Lax' | 'None';
      }
    }

    return cookie;
  }

  /**
   * Check if cookie should be sent with request
   */
  private shouldSendCookie(cookie: Cookie, path: string, isSecure: boolean): boolean {
    // Check expiration
    if (cookie.expires && cookie.expires < new Date()) {
      return false;
    }

    // Check path
    if (cookie.path && !path.startsWith(cookie.path)) {
      return false;
    }

    // Check secure flag
    if (cookie.secure && !isSecure) {
      return false;
    }

    return true;
  }

  /**
   * Check if request domain matches cookie domain
   */
  private domainMatches(requestDomain: string, cookieDomain: string): boolean {
    if (requestDomain === cookieDomain) {
      return true;
    }

    // Cookie domain can be a subdomain (starts with .)
    if (cookieDomain.startsWith('.')) {
      return requestDomain.endsWith(cookieDomain.slice(1)) || 
             requestDomain === cookieDomain.slice(1);
    }

    return false;
  }

  /**
   * Extract domain from URL
   */
  private extractDomain(url: string): string {
    try {
      const parsed = new URL(url);
      return parsed.hostname;
    } catch {
      return '';
    }
  }

  /**
   * Extract path from URL
   */
  private extractPath(url: string): string {
    try {
      const parsed = new URL(url);
      return parsed.pathname;
    } catch {
      return '/';
    }
  }
}
