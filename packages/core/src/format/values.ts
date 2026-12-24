/** The project asks for something wrong or unsupported. The step is an error, never a pass. */
export class FormatError extends Error {
  name = 'FormatError';
}

/**
 * `literal` values come from a server or a secret store. `{{...}}` inside them is not filled in,
 * otherwise a server could answer "{{password}}" and have the next request send it the password.
 */
export type Variables = Map<string, { value: unknown; literal?: boolean }>;

export function fillVariables(text: string, variables: Variables, open: string[] = []): string {
  if (typeof text !== 'string') throw new FormatError(`Expected text but found ${JSON.stringify(text)}`);
  return text.replace(/\{\{([^{}]*)\}\}/g, (_match, name: string) => {
    const variable = variables.get(name);
    if (!variable) throw new FormatError(`Unknown variable {{${name}}}`);
    if (variable.value === undefined) throw new FormatError(`Secret {{${name}}} has no value`);
    if (open.includes(name)) throw new FormatError(`Variable {{${name}}} refers back to itself`);
    if (typeof variable.value !== 'string') return JSON.stringify(variable.value);
    return variable.literal ? variable.value : fillVariables(variable.value, variables, [...open, name]);
  });
}

export interface ParsedResponse {
  status: number;
  statusText: string;
  responseTime: number;
  headers: Record<string, string>;
  /** Parsed JSON, or text when the body isn't JSON */
  body: unknown;
  /** The body exactly as it was received */
  text: string;
}

export function parseResponse(
  raw: { status: number; statusText?: string; headers: Record<string, string | string[]>; body: string },
  responseTime: number
): ParsedResponse {
  const headers = Object.fromEntries(
    Object.entries(raw.headers).map(([name, value]) => [name.toLowerCase(), Array.isArray(value) ? value.join(', ') : value])
  );
  let body: unknown = raw.body;
  try {
    body = JSON.parse(raw.body);
  } catch {
    // Not JSON, so it stays text
  }
  return { status: raw.status, statusText: raw.statusText ?? '', responseTime, headers, body, text: raw.body };
}

/** The path reads further into something missing or null. A field that isn't there is `undefined` instead. */
export const UNREADABLE = Symbol('unreadable');

const STEP = String.raw`\.[A-Za-z_$][\w$]*|\[(?:0|[1-9]\d*)\]|\['[^'\\]*'\]|\["[^"\\]*"\]`;
const PATH = new RegExp(`^res\\.(?:(status|statusText|responseTime|text)|(headers)(${STEP})|(body)((?:${STEP})*))$`);

/** Splits `res.body.items[0]` into `['body', 'items', '0']`. Anything that isn't a plain path is an error. */
export function parsePath(expression: string): string[] {
  const match = typeof expression === 'string' ? PATH.exec(expression) : null;
  if (!match) throw new FormatError(`Unsupported expression: ${expression}`);
  const steps = (match[3] ?? match[5] ?? '').match(new RegExp(STEP, 'g')) ?? [];
  return [
    match[1] ?? match[2] ?? match[4],
    ...steps.map((step) => (step[0] === '.' ? step.slice(1) : step.slice(1, -1).replace(/^['"]|['"]$/g, ''))),
  ];
}

export function readValue(expression: string, response: ParsedResponse): unknown {
  return parsePath(expression).reduce<unknown>((value, key) => {
    if (value === undefined || value === null || value === UNREADABLE) return UNREADABLE;
    if (typeof value === 'string') return key === 'length' ? value.length : undefined;
    return Object.prototype.hasOwnProperty.call(value, key) ? (value as Record<string, unknown>)[key] : undefined;
  }, response);
}
