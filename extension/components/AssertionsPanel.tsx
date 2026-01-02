import React, { useState } from 'react';
import { Plus, Trash2, ChevronDown, Info } from 'lucide-react';
import { Assertion } from '@pingpong-js/core';
import { v4 as uuidv4 } from 'uuid';
import CustomSelect from './CustomSelect';

interface AssertionsPanelProps {
  assertions: Assertion[];
  onChange: (assertions: Assertion[]) => void;
  isCompact?: boolean;
}

const ASSERTION_TYPES = [
  { value: 'status', label: 'Status Code' },
  { value: 'header', label: 'Header' },
  { value: 'body', label: 'Response Body' },
  { value: 'time', label: 'Response Time' },
  { value: 'size', label: 'Response Size' },
  { value: 'custom', label: 'Custom' },
];

const CONDITIONS: Record<string, { value: string; label: string }[]> = {
  status: [
    { value: 'equals', label: 'equals' },
    { value: 'greaterThan', label: 'greater than' },
    { value: 'lessThan', label: 'less than' },
    { value: 'greaterThanOrEqual', label: 'greater than or equal' },
    { value: 'lessThanOrEqual', label: 'less than or equal' },
  ],
  header: [
    { value: 'exists', label: 'exists' },
    { value: 'notExists', label: 'does not exist' },
    { value: 'equals', label: 'equals' },
    { value: 'contains', label: 'contains' },
    { value: 'notContains', label: 'does not contain' },
  ],
  body: [
    { value: 'contains', label: 'contains' },
    { value: 'notContains', label: 'does not contain' },
    { value: 'equals', label: 'equals' },
    { value: 'notEquals', label: 'does not equal' },
    { value: 'matches', label: 'matches regex' },
    { value: 'jsonPath', label: 'JSONPath exists' },
  ],
  time: [
    { value: 'lessThan', label: 'less than' },
    { value: 'greaterThan', label: 'greater than' },
    { value: 'equals', label: 'equals' },
  ],
  size: [
    { value: 'lessThan', label: 'less than' },
    { value: 'greaterThan', label: 'greater than' },
    { value: 'equals', label: 'equals' },
  ],
  custom: [{ value: 'evaluate', label: 'evaluate expression' }],
};

export const AssertionsPanel: React.FC<AssertionsPanelProps> = React.memo(({
  assertions,
  onChange,
  isCompact = false,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const addAssertion = () => {
    const newAssertion: Assertion = {
      id: uuidv4(),
      type: 'status',
      condition: 'equals',
      expected: 200,
      passed: undefined,
      message: undefined,
    };
    onChange([...assertions, newAssertion]);
  };

  const removeAssertion = (id: string | undefined) => {
    onChange(assertions.filter((a) => a.id !== id));
  };

  const updateAssertion = (id: string | undefined, updates: Partial<Assertion>) => {
    onChange(
      assertions.map((a) => (a.id === id ? { ...a, ...updates } : a))
    );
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
        {assertions.map((assertion) => (
          <div
            key={assertion.id}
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
                setExpandedId(expandedId === assertion.id ? null : (assertion.id || null))
              }
            >
              <div className="flex items-center gap-2 flex-1">
                <ChevronDown
                  className="w-4 h-4"
                  style={{
                    color: 'var(--text-muted)',
                    transform: expandedId === assertion.id ? 'rotate(0)' : 'rotate(-90deg)',
                    transition: 'transform 0.2s',
                  }}
                />
                <div className="flex-1">
                  <p className="text-xs font-mono" style={{ color: '#60a5fa' }}>
                    {ASSERTION_TYPES.find((t) => t.value === assertion.type)?.label}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {assertion.condition} {assertion.expected ? `→ ${assertion.expected}` : ''}
                  </p>
                </div>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeAssertion(assertion.id);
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
            {expandedId === assertion.id && (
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
                    value={assertion.type}
                    onChange={(value) =>
                      updateAssertion(assertion.id, {
                        type: value as any,
                        condition: CONDITIONS[value]?.[0]?.value || 'equals',
                      })
                    }
                    options={ASSERTION_TYPES}
                  />
                </div>

                {/* Condition */}
                <div>
                  <label className="text-xs font-medium block mb-1" style={{ color: 'var(--text-primary)' }}>
                    Condition
                  </label>
                  <CustomSelect
                    value={assertion.condition}
                    onChange={(value) =>
                      updateAssertion(assertion.id, { condition: value })
                    }
                    options={CONDITIONS[assertion.type] || []}
                  />
                </div>

                {/* Header Field Name */}
                {assertion.type === 'header' && (
                  <div>
                    <label className="text-xs font-medium block mb-1" style={{ color: 'var(--text-primary)' }}>
                      Header Name
                    </label>
                    <input
                      type="text"
                      value={assertion.field || ''}
                      onChange={(e) =>
                        updateAssertion(assertion.id, { field: e.target.value })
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
                {assertion.type === 'body' && ['jsonPath', 'equals', 'contains', 'notContains'].includes(assertion.condition) && (
                  <div>
                    <label className="text-xs font-medium block mb-1" style={{ color: 'var(--text-primary)' }}>
                      JSONPath Expression
                    </label>
                    <input
                      type="text"
                      value={assertion.jsonPath || ''}
                      onChange={(e) =>
                        updateAssertion(assertion.id, { jsonPath: e.target.value })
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

                {/* Expected Value or Expression */}
                {assertion.condition === 'evaluate' ? (
                  <div>
                    <label className="text-xs font-medium mb-1 flex items-center gap-1" style={{ color: 'var(--text-primary)' }}>
                      Expression
                      <div className="group relative" title="Click for help">
                        <Info className="w-3 h-3 cursor-help" style={{ color: 'var(--text-muted)' }} />
                        <div 
                          className="hidden group-hover:block fixed z-[9999] w-64 p-3 text-xs rounded border"
                          style={{
                            backgroundColor: 'var(--bg-primary)',
                            borderColor: 'var(--border-color)',
                            boxShadow: '0 4px 6px rgba(0,0,0,0.3)',
                            transform: 'translateY(8px)'
                          }}
                        >
                          <p className="font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Available variables:</p>
                          <ul className="space-y-1 font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                            <li>• response.status</li>
                            <li>• response.headers</li>
                            <li>• response.body</li>
                            <li>• response.time</li>
                            <li>• response.size</li>
                          </ul>
                          <p className="mt-2 text-xs pt-2 border-t" style={{ color: 'var(--text-muted)', borderColor: 'var(--border-color)' }}>Example: response.status === 200 && response.time &lt; 500</p>
                        </div>
                      </div>
                    </label>
                    <input
                      type="text"
                      value={assertion.expected || ''}
                      onChange={(e) =>
                        updateAssertion(assertion.id, { expected: e.target.value })
                      }
                      placeholder="e.g., response.status === 200 && response.time < 500"
                      className="w-full text-sm rounded-md border font-mono transition-colors"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                        height: '40px',
                        padding: '10px 16px',
                      }}
                    />
                  </div>
                ) : !['notExists', 'exists'].includes(assertion.condition) && (
                  <div>
                    <label className="text-xs font-medium block mb-1" style={{ color: 'var(--text-primary)' }}>
                      Expected Value
                    </label>
                    <input
                      type="text"
                      value={assertion.expected || ''}
                      onChange={(e) =>
                        updateAssertion(assertion.id, { expected: e.target.value })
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
                  </div>
                )}

                {/* Message */}
                <div>
                  <label className="text-xs font-medium block mb-1" style={{ color: 'var(--text-primary)' }}>
                    Message (Optional)
                  </label>
                  <input
                    type="text"
                    value={assertion.message || ''}
                    onChange={(e) =>
                      updateAssertion(assertion.id, { message: e.target.value })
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

