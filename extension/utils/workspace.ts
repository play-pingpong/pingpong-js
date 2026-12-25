import { readWorkspace, updateFile } from '@pingpong-js/core';
import type { Collection } from '@pingpong-js/core';
import type { Environment } from '../hooks/useEnvironments';
import { DEFAULT_SITEMAP_COLLECTION } from './defaultCollections';
import { allRequests, changeItems, collectionToFiles, environmentToFile, filesToCollection, isFolder, readVariables, slug, VALID_NAME, withoutTypedCredentials } from './project';

// Converts workspaces to files and back, in the layout described in /format/README.md

export interface Workspace {
  id: string;
  name: string;
  /** What it was imported with, so that exporting it again keeps everything */
  file?: { path: string; text: string };
  otherFiles?: Record<string, string>;
  /** Its collections as listed in the file, by folder. The ones that aren't shown stay listed. */
  listed?: { folder: string; shown: boolean; entry: object }[];
}

/** Everything saved before there were workspaces belongs to this one */
export const FIRST_WORKSPACE: Workspace = { id: 'default', name: 'My workspace' };

export const belongsTo = (id: string) => (item: { workspace?: string }): boolean => (item.workspace ?? FIRST_WORKSPACE.id) === id;

/** The example collection that older versions saved calls a service that is gone. LeMock has the same paths. */
export function withWorkingExample(collection: Collection): Collection {
  const text = JSON.stringify(collection);
  const gone = 'https://api.mockly.codes';
  return collection.id === DEFAULT_SITEMAP_COLLECTION.id && text.includes(gone) ? JSON.parse(text.split(gone).join('https://api.lemock.dev')) : collection;
}

/** Picks a name that isn't taken yet */
function claim(taken: Set<string>, folder: string, name: string, extension = ''): string {
  for (let count = 1; ; count++) {
    const path = `${folder}/${name}${count > 1 ? `-${count}` : ''}${extension}`;
    if (taken.has(path.toLowerCase())) continue;
    taken.add(path.toLowerCase());
    return path;
  }
}

/** The files to share a workspace with. `collections` and `environments` are the ones in it, and `typed` names the requests that had credentials. */
export function workspaceToFiles(workspace: Workspace, collections: Collection[], environments: Environment[]): { files: Record<string, string>; leftOut: string[]; typed: string[] } {
  const files: Record<string, string> = { ...workspace.otherFiles };
  const leftOut: string[] = [];
  const typed: string[] = [];
  // Imported folders keep their name, so new collections and environments choose theirs around them
  const listed = workspace.listed ?? [];
  const folders = new Set([...listed.map(({ folder }) => folder), ...collections.map(({ folder }: any) => folder ?? '')].map((folder) => folder.toLowerCase()));
  const entries = collections.map((collection: any) => {
    const folder = collection.folder ?? claim(folders, 'collections', slug(collection.name));
    const safe = withoutTypedCredentials(collection);
    typed.push(...safe.typed.map((name) => (name === collection.name ? name : `${collection.name} / ${name}`)));
    const { files: content, leftOut: missing } = collectionToFiles(safe.collection, environments, undefined, false);
    Object.entries(content).forEach(([path, text]) => (files[`${folder}/${path}`] = text));
    leftOut.push(...missing.map((what) => `${collection.name} / ${what}`));
    return listed.find((item) => item.folder === folder)?.entry ?? { name: collection.name, path: folder };
  });
  entries.push(...listed.filter(({ shown }) => !shown).map(({ entry }) => entry));

  const shared = environments.filter(({ project, file, variables }) => !project && (file || variables.length));
  const names = new Set(shared.flatMap(({ file }) => file?.path.toLowerCase() ?? []));
  for (const environment of shared) {
    const path = environment.file?.path ?? claim(names, 'environments', slug(environment.name), '.yml');
    files[path] = environmentToFile(environment, path.slice('environments/'.length, -'.yml'.length));
    leftOut.push(...environment.variables.filter(({ key }) => key && !VALID_NAME.test(key)).map(({ key }) => `${environment.name}: the variable "${key}", because of its name`));
  }

  const before = workspace.file && readWorkspace({ 'workspace.yml': workspace.file.text });
  files['workspace.yml'] = updateFile(workspace.file?.text ?? '', [
    ...(before ? [] : ([[['opencollection'], '1.0.0'], [['info', 'name'], ''], [['info', 'type'], 'workspace']] as [string[], unknown][])),
    ...(before?.name === workspace.name ? [] : ([[['info', 'name'], workspace.name]] as [string[], unknown][])),
    ...(JSON.stringify(before?.listed) === JSON.stringify(entries) ? [] : ([[['collections'], entries]] as [string[], unknown][])),
  ]);
  return { files, leftOut, typed };
}

/** Reads a workspace with new ids. What can't be shown stays in it for the next export. */
export function filesToWorkspace(files: Record<string, string>, newId: () => string): {
  workspace: Workspace; collections: Collection[]; environments: Environment[]; notShown: string[];
} {
  const { name, collections: projects, environments: shared, problems, listed } = readWorkspace(files);
  const id = newId();
  const notShown = [...problems].map(([path, problem]) => `${path}: ${problem}`);
  const otherFiles = { ...files };
  delete otherFiles['workspace.yml'];

  const collections: Collection[] = [];
  const environments: Environment[] = [...shared].map(([file, { variables }]) => {
    const path = `environments/${file}.yml`;
    delete otherFiles[path];
    return { name: file, variables: readVariables(variables), file: { path, text: files[path] } };
  });
  for (const folder of projects.keys()) {
    const inside = Object.keys(files).filter((path) => path.startsWith(`${folder}/`));
    try {
      const read = filesToCollection(Object.fromEntries(inside.map((path) => [path.slice(folder.length + 1), files[path]])), newId);
      collections.push({ ...read.collection, folder } as Collection);
      environments.push(...read.environments);
      notShown.push(...read.notShown.map((problem) => `${folder}/${problem}`));
      inside.forEach((path) => delete otherFiles[path]);
    } catch (error) {
      notShown.push(`${folder}: ${(error as Error).message}`);
    }
  }
  const tag = <T,>(item: T): T => ({ ...item, workspace: id });
  return {
    workspace: {
      id,
      name,
      file: { path: 'workspace.yml', text: files['workspace.yml'] },
      otherFiles,
      listed: listed.map((entry) => {
        const folder = String(entry?.path ?? '').replace(/^\.\//, '').replace(/\/$/, '');
        return { folder, shown: collections.some((collection: any) => collection.folder === folder), entry };
      }),
    },
    collections: collections.map(tag),
    environments: environments.map(tag),
    notShown,
  };
}

/**
 * Older versions also filled in ${name} and $name. Those that name a variable become {{name}}, once: later on a $name is
 * just text, as in GraphQL, where `query Q($id: ID!)` declares its own.
 */
export function withBracedVariables<T extends object>(collection: T, environments: Environment[]): T {
  const own = [...((collection as any).variables ?? []), ...environments.flatMap(({ variables }) => variables)];
  const names = new Set([...own.map(({ key }) => key), ...allRequests(collection).flatMap(({ extracts }) => extracts ?? []).map(({ name }: { name: string }) => name)]);
  const convert = (text: unknown) => typeof text !== 'string' ? text : text.replace(/\$\{(\w+)\}|\$(\w+)/g, (match, braced, plain) =>
    !names.has(braced ?? plain) || (plain && new RegExp(`\\$${plain}\\s*:\\s*\\[?[A-Z]`).test(text)) ? match : `{{${braced ?? plain}}}`);
  return changeItems(collection, (item) => [isFolder(item) || item.file ? item : {
    ...item,
    url: convert(item.url),
    ...(item.body && { body: convert(item.body) }),
    ...(item.headers && { headers: Object.fromEntries(Object.entries(item.headers).map(([name, value]) => [name, convert(value)])) }),
  }]);
}

/** Older versions kept a collection's variables, checks and environment apart from it. What the collection has itself wins. */
export function withOlderSettings<T extends object>(collection: T, older?: { variables?: unknown[]; assertions?: unknown[]; boundEnvironment?: string }): T {
  if (!older) return collection;
  const { variables, assertions, boundEnvironment } = older;
  return {
    ...(variables?.length && { variables }),
    ...(assertions?.length && { assertions }),
    // "default" stood for the environment in use
    ...(boundEnvironment && boundEnvironment !== 'default' && { environment: boundEnvironment }),
    ...collection,
  };
}
