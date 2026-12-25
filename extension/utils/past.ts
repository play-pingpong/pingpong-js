import { expressionOf, jsonPath } from './assertions';
import { queryFields, toDraft, toRequest, type RequestData } from './draft';
import type { Path } from './jsonTree';

// Says in words what a past request has to do with the requests around it, and with what is saved now

interface Sent { request: RequestData; environment?: string; timestamp: string; response: { status: number; time: number } }

/** The same method and address as written, whatever its variables were */
export const isSameRequest = (a: Pick<Sent, 'request'>, b: Pick<Sent, 'request'>): boolean => a.request.method === b.request.method && a.request.url === b.request.url;

const WEEK = 7 * 24 * 60 * 60 * 1000;
/** How often a request was sent in the week up to it, and how long it takes most of the time */
export function habitOf(item: Sent, history: Sent[]): { count: number; low: number; high: number } | null {
  const at = Date.parse(item.timestamp);
  const times = history
    .filter((other) => isSameRequest(other, item) && other.environment === item.environment && Date.parse(other.timestamp) > at - WEEK && Date.parse(other.timestamp) <= at)
    .map(({ response }) => response.time).sort((a, b) => a - b);
  if (times.length < 2) return null;
  // The slowest and fastest quarter are left out once there are enough to tell what is usual
  const cut = times.length >= 8 ? Math.floor(times.length / 4) : 0;
  return { count: times.length, low: times[cut], high: times[times.length - 1 - cut] };
}

function listChanges(what: string, before: [string, string][], after: [string, string][]): string[] {
  const [old, now] = [new Map(before.map(([name, value]) => [name.toLowerCase(), value])), new Map(after.map(([name, value]) => [name.toLowerCase(), value]))];
  const namesOf = (list: [string, string][], isIn: (key: string) => boolean) => list.filter(([name]) => isIn(name.toLowerCase())).map(([name]) => name).join(', ');
  const added = namesOf(after, (key) => !old.has(key));
  const gone = namesOf(before, (key) => !now.has(key));
  const changed = namesOf(after, (key) => old.has(key) && old.get(key) !== now.get(key));
  return [added && `has a new ${what}, ${added}`, gone && `no longer has the ${what} ${gone}`, changed && `has another value for the ${what} ${changed}`].filter(Boolean) as string[];
}

/** What is different in a saved request since it was sent, to follow its name: "has a new header, X-Trace" */
export function changesSince(sent: RequestData, saved: unknown): string[] {
  const [then, now] = [toRequest(toDraft(sent)), toRequest(toDraft(saved))];
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const address = ({ url }: RequestData) => url.replace(/\?.*$/, '');
  const params = ({ url }: RequestData) => queryFields(url).map(({ name, value }): [string, string] => [name, value]);
  const body = ({ body: text, multipart, graphql }: RequestData) => [text, multipart, graphql];
  return [
    ...(then.method === now.method ? [] : [`uses ${now.method}`]),
    ...(address(then) === address(now) ? [] : ['has another address']),
    ...listChanges('parameter', params(then), params(now)),
    ...listChanges('header', Object.entries(then.headers), Object.entries(now.headers)),
    ...(same(then.auth, now.auth) ? [] : ['has other auth']),
    ...(same(body(then), body(now)) ? [] : ['has another body']),
  ];
}

export type JsonChange = { path: Path } & (
  | { kind: 'added' | 'removed'; value: unknown }
  | { kind: 'changed' | 'length'; before: unknown; after: unknown }
);
const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);

/** The values that are different in two JSON bodies. A list that got longer or shorter counts as one difference. */
export function jsonChanges(before: unknown, after: unknown, path: Path = []): JsonChange[] {
  if (isObject(before) && isObject(after)) {
    return [...new Set([...Object.keys(before), ...Object.keys(after)])].flatMap((key): JsonChange[] => {
      const next = [...path, key];
      if (!Object.prototype.hasOwnProperty.call(after, key)) return [{ kind: 'removed', path: next, value: before[key] }];
      if (!Object.prototype.hasOwnProperty.call(before, key)) return [{ kind: 'added', path: next, value: after[key] }];
      return jsonChanges(before[key], after[key], next);
    });
  }
  if (Array.isArray(before) && Array.isArray(after)) {
    if (before.length !== after.length) return [{ kind: 'length', path, before: before.length, after: after.length }];
    return before.flatMap((item, index) => jsonChanges(item, after[index], [...path, index]));
  }
  return JSON.stringify(before) === JSON.stringify(after) ? [] : [{ kind: 'changed', path, before, after }];
}

const short = (value: unknown): string => {
  const text = typeof value === 'string' ? value || 'nothing' : JSON.stringify(value);
  return text.length > 40 ? `${text.slice(0, 40)}\u2026` : text;
};
/** Name and predicate: "status" and "went from pending to paid" */
export function wordsFor(change: JsonChange): [string, string] {
  const name = jsonPath(expressionOf(change.path)).replace(/^\$\.?/, '') || 'The body';
  if (change.kind === 'added') return [name, 'is new'];
  if (change.kind === 'removed') return [name, 'is gone'];
  const { before, after } = change as Extract<JsonChange, { kind: 'changed' | 'length' }>;
  if (change.kind === 'length') return [name, `has ${after} instead of ${before}`];
  const isLong = [before, after].some((value) => !!value && typeof value === 'object');
  return [name, isLong ? 'is different' : `went from ${short(before)} to ${short(after)}`];
}

export interface HeaderRow { name: string; before?: string; after?: string; isChanged: boolean }
/** Headers of two responses next to each other. These two say when it was answered, so they always differ. */
export function compareHeaders(before: Record<string, string | string[]>, after: Record<string, string | string[]>): HeaderRow[] {
  const read = (headers: Record<string, string | string[]>) => new Map(Object.entries(headers).map(([name, value]) => [name.toLowerCase(), [value].flat().join(', ')]));
  const [old, now] = [read(before), read(after)];
  return [...new Set([...old.keys(), ...now.keys()])].sort().map((name) => ({
    name, before: old.get(name), after: now.get(name), isChanged: old.get(name) !== now.get(name) && !['date', 'age'].includes(name),
  }));
}
