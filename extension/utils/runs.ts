import { headerName, jsonPath } from './assertions';
import { plainReasonOf, reasonOf, titleOf } from './checks';
import { NOT_SENT, type RunResult } from './collectionRunner';
import { allRequests, foldersIn, requestsIn, withFileParts } from './project';
import { explain } from './send';
import { updateStored } from './stored';

/** A run on screen */
export interface Run {
  id: string;
  /** When it started, in milliseconds since 1970 */
  at: number;
  /** Name of the environment it uses */
  environment: string;
  /** Path of the suite, or nothing for requests chosen by hand */
  suite: string;
  status: 'running' | 'paused' | 'done' | 'cancelled';
  /** Milliseconds */
  time: number;
  /** What each round is called, such as the values of its row. Nothing when there is one round. */
  rounds?: string[];
  /** How often some of it was sent again */
  retries?: number;
  items: RunItem[];
}
export interface RunItem {
  request: any;
  round: number;
  state: 'waiting' | 'running' | 'done' | 'not run';
  /** Why it was not run */
  why?: string;
  /** Without the response when PingPong was closed since then */
  result?: Omit<RunResult, 'headers' | 'body'> & Partial<Pick<RunResult, 'headers' | 'body'>>;
}

export type Outcome = 'passed' | 'failed' | 'not sent';

/** A request in an earlier run. Of its response this only has the status and the time. */
export interface PastItem { id: string; name: string; method: string; folder: string; outcome: Outcome; status?: number; time?: number; why?: string; check?: string }
export interface PastRun { id: string; collectionId: string; at: number; environment: string; suite: string; took: number; rounds: number; retries?: number; isStopped?: boolean; items: PastItem[] }

/** One line in the results, from a run on screen or an earlier one */
export interface Row {
  key: string;
  id: string;
  name: string;
  method: string;
  folder: string;
  round: number;
  outcome: Outcome | 'waiting' | 'running';
  status?: number;
  time?: number;
  /** The first thing that went wrong, in words */
  why?: string;
  /** The check that failed, to tell whether it is the same one each time */
  check?: string;
  /** `why` without anything from the response, for keeping */
  plainWhy?: string;
  item?: RunItem;
}

/** Where each request is, such as "Orders / Refunds". Requests that aren't in a folder have nothing. */
export function placesIn(collection: any): Map<string, string> {
  const places = new Map<string, string>();
  const visit = (node: any, place: string) => {
    requestsIn(node).forEach(({ id }) => places.set(id, place));
    foldersIn(node).forEach((folder) => visit(folder, place ? `${place} / ${folder.name}` : folder.name));
  };
  visit(collection, '');
  return places;
}

export interface Context {
  /** The folder of each request */
  places: Map<string, string>;
  /** The request that saves each variable */
  savers: Map<string, any>;
  /** The variables that each request saves, and those of others that are written in it */
  saves: Map<string, string[]>;
  uses: Map<string, string[]>;
}
/** What the requests of a collection have to do with each other */
export function contextOf(collection: any): Context {
  const savers = new Map<string, any>();
  const saves = new Map<string, string[]>();
  const uses = new Map<string, string[]>();
  const requests = allRequests(collection);
  for (const request of requests) {
    const names: string[] = withFileParts(request).actions.filter(({ disabled }: any) => !disabled).map(({ variable }: any) => variable.name);
    saves.set(request.id, names);
    for (const name of names) if (!savers.has(name)) savers.set(name, request);
  }
  for (const request of requests) {
    const text = JSON.stringify([request.url, request.headers, request.body, request.auth, request.graphql, request.multipart]);
    uses.set(request.id, [...savers.keys()].filter((name) => text.includes(`{{${name}}}`) && !saves.get(request.id)!.includes(name)));
  }
  return { places: placesIn(collection), savers, saves, uses };
}

/** Says in words how one request went */
function judge(item: RunItem, round: RunItem[], savers: Map<string, any>): Pick<Row, 'outcome' | 'why' | 'plainWhy' | 'check'> {
  const { state, result } = item;
  if (state === 'waiting' || state === 'running') return { outcome: state };
  if (state === 'not run' || !result) return { outcome: 'not sent', why: item.why ?? 'The run stopped before it' };
  if (result.passed) return { outcome: 'passed' };
  if (!result.status) {
    const { message, variable } = explain(result.statusText === NOT_SENT, result.error ?? '', result.url);
    const saver = variable && savers.get(variable);
    // Something else is wrong, and this request only shows it
    if (saver && saver.id !== item.request.id) {
      const isHere = round.some(({ request }) => request.id === saver.id);
      return { outcome: 'not sent', why: isHere ? `${saver.name} did not save ${variable}` : `${saver.name} saves ${variable}, and it isn't in this run` };
    }
    return { outcome: 'failed', why: variable ? `${variable} has no value` : message };
  }
  const failed = result.assertions.find(({ passed }) => !passed);
  if (failed) return { outcome: 'failed', why: reasonOf(failed), plainWhy: plainReasonOf(failed), check: titleOf(failed) };
  return { outcome: 'failed', why: missingValue(item) ?? result.error };
}

/** What the engine says when a value to save isn't in the response, in words */
export function missingValue({ request, result }: RunItem): string | undefined {
  const expression = /^(res\S+) is missing from the response/.exec(result?.error ?? '')?.[1];
  if (!expression) return undefined;
  const name = withFileParts(request).actions?.find(({ selector }: any) => selector.expression === expression)?.variable.name;
  return `${name ?? 'A value'} was not saved: the response has no ${/^res\.headers/.test(expression) ? `header ${headerName(expression)}` : jsonPath(expression).replace(/^\$\.?/, '') || 'body'}`;
}

export function rowsOf(run: Run, { places, savers }: Context): Row[] {
  const rounds = new Map<number, RunItem[]>();
  for (const item of run.items) rounds.set(item.round, [...(rounds.get(item.round) ?? []), item]);
  return run.items.map((item, index) => ({
    key: String(index),
    id: item.request.id,
    name: item.request.name,
    method: item.request.method,
    // A suite has its own order, so its requests can't be put together by folder
    folder: run.suite ? '' : places.get(item.request.id) ?? '',
    round: item.round,
    ...(item.result?.status && { status: item.result.status, time: item.result.time }),
    ...judge(item, rounds.get(item.round)!, savers),
    item,
  }));
}
export const rowsOfPast = (run: PastRun): Row[] => run.items.map((item, index) => ({ key: String(index), round: 0, ...item }));

/** What stays of a run. A request that was sent in several rounds counts as failed when it failed once. */
export function toPast(run: Run, collectionId: string, rows: Row[]): PastRun {
  const byRequest = new Map<string, Row[]>();
  const seen = new Map<string, number>();
  for (const row of rows) {
    // A suite can have the same request twice
    const count = seen.get(`${row.round} ${row.id}`) ?? 0;
    seen.set(`${row.round} ${row.id}`, count + 1);
    const key = `${row.id} ${count}`;
    byRequest.set(key, [...(byRequest.get(key) ?? []), row]);
  }
  return {
    id: run.id, collectionId, at: run.at, environment: run.environment, suite: run.suite, took: run.time, rounds: run.rounds?.length ?? 1,
    ...(run.retries && { retries: run.retries }), ...(run.status === 'cancelled' && { isStopped: true }),
    items: [...byRequest.values()].map((all) => {
      const worst = all.find(({ outcome }) => outcome === 'failed') ?? all.find(({ outcome }) => outcome !== 'passed') ?? all[0];
      const times = all.flatMap(({ time }) => time ?? []);
      const why = worst.plainWhy ?? worst.why;
      return {
        id: worst.id, name: worst.name, method: worst.method, folder: worst.folder,
        outcome: worst.outcome === 'waiting' || worst.outcome === 'running' ? 'not sent' : worst.outcome,
        ...(worst.status && { status: worst.status }), ...(times.length && { time: Math.round(times.reduce((sum, time) => sum + time, 0) / times.length) }),
        ...(why && { why }), ...(worst.check && { check: worst.check }),
      };
    }),
  };
}

export const RUNS = 'runs';
const MOST_OF_ONE = 20;
const MOST_CHARACTERS = 1_000_000;

/** Lets go of the oldest runs: past 20 of a collection, and past what they may take together */
export function trimRuns(runs: PastRun[]): PastRun[] {
  const counts: Record<string, number> = {};
  let size = 0;
  return [...runs].sort((a, b) => b.at - a.at).filter((run) => {
    counts[run.collectionId] = (counts[run.collectionId] ?? 0) + 1;
    const length = JSON.stringify(run).length;
    if (counts[run.collectionId] > MOST_OF_ONE || size + length > MOST_CHARACTERS) return false;
    size += length;
    return true;
  });
}
export const forgetRuns = (collectionIds: string[]) =>
  updateStored<PastRun[]>(RUNS, [], (all) => all.filter(({ collectionId }) => !collectionIds.includes(collectionId)));

/** Earlier runs that can be compared with this one: the same suite in the same environment, newest first */
export const runsBefore = (runs: PastRun[], { id, at, environment, suite }: Pick<PastRun, 'id' | 'at' | 'environment' | 'suite'>): PastRun[] =>
  runs.filter((run) => run.id !== id && run.at < at && run.environment === environment && run.suite === suite);

const outcomeIn = (run: PastRun | undefined, id: string): PastItem | undefined => run?.items.find((item) => item.id === id);

/** What a request's outcome means next to the runs before it */
export function newsOf({ id, outcome }: Pick<Row, 'id' | 'outcome'>, before: PastRun[]): { tag?: 'new failure' | 'fixed' | 'again'; times?: number; isChanged: boolean } {
  const last = outcomeIn(before[0], id);
  if (!last || outcome === 'waiting' || outcome === 'running') return { isChanged: false };
  const isChanged = last.outcome !== outcome;
  if (outcome === 'passed') return { isChanged, ...(last.outcome === 'failed' && { tag: 'fixed' as const }) };
  if (outcome !== 'failed') return { isChanged };
  if (last.outcome === 'passed') return { isChanged, tag: 'new failure' };
  const end = before.findIndex((run) => outcomeIn(run, id)?.outcome !== 'failed');
  const times = 1 + (end < 0 ? before.length : end);
  return { isChanged, ...(times >= 3 && { tag: 'again' as const, times }) };
}

export interface Difference { id: string; name: string; method: string; before?: PastItem; after?: PastItem; isChanged: boolean }
/** Two runs next to each other, in the order of the newer one */
export function compareRuns(before: PastRun, after: PastRun): Difference[] {
  const ids = [...new Set([...after.items, ...before.items].map(({ id }) => id))];
  return ids.map((id) => {
    const [a, b] = [outcomeIn(before, id), outcomeIn(after, id)];
    return { id, name: (b ?? a)!.name, method: (b ?? a)!.method, before: a, after: b, isChanged: a?.outcome !== b?.outcome || a?.status !== b?.status };
  });
}

/** Requests that failed in several of these runs, with what those failures have in common */
export function oftenFailing(runs: PastRun[]): { id: string; name: string; method: string; failed: number; of: number; notes: string[] }[] {
  const found = new Map<string, { item: PastItem; run: PastRun }[]>();
  for (const run of runs) for (const item of run.items) found.set(item.id, [...(found.get(item.id) ?? []), { item, run }]);
  return [...found].flatMap(([id, all]) => {
    const failures = all.filter(({ item }) => item.outcome === 'failed');
    if (failures.length < 2 || failures.length / all.length < 0.25) return [];
    const reasons = new Set(failures.map(({ item }) => item.check ?? item.why));
    const places = new Set(failures.map(({ run }) => run.environment));
    const isOnlyThere = places.size === 1 && all.some(({ run }) => !places.has(run.environment));
    const [reason] = reasons;
    return [{
      id, name: all[0].item.name, method: all[0].item.method, failed: failures.length, of: all.length,
      notes: [...(reasons.size === 1 && reason ? [failures[0].item.check ? `Always the same check: ${reason}` : reason] : []), ...(isOnlyThere ? [`Only on ${[...places][0]}`] : [])],
    }];
  }).sort((a, b) => b.failed / b.of - a.failed / a.of).slice(0, 5);
}
