import type { Collection, CookieJar, ProjectOAuth2, SavedRequest } from '@pingpong-js/core';
import type { Environment } from '../hooks/useEnvironments';
import { CollectionRunner, NOT_SENT, type RunResult } from './collectionRunner';
import type { RequestData, ResponseData } from './draft';
import { addItem, allRequests, changeItems, isFolder } from './project';

interface SendOptions {
  /** Where the request is saved. It can use the collection's variables, and its folders' headers and authorization. */
  collection?: Collection;
  requestId?: string;
  environments: Environment[];
  activeEnvironment: string;
  cookieJar?: CookieJar;
  /** Values that requests before this saved */
  saved?: Record<string, unknown>;
  /** Whose chosen files to send */
  filesOf?: string;
  signal?: AbortSignal;
}

/** A copy of the collection with only this request in it, as it is now */
function copyFor(data: RequestData, collection: Collection | undefined, requestId: string | undefined): { copy: any; request: any } {
  // Checks on the whole collection only apply when all of it runs
  const { assertions: _assertions, ...whole } = (collection ?? { id: 'none', name: 'Request', requests: [] }) as any;
  const copy = changeItems(whole, (item) => (isFolder(item) ? [item] : item.id === requestId ? [{ ...item, ...data }] : []));
  const [request] = allRequests(copy);
  if (request) return { copy, request };
  const added = { id: 'unsaved', name: 'Request', ...data };
  return { copy: addItem(copy, copy.id, added), request: added };
}

export interface Preview {
  url?: string;
  headers?: Record<string, string>;
  /** Settings to get a token with, with their variables filled in */
  oauth?: ProjectOAuth2;
  /** Why it can't be sent yet */
  error?: string;
}

const HIDDEN = '\u2022'.repeat(8);
// Stands for a secret while the request is put together, because an address can change the characters in one
const MARK = 'pingpong-hidden-value';
const hideSecrets = <T extends { isSecret?: boolean; value: string }>(variables: T[] = []): T[] =>
  variables.map((variable) => (variable.isSecret && variable.value ? { ...variable, value: MARK } : variable));

/** What a request would send. Secret values are hidden, except in `oauth`. */
export async function previewRequest(data: RequestData, { collection, requestId, environments, ...settings }: SendOptions): Promise<Preview> {
  const { copy, request } = copyFor({ ...data, multipart: undefined, graphql: undefined, body: '' }, collection, requestId);
  let oauth: ProjectOAuth2 | undefined;
  const hidden = environments.map((item) => ({ ...item, variables: hideSecrets(item.variables) }));
  const prepare = (variables: Environment[], own: any[] | undefined, from = copy) =>
    new CollectionRunner({ ...from, variables: own }, { ...settings, environments: variables, getToken: async (auth) => ((oauth = auth), MARK) }).prepare(request);
  try {
    const { outgoing, error } = await prepare(hidden, hideSecrets(copy.variables));
    // Getting a token needs the real values
    if (oauth) await prepare(environments, copy.variables);
    const show = (text: string) => text.split(MARK).join(HIDDEN);
    if (!outgoing) {
      // The address can be fine when a header or the auth isn't
      const { copy: bare } = copyFor({ ...data, headers: {}, auth: { type: 'none' }, multipart: undefined, graphql: undefined, body: '' }, collection, requestId);
      const { outgoing: address } = await prepare(hidden, hideSecrets(copy.variables), bare);
      return { ...(address && { url: show(address.url) }), error, oauth };
    }
    return { url: show(outgoing.url), headers: Object.fromEntries(Object.entries(outgoing.headers).map(([name, value]) => [name, show(value)])), oauth };
  } catch (error) {
    return { error: (error as Error).message, oauth };
  }
}

/**
 * Sends one request, with the changes made to it since it was saved. Problems are in the response's `error`.
 * Gives null when it was cancelled.
 */
export async function sendRequest(data: RequestData, { collection, requestId, ...settings }: SendOptions): Promise<{ response: ResponseData; saved: Record<string, unknown>; forEnvironment: string[] } | null> {
  const { copy, request } = copyFor(data, collection, requestId);
  let result: RunResult;
  try {
    result = await new CollectionRunner(copy, { ...settings, anyStatus: true }).runRequest(request as SavedRequest);
  } catch (error) {
    // Something every request here depends on is wrong, such as the environment
    result = { requestId: request.id, requestName: '', method: data.method as SavedRequest['method'], passed: false, status: 0, statusText: NOT_SENT, error: (error as Error).message, headers: {}, body: '', size: 0, time: 0, assertions: [], url: data.url };
  }
  if (settings.signal?.aborted) return null;
  return { response: toResponse(result), saved: result.extractedVariables ?? {}, forEnvironment: result.forEnvironment ?? [] };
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

export function explain(notSent: boolean, message: string, url: string): NonNullable<ResponseData['error']> {
  if (notSent) return { title: 'Not sent', message, variable: /^(?:Unknown variable|Secret) \{\{([\w.-]+)\}\}/.exec(message)?.[1] };
  if (/^Request timeout/.test(message)) return { title: 'No response in time', message: `${message.replace('Request timeout: n', 'N')}. You can raise the timeout in the request's settings.` };
  // Browsers give no reason for a failed request, so this can't either
  if (/failed to fetch|networkerror|load failed/i.test(message)) {
    const [origin, host] = /^\w+:\/\/([^/?#]+)/.exec(url) ?? [];
    return { title: 'No response', message: `Nothing came back from ${host ?? 'the server'}`, origin };
  }
  return { title: 'The request failed', message };
}
