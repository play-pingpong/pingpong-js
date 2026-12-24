import React, { useState } from 'react';
import { Plus, Trash2, ChevronDown } from 'lucide-react';
import type { ProjectAssertion } from '@pingpong-js/core';
import CustomSelect from './CustomSelect';
import { SIZE, quoteText, unquoteText } from '../utils/assertions';

interface AssertionsPanelProps {
  assertions: ProjectAssertion[];
  onChange: (assertions: ProjectAssertion[]) => void;
  isCompact?: boolean;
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
  { value: 'status', label: 'Status Code' },
  { value: 'header', label: 'Header' },
  { value: 'body', label: 'Response Body' },
  { value: 'time', label: 'Response Time' },
  { value: 'size', label: 'Response Size' },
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
    { value: 'isDefined', label: 'JSONPath exists' },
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
  return isListed ? conditions : [...conditions, { value: assertion.operator, label: assertion.operator }];
}

const headerName = (expression: string) => expression.replace(/^res\.headers(\.|\[['"])/, '').replace(/['"]\]$/, '');
const jsonPath = (expression: string) => expression.replace(/^res\.(text|body)/, '').replace(/^(?=.)/, '$');
const fromJsonPath = (path: string) => {
  const steps = path.replace(/^\$/, '');
  return steps ? `res.body${/^[.[]/.test(steps) ? '' : '.'}${steps}` : 'res.text';
};

const needsValue = ({ operator }: ProjectAssertion) => !operator.startsWith('is');
/** What is compared is always text, so a number typed here has to stay text */
const isText = ({ expression, operator }: ProjectAssertion) =>
  (expression === 'res.text' || expression.startsWith('res.headers')) && !['matches', 'notMatches'].includes(operator);
const shownValue = (assertion: ProjectAssertion) => (isText(assertion) ? unquoteText(assertion.value ?? '') : assertion.value ?? '');

export const AssertionsPanel: React.FC<AssertionsPanelProps> = React.memo(({
  assertions,
  onChange,
  isCompact = false,
}) => {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const addAssertion = () => onChange([...assertions, { expression: 'res.status', operator: 'eq', value: '200' }]);

  const removeAssertion = (index: number) => {
    onChange(assertions.filter((_, i) => i !== index));
    setExpandedIndex(null);
  };

  const updateAssertion = (index: number, updates: Partial<ProjectAssertion>) => {
    const next = { ...assertions[index], ...updates };
    const value = updates.value ?? shownValue(assertions[index]);
    if (needsValue(next)) next.value = isText(next) ? quoteText(value) : value;
    else delete next.value;
    onChange(assertions.map((assertion, i) => (i === index ? next : assertion)));
  };

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
          Assertions ({assertions.length})
        </label>
        <button
          onClick={addAssertion}
          className="p-1 rounded transition-colors"
          style={{ color: '#10b981' }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
          }}
          title="Add assertion"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Assertions List */}
      <div className="space-y-2">
        {assertions.map((assertion, index) => (
          <div
            key={index}
            className="rounded-md border"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-color)',
            }}
          >
            {/* Assertion Header */}
            <div
              className="px-3 py-2 flex items-center justify-between cursor-pointer hover:opacity-75 transition-opacity"
              onClick={() =>
                setExpandedIndex(expandedIndex === index ? null : index)
              }
            >
              <div className="flex items-center gap-2 flex-1">
                <ChevronDown
                  className="w-4 h-4"
                  style={{
                    color: 'var(--text-muted)',
                    transform: expandedIndex === index ? 'rotate(0)' : 'rotate(-90deg)',
                    transition: 'transform 0.2s',
                  }}
                />
                <div className="flex-1">
                  <p className="text-xs font-mono" style={{ color: '#60a5fa' }}>
                    {ASSERTION_TYPES.find((t) => t.value === typeOf(assertion))?.label ?? assertion.expression}
                    {assertion.disabled && ' (off)'}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {conditionsFor(assertion).find(({ value }) => value === assertion.operator)?.label} {needsValue(assertion) ? `→ ${shownValue(assertion)}` : ''}
                  </p>
                </div>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeAssertion(index);
                }}
                className="p-1 rounded transition-colors"
                style={{ color: 'var(--text-muted)' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#ef4444';
                  e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'var(--text-muted)';
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {/* Assertion Details */}
            {expandedIndex === index && (
              <div
                className="px-3 py-3 space-y-3 border-t"
                style={{ borderColor: 'var(--border-color)' }}
              >
                {/* Type */}
                <div>
                  <label className="text-xs font-medium block mb-1" style={{ color: 'var(--text-primary)' }}>
                    Type
                  </label>
                  <CustomSelect
                    value={typeOf(assertion)}
                    onChange={(value) =>
                      updateAssertion(index, { expression: EXPRESSIONS[value], operator: CONDITIONS[value][0].value })
                    }
                    options={ASSERTION_TYPES}
                    placeholder={assertion.expression}
                  />
                </div>

                {/* Condition */}
                <div>
                  <label className="text-xs font-medium block mb-1" style={{ color: 'var(--text-primary)' }}>
                    Condition
                  </label>
                  <CustomSelect
                    value={assertion.operator}
                    onChange={(value) => updateAssertion(index, { operator: value })}
                    options={conditionsFor(assertion)}
                  />
                </div>

                {/* Header Field Name */}
                {typeOf(assertion) === 'header' && (
                  <div>
                    <label className="text-xs font-medium block mb-1" style={{ color: 'var(--text-primary)' }}>
                      Header Name
                    </label>
                    <input
                      type="text"
                      value={headerName(assertion.expression)}
                      onChange={(e) =>
                        updateAssertion(index, { expression: `res.headers['${e.target.value.toLowerCase().replace(/['\\\\]/g, '')}']` })
                      }
                      placeholder="e.g., Content-Type"
                      className="w-full text-sm rounded-md border transition-colors"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                        height: '40px',
                        padding: '10px 16px',
                      }}
                    />
                  </div>
                )}

                {/* JSONPath for Body assertions */}
                {typeOf(assertion) === 'body' && (
                  <div>
                    <label className="text-xs font-medium block mb-1" style={{ color: 'var(--text-primary)' }}>
                      JSONPath Expression
                    </label>
                    <input
                      type="text"
                      value={jsonPath(assertion.expression)}
                      onChange={(e) =>
                        updateAssertion(index, { expression: fromJsonPath(e.target.value) })
                      }
                      placeholder="e.g., $.data.id or $.users[0].name"
                      className="w-full text-sm rounded-md border font-mono transition-colors"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                        height: '40px',
                        padding: '10px 16px',
                      }}
                    />
                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                      Leave empty to check entire response body
                    </p>
                  </div>
                )}

                {/* Expected Value */}
                {needsValue(assertion) && (
                  <div>
                    <label className="text-xs font-medium block mb-1" style={{ color: 'var(--text-primary)' }}>
                      Expected Value
                    </label>
                    <input
                      type="text"
                      value={shownValue(assertion)}
                      onChange={(e) =>
                        updateAssertion(index, { value: e.target.value })
                      }
                      placeholder="Enter expected value"
                      className="w-full text-sm rounded-md border transition-colors"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                        height: '40px',
                        padding: '10px 16px',
                      }}
                    />
                    {assertion.expression.startsWith('res.body') && (
                      <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                        Put text that looks like a number, true or null in quotes
                      </p>
                    )}
                  </div>
                )}

                {/* Message */}
                <div>
                  <label className="text-xs font-medium block mb-1" style={{ color: 'var(--text-primary)' }}>
                    Message (Optional)
                  </label>
                  <input
                    type="text"
                    value={typeof assertion.description === 'string' ? assertion.description : ''}
                    onChange={(e) =>
                      updateAssertion(index, { description: e.target.value || undefined })
                    }
                    placeholder="Custom failure message"
                    className="w-full text-sm rounded-md border transition-colors"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-primary)',
                      height: '40px',
                      padding: '10px 16px',
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {assertions.length === 0 && (
        <div
          className="p-3 text-xs text-center rounded-md"
          style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-muted)' }}
        >
          No assertions yet. Click + to add one.
        </div>
      )}
    </div>
  );
});

export default AssertionsPanel;

