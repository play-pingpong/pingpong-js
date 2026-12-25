import type { Collection, CookieJar, ProjectOAuth2, SavedRequest } from '@pingpong-js/core';
import type { Environment } from '../hooks/useEnvironments';
import { isCredentialHeader } from './backup';
import { CollectionRunner, NOT_SENT, type RunResult } from './collectionRunner';
import type { RequestData, ResponseData } from './draft';
import { addItem, allFolders, allRequests, authSources, changeItems, isFolder } from './project';
import { isSecretName } from './variables';

interface SendOptions {
  /** Where the request is saved. It can use the collection's variables, and its folders' headers and authorization. */
  collection?: Collection;
  requestId?: string;
  /** The folder that a request without an id is tried in */
  folderId?: string;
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
function copyFor(data: RequestData, { collection, requestId, folderId }: Pick<SendOptions, 'collection' | 'requestId' | 'folderId'>): { copy: any; request: any } {
  // Checks of a collection or folder only apply when it runs
  const { assertions: _assertions, ...whole } = (collection ?? { id: 'none', name: 'Request', requests: [] }) as any;
  const copy = changeItems(whole, (item) => (isFolder(item) ? [{ ...item, assertions: undefined }] : item.id === requestId ? [{ ...item, ...data }] : []));
  const [request] = allRequests(copy);
  if (request) return { copy, request };
  const added = { id: 'unsaved', name: 'Request', ...data };
  return { copy: addItem(copy, folderId ?? copy.id, added), request: added };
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
const hideFolderSecrets = (collection: any): any => changeItems(collection, (item) => [item.variables ? { ...item, variables: hideSecrets(item.variables) } : item]);

/** What a request would send. Secret values are hidden, except in `oauth`. */
export async function previewRequest(data: RequestData, { collection, requestId, folderId, environments, ...settings }: SendOptions): Promise<Preview> {
  const place = { collection, requestId, folderId };
  const { copy, request } = copyFor({ ...data, multipart: undefined, graphql: undefined, body: '' }, place);
  let oauth: ProjectOAuth2 | undefined;
  const hidden = environments.map((item) => ({ ...item, variables: hideSecrets(item.variables) }));
  const prepare = (variables: Environment[], own: any[] | undefined, from = hideFolderSecrets(copy)) =>
    new CollectionRunner({ ...from, variables: own }, { ...settings, environments: variables, getToken: async (auth) => ((oauth = auth), MARK) }).prepare(request);
  try {
    const { outgoing, error } = await prepare(hidden, hideSecrets(copy.variables));
    // Getting a token needs the real values
    if (oauth) await prepare(environments, copy.variables, copy);
    const show = (text: string) => text.split(MARK).join(HIDDEN);
    if (!outgoing) {
      // The address can be fine when a header or the auth isn't
      const { copy: bare } = copyFor({ ...data, headers: {}, auth: { type: 'none' }, multipart: undefined, graphql: undefined, body: '' }, place);
      const { outgoing: address } = await prepare(hidden, hideSecrets(copy.variables), hideFolderSecrets(bare));
      return { ...(address && { url: show(address.url) }), error, oauth };
    }
    return { url: show(outgoing.url), headers: Object.fromEntries(Object.entries(outgoing.headers).map(([name, value]) => [name, show(value)])), oauth };
  } catch (error) {
    return { error: (error as Error).message, oauth };
  }
}

export interface SentRequest { url: string; headers: Record<string, string>; body?: string }
/** Longer bodies are in the history as they were written, with their variables */
const MOST_IN_SENT = 100_000;

/** What was sent, for the history: with its variables filled in, but without secret values and credentials */
export async function describeSent(data: RequestData, { collection, requestId, environments, ...settings }: SendOptions): Promise<SentRequest | undefined> {
  const { copy, request } = copyFor(data, { collection, requestId });
  // A saved value, or one that was typed just now, is only a value: its variable or its name tells if it is secret
  const secrets = new Set([copy.variables ?? [], ...allFolders(copy).map((folder) => folder.variables ?? []), ...environments.map(({ variables }) => variables)].flat().filter(({ isSecret }) => isSecret).map(({ key }) => key));
  const saved = Object.fromEntries(Object.entries(settings.saved ?? {}).map(([name, value]) => [name, secrets.has(name) || isSecretName(name) ? MARK : value]));
  const runner = new CollectionRunner({ ...hideFolderSecrets(copy), variables: hideSecrets(copy.variables) }, {
    ...settings, saved, environments: environments.map((item) => ({ ...item, variables: hideSecrets(item.variables) })), getToken: async () => MARK,
  });
  const { outgoing } = await runner.prepare(request);
  if (!outgoing) return undefined;
  // An API key can be under any name
  const auth = data.auth.type === 'inherit' ? collection && authSources(collection, requestId).find((source) => source.auth)?.auth : data.auth;
  const own = typeof auth === 'object' && auth.type === 'apikey' ? auth.key?.toLowerCase() : undefined;
  const isCredential = (name: string) => name.toLowerCase() === own || isCredentialHeader(name) || /^pass(word|wd)?$/i.test(name);
  const show = (text: string) => text.split(MARK).join(HIDDEN);
  const { body } = outgoing;
  const text = typeof body === 'string' ? body : body && [...body].map(([name, value]) => `${name}: ${typeof value === 'string' ? value : `the file ${value.name}`}`).join('\n');
  return {
    url: show(outgoing.url.replace(/([?&])([^=&#]+)=([^&#]*)/g, (all, mark, name) => {
      try {
        return isCredential(decodeURIComponent(name)) ? `${mark}${name}=${MARK}` : all;
      } catch {
        return all;
      }
    })),
    headers: Object.fromEntries(Object.entries(outgoing.headers).map(([name, value]) => [name, isCredential(name) ? `${/^(basic|bearer) /i.exec(value)?.[0] ?? ''}${HIDDEN}` : show(value)])),
    ...(text && text.length <= MOST_IN_SENT && { body: show(text) }),
  };
}

/**
 * Sends one request, with the changes made to it since it was saved. Problems are in the response's `error`.
 * Gives null when it was cancelled.
 */
export async function sendRequest(data: RequestData, { collection, requestId, ...settings }: SendOptions): Promise<{ response: ResponseData; saved: Record<string, unknown>; forEnvironment: string[] } | null> {
  const { copy, request } = copyFor(data, { collection, requestId });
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
