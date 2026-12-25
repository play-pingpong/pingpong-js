import type { Collection } from '@pingpong-js/core';
import { v4 as uuidv4 } from 'uuid';
import type { Environment } from '../hooks/useEnvironments';
import { SIZE, toProjectAssertion } from './assertions';
import { isCredentialHeader } from './backup';
import { CollectionImportExport } from './collectionImportExport';
import { toDraft, toRequest } from './draft';
import { allFolders, allRequests, defaultsOf, filesToCollection, foldersIn, isFolder, requestsIn, slug } from './project';
import { unzipProject } from './projectZip';
import { suitesOf } from './suites';

export interface Incoming {
  kind: 'PingPong or OpenCollection project' | 'Postman collection' | 'PingPong collection';
  collection: Collection;
  environments: Environment[];
  /** What has no place here, and isn't imported */
  leftOut: string[];
  /** Files that can't be shown here, but stay in the project */
  notShown: string[];
}

/** Reads a file without adding anything. Throws when there is no collection in it. */
export async function readIncoming(file: File, environments: Environment[]): Promise<Incoming> {
  if (/\.zip$/i.test(file.name)) {
    const files = unzipProject(new Uint8Array(await file.arrayBuffer()));
    if (files['workspace.yml']) throw new Error('it has a whole workspace. Use Import a workspace in the workspace menu.');
    return { kind: 'PingPong or OpenCollection project', leftOut: [], ...filesToCollection(files, uuidv4) };
  }
  const text = await file.text();
  const { collection, leftOut } = CollectionImportExport.importFromJSON(text, environments);
  const { workspace: _workspace, ...own } = collection as any;
  return { kind: JSON.parse(text).info ? 'Postman collection' : 'PingPong collection', collection: own, environments: [], leftOut, notShown: [] };
}

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const plural = (count: number, one: string): string => `${count} ${one}${count === 1 ? '' : 's'}`;
const AUTH_NAMES: Record<string, string> = { basic: 'Basic auth', bearer: 'Bearer token', apikey: 'API key', oauth2: 'OAuth 2.0' };
/** What is in a file: what it is, and more about it */
export function contentsOf({ collection, environments }: Incoming): [string, string?][] {
  const [requests, folders] = [allRequests(collection).length, allFolders(collection)];
  const variables = [collection, ...folders].flatMap((node) => defaultsOf(node).variables);
  const secrets = variables.filter(({ isSecret }) => isSecret).length;
  const auths = [collection, ...folders].map((node, index) => [defaultsOf(node).auth.type, index ? node.name : 'the collection']).filter(([type]) => AUTH_NAMES[type]);
  const suites = [...suitesOf(collection).values()].map(({ info }) => info.info.name);
  return [
    [`${plural(requests, 'request')}${folders.length ? ` in ${plural(folders.length, 'folder')}` : ''}`],
    ...(variables.length ? [[plural(variables.length, 'variable'), secrets ? `${secrets} ${secrets === 1 ? 'is' : 'are'} secret` : undefined] as [string, string?]] : []),
    ...(auths.length ? [['Auth', auths.map(([type, owner]) => `${AUTH_NAMES[type]} for ${owner}`).join(', ')] as [string, string]] : []),
    ...(suites.length ? [[plural(suites.length, 'suite'), suites.join(', ')] as [string, string]] : []),
    ...(environments.length ? [[plural(environments.length, 'environment'), environments.map(({ name }) => name.split(' / ').pop()).join(', ')] as [string, string]] : []),
  ];
}

type Variables = Environment['variables'];
/** A file only names secret variables, so those that are here keep their value */
const withValuesOf = (next: Variables, old: Variables = []): Variables =>
  next.map((variable) => (variable.isSecret && !variable.value ? { ...variable, value: old.find(({ key }) => key === variable.key)?.value ?? '' } : variable));

/** The same for credentials that were typed here, which a file doesn't have */
function withCredentialsOf(next: any, old: any): any {
  if (!next || !old || next.type !== old.type) return next;
  const kept = Object.fromEntries((['token', 'password', 'value'] as const).filter((key) => next[key] === '' && old[key]).map((key) => [key, old[key]]));
  const secret = next.credentials && !next.credentials.clientSecret && old.credentials?.clientSecret;
  return { ...next, ...kept, ...(secret && { credentials: { ...next.credentials, clientSecret: secret } }) };
}
const withHeadersOf = (next: Record<string, any> = {}, old: Record<string, any> = {}): Record<string, any> =>
  Object.fromEntries(Object.entries(next).map(([name, value]) => [name, value === '' && isCredentialHeader(name) ? old[name] ?? '' : value]));

const defined = (item: any): any => Object.fromEntries(Object.entries(item).filter(([, value]) => value !== undefined));
/** `isWhole` when the file has everything there is to a request. Postman's has no checks and saved values, so those stay. */
function withRequest(old: any, next: any, isWhole: boolean): any {
  const { assertions = [], actions, extracts, file } = old;
  // The format has no check on the size
  const sizes = assertions.map(toProjectAssertion).filter(({ expression }: { expression: string }) => expression === SIZE);
  return {
    ...(isWhole ? { ...next, assertions: [...(next.assertions ?? []), ...sizes] } : { ...old, ...defined(next), ...defined({ assertions, actions, extracts }), file }),
    id: old.id, createdAt: old.createdAt, auth: withCredentialsOf(next.auth, old.auth), headers: withHeadersOf(next.headers, old.headers),
  };
}

export interface Update { collection: any; environments: { added: Environment[]; changed: Environment[] }; added: string[]; changed: string[]; removed: string[] }

/**
 * A collection as a file has it now, and what that changes. Requests and folders are recognized by their file, or by their
 * name in the same folder, and keep their id, so the history, open tabs and earlier runs still belong to them.
 */
export function updateFrom(current: any, incoming: Incoming, environments: Environment[]): Update {
  return attempt(current, incoming, environments, true) ?? attempt(current, incoming, environments, false)!;
}

/** A file has the checks of a collection or folder in each of its requests. With `keepsChecks` they stay where they are here, if all requests still have them. */
function attempt(current: any, incoming: Incoming, environments: Environment[], keepsChecks: boolean): Update | null {
  const isWhole = incoming.kind !== 'Postman collection';
  const [added, changed, removed]: string[][] = [[], [], []];
  const contentOf = (request: any) => JSON.stringify([request.name, toRequest(toDraft(request))]);

  let isFitting = true;
  const merge = (old: any, next: any, place: string, around: any[]): any => {
    const shared = [...around, ...(old.assertions ?? [])];
    const written = shared.map(toProjectAssertion).filter(({ expression }) => expression !== SIZE);
    const withoutShared = (request: any, isNew: boolean) => {
      if (!isWhole || !keepsChecks || !written.length) return request;
      const has = same((request.assertions ?? []).slice(0, written.length), written);
      if (!isNew) isFitting &&= has;
      return has ? { ...request, assertions: request.assertions.slice(written.length) } : request;
    };
    const left = new Set([...requestsIn(old), ...foldersIn(old)]);
    const find = (item: any) => {
      const own = [...left].filter((other) => isFolder(other) === isFolder(item));
      const match = own.find(({ file }) => file?.path && file.path === item.file?.path) ?? own.find(({ name }) => name === item.name);
      if (match) left.delete(match);
      return match;
    };
    const nameOf = (item: any) => (place ? `${place} / ${item.name}` : item.name);
    const items = [...requestsIn(next), ...foldersIn(next)].map((item) => {
      const match = find(item);
      if (isFolder(item)) {
        if (!match) added.push(...allRequests(item).map(({ name }) => `${nameOf(item)} / ${name}`));
        return match ? merge(match, item, nameOf(item), shared) : item;
      }
      if (!match) return added.push(nameOf(item)), withoutShared(item, true);
      const request = withRequest(match, withoutShared(item, false), isWhole);
      if (contentOf(request) !== contentOf(match)) changed.push(nameOf(request));
      return request;
    });
    for (const item of left) removed.push(...(isFolder(item) ? allRequests(item).map(({ name }) => `${nameOf(item)} / ${name}`) : [nameOf(item)]));

    const [before, after] = [defaultsOf(old), defaultsOf(next)];
    const headers = after.headers.map((header) => (header.value === '' && isCredentialHeader(header.name) ? { ...header, value: before.headers.find(({ name }) => name === header.name)?.value ?? '' } : header));
    const auth = withCredentialsOf(after.auth, before.auth);
    return {
      ...old, ...defined({ name: next.name, description: next.description }),
      ...(isWhole && { description: next.description, file: next.file, otherFiles: next.otherFiles, assertions: keepsChecks ? old.assertions : next.assertions }),
      requests: items, folders: [],
      variables: withValuesOf(after.variables, before.variables),
      defaults: defined({
        ...(isWhole ? next.defaults : { ...old.defaults, ...next.defaults }),
        ...(!same(auth, after.auth) && { auth }), ...(!same(headers, after.headers) && { headers }),
      }),
    };
  };
  const collection = merge(current, incoming.collection, '', []);
  if (!isFitting) return null;
  if (isWhole) {
    const suites = (item: any) => new Map([...suitesOf(item).values()].map(({ path, info }) => [path, info]));
    const [before, after] = [suites(current), suites(collection)];
    for (const [path, info] of after) (!before.has(path) ? added : JSON.stringify(before.get(path)) !== JSON.stringify(info) ? changed : []).push(`Suite ${info.info.name}`);
    for (const [path, { info }] of before) if (!after.has(path)) removed.push(`Suite ${info.name}`);
  }

  // Those of the workspace have the values of this device, so a file doesn't change them
  const shared = new Set(environments.filter(({ project }) => !project).map(({ name }) => slug(name)));
  const own = new Map(environments.filter(({ project }) => project === current.id).map((environment) => [environment.file?.path, environment]));
  const mine = incoming.environments.map((environment) => ({ ...environment, project: current.id }));
  return {
    collection, added, changed, removed,
    environments: {
      added: mine.filter(({ file }) => !own.has(file?.path) && !shared.has(file?.path.replace(/^environments\/|\.yml$/g, '') ?? '')),
      changed: mine.flatMap((environment) => {
        const old = own.get(environment.file?.path);
        return old ? [{ ...old, file: environment.file, variables: withValuesOf(environment.variables, old.variables) }] : [];
      }),
    },
  };
}
