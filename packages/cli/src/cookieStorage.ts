import Conf from 'conf';
import { CookieJar } from '@0xpingpong/core';
import type { CookieJar as CookieJarData } from '@0xpingpong/core';

/**
 * Persistent cookie storage for CLI
 */
export class CookieStorage {
  private store: Conf<any>;
  private jar: CookieJar;

  constructor() {
    this.store = new Conf({ 
      projectName: 'pingpong',
      cwd: 'pingpong',
      configName: 'cookies'
    }) as any;
    this.jar = new CookieJar();
    this.load();
  }

  /**
   * Get the cookie jar
   */
  getJar(): CookieJar {
    return this.jar;
  }

  /**
   * Load cookies from disk
   */
  private load(): void {
    const data = this.store.get('cookies');
    if (data) {
      this.jar.fromJSON(data as any);
    }
  }

  /**
   * Save cookies to disk
   */
  save(): void {
    this.store.set('cookies', this.jar.toJSON());
  }

  /**
   * Clear all cookies
   */
  clearAll(): void {
    this.jar.clear();
    this.save();
  }

  /**
   * Clear cookies for a domain
   */
  clearDomain(domain: string): void {
    this.jar.clearDomain(domain);
    this.save();
  }

  /**
   * Export cookies to JSON string
   */
  export(): string {
    return JSON.stringify(this.jar.toJSON(), null, 2);
  }

  /**
   * Import cookies from JSON string
   */
  import(json: string): void {
    const data = JSON.parse(json);
    this.jar.fromJSON(data);
    this.save();
  }

  /**
   * Get all cookies as JSON
   */
  getAll() {
    return this.jar.toJSON();
  }
}

export const cookieStorage = new CookieStorage();
