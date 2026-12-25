import type { AssertionResult, ProjectAssertion } from '@pingpong-js/core';
import { toProjectAssertion } from './assertions';
import { DEFAULT_SETTINGS, contentTypeOf, encodeForm, queryPairs } from './project';

/** A request as it is saved and sent. Entries that are switched off are kept apart, so they are never sent. */
export interface RequestData {
  method: string;
  url: string;
  headers: Record<string, string>;
  auth: Auth;
  body: string;
  requestSettings?: { userAgent: string; followRedirects: boolean; httpVersion: '1.1' | '2'; timeout: number; autoSaveHistory: boolean };
  assertions?: ProjectAssertion[];
  disabledParams?: Pair[];
  disabledHeaders?: Pair[];
  disabledForm?: Pair[];
}

export type Auth = {
  type: 'none' | 'basic' | 'bearer' | 'inherit' | 'apikey';
  username?: string;
  password?: string;
  token?: string;
  key?: string;
  value?: string;
  placement?: 'header' | 'query';
};

export interface ResponseData {
  status: number;
  statusText: string;
  headers: Record<string, string | string[]>;
  body: string;
  /** The bytes of a body that isn't valid text, such as an image */
  base64?: string;
  /** The history had no room for the body */
  isBodyLeftOut?: boolean;
  size: number;
  time: number;
  timestamp?: string;
  assertions?: AssertionResult[];
  /** Why there is no response */
  error?: { title: string; message: string };
}

type Pair = { name: string; value: string };
export type Field = Pair & { enabled: boolean };
export type BodyType = 'none' | 'json' | 'text' | 'xml' | 'form';

/** A request while it is being edited */
export interface Draft {
  method: string;
  url: string;
  /** Query parameters. The enabled ones are in `url` too. */
  params: Field[];
  headers: Field[];
  auth: Auth;
  bodyType: BodyType;
  body: string;
  form: Field[];
  assertions: ProjectAssertion[];
  settings: NonNullable<RequestData['requestSettings']>;
}

const CONTENT_TYPES: Partial<Record<BodyType, string>> = {
  json: 'application/json',
  text: 'text/plain',
  xml: 'application/xml',
  form: 'application/x-www-form-urlencoded',
};

const decode = (text: string): string => {
  try {
    return decodeURIComponent(text.replace(/\+/g, ' '));
  } catch {
    return text;
  }
};
const isOn = ({ name, enabled }: Field): boolean => enabled && name !== '';
const turnedOn = ({ name, value }: Pair): Field => ({ name, value, enabled: true });
const turnedOff = ({ name, value }: Pair): Field => ({ name, value, enabled: false });
const offIn = (fields: Field[]): Pair[] => fields.filter(({ name, enabled }) => name && !enabled).map(({ name, value }) => ({ name, value }));

export const queryFields = (url: string): Field[] =>
  queryPairs(url).map(([name, value]) => turnedOn({ name: decode(name), value: decode(value) }));

/** Puts parameters in the url. The ones that were already there stay exactly as they were typed. */
export function withQuery(url: string, params: Field[]): string {
  const [, base, hash = ''] = /^([^?#]*)(?:\?[^#]*)?(#.*)?$/.exec(url) ?? ['', url];
  const typed = (/\?([^#]*)/.exec(url)?.[1] ?? '').split('&').filter(Boolean);
  const query = params.filter(isOn).map(({ name, value }) => {
    const index = typed.findIndex((text) => {
      const [first, ...rest] = text.split('=');
      return decode(first) === name && decode(rest.join('=')) === value;
    });
    return index < 0 ? encodeForm([[name, value]]) : typed.splice(index, 1)[0];
  });
  return base + (query.length ? `?${query.join('&')}` : '') + hash;
}

export const newDraft = (settings: Draft['settings'] = DEFAULT_SETTINGS): Draft => ({
  method: 'GET', url: '', params: [], headers: [], auth: { type: 'none' }, bodyType: 'none', body: '', form: [], assertions: [], settings,
});

function bodyTypeOf(body: string, contentType: string): BodyType {
  if (!body.trim()) return 'none';
  if (/x-www-form-urlencoded/i.test(contentType)) return 'form';
  if (/\bxml\b/i.test(contentType)) return 'xml';
  if (/json/i.test(contentType)) return 'json';
  if (contentType) return 'text';
  try {
    JSON.parse(body.replace(/\{\{[^{}]*\}\}/g, '0'));
    return 'json';
  } catch {
    return 'text';
  }
}

/** Opens a saved request, whatever version of the extension saved it */
export function toDraft(request: any): Draft {
  const headers: [string, string][] = Object.entries(request.headers ?? {}).map(([name, value]) => [name, String(Array.isArray(value) ? value[0] : value)]);
  const body = request.body || '';
  const bodyType = bodyTypeOf(body, contentTypeOf(request.headers));
  const form = [...(bodyType === 'form' ? [...new URLSearchParams(body)].map(([name, value]) => turnedOn({ name, value })) : []), ...(request.disabledForm ?? []).map(turnedOff)];
  return {
    method: request.method || 'GET',
    url: request.url || '',
    params: [...queryFields(request.url || ''), ...(request.disabledParams ?? []).map(turnedOff)],
    headers: [...headers.map(([name, value]) => turnedOn({ name, value })), ...(request.disabledHeaders ?? []).map(turnedOff)],
    auth: request.auth ?? { type: 'none' },
    bodyType: form.length ? 'form' : bodyType,
    body,
    form,
    assertions: (request.assertions ?? []).map(toProjectAssertion),
    settings: { ...DEFAULT_SETTINGS, ...request.requestSettings },
  };
}

/** What to save and send */
export function toRequest({ method, url, params, headers, auth, bodyType, body, form, assertions, settings }: Draft): RequestData {
  return {
    method,
    url,
    headers: Object.fromEntries(headers.filter(isOn).map(({ name, value }) => [name, value])),
    auth,
    body: bodyType === 'none' ? '' : bodyType === 'form' ? formBody(form, body) : body,
    assertions,
    requestSettings: settings,
    disabledParams: offIn(params),
    disabledHeaders: offIn(headers),
    disabledForm: offIn(form),
  };
}

/** An untouched form body stays exactly as it was saved */
function formBody(form: Field[], saved: string): string {
  const fields = form.filter(isOn).map(({ name, value }): [string, string] => [name, value]);
  const unchanged = JSON.stringify([...new URLSearchParams(saved)]) === JSON.stringify(fields);
  return unchanged ? saved : encodeForm(fields);
}

/** Changes the body type and the Content-Type header that goes with it */
export function withBodyType(draft: Draft, bodyType: BodyType): Draft {
  const others = draft.headers.filter(({ name }) => name.toLowerCase() !== 'content-type');
  const contentType = CONTENT_TYPES[bodyType];
  return { ...draft, bodyType, headers: contentType ? [...others, turnedOn({ name: 'Content-Type', value: contentType })] : others };
}

export const isSameDraft = (a: Draft, b: Draft): boolean => JSON.stringify(toRequest(a)) === JSON.stringify(toRequest(b));

/** The part of a url that tells requests apart */
export const shortUrl = (url: string): string => url.replace(/^([a-z]+:\/\/[^/?#]*|\{\{[^{}]*\}\})/i, '') || url || '/';
