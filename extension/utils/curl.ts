import type { ProjectPart } from '@pingpong-js/core';
import { partRows, toDraft, type Draft, type RequestData } from './draft';

const quote = (text: string): string => `'${text.replace(/'/g, "'\\''")}'`;

/** The request as a command for a terminal. Variables stay as {{names}}. */
export function toCurl({ method, url, headers, auth, body, multipart, graphql }: RequestData): string {
  const key = auth.type === 'apikey' && auth.key ? { name: auth.key, value: auth.value ?? '' } : null;
  const full = key && auth.placement === 'query' ? `${url}${url.includes('?') ? '&' : '?'}${encodeURIComponent(key.name)}=${encodeURIComponent(key.value)}` : url;
  const parts = [`curl ${method === 'GET' ? '' : method === 'HEAD' ? '-I ' : `-X ${method} `}${quote(full)}`];
  for (const [name, value] of Object.entries(headers)) parts.push(`-H ${quote(`${name}: ${value}`)}`);
  if (key && auth.placement !== 'query') parts.push(`-H ${quote(`${key.name}: ${key.value}`)}`);
  if (auth.type === 'basic') parts.push(`-u ${quote(`${auth.username ?? ''}:${auth.password ?? ''}`)}`);
  if (auth.type === 'bearer') parts.push(`-H ${quote(`Authorization: Bearer ${auth.token ?? ''}`)}`);
  if (auth.type === 'oauth2') parts.push(`-H ${quote('Authorization: Bearer {{access_token}}')}`);
  for (const { name, type, value, enabled } of partRows(multipart)) if (enabled) parts.push(type === 'file' ? `-F ${quote(`${name}=@${value}`)}` : `--form-string ${quote(`${name}=${value}`)}`);
  if (graphql) parts.push(`-H 'Content-Type: application/json'`, `--data-raw ${quote(`{"query":${JSON.stringify(graphql.query)},"variables":${graphql.variables.trim() || '{}'}}`)}`);
  if (body && !['GET', 'HEAD'].includes(method)) parts.push(`--data-raw ${quote(body)}`);
  return parts.join(' \\\n  ');
}

const ESCAPES: Record<string, string> = { n: '\n', r: '\r', t: '\t' };

/** Splits a command the way a shell does */
function words(text: string): string[] {
  const found: string[] = [];
  let word: string | null = null;
  const token = /\\\r?\n|\$'((?:\\[^]|[^'\\])*)'|'([^']*)'|"((?:\\[^]|[^"\\])*)"|\\([^])|(\s+)|([^])/g;
  for (const [, ansi, single, double, escaped, space, plain] of text.matchAll(token)) {
    if (space !== undefined) {
      if (word !== null) found.push(word);
      word = null;
    } else if (ansi !== undefined) {
      word = (word ?? '') + ansi.replace(/\\u([0-9a-f]{4})|\\([^])/gi, (_, code, char) => (code ? String.fromCharCode(parseInt(code, 16)) : ESCAPES[char] ?? char));
    } else {
      const part = single ?? double?.replace(/\\\r?\n/g, '').replace(/\\(["\\$`])/g, '$1') ?? escaped ?? plain;
      if (part !== undefined) word = (word ?? '') + part;
    }
  }
  return word === null ? found : [...found, word];
}

const SHORT: Record<string, string> = { X: 'request', H: 'header', d: 'data', u: 'user', A: 'user-agent', b: 'cookie', e: 'referer', I: 'head', G: 'get', o: 'output', m: 'max-time', x: 'proxy', w: 'write-out', c: 'cookie-jar', F: 'form' };
const WITH_VALUE = new Set(['request', 'header', 'data', 'data-raw', 'data-binary', 'data-ascii', 'data-urlencode', 'json', 'user', 'user-agent', 'cookie', 'referer', 'url', 'output', 'max-time', 'connect-timeout', 'proxy', 'write-out', 'cookie-jar', 'form', 'form-string', 'cacert', 'cert', 'key', 'retry']);

/** What a curl command sends, or null when the text isn't one */
export function fromCurl(text: string): Pick<Draft, 'method' | 'url' | 'params' | 'headers' | 'auth' | 'bodyType' | 'body' | 'form' | 'parts'> | null {
  const [command, ...args] = words(text.trim());
  if (command !== 'curl') return null;

  let method = '';
  let url = '';
  let auth: RequestData['auth'] = { type: 'none' };
  let asQuery = false;
  const headers: Record<string, string> = {};
  const data: string[] = [];
  const multipart: ProjectPart[] = [];
  const addHeader = (name: string, value: string) => {
    if (!Object.keys(headers).some((existing) => existing.toLowerCase() === name.toLowerCase())) headers[name] = value;
  };

  for (let i = 0; i < args.length; i++) {
    const [, long, attached, letters] = /^(?:--([\w-]+)(?:=([^]*))?|-(\w[^]*))$/.exec(args[i]) ?? [];
    if (long === undefined && letters === undefined) {
      url ||= args[i];
      continue;
    }
    // Short flags can be written together (-sSL), and the last one can have its value attached (-XPOST)
    const flags: [string, string | undefined][] = long !== undefined ? [[long, attached]] : [];
    for (let at = 0; letters && at < letters.length; at++) {
      const name = SHORT[letters[at]] ?? letters[at];
      const takesRest = WITH_VALUE.has(name) && at + 1 < letters.length;
      flags.push([name, takesRest ? letters.slice(at + 1) : undefined]);
      if (takesRest) break;
    }
    for (const [name, given] of flags) {
      const value = WITH_VALUE.has(name) ? given ?? args[++i] ?? '' : '';
      if (name === 'request') method = value.toUpperCase();
      else if (name === 'url') url ||= value;
      else if (name === 'head') method ||= 'HEAD';
      else if (name === 'get') asQuery = true;
      else if (name === 'header') {
        const colon = value.indexOf(':');
        if (colon > 0) headers[value.slice(0, colon).trim()] = value.slice(colon + 1).trim();
      } else if (name === 'user') {
        const [username, ...password] = value.split(':');
        auth = { type: 'basic', username, password: password.join(':') };
      } else if (name === 'user-agent') headers['User-Agent'] = value;
      else if (name === 'cookie') headers.Cookie = value;
      else if (name === 'referer') headers.Referer = value;
      else if (name === 'form' || name === 'form-string') {
        const [, key, text] = /^([^=]*)=([^]*)$/.exec(value) ?? ['', value, ''];
        // After the value can be settings, such as ;type=image/png
        const [, file, type] = (name === 'form' && /^[@<]"?([^";]+)"?(?:;.*?\btype=([^;]+))?/.exec(text)) || [];
        multipart.push(file ? { name: key, type: 'file', value: [file.split('/').pop()!], ...(type && { contentType: type }) } : { name: key, type: 'text', value: text });
      } else if (name === 'json') {
        data.push(value);
        addHeader('Content-Type', 'application/json');
        addHeader('Accept', 'application/json');
      } else if (name === 'data-urlencode') {
        const [key, ...rest] = value.split('=');
        data.push(rest.length ? `${key}=${encodeURIComponent(rest.join('='))}` : encodeURIComponent(key));
      } else if (name.startsWith('data')) data.push(value);
    }
  }
  if (!url) return null;
  if (!/^\w+:\/\/|^\{\{/.test(url)) url = `http://${url}`;

  const body = data.join('&');
  if (asQuery && body) url += `${url.includes('?') ? '&' : '?'}${body}`;
  const hasBody = data.length > 0 && !asQuery;
  if (hasBody) addHeader('Content-Type', 'application/x-www-form-urlencoded');
  const { settings: _settings, assertions: _assertions, actions: _actions, graphql: _graphql, ...draft } = toDraft({ method: method || (hasBody || multipart.length ? 'POST' : 'GET'), url, headers, auth, body: hasBody ? body : '', ...(multipart.length && { multipart }) });
  return draft;
}
