import { FormatError, UNREADABLE, fillVariables, parsePath, readValue } from './values.js';
import type { ParsedResponse, Variables } from './values.js';

export interface ProjectAssertion {
  expression: string;
  operator: string;
  value?: string;
  disabled?: boolean;
  description?: string | { content?: string };
}

type Check = (actual: unknown, expected: string) => boolean;

/** Reads an expected value: true, false, null and decimal numbers get those types, the rest is text. */
function parseExpected(text: string): string | number | boolean | null {
  const value = text.trim();
  if (value.includes('${')) throw new FormatError('"${" is not supported in an expected value');
  if (value === 'undefined') throw new FormatError('Use isUndefined or isDefined instead of the value "undefined"');
  if (value === 'true' || value === 'false' || value === 'null') return JSON.parse(value);
  if (/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(value)) return Number(value);
  return /^(["'])[^]*\1$/.test(value) ? value.slice(1, -1) : value;
}

const parseList = (text: string) => text.trim().replace(/^\[([^]*)\]$/, '$1').split(',').map(parseExpected);

const compareNumbers = (compare: (a: number, b: number) => boolean): Check => (actual, text) => {
  const expected = parseExpected(text);
  return typeof actual === 'number' && typeof expected === 'number' && compare(actual, expected);
};

const compareTexts = (compare: (a: string, b: string) => boolean): Check => (actual, text) => {
  const expected = parseExpected(text);
  return typeof actual === 'string' && typeof expected === 'string' && compare(actual, expected);
};

const contains: Check = (actual, text) => {
  const expected = parseExpected(text);
  return Array.isArray(actual) ? actual.includes(expected) : typeof actual === 'string' && actual.includes(String(expected));
};

// shortcut: JavaScript has no time limit for regular expressions, so a hostile pattern can hang; run suites in a worker before running strangers' projects unattended
const matches: Check = (actual, text) => {
  const pattern = text.trim().replace(/^\/([^]*)\/$/, '$1');
  // Skips escapes and [...] so that only real lookaround and backreferences are found
  for (const [token] of pattern.matchAll(/\\[^]|\[(?:\\[^]|[^\]\\])*\]|\(\?<?[=!]/g)) {
    if (/^(\\[1-9k]|\()/.test(token)) throw new FormatError('Lookaround and backreferences are not supported');
  }
  let regex: RegExp;
  try {
    regex = new RegExp(pattern);
  } catch {
    throw new FormatError(`Invalid regular expression: ${pattern}`);
  }
  return typeof actual === 'string' && regex.test(actual);
};

const isEqual: Check = (actual, text) => actual === parseExpected(text);
const isOneOf: Check = (actual, text) => parseList(text).some((item) => item === actual);

const WITH_VALUE = new Map<string, Check>(Object.entries<Check>({
  eq: isEqual,
  neq: (actual, text) => !isEqual(actual, text),
  gt: compareNumbers((a, b) => a > b),
  gte: compareNumbers((a, b) => a >= b),
  lt: compareNumbers((a, b) => a < b),
  lte: compareNumbers((a, b) => a <= b),
  between: (actual, text) => {
    const [low, high, ...rest] = parseList(text);
    return typeof actual === 'number' && typeof low === 'number' && typeof high === 'number' && !rest.length && actual >= low && actual <= high;
  },
  in: isOneOf,
  notIn: (actual, text) => !isOneOf(actual, text),
  contains,
  notContains: (actual, text) => !contains(actual, text) && (typeof actual === 'string' || Array.isArray(actual)),
  startsWith: compareTexts((a, b) => a.startsWith(b)),
  endsWith: compareTexts((a, b) => a.endsWith(b)),
  matches,
  notMatches: (actual, text) => !matches(actual, text) && (typeof actual === 'string' || actual === undefined),
  length: (actual, text) => (typeof actual === 'string' || Array.isArray(actual)) && actual.length === parseExpected(text),
}));

/** Number of items, or undefined when the value can't be empty */
const size = (actual: unknown) =>
  typeof actual === 'string' ? actual.length : typeof actual === 'object' && actual !== null ? Object.keys(actual).length : undefined;

const WITHOUT_VALUE = new Map<string, (actual: unknown) => boolean>(Object.entries<(actual: unknown) => boolean>({
  isEmpty: (actual) => size(actual) === 0,
  isNotEmpty: (actual) => (size(actual) ?? 0) > 0,
  isNull: (actual) => actual === null,
  isUndefined: (actual) => actual === undefined,
  isDefined: (actual) => actual !== undefined,
  isTruthy: (actual) => actual === true,
  isFalsy: (actual) => actual === false,
  isNumber: (actual) => typeof actual === 'number',
  isString: (actual) => typeof actual === 'string',
  isBoolean: (actual) => typeof actual === 'boolean',
  isArray: (actual) => Array.isArray(actual),
  isJson: (actual) => typeof actual === 'object' && actual !== null,
}));

/** Throws if the assertion can never be checked, so nothing has to be sent to find out. */
export function validateAssertion({ expression, operator, value }: ProjectAssertion): void {
  parsePath(expression);
  if (WITHOUT_VALUE.has(operator)) return;
  if (!WITH_VALUE.has(operator)) throw new FormatError(`Unknown operator: ${operator}`);
  if (typeof value !== 'string') throw new FormatError(`${expression} ${operator} needs a value written as text, in quotes`);
}

export function checkAssertion(assertion: ProjectAssertion, response: ParsedResponse, variables: Variables): boolean {
  validateAssertion(assertion);
  const actual = readValue(assertion.expression, response);
  const withoutValue = WITHOUT_VALUE.get(assertion.operator);
  if (withoutValue) return actual !== UNREADABLE && withoutValue(actual);
  const passed = WITH_VALUE.get(assertion.operator)!(actual, fillVariables(assertion.value!, variables));
  return actual !== UNREADABLE && passed;
}
