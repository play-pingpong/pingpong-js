import { readProject, updateFile } from '@pingpong-js/core';
import type { Collection, ProjectSuite } from '@pingpong-js/core';
import type { Environment } from '../hooks/useEnvironments';
import { allRequests, changeItems, collectionToFiles, slug } from './project';

// A suite is a file that names requests by the path of theirs. These read and change it for the requests here.

export interface Suite {
  /** Of its file in the project, which stays the same when the suite gets another name */
  path: string;
  info: ProjectSuite;
  /** In the order they are sent. A step whose request is gone only has its path. */
  requests: any[];
}

/** The suites of a collection by path. A file that isn't a request here keeps its path as id, so running it says why. */
export function suitesOf(collection: Collection): Map<string, Suite> {
  if (!Object.keys((collection as any).otherFiles ?? {}).some((path) => path.endsWith('.suite.yaml'))) return new Map();
  const { files, paths } = collectionToFiles(collection);
  const byPath = new Map(allRequests(collection).map((request) => [paths.get(request.id), request]));
  return new Map([...readProject(files).suites].map(([path, info]) => [path, {
    path, info, requests: info.steps.map(({ request }) => byPath.get(request) ?? { id: request, name: request, method: 'GET', url: '', isGone: true }),
  }]));
}

export interface SuiteForm { name: string; description?: string; environment?: string; onFailure: 'stop' | 'continue'; requests: { id: string }[] }

/**
 * Requests made here get the path of their file from their name, and a suite would lose one that gets another name. So the
 * ones in a suite keep the path they have now.
 */
function withFixedPaths(collection: any, ids: string[]): any {
  const { paths } = collectionToFiles(collection);
  // A copy of a request has the path of the first one, which a suite can't tell apart
  const owners = new Map<string, string>();
  for (const { id, file } of allRequests(collection)) if (file && (!owners.has(file.path) || paths.get(id) === file.path)) owners.set(file.path, id);
  return changeItems(collection, (item) => {
    if (!ids.includes(item.id) || (item.file && owners.get(item.file.path) === item.id)) return [item];
    let path = paths.get(item.id)!;
    for (let count = 2; owners.has(path); count++) path = paths.get(item.id)!.replace(/\.yml$/, `-${count}.yml`);
    owners.set(path, item.id);
    return [{ ...item, file: { path, text: item.file?.text ?? '' } }];
  });
}

/** Changes a suite, or adds one when there is no path. Gives the collection with it. */
export function saveSuite(collection: any, path: string | undefined, { name, description, environment, onFailure, requests }: SuiteForm): { collection: any; path: string } {
  const fixed = withFixedPaths(collection, requests.map(({ id }) => id));
  const files: Record<string, string> = fixed.otherFiles ?? {};
  const isTaken = (file: string) => Object.keys(files).some((other) => other.toLowerCase() === file.toLowerCase());
  let file = path ?? `suites/${slug(name)}.suite.yaml`;
  for (let count = 2; !path && isTaken(file); count++) file = `suites/${slug(name)}-${count}.suite.yaml`;

  const pathOf = new Map(allRequests(fixed).map((request) => [request.id, request.file?.path]));
  const text = files[file] ?? 'pingpong: "1.0"\n';
  const before = path ? readProject({ 'opencollection.yml': 'opencollection: "1.0.0"', [file]: text }).suites.get(file) : undefined;
  const steps = requests.map(({ id }) => ({ request: pathOf.get(id) ?? id }));
  const next: [string[], unknown, unknown][] = [
    [['info', 'name'], name, before?.info.name], [['info', 'description'], description || undefined, before?.info.description],
    [['environment'], environment || undefined, before?.environment], [['onFailure'], onFailure, before?.onFailure ?? 'stop'], [['steps'], steps, before?.steps],
  ];
  // Only what changed, so comments in the rest of the file stay
  const changes = next.filter(([, value, old]) => JSON.stringify(value) !== JSON.stringify(old)).map(([place, value]): [string[], unknown] => [place, value]);
  return { collection: { ...fixed, otherFiles: { ...files, [file]: changes.length ? updateFile(text, changes) : text } }, path: file };
}

export function removeSuite(collection: any, path: string): any {
  const { [path]: _removed, ...otherFiles } = collection.otherFiles;
  return { ...collection, otherFiles };
}

/** The name that a suite uses for an environment: its file in the project, without `.yml` */
export const suiteNameOf = ({ name, file }: Environment): string => file?.path.replace(/^environments\/|\.yml$/g, '') ?? slug(name);
/** The environments a suite of this collection can use */
export const environmentsFor = (collection: Collection, environments: Environment[]): Environment[] =>
  environments.filter(({ project }) => !project || project === collection.id);
