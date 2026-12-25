import { parse, parseDocument } from 'yaml';
import { FormatError } from './values.js';
import type { ProjectAssertion } from './assertions.js';

// OpenCollection 1.0.0 files, limited to the fields PingPong uses. Parsed objects keep every other
// field too, so a client that edits and saves one doesn't lose anything.

export interface ProjectField {
  name: string;
  value: string;
  disabled?: boolean;
}

export interface ProjectVariable {
  name: string;
  value?: string | { type: 'string' | 'number' | 'boolean' | 'null' | 'object'; data: string };
  secret?: boolean;
  disabled?: boolean;
}

/** OAuth 2.0. PingPong uses the flows `authorization_code` and `client_credentials`. */
export interface ProjectOAuth2 {
  type: 'oauth2';
  flow?: string;
  authorizationUrl?: string;
  accessTokenUrl?: string;
  refreshTokenUrl?: string;
  credentials?: { clientId?: string; clientSecret?: string; placement?: 'basic_auth_header' | 'body' };
  scope?: string;
  pkce?: { disabled?: boolean; method?: string };
  tokenConfig?: { placement?: { header?: string; query?: string }; source?: string };
  settings?: { autoFetchToken?: boolean; autoRefreshToken?: boolean };
  [other: string]: unknown;
}

export type ProjectAuth =
  | 'inherit'
  | ProjectOAuth2
  | { type: 'basic'; username?: string; password?: string }
  | { type: 'bearer'; token?: string }
  | { type: 'apikey'; key?: string; value?: string; placement?: 'header' | 'query' };

export interface ProjectSettings {
  timeout?: number | 'inherit';
  followRedirects?: boolean | 'inherit';
  maxRedirects?: number | 'inherit';
  [other: string]: unknown;
}

/** What a collection or folder gives to every request inside it */
export interface ProjectDefaults {
  headers?: ProjectField[];
  auth?: ProjectAuth;
  variables?: ProjectVariable[];
  scripts?: unknown[];
  settings?: { http?: ProjectSettings };
}

export interface ProjectCollection {
  opencollection: string;
  info?: { name?: string };
  docs?: string | { content?: string; type?: string };
  config?: { proxy?: { disabled?: boolean; inherit?: boolean }; clientCertificates?: unknown[] };
  request?: ProjectDefaults;
}

export interface ProjectFolder {
  info?: { name?: string; seq?: number; description?: unknown };
  request?: ProjectDefaults;
}

export interface ProjectEnvironment {
  name: string;
  variables?: ProjectVariable[];
  [other: string]: unknown;
}

/** One part of a form with files. The value of a file is its path in the project folder, or several. */
export interface ProjectPart {
  name: string;
  type: 'text' | 'file';
  value: string | string[];
  contentType?: string;
  disabled?: boolean;
}

/** Saves a value from the response for later requests. In the scope `environment`, a client keeps it there too. */
export interface ProjectAction {
  type: string;
  phase?: string;
  selector: { expression: string; method: string };
  variable: { name: string; scope: string };
  disabled?: boolean;
}

interface ProjectDetails {
  method: string;
  url: string;
  headers?: ProjectField[];
  params?: (ProjectField & { type: 'query' | 'path' })[];
  auth?: ProjectAuth;
}

export interface ProjectRequest {
  info?: { name?: string; type?: string; seq?: number; description?: unknown };
  http: ProjectDetails & {
    body?:
      | { type: 'json' | 'text' | 'xml'; data: string }
      | { type: 'form-urlencoded'; data: ProjectField[] }
      | { type: 'multipart-form'; data: ProjectPart[] };
  };
  /** Takes the place of `http` when `info.type` is `graphql` */
  graphql?: ProjectDetails & { body?: { query?: string; variables?: string } };
  runtime?: {
    variables?: ProjectVariable[];
    scripts?: unknown[];
    assertions?: ProjectAssertion[];
    actions?: ProjectAction[];
  };
  settings?: ProjectSettings;
}

export interface ProjectSuite {
  pingpong: '1.0';
  info: { name: string; description?: string };
  environment?: string;
  onFailure?: 'stop' | 'continue';
  steps: { request: string }[];
}

/** Every map uses the file's path in the project folder, except `environments`, which uses the file name. */
export interface Project {
  collection: ProjectCollection;
  folders: Map<string, ProjectFolder>;
  requests: Map<string, ProjectRequest>;
  environments: Map<string, ProjectEnvironment>;
  suites: Map<string, ProjectSuite>;
  /** Files that couldn't be read, and why. They don't stop the rest of the project from working. */
  problems: Map<string, string>;
}

function parseFile(text: string): any {
  const data = parse(text, { logLevel: 'error' });
  if (typeof data !== 'object' || data === null || Array.isArray(data)) throw new FormatError('Expected a YAML object');
  return data;
}

function checkKeys(data: any, allowed: string[], where: string): void {
  if (typeof data !== 'object' || data === null) throw new FormatError(`${where} must be an object`);
  const unknown = Object.keys(data).find((key) => !allowed.includes(key));
  if (unknown) throw new FormatError(`${where} has an unknown field: ${unknown}`);
}

/** The same rules as format/suite.schema.json */
function checkSuite(data: any): ProjectSuite {
  checkKeys(data, ['pingpong', 'info', 'environment', 'onFailure', 'steps'], 'The suite');
  if (data.pingpong !== '1.0') throw new FormatError('Expected pingpong: "1.0"');
  checkKeys(data.info, ['name', 'description'], 'info');
  if (typeof data.info.name !== 'string' || !data.info.name) throw new FormatError('info.name is missing');
  if (!['string', 'undefined'].includes(typeof data.info.description)) throw new FormatError('info.description must be text');
  if (data.environment !== undefined && (typeof data.environment !== 'string' || !data.environment)) {
    throw new FormatError('environment must be a name');
  }
  if (![undefined, 'stop', 'continue'].includes(data.onFailure)) throw new FormatError('onFailure must be stop or continue');
  if (!Array.isArray(data.steps) || !data.steps.length) throw new FormatError('steps must list at least one request');
  for (const step of data.steps) {
    checkKeys(step, ['request'], 'A step');
    if (typeof step.request !== 'string' || !/^([^./\\:][^/\\:]*\/)*[^./\\:][^/\\:]*\.yml$/.test(step.request)) {
      throw new FormatError(`Not a request file inside the project: ${step.request}`);
    }
  }
  return data;
}

/**
 * Reads a project from its files: paths inside the project folder, with forward slashes, and their text.
 * The caller loads the files, so this works the same in a browser and in Node.
 */
export function readProject(files: Record<string, string>): Project {
  if (typeof files['opencollection.yml'] !== 'string') throw new FormatError('opencollection.yml is missing');
  const collection = parseFile(files['opencollection.yml']);
  if (!/^1\./.test(collection.opencollection)) throw new FormatError('Expected opencollection: "1.0.0"');

  const project: Project = {
    collection,
    folders: new Map(),
    requests: new Map(),
    environments: new Map(),
    suites: new Map(),
    problems: new Map(),
  };
  for (const [path, text] of Object.entries(files)) {
    const isSuite = path.endsWith('.suite.yaml');
    if (path === 'opencollection.yml' || !(isSuite || path.endsWith('.yml'))) continue;
    try {
      const data = parseFile(text);
      const environment = /^environments\/([^/]+)\.yml$/.exec(path);
      if (isSuite) project.suites.set(path, checkSuite(data));
      else if (environment) project.environments.set(environment[1], data);
      else if (/(^|\/)folder\.yml$/.test(path)) project.folders.set(path, data);
      else project.requests.set(path, data);
    } catch (error) {
      project.problems.set(path, (error as Error).message);
    }
  }
  return project;
}

/** Several collections and the environments they share */
export interface Workspace {
  name: string;
  /** By folder inside the workspace, in the order they are listed */
  collections: Map<string, { name: string; project: Project }>;
  /** By file name */
  environments: Map<string, ProjectEnvironment>;
  /** Files and collections that couldn't be read, and why */
  problems: Map<string, string>;
  /** The collections as written in workspace.yml, including the ones with a problem */
  listed: { name?: string; path?: string; [other: string]: unknown }[];
}

/** Folder of a listed collection, however its path is written */
const folderOf = (entry: unknown): string => {
  const path = (entry as { path?: unknown } | null)?.path;
  return typeof path === 'string' ? path.replace(/^\.\//, '').replace(/\/$/, '') : '';
};

/** Reads a workspace from the files in its folder, the same way as `readProject` */
export function readWorkspace(files: Record<string, string>): Workspace {
  if (typeof files['workspace.yml'] !== 'string') throw new FormatError('workspace.yml is missing');
  const { opencollection, info, collections } = parseFile(files['workspace.yml']);
  if (!/^1\./.test(opencollection)) throw new FormatError('Expected opencollection: "1.0.0"');
  if (info?.type !== 'workspace') throw new FormatError('Expected info.type: workspace');
  if (typeof info.name !== 'string' || !info.name) throw new FormatError('info.name is missing');
  const listed = collections ?? [];
  if (!Array.isArray(listed)) throw new FormatError('collections must be a list');

  const workspace: Workspace = { name: info.name, collections: new Map(), environments: new Map(), problems: new Map(), listed };
  for (const [index, entry] of listed.entries()) {
    const path = folderOf(entry);
    try {
      if (!/^([^./\\:][^/\\:]*\/)*[^./\\:][^/\\:]*$/.test(path)) throw new FormatError('Not a folder inside the workspace');
      const inside = Object.entries(files).filter(([file]) => file.startsWith(`${path}/`));
      const project = readProject(Object.fromEntries(inside.map(([file, text]) => [file.slice(path.length + 1), text])));
      workspace.collections.set(path, { name: project.collection.info?.name ?? entry.name ?? path, project });
    } catch (error) {
      workspace.problems.set(path || `collections[${index}]`, (error as Error).message);
    }
  }
  for (const [path, text] of Object.entries(files)) {
    const environment = /^environments\/([^/]+)\.yml$/.exec(path);
    if (!environment) continue;
    try {
      workspace.environments.set(environment[1], parseFile(text) as ProjectEnvironment);
    } catch (error) {
      workspace.problems.set(path, (error as Error).message);
    }
  }
  return workspace;
}

/**
 * Changes some fields of a file and returns its new text. Everything else stays, including comments and fields
 * PingPong doesn't know. `undefined` removes a field. Start from an empty text to write a new file.
 */
export function updateFile(text: string, changes: [path: (string | number)[], value: unknown][]): string {
  const file = parseDocument(text);
  if (file.errors.length) throw new FormatError(file.errors[0].message);
  for (const [path, value] of changes) {
    if (value !== undefined) file.setIn(path, value);
    else if (file.hasIn(path)) file.deleteIn(path);
  }
  return file.toString({ lineWidth: 0 });
}
