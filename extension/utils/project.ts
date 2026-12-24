import { FormatError, readProject, updateFile } from '@pingpong-js/core';
import type { Collection, ProjectAuth, ProjectField, ProjectFolder, ProjectRequest, ProjectVariable } from '@pingpong-js/core';
import type { Environment } from '../hooks/useEnvironments';
import type { RequestData } from '../pages/App';
import { SIZE, bodyExpression, toProjectAssertion } from './assertions';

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

// A folder's `requests` can hold folders too, because that's how the sidebar nests them
const isFolder = (item: any): boolean => item.type === 'folder' || Array.isArray(item.requests);
export const requestsIn = (node: any): any[] => (node.requests ?? []).filter((item: any) => !isFolder(item));
export const foldersIn = (node: any): any[] => [...(node.requests ?? []).filter(isFolder), ...(node.folders ?? [])];
/** Every request in a collection or folder, in the order they run */
export const allRequests = (node: any): any[] => [...requestsIn(node), ...foldersIn(node).flatMap(allRequests)];

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const textOf = (value: unknown): string | undefined => (typeof value === 'string' && value ? value : undefined);
const folderOf = (path: string): string => path.slice(0, path.lastIndexOf('/') + 1);
const nameOf = (path: string): string => path.replace(/\/$/, '').split('/').pop()!.replace(/\.yml$/, '');
const enabled = <T extends { disabled?: boolean }>(list: T[] = []): T[] => list.filter((entry) => !entry.disabled);
export const slug = (name: string): string =>
  name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 60).replace(/^-+|-+$/g, '') || 'untitled';

/** Name and value of each query parameter, exactly as written in the url */
const queryPairs = (url: string): [string, string][] =>
  (/\?([^#]*)/.exec(url)?.[1] ?? '').split('&').filter(Boolean).map((pair) => {
    const [name, ...value] = pair.split('=');
    return [name, value.join('=')];
  });

const encodeForm = (fields: [string, string][]): string =>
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

const readVariables = (list: ProjectVariable[] = []): Variable[] =>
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
function requestChanges(request: any, path: string, source: ProjectRequest | undefined, collection: any, fill: (text: string) => string): Change[] {
  const before = readRequest(path, source ?? ({ http: {} } as ProjectRequest));
  const settings = { ...DEFAULT_SETTINGS, ...request.requestSettings };
  const headers: Record<string, string> = Object.fromEntries(
    Object.entries(request.headers ?? {}).map(([name, value]) => [name, fill(String(Array.isArray(value) ? value[0] : value))])
  );
  if (settings.userAgent !== DEFAULT_SETTINGS.userAgent && !Object.keys(headers).some((name) => name.toLowerCase() === 'user-agent')) {
    headers['User-Agent'] = settings.userAgent;
  }
  const url = fill(request.url ?? '');
  const savedBody = fill(request.body ?? '');
  const body = ['GET', 'HEAD'].includes(request.method) && savedBody !== before.body ? '' : savedBody;
  const assertions = [...(collection.assertions ?? []), ...(request.assertions ?? [])].map(toProjectAssertion).filter(({ expression }) => expression !== SIZE);

  const changes: Change[] = [];
  const change = (changed: boolean, path: string[], value: unknown) => changed && changes.push([path, value]);

  change(!source || request.name !== before.name, ['info', 'name'], request.name);
  change(!source, ['info', 'type'], 'http');
  change((request.description || undefined) !== before.description, ['info', 'description'], request.description || undefined);
  change(request.method !== before.method, ['http', 'method'], request.method);
  if (url !== before.url) {
    const kept = source?.http.params?.filter(({ type, disabled }) => type === 'path' || disabled) ?? [];
    const params = [...kept, ...queryPairs(url).map(([name, value]) => ({ name, value, type: 'query' as const }))];
    changes.push([['http', 'url'], url], [['http', 'params'], params.length ? params : undefined]);
  }

  const bodyChanged = body !== before.body || (!!body && contentTypeOf(headers) !== contentTypeOf(before.headers));
  if (bodyChanged || !same(headers, before.headers)) {
    // The extension shows a content type that the body type already implies, so it isn't written
    const implied = source?.http.body && !enabled(source.http.headers).some(({ name }) => name.toLowerCase() === 'content-type');
    const impliedType = toBody(body, contentTypeOf(headers))?.type ?? '';
    const list: ProjectField[] = [
      ...Object.entries(headers)
        .filter(([name, value]) => !(implied && name.toLowerCase() === 'content-type' && value === CONTENT_TYPES[impliedType]))
        .map(([name, value]) => ({ ...source?.http.headers?.find((header) => header.name === name && !header.disabled), name, value })),
      ...(source?.http.headers?.filter(({ disabled }) => disabled) ?? []),
    ];
    change(!same(list, source?.http.headers ?? []), ['http', 'headers'], list.length ? list : undefined);
  }
  change(bodyChanged, ['http', 'body'], toBody(body, contentTypeOf(headers)));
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

/** Writes a collection as project files. `inUse` is the name of the environment to run with. */
export function collectionToFiles(collection: any, environments: Environment[] = [], inUse?: string): CollectionFiles {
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
  const names = new Set([...variables, ...environments.flatMap((environment) => environment.variables)].map(({ key }) => key));
  // Collections made in the extension could also use ${name} and $name
  const fill = (text: string) =>
    text.replace(/\$\{(\w+)\}|\$(\w+)/g, (match, braced, plain) => (names.has(braced ?? plain) ? `{{${braced ?? plain}}}` : match));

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
      const changes = requestChanges(request, path, original, collection, original ? (text) => text : fill);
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
  for (const item of environments) {
    const isOwn = item.project === collection.id;
    if (item.project && !isOwn && item.name !== inUse) continue;
    let list = item.variables;
    if (!isOwn) {
      // Someone else's environment: only what the collection uses, so nothing unrelated leaves the extension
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
      list.filter(({ isSecret, enabled }) => isSecret && enabled !== false).forEach(({ key, value }) => { if (value) secrets[key] = value; });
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

/** What the request editor needs to show a saved request */
export function toRequestData(request: any): RequestData {
  return {
    method: request.method || 'GET',
    url: request.url || '',
    headers: Object.fromEntries(Object.entries(request.headers ?? {}).map(([name, value]) => [name, String(Array.isArray(value) ? value[0] : value)])),
    params: queryParams(request.url || ''),
    auth: request.auth ?? { type: 'none' },
    body: request.body || '',
    requestSettings: { ...DEFAULT_SETTINGS, ...request.requestSettings },
    assertions: (request.assertions ?? []).map(toProjectAssertion),
  };
}

const decode = (text: string): string => {
  try {
    return decodeURIComponent(text.replace(/\+/g, ' '));
  } catch {
    return text;
  }
};

/** The query as the Parameters section shows it: repeated names share one entry, separated by commas */
export function queryParams(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  for (const [name, value] of queryPairs(url).map((pair) => pair.map(decode))) {
    params[name] = name in params ? `${params[name]},${value}` : value;
  }
  return params;
}

/** Replaces the query of a url. Variables and the rest of the url stay as they are. */
export function withQuery(url: string, params: Record<string, string>): string {
  const [, base, hash = ''] = /^([^?#]*)(?:\?[^#]*)?(#.*)?$/.exec(url) ?? ['', url];
  const query = encodeForm(Object.entries(params).flatMap(([name, value]) => value.split(',').map((part): [string, string] => [name, part.trim()])));
  return base + (query && `?${query}`) + hash;
}

export const formFields = (body: string): Record<string, string> => Object.fromEntries(new URLSearchParams(body));
export const formBody = (fields: Record<string, string>): string => encodeForm(Object.entries(fields));
