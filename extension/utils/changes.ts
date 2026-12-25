import type { Draft, RequestData } from './draft';
import { partRows, queryFields, toRequest } from './draft';
import { isCredentialHeader } from './backup';
import { titleOf } from './checks';
import { compareLines } from './compare';
import { DEFAULT_SETTINGS, sendingOf } from './project';

// Says what is different between a request as it is saved and as it is in a tab

/** Something that is only on one side has nothing on the other */
export interface Change { what: string; before?: string; after?: string }
interface Version { name: string; draft: Draft }

const HIDDEN = '\u2022'.repeat(8);
const AUTH: Record<string, string> = { none: 'No auth', inherit: 'From its folder or collection', bearer: 'Bearer token', basic: 'Basic auth', apikey: 'API key', oauth2: 'OAuth 2.0' };

/** Lists by name. A name that is there twice is compared in order. */
function inList(what: string, before: [string, string][], after: [string, string][]): Change[] {
  const keyed = (list: [string, string][]) => {
    const counts = new Map<string, number>();
    return new Map(list.map(([name, value]) => {
      const key = name.toLowerCase();
      counts.set(key, (counts.get(key) ?? 0) + 1);
      return [`${key} ${counts.get(key)}`, `${name}: ${value}`];
    }));
  };
  const [old, now] = [keyed(before), keyed(after)];
  return [...new Set([...old.keys(), ...now.keys()])].filter((key) => old.get(key) !== now.get(key)).map((key) => ({ what, before: old.get(key), after: now.get(key) }));
}
const inText = (what: string, before = '', after = ''): Change[] =>
  before === after ? [] : compareLines(before.split('\n'), after.split('\n')).flatMap((row) => (row.kind === 'changed' ? [{
    what: before.includes('\n') || after.includes('\n') ? `${what}, line ${(row.after ?? row.before)!.number}` : what, before: row.before?.text.trim() || undefined, after: row.after?.text.trim() || undefined,
  }] : [])).filter((change) => change.before !== change.after);
const inOne = (what: string, before: unknown, after: unknown): Change[] => (before === after ? [] : [{ what, before: String(before ?? ''), after: String(after ?? '') }]);

export function changesIn(saved: Version, now: Version): Change[] {
  const [a, b] = [toRequest(saved.draft), toRequest(now.draft)];
  const address = ({ url }: RequestData) => url.replace(/\?[^#]*/, '');
  const off = (list: RequestData['disabledParams'] = []) => list.map(({ name, value }): [string, string] => [name, `${value} (off)`]);
  const params = (data: RequestData) => [...queryFields(data.url).map(({ name, value }): [string, string] => [name, value]), ...off(data.disabledParams)];
  // What is in them can be a token
  const headers = (data: RequestData) => [...Object.entries(data.headers), ...off(data.disabledHeaders)];
  const hide = ({ what, before, after }: Change): Change => {
    const name = (after ?? before)!.split(':')[0];
    return isCredentialHeader(name) ? { what, before: before && `${name}: ${HIDDEN}`, after: after && `${name}: ${before ? 'another value' : HIDDEN}` } : { what, before, after };
  };
  const parts = (data: RequestData) => partRows(data.multipart).map(({ name, value, enabled }): [string, string] => [name, enabled ? value : `${value} (off)`]);
  const checks = (data: RequestData) => (data.assertions ?? []).map(({ expression, operator, value, disabled }): string => `${titleOf({ type: expression, condition: operator, expected: value })}${disabled ? ' (off)' : ''}`);
  const values = (data: RequestData) => (data.actions ?? []).map(({ variable, selector }): [string, string] => [variable.name, selector.expression]);
  const checkRows = [
    ...checks(a).filter((check) => !checks(b).includes(check)).map((before): Change => ({ what: 'Check', before })),
    ...checks(b).filter((check) => !checks(a).includes(check)).map((after): Change => ({ what: 'Check', after })),
  ];
  const [authA, authB] = [AUTH[a.auth.type], AUTH[b.auth.type]];
  const [sendingA, sendingB] = [a, b].map((data) => sendingOf(data.requestSettings ?? DEFAULT_SETTINGS));
  const seconds = (timeout?: number) => (timeout === undefined ? 'Not set' : `${timeout / 1000} seconds`);
  const yes = (value?: boolean) => (value === undefined ? 'Not set' : value ? 'Yes' : 'No');
  return [
    ...inOne('Name', saved.name, now.name),
    ...inOne('Method', a.method, b.method),
    ...inOne('Address', address(a), address(b)),
    ...inList('Parameter', params(a), params(b)),
    ...(JSON.stringify(a.auth) === JSON.stringify(b.auth) ? [] : [{ what: 'Auth', before: authA, after: authA === authB ? `${authB}, changed` : authB }]),
    ...inList('Header', headers(a), headers(b)).map(hide),
    ...inText('Body', a.body, b.body),
    ...inList('Form field', off(a.disabledForm), off(b.disabledForm)),
    ...inList('Form field', parts(a), parts(b)),
    ...inText('Query', a.graphql?.query, b.graphql?.query),
    ...inText('Query variables', a.graphql?.variables, b.graphql?.variables),
    ...checkRows,
    ...inList('Saved value', values(a), values(b)),
    ...inOne('Timeout', seconds(sendingA.timeout), seconds(sendingB.timeout)),
    ...inOne('User-Agent', a.requestSettings?.userAgent, b.requestSettings?.userAgent),
    ...inOne('Follow redirects', yes(sendingA.followRedirects), yes(sendingB.followRedirects)),
    ...inOne('Save to history', yes(a.requestSettings?.autoSaveHistory), yes(b.requestSettings?.autoSaveHistory)),
  ];
}
