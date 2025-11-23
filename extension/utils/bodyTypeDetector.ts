/**
 * Utility to detect and handle body type detection consistently
 * across import, load, and curl operations
 */

export type BodyType = 'none' | 'form-data' | 'x-www-form-urlencoded' | 'raw' | 'binary';

/**
 * Detect body type from Content-Type header and body content
 * @param body - The request body content
 * @param contentTypeHeader - The Content-Type header value
 * @returns The detected body type
 */
export const detectBodyType = (body: string | undefined, contentTypeHeader: string | undefined): BodyType => {
  // If no body, it's 'none'
  if (!body || body.trim() === '') {
    return 'none';
  }

  const contentType = (contentTypeHeader || '').toLowerCase();

  // Check for form-data
  if (contentType.includes('multipart/form-data')) {
    return 'form-data';
  }

  // Check for x-www-form-urlencoded
  if (contentType.includes('application/x-www-form-urlencoded')) {
    return 'x-www-form-urlencoded';
  }

  // Check for binary (for now, we don't have a specific content-type for this)
  // Binary is typically for files or unknown binary data
  if (contentType.includes('octet-stream')) {
    return 'binary';
  }

  // Default to raw for everything else (JSON, XML, text, etc.)
  return 'raw';
};

/**
 * Detect raw format from Content-Type header
 * @param contentTypeHeader - The Content-Type header value
 * @returns The detected raw format
 */
export const detectRawFormat = (contentTypeHeader: string | undefined): 'text' | 'json' | 'xml' | 'html' => {
  const contentType = (contentTypeHeader || '').toLowerCase();

  if (contentType.includes('application/json')) {
    return 'json';
  }

  if (contentType.includes('application/xml') || contentType.includes('text/xml')) {
    return 'xml';
  }

  if (contentType.includes('text/html')) {
    return 'html';
  }

  // Default to text
  return 'text';
};
