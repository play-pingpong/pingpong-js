/**
 * HTTP header utilities with case-insensitive operations
 */

import type { HttpHeaders } from '../http-types.js';

/**
 * Get header value with case-insensitive lookup
 * HTTP headers are case-insensitive per RFC 2616
 * 
 * @param headers - Headers object
 * @param name - Header name (case-insensitive)
 * @returns Header value or undefined if not found
 * 
 * @example
 * ```typescript
 * const headers = { 'Content-Type': 'application/json', 'X-Custom': 'value' };
 * 
 * getHeader(headers, 'content-type') // => 'application/json'
 * getHeader(headers, 'Content-Type') // => 'application/json'
 * getHeader(headers, 'CONTENT-TYPE') // => 'application/json'
 * getHeader(headers, 'x-custom')     // => 'value'
 * getHeader(headers, 'X-Missing')    // => undefined
 * ```
 */
export function getHeader(
  headers: HttpHeaders,
  name: string
): string | string[] | undefined {
  const lowerName = name.toLowerCase();
  
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === lowerName) {
      return value;
    }
  }
  
  return undefined;
}

/**
 * Set header value with case-insensitive replacement
 * If a header with the same name (case-insensitive) exists, it will be replaced
 * 
 * @param headers - Headers object (will be mutated)
 * @param name - Header name
 * @param value - Header value
 * 
 * @example
 * ```typescript
 * const headers: HttpHeaders = { 'content-type': 'text/plain' };
 * 
 * setHeader(headers, 'Content-Type', 'application/json');
 * // headers is now { 'Content-Type': 'application/json' }
 * // Old 'content-type' key was removed
 * ```
 */
export function setHeader(
  headers: HttpHeaders,
  name: string,
  value: string | string[]
): void {
  // Remove existing header with same name (case-insensitive)
  deleteHeader(headers, name);
  
  // Add new header
  headers[name] = value;
}

/**
 * Delete header with case-insensitive lookup
 * 
 * @param headers - Headers object (will be mutated)
 * @param name - Header name (case-insensitive)
 * @returns true if header was deleted, false if not found
 * 
 * @example
 * ```typescript
 * const headers: HttpHeaders = { 'Content-Type': 'application/json' };
 * 
 * deleteHeader(headers, 'content-type') // => true
 * // headers is now {}
 * 
 * deleteHeader(headers, 'X-Missing') // => false
 * ```
 */
export function deleteHeader(headers: HttpHeaders, name: string): boolean {
  const lowerName = name.toLowerCase();
  let deleted = false;
  
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === lowerName) {
      delete headers[key];
      deleted = true;
    }
  }
  
  return deleted;
}

/**
 * Check if header exists (case-insensitive)
 * 
 * @param headers - Headers object
 * @param name - Header name (case-insensitive)
 * @returns true if header exists
 * 
 * @example
 * ```typescript
 * const headers = { 'Content-Type': 'application/json' };
 * 
 * hasHeader(headers, 'content-type') // => true
 * hasHeader(headers, 'Content-Type') // => true
 * hasHeader(headers, 'X-Missing')    // => false
 * ```
 */
export function hasHeader(headers: HttpHeaders, name: string): boolean {
  return getHeader(headers, name) !== undefined;
}

/**
 * Normalize headers object - converts all header names to lowercase
 * 
 * @param headers - Headers object
 * @returns New headers object with lowercase keys
 * 
 * @example
 * ```typescript
 * const headers = { 'Content-Type': 'application/json', 'X-Custom': 'value' };
 * const normalized = normalizeHeaders(headers);
 * // => { 'content-type': 'application/json', 'x-custom': 'value' }
 * ```
 */
export function normalizeHeaders(headers: HttpHeaders): HttpHeaders {
  const normalized: HttpHeaders = {};
  
  for (const [key, value] of Object.entries(headers)) {
    normalized[key.toLowerCase()] = value;
  }
  
  return normalized;
}

/** Later headers replace earlier ones with the same name in any case */
export function mergeHeaders(...all: (HttpHeaders | undefined)[]): HttpHeaders {
  const merged: HttpHeaders = {};
  for (const headers of all) for (const [name, value] of Object.entries(headers ?? {})) setHeader(merged, name, value);
  return merged;
}
