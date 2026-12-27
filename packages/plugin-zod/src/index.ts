/**
 * @pingpong-js/plugin-zod
 * Zod schema validation plugin for pingpong-fetch
 * 
 * @example
 * import pingpong from '@pingpong-js/fetch';
 * import { withZod } from '@pingpong-js/plugin-zod';
 * import { z } from 'zod';
 * 
 * const UserSchema = z.object({ id: z.number(), name: z.string() });
 * pingpong.onResponse(withZod(UserSchema));
 */

import { z } from 'zod';
import type { HttpResponse, RequestListener, RequestOptions, ResponseListener } from '@pingpong-js/fetch';

// ═══════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════

export interface ZodValidationOptions {
  /** Throw error on validation failure (default: true) */
  strict?: boolean;
  /** Custom error handler */
  onError?: (error: z.ZodError, response: HttpResponse) => void;
  /** Custom error message formatter */
  formatError?: (error: z.ZodError) => string;
  /** Only validate on specific status codes (default: all successful) */
  statusCodes?: number[];
}

export interface SchemaRegistryOptions extends ZodValidationOptions {
  /** Whether to throw if no schema matches (default: false) */
  requireMatch?: boolean;
}

// ═══════════════════════════════════════════════════════════════
// Error Class
// ═══════════════════════════════════════════════════════════════

/**
 * Custom error class for Zod validation failures
 */
export class ZodValidationError extends Error {
  public readonly zodError: z.ZodError;
  
  constructor(message: string, zodError: z.ZodError) {
    super(message);
    this.name = 'ZodValidationError';
    this.zodError = zodError;
  }
}

/** The server answered with an error, or not at all. There is no data to check. */
export class RequestFailedError extends Error {
  name = 'RequestFailedError';
  constructor(public readonly response: HttpResponse) {
    super(response.status ? `Request failed with status ${response.status} ${response.statusText}` : `Request failed: ${response.error?.message ?? response.statusText}`);
  }
}

// ═══════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════

/**
 * Default error message formatter
 */
function defaultFormatError(error: z.ZodError): string {
  return error.issues
    .map(issue => {
      const path = issue.path.length > 0 ? `${issue.path.join('.')}: ` : '';
      return `${path}${issue.message}`;
    })
    .join('; ');
}

/** A body such as the page of a sign-in isn't data. 204, 205 and HEAD have none. */
function isNotJSON({ data, body, status, request }: HttpResponse): boolean {
  if ((data !== null && data !== undefined) || status === 204 || status === 205 || request.method === 'HEAD') return false;
  try {
    JSON.parse(body);
    return false;
  } catch {
    return true;
  }
}

/** The data of a response, or what the body says when it is `null` or the client doesn't parse it */
function checkData(schema: z.ZodTypeAny, response: HttpResponse) {
  if (isNotJSON(response)) return { success: false as const, error: new z.ZodError([{ code: 'custom', path: [], message: 'The body is not JSON' }]) };
  return schema.safeParse(response.data ?? JSON.parse(response.body));
}

/** Nothing to check: no body by design, or a status that isn't an answer with data and isn't JSON */
const isSkipped = ({ data, status, request, ok }: HttpResponse) =>
  (data === null || data === undefined) && (!ok() || status === 204 || status === 205 || request.method === 'HEAD');

// ═══════════════════════════════════════════════════════════════
// Core Validators
// ═══════════════════════════════════════════════════════════════

/**
 * Validate response data with a Zod schema
 * 
 * @param schema - Zod schema to validate against
 * @param options - Validation options
 * @returns Response listener function
 * 
 * @example
 * import { z } from 'zod';
 * import pingpong from '@pingpong-js/fetch';
 * import { withZod } from '@pingpong-js/plugin-zod';
 * 
 * const UserSchema = z.object({
 *   id: z.number(),
 *   name: z.string(),
 *   email: z.string().email(),
 * });
 * 
 * pingpong.onResponse(withZod(UserSchema));
 * 
 * const user = await pingpong.get('/api/users/1');
 * // Throws ZodValidationError if response doesn't match schema!
 */
export function withZod<T extends z.ZodTypeAny>(
  schema: T,
  options: ZodValidationOptions = {}
): ResponseListener<z.infer<T>> {
  const { 
    strict = true, 
    onError,
    formatError = defaultFormatError,
    statusCodes,
  } = options;

  return (response) => {
    if (isSkipped(response)) {
      return response;
    }

    // Check if we should validate this status code
    if (statusCodes && !statusCodes.includes(response.status)) {
      return response;
    }

    // Only validate successful responses by default
    if (!statusCodes && !response.ok()) {
      return response;
    }

    const result = checkData(schema, response);

    if (!result.success) {
      const errorMessage = formatError(result.error);
      
      if (onError) {
        onError(result.error, response);
      }

      if (strict) {
        throw new ZodValidationError(errorMessage, result.error);
      } else {
        console.warn('[@pingpong-js/plugin-zod] Validation warning:', errorMessage);
      }
    }

    return response;
  };
}

/**
 * Parse and transform response data with Zod
 * Unlike withZod, this replaces response.data with the parsed (and transformed) value
 * 
 * @param schema - Zod schema (can include .transform())
 * @param options - Validation options
 * @returns Response listener function
 * 
 * @example
 * import { z } from 'zod';
 * import pingpong from '@pingpong-js/fetch';
 * import { withZodParse } from '@pingpong-js/plugin-zod';
 * 
 * const UserSchema = z.object({
 *   id: z.number(),
 *   created_at: z.string().transform(s => new Date(s)), // Transform string to Date
 *   name: z.string().transform(s => s.toUpperCase()),   // Transform to uppercase
 * });
 * 
 * pingpong.onResponse(withZodParse(UserSchema));
 * 
 * const user = await pingpong.get('/api/users/1');
 * console.log(user.data.created_at instanceof Date); // true!
 * console.log(user.data.name); // "JOHN DOE"
 */
export function withZodParse<T extends z.ZodTypeAny>(
  schema: T,
  options: ZodValidationOptions = {}
): ResponseListener<z.infer<T>> {
  const { 
    strict = true, 
    onError,
    formatError = defaultFormatError,
    statusCodes,
  } = options;

  return (response) => {
    if (isSkipped(response)) {
      return response;
    }

    if (statusCodes ? !statusCodes.includes(response.status) : !response.ok()) {
      return response;
    }

    const result = checkData(schema, response);

    if (!result.success) {
      const errorMessage = formatError(result.error);
      
      if (onError) {
        onError(result.error, response);
      }

      if (strict) {
        throw new ZodValidationError(errorMessage, result.error);
      }
      console.warn('[@pingpong-js/plugin-zod] Validation warning:', errorMessage);

      return response;
    }

    // Replace data with parsed (and potentially transformed) value
    return { ...response, data: result.data } as HttpResponse<z.infer<T>>;
  };
}

/**
 * Validate error responses with a Zod schema
 * Useful for validating API error response formats
 * 
 * @example
 * import { z } from 'zod';
 * import pingpong from '@pingpong-js/fetch';
 * import { withZodError } from '@pingpong-js/plugin-zod';
 * 
 * const ErrorSchema = z.object({
 *   error: z.object({
 *     code: z.string(),
 *     message: z.string(),
 *   }),
 * });
 * 
 * pingpong.onResponse(withZodError(ErrorSchema));
 */
export function withZodError<T extends z.ZodTypeAny>(
  schema: T,
  options: ZodValidationOptions = {}
): ResponseListener<z.infer<T>> {
  const { 
    strict = true, 
    onError,
    formatError = defaultFormatError,
  } = options;

  return (response) => {
    // Only validate error responses
    if (response.ok() || response.data === null) {
      return response;
    }

    const result = schema.safeParse(response.data);

    if (!result.success) {
      const errorMessage = formatError(result.error);
      
      if (onError) {
        onError(result.error, response);
      }

      if (strict) {
        throw new ZodValidationError(`Error response validation failed: ${errorMessage}`, result.error);
      }
    }

    return response;
  };
}

// ═══════════════════════════════════════════════════════════════
// Schema Registry
// ═══════════════════════════════════════════════════════════════

/**
 * Validate responses based on URL patterns
 * 
 * @param schemas - Array of [pattern, schema] tuples  
 * @param options - Validation options
 * @returns Response listener function
 * 
 * @example
 * pingpong.onResponse(withZodRegistry([
 *   [/\/users\/\d+$/, UserSchema],
 *   [/\/posts\/\d+$/, PostSchema],
 * ]));
 */
export function withZodRegistry<T = any>(
  schemas: Array<[RegExp | string, z.ZodTypeAny]>,
  options: SchemaRegistryOptions = {}
): ResponseListener<T> {
  const { requireMatch = false, ...zodOptions } = options;

  // Convert string patterns to RegExp
  const patterns = schemas.map(([pattern, schema]) => [
    typeof pattern === 'string' ? new RegExp(pattern) : pattern,
    schema,
  ] as const);

  return (response) => {
    if (!response.ok()) {
      return response;
    }

    // Parameters are not part of which data it is, and can hold keys, as can a password in front of the host
    const url = response.request.url.split(/[?#]/)[0].replace(/\/\/[^/]*@/, '//');

    // Find matching schema
    for (const [pattern, schema] of patterns) {
      // `test` would go on from the last match when the pattern has the flag g
      if (url.search(pattern) >= 0) {
        return (withZod(schema, zodOptions) as ResponseListener)(response);
      }
    }

    if (requireMatch) {
      throw new Error(`[@pingpong-js/plugin-zod] No schema found for URL: ${url}`);
    }

    return response;
  };
}

// ═══════════════════════════════════════════════════════════════
// Typed Client Factory
// ═══════════════════════════════════════════════════════════════

interface HttpClient {
  get: <R = any>(url: string, options?: RequestOptions) => Promise<HttpResponse<R>>;
  post: <R = any>(url: string, body?: any, options?: RequestOptions) => Promise<HttpResponse<R>>;
  put: <R = any>(url: string, body?: any, options?: RequestOptions) => Promise<HttpResponse<R>>;
  patch: <R = any>(url: string, body?: any, options?: RequestOptions) => Promise<HttpResponse<R>>;
  delete: <R = any>(url: string, options?: RequestOptions) => Promise<HttpResponse<R>>;
}

/**
 * Create a typed API client that validates and returns typed data directly
 * 
 * @param client - pingpong client instance
 * @param schema - Zod schema for response type
 * @param options - Validation options
 * @returns Typed client with get, post, put, patch, delete methods
 * 
 * @example
 * import pingpong from '@pingpong-js/fetch';
 * import { createTypedClient } from '@pingpong-js/plugin-zod';
 * import { z } from 'zod';
 * 
 * const UserSchema = z.object({
 *   id: z.number(),
 *   name: z.string(),
 *   email: z.string().email(),
 * });
 * 
 * const userApi = createTypedClient(pingpong, UserSchema);
 * 
 * // Returns validated, typed data directly (not HttpResponse), and throws when the request fails
 * const user = await userApi.get('/api/users/1');
 * console.log(user.name); // TypeScript knows this is string!
 */
export function createTypedClient<T extends z.ZodTypeAny>(
  client: HttpClient,
  schema: T,
  options: Omit<ZodValidationOptions, 'statusCodes'> = {}
): {
  get: (url: string, fetchOptions?: RequestOptions) => Promise<z.infer<T>>;
  post: (url: string, body?: any, fetchOptions?: RequestOptions) => Promise<z.infer<T>>;
  put: (url: string, body?: any, fetchOptions?: RequestOptions) => Promise<z.infer<T>>;
  patch: (url: string, body?: any, fetchOptions?: RequestOptions) => Promise<z.infer<T>>;
  delete: (url: string, fetchOptions?: RequestOptions) => Promise<z.infer<T>>;
} {
  const { strict = true, onError, formatError = defaultFormatError } = options;

  const validate = async (sent: Promise<HttpResponse>): Promise<z.infer<T>> => {
    const response = await sent;
    if (!response.ok()) throw new RequestFailedError(response);
    const result = isNotJSON(response) ? checkData(schema, response) : schema.safeParse(response.data);
    if (result.success) return result.data as z.infer<T>;
    const errorMessage = formatError(result.error);
    onError?.(result.error, response);
    if (strict) throw new ZodValidationError(errorMessage, result.error);
    console.warn('[@pingpong-js/plugin-zod] Validation warning:', errorMessage);
    return response.data;
  };

  return {
    get: (url, fetchOptions) => validate(client.get(url, fetchOptions)),
    post: (url, body, fetchOptions) => validate(client.post(url, body, fetchOptions)),
    put: (url, body, fetchOptions) => validate(client.put(url, body, fetchOptions)),
    patch: (url, body, fetchOptions) => validate(client.patch(url, body, fetchOptions)),
    delete: (url, fetchOptions) => validate(client.delete(url, fetchOptions)),
  };
}

// ═══════════════════════════════════════════════════════════════
// Request Body Validation
// ═══════════════════════════════════════════════════════════════

/**
 * Validate request body before sending
 * 
 * @example
 * import { z } from 'zod';
 * import pingpong from '@pingpong-js/fetch';
 * import { withZodRequest } from '@pingpong-js/plugin-zod';
 * 
 * const CreateUserSchema = z.object({
 *   name: z.string().min(1),
 *   email: z.string().email(),
 * });
 * 
 * pingpong.onRequest(withZodRequest(CreateUserSchema, {
 *   methods: ['POST', 'PUT'],
 *   urlPattern: /\/users/,
 * }));
 */
export function withZodRequest<T extends z.ZodTypeAny>(
  schema: T,
  options: {
    /** Only validate these HTTP methods (default: ['POST', 'PUT', 'PATCH']) */
    methods?: string[];
    /** Only validate URLs matching this pattern */
    urlPattern?: RegExp;
    /** Throw on validation failure (default: true) */
    strict?: boolean;
  } = {}
): RequestListener {
  const { 
    methods = ['POST', 'PUT', 'PATCH'], 
    urlPattern,
    strict = true,
  } = options;

  return (request) => {
    // Check if we should validate this request
    if (!methods.includes(request.method)) {
      return request;
    }

    if (urlPattern && request.url.search(urlPattern) < 0) {
      return request;
    }

    if (!request.body) {
      return request;
    }

    // Parse body if it's a string
    let bodyData = request.body;
    if (typeof bodyData === 'string') {
      try {
        bodyData = JSON.parse(bodyData);
      } catch {
        return request; // Not JSON, skip validation
      }
    }

    const result = schema.safeParse(bodyData);

    if (!result.success) {
      const errorMessage = defaultFormatError(result.error);
      
      if (strict) {
        throw new ZodValidationError(`Request body validation failed: ${errorMessage}`, result.error);
      } else {
        console.warn('[@pingpong-js/plugin-zod] Request validation warning:', errorMessage);
      }
    }

    return request;
  };
}

// Re-export zod for convenience
export { z } from 'zod';
