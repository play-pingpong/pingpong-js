import type { Assertion, ProjectAssertion } from '@pingpong-js/core';

/** The size of a response isn't part of the PingPong format, so only the extension can check it */
export const SIZE = 'size';

const OPERATORS: Record<string, string> = {
  equals: 'eq',
  is: 'eq',
  notEquals: 'neq',
  greaterThan: 'gt',
  greaterThanOrEqual: 'gte',
  lessThan: 'lt',
  lessThanOrEqual: 'lte',
  exists: 'isDefined',
  notExists: 'isUndefined',
  jsonPath: 'isDefined',
};

/** `['users', 0, 'name']` becomes `res.body.users[0].name` */
export const expressionOf = (path: (string | number)[]): string =>
  'res.body' + path.map((step) => (typeof step === 'number' ? `[${step}]` : /^[A-Za-z_$][\w$]*$/.test(step) ? `.${step}` : step.includes("'") ? `["${step}"]` : `['${step}']`)).join('');

/** `$.users[0].name` becomes `res.body.users[0].name` */
export const bodyExpression = (jsonPath: string): string =>
  expressionOf(jsonPath.replace('$', '').split(/[.[\]/]+/).filter(Boolean).map((step) => step.replace(/^['"]|['"]$/g, '')).map((step) => (/^\d+$/.test(step) ? Number(step) : step)));

export const headerName = (expression: string): string => expression.replace(/^res\.headers(\.|\[['"])/, '').replace(/['"]\]$/, '');
/** The other way around: `res.body.users[0].name` becomes `$.users[0].name` */
export const jsonPath = (expression: string): string => expression.replace(/^res\.(text|body)/, '').replace(/^(?=.)/, '$');

/** Headers and the raw body are always text, but the format reads an unquoted `200` or `true` as another type. */
export function quoteText(text: string): string {
  return /^(true|false|null|undefined|-?\d[^]*|(["'])[^]*\2|\s[^]*|[^]*\s|[^]*\{\{[^]*)$/.test(text) ? `"${text}"` : text;
}

export function unquoteText(value: string): string {
  return /^(["'])[^]*\1$/.test(value) ? value.slice(1, -1) : value;
}

/** Reads an assertion that was saved before the extension used the PingPong format. New ones stay as they are. */
export function toProjectAssertion(saved: Assertion | ProjectAssertion): ProjectAssertion {
  if ('expression' in saved) return saved;
  const { type, condition, field, jsonPath, expected, message } = saved;
  const operator = OPERATORS[condition] ?? condition;
  const text = String(expected ?? '');
  const describe = (expression: string, value = text): ProjectAssertion => ({
    expression,
    operator,
    ...(!['isDefined', 'isUndefined'].includes(operator) && { value }),
    ...(message && { description: message }),
  });
  const quoted = ['matches', 'notMatches'].includes(operator) ? text : quoteText(text);

  switch (type) {
    case 'status':
      return describe('res.status');
    case 'time':
      return describe('res.responseTime');
    case 'size':
      return describe(SIZE);
    case 'header':
      return describe(`res.headers['${(field ?? '').toLowerCase()}']`, quoted);
    case 'body': {
      const path = condition === 'jsonPath' ? jsonPath || text : jsonPath;
      if (path) return describe(bodyExpression(path), typeof expected === 'string' ? quoted : text);
      return describe('res.text', quoted);
    }
    default:
      // Custom checks were JavaScript, which never ran. The engine reports them as unsupported.
      return { expression: text || type, operator: 'isTruthy' };
  }
}
