import { CookieJar, parseResponse, readProject, readValue, startRun } from '@pingpong-js/core';
import type {
  AssertionResult, Collection, IncomingResponse, OutgoingRequest, Project, ProjectAssertion,
  ProjectSuite, RequestRunResult, SavedRequest, SendRequest,
} from '@pingpong-js/core';
import { HttpClient } from '@pingpong-js/fetch';
import type { Environment } from '../hooks/useEnvironments';
import { SIZE, toProjectAssertion } from './assertions';
import { DEFAULT_SETTINGS, allRequests, collectionToFiles, environmentToFile, secretsIn } from './project';

export interface RunOptions {
  /** Starts nothing more after a request that didn't pass */
  stopOnError?: boolean;
  /** Milliseconds to wait before each next request */
  delay?: number;
  /** How many requests can be on their way at once */
  concurrent?: number;
  /** Changing this pauses, resumes or cancels the run. After it is cancelled no more results are reported. */
  control?: { isPaused?: boolean; isCancelled?: boolean };
  onStart?: (index: number) => void;
  onResult?: (result: RequestRunResult, index: number) => void;
}

export interface RunSettings {
  environments?: Environment[];
  /** Name of the active environment. The one bound to the collection comes first. */
  activeEnvironment?: string;
  /** Path of the suite to run. A suite follows the format's rules exactly, so any status can pass. */
  suite?: string;
  /** Don't expect a 2xx from requests that don't check their status */
  anyStatus?: boolean;
  cookieJar?: CookieJar;
}

/** Status text of a request that has a mistake in it, or uses something unsupported */
export const NOT_SENT = 'Not sent';

const checkSize = ({ operator, value }: ProjectAssertion, size: number): boolean =>
  operator === 'eq' ? size === Number(value) : operator === 'gt' ? size > Number(value) : operator === 'lt' && size < Number(value);

/** Runs a collection's requests on the shared engine. Requests run by one runner share variables and cookies. */
export class CollectionRunner {
  private project: Project;
  private paths: Map<string, string>;
  private runStep: ReturnType<typeof startRun>;
  private anyStatus: boolean;
  private cookieJar: CookieJar;
  private suite?: ProjectSuite;

  constructor(private collection: Collection, { environments, activeEnvironment, suite, anyStatus = suite !== undefined, cookieJar }: RunSettings = {}) {
    const inUse = collection.environment || activeEnvironment;
    const { files, paths, environment, secrets } = collectionToFiles(collection, environments, inUse, false);
    this.project = readProject(files);
    this.paths = paths;
    this.anyStatus = anyStatus;
    this.cookieJar = cookieJar ?? new CookieJar();

    // The environment in use belongs to this collection, or counts as the workspace's. A suite's own environment
    // counts, unless another one of the same collection is in use.
    const shared = environments?.find(({ name, project }) => name === inUse && project !== collection.id);
    this.suite = suite === undefined ? undefined : this.project.suites.get(suite);
    const suiteEnvironment = environment === undefined ? this.suite?.environment : undefined;
    this.runStep = startRun(this.project, {
      send: (request) => this.send(request),
      environment: suiteEnvironment ?? environment,
      secrets: suiteEnvironment ? secretsOf(environments, collection.id, suiteEnvironment) : secrets,
      workspace: shared && { environment: readEnvironment(shared), secrets: secretsIn(shared.variables) },
    });
  }

  /** Suites that came with the collection, by path */
  static suitesOf(collection: Collection): Map<string, ProjectSuite> {
    return readProject(collectionToFiles(collection).files).suites;
  }

  /** The suite's requests, in order. A file that isn't a request here keeps its path as id, so running it says why. */
  suiteRequests(): SavedRequest[] {
    const requests = allRequests(this.collection);
    return (this.suite?.steps ?? []).map(({ request: path }) =>
      requests.find(({ id }) => this.paths.get(id) === path) ?? { id: path, name: path, method: 'GET', url: '' }
    );
  }

  /** Runs requests in order. Requests that weren't run have no result. */
  async runAll(requests: SavedRequest[], { stopOnError, delay = 0, concurrent = 1, control = {}, onStart, onResult }: RunOptions = {}): Promise<(RequestRunResult | undefined)[]> {
    const results: (RequestRunResult | undefined)[] = requests.map(() => undefined);
    let next = 0;
    let isStopped = false;
    const work = async () => {
      for (let isFirst = true; ; isFirst = false) {
        if (delay && !isFirst && next < requests.length) await this.delay(delay);
        while (control.isPaused && !control.isCancelled) await this.delay(100);
        if (control.isCancelled || isStopped || next >= requests.length) return;
        const index = next++;
        onStart?.(index);
        const result = await this.runRequest(requests[index]);
        if (control.isCancelled) return;
        results[index] = result;
        onResult?.(result, index);
        isStopped ||= !!stopOnError && !result.passed;
      }
    };
    await Promise.all(Array.from({ length: concurrent }, work));
    return results;
  }

  async runRequest(request: SavedRequest): Promise<RequestRunResult> {
    const path = this.paths.get(request.id) ?? request.id;
    let sent: OutgoingRequest | undefined;
    let received: IncomingResponse | undefined;
    let time = 0;
    const step = await this.runStep(path, async (outgoing) => {
      sent = outgoing;
      const start = performance.now();
      received = await this.send(outgoing);
      time = Math.round(performance.now() - start);
      return received;
    });

    const base: RequestRunResult = {
      requestId: request.id,
      requestName: request.name,
      method: request.method,
      url: sent?.url ?? request.url,
      status: received?.status ?? 0,
      statusText: received?.statusText ?? (sent ? 'Error' : NOT_SENT),
      headers: received?.headers ?? {},
      body: received?.body ?? '',
      time,
      size: received ? new Blob([received.body]).size : 0,
      passed: false,
      assertions: [],
    };
    if (!received || step.outcome === 'skipped') return { ...base, error: step.outcome === 'error' ? step.error : 'Skipped' };
    if (step.outcome === 'error') return { ...base, error: step.error };

    const response = parseResponse(received, step.responseTime);
    const read = (expression: string) => {
      const value = readValue(expression, response);
      return typeof value === 'symbol' ? undefined : value;
    };
    const runtime = this.project.requests.get(path)?.runtime;
    const descriptions = (runtime?.assertions ?? []).filter(({ disabled }) => !disabled).map(({ description }) => description);
    const assertions = step.assertions.map(({ expression, operator, value, passed }, i) =>
      describe({ expression, operator, value, description: descriptions[i] }, passed, read(expression))
    );
    const sizeChecks = [...(this.collection.assertions ?? []), ...(request.assertions ?? [])].map(toProjectAssertion);
    for (const check of sizeChecks.filter(({ expression, disabled }) => expression === SIZE && !disabled)) {
      assertions.push(describe(check, checkSize(check, base.size), base.size));
    }
    // In a collection run, a request that doesn't say which status it expects needs a 2xx
    if (!this.anyStatus && !step.assertions.some(({ expression }) => expression === 'res.status') && (step.status < 200 || step.status > 299)) {
      assertions.push(describe({ expression: 'res.status', operator: 'between', value: '200, 299' }, false, step.status));
    }

    const extracted = (runtime?.actions ?? []).filter(({ disabled }) => !disabled);
    return {
      ...base,
      time: step.responseTime,
      passed: assertions.every(({ passed }) => passed),
      assertions,
      extractedVariables: Object.fromEntries(extracted.map(({ variable, selector }) => [variable.name, read(selector.expression)])),
    };
  }

  private send: SendRequest = async ({ method, url, headers, body, timeout, followRedirects }) => {
    const cookie = this.cookieJar.getCookieHeader(url);
    const response = await new HttpClient({ timeout, followRedirects }).send({
      method: method as any,
      url,
      headers: { 'user-agent': DEFAULT_SETTINGS.userAgent, ...(cookie && { cookie }), ...headers },
      body,
    });
    if (response.status === 0) {
      if (response.statusText === 'Cancelled') throw new Error(`Request timeout: no response within ${timeout} ms`);
      if (!followRedirects && !response.body) throw new Error('The server redirected. A browser can\'t show a redirect unless it follows it.');
      throw new Error(JSON.parse(response.body).error);
    }

    for (const header of [response.headers['set-cookie'] ?? []].flat()) {
      try {
        this.cookieJar.setCookieFromHeader(header, url);
      } catch (error) {
        console.error('Failed to parse Set-Cookie header:', error);
      }
    }
    return { status: response.status, statusText: response.statusText, headers: response.headers, body: response.body };
  };

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

function secretsOf(environments: Environment[] = [], project: string, file: string): Record<string, string> {
  const environment = environments.find((item) => item.project === project && item.file?.path === `environments/${file}.yml`);
  return secretsIn(environment?.variables ?? []);
}

const readEnvironment = (environment: Environment) =>
  readProject({ 'opencollection.yml': 'opencollection: "1.0.0"', 'environments/x.yml': environmentToFile(environment, environment.name) }).environments.get('x')!;

function describe({ expression, operator, value, description }: ProjectAssertion, passed: boolean, actual: unknown): AssertionResult {
  const check = [expression, operator, value].filter((part) => part !== undefined).join(' ');
  const note = typeof description === 'string' && description;
  const got = actual === undefined ? 'nothing' : typeof actual === 'object' ? JSON.stringify(actual) : String(actual);
  return {
    type: expression,
    condition: operator,
    expected: value,
    actual,
    passed,
    message: passed ? `${check} ✓` : `${note ? `${note} (${check})` : `Expected ${check}`}, got ${got.slice(0, 200)}`,
  };
}
