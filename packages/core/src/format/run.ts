import { FormatError, UNREADABLE, fillVariables, parsePath, parseResponse, readValue } from './values.js';
import type { Variables } from './values.js';
import { checkAssertion, validateAssertion } from './assertions.js';
import type { ProjectAssertion } from './assertions.js';
import type {
  Project, ProjectAuth, ProjectDefaults, ProjectEnvironment, ProjectOAuth2, ProjectRequest, ProjectSettings, ProjectVariable,
} from './project.js';

export interface OutgoingRequest {
  method: string;
  url: string;
  /** Names are lower case */
  headers: Record<string, string>;
  /** A form with files has no `content-type` here, because the network call adds it with the form's boundary */
  body?: string | FormData;
  /** Milliseconds. 0 means no limit. */
  timeout: number;
  followRedirects: boolean;
  maxRedirects: number;
}

export interface IncomingResponse {
  status: number;
  statusText?: string;
  headers: Record<string, string | string[]>;
  body: string;
}

/**
 * Makes one network call and rejects when there is no response. It applies the timeout, follows redirects
 * without sending `authorization` to another host, and keeps cookies between the calls of one run.
 */
export type SendRequest = (request: OutgoingRequest) => Promise<IncomingResponse>;

export interface SuiteOptions {
  send: SendRequest;
  /** File name of the environment. Replaces the suite's own default. */
  environment?: string;
  /** Values for the environment's `secret: true` variables */
  secrets?: Record<string, string>;
  /** Values for the collection's own `secret: true` variables */
  collectionSecrets?: Record<string, string>;
  /** Values for the `secret: true` variables of folders, by the path of their `folder.yml` */
  folderSecrets?: Record<string, Record<string, string>>;
  /** Values that requests saved before this run. A suite starts with none. */
  saved?: Record<string, unknown>;
  /** Reads a file that a form sends. Gets its path as written in the request, and the path of that request. */
  readFile?: (file: string, request: string) => Promise<Blob>;
  /** Gets a token for OAuth 2.0. The variables in `auth` are filled in already. */
  getToken?: (auth: ProjectOAuth2) => Promise<string>;
  /** The workspace's environment in use. The collection's own variables and environment come before it. */
  workspace?: { environment: ProjectEnvironment; secrets?: Record<string, string> };
}

interface CheckResult { expression: string; operator: string; value?: string; passed: boolean }

export type SuiteStepResult =
  | {
      request: string;
      outcome: 'passed' | 'failed';
      status: number;
      responseTime: number;
      assertions: CheckResult[];
      /** Names only, because the values can be secret */
      extracted: string[];
    }
  /** When there was a response but a value to save wasn't in it, the rest says what the response was like */
  | { request: string; outcome: 'error'; error: string; status?: number; responseTime?: number; assertions?: CheckResult[] }
  | { request: string; outcome: 'skipped' };

export interface SuiteResult {
  suite: string;
  environment?: string;
  passed: boolean;
  steps: SuiteStepResult[];
}

const CONTENT_TYPES: Record<string, string> = {
  json: 'application/json',
  text: 'text/plain',
  xml: 'application/xml',
  'form-urlencoded': 'application/x-www-form-urlencoded',
};

/** The entries of an optional list that aren't disabled */
function active<T extends { disabled?: boolean }>(list: T[] | undefined, what: string): T[] {
  if (list === undefined || list === null) return [];
  if (!Array.isArray(list)) throw new FormatError(`${what} must be a list`);
  return list.filter((entry) => !entry.disabled);
}

function addVariables(variables: Variables, list: ProjectVariable[] | undefined, secrets: Record<string, string> = {}): void {
  for (const { name, value, secret } of active(list, 'variables')) {
    if (typeof name !== 'string' || !/^[\w.-]+$/.test(name)) throw new FormatError(`Invalid variable name: ${name}`);
    if (secret) {
      variables.set(name, { value: Object.prototype.hasOwnProperty.call(secrets, name) ? secrets[name] : undefined, literal: true });
    } else if (typeof value === 'string') {
      variables.set(name, { value });
    } else if (value && !Array.isArray(value) && typeof value.data === 'string') {
      variables.set(name, { value: value.type === 'string' ? value.data : parseTyped(name, value.type, value.data) });
    } else {
      throw new FormatError(`Variable ${name} must be text, or have a type and data`);
    }
  }
}

function parseTyped(name: string, type: string, data: string): unknown {
  let value: unknown;
  try {
    value = JSON.parse(data);
  } catch {
    // Reported below
  }
  if (value === undefined || (value === null ? 'null' : typeof value) !== type) {
    throw new FormatError(`Variable ${name} is not a valid ${type}`);
  }
  return value;
}

/** Collection first, then each folder from the outside in, then the request itself */
function layersFor(project: Project, path: string, request: ProjectRequest): ProjectDefaults[] {
  const parents = path.split('/').slice(0, -1);
  const folders = parents.map((_name, index) => {
    const file = [...parents.slice(0, index + 1), 'folder.yml'].join('/');
    if (project.problems.has(file)) throw new FormatError(`${file}: ${project.problems.get(file)}`);
    return project.folders.get(file)?.request;
  });
  const own: ProjectDefaults = {
    headers: request.http.headers,
    auth: request.http.auth,
    variables: request.runtime?.variables,
    scripts: request.runtime?.scripts,
    settings: { http: request.settings },
  };
  return [project.collection.request, ...folders, own].map((layer) => layer ?? {});
}

function resolveSettings(layers: ProjectDefaults[]): Pick<OutgoingRequest, 'timeout' | 'followRedirects' | 'maxRedirects'> {
  const settings: ProjectSettings = {};
  for (const layer of layers) {
    for (const [name, value] of Object.entries(layer.settings?.http ?? {})) {
      if (value !== 'inherit') settings[name] = value;
    }
  }
  const { timeout = 30000, followRedirects = true, maxRedirects = 5, encodeUrl = true, httpVersion = 'auto', omitHeaders = [] } = settings;
  if (encodeUrl !== true) throw new FormatError('The setting encodeUrl: false is not supported');
  if (httpVersion !== 'auto') throw new FormatError('The setting httpVersion is not supported');
  if ((omitHeaders as unknown[]).length) throw new FormatError('The setting omitHeaders is not supported');
  if (typeof timeout !== 'number' || !(timeout >= 0)) throw new FormatError('timeout must be a number of milliseconds');
  if (typeof followRedirects !== 'boolean') throw new FormatError('followRedirects must be true or false');
  if (typeof maxRedirects !== 'number' || !(maxRedirects >= 0)) throw new FormatError('maxRedirects must be a number');
  return { timeout, followRedirects, maxRedirects };
}

function buildUrl({ url, params }: ProjectRequest['http'], variables: Variables, extraQuery: string): string {
  if (typeof url !== 'string') throw new FormatError('The request has no url');
  const [, path, query = ''] = /^([^?#]*)(?:\?([^#]*))?/.exec(url)!;
  const enabled = active(params, 'params');

  const sent = new Set([...query.split('&').map((pair) => pair.split('=')[0]), ...new URLSearchParams(query).keys()]);
  const unsent = enabled.find((param) => param.type === 'query' && !sent.has(param.name));
  if (unsent) throw new FormatError(`Query parameter ${unsent.name} is missing from the url`);

  // A value fills exactly one segment, so it can't add or remove parts of the path
  const filledPath = path.replace(/\/:([^/]+)/g, (_match, name: string) => {
    const param = enabled.find((entry) => entry.type === 'path' && entry.name === name);
    if (!param) throw new FormatError(`No path parameter named ${name}`);
    const value = fillVariables(param.value, variables);
    if (['', '.', '..'].includes(value)) throw new FormatError(`Path parameter ${name} can't be empty, "." or ".."`);
    return `/${encodeURIComponent(value)}`;
  });

  const fullQuery = [fillVariables(query, variables), extraQuery].filter(Boolean).join('&');
  const full = fillVariables(filledPath, variables) + (fullQuery && `?${fullQuery}`);
  // Messages leave the filled-in url out, because it can hold secrets
  if (!/^https?:\/\//i.test(full)) throw new FormatError('The url must start with http:// or https://');
  try {
    return new URL(full).href;
  } catch {
    throw new FormatError('The url is not valid');
  }
}

/** Paths can't leave the project folder, so a request from a stranger can't send any other file */
const isInside = (path: unknown): path is string => typeof path === 'string' && /^(?!.*(^|\/)\.\.(\/|$))[^/\\:][^\\:]*$/.test(path);

type ReadFile = (file: string) => Promise<Blob>;

async function buildBody(body: ProjectRequest['http']['body'], variables: Variables, readFile?: ReadFile): Promise<string | FormData | undefined> {
  if (body === undefined || body === null) return undefined;
  if (Array.isArray(body)) throw new FormatError('Unsupported body: variants');
  if (body.type === 'multipart-form') {
    const form = new FormData();
    for (const { name, type, value, contentType } of active(body.data, 'The form body')) {
      const field = fillVariables(name, variables);
      if (type === 'text') {
        if (contentType) throw new FormatError(`The text ${field} has its own content type, which is not supported`);
        form.append(field, fillVariables(value as string, variables));
        continue;
      }
      if (type !== 'file') throw new FormatError(`Unsupported form part: ${type}`);
      const paths = [value].flat();
      if (!paths.length || paths.includes('')) throw new FormatError(`${field} has no file`);
      for (const written of paths) {
        const path = fillVariables(written, variables);
        if (!isInside(path)) throw new FormatError(`Not a file inside the project: ${path}`);
        if (!readFile) throw new FormatError('Files are not supported here');
        const file = await readFile(path);
        form.append(field, contentType ? new Blob([file], { type: contentType }) : file, path.split('/').pop());
      }
    }
    return form;
  }
  if (!Object.prototype.hasOwnProperty.call(CONTENT_TYPES, body.type)) throw new FormatError(`Unsupported body: ${body.type}`);
  if (body.type === 'form-urlencoded') {
    const fields = active(body.data, 'The form body');
    return new URLSearchParams(fields.map(({ name, value }) => [fillVariables(name, variables), fillVariables(value, variables)])).toString();
  }
  const text = fillVariables(body.data, variables);
  if (body.type === 'json') {
    try {
      JSON.parse(text);
    } catch {
      throw new FormatError('The body is not valid JSON after filling in variables');
    }
  }
  return text;
}

function buildQuery(body: NonNullable<ProjectRequest['graphql']>['body'], variables: Variables): string {
  if (Array.isArray(body)) throw new FormatError('Unsupported body: variants');
  if (!body?.query) throw new FormatError('The request has no GraphQL query');
  let values: unknown;
  try {
    values = JSON.parse(fillVariables(body.variables ?? '', variables).trim() || '{}');
  } catch (error) {
    if (error instanceof FormatError) throw error;
    throw new FormatError('The GraphQL variables are not valid JSON after filling in variables');
  }
  return JSON.stringify({ query: fillVariables(body.query, variables), variables: values });
}

const fillAll = (value: unknown, variables: Variables): any =>
  typeof value === 'string' ? fillVariables(value, variables)
  : Array.isArray(value) ? value.map((item) => fillAll(item, variables))
  : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, fillAll(item, variables)]))
  : value;

/** Turns auth into one header or one query parameter */
async function buildAuth(auth: ProjectAuth | undefined, variables: Variables, getToken: SuiteOptions['getToken']): Promise<{ header?: [string, string]; query?: string }> {
  if (auth === undefined || auth === null || auth === 'inherit') return {};
  const fill = (text: string | undefined, field: string) => {
    if (typeof text !== 'string') throw new FormatError(`${auth.type} auth has no ${field}`);
    return fillVariables(text, variables);
  };
  switch (auth.type) {
    case 'bearer':
      return { header: ['authorization', `Bearer ${fill(auth.token, 'token')}`] };
    case 'basic': {
      const bytes = new TextEncoder().encode(`${fill(auth.username, 'username')}:${fill(auth.password, 'password')}`);
      return { header: ['authorization', `Basic ${btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))}`] };
    }
    case 'apikey': {
      const key = fill(auth.key, 'key');
      const value = fill(auth.value, 'value');
      if (auth.placement === 'header') return { header: [key.toLowerCase(), value] };
      if (auth.placement === 'query') return { query: `${encodeURIComponent(key)}=${encodeURIComponent(value)}` };
      throw new FormatError('apikey auth needs a placement: header or query');
    }
    case 'oauth2': {
      if (!getToken) throw new FormatError('Unsupported auth: oauth2');
      // The schema calls `header` the name of a header, but Bruno writes the word before the token there
      const { header = 'Bearer', query } = auth.tokenConfig?.placement ?? {};
      const scheme = /^authorization$/i.test(header) ? 'Bearer' : header;
      const token = await getToken(fillAll(auth, variables));
      return query ? { query: `${encodeURIComponent(query)}=${encodeURIComponent(token)}` } : { header: ['authorization', `${scheme} ${token}`.trim()] };
    }
    default:
      throw new FormatError(`Unsupported auth: ${(auth as { type: string }).type}`);
  }
}

async function buildRequest(
  request: ProjectRequest, layers: ProjectDefaults[], variables: Variables, readFile?: ReadFile, getToken?: SuiteOptions['getToken']
): Promise<OutgoingRequest> {
  const { method } = request.http;
  if (typeof method !== 'string' || !/^[a-z]+$/i.test(method)) throw new FormatError(`Invalid method: ${method}`);

  const nearestAuth = [...layers].reverse().find(({ auth }) => auth && auth !== 'inherit')?.auth;
  // Everything else is checked first, so a mistake doesn't start a sign-in
  buildUrl(request.http, variables, '');
  const body = request.graphql ? buildQuery(request.graphql.body, variables) : await buildBody(request.http.body, variables, readFile);
  if (request.graphql && /^(get|head)$/i.test(method)) throw new FormatError(`GraphQL with the method ${method} is not supported`);

  const headers = new Map<string, string>();
  if (typeof body === 'string') headers.set('content-type', CONTENT_TYPES[request.graphql ? 'json' : request.http.body!.type]);
  for (const { name, value } of layers.flatMap((layer) => active(layer.headers, 'headers'))) {
    headers.set(fillVariables(name, variables).toLowerCase(), fillVariables(value, variables));
  }
  if (body instanceof FormData) headers.delete('content-type');
  const auth = await buildAuth(request.http.auth === 'inherit' ? nearestAuth : request.http.auth, variables, getToken);
  if (auth.header) headers.set(...auth.header);

  return {
    method: method.toUpperCase(),
    url: buildUrl(request.http, variables, auth.query ?? ''),
    headers: Object.fromEntries(headers),
    ...(body !== undefined && { body }),
    ...resolveSettings(layers),
  };
}

/** Finds everything that can't work before anything is sent */
function validateRequest(request: ProjectRequest, layers: ProjectDefaults[]): void {
  if (layers.some(({ scripts }) => scripts?.length)) throw new FormatError('Scripts are not supported');
  active(request.runtime?.assertions, 'assertions').forEach(validateAssertion);
  for (const { type, phase, selector, variable } of active(request.runtime?.actions, 'actions')) {
    if (type !== 'set-variable' || phase !== 'after-response' || selector?.method !== 'jsonq' || !['runtime', 'environment'].includes(variable?.scope)) {
      throw new FormatError('Only set-variable actions with phase after-response, method jsonq and scope runtime or environment are supported');
    }
    parsePath(selector.expression);
    if (!/^[\w.-]+$/.test(variable.name)) throw new FormatError(`Invalid variable name: ${variable.name}`);
  }
}

function findEnvironment(project: Project, name: string | undefined): ProjectEnvironment | undefined {
  if (name === undefined) return undefined;
  const environment = project.environments.get(name);
  if (!environment) throw new FormatError(project.problems.get(`environments/${name}.yml`) ?? `No environment named ${name}`);
  checkEnvironment(environment, name);
  return environment;
}

function checkEnvironment(environment: ProjectEnvironment, name: string): void {
  const unsupported = ['extends', 'externalSecrets', 'dotEnvFilePath', 'clientCertificates'].find((key) => {
    const value = environment[key];
    return Array.isArray(value) ? value.length : value;
  });
  if (unsupported) throw new FormatError(`Environment ${name} uses ${unsupported}, which is not supported`);
}

/**
 * Starts a run and returns a function that runs one request in it. Later requests see the variables that
 * earlier ones extracted. A request that goes wrong is reported in its result. This only throws when nothing
 * can run: a missing environment, or a setting that affects every request. Pass `send` for a single request
 * to see exactly what was sent and received for it.
 */
export function startRun(
  project: Project,
  options: SuiteOptions
): (path: string, send?: SendRequest) => Promise<SuiteStepResult> {
  const { environment: environmentName, secrets, collectionSecrets, folderSecrets = {}, workspace } = options;
  const environment = findEnvironment(project, environmentName);
  if (workspace) checkEnvironment(workspace.environment, workspace.environment.name);
  const { proxy, clientCertificates } = project.collection.config ?? {};
  if (proxy && !proxy.inherit && !proxy.disabled) throw new FormatError('The collection uses a proxy, which is not supported');
  if (clientCertificates?.length) throw new FormatError('The collection uses client certificates, which are not supported');

  const extracted: Variables = new Map(Object.entries(options.saved ?? {}).map(([name, value]) => [name, { value, literal: true }]));

  async function runStep(path: string, send: SendRequest): Promise<SuiteStepResult> {
    const written = project.requests.get(path);
    if (!written) throw new FormatError(project.problems.get(path) ?? `No request at ${path}`);
    const { graphql, ...rest } = written;
    const type = written.info?.type ?? 'http';
    if (!(type === 'graphql' ? graphql : type === 'http' && rest.http)) throw new FormatError('Only http and graphql requests are supported');
    // A GraphQL request is an http request with a query as its body
    const request: ProjectRequest = type === 'graphql' ? { ...rest, graphql, http: { ...graphql!, method: graphql!.method ?? 'POST', body: undefined } } : rest;
    const layers = layersFor(project, path, request);
    validateRequest(request, layers);

    const [collectionLayer, ...closerLayers] = layers;
    const variables: Variables = new Map();
    addVariables(variables, workspace?.environment.variables, workspace?.secrets);
    addVariables(variables, collectionLayer.variables, collectionSecrets);
    addVariables(variables, environment?.variables, secrets);
    const parents = path.split('/').slice(0, -1);
    // The last one is the request itself
    closerLayers.forEach((layer, index) => addVariables(variables, layer.variables, index < parents.length ? folderSecrets[[...parents.slice(0, index + 1), 'folder.yml'].join('/')] : undefined));
    extracted.forEach((variable, name) => variables.set(name, variable));

    const readFile = options.readFile && ((file: string) => options.readFile!(file, path));
    const outgoing = await buildRequest(request, layers, variables, readFile, options.getToken);
    const start = performance.now();
    const raw = await send(outgoing);
    const response = parseResponse(raw, Math.round(performance.now() - start));

    const names: string[] = [];
    let missing = '';
    for (const { selector, variable } of active(request.runtime?.actions, 'actions')) {
      const value = readValue(selector.expression, response);
      if (value === undefined || value === UNREADABLE) {
        missing = `${selector.expression} is missing from the response (status ${response.status})`;
        break;
      }
      extracted.set(variable.name, { value, literal: true });
      variables.set(variable.name, { value, literal: true });
      names.push(variable.name);
    }

    const check = (assertion: ProjectAssertion): CheckResult => ({
      expression: assertion.expression,
      operator: assertion.operator,
      ...(assertion.value !== undefined && { value: assertion.value }),
      passed: checkAssertion(assertion, response, variables),
    });
    const checks = active(request.runtime?.assertions, 'assertions');
    if (missing) {
      const assertions = checks.flatMap((assertion) => {
        try {
          return [check(assertion)];
        } catch {
          // It needs the value that is missing
          return [];
        }
      });
      return { request: path, outcome: 'error', error: missing, status: response.status, responseTime: response.responseTime, assertions };
    }
    const assertions = checks.map(check);
    return {
      request: path,
      outcome: assertions.every(({ passed }) => passed) ? 'passed' : 'failed',
      status: response.status,
      responseTime: response.responseTime,
      assertions,
      extracted: names,
    };
  }

  return (path, send = options.send) => runStep(path, send).catch(
    (error): SuiteStepResult => ({ request: path, outcome: 'error', error: error instanceof Error ? error.message : String(error) })
  );
}

/** Runs a suite's steps in order. Throws when the suite is missing or its run can't start. */
export async function runSuite(project: Project, suitePath: string, options: SuiteOptions): Promise<SuiteResult> {
  const suite = project.suites.get(suitePath);
  if (!suite) throw new FormatError(project.problems.get(suitePath) ?? `No suite at ${suitePath}`);
  const environment = options.environment ?? suite.environment;
  const runStep = startRun(project, { ...options, environment });

  const steps: SuiteStepResult[] = [];
  let stopped = false;
  for (const { request } of suite.steps) {
    const step: SuiteStepResult = stopped ? { request, outcome: 'skipped' } : await runStep(request);
    steps.push(step);
    stopped = step.outcome !== 'passed' && suite.onFailure !== 'continue';
  }

  return {
    suite: suite.info.name,
    ...(environment !== undefined && { environment }),
    passed: steps.every(({ outcome }) => outcome === 'passed'),
    steps,
  };
}
