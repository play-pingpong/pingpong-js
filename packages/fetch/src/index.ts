import { HttpClient } from './httpClient/index.js';

export type * from './http-types.js';
export type * from './httpClient/index.js';
export { HttpClient };
export { createResponse } from './httpClient/response.js';
export { getStatusText } from './httpClient/statusCodes.js';
export { buildURL, joinURL, mergeParams, parseQueryString } from './utils/url.js';
export { deleteHeader, getHeader, hasHeader, mergeHeaders, normalizeHeaders, setHeader } from './utils/headers.js';
export * from './plugins/index.js';

/** A client that is ready to use */
export const pingpong = new HttpClient();
export default pingpong;
