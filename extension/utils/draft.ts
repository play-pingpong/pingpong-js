import type { AssertionResult, ProjectAction, ProjectAssertion, ProjectOAuth2, ProjectPart } from '@pingpong-js/core';
import { toProjectAssertion } from './assertions';
import { DEFAULT_SETTINGS, contentTypeOf, encodeForm, queryPairs, settingsOf, withFileParts } from './project';

/** A request as it is saved and sent. Entries that are switched off are kept apart, so they are never sent. */
export interface RequestData {
  method: string;
  url: string;
  headers: Record<string, string>;
  auth: Auth;
  body: string;
  /** A form with files, in place of `body`. Files are here by name only. */
  multipart?: ProjectPart[];
  /** A GraphQL request, in place of `body` */
  graphql?: { query: string; variables: string };
  /** Values to save from the response */
  actions?: ProjectAction[];
  requestSettings?: {
    userAgent: string; followRedirects: boolean; httpVersion: '1.1' | '2'; timeout: number; autoSaveHistory: boolean;
    /** Those that the request sets itself although they have the value of the default. The others come from its folder or collection. */
    own?: ('timeout' | 'followRedirects')[];
  };
  assertions?: ProjectAssertion[];
  disabledParams?: Pair[];
  disabledHeaders?: Pair[];
  disabledForm?: Pair[];
}

export type Auth = Partial<Pick<ProjectOAuth2, 'flow' | 'authorizationUrl' | 'accessTokenUrl' | 'credentials' | 'scope'>> & {
  type: 'none' | 'basic' | 'bearer' | 'inherit' | 'apikey' | 'oauth2';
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
  /** Why there is no response. `variable` has no value, and `origin` is the server that didn't answer. */
  error?: { title: string; message: string; variable?: string; origin?: string };
}

type Pair = { name: string; value: string };
export type Field = Pair & { enabled: boolean };
/** Part of a form with files. The value of a file is its name. */
export type Part = Field & { type: 'text' | 'file'; contentType?: string };
export type BodyType = 'none' | 'json' | 'text' | 'xml' | 'form' | 'multipart' | 'graphql';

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
  parts: Part[];
  graphql: { query: string; variables: string };
  assertions: ProjectAssertion[];
  actions: ProjectAction[];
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
  method: 'GET', url: '', params: [], headers: [], auth: { type: 'none' }, bodyType: 'none', body: '', form: [], parts: [], graphql: { query: '', variables: '' }, assertions: [], actions: [], settings,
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

/** One row for each part. The format can list several files in one. */
export const partRows = (parts: ProjectPart[] = []): Part[] =>
  parts.flatMap(({ name, type, value, contentType, disabled }) =>
    (Array.isArray(value) && value.length ? value : [value].flat().concat('').slice(0, 1)).map((item) => ({ name, value: item, type, ...(contentType && { contentType }), enabled: !disabled })));
const toParts = (rows: Part[]): ProjectPart[] =>
  rows.filter(({ name }) => name).map(({ name, type, value, contentType, enabled }) => ({ name, type, value: type === 'file' ? [value].filter(Boolean) : value, ...(contentType && { contentType }), ...(!enabled && { disabled: true }) }));

/** Opens a saved request, whatever version of the extension saved it */
export function toDraft(saved: any): Draft {
  const request = withFileParts(saved);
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
    bodyType: request.graphql ? 'graphql' : request.multipart ? 'multipart' : form.length ? 'form' : bodyType,
    body,
    form,
    parts: partRows(request.multipart),
    graphql: request.graphql ?? { query: '', variables: '' },
    assertions: (request.assertions ?? []).map(toProjectAssertion),
    actions: request.actions,
    settings: settingsOf(request),
  };
}

/** What to save and send */
export function toRequest({ method, url, params, headers, auth, bodyType, body, form, parts, graphql, assertions, actions, settings }: Draft): RequestData {
  return {
    method,
    url,
    headers: Object.fromEntries(headers.filter(isOn).map(({ name, value }) => [name, value])),
    auth,
    body: bodyType === 'form' ? formBody(form, body) : ['json', 'text', 'xml'].includes(bodyType) ? body : '',
    // Always here, so saving a request replaces the body it had
    multipart: bodyType === 'multipart' ? toParts(parts) : undefined,
    graphql: bodyType === 'graphql' ? graphql : undefined,
    assertions,
    // One without a name yet is still being typed
    actions: actions.filter(({ variable }) => variable.name),
    requestSettings: { ...settings, own: settings.own ?? [] },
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
  return {
    ...draft, bodyType,
    headers: contentType ? [...others, turnedOn({ name: 'Content-Type', value: contentType })] : others,
    // Fields that were typed for one kind of form come along to the other
    ...(bodyType === 'multipart' && !draft.parts.length && { parts: draft.form.map((field) => ({ ...field, type: 'text' as const })) }),
    ...(bodyType === 'form' && !draft.form.length && { form: draft.parts.filter(({ type }) => type === 'text').map(({ name, value, enabled }) => ({ name, value, enabled })) }),
    ...(bodyType === 'graphql' && draft.method === 'GET' && { method: 'POST' }),
  };
}

/** The same request, however its parts are ordered. A browser can store them in another order. */
export function hasSameContent(a: RequestData, b: RequestData): boolean {
  const text = (data: RequestData) => JSON.stringify(toRequest(toDraft(data)), (_key, value) =>
    value && typeof value === 'object' && !Array.isArray(value) ? Object.fromEntries(Object.entries(value).sort(([one], [other]) => (one < other ? -1 : 1))) : value);
  return a.method === b.method && a.url === b.url && text(a) === text(b);
}

export const isSameDraft = (a: Draft, b: Draft): boolean => JSON.stringify(toRequest(a)) === JSON.stringify(toRequest(b));

/** The part of a url that tells requests apart */
export const shortUrl = (url: string): string => url.replace(/^([a-z]+:\/\/[^/?#]*|\{\{[^{}]*\}\})/i, '') || url || '/';
