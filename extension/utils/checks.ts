import type { AssertionResult } from '@pingpong-js/core';
import { SIZE, headerName, jsonPath } from './assertions';

// Says in words what a check expects, and what it got

const NAMES: Record<string, string> = { 'res.status': 'Status', 'res.statusText': 'Status text', 'res.responseTime': 'Time', [SIZE]: 'Size', 'res.text': 'Body', 'res.body': 'Body' };
const WORDS: Record<string, string> = {
  eq: 'is', neq: 'is not', gt: 'is more than', gte: 'is at least', lt: 'is less than', lte: 'is at most', between: 'is between', in: 'is one of', notIn: 'is none of',
  contains: 'contains', notContains: 'doesn\'t contain', startsWith: 'starts with', endsWith: 'ends with', matches: 'matches', notMatches: 'doesn\'t match', length: 'has the length',
  isEmpty: 'is empty', isNotEmpty: 'isn\'t empty', isNull: 'is null', isUndefined: 'isn\'t there', isDefined: 'is there', isTruthy: 'is true', isFalsy: 'is false',
  isNumber: 'is a number', isString: 'is text', isBoolean: 'is true or false', isArray: 'is a list', isJson: 'is a list or an object',
};
const UNITS: Record<string, string> = { 'res.responseTime': ' ms', [SIZE]: ' bytes' };

type Check = Pick<AssertionResult, 'type' | 'condition' | 'expected'> & { actual?: unknown };

const subjectOf = (expression: string): string =>
  NAMES[expression] ?? (/^res\.headers\b/.test(expression) ? headerName(expression).replace(/(^|-)[a-z]/g, (letter) => letter.toUpperCase()) : jsonPath(expression) || expression);
const conditionOf = ({ type, condition, expected }: Check): string => {
  const value = expected === undefined || condition.startsWith('is') ? '' : ` ${condition === 'between' ? String(expected).replace(/\s*,\s*/, ' and ') : expected}${UNITS[type] ?? ''}`;
  return `${WORDS[condition] ?? condition}${value}`;
};
const shown = (value: unknown): string => {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return text.length > 80 ? `${text.slice(0, 80)}\u2026` : text;
};

/** "Status is 201" */
export const titleOf = (check: Check): string => `${subjectOf(check.type)} ${conditionOf(check)}`;

/** "Got 422" */
export const gotOf = ({ type, actual }: Check): string =>
  actual === undefined ? 'It wasn\'t there' : type === 'res.responseTime' ? `Took ${actual} ms` : `Got ${shown(actual)}${UNITS[type] ?? ''}`;

/** "Status is 422, expected 201" */
export function reasonOf(check: Check): string {
  const { type, actual } = check;
  const condition = conditionOf(check);
  if (actual === undefined && check.condition === 'isDefined') return `${subjectOf(type)} is missing`;
  const expected = condition.startsWith('is ') ? condition.slice(3) : `that it ${condition}`;
  if (type === 'res.responseTime' && actual !== undefined) return `Took ${actual} ms, expected ${expected}`;
  return `${subjectOf(type)} is ${actual === undefined ? 'missing' : `${shown(actual)}${UNITS[type] ?? ''}`}, expected ${expected}`;
}

/** The same, without anything from the headers or the body of a response */
export const plainReasonOf = (check: Check): string =>
  ['res.status', 'res.responseTime', SIZE].includes(check.type) ? reasonOf(check) : `Expected that ${titleOf(check)}`;
