import { FormatError, readProject, updateFile } from '@pingpong-js/core';
import type { Collection, ProjectAction, ProjectAuth, ProjectDefaults, ProjectField, ProjectFolder, ProjectPart, ProjectRequest, ProjectSettings, ProjectVariable } from '@pingpong-js/core';
import type { Environment } from '../hooks/useEnvironments';
import type { Auth, RequestData } from './draft';
import { SIZE, bodyExpression, toProjectAssertion } from './assertions';
import { isCredentialHeader, withoutCredentials } from './backup';

// Converts collections to PingPong project files and back (see /format in the repository). Runs use the same
// files as exports, so a request does here exactly what it does in every other client.

export const DEFAULT_SETTINGS: NonNullable<RequestData['requestSettings']> = {
  userAgent: 'Mozilla/5.0 (PingPong API Client)',
  followRedirects: true,
  httpVersion: '1.1',
  timeout: 30000,
  autoSaveHistory: true,
};

/** What a request, folder or collection says about sending. What it doesn't say comes from what it is in. */
export interface Sending { timeout?: number; followRedirects?: boolean }
const SENDING = ['timeout', 'followRedirects'] as const;
const readSending = ({ timeout, followRedirects }: ProjectSettings = {}): Sending => ({ ...(typeof timeout === 'number' && { timeout }), ...(typeof followRedirects === 'boolean' && { followRedirects }) });

export function sendingOf(settings: NonNullable<RequestData['requestSettings']>): Sending {
  const isOwn = (key: (typeof SENDING)[number]) => settings[key] !== DEFAULT_SETTINGS[key] || !!settings.own?.includes(key);
  return { ...(isOwn('timeout') && { timeout: settings.timeout }), ...(isOwn('followRedirects') && { followRedirects: settings.followRedirects }) };
}
export const withSending = (settings: NonNullable<RequestData['requestSettings']>, { timeout, followRedirects }: Sending): NonNullable<RequestData['requestSettings']> => ({
  ...settings, timeout: timeout ?? DEFAULT_SETTINGS.timeout, followRedirects: followRedirects ?? DEFAULT_SETTINGS.followRedirects,
  own: SENDING.filter((key) => (key === 'timeout' ? timeout : followRedirects) === DEFAULT_SETTINGS[key]),
});

type Change = Parameters<typeof updateFile>[1][number];
type Variable = Environment['variables'][number];
type Pair = { name: string; value: string };

// A folder's `requests` can hold folders too, because that's how the sidebar nests them
export const isFolder = (item: any): boolean => item.type === 'folder' || Array.isArray(item.requests);
export const requestsIn = (node: any): any[] => (node.requests ?? []).filter((item: any) => !isFolder(item));
export const foldersIn = (node: any): any[] => [...(node.requests ?? []).filter(isFolder), ...(node.folders ?? [])];
/** Every request in a collection or folder, in the order they run */
export const allRequests = (node: any): any[] => [...requestsIn(node), ...foldersIn(node).flatMap(allRequests)];

export const allFolders = (node: any): any[] => foldersIn(node).flatMap((folder) => [folder, ...allFolders(folder)]);

/** Rebuilds a collection. `change` gets every request and folder in it, and returns what takes its place. */
export function changeItems(node: any, change: (item: any) => any[]): any {
  const each = (items: any[]) => items.flatMap((item) => change(isFolder(item) ? changeItems(item, change) : item));
  return { ...node, requests: each(node.requests ?? []), ...(node.folders && { folders: each(node.folders) }) };
}
/** Adds an item to the end of a folder, or of the collection itself */
export const addItem = (collection: any, parentId: string, added: any): any =>
  collection.id === parentId
    ? { ...collection, requests: [...(collection.requests ?? []), added] }
    : changeItems(collection, (item) => [item.id === parentId ? { ...item, requests: [...(item.requests ?? []), added] } : item]);

/** A copy whose items all have their own ids */
export const copyItem = (item: any, newId: () => string): any =>
  isFolder(item)
    ? { ...item, id: newId(), requests: (item.requests ?? []).map((child: any) => copyItem(child, newId)), folders: (item.folders ?? []).map((child: any) => copyItem(child, newId)) }
    : { ...item, id: newId() };
/** Moves an item next to another one, or into a folder or the collection itself. Impossible moves change nothing. */
export function moveItem(collection: any, id: string, targetId: string, place: 'before' | 'after' | 'inside'): any {
  let moved: any;
  const without = changeItems(collection, (item) => (item.id === id ? ((moved ??= item), []) : [item]));
  const target = targetId === collection.id ? collection : [...allRequests(without), ...allFolders(without)].find((item) => item.id === targetId);
  if (!moved || !target) return collection;
  if (place === 'inside') return isFolder(target) ? addItem(without, targetId, moved) : collection;
  // Requests are listed before folders, so an item can only be next to one of its own kind
  if (target === collection || isFolder(moved) !== isFolder(target)) return collection;
  return changeItems(without, (item) => (item.id !== targetId ? [item] : place === 'before' ? [moved, item] : [item, moved]));
}

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const textOf = (value: unknown): string | undefined => (typeof value === 'string' && value ? value : undefined);
const folderOf = (path: string): string => path.slice(0, path.lastIndexOf('/') + 1);
const nameOf = (path: string): string => path.replace(/\/$/, '').split('/').pop()!.replace(/\.yml$/, '');
const enabled = <T extends { disabled?: boolean }>(list: T[] = []): T[] => list.filter((entry) => !entry.disabled);
const disabled = (list: ProjectField[] = []): Pair[] => list.filter((entry) => entry.disabled).map(({ name, value }) => ({ name, value }));
export const slug = (name: string): string =>
  name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 60).replace(/^-+|-+$/g, '') || 'untitled';

/** Name and value of each query parameter, exactly as written in the url */
export const queryPairs = (url: string): [string, string][] =>
  (/\?([^#]*)/.exec(url)?.[1] ?? '').split('&').filter(Boolean).map((pair) => {
    const [name, ...value] = pair.split('=');
    return [name, value.join('=')];
  });

export const encodeForm = (fields: [string, string][]): string =>
  fields.map((field) => field.map((text) => encodeURIComponent(text).replace(/%7B%7B(.*?)%7D%7D/g, '{{$1}}')).join('=')).join('&');

export const contentTypeOf = (headers: Record<string, unknown> = {}): string =>
  String(Object.entries(headers).find(([name]) => name.toLowerCase() === 'content-type')?.[1] ?? '');

const CONTENT_TYPES: Record<string, string> = {
  json: 'application/json',
  text: 'text/plain',
  xml: 'application/xml',
  'form-urlencoded': 'application/x-www-form-urlencoded',
};

function toBody(text: string, contentType: string): ProjectRequest['http']['body'] {
  if (!text.trim()) return undefined;
  if (/x-www-form-urlencoded/i.test(contentType)) {
    return { type: 'form-urlencoded', data: [...new URLSearchParams(text)].map(([name, value]) => ({ name, value })) };
  }
  if (/\bxml\b/i.test(contentType)) return { type: 'xml', data: text };
  if (!contentType || /json/i.test(contentType)) {
    try {
      JSON.parse(text.replace(/\{\{[^{}]*\}\}/g, '0'));
      return { type: 'json', data: text };
    } catch {
      // Sent as it is, which is how you test a server with broken JSON
    }
  }
  return { type: 'text', data: text };
}

function toAuth(auth: any): ProjectAuth | undefined {
  switch (auth?.type) {
    case 'inherit':
      return 'inherit';
    case 'basic':
      return { type: 'basic', username: auth.username ?? '', password: auth.password ?? '' };
    case 'bearer':
      return { type: 'bearer', token: auth.token ?? '' };
    case 'apikey':
      return { type: 'apikey', key: auth.key ?? '', value: auth.value ?? '', placement: auth.placement };
    case 'oauth2': {
      // Without what was typed for another type
      const { username: _username, password: _password, token: _token, key: _key, value: _value, placement: _placement, ...rest } = auth;
      // Written out, because Bruno doesn't send the token without it
      return { ...rest, tokenConfig: rest.tokenConfig ?? { placement: { header: 'Bearer' } } };
    }
    default:
      return undefined;
  }
}

export const readVariables = (list: ProjectVariable[] = []): Variable[] =>
  list.map(({ name, value, secret, disabled }) => ({
    key: name,
    value: typeof value === 'object' && value ? value.data : value ?? '',
    enabled: !disabled,
    ...(secret && { isSecret: true }),
  }));

/** Secret values never go into a file */
function writeVariables(variables: Variable[], source: ProjectVariable[] = []): ProjectVariable[] {
  return variables.map(({ key, value, enabled: isEnabled, isSecret }) => {
    const from = source.find(({ name }) => name === key);
    const { value: _value, secret: _secret, disabled: _disabled, ...rest } = from ?? { name: key };
    return {
      ...rest,
      ...(isSecret ? { secret: true } : { value: from?.value && typeof from.value === 'object' ? { ...from.value, data: value } : String(value) }),
      ...(isEnabled === false && { disabled: true }),
    };
  });
}

function variableChange(path: string[], variables: Variable[], source: ProjectVariable[] | undefined): Change[] {
  const list = writeVariables(variables, source);
  return same(list, writeVariables(readVariables(source), source)) ? [] : [[path, list.length ? list : undefined]];
}

/** Names every client accepts. One other name in an environment would stop every request that uses it. */
export const VALID_NAME = /^[\w.-]+$/;

/** What a collection or folder gives to every request in it. A folder without auth leaves it to what is around it. */
export interface Defaults { auth: Auth; headers: ProjectField[]; variables: Variable[]; settings: Sending }

const ROOT = 'opencollection.yml';
const read = new WeakMap<object, ProjectDefaults>();
/** What its own file says, for a collection or folder that came with one */
function defaultsInFile({ file }: any): ProjectDefaults {
  if (!file?.text) return {};
  if (!read.has(file)) {
    const { collection, folders } = readProject({ [ROOT]: 'opencollection: "1.0.0"', [file.path]: file.text });
    read.set(file, (file.path === ROOT ? collection : folders.get(file.path))?.request ?? {});
  }
  return read.get(file)!;
}
/** What was changed here is in the item itself, and comes before what its file says */
export function defaultsOf(node: any): Defaults {
  const { auth, headers, variables, settings } = defaultsInFile(node);
  const written = auth === 'inherit' ? { type: 'inherit' } : auth;
  return {
    auth: node.defaults?.auth ?? written ?? { type: 'none' },
    headers: node.defaults?.headers ?? headers ?? [],
    variables: node.variables ?? readVariables(variables),
    settings: node.defaults?.settings ?? readSending(settings?.http),
  };
}

export type SendingAround = { timeout: { value: number; from?: string }; followRedirects: { value: boolean; from?: string } };
/** What a request or folder gets when it doesn't say it itself, and from where. The closest one wins. */
export function sendingAround(collection?: any, id?: string): SendingAround {
  const nodes = collection ? parentsOf(collection, id).map((node) => ({ from: node.name as string, ...defaultsOf(node).settings })) : [];
  const [wait, follow] = [nodes.find(({ timeout }) => timeout !== undefined), nodes.find(({ followRedirects }) => followRedirects !== undefined)];
  return {
    timeout: wait ? { value: wait.timeout!, from: wait.from } : { value: DEFAULT_SETTINGS.timeout },
    followRedirects: follow ? { value: follow.followRedirects!, from: follow.from } : { value: DEFAULT_SETTINGS.followRedirects },
  };
}
function defaultChanges(node: any, source: ProjectDefaults = {}): Change[] {
  const { auth, headers, settings } = node.defaults ?? {};
  const next = auth && toAuth(auth);
  const written = readSending(source.settings?.http);
  const named = (headers ?? []).filter(({ name }: ProjectField) => name.trim());
  const isKnown = (key: string) => VALID_NAME.test(key) || !!source.variables?.some(({ name }) => name === key);
  return [
    // Nothing set means the same as inheriting, so that isn't written
    ...(!auth || same(next, source.auth) || (next === 'inherit' && !source.auth) ? [] : [[['request', 'auth'], next === 'inherit' ? undefined : next] as Change]),
    ...(!headers || same(named, source.headers ?? []) ? [] : [[['request', 'headers'], named.length ? named : undefined] as Change]),
    ...(settings ? SENDING.filter((key) => settings[key] !== written[key]).map((key): Change => [['request', 'settings', 'http', key], settings[key]]) : []),
    ...(node.variables ? variableChange(['request', 'variables'], node.variables.filter(({ key }: Variable) => isKnown(key)), source.variables) : []),
  ];
}

/** An environment file, with its secret variables by name only */
export function environmentToFile({ variables, file }: Environment, name: string): string {
  const original = file?.text ? readProject({ 'opencollection.yml': 'opencollection: "1.0.0"', 'environments/x.yml': file.text }).environments.get('x') : undefined;
  const valid = variables.filter(({ key }) => VALID_NAME.test(key));
  return updateFile(original ? file!.text : '', [
    ...(original ? [] : [[['name'], name] as Change]),
    ...variableChange(['variables'], valid, original?.variables),
  ]);
}

/** Values of an environment's secret variables, which its file only names */
export const secretsIn = (variables: Variable[]): Record<string, string> =>
  Object.fromEntries(variables.filter(({ isSecret, enabled, value }) => isSecret && enabled !== false && value).map(({ key, value }) => [key, value]));

/** A request as its own file has it */
const readOne = ({ path, text }: { path: string; text: string }): ProjectRequest | undefined =>
  readProject({ 'opencollection.yml': 'opencollection: "1.0.0"', [path]: text }).requests.get(path);

/** What the extension shows for a request file */
function readRequest(path: string, { info, http: plain, graphql, runtime, settings }: ProjectRequest) {
  const http: ProjectRequest['http'] = graphql ? { ...graphql, method: graphql.method ?? 'POST', body: undefined } : plain;
  const headers = Object.fromEntries(enabled(http.headers).map(({ name, value }) => [name, value]));
  const body = http.body?.type === 'form-urlencoded'
    ? encodeForm(enabled(http.body.data).map(({ name, value }) => [name, value]))
    : typeof http.body?.data === 'string' ? http.body.data : '';
  if (body && !contentTypeOf(headers)) headers['Content-Type'] = CONTENT_TYPES[http.body!.type];
  return {
    name: info?.name ?? nameOf(path),
    description: textOf(info?.description),
    disabledParams: disabled(http.params?.filter(({ type }) => type !== 'path')),
    disabledHeaders: disabled(http.headers),
    disabledForm: http.body?.type === 'form-urlencoded' ? disabled(http.body.data) : [],
    method: http.method,
    url: http.url,
    headers,
    body,
    multipart: http.body?.type === 'multipart-form' ? http.body.data : undefined,
    graphql: graphql && { query: graphql.body?.query ?? '', variables: graphql.body?.variables ?? '' },
    auth: (http.auth === 'inherit' ? { type: 'inherit' } : http.auth ?? { type: 'none' }) as RequestData['auth'],
    assertions: runtime?.assertions ?? [],
    actions: runtime?.actions ?? [],
    requestSettings: withSending(DEFAULT_SETTINGS, readSending(settings)),
  };
}

/** The settings of a request. Older versions didn't say which ones are its own, so its file does. */
export function settingsOf(request: any): NonNullable<RequestData['requestSettings']> {
  const settings = { ...DEFAULT_SETTINGS, ...request.requestSettings };
  if (settings.own) return settings;
  const inFile = readSending((request.file?.text && readOne(request.file)?.settings) || {});
  return { ...settings, own: SENDING.filter((key) => settings[key] === DEFAULT_SETTINGS[key] && inFile[key] === settings[key]) };
}

/** Adds what requests didn't have yet when an older version saved them: values to save, and forms with files */
export function withFileParts(request: any): any {
  if (request.actions) return request;
  const source = request.file?.text && readOne(request.file);
  if (source) {
    const { actions, multipart } = readRequest(request.file.path, source);
    return { ...request, actions, ...(!request.body && { multipart }) };
  }
  const actions = (request.extracts ?? []).filter(({ type }: any) => type !== 'regex').map(({ name, path, type }: any): ProjectAction => ({
    type: 'set-variable',
    phase: 'after-response',
    selector: { expression: type === 'header' ? `res.headers['${path.toLowerCase()}']` : bodyExpression(path), method: 'jsonq' },
    variable: { name, scope: 'runtime' },
  }));
  return { ...request, actions };
}

/** The text of an item's file. A request that became GraphQL, or no longer is, has its details under another name. */
function textFor(item: any): string | undefined {
  const text: string | undefined = item.file?.text;
  const [from, to] = item.graphql ? ['http', 'graphql'] as const : ['graphql', 'http'] as const;
  if (!text || isFolder(item) || !new RegExp(`^${from}:`, 'm').test(text)) return text;
  const { body: _body, ...details } = readOne(item.file)![from]!;
  return updateFile(text, [[['info', 'type'], to], [[from], undefined], [[to], details]]);
}

/** Entries as they were in the file, with the fields that aren't shown, when one still has the same name and type */
const partsFor = (parts: ProjectPart[], source: ProjectPart[] = []): ProjectPart[] => {
  const left = [...source];
  return parts.map((part) => {
    const index = left.findIndex(({ name, type }) => name === part.name && type === part.type);
    const { disabled: _disabled, contentType: _contentType, ...rest } = index < 0 ? {} as Partial<ProjectPart> : left.splice(index, 1)[0];
    return { ...rest, ...part };
  });
};
const eachFile = (parts: ProjectPart[] = []) =>
  parts.flatMap(({ value, ...part }) => [value].flat().map((item) => [part.name, part.type, item, part.contentType, !!part.disabled]));

/** Lists what has to change in a request's file. Without a source, that is everything in it. `shared` are the checks of its folders and collection. */
function requestChanges(saved: any, path: string, source: ProjectRequest | undefined, shared: any[]): Change[] {
  const request = withFileParts(saved);
  const at = request.graphql ? 'graphql' : 'http';
  const details = source?.[at];
  const before = readRequest(path, source ?? ({ http: {} } as ProjectRequest));
  const settings = settingsOf(request);
  const [sending, sendingBefore] = [sendingOf(settings), sendingOf(before.requestSettings)];
  const headers: Record<string, string> = Object.fromEntries(
    Object.entries(request.headers ?? {}).map(([name, value]) => [name, String(Array.isArray(value) ? value[0] : value)])
  );
  if (settings.userAgent !== DEFAULT_SETTINGS.userAgent && !Object.keys(headers).some((name) => name.toLowerCase() === 'user-agent')) {
    headers['User-Agent'] = settings.userAgent;
  }
  const url: string = request.url ?? '';
  const savedBody: string = request.body ?? '';
  const body = ['GET', 'HEAD'].includes(request.method) && savedBody !== before.body ? '' : savedBody;
  const assertions = [...shared, ...(request.assertions ?? [])].map(toProjectAssertion).filter(({ expression }) => expression !== SIZE);

  // Entries that are switched off. Requests saved before they were kept don't say, so the file does.
  const off = (key: 'disabledParams' | 'disabledHeaders' | 'disabledForm'): Pair[] => request[key] ?? before[key];
  const offChanged = (key: Parameters<typeof off>[0]) => !same(off(key), before[key]);

  const changes: Change[] = [];
  const change = (changed: boolean, path: string[], value: unknown) => changed && changes.push([path, value]);

  change(!source || request.name !== before.name, ['info', 'name'], request.name);
  change(!source, ['info', 'type'], at);
  change((request.description || undefined) !== before.description, ['info', 'description'], request.description || undefined);
  change(request.method !== before.method, [at, 'method'], request.method);
  change(url !== before.url, [at, 'url'], url);
  if (url !== before.url || offChanged('disabledParams')) {
    const params = [
      ...(details?.params?.filter(({ type }) => type === 'path') ?? []),
      ...off('disabledParams').map((entry) => ({ ...entry, type: 'query' as const, disabled: true })),
      ...queryPairs(url).map(([name, value]) => ({ name, value, type: 'query' as const })),
    ];
    changes.push([[at, 'params'], params.length ? params : undefined]);
  }

  const sameParts = (parts?: ProjectPart[]) => !!parts === !!before.multipart && same(eachFile(parts), eachFile(before.multipart));
  // Left out with these methods, like a body
  const multipart: ProjectPart[] | undefined = ['GET', 'HEAD'].includes(request.method) && !sameParts(request.multipart) ? undefined : request.multipart;
  const partsChanged = !sameParts(multipart);
  const bodyChanged = body !== before.body || (!!body && contentTypeOf(headers) !== contentTypeOf(before.headers)) || offChanged('disabledForm') || partsChanged || !same(request.graphql, before.graphql);
  if (bodyChanged || !same(headers, before.headers) || offChanged('disabledHeaders')) {
    // The extension shows a content type that the body type already implies, so it isn't written
    const implied = details?.body && !enabled(details.headers).some(({ name }) => name.toLowerCase() === 'content-type');
    const impliedType = toBody(body, contentTypeOf(headers))?.type ?? '';
    const list: ProjectField[] = [
      ...Object.entries(headers)
        .filter(([name, value]) => !(implied && name.toLowerCase() === 'content-type' && value === CONTENT_TYPES[impliedType]))
        .map(([name, value]) => ({ ...details?.headers?.find((header) => header.name === name && !header.disabled), name, value })),
      ...off('disabledHeaders').map((entry) => ({ ...details?.headers?.find((header) => header.name === entry.name && header.disabled), ...entry, disabled: true })),
    ];
    change(!same(list, details?.headers ?? []), [at, 'headers'], list.length ? list : undefined);
  }
  const written = source?.http?.body;
  const fileBody: ProjectRequest['http']['body'] = multipart
    ? { type: 'multipart-form', data: partsFor(multipart, written?.type === 'multipart-form' ? written.data : []) }
    : toBody(body, contentTypeOf(headers)) ?? (off('disabledForm').length ? { type: 'form-urlencoded' as const, data: [] } : undefined);
  if (fileBody?.type === 'form-urlencoded') fileBody.data.push(...off('disabledForm').map((entry) => ({ ...entry, disabled: true })));
  change(bodyChanged, [at, 'body'], request.graphql ? { query: request.graphql.query, ...(request.graphql.variables.trim() && { variables: request.graphql.variables }) } : fileBody);
  change(!same(toAuth(request.auth), toAuth(before.auth)), [at, 'auth'], toAuth(request.auth));
  change(!same(assertions, before.assertions), ['runtime', 'assertions'], assertions.length ? assertions : undefined);
  change(!same(request.actions, before.actions), ['runtime', 'actions'], request.actions.length ? request.actions : undefined);
  for (const key of SENDING) change(sending[key] !== sendingBefore[key], ['settings', key], sending[key]);
  return changes;
}

/** What a request, folder or collection looks like without the credentials typed in it. The ones an imported file has itself stay. */
function withoutTyped(item: any): any {
  if (!isFolder(item)) {
    const source = item.file?.text && readOne(item.file);
    const inFile = source && readRequest(item.file.path, source);
    const blanked = withoutCredentials({ headers: item.headers ?? {}, auth: item.auth, disabledHeaders: item.disabledHeaders });
    if (inFile) {
      for (const [name, value] of Object.entries(item.headers ?? {})) if (inFile.headers[name] === value) blanked.headers[name] = value;
      if (same(toAuth(item.auth), toAuth(inFile.auth))) blanked.auth = item.auth;
      if (same(item.disabledHeaders, inFile.disabledHeaders)) blanked.disabledHeaders = item.disabledHeaders;
    }
    const safe = { ...item, ...blanked };
    return same(safe, { ...item, headers: item.headers ?? {} }) ? item : safe;
  }
  if (!item.defaults) return item;
  const inFile = defaultsInFile(item);
  const { auth, headers } = withoutCredentials(item.defaults);
  const defaults = {
    ...item.defaults,
    ...(auth && { auth: same(toAuth(item.defaults.auth), inFile.auth) ? item.defaults.auth : auth }),
    ...(headers && { headers: headers.map((header: ProjectField, i: number) => (inFile.headers?.some((own) => same(own, item.defaults.headers[i])) ? item.defaults.headers[i] : header)) }),
  };
  return same(defaults, item.defaults) ? item : { ...item, defaults };
}

/**
 * A copy to share, without the credentials typed in it, and the names of the requests and folders that had some. A
 * project that wasn't changed is exported unchanged.
 */
export function withoutTypedCredentials(collection: any): { collection: any; typed: string[] } {
  const typed: string[] = [];
  const check = (item: any) => {
    const safe = withoutTyped(item);
    if (safe !== item) typed.push(item.name);
    return safe;
  };
  const copy = check(collection);
  return { collection: changeItems(copy, (item) => [check(item)]), typed };
}

/** Moves the credentials typed in a collection to secret variables of it, so an export has their names */
export function withSecretVariables(collection: any): any {
  const variables: Variable[] = [...(collection.variables ?? [])];
  const keep = (owner: string, what: string, value?: string) => {
    if (!value || value.includes('{{')) return value;
    const existing = variables.find((variable) => variable.isSecret && variable.value === value);
    if (existing) return `{{${existing.key}}}`;
    const name = `${slug(owner)}-${what}`.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    let key = name;
    for (let count = 2; variables.some((variable) => variable.key === key); count++) key = `${name}_${count}`;
    variables.push({ key, value, enabled: true, isSecret: true });
    return `{{${key}}}`;
  };
  const inAuth = (owner: string, auth: any) => auth && {
    ...auth,
    ...(auth.type === 'bearer' && { token: keep(owner, 'token', auth.token) }),
    ...(auth.type === 'basic' && { password: keep(owner, 'password', auth.password) }),
    ...(auth.type === 'apikey' && { value: keep(owner, 'key', auth.value) }),
    ...(auth.type === 'oauth2' && auth.credentials && { credentials: { ...auth.credentials, clientSecret: keep(owner, 'client_secret', auth.credentials.clientSecret) } }),
  };
  const inList = (owner: string, list?: ProjectField[]) => list?.map((header) => (isCredentialHeader(header.name) ? { ...header, value: keep(owner, header.name, header.value) } : header));
  const change = (item: any): any => {
    if (withoutTyped(item) === item) return item;
    if (isFolder(item)) return { ...item, defaults: { ...item.defaults, ...(item.defaults.auth && { auth: inAuth(item.name, item.defaults.auth) }), ...(item.defaults.headers && { headers: inList(item.name, item.defaults.headers) }) } };
    return {
      ...item, auth: inAuth(item.name, item.auth), ...(item.disabledHeaders && { disabledHeaders: inList(item.name, item.disabledHeaders) }),
      headers: Object.fromEntries(Object.entries<string>(item.headers ?? {}).map(([name, value]) => [name, isCredentialHeader(name) ? keep(item.name, name, value) : value])),
    };
  };
  const changed = changeItems(change(collection), (item) => [change(item)]);
  return { ...changed, variables };
}

/** The folders that a request or folder is in from the closest one out, and then its collection */
export function parentsOf(collection: any, id?: string): any[] {
  const wayTo = (node: any): any[] | null => {
    if ([...requestsIn(node), ...foldersIn(node)].some((item) => item.id === id)) return [node];
    for (const folder of foldersIn(node)) {
      const way = wayTo(folder);
      if (way) return [...way, node];
    }
    return null;
  };
  return wayTo(collection) ?? [collection];
}
/** Those, with the auth that each of them sets */
export const authSources = (collection: any, requestId?: string): { id: string; name: string; auth?: Exclude<ProjectAuth, 'inherit'> }[] =>
  parentsOf(collection, requestId).map((node) => {
    const auth = toAuth(defaultsOf(node).auth);
    return { id: node.id, name: node.name, ...(auth && auth !== 'inherit' && { auth }) };
  });
export interface AuthUse { id: string; name: string; method?: string; count: number; type: string; /** The folder that sets it, when that is another one */ from?: string }
/** Which requests use the auth of a collection or folder, by what is directly in it, and what the others use */
export function authUses(collection: any, node: any): { using: AuthUse[]; others: AuthUse[] } {
  const using: AuthUse[] = [];
  const others: AuthUse[] = [];
  const typeOf = (auth: ReturnType<typeof toAuth>) => (typeof auth === 'object' ? auth.type : 'none');
  const place = (request: any, top?: any) => {
    const source = request.auth?.type === 'inherit' ? authSources(collection, request.id).find(({ auth }) => auth) : undefined;
    const isHere = source?.id === node.id;
    // What a folder decides for its requests is one line
    const folder = isHere ? top : source && top?.id === source.id ? top : undefined;
    const list = isHere ? using : others;
    const known = folder && list.find(({ id }) => id === folder.id);
    if (known) known.count++;
    else list.push({ ...(folder ? { id: folder.id, name: folder.name } : { id: request.id, name: request.name, method: request.method }), count: 1, type: typeOf(source ? source.auth : toAuth(request.auth)), ...(source && !isHere && !folder && { from: source.name }) });
  };
  requestsIn(node).forEach((request) => place(request));
  foldersIn(node).forEach((folder) => allRequests(folder).forEach((request) => place(request, folder)));
  return { using, others };
}
/** A request with what its folders and collection give it written out, for a client that has neither */
export function withInherited<T extends RequestData>(request: T, collection: any, requestId?: string): T {
  if (!collection) return request;
  const headers = parentsOf(collection, requestId).reverse().flatMap((node) => enabled(defaultsOf(node).headers));
  const own = new Set(Object.keys(request.headers).map((name) => name.toLowerCase()));
  const auth = request.auth.type === 'inherit' ? authSources(collection, requestId).find((source) => source.auth)?.auth ?? { type: 'none' } : request.auth;
  return { ...request, auth, headers: { ...Object.fromEntries(headers.filter(({ name }) => name && !own.has(name.toLowerCase())).map(({ name, value }) => [name, value])), ...request.headers } };
}

const bySeq = (a: { seq?: number; path: string }, b: { seq?: number; path: string }): number =>
  (a.seq ?? Infinity) - (b.seq ?? Infinity) || (a.path < b.path ? -1 : 1) || 0;

/** Numbers items in the order they are in. Files that already sort that way keep their numbers. */
function numberItems(items: { path?: string; seq?: number }[]): (number | undefined)[] {
  const inOrder = items.every((item, i) => item.path && (i === 0 || bySeq(items[i - 1] as { path: string }, item as { path: string }) < 0));
  if (inOrder) return items.map(({ seq }) => seq);
  let previous = 0;
  return items.map(({ seq }) => (previous = seq !== undefined && seq > previous ? seq : previous + 1));
}

export interface CollectionFiles {
  files: Record<string, string>;
  /** Request id to file */
  paths: Map<string, string>;
  /** File name of the environment in use, unless the collection uses nothing from it */
  environment?: string;
  /** Values of that environment's secret variables, which are not in the files */
  secrets: Record<string, string>;
  /** Values of the secret variables of folders, by the path of their file */
  folderSecrets: Record<string, Record<string, string>>;
  /** What the format can't hold */
  leftOut: string[];
}

/**
 * Writes a collection as project files. `inUse` is the name of the environment to run with. Environments the
 * collection shares with others are included, unless the workspace they belong to is written too.
 */
export function collectionToFiles(collection: any, environments: Environment[] = [], inUse?: string, withShared = true): CollectionFiles {
  const files: Record<string, string> = { ...collection.otherFiles };
  const paths = new Map<string, string>();
  const leftOut: string[] = [];
  const folderSecrets: Record<string, Record<string, string>> = {};
  const moved = new Map<string, string>();

  const own = environments.filter(({ project }) => project === collection.id);
  const taken = new Set(
    ['opencollection.yml', 'environments', ...Object.keys(files), ...own.map(({ file }) => file?.path ?? '')].map((path) => path.toLowerCase())
  );
  const claim = (folder: string, name: string, extension: string): string => {
    for (let count = 1; ; count++) {
      const path = `${folder}${name}${count > 1 ? `-${count}` : ''}${extension}`;
      if (taken.has(path.toLowerCase())) continue;
      taken.add(path.toLowerCase());
      return path;
    }
  };

  const originals: Record<string, string> = { 'opencollection.yml': 'opencollection: "1.0.0"\n', ...collection.otherFiles };
  const addOriginals = (items: any[]) => items.forEach((item) => item.file?.text && (originals[item.file.path] = textFor(item)!));
  const visit = (node: any) => {
    addOriginals([...requestsIn(node), ...foldersIn(node)]);
    foldersIn(node).forEach(visit);
  };
  visit(collection);
  addOriginals([collection, ...own]);
  const source = readProject(originals);

  const variables: Variable[] = collection.variables ?? [];

  const write = (path: string, text: string | undefined, changes: Change[]) => {
    if (text || changes.length) files[path] = changes.length ? updateFile(text ?? '', changes) : text!;
  };

  write('opencollection.yml', collection.file?.text ?? 'opencollection: "1.0.0"\n', [
    ...(collection.name === source.collection.info?.name ? [] : [[['info', 'name'], collection.name] as Change]),
    ...((collection.description || undefined) === (source.collection.docs || undefined) || typeof source.collection.docs === 'object'
      ? []
      : [[['docs'], collection.description || undefined] as Change]),
    ...defaultChanges(collection, source.collection.request),
  ]);

  const writeItems = (node: any, folder: string, around: any[]) => {
    const shared = [...around, ...(node.assertions ?? [])];
    // Items from a file choose their name first, so a new one can't take it
    const byFile = (items: any[]) => [...items].sort((a, b) => Number(!a.file) - Number(!b.file));

    const requests = requestsIn(node);
    const requestPaths = new Map<any, string>();
    for (const request of byFile(requests)) {
      const path = claim(folder, request.file ? nameOf(request.file.path) : slug(request.name ?? ''), '.yml');
      requestPaths.set(request, path);
      paths.set(request.id, path);
      if (request.file && (request.file.path === path || !moved.has(request.file.path))) moved.set(request.file.path, path);
    }
    const requestSeq = numberItems(requests.map(({ file }) => ({ path: file?.path, seq: file && source.requests.get(file.path)?.info?.seq })));
    requests.forEach((request, i) => {
      const path = requestPaths.get(request)!;
      const original = request.file && source.requests.get(request.file.path);
      const changes = requestChanges(request, path, original, shared);
      if (requestSeq[i] !== original?.info?.seq) changes.splice(original ? changes.length : 2, 0, [['info', 'seq'], requestSeq[i]]);
      write(path, textFor(request), changes);
      if ([...shared, ...(request.assertions ?? [])].some((assertion) => toProjectAssertion(assertion).expression === SIZE)) {
        leftOut.push(`${request.name}: the check on response size`);
      }
      if (request.extracts?.some(({ type }: any) => type === 'regex')) leftOut.push(`${request.name}: a variable extracted with a regular expression`);
      const sentFiles = eachFile(request.multipart).flatMap(([, type, name]) => (type === 'file' && name ? [name] : []));
      if (sentFiles.length && !request.file?.text) leftOut.push(`${request.name}: the content of ${sentFiles.join(', ')}. Put it in the project folder`);
    });

    const folders = foldersIn(node);
    const folderPaths = new Map<any, string>();
    for (const child of byFile(folders)) {
      folderPaths.set(child, `${claim(folder, child.file ? nameOf(folderOf(child.file.path)) : slug(child.name ?? ''), '')}/`);
    }
    const original = ({ file }: any): ProjectFolder | undefined => file && source.folders.get(file.path);
    const folderSeq = numberItems(folders.map((child) => ({ path: child.file?.path, seq: original(child)?.info?.seq })));
    folders.forEach((child, i) => {
      const path = `${folderPaths.get(child)}folder.yml`;
      taken.add(path.toLowerCase());
      const info = original(child)?.info;
      const changes: Change[] = [];
      if (child.name !== (info?.name ?? (child.file && nameOf(folderOf(child.file.path))))) changes.push([['info', 'name'], child.name]);
      if ((child.description || undefined) !== textOf(info?.description)) changes.push([['info', 'description'], child.description || undefined]);
      if (folderSeq[i] !== info?.seq) changes.push([['info', 'seq'], folderSeq[i]]);
      changes.push(...defaultChanges(child, original(child)?.request));
      const own = secretsIn(child.variables ?? []);
      if (Object.keys(own).length) folderSecrets[path] = own;
      if (changes.length && !child.file?.text) changes.push([['info', 'type'], 'folder']);
      write(path, child.file?.text, changes);
      writeItems(child, folderPaths.get(child)!, shared);
    });
  };
  writeItems(collection, '', []);

  // Suites name requests by path, so they follow a request that was moved to another folder. A copy of it doesn't count.
  for (const [path, { steps }] of source.suites) {
    const changes = steps.flatMap(({ request }, i): Change[] =>
      (moved.get(request) ?? request) === request ? [] : [[['steps', i, 'request'], moved.get(request)]]
    );
    if (changes.length) files[path] = updateFile(files[path], changes);
  }

  let environment: string | undefined;
  const secrets: Record<string, string> = {};
  const contents = Object.values(files).join('\n');
  const named = new Set([...source.suites.values()].map((suite) => suite.environment));
  const defined = new Set(variables.filter(({ enabled }) => enabled !== false).map(({ key }) => key));
  for (const item of environments) {
    const isOwn = item.project === collection.id;
    if (!isOwn && (item.project || !withShared)) continue;
    let list = item.variables;
    if (!isOwn) {
      // Shared by the workspace, so the collection's own values come first. Only what it uses is written, so
      // nothing unrelated leaves the extension.
      list = list.filter(({ key }) => !defined.has(key));
      let text = contents;
      const used = new Set<Variable>();
      for (let size = -1; size !== used.size; ) {
        size = used.size;
        for (const variable of list) {
          if (variable.enabled !== false && !used.has(variable) && text.includes(`{{${variable.key}}}`)) {
            used.add(variable);
            text += variable.isSecret ? '' : variable.value;
          }
        }
      }
      list = list.filter((variable) => used.has(variable));
      // A suite can name one that has nothing it needs
      if (!list.length && !named.has(slug(item.name))) continue;
    }
    const path = isOwn && item.file ? item.file.path : claim('environments/', slug(item.name), '.yml');
    const original = isOwn ? source.environments.get(nameOf(path)) : undefined;
    write(path, original && item.file!.text, [
      ...(original ? [] : [[['name'], nameOf(path)] as Change]),
      ...variableChange(['variables'], list, original?.variables),
    ]);
    if (item.name === inUse) {
      environment = nameOf(path);
      Object.assign(secrets, secretsIn(list));
    }
  }
  return { files, paths, environment, secrets, folderSecrets, leftOut };
}

/** Reads project files into a collection and its environments. Files it can't show are kept for the next export. */
export function filesToCollection(files: Record<string, string>, newId: () => string): { collection: Collection; environments: Environment[]; notShown: string[] } {
  const project = readProject(files);
  if (Array.isArray((project.collection as any).items)) throw new FormatError('A collection in one single file can\'t be imported yet');
  const notShown = [...project.problems].map(([path, problem]) => `${path}: ${problem}`);
  const otherFiles = { ...files };
  const take = (path: string) => {
    delete otherFiles[path];
    return { path, text: files[path] ?? '' };
  };

  const id = newId();
  const now = Date.now();
  const requests: { path: string; seq?: number; item: any }[] = [];
  for (const [path, data] of project.requests) {
    try {
      const type = data.info?.type ?? 'http';
      const details = type === 'http' || type === 'graphql' ? data[type] : undefined;
      if (!details) throw new FormatError('only http and graphql requests are supported');
      if (typeof details.url !== 'string' || typeof (details.method ?? (data.graphql && 'POST')) !== 'string') throw new FormatError('it has no url or method');
      if (Array.isArray(data.graphql?.body)) throw new FormatError('it has several versions of its query');
      const item = { id: newId(), ...readRequest(path, data), createdAt: now, updatedAt: now };
      requests.push({ path, seq: data.info?.seq, item: { ...item, file: take(path) } });
    } catch (error) {
      notShown.push(`${path}: ${(error as Error).message}`);
    }
  }

  const folderPaths = new Set<string>();
  for (const path of [...requests.map((request) => request.path), ...project.folders.keys()]) {
    for (let folder = folderOf(path); folder; folder = folderOf(folder.slice(0, -1))) folderPaths.add(folder);
  }
  const contentsOf = (parent: string): { requests: any[]; folders: any[] } => ({
    requests: requests.filter(({ path }) => folderOf(path) === parent).sort(bySeq).map(({ item }) => item),
    folders: [...folderPaths]
      .filter((folder) => folderOf(folder.slice(0, -1)) === parent)
      .map((folder) => ({ folder, path: `${folder}folder.yml`, seq: project.folders.get(`${folder}folder.yml`)?.info?.seq }))
      .sort(bySeq)
      .map(({ folder, path }) => {
        const children = contentsOf(folder);
        const info = project.folders.get(path)?.info;
        return { id: newId(), type: 'folder', name: info?.name ?? nameOf(folder), description: textOf(info?.description), requests: [...children.requests, ...children.folders], folders: [], file: take(path) };
      }),
  });

  const { info, docs, request } = project.collection;
  const name = info?.name ?? 'Imported project';
  const environments = [...project.environments].map(([file, { variables }]): Environment => ({
    name: `${name} / ${file}`,
    variables: readVariables(variables),
    project: id,
    file: take(`environments/${file}.yml`),
  }));
  const collection = {
    id,
    name,
    description: textOf(docs),
    ...contentsOf(''),
    variables: readVariables(request?.variables),
    file: take('opencollection.yml'),
    otherFiles,
    createdAt: now,
    updatedAt: now,
  };
  return { collection, environments, notShown };
}
