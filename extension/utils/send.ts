import type { Collection, CookieJar, SavedRequest } from '@pingpong-js/core';
import type { Environment } from '../hooks/useEnvironments';
import { CollectionRunner, NOT_SENT, type RunResult } from './collectionRunner';
import type { RequestData, ResponseData } from './draft';
import { addItem, allRequests } from './project';

interface SendOptions {
  /** Where the request is saved. It can use the collection's variables, and its folders' headers and authorization. */
  collection?: Collection;
  requestId?: string;
  environments: Environment[];
  activeEnvironment: string;
  cookieJar: CookieJar;
}

/** Sends one request, with the changes made to it since it was saved. Problems are in the result's `error`. */
export async function sendRequest(data: RequestData, { collection, requestId, ...settings }: SendOptions): Promise<ResponseData> {
  // Checks on the whole collection only apply when all of it runs
  let copy: any = { ...structuredClone(collection ?? { id: 'none', name: 'Request', requests: [] }), assertions: undefined };
  let request = allRequests(copy).find(({ id }) => id === requestId);
  if (!request) copy = addItem(copy, copy.id, (request = { id: 'unsaved', name: 'Request' }));
  Object.assign(request, data);

  let result: RunResult;
  try {
    result = await new CollectionRunner(copy, { ...settings, anyStatus: true }).runRequest(request as SavedRequest);
  } catch (error) {
    // Something every request here depends on is wrong, such as the environment
    result = { requestId: request.id, requestName: '', method: data.method as SavedRequest['method'], passed: false, status: 0, statusText: NOT_SENT, error: (error as Error).message, headers: {}, body: '', size: 0, time: 0, assertions: [], url: data.url };
  }
  return toResponse(result);
}

/** What a run gives, as a response to show. A file is only shown as text if the server says it is text. */
export function toResponse({ status, statusText, headers, body, base64, size, time, error, assertions, url }: RunResult): ResponseData {
  const isText = !base64 || /^text\/|json|xml|javascript/i.test(String(headers['content-type'] ?? ''));
  return {
    status, statusText, headers, body: isText ? body : '', size, time,
    ...(base64 && { base64 }),
    timestamp: new Date().toISOString(),
    assertions: [...assertions, ...(status && error ? [{ type: 'variables', condition: 'extract', passed: false, message: error }] : [])],
    ...(!status && { error: explain(statusText === NOT_SENT, error ?? '', url) }),
  };
}

function explain(notSent: boolean, message: string, url: string): NonNullable<ResponseData['error']> {
  if (notSent) return { title: 'Not sent', message };
  if (/^Request timeout/.test(message)) return { title: 'No response in time', message: `${message.replace('Request timeout: n', 'N')}. You can raise the timeout in the request's settings.` };
  // Browsers give no reason for a failed request, so this can't either
  if (/failed to fetch|networkerror|load failed/i.test(message)) {
    const host = /^\w+:\/\/([^/?#]+)/.exec(url)?.[1] ?? 'the server';
    return { title: `No response from ${host}`, message: 'Check the address, that the server is running, and your connection. A certificate the browser doesn\'t trust also ends like this.' };
  }
  return { title: 'The request failed', message };
}
