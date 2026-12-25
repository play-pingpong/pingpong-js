import { FormatError, readProject, updateFile } from '@pingpong-js/core';
import type { Collection, ProjectAuth, ProjectField, ProjectFolder, ProjectRequest, ProjectVariable } from '@pingpong-js/core';
import type { Environment } from '../hooks/useEnvironments';
import type { RequestData } from './draft';
import { SIZE, bodyExpression, toProjectAssertion } from './assertions';
import { withoutCredentials } from './backup';

// Converts collections to PingPong project files and back (see /format in the repository). Runs use the same
// files as exports, so a request does here exactly what it does in every other client.

export const DEFAULT_SETTINGS: NonNullable<RequestData['requestSettings']> = {
  userAgent: 'Mozilla/5.0 (PingPong API Client)',
  followRedirects: true,
  httpVersion: '1.1',
  timeout: 30000,
  autoSaveHistory: true,
};

type Change = Parameters<typeof updateFile>[1][number];
type Variable = Environment['variables'][number];
type Pair = { name: string; value: string };

// A folder's `requests` can hold folders too, because that's how the sidebar nests them
export const isFolder = (item: any): boolean => item.type === 'folder' || Array.isArray(item.requests);
export const requestsIn = (node: any): any[] => (node.requests ?? []).filter((item: any) => !isFolder(item));
export const foldersIn = (node: any): any[] => [...(node.requests ?? []).filter(isFolder), ...(node.folders ?? [])];
/** Every request in a collection or folder, in the order they run */
export const allRequests = (node: any): any[] => [...requestsIn(node), ...foldersIn(node).flatMap(allRequests)];

const allFolders = (node: any): any[] => foldersIn(node).flatMap((folder) => [folder, ...allFolders(folder)]);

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

/** What the extension shows for a request file */
function readRequest(path: string, { info, http, runtime, settings }: ProjectRequest) {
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
    auth: (http.auth === 'inherit' ? { type: 'inherit' } : http.auth ?? { type: 'none' }) as RequestData['auth'],
    assertions: runtime?.assertions ?? [],
    // shortcut: a timeout or redirect setting inherited from a folder shows as the default here but still applies; show it once folder settings can be edited
    requestSettings: {
      ...DEFAULT_SETTINGS,
      ...(typeof settings?.timeout === 'number' && { timeout: settings.timeout }),
      ...(typeof settings?.followRedirects === 'boolean' && { followRedirects: settings.followRedirects }),
    },
  };
}

/** Lists what has to change in a request's file. Without a source, that is everything in it. */
function requestChanges(request: any, path: string, source: ProjectRequest | undefined, collection: any): Change[] {
  const before = readRequest(path, source ?? ({ http: {} } as ProjectRequest));
  const settings = { ...DEFAULT_SETTINGS, ...request.requestSettings };
  const headers: Record<string, string> = Object.fromEntries(
    Object.entries(request.headers ?? {}).map(([name, value]) => [name, String(Array.isArray(value) ? value[0] : value)])
  );
  if (settings.userAgent !== DEFAULT_SETTINGS.userAgent && !Object.keys(headers).some((name) => name.toLowerCase() === 'user-agent')) {
    headers['User-Agent'] = settings.userAgent;
  }
  const url: string = request.url ?? '';
  const savedBody: string = request.body ?? '';
  const body = ['GET', 'HEAD'].includes(request.method) && savedBody !== before.body ? '' : savedBody;
  const assertions = [...(collection.assertions ?? []), ...(request.assertions ?? [])].map(toProjectAssertion).filter(({ expression }) => expression !== SIZE);

  // Entries that are switched off. Requests saved before they were kept don't say, so the file does.
  const off = (key: 'disabledParams' | 'disabledHeaders' | 'disabledForm'): Pair[] => request[key] ?? before[key];
  const offChanged = (key: Parameters<typeof off>[0]) => !same(off(key), before[key]);

  const changes: Change[] = [];
  const change = (changed: boolean, path: string[], value: unknown) => changed && changes.push([path, value]);

  change(!source || request.name !== before.name, ['info', 'name'], request.name);
  change(!source, ['info', 'type'], 'http');
  change((request.description || undefined) !== before.description, ['info', 'description'], request.description || undefined);
  change(request.method !== before.method, ['http', 'method'], request.method);
  change(url !== before.url, ['http', 'url'], url);
  if (url !== before.url || offChanged('disabledParams')) {
    const params = [
      ...(source?.http.params?.filter(({ type }) => type === 'path') ?? []),
      ...off('disabledParams').map((entry) => ({ ...entry, type: 'query' as const, disabled: true })),
      ...queryPairs(url).map(([name, value]) => ({ name, value, type: 'query' as const })),
    ];
    changes.push([['http', 'params'], params.length ? params : undefined]);
  }

  const bodyChanged = body !== before.body || (!!body && contentTypeOf(headers) !== contentTypeOf(before.headers)) || offChanged('disabledForm');
  if (bodyChanged || !same(headers, before.headers) || offChanged('disabledHeaders')) {
    // The extension shows a content type that the body type already implies, so it isn't written
    const implied = source?.http.body && !enabled(source.http.headers).some(({ name }) => name.toLowerCase() === 'content-type');
    const impliedType = toBody(body, contentTypeOf(headers))?.type ?? '';
    const list: ProjectField[] = [
      ...Object.entries(headers)
        .filter(([name, value]) => !(implied && name.toLowerCase() === 'content-type' && value === CONTENT_TYPES[impliedType]))
        .map(([name, value]) => ({ ...source?.http.headers?.find((header) => header.name === name && !header.disabled), name, value })),
      ...off('disabledHeaders').map((entry) => ({ ...source?.http.headers?.find((header) => header.name === entry.name && header.disabled), ...entry, disabled: true })),
    ];
    change(!same(list, source?.http.headers ?? []), ['http', 'headers'], list.length ? list : undefined);
  }
  const fileBody = toBody(body, contentTypeOf(headers)) ?? (off('disabledForm').length ? { type: 'form-urlencoded' as const, data: [] } : undefined);
  if (fileBody?.type === 'form-urlencoded') fileBody.data.push(...off('disabledForm').map((entry) => ({ ...entry, disabled: true })));
  change(bodyChanged, ['http', 'body'], fileBody);
  change(!same(toAuth(request.auth), toAuth(before.auth)), ['http', 'auth'], toAuth(request.auth));
  change(!same(assertions, before.assertions), ['runtime', 'assertions'], assertions.length ? assertions : undefined);
  if (!source) {
    const actions = (request.extracts ?? []).filter(({ type }: any) => type !== 'regex').map(({ name, path, type }: any) => ({
      type: 'set-variable',
      phase: 'after-response',
      selector: { expression: type === 'header' ? `res.headers['${path.toLowerCase()}']` : bodyExpression(path), method: 'jsonq' },
      variable: { name, scope: 'runtime' },
    }));
    change(actions.length > 0, ['runtime', 'actions'], actions);
  }
  change(settings.timeout !== before.requestSettings.timeout, ['settings', 'timeout'], settings.timeout);
  change(settings.followRedirects !== before.requestSettings.followRedirects, ['settings', 'followRedirects'], settings.followRedirects);
  return changes;
}

/**
 * A copy to share, without the credentials typed in its requests, and the names of the requests that had some. The
 * ones an imported file has itself stay, so a project that wasn't changed is exported unchanged.
 */
export function withoutTypedCredentials(collection: any): { collection: any; typed: string[] } {
  const typed: string[] = [];
  const copy = changeItems(collection, (item) => {
    if (isFolder(item)) return [item];
    const { path, text } = item.file ?? {};
    const source = text && readProject({ 'opencollection.yml': 'opencollection: "1.0.0"', [path]: text }).requests.get(path);
    const inFile = source && readRequest(path, source);
    const blanked = withoutCredentials({ headers: item.headers ?? {}, auth: item.auth, disabledHeaders: item.disabledHeaders });
    if (inFile) {
      for (const [name, value] of Object.entries(item.headers ?? {})) if (inFile.headers[name] === value) blanked.headers[name] = value;
      if (same(toAuth(item.auth), toAuth(inFile.auth))) blanked.auth = item.auth;
      if (same(item.disabledHeaders, inFile.disabledHeaders)) blanked.disabledHeaders = item.disabledHeaders;
    }
    const safe = { ...item, ...blanked };
    if (same(safe, { ...item, headers: item.headers ?? {} })) return [item];
    typed.push(item.name);
    return [safe];
  });
  return { collection: copy, typed };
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
  const addOriginals = (items: any[]) => items.forEach(({ file }) => file?.text && (originals[file.path] = file.text));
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
    ...variableChange(['request', 'variables'], variables, source.collection.request?.variables),
  ]);

  const writeItems = (node: any, folder: string) => {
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
      const changes = requestChanges(request, path, original, collection);
      if (requestSeq[i] !== original?.info?.seq) changes.splice(original ? changes.length : 2, 0, [['info', 'seq'], requestSeq[i]]);
      write(path, request.file?.text, changes);
      if ([...(collection.assertions ?? []), ...(request.assertions ?? [])].some((assertion) => toProjectAssertion(assertion).expression === SIZE)) {
        leftOut.push(`${request.name}: the check on response size`);
      }
      if (request.extracts?.some(({ type }: any) => type === 'regex')) leftOut.push(`${request.name}: a variable extracted with a regular expression`);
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
      if (changes.length && !child.file?.text) changes.push([['info', 'type'], 'folder']);
      write(path, child.file?.text, changes);
      writeItems(child, folderPaths.get(child)!);
    });
  };
  writeItems(collection, '');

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
      if (!list.length) continue;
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
  return { files, paths, environment, secrets, leftOut };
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
      if (!data.http || (data.info?.type ?? 'http') !== 'http') throw new FormatError('only http requests are supported');
      if (typeof data.http.url !== 'string' || typeof data.http.method !== 'string') throw new FormatError('it has no url or method');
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
