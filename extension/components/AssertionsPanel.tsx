import React from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import type { AssertionResult, ProjectAssertion } from '@pingpong-js/core';
import Choice from './Choice';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { SIZE, quoteText, unquoteText } from '../utils/assertions';

interface AssertionsPanelProps {
  assertions: ProjectAssertion[];
  /** What the last response gave */
  results?: AssertionResult[];
  onChange: (assertions: ProjectAssertion[]) => void;
}

/** The expression a new assertion of each type starts with */
const EXPRESSIONS: Record<string, string> = {
  status: 'res.status',
  header: "res.headers['']",
  body: 'res.text',
  time: 'res.responseTime',
  size: SIZE,
};

const ASSERTION_TYPES = [
  { value: 'status', label: 'Status code' },
  { value: 'header', label: 'Header' },
  { value: 'body', label: 'Body' },
  { value: 'time', label: 'Time in ms' },
  { value: 'size', label: 'Size in bytes' },
];

const CONDITIONS: Record<string, { value: string; label: string }[]> = {
  status: [
    { value: 'eq', label: 'equals' },
    { value: 'gt', label: 'greater than' },
    { value: 'lt', label: 'less than' },
    { value: 'gte', label: 'greater than or equal' },
    { value: 'lte', label: 'less than or equal' },
  ],
  header: [
    { value: 'isDefined', label: 'exists' },
    { value: 'isUndefined', label: 'does not exist' },
    { value: 'eq', label: 'equals' },
    { value: 'contains', label: 'contains' },
    { value: 'notContains', label: 'does not contain' },
  ],
  body: [
    { value: 'contains', label: 'contains' },
    { value: 'notContains', label: 'does not contain' },
    { value: 'eq', label: 'equals' },
    { value: 'neq', label: 'does not equal' },
    { value: 'matches', label: 'matches regex' },
    { value: 'isDefined', label: 'has the path' },
  ],
  time: [
    { value: 'lt', label: 'less than' },
    { value: 'gt', label: 'greater than' },
    { value: 'eq', label: 'equals' },
  ],
  size: [
    { value: 'lt', label: 'less than' },
    { value: 'gt', label: 'greater than' },
    { value: 'eq', label: 'equals' },
  ],
};

function typeOf({ expression }: ProjectAssertion): string {
  if (/^res\.headers\b/.test(expression)) return 'header';
  if (/^res\.(text$|body)/.test(expression)) return 'body';
  return ASSERTION_TYPES.find(({ value }) => EXPRESSIONS[value] === expression)?.value ?? expression;
}

/** An imported project can use conditions this panel doesn't offer. They keep their own name. */
function conditionsFor(assertion: ProjectAssertion) {
  const conditions = CONDITIONS[typeOf(assertion)] ?? [];
  const isListed = conditions.some(({ value }) => value === assertion.operator);
  return isListed ? conditions : [...conditions, { value: assertion.operator, label: Object.values(CONDITIONS).flat().find(({ value }) => value === assertion.operator)?.label ?? assertion.operator }];
}

export const headerName = (expression: string) => expression.replace(/^res\.headers(\.|\[['"])/, '').replace(/['"]\]$/, '');
export const jsonPath = (expression: string) => expression.replace(/^res\.(text|body)/, '').replace(/^(?=.)/, '$');
export const fromJsonPath = (path: string) => {
  const steps = path.replace(/^\$/, '');
  return steps ? `res.body${/^[.[]/.test(steps) ? '' : '.'}${steps}` : 'res.text';
};

export const toHeader = (name: string) => `res.headers['${name.toLowerCase().replace(/['\\]/g, '')}']`;

const needsValue = ({ operator }: ProjectAssertion) => !operator.startsWith('is');
/** What is compared is always text, so a number typed here has to stay text */
const isText = ({ expression, operator }: ProjectAssertion) =>
  (expression === 'res.text' || expression.startsWith('res.headers')) && !['matches', 'notMatches'].includes(operator);
const shownValue = (assertion: ProjectAssertion) => (isText(assertion) ? unquoteText(assertion.value ?? '') : assertion.value ?? '');

/** What a response has to look like. A run fails when one of these doesn't hold. */
export default function AssertionsPanel({ assertions, results = [], onChange }: AssertionsPanelProps) {
  // One that was changed since then has no result
  const resultOf = ({ expression, operator, value }: ProjectAssertion) => results.find((result) => result.type === expression && result.condition === operator && result.expected === value);

  const update = (index: number, updates: Partial<ProjectAssertion>) => {
    const next = { ...assertions[index], ...updates };
    const value = updates.value ?? shownValue(assertions[index]);
    if (needsValue(next)) next.value = isText(next) ? quoteText(value) : value;
    else delete next.value;
    onChange(assertions.map((assertion, i) => (i === index ? next : assertion)));
  };

  return (
    <div className="grid gap-3">
      {assertions.map((assertion, index) => {
        const type = typeOf(assertion);
        const name = `Check ${index + 1}`;
        const result = resultOf(assertion);
        return (
          <fieldset key={index} className="relative flex flex-wrap items-center gap-2 pr-9">
            <legend className="sr-only">{name}</legend>
            {!!results.length && (
              <span role="img" title={result?.message.replace(/ ✓$/, '')} aria-label={!result ? 'Not checked yet' : result.passed ? 'Passed' : 'Failed'} className="[&_svg]:size-4">
                {!result ? <Minus className="text-muted-foreground" /> : result.passed ? <Check className="text-success" /> : <X className="text-destructive" />}
              </span>
            )}
            <Choice
              label={`${name}: what to check`}
              value={type}
              options={ASSERTION_TYPES.some(({ value }) => value === type) ? ASSERTION_TYPES : [...ASSERTION_TYPES, { value: type, label: type }]}
              onChange={(value) => {
                if (value in EXPRESSIONS) onChange(assertions.map((item, i) => (i === index ? { expression: EXPRESSIONS[value], operator: CONDITIONS[value][0].value, ...(value !== 'header' && { value: '' }) } : item)));
              }}
            />
            {type === 'header' && (
              <Input className="w-36 font-mono" aria-label={`${name}: header name`} placeholder="content-type" value={headerName(assertion.expression)} onChange={(event) => update(index, { expression: toHeader(event.target.value) })} />
            )}
            {type === 'body' && (
              <Input className="w-36 font-mono" aria-label={`${name}: path in the body`} placeholder="$.user.id" value={jsonPath(assertion.expression)} onChange={(event) => update(index, { expression: fromJsonPath(event.target.value) })} />
            )}
            <Choice label={`${name}: condition`} value={assertion.operator} options={conditionsFor(assertion)} onChange={(operator) => update(index, { operator })} />
            {needsValue(assertion) && (
              <Input className="w-24 min-w-24 flex-1 font-mono" aria-label={`${name}: expected value`} placeholder="Value" value={shownValue(assertion)} onChange={(event) => update(index, { value: event.target.value })} />
            )}
            <Button variant="ghost" size="icon-sm" className="absolute top-0.5 right-0" title="Remove" aria-label={`Remove ${name.toLowerCase()}`} onClick={() => onChange(assertions.filter((_, i) => i !== index))}>
              <X />
            </Button>
          </fieldset>
        );
      })}
      <Button variant="outline" size="sm" className="justify-self-start" onClick={() => onChange([...assertions, { expression: 'res.status', operator: 'eq', value: '200' }])}>
        <Plus /> Add a check
      </Button>
    </div>
  );
}
